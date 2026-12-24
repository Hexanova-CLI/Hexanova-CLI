import { test } from 'node:test';
import assert from 'node:assert/strict';
import { App, MIN, canPlay, duration, readKeys } from '../src/ui/app.js';
import { Screen, to256 } from '../src/ui/screen.js';

const LIMITS = { minBattery: { min: 5, max: 95, default: 20 }, maxHours: { min: 0.25, max: 24, default: 8 } };

/** An app with fake actions and a clock that the test moves by hand. */
function open(options = {}) {
  const calls = [];
  const agent = { id: 'claude-code', name: 'Claude Code', file: '/home/someone/.claude/settings.json', installed: () => false, install: () => { calls.push('install'); } };
  const app = new App({
    cols: 100, rows: 30, platform: 'linux', ...options,
    actions: {
      agents: [agent], limits: LIMITS, readConfig: () => ({ minBattery: 20, maxHours: 8 }),
      setConfig: (name, value) => { calls.push(`${name}=${value}`); },
      off: async () => { calls.push('off'); }, now: () => 5000, battery: async () => ({ percent: 50, discharging: true }),
      state: () => ({ awake: true, lid: true, note: null, config: { minBattery: 20, maxHours: 8 }, sessions: [{ agent: 'claude-code', state: 'working', startedAt: 0 }] }),
      check: async (report) => { report({ kind: 'ok', text: 'Fine' }); return true; }, ...options.actions,
    },
  });
  let now = 0;
  const wait = async (seconds) => { for (const end = now + seconds; now < end; now += 0.05) { app.frame(now); await null; } };
  const press = async (...keys) => { for (const key of keys) { app.key(key); await wait(1.2); } };
  const shows = (text) => app.screen.ch.map((c) => c || ' ').join('').includes(text);
  return { app, calls, wait, press, shows };
}

test('keys: arrows, several keys in one chunk, and a lone Escape', () => {
  assert.deepEqual(readKeys('\x1b[A\x1bOB\r'), ['up', 'down', 'enter']);
  assert.deepEqual(readKeys('\x1b'), ['back']);
  assert.deepEqual(readKeys('Q\x03'), ['q', 'quit']);
  assert.deepEqual(readKeys('\x1b[200~'), [], 'an unknown sequence is not read as Escape plus letters');
});

test('the canvas sends only what changed', () => {
  const s = new Screen(10, 3);
  s.begin(0x112233);
  assert.ok(s.flush().length > 0);
  s.begin(0x112233);
  assert.equal(s.flush(), '');
  s.begin(0x112233);
  s.text(2, 1, 'A', 0xffffff);
  const change = s.flush();
  assert.match(change, /^\x1b\[2;3H/);
  assert.ok(change.endsWith('A\x1b[0m') && change.length < 70, JSON.stringify(change));
});

test('256-colour terminals get palette numbers', () => {
  assert.equal(to256(0x000000), 16);
  assert.equal(to256(0xffffff), 231);
  const s = new Screen(2, 1, false);
  s.begin(0xff0000);
  assert.match(s.flush(), /48;5;196m/);
});

test('any key skips the opening, and it ends by itself', async () => {
  const a = open();
  await a.wait(1);
  assert.equal(a.app.name, 'intro');
  await a.press('enter');
  assert.equal(a.app.name, 'menu');
  const b = open();
  await b.wait(5);
  assert.equal(b.app.name, 'menu');
  assert.ok(b.shows('Start setup'));
});

test('the terminal receives the key hints when the opening ends by itself', () => {
  const { app } = open();
  let sent = '';
  for (let t = 0; t < 5; t += 0.05) sent += app.frame(t);
  assert.ok(sent.includes('choose') && sent.includes('quit'));
});

test('setup changes nothing until the last Enter', async () => {
  const { app, calls, press, shows } = open({ start: 'check' });
  await press('enter', 'enter');
  assert.equal(app.name, 'agent');
  await press('enter', 'right', 'down', 'left', 'enter');
  assert.equal(app.name, 'review');
  assert.ok(shows('25% battery, or after 7 h'));
  assert.deepEqual(calls, []);
  await press('enter');
  assert.deepEqual(calls, ['install', 'minBattery=25', 'maxHours=7']);
  assert.equal(app.name, 'finale');
  assert.match(app.summary[0], /Claude Code hooks added to .*settings\.json/);
  await press('back');
  assert.ok(app.done);
});

test('choosing another agent installs no hooks', async () => {
  const { calls, press, shows } = open({ start: 'check' });
  await press('enter', 'enter', 'down', 'enter', 'enter', 'enter');
  assert.deepEqual(calls, ['minBattery=20', 'maxHours=8']);
  assert.ok(shows('hexanova run -- <command>'));
});

test('a failed install says why and stays on the page', async () => {
  const agent = { id: 'x', name: 'X', file: '/x', installed: () => false, install() { throw new Error('settings.json is not valid JSON.'); } };
  const { app, press, shows } = open({ start: 'check', actions: { agents: [agent] } });
  await press('enter', 'enter', 'enter', 'enter', 'enter');
  assert.equal(app.name, 'review');
  assert.ok(shows('settings.json is not valid JSON.'));
  assert.deepEqual(app.summary, []);
});

test('an unsupported computer cannot go past the check', async () => {
  const { app, press, shows } = open({ start: 'check', actions: { check: async (report) => { report({ kind: 'fail', text: 'Not supported yet.' }); return false; } } });
  await press('enter', 'enter', 'enter');
  assert.equal(app.name, 'check');
  assert.ok(shows('Not supported yet.'));
});

test('limits stay inside their range', async () => {
  const { app, press } = open();
  await press('enter', 'down', 'down', 'enter');
  assert.equal(app.name, 'limits');
  await press(...Array(25).fill('left'), 'down', ...Array(25).fill('right'));
  assert.deepEqual(app.config, { minBattery: 5, maxHours: 24 });
});

test('the watch page shows the session and releases the lock', async () => {
  const { app, calls, press, shows } = open();
  await press('enter', 'down', 'enter');
  assert.equal(app.name, 'watch');
  assert.ok(shows('You can close the lid.') && shows('working, 5 s') && shows('Battery 50%'));
  await press('r');
  assert.deepEqual(calls, ['off']);
});

test('every page draws at every size, with and without motion', async () => {
  for (const [cols, rows] of [[MIN.cols, MIN.rows], [80, 24], [99, 29], [120, 30], [240, 70], [30, 5], [1, 1]])
    for (const still of [false, true]) {
      const { app, wait } = open({ cols, rows, still });
      for (const name of ['intro', 'menu', 'check', 'agent', 'limits', 'review', 'finale', 'watch'])
        for (const setup of [true, false]) { app.setup = setup; app.go(name); await wait(0.3); assert.equal(app.error, ''); assert.match(app.screen.ch.join(''), /^[\x20-\x7e]*$/, 'no emoji or special symbols'); }
    }
});

test('a small window explains itself and still lets you quit', async () => {
  const { app, press, shows } = open({ cols: 50, rows: 10 });
  await press('enter');
  assert.ok(shows('HEXANOVA needs a bigger window.'));
  app.key('q');
  assert.ok(app.done);
});

test('plain text wins for pipes, CI, NO_COLOR and small panes', () => {
  const tty = { isTTY: true, columns: 120, rows: 30, getColorDepth: () => 24 };
  const can = (env = {}, out = {}, stdin = { isTTY: true }) => canPlay({ stdin, stdout: { ...tty, ...out }, env });
  assert.equal(can(), true);
  for (const env of [{ CI: '1' }, { NO_COLOR: '1' }, { HEXANOVA_PLAIN: '1' }, { TERM: 'dumb' }]) assert.equal(can(env), false);
  assert.equal(can({}, { isTTY: false }), false);
  assert.equal(can({}, {}, { isTTY: false }), false);
  assert.equal(can({}, { rows: 15 }), false);
  assert.equal(can({}, { getColorDepth: () => 4 }), false);
});

test('durations read naturally', () => {
  assert.deepEqual([5000, 65000, 3720000].map(duration), ['5 s', '1 min 5 s', '1 h 2 min']);
});
