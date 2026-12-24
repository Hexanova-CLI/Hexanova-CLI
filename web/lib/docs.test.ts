import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { test } from 'node:test';
import { COMMANDS, LIMITS, TOPICS, VARIABLES } from './docs.ts';

const root = path.resolve(import.meta.dirname, '../..');
const words = (command: string) => command.split(' [')[0].split(' <')[0].trim();

test('the docs list exactly the commands the tool has', () => {
  const help = execFileSync(process.execPath, [path.join(root, 'bin/hexanova.js'), 'help'], { encoding: 'utf8' });
  const real = [...help.matchAll(/^ {2}(hexanova.*?)(?: {2,}|$)/gm)].map((m) => words(m[1]));
  assert.ok(real.length > 5);
  assert.deepEqual(COMMANDS.map((c) => words(c.command)).sort(), real.sort());
});

test('the limits match the tool', async () => {
  const { LIMITS: real } = await import('../../src/store.js' as string);
  assert.deepEqual(Object.fromEntries(Object.entries(LIMITS).map(([k, { text: _, ...l }]) => [k, l])), real);
});

test('every environment variable the tool reads is documented', () => {
  const files = fs.readdirSync(path.join(root, 'src'), { recursive: true, encoding: 'utf8' }).filter((f) => f.endsWith('.js'));
  const real = new Set(files.flatMap((f) => fs.readFileSync(path.join(root, 'src', f), 'utf8').match(/HEXANOVA_[A-Z_]+/g) ?? []));
  assert.deepEqual(VARIABLES.map((v) => v.name.split('=')[0]).sort(), [...real].sort());
});

test('every topic in the contents exists on the page once', () => {
  const page = fs.readFileSync(path.join(root, 'web/app/docs/page.tsx'), 'utf8');
  for (const [id] of TOPICS) assert.equal(page.split(`<Topic id="${id}"`).length, 2, id);
});
