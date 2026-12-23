import fs from 'node:fs';
import { hold as realHold } from '../process.js';

const SUPPLIES = '/sys/class/power_supply';

export function parseSupply(type, capacity, status) {
  if (type.trim() !== 'Battery' || !/^\d+/.test(capacity)) return null;
  return { percent: Number(capacity), discharging: status.trim() === 'Discharging' };
}

export function linux({ hold = realHold, settleMs = 700 } = {}) {
  let child;
  // `cat` ends when our side of the pipe closes, so logind drops the lock even if we are killed.
  const inhibit = async (what) => {
    child = hold('systemd-inhibit', [`--what=${what}`, '--who=HEXANOVA', '--why=An AI agent is working', '--mode=block', 'cat']);
    await new Promise((r) => setTimeout(r, settleMs));
    return !child.exited;
  };

  return {
    name: 'linux',
    snapshot: async () => ({}),
    async acquire() {
      if (await inhibit('handle-lid-switch:idle')) return { lid: true };
      if (await inhibit('idle'))
        return { lid: false, note: 'logind refused the lid lock. Idle sleep is blocked, but closing the lid still sleeps.' };
      throw new Error('systemd-inhibit could not take a lock. HEXANOVA needs systemd-logind.');
    },
    async release() {
      child?.kill();
    },
    async battery() {
      const read = (name, file) => {
        try {
          return fs.readFileSync(`${SUPPLIES}/${name}/${file}`, 'utf8');
        } catch {
          return '';
        }
      };
      let names = [];
      try {
        names = fs.readdirSync(SUPPLIES).filter((n) => /^(BAT|CMB|macsmc-battery)/i.test(n));
      } catch {}
      return names.map((n) => parseSupply(read(n, 'type'), read(n, 'capacity'), read(n, 'status'))).find(Boolean) ?? null;
    },
  };
}
