import fs from 'node:fs';
import { spawn } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { createBackend } from './platform/index.js';
import { decide } from './policy.js';
import { isAlive } from './process.js';
import { GUARD, HOME, RESTORE, endSession, getSession, listSessions, log, readConfig, readJson, removeFile, saveSession, writeJson } from './store.js';

const BIN = fileURLToPath(new URL('../bin/hexanova.js', import.meta.url));
const TICK = 1000;
const BATTERY_EVERY = 30_000;
const BEAT_EVERY = 5_000;
const STALE_AFTER = 20_000;
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

function spawnDetached(name, stdin = 'ignore') {
  const child = spawn(process.execPath, [BIN, name], { detached: true, stdio: [stdin, 'ignore', 'ignore'], windowsHide: true, cwd: HOME });
  child.unref();
  child.stdin?.unref();
  child.stdin?.on('error', () => {});
}

/** The pid alone is not proof: after a power cut it can belong to another program. */
export const runningGuard = () => {
  const guard = readJson(GUARD);
  return guard && isAlive(guard.pid) && Date.now() - guard.beat < STALE_AFTER ? guard : null;
};

export function ensureGuard() {
  if (!runningGuard()) spawnDetached('guard');
}

/** Start a guard if an earlier one never got to restore the settings. */
export function recoverInBackground() {
  if (readJson(RESTORE)) ensureGuard();
}

/** Put back whatever a previous guard left behind. Safe to call when there is nothing to do. */
export async function recover(who) {
  const saved = readJson(RESTORE);
  if (!saved) return false;
  await createBackend().release(saved);
  log(`${who}: power settings restored`);
  removeFile(RESTORE);
  return true;
}

function claimGuard() {
  if (runningGuard()) return false;
  removeFile(GUARD);
  try {
    fs.mkdirSync(HOME, { recursive: true });
    fs.writeFileSync(GUARD, JSON.stringify({ pid: process.pid, awake: false, beat: Date.now() }), { flag: 'wx' });
    return true;
  } catch {
    return false; // Another guard started at the same moment.
  }
}

/** The background process that owns the lock. It exits as soon as nobody is working. */
export async function guardMain() {
  if (!claimGuard()) return;
  let saved = null;
  let battery = null;
  let batteryAt = -Infinity;
  let state = { pid: process.pid, awake: false };
  let beatAt = Date.now();
  const beat = () => {
    beatAt = Date.now();
    writeJson(GUARD, { ...state, beat: beatAt });
  };
  const backend = createBackend();
  try {
    await recover('guard');
    for (;;) {
      // After a long system sleep another guard may have replaced us. It has already recovered.
      if (readJson(GUARD)?.pid !== process.pid) process.exit(0);
      if (Date.now() - beatAt >= BEAT_EVERY) beat();
      if (Date.now() - batteryAt >= BATTERY_EVERY) {
        battery = await backend.battery().catch(() => null);
        batteryAt = Date.now();
      }
      const { hold, ended, released } = decide({
        sessions: listSessions(), now: Date.now(), battery, config: readConfig(), isAlive,
      });
      for (const id of ended) {
        log(`session ${id}: process ended`);
        endSession(id);
      }
      for (const { id, reason } of released) {
        const session = getSession(id);
        if (session) saveSession({ ...session, state: 'released', reason });
        log(`session ${id}: ${reason}`);
      }
      if (!hold) break;
      if (!saved) {
        saved = await backend.snapshot();
        writeJson(RESTORE, saved); // On disk before anything changes, so a crash can always be undone.
        spawnDetached('watchdog', 'pipe');
        const result = await backend.acquire(saved);
        state = { ...state, awake: true, since: Date.now(), ...result };
        beat();
        log(`sleep lock on${result.note ? ` (${result.note})` : ''}`);
      }
      await sleep(TICK);
    }
  } catch (error) {
    log(`guard error: ${error.message}`);
    for (const s of listSessions())
      if (s.state === 'working') saveSession({ ...s, state: 'released', reason: error.message });
  }
  if (saved) {
    try {
      await backend.release(saved);
      removeFile(RESTORE);
      log('sleep lock off, power settings restored');
    } catch (error) {
      log(`restore failed, the watchdog will retry: ${error.message}`);
    }
  }
  removeFile(GUARD);
  // A prompt may have arrived while we were restoring.
  if (listSessions().some((s) => s.state === 'working')) ensureGuard();
}

/**
 * Outlives the guard. If the guard is killed, this restores the settings instead.
 * It waits on a pipe the guard holds open, which the OS closes however the guard dies.
 */
export async function watchdogMain(guardPid = process.ppid) {
  await new Promise((resolve) => process.stdin.on('close', resolve).on('error', resolve).resume());
  if (readJson(GUARD)?.pid === guardPid) removeFile(GUARD);
  for (let attempt = 0; attempt < 5; attempt++) {
    if (runningGuard()) return; // A new guard recovers on its own.
    try {
      await recover('watchdog');
      break;
    } catch (error) {
      log(`watchdog error: ${error.message}`);
      await sleep(3000);
    }
  }
  if (listSessions().some((s) => s.state === 'working')) ensureGuard();
}
