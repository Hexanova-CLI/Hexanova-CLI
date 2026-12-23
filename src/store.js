import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { createHash } from 'node:crypto';

export const HOME = process.env.HEXANOVA_HOME || path.join(os.homedir(), '.hexanova');
export const RESTORE = path.join(HOME, 'restore.json');
export const GUARD = path.join(HOME, 'guard.json');
const CONFIG = path.join(HOME, 'config.json');
const SESSIONS = path.join(HOME, 'sessions');
const LOG = path.join(HOME, 'events.log');

export const LIMITS = {
  minBattery: { min: 5, max: 95, default: 20, unit: '%' },
  maxHours: { min: 0.25, max: 24, default: 8, unit: ' h' },
};

export function readJson(file) {
  try {
    return JSON.parse(fs.readFileSync(file, 'utf8'));
  } catch {
    return null;
  }
}

/** Write to a temp file and rename, so a crash never leaves half a file behind. */
export function writeJson(file, value) {
  fs.mkdirSync(path.dirname(file), { recursive: true });
  const tmp = `${file}.${process.pid}.tmp`;
  fs.writeFileSync(tmp, JSON.stringify(value, null, 2) + '\n');
  for (let attempt = 0; ; attempt++) {
    try {
      return fs.renameSync(tmp, file);
    } catch (error) {
      // Windows refuses the rename for a moment while another process reads the target.
      if (attempt === 20 || !['EPERM', 'EACCES', 'EBUSY'].includes(error.code)) throw error;
      Atomics.wait(new Int32Array(new SharedArrayBuffer(4)), 0, 0, 10);
    }
  }
}

export const removeFile = (file) => fs.rmSync(file, { force: true });

export function log(message) {
  // ponytail: append-only, a few lines per task. Rotate if someone's log ever gets large.
  fs.mkdirSync(HOME, { recursive: true });
  fs.appendFileSync(LOG, `${new Date().toISOString()} ${message}\n`);
}

export function readConfig() {
  const saved = readJson(CONFIG) ?? {};
  return Object.fromEntries(
    Object.entries(LIMITS).map(([key, l]) => {
      const value = saved[key];
      return [key, typeof value === 'number' && value >= l.min && value <= l.max ? value : l.default];
    }),
  );
}

export function setConfig(key, raw) {
  const limit = Object.hasOwn(LIMITS, key) && LIMITS[key];
  if (!limit) throw new Error(`Unknown setting "${key}". Use ${Object.keys(LIMITS).join(' or ')}.`);
  const value = Number(raw);
  if (!(value >= limit.min && value <= limit.max))
    throw new Error(`${key} must be a number between ${limit.min} and ${limit.max}.`);
  writeJson(CONFIG, { ...readConfig(), [key]: value });
}

// Session ids come from other programs, so they are hashed before they become a file name.
const sessionFile = (id) =>
  path.join(SESSIONS, createHash('sha256').update(String(id)).digest('hex').slice(0, 24) + '.json');

export const getSession = (id) => readJson(sessionFile(id));
export const saveSession = (session) => writeJson(sessionFile(session.id), session);
export const endSession = (id) => removeFile(sessionFile(id));

export function listSessions() {
  let names = [];
  try {
    names = fs.readdirSync(SESSIONS);
  } catch {}
  return names.filter((n) => n.endsWith('.json')).map((n) => readJson(path.join(SESSIONS, n))).filter(Boolean);
}
