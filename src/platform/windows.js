import { run as realRun } from '../process.js';

// Closing the lid is a power plan action on Windows, so no keep-awake call can override it.
// These values live in the user's own power plan and need no administrator rights.
const SETTINGS = [
  ['SUB_BUTTONS', 'LIDACTION'],
  ['SUB_SLEEP', 'STANDBYIDLE'],
  ['SUB_SLEEP', 'HIBERNATEIDLE'],
];

export function windows({ run = realRun } = {}) {
  const powercfg = (...args) => run('powercfg.exe', args);
  const activeScheme = async () => (await powercfg('/getactivescheme')).match(/[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}/i)?.[0];

  // Labels are translated, so read by position: the last two hex values are AC, then DC.
  const read = async (scheme, group, setting) => {
    const hex = (await powercfg('/qh', scheme, group, setting)).match(/0x[0-9a-f]{8}/gi) ?? [];
    return hex.length < 2 ? null : { ac: Number(hex.at(-2)), dc: Number(hex.at(-1)) };
  };
  const write = async (scheme, group, setting, { ac, dc }) => {
    if (ac !== undefined) await powercfg('/setacvalueindex', scheme, group, setting, String(ac));
    if (dc !== undefined) await powercfg('/setdcvalueindex', scheme, group, setting, String(dc));
  };
  // Edits to a plan only take effect once it is activated again.
  const applyIfActive = async (scheme) => {
    if ((await activeScheme()) === scheme) await powercfg('/setactive', scheme);
  };

  return {
    name: 'windows',
    async snapshot() {
      const scheme = await activeScheme();
      if (!scheme) throw new Error('powercfg did not report an active power plan.');
      const values = {};
      for (const [group, setting] of SETTINGS) {
        const value = await read(scheme, group, setting).catch(() => null);
        if (value) values[setting] = value;
      }
      if (!values.LIDACTION) throw new Error('This power plan has no lid setting, or Windows blocks access to it.');
      return { scheme, values };
    },
    async acquire({ scheme, values }) {
      for (const [group, setting] of SETTINGS)
        if (values[setting]) await write(scheme, group, setting, { ac: 0, dc: 0 });
      await applyIfActive(scheme);
      return { lid: true };
    },
    async release({ scheme, values }) {
      for (const [group, setting] of SETTINGS) {
        const saved = values[setting];
        if (!saved) continue;
        const now = await read(scheme, group, setting);
        // Anything other than our 0 means the user changed it meanwhile. Their choice wins.
        await write(scheme, group, setting, {
          ac: now?.ac === 0 ? saved.ac : undefined,
          dc: now?.dc === 0 ? saved.dc : undefined,
        });
      }
      await applyIfActive(scheme);
    },
    async battery() {
      const out = await run('powershell.exe', ['-NoProfile', '-Command',
        'Get-CimInstance Win32_Battery | Select-Object -First 1 | ForEach-Object { "$($_.BatteryStatus) $($_.EstimatedChargeRemaining)" }']);
      const match = out.match(/(\d+) (\d+)/);
      return match && { percent: Number(match[2]), discharging: ['1', '4', '5'].includes(match[1]) };
    },
  };
}
