import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { writeJson } from '../store.js';

const BIN = fileURLToPath(new URL('../../bin/hexanova.js', import.meta.url));
const ACTIONS = {
  SessionStart: 'register',
  UserPromptSubmit: 'start',
  Stop: 'stop',
  StopFailure: 'stop',
  SessionEnd: 'end',
};
const isOurs = (hook) => hook.args?.[1] === 'hook' && /hexanova\.js$/.test(hook.args[0]);

export function claudeCode({ dir = process.env.CLAUDE_CONFIG_DIR || path.join(os.homedir(), '.claude') } = {}) {
  const file = path.join(dir, 'settings.json');

  const load = () => {
    if (!fs.existsSync(file)) return {};
    try {
      return JSON.parse(fs.readFileSync(file, 'utf8'));
    } catch {
      throw new Error(`${file} is not valid JSON. Fix it first; HEXANOVA left it untouched.`);
    }
  };
  const withoutOurs = (settings) => {
    const hooks = {};
    for (const [event, groups] of Object.entries(settings.hooks ?? {})) {
      const kept = groups
        .map((g) => ({ ...g, hooks: (g.hooks ?? []).filter((h) => !isOurs(h)) }))
        .filter((g, i) => g.hooks.length || !groups[i].hooks?.length);
      if (kept.length || !groups.length) hooks[event] = kept;
    }
    const { hooks: _, ...rest } = settings;
    return Object.keys(hooks).length ? { ...rest, hooks } : rest;
  };

  return {
    id: 'claude-code',
    name: 'Claude Code',
    file,
    installed: () => JSON.stringify(load()) !== JSON.stringify(withoutOurs(load())),
    install() {
      const settings = withoutOurs(load());
      settings.hooks ??= {};
      for (const event of Object.keys(ACTIONS))
        (settings.hooks[event] ??= []).push({
          // Exec form: no shell, so paths with spaces are safe on every OS.
          hooks: [{ type: 'command', command: process.execPath, args: [BIN, 'hook', 'claude-code'], timeout: 15 }],
        });
      writeJson(file, settings);
    },
    remove() {
      if (fs.existsSync(file) && this.installed()) writeJson(file, withoutOurs(load()));
    },
    /** Turn a hook payload into { id, action }, or null when the event does not matter. */
    parse(payload) {
      const action = Object.hasOwn(ACTIONS, payload.hook_event_name) && ACTIONS[payload.hook_event_name];
      return action && payload.session_id ? { id: payload.session_id, action } : null;
    },
  };
}
