import test from 'node:test';
import assert from 'node:assert/strict';
import { clock, initial, nightAt, releasePoint, step, type Action } from './sim.ts';

const play = (...actions: Action[]) => actions.reduce(step, initial);

test('closing the lid with no agent sleeps the laptop', () => {
  assert.equal(play('lid').power, 'asleep');
});
test('closing the lid while the agent works keeps it awake', () => {
  const s = play('start', 'lid');
  assert.deepEqual([s.power, s.lid, s.agent], ['awake', 'closed', 'working']);
});
test('finishing with the lid closed lets it sleep', () => {
  assert.equal(play('start', 'lid', 'finish').power, 'asleep');
});
test('killing the process also releases the lock', () => {
  assert.equal(play('start', 'lid', 'kill').power, 'asleep');
  assert.equal(play('start', 'kill').power, 'normal');
});
test('an action that cannot apply changes nothing but explains why', () => {
  const s = play('finish');
  assert.equal(s.power, 'normal');
  assert.match(s.log.at(-1)!.text, /Start the agent first/);
});
test('the agent cannot start while the laptop is asleep', () => {
  assert.equal(play('lid', 'start').agent, 'none');
});
test('opening the lid wakes the laptop', () => {
  assert.deepEqual([play('lid', 'lid').power, play('lid', 'lid').lid], ['normal', 'open']);
});

test('one night with and without the lock', () => {
  assert.equal(clock(251), '03:11');
  assert.deepEqual(nightAt(15), { without: { state: 'working', progress: 2 }, with: { state: 'working', progress: 2 } });
  assert.deepEqual(nightAt(120), { without: { state: 'asleep', progress: 5 }, with: { state: 'working', progress: 52 } });
  assert.deepEqual(nightAt(251), { without: { state: 'asleep', progress: 5 }, with: { state: 'done', progress: 100 } });
});

test('the first limit reached releases the lock', () => {
  assert.deepEqual(releasePoint({ floor: 20, maxHours: 8, plugged: false }), { hours: 4.8, reason: 'battery', battery: 20 });
  assert.deepEqual(releasePoint({ floor: 20, maxHours: 3, plugged: false }), { hours: 3, reason: 'time', battery: 50 });
  assert.deepEqual(releasePoint({ floor: 20, maxHours: 8, plugged: true }), { hours: 8, reason: 'time', battery: 100 });
});
