const HOUR = 3600_000;

/** Pure decision: should the sleep lock be held right now, and which sessions are over? */
export function decide({ sessions, now, battery, config, isAlive }) {
  const ended = [];
  const released = [];
  let hold = false;
  const batteryLow = battery?.discharging && battery.percent <= config.minBattery;

  for (const s of sessions) {
    // ponytail: a recycled pid could look alive; maxHours bounds that. Compare start times if it ever bites.
    if (s.pid && !isAlive(s.pid)) ended.push(s.id);
    else if (s.state !== 'working') continue;
    else if (batteryLow) released.push({ id: s.id, reason: `battery at ${battery.percent}%` });
    else if (now - s.startedAt >= config.maxHours * HOUR)
      released.push({ id: s.id, reason: `maximum duration reached (${config.maxHours} h)` });
    else hold = true;
  }
  return { hold, ended, released };
}
