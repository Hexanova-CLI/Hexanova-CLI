import test from 'node:test';
import assert from 'node:assert/strict';
import { windows } from '../src/platform/windows.js';
import { macos, sudoersRule } from '../src/platform/macos.js';
import { linux, parseSupply } from '../src/platform/linux.js';

const GUID = '381b4222-f694-41f0-9685-ff5bb260df2e';
const OTHER = '8c5e7fda-e8bf-4a96-9a85-a6e23a8c635c';

/** A stand-in for powercfg.exe that keeps real state, so tests assert on settings, not calls. */
function fakePowercfg(initial) {
  const state = structuredClone(initial);
  const hex = (n) => '0x' + n.toString(16).padStart(8, '0');
  const run = async (_cmd, args) => {
    const [op, scheme, , setting, value] = args;
    if (op === '/getactivescheme') return `GUID Skema Daya: ${state.active}  (Balanced)`;
    if (op === '/qh') {
      const s = state.schemes[scheme][setting];
      // Labels are localized on real machines; only the order of the hex values is stable.
      return s ? `Minimum: 0x00000000\nMaximum: 0xffffffff\nIndeks AC: ${hex(s.ac)}\nIndeks DC: ${hex(s.dc)}\n` : 'none';
    }
    if (op === '/setacvalueindex') state.schemes[scheme][setting].ac = Number(value);
    if (op === '/setdcvalueindex') state.schemes[scheme][setting].dc = Number(value);
    if (op === '/setactive') state.active = scheme;
    return '';
  };
  return { state, run };
}
const plan = () => ({
  LIDACTION: { ac: 1, dc: 2 }, STANDBYIDLE: { ac: 7200, dc: 600 }, HIBERNATEIDLE: { ac: 0, dc: 0 },
});

test('windows: acquire disables lid and idle sleep, release puts the exact values back', async () => {
  const { state, run } = fakePowercfg({ active: GUID, schemes: { [GUID]: plan() } });
  const backend = windows({ run });
  const saved = await backend.snapshot();
  await backend.acquire(saved);
  assert.deepEqual(state.schemes[GUID].LIDACTION, { ac: 0, dc: 0 });
  assert.deepEqual(state.schemes[GUID].STANDBYIDLE, { ac: 0, dc: 0 });
  await backend.release(JSON.parse(JSON.stringify(saved)));
  assert.deepEqual(state.schemes[GUID], plan());
});

test('windows: release keeps a value the user changed while the lock was held', async () => {
  const { state, run } = fakePowercfg({ active: GUID, schemes: { [GUID]: plan() } });
  const backend = windows({ run });
  const saved = await backend.snapshot();
  await backend.acquire(saved);
  state.schemes[GUID].LIDACTION.ac = 3;
  await backend.release(saved);
  assert.deepEqual(state.schemes[GUID].LIDACTION, { ac: 3, dc: 2 });
});

test('windows: release does not switch back to a power plan the user has left', async () => {
  const { state, run } = fakePowercfg({ active: GUID, schemes: { [GUID]: plan(), [OTHER]: plan() } });
  const backend = windows({ run });
  const saved = await backend.snapshot();
  await backend.acquire(saved);
  state.active = OTHER;
  await backend.release(saved);
  assert.equal(state.active, OTHER);
  assert.deepEqual(state.schemes[GUID], plan());
});

test('windows: a missing setting is skipped', async () => {
  const { LIDACTION, STANDBYIDLE } = plan();
  const { state, run } = fakePowercfg({ active: GUID, schemes: { [GUID]: { LIDACTION, STANDBYIDLE } } });
  const backend = windows({ run });
  const saved = await backend.snapshot();
  await backend.acquire(saved);
  await backend.release(saved);
  assert.deepEqual(state.schemes[GUID], { LIDACTION, STANDBYIDLE });
});

test('windows: reads the battery, and reports none on a desktop', async () => {
  const at = (out) => windows({ run: async () => out }).battery();
  assert.deepEqual(await at('1 42'), { percent: 42, discharging: true });
  assert.deepEqual(await at('2 90'), { percent: 90, discharging: false });
  assert.equal(await at(''), null);
});

function fakePmset({ sudo = true, disabled = 0 } = {}) {
  const state = { disabled };
  const run = async (cmd, args) => {
    if (cmd === 'sudo') {
      if (!sudo) throw new Error('sudo: a password is required');
      state.disabled = Number(args.at(-1));
      return '';
    }
    if (args[1] === 'batt') return "Now drawing from 'Battery Power'\n -InternalBattery-0 (id=1)\t85%; discharging; 4:12 remaining";
    return `System-wide power settings:\n SleepDisabled\t\t${state.disabled}\nCurrently in use:\n sleep 1`;
  };
  return { state, run };
}
const noChild = () => ({ kill() {}, exited: false });

test('macos: disables sleep with permission and restores it', async () => {
  const { state, run } = fakePmset();
  const backend = macos({ run, hold: noChild });
  const saved = await backend.snapshot();
  assert.deepEqual(await backend.acquire(saved), { lid: true });
  assert.equal(state.disabled, 1);
  await backend.release(saved);
  assert.equal(state.disabled, 0);
});

test('macos: without permission it says the lid is not covered', async () => {
  const { state, run } = fakePmset({ sudo: false });
  const backend = macos({ run, hold: noChild });
  const result = await backend.acquire(await backend.snapshot());
  assert.equal(result.lid, false);
  assert.match(result.note, /hexanova permit/);
  assert.equal(state.disabled, 0);
});

test('macos: leaves sleep disabled if the user had already disabled it', async () => {
  const { state, run } = fakePmset({ disabled: 1 });
  const backend = macos({ run, hold: noChild });
  const saved = await backend.snapshot();
  await backend.acquire(saved);
  await backend.release(saved);
  assert.equal(state.disabled, 1);
});

test('macos: reads the battery', async () => {
  assert.deepEqual(await macos({ run: fakePmset().run, hold: noChild }).battery(), { percent: 85, discharging: true });
});

test('macos: sudoers rule allows two exact commands and refuses odd user names', () => {
  assert.equal(
    sudoersRule('ana'),
    'ana ALL=(root) NOPASSWD: /usr/bin/pmset -a disablesleep 0, /usr/bin/pmset -a disablesleep 1\n',
  );
  assert.throws(() => sudoersRule('ana ALL=(ALL) ALL\nx'), /user name/);
});

test('linux: falls back to an idle lock when the lid lock is refused', async () => {
  const tried = [];
  const hold = (_cmd, args) => {
    const what = args.find((a) => a.startsWith('--what='));
    tried.push(what);
    return { kill() {}, exited: what.includes('lid') };
  };
  const result = await linux({ hold, settleMs: 1 }).acquire({});
  assert.equal(result.lid, false);
  assert.deepEqual(tried, ['--what=handle-lid-switch:idle', '--what=idle']);
});

test('linux: covers the lid when the lock is granted', async () => {
  assert.deepEqual(await linux({ hold: noChild, settleMs: 1 }).acquire({}), { lid: true });
});

test('linux: throws when no lock can be held at all', async () => {
  await assert.rejects(linux({ hold: () => ({ kill() {}, exited: true }), settleMs: 1 }).acquire({}), /systemd-inhibit/);
});

test('linux: parses a battery', () => {
  assert.deepEqual(parseSupply('Battery\n', '61\n', 'Discharging\n'), { percent: 61, discharging: true });
  assert.equal(parseSupply('Mains\n', '', ''), null);
});
