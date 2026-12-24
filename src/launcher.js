import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

// A global install on Windows lives in <prefix>/node_modules/@hexanova/cli, and its launchers in <prefix>.
const PREFIX = fileURLToPath(new URL('../../../../', import.meta.url));

/**
 * npm writes hexanova.cmd and hexanova.ps1 on Windows. PowerShell prefers the .ps1 one, and refuses
 * to run it under the default script policy. Without it, PowerShell uses hexanova.cmd, which always works.
 * Runs after an install, and again on normal use because npm can be told to skip install scripts.
 */
export function removeBlockedLauncher({ platform = process.platform, prefix = PREFIX } = {}) {
  if (platform !== 'win32') return false;
  const file = path.join(prefix, 'hexanova.ps1');
  try {
    // Only the launcher npm made for this package, and only while the .cmd one is there to replace it.
    if (!/@hexanova[\\/]cli[\\/]/.test(fs.readFileSync(file, 'utf8')) || !fs.existsSync(path.join(prefix, 'hexanova.cmd'))) return false;
    fs.rmSync(file);
    return true;
  } catch {
    return false; // Usually there is nothing to remove. Never fail a command over this.
  }
}
