import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { claudeCode } from '../src/agents/claude-code.js';
import { pickAgent } from '../src/process.js';

const tmp = () => fs.mkdtempSync(path.join(os.tmpdir(), 'hexanova-agent-'));
const read = (dir) => JSON.parse(fs.readFileSync(path.join(dir, 'settings.json'), 'utf8'));
const mine = { model: 'x', hooks: { Stop: [{ hooks: [{ type: 'command', command: 'say done' }] }] } };

test('install then remove leaves the user settings as they were', () => {
  const dir = tmp();
  fs.writeFileSync(path.join(dir, 'settings.json'), JSON.stringify(mine));
  const agent = claudeCode({ dir });
  agent.install();
  assert.equal(agent.installed(), true);
  assert.equal(read(dir).hooks.Stop.length, 2);
  agent.remove();
  assert.deepEqual(read(dir), mine);
  assert.equal(agent.installed(), false);
});

test('installing twice adds one hook per event', () => {
  const dir = tmp();
  const agent = claudeCode({ dir });
  agent.install();
  agent.install();
  assert.equal(read(dir).hooks.UserPromptSubmit.length, 1);
});

test('refuses to touch a settings file it cannot parse', () => {
  const dir = tmp();
  fs.writeFileSync(path.join(dir, 'settings.json'), '{ broken');
  assert.throws(() => claudeCode({ dir }).install(), /not valid JSON/);
  assert.equal(fs.readFileSync(path.join(dir, 'settings.json'), 'utf8'), '{ broken');
});

test('maps hook events to session changes', () => {
  const agent = claudeCode({ dir: tmp() });
  const on = (hook_event_name) => agent.parse({ hook_event_name, session_id: 's1' });
  assert.deepEqual(on('SessionStart'), { id: 's1', action: 'register' });
  assert.deepEqual(on('UserPromptSubmit'), { id: 's1', action: 'start' });
  assert.deepEqual(on('Stop'), { id: 's1', action: 'stop' });
  assert.deepEqual(on('StopFailure'), { id: 's1', action: 'stop' });
  assert.deepEqual(on('SessionEnd'), { id: 's1', action: 'end' });
  assert.equal(on('SomethingNew'), null);
});

test('finds the agent behind the shells that launched the hook', () => {
  const procs = [
    { pid: 1, ppid: 0, name: 'explorer.exe' },
    { pid: 2, ppid: 1, name: 'claude.exe' },
    { pid: 3, ppid: 2, name: 'C:\\Program Files\\Git\\bin\\bash.exe' },
    { pid: 4, ppid: 3, name: '/bin/sh' },
    { pid: 5, ppid: 4, name: 'node.exe' },
  ];
  assert.equal(pickAgent(procs, 5), 2);
  assert.equal(pickAgent([{ pid: 5, ppid: 99, name: 'node' }], 5), null);
});
