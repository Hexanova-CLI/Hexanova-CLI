import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { test } from 'node:test';
import { removeBlockedLauncher } from '../src/launcher.js';

const ROOT = path.resolve(import.meta.dirname, '..');
const OURS = '& "$basedir/node$exe"  "$basedir/node_modules/@hexanova/cli/bin/hexanova.js" $args';

function setup(t, ps1 = OURS, { cmd = true } = {}) {
  const prefix = fs.mkdtempSync(path.join(os.tmpdir(), 'hx-launch-'));
  t.after(() => fs.rmSync(prefix, { recursive: true, force: true }));
  fs.writeFileSync(path.join(prefix, 'hexanova.ps1'), ps1);
  if (cmd) fs.writeFileSync(path.join(prefix, 'hexanova.cmd'), 'cmd');
  return { prefix, left: () => fs.existsSync(path.join(prefix, 'hexanova.ps1')) };
}

test('on Windows the launcher that PowerShell blocks is removed', (t) => {
  const { prefix, left } = setup(t);
  assert.equal(removeBlockedLauncher({ platform: 'win32', prefix }), true);
  assert.equal(left(), false);
  assert.equal(removeBlockedLauncher({ platform: 'win32', prefix }), false);
});

test('the launcher stays when it is not ours, not on Windows, or has no .cmd next to it', (t) => {
  for (const [platform, dir] of [['win32', setup(t, '& "$basedir/node_modules/other/cli.js"')], ['linux', setup(t)], ['win32', setup(t, OURS, { cmd: false })]]) {
    assert.equal(removeBlockedLauncher({ platform, prefix: dir.prefix }), false);
    assert.equal(dir.left(), true);
  }
});

test('an installed copy finds its own launcher, after install and on first use', { skip: process.platform !== 'win32' }, (t) => {
  for (const args of [['scripts/postinstall.js'], ['bin/hexanova.js', '--version']]) {
    const { prefix, left } = setup(t);
    const pkg = path.join(prefix, 'node_modules/@hexanova/cli');
    for (const part of ['bin', 'src', 'scripts', 'package.json']) fs.cpSync(path.join(ROOT, part), path.join(pkg, part), { recursive: true });
    execFileSync(process.execPath, args, { cwd: pkg });
    assert.equal(left(), false, args[0]);
  }
});
