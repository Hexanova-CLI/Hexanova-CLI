// End-to-end: real processes, real guard, HEXANOVA_DRY_RUN so no power setting is touched.
import { describe, test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { execFile, spawn } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const BIN = fileURLToPath(new URL('../bin/hexanova.js', import.meta.url));

function sandbox() {
  const home = fs.mkdtempSync(path.join(os.tmpdir(), 'hexanova-e2e-'));
  const env = { ...process.env, HEXANOVA_HOME: home, CLAUDE_CONFIG_DIR: path.join(home, 'claude'), HEXANOVA_DRY_RUN: '1' };
  // Async on purpose: a blocking spawn would stall the tests that run next to this one.
  const cli = (args, input = '') =>
    new Promise((resolve) => {
      const child = execFile(process.execPath, [BIN, ...args], { env }, (error, stdout, stderr) =>
        resolve({ status: error ? error.code : 0, stdout, stderr }));
      child.stdin.end(input);
    });
  const hook = (event, id = 's1') =>
    cli(['hook', 'claude-code'], JSON.stringify({ hook_event_name: event, session_id: id }));
  const status = async () => JSON.parse((await cli(['status', '--json'])).stdout);
  const log = () => { try { return fs.readFileSync(path.join(home, 'events.log'), 'utf8'); } catch { return ''; } };
  return { home, env, cli, hook, status, log };
}
async function until(check, ms = 25000) {
  const end = Date.now() + ms;
  for (;;) {
    if (await check()) return;
    if (Date.now() > end) throw new Error('timed out waiting for: ' + check);
    await new Promise((r) => setTimeout(r, 150));
  }
}

describe('cli', { concurrency: 4 }, () => {
test('a prompt takes the lock and the end of the turn restores it', async () => {
  const s = sandbox();
  await s.hook('SessionStart');
  assert.equal((await s.status()).awake, false);
  const started = await s.hook('UserPromptSubmit');
  assert.equal(started.stdout, '', 'hook output would leak into the prompt');
  await until(async () => (await s.status()).awake);
  assert.ok(fs.existsSync(path.join(s.home, 'restore.json')));
  await s.hook('Stop');
  await until(async () => !(await s.status()).awake);
  assert.ok(!fs.existsSync(path.join(s.home, 'restore.json')));
});

test('two sessions share one lock until the last one finishes', async () => {
  const s = sandbox();
  await s.hook('UserPromptSubmit', 'a');
  await s.hook('UserPromptSubmit', 'b');
  await until(async () => (await s.status()).awake);
  await s.hook('Stop', 'a');
  await new Promise((r) => setTimeout(r, 2500));
  assert.equal((await s.status()).awake, true);
  await s.hook('Stop', 'b');
  await until(async () => !(await s.status()).awake);
  assert.equal(s.log().match(/sleep lock on/g).length, 1);
});

test('run holds the lock for any command and passes its exit code on', async () => {
  const s = sandbox();
  const child = spawn(process.execPath, [BIN, 'run', '--', process.execPath, '-e', 'setTimeout(() => process.exit(7), 4000)'], { env: s.env });
  const exit = new Promise((r) => child.on('exit', r));
  await until(async () => (await s.status()).awake);
  assert.equal(await exit, 7);
  await until(async () => !(await s.status()).awake);
});

test('killing the agent releases the lock', async () => {
  const s = sandbox();
  const child = spawn(process.execPath, [BIN, 'run', '--', process.execPath, '-e', 'setInterval(() => {}, 1000)'], { env: s.env });
  await until(async () => (await s.status()).awake);
  const { pid } = (await s.status()).sessions[0];
  child.kill('SIGKILL');
  process.kill(pid, 'SIGKILL');
  await until(async () => !(await s.status()).awake);
  assert.match(s.log(), /process ended/);
});

test('killing the guard still restores the settings', async () => {
  const s = sandbox();
  await s.hook('UserPromptSubmit');
  await until(async () => (await s.status()).awake);
  process.kill((await s.status()).guardPid, 'SIGKILL');
  // The agent is still working, so a fresh guard takes the lock again after the restore.
  await until(() => /watchdog: power settings restored[^]*sleep lock on/.test(s.log()));
  await s.hook('Stop');
  await until(() => !fs.existsSync(path.join(s.home, 'restore.json')));
});

test('recovers after a power cut, even if the old guard pid now belongs to another program', async () => {
  const s = sandbox();
  fs.writeFileSync(path.join(s.home, 'restore.json'), '{"dryRun":true}');
  fs.writeFileSync(path.join(s.home, 'guard.json'), JSON.stringify({ pid: process.pid, awake: true, beat: Date.now() - 3600_000 }));
  assert.equal((await s.status()).awake, false);
  await s.hook('SessionStart');
  await until(() => !fs.existsSync(path.join(s.home, 'restore.json')));
});

test('off releases the lock right away', async () => {
  const s = sandbox();
  await s.hook('UserPromptSubmit');
  await until(async () => (await s.status()).awake);
  assert.equal((await s.cli(['off'])).status, 0);
  assert.equal((await s.status()).awake, false);
});

test('a broken hook payload never fails the agent', async () => {
  const s = sandbox();
  assert.equal((await s.cli(['hook', 'claude-code'], 'not json')).status, 0);
});

test('config validates its limits', async () => {
  const s = sandbox();
  assert.equal((await s.cli(['config', 'maxHours', '3'])).status, 0);
  assert.equal((await s.status()).config.maxHours, 3);
  const bad = await s.cli(['config', 'minBattery', '140']);
  assert.equal(bad.status, 1);
  assert.match(bad.stderr, /between 5 and 95/);
});

test('session ids cannot escape the state folder', async () => {
  const s = sandbox();
  await s.hook('SessionStart', '../../evil');
  assert.equal(fs.readdirSync(path.join(s.home, 'sessions')).length, 1);
});

test('uninstall removes hooks and state', async () => {
  const s = sandbox();
  await s.cli(['setup', 'claude-code']);
  assert.match(fs.readFileSync(path.join(s.home, 'claude', 'settings.json'), 'utf8'), /hexanova/);
  assert.equal((await s.cli(['uninstall'])).status, 0);
  assert.doesNotMatch(fs.readFileSync(path.join(s.home, 'claude', 'settings.json'), 'utf8'), /hexanova/);
});

test('an unknown command fails with a hint', async () => {
  const result = await sandbox().cli(['lunch']);
  assert.equal(result.status, 1);
  assert.match(result.stderr, /hexanova help/);
});
});
