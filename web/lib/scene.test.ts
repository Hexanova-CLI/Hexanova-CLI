import test from 'node:test';
import assert from 'node:assert/strict';
import { bulbsLit, damp, moonAt, ramp, wireY } from './scene.ts';

test('damped motion ends in the same place at 60 and 120 frames per second', () => {
  let a = 0, b = 0;
  for (let i = 0; i < 60; i++) a = damp(a, 100, 1000 / 60, 120);
  for (let i = 0; i < 120; i++) b = damp(b, 100, 1000 / 120, 120);
  assert.ok(Math.abs(a - b) < 1e-6);
});
test('damped motion lands exactly on the target, so the loop can stop', () => {
  assert.equal(damp(99.9999, 100, 16, 120), 100);
});
test('the moon crosses from left to right and is highest at mid-arc', () => {
  assert.ok(moonAt(0).x < moonAt(0.5).x && moonAt(0.5).x < moonAt(1).x);
  assert.ok(moonAt(0.5).y < moonAt(0.1).y && moonAt(0.5).y < moonAt(0.9).y);
});
test('each roof bulb is a tenth of the task, and started work shows one', () => {
  assert.deepEqual([0, 5, 10, 52, 100].map(bulbsLit), [0, 1, 1, 6, 10]);
});
test('ramp clamps outside its range', () => {
  assert.deepEqual([ramp(0, 10, 20), ramp(15, 10, 20), ramp(30, 10, 20)], [0, 0.5, 1]);
});
test('the wire stays inside its band', () => {
  for (let u = 0; u <= 1; u += 0.01) assert.ok(wireY(u) >= 0 && wireY(u) <= 100);
});
