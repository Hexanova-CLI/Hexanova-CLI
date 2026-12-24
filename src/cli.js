import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { spawn, spawnSync } from 'node:child_process';
import { agents, findAgent } from './agents/index.js';
import { ensureGuard, guardMain, recover, recoverInBackground, runningGuard, watchdogMain } from './guard.js';
import { removeBlockedLauncher } from './launcher.js';
import { SUDOERS, sudoersRule } from './platform/macos.js';
import { createBackend } from './platform/index.js';
import { findAgentPid } from './process.js';
import { HOME, LIMITS, endSession, getSession, listSessions, log, readConfig, saveSession, setConfig } from './store.js';

const HELP = `HEXANOVA keeps your laptop awake while an AI coding agent works.

  hexanova                       Open the full-screen menu
  hexanova setup claude-code     Add hooks, so every Claude Code task holds the lock
  hexanova run -- <command>      Hold the lock while any command runs
  hexanova status [--json]       Show whether the lock is on, and why
  hexanova off                   Release the lock now
  hexanova config [name value]   Show or change minBattery (%) and maxHours
  hexanova doctor                Check that this computer is supported
  hexanova permit                macOS only: allow the lid setting (asks for your password)
  hexanova remove claude-code    Remove the hooks
  hexanova uninstall             Restore settings, then remove hooks and saved state

Add --plain to "setup", or set HEXANOVA_PLAIN=1, to use text only. HEXANOVA_STILL=1 turns motion off.
Do not put a working laptop in a bag. It cannot cool down there.`;

const say = (text) => console.log(text);
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

async function hook(agentId) {
  // A hook must never fail or print: the agent would show it, or read it as part of the prompt.
  try {
    const event = findAgent(agentId).parse(JSON.parse(fs.readFileSync(0, 'utf8')));
    if (!event) return;
    const { id, action } = event;
    const known = getSession(id);
    if (action === 'end') return endSession(id);
    if (action === 'stop') return known && saveSession({ ...known, state: 'idle' });
    const session = known ?? { id, agent: agentId, pid: await findAgentPid(), state: 'idle' };
    if (action === 'register') {
      saveSession({ ...session, pid: known ? await findAgentPid() : session.pid });
      return recoverInBackground();
    }
    saveSession({ ...session, state: 'working', startedAt: Date.now(), reason: undefined });
    ensureGuard();
  } catch (error) {
    log(`hook error: ${error.message}`);
  }
}

/** npm installs .cmd shims on Windows, and those only start through cmd.exe. */
function startCommand(command, args) {
  const options = { stdio: 'inherit' };
  if (process.platform !== 'win32') return spawn(command, args, options);
  const found = spawnSync('where.exe', [command], { encoding: 'utf8' }).stdout?.split(/\r?\n/).filter(Boolean) ?? [];
  const target = found.find((f) => /\.(exe|cmd|bat|com)$/i.test(f)) ?? command;
  if (!/\.(cmd|bat)$/i.test(target)) return spawn(target, args, options);
  const quote = (s) => (/^[\w./:\\=-]+$/.test(s) ? s : `"${s.replace(/"/g, '""')}"`);
  return spawn('cmd.exe', ['/d', '/s', '/c', `"${[target, ...args].map(quote).join(' ')}"`], { ...options, windowsVerbatimArguments: true });
}

async function runCommand(argv) {
  const [command, ...args] = argv[0] === '--' ? argv.slice(1) : argv;
  if (!command) throw new Error('Nothing to run. Example: hexanova run -- codex');
  const child = startCommand(command, args);
  const id = `run-${process.pid}-${Date.now()}`;
  for (const signal of ['SIGINT', 'SIGTERM', 'SIGHUP'])
    process.on(signal, () => signal !== 'SIGINT' && child.kill(signal)); // Ctrl+C already reaches the child.
  return new Promise((resolve, reject) => {
    child.on('spawn', () => {
      saveSession({ id, agent: path.basename(command), pid: child.pid, state: 'working', startedAt: Date.now() });
      ensureGuard();
    });
    child.on('error', (error) => reject(new Error(`Could not start "${command}": ${error.message}`)));
    child.on('exit', (code, signal) => {
      endSession(id);
      resolve(code ?? 128 + (os.constants.signals[signal] ?? 0));
    });
  });
}

function currentState() {
  const guard = runningGuard();
  return {
    awake: Boolean(guard?.awake), lid: guard?.lid ?? null, note: guard?.note ?? null, guardPid: guard?.pid ?? null,
    sessions: listSessions(), config: readConfig(),
  };
}

function status(json) {
  recoverInBackground();
  const state = currentState();
  if (json) return say(JSON.stringify(state, null, 2));
  say(state.awake ? `Awake. ${state.lid ? 'You can close the lid.' : 'Keep the lid open.'}` : 'Not holding a lock. Your normal sleep settings apply.');
  if (state.note) say(state.note);
  for (const s of state.sessions) say(`  ${s.agent}  ${s.state}${s.reason ? `: ${s.reason}` : ''}`);
  say(`Limits: release at ${state.config.minBattery}% battery or after ${state.config.maxHours} h.`);
}

async function off() {
  for (const s of listSessions())
    if (s.state === 'working') saveSession({ ...s, state: 'released', reason: 'released by you' });
  for (let i = 0; i < 60 && runningGuard(); i++) await sleep(250);
  if (runningGuard()) throw new Error('The guard did not stop in time. Run "hexanova status" and try again.');
  await recover('off');
}

/** Reports each finding as it is known. Resolves to false when HEXANOVA cannot work here. */
async function checkComputer(report) {
  let ok = true;
  const check = (pass, text) => { ok &&= pass; report({ kind: pass ? 'ok' : 'fail', text }); };
  const info = (text) => report({ kind: 'info', text });
  check(true, `Node ${process.versions.node} on ${process.platform}`);
  try {
    const backend = createBackend();
    await backend.snapshot();
    check(true, `Power settings can be read (${backend.name})`);
    const battery = await backend.battery().catch(() => null);
    info(battery ? `Battery ${battery.percent}%, ${battery.discharging ? 'discharging' : 'plugged in'}` : 'No battery found, so only the time limit applies');
    if (process.platform === 'darwin')
      info(fs.existsSync(SUDOERS) ? 'Lid permission installed' : 'Lid permission missing. Run "hexanova permit" to cover a closed lid');
  } catch (error) {
    check(false, error.message);
  }
  for (const a of agents) info(`${a.name} hooks: ${a.installed() ? 'installed' : `not installed ("hexanova setup ${a.id}")`}`);
  return ok;
}

async function doctor() {
  const label = { ok: 'ok   ', fail: 'FAIL ', info: 'info ' };
  return (await checkComputer(({ kind, text }) => say(`${label[kind]} ${text}`))) ? 0 : 1;
}

/** The full-screen interface. Returns false when this terminal cannot show it. */
async function openInterface(start) {
  const { canPlay, play } = await import('./ui/app.js');
  if (!canPlay()) return false;
  recoverInBackground();
  const app = await play({
    start,
    actions: {
      agents, limits: LIMITS, readConfig, setConfig, off, now: Date.now, state: currentState,
      check: checkComputer, battery: async () => createBackend().battery(),
    },
  });
  app.summary.forEach(say); // The full-screen view leaves no trace, so repeat what changed.
  return true;
}

const sudo = (...args) => {
  if (spawnSync('sudo', args, { stdio: 'inherit' }).status !== 0) throw new Error(`"sudo ${args[0]}" failed. Nothing else was changed.`);
};

function permit() {
  if (process.platform !== 'darwin') return say('Only macOS needs this. You are all set.');
  const rule = sudoersRule();
  say(`This adds one file, ${SUDOERS}, with one rule:\n\n  ${rule}\nIt lets HEXANOVA turn lid sleep off and on. macOS will ask for your password.`);
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'hexanova-'));
  const file = path.join(dir, 'rule');
  try {
    fs.writeFileSync(file, rule, { mode: 0o600 });
    sudo('visudo', '-cf', file); // A broken sudoers file can lock people out, so check it first.
    sudo('install', '-m', '440', '-o', 'root', '-g', 'wheel', file, SUDOERS);
  } finally {
    fs.rmSync(dir, { recursive: true, force: true });
  }
  say('Done. "hexanova uninstall" removes it.');
}

async function uninstall() {
  await off();
  for (const a of agents) a.remove();
  if (process.platform === 'darwin' && fs.existsSync(SUDOERS)) sudo('rm', '-f', SUDOERS);
  for (const name of ['sessions', 'config.json', 'events.log', 'guard.json', 'restore.json'])
    fs.rmSync(path.join(HOME, name), { recursive: true, force: true });
  try { fs.rmdirSync(HOME); } catch {} // Leave the folder if it holds anything that is not ours.
  say('Hooks and saved state removed. To remove the command itself, run: npm uninstall -g @hexanova/cli');
}

function config([key, value]) {
  if (key && value === undefined) throw new Error(`Give a value too. Example: hexanova config ${key} ${LIMITS[key]?.default ?? 8}`);
  if (key) setConfig(key, value);
  for (const [name, current] of Object.entries(readConfig())) say(`${name}  ${current}${LIMITS[name].unit}`);
}

export async function main([command, ...args]) {
  if (!['hook', 'guard', 'watchdog'].includes(command)) removeBlockedLauncher();
  if (!command) {
    if (!(await openInterface('menu'))) say(HELP);
    return 0;
  }
  switch (command) {
    case 'hook': await hook(args[0]); return 0;
    case 'guard': await guardMain(); return 0;
    case 'watchdog': await watchdogMain(); return 0;
    case 'run': return runCommand(args);
    case 'status': status(args.includes('--json')); return 0;
    case 'off': await off(); say('Lock released. Your normal sleep settings apply.'); return 0;
    case 'config': config(args); return 0;
    case 'doctor': return doctor();
    case 'permit': permit(); return 0;
    case 'setup': {
      const plain = args.includes('--plain');
      const [id] = args.filter((a) => a !== '--plain');
      if (id) findAgent(id);
      if (!plain && (await openInterface('check'))) return 0;
      const agent = findAgent(id);
      agent.install();
      say(`${agent.name} hooks added to ${agent.file}. Restart open sessions to use them.`);
      return 0;
    }
    case 'remove': {
      const agent = findAgent(args[0]);
      agent.remove();
      say(`${agent.name} hooks removed.`);
      return 0;
    }
    case 'uninstall': await uninstall(); return 0;
    case 'help': case '--help': case '-h': say(HELP); return 0;
    case 'version': case '--version': case '-v':
      say(JSON.parse(fs.readFileSync(new URL('../package.json', import.meta.url), 'utf8')).version); return 0;
    default: throw new Error(`Unknown command "${command}". Run "hexanova help".`);
  }
}
