/* The maths behind the illustrated scenes. */

/** Moves toward a target at the same speed on any screen refresh rate. `tau` is the time constant in ms. */
export function damp(value: number, target: number, dt: number, tau: number) {
  const next = target + (value - target) * Math.exp(-dt / tau);
  return Math.abs(target - next) < 0.001 ? target : next;
}

/** 0 before `from`, 1 after `to`, linear in between. */
export const ramp = (v: number, from: number, to: number) => Math.min(Math.max((v - from) / (to - from), 0), 1);

/** Position of the moon in percent of the sky, for a night that runs from 0 to 1. */
export const moonAt = (t: number) => ({ x: 4 + 84 * t, y: 8 + 88 * (2 * t - 1) ** 2 });

export const bulbsLit = (progress: number) => Math.ceil(progress / 10);

/* The wire in "How it works". It runs level where a machine stands on it. */
const MACHINES = [0, 1, 2, 3].map((i) => (62 + 76 * (i + 0.36)) / 366);

/** Height of the wire in percent of its band, for a position from 0 to 1 along the track. */
export function wireY(u: number) {
  const level = Math.max(...MACHINES.map((m) => Math.exp(-(((u - m) / 0.04) ** 2))));
  return 50 + (1 - level) * (30 * Math.sin(u * 41 + 0.4) + 12 * Math.sin(u * 97));
}
