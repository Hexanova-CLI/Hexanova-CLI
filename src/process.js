import { execFile, spawn } from 'node:child_process';

/** Run a command and resolve with stdout. Rejects on a non-zero exit code. */
export const run = (cmd, args) =>
  new Promise((resolve, reject) =>
    execFile(cmd, args, { windowsHide: true, timeout: 15000, maxBuffer: 16e6 }, (error, stdout, stderr) =>
      error ? reject(new Error(stderr.trim() || error.message)) : resolve(stdout),
    ),
  );

/** Start a helper that lives as long as we do: it sees EOF on stdin when this process goes away. */
export function hold(cmd, args) {
  const child = spawn(cmd, args, { stdio: ['pipe', 'ignore', 'ignore'] });
  const handle = { exited: false, kill: () => child.kill() };
  child.on('exit', () => (handle.exited = true));
  child.on('error', () => (handle.exited = true));
  child.stdin.on('error', () => {});
  return handle;
}

export function isAlive(pid) {
  try {
    process.kill(pid, 0);
    return true;
  } catch (error) {
    return error.code === 'EPERM';
  }
}

const SHELL = /^(sh|bash|zsh|fish|dash|cmd|powershell|pwsh|conhost|env)(\.exe)?$/i;

/** The nearest ancestor that is not a shell. For a hook, that is the agent itself. */
export function pickAgent(procs, start) {
  const byPid = new Map(procs.map((p) => [p.pid, p]));
  const seen = new Set();
  let current = byPid.get(byPid.get(start)?.ppid);
  while (current && !seen.has(current.pid)) {
    seen.add(current.pid);
    const name = current.name.split(/[\\/]/).pop().replace(/^-/, '');
    if (!SHELL.test(name)) return current.pid;
    current = byPid.get(current.ppid);
  }
  return null;
}

export async function findAgentPid() {
  try {
    if (process.platform === 'win32') {
      const out = await run('powershell.exe', ['-NoProfile', '-Command',
        'Get-CimInstance Win32_Process -Property ProcessId,ParentProcessId,Name | ForEach-Object { "$($_.ProcessId) $($_.ParentProcessId) $($_.Name)" }']);
      return pickAgent(parse(out), process.pid);
    }
    return pickAgent(parse(await run('ps', ['-axo', 'pid=,ppid=,comm='])), process.pid);
  } catch {
    return null; // The time limit still applies when the agent cannot be identified.
  }
}

const parse = (out) =>
  out.split('\n').map((line) => line.trim().match(/^(\d+)\s+(\d+)\s+(.+)$/)).filter(Boolean)
    .map(([, pid, ppid, name]) => ({ pid: Number(pid), ppid: Number(ppid), name }));
