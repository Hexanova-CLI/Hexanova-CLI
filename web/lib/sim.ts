/* The rules behind the three simulations on the page. They mirror src/policy.js in the tool. */

export type Action = 'start' | 'lid' | 'finish' | 'kill' | 'reset';
export type Sim = {
  agent: 'none' | 'working' | 'finished' | 'killed';
  lid: 'open' | 'closed';
  /** normal: sleep settings apply. awake: the lock is on. asleep: the laptop is sleeping. */
  power: 'normal' | 'awake' | 'asleep';
  log: { id: number; text: string }[];
};

export const initial: Sim = {
  agent: 'none', lid: 'open', power: 'normal',
  log: [{ id: 0, text: 'Laptop on. Normal sleep settings apply.' }],
};

export function step(s: Sim, action: Action): Sim {
  const next = (change: Partial<Sim>, ...lines: string[]): Sim => {
    const last = s.log.at(-1)!.id;
    return { ...s, ...change, log: [...s.log, ...lines.map((text, i) => ({ id: last + 1 + i, text }))].slice(-7) };
  };
  switch (action) {
    case 'reset':
      return initial;
    case 'start':
      if (s.power === 'asleep') return next({}, 'The laptop is asleep. Open the lid first.');
      if (s.agent === 'working') return next({}, 'The agent is already working.');
      return next({ agent: 'working', power: 'awake' }, 'Prompt sent. The agent starts working.', 'Settings saved. Sleep lock on.');
    case 'lid':
      if (s.lid === 'closed')
        return next({ lid: 'open', power: s.power === 'asleep' ? 'normal' : s.power }, s.power === 'asleep' ? 'Lid opened. The laptop wakes up.' : 'Lid opened. The agent never stopped.');
      return s.power === 'awake'
        ? next({ lid: 'closed' }, 'Lid closed. The lock holds and the agent keeps working.')
        : next({ lid: 'closed', power: 'asleep' }, 'Lid closed. Nothing holds the lock, so the laptop sleeps.');
    case 'finish':
    case 'kill': {
      if (s.agent !== 'working') return next({}, 'No agent is running. Start the agent first.');
      const asleep = s.lid === 'closed';
      return next(
        { agent: action === 'finish' ? 'finished' : 'killed', power: asleep ? 'asleep' : 'normal' },
        action === 'finish' ? 'Task finished.' : 'Agent process is gone. HEXANOVA notices within a second or two.',
        'Settings restored. Sleep lock off.',
        ...(asleep ? ['The lid is closed, so the laptop goes to sleep.'] : []),
      );
    }
  }
}

/* One night, in minutes after 23:00. */
export const NIGHT = { length: 480, start: 10, lid: 20, work: 210 };
export const NIGHT_DONE = NIGHT.start + NIGHT.work;
type Track = { state: 'waiting' | 'working' | 'asleep' | 'done'; progress: number };

export function clock(minutes: number) {
  const t = (23 * 60 + minutes) % 1440;
  return `${String(Math.floor(t / 60)).padStart(2, '0')}:${String(t % 60).padStart(2, '0')}`;
}

export function nightAt(minutes: number): { without: Track; with: Track } {
  const progress = (until: number) => Math.round((Math.min(Math.max(until - NIGHT.start, 0), NIGHT.work) / NIGHT.work) * 100);
  if (minutes < NIGHT.start) return { without: { state: 'waiting', progress: 0 }, with: { state: 'waiting', progress: 0 } };
  return {
    without: { state: minutes < NIGHT.lid ? 'working' : 'asleep', progress: progress(Math.min(minutes, NIGHT.lid)) },
    with: { state: minutes < NIGHT_DONE ? 'working' : 'done', progress: progress(minutes) },
  };
}

/* The safety chart assumes a battery that lasts this long under load. */
export const BATTERY_HOURS = 6;

export function releasePoint({ floor, maxHours, plugged }: { floor: number; maxHours: number; plugged: boolean }) {
  const batteryHours = plugged ? Infinity : ((100 - floor) / 100) * BATTERY_HOURS;
  const hours = Math.min(batteryHours, maxHours);
  return {
    hours: Math.round(hours * 100) / 100,
    reason: batteryHours <= maxHours ? ('battery' as const) : ('time' as const),
    battery: plugged ? 100 : Math.round(100 - (hours / BATTERY_HOURS) * 100),
  };
}
