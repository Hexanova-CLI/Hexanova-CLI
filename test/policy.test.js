import test from 'node:test';
import assert from 'node:assert/strict';
import { decide } from '../src/policy.js';

const HOUR = 3600_000;
const config = { minBattery: 20, maxHours: 8 };
const session = (over = {}) => ({ id: 'a', state: 'working', pid: 10, startedAt: 0, ...over });
const run = (over = {}) =>
  decide({ sessions: [session()], now: HOUR, battery: null, config, isAlive: () => true, ...over });

test('holds the lock while an agent is working', () => {
  assert.deepEqual(run(), { hold: true, ended: [], released: [] });
});

test('does not hold for an idle session', () => {
  assert.equal(run({ sessions: [session({ state: 'idle' })] }).hold, false);
});

test('ends a session whose process has died', () => {
  assert.deepEqual(run({ isAlive: () => false }), { hold: false, ended: ['a'], released: [] });
});

test('keeps holding for the second agent when the first one dies', () => {
  const result = run({
    sessions: [session(), session({ id: 'b', pid: 11 })],
    isAlive: (pid) => pid === 11,
  });
  assert.deepEqual(result, { hold: true, ended: ['a'], released: [] });
});

test('releases at the maximum duration', () => {
  assert.deepEqual(run({ now: 8 * HOUR }), {
    hold: false, ended: [], released: [{ id: 'a', reason: 'maximum duration reached (8 h)' }],
  });
});

test('releases at the battery floor when discharging', () => {
  assert.deepEqual(run({ battery: { percent: 20, discharging: true } }), {
    hold: false, ended: [], released: [{ id: 'a', reason: 'battery at 20%' }],
  });
});

test('ignores the battery floor while plugged in', () => {
  assert.equal(run({ battery: { percent: 5, discharging: false } }).hold, true);
});

test('a session without a known pid is held until the time limit', () => {
  assert.equal(run({ sessions: [session({ pid: null })], isAlive: () => false }).hold, true);
});
