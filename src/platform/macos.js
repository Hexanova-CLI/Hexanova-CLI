import os from 'node:os';
import { hold as realHold, run as realRun } from '../process.js';

export const SUDOERS = '/etc/sudoers.d/hexanova';

/** The whole permission: two exact commands, nothing else. */
export function sudoersRule(user = os.userInfo().username) {
  if (!/^[a-z_][a-z0-9_.-]*$/i.test(user)) throw new Error(`Cannot write a sudo rule for the user name "${user}".`);
  return `${user} ALL=(root) NOPASSWD: /usr/bin/pmset -a disablesleep 0, /usr/bin/pmset -a disablesleep 1\n`;
}

export function macos({ run = realRun, hold = realHold } = {}) {
  let child;
  const setDisabled = (value) => run('sudo', ['-n', '/usr/bin/pmset', '-a', 'disablesleep', String(value)]);
  const readDisabled = async () => Number((await run('pmset', ['-g'])).match(/SleepDisabled\s+(\d)/)?.[1] ?? 0);

  return {
    name: 'macos',
    snapshot: async () => ({ disablesleep: await readDisabled() }),
    async acquire() {
      child = hold('caffeinate', ['-i', '-s', '-w', String(process.pid)]);
      try {
        await setDisabled(1);
        return { lid: true };
      } catch {
        return { lid: false, note: 'Idle sleep is blocked, but closing the lid still sleeps. Run "hexanova permit" once.' };
      }
    },
    async release({ disablesleep }) {
      child?.kill();
      if (disablesleep === 0 && (await readDisabled()) === 1) await setDisabled(0);
    },
    async battery() {
      const out = await run('pmset', ['-g', 'batt']);
      const percent = out.match(/(\d+)%/);
      return percent && { percent: Number(percent[1]), discharging: /;\s*discharging/.test(out) };
    },
  };
}
