import { linux } from './linux.js';
import { macos } from './macos.js';
import { windows } from './windows.js';

/** HEXANOVA_DRY_RUN=1 runs everything except the power changes. */
const dryRun = () => ({
  name: 'dry run',
  snapshot: async () => ({ dryRun: true }),
  acquire: async () => ({ lid: true, note: 'Dry run: no power setting was changed.' }),
  release: async () => {},
  battery: async () => null,
});

export function createBackend() {
  if (process.env.HEXANOVA_DRY_RUN === '1') return dryRun();
  const create = { win32: windows, darwin: macos, linux }[process.platform];
  if (!create) throw new Error(`HEXANOVA does not support ${process.platform} yet.`);
  return create();
}
