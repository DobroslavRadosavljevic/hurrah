import type { Particle } from "../types.ts";

/** How far `p` is through its life, 0 to 1. */
export const progress = (p: Particle): number => Math.min(1, Math.max(0, p.age / p.life));

/**
 * The value at `t` (0 to 1) of stops spread evenly over a life: `[1, 0]` falls from 1 to 0,
 * `[0, 1, 1, 0]` rises in the first third and falls in the last. Linear between stops.
 */
export function at(stops: readonly number[], t: number): number {
  const last = stops.length - 1;
  if (last < 1) {
    return stops[0] ?? 1;
  }
  const position = t * last;
  const index = Math.max(0, Math.min(last - 1, Math.floor(position)));
  const from = stops[index]!;
  return from + (stops[index + 1]! - from) * (position - index);
}
