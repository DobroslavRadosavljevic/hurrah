import { resolveColors, toRgba } from "../colors.ts";
import type { Behavior } from "../types.ts";
import { progress } from "./curve.ts";

/** How many colors the ramp holds: past about 32 steps no eye sees a band. */
const STEPS = 32;

/**
 * Color over the particle's life, through `colors` spread evenly from birth to death, in place of
 * its own color: an ember that cools from yellow to red, a spark that goes white to blue. Any CSS
 * color works, `var()` too (read at the page root). The ramp is 32 ready canvas colors, so a
 * frame only picks one: no parsing per frame. It is built when the page is idle after the
 * behavior is made (building it on the first draw cost one 67ms frame at 4x CPU slowdown: a
 * pixel read per stop), or on first draw if that comes sooner.
 */
export function colorOverLife(...colors: string[]): Behavior {
  let ramp: string[] | undefined;
  const build = () => {
    const stops = resolveColors(colors, document.documentElement).map(toRgba);
    return Array.from({ length: STEPS }, (_, index) => {
      const position = (index / (STEPS - 1)) * (stops.length - 1);
      const from = stops[Math.floor(position)]!;
      const to = stops[Math.min(stops.length - 1, Math.floor(position) + 1)]!;
      const mix = position - Math.floor(position);
      const channel = (n: number) => from[n]! + (to[n]! - from[n]!) * mix;
      return `rgb(${Math.round(channel(0))} ${Math.round(channel(1))} ${Math.round(channel(2))} / ${channel(3).toFixed(3)})`;
    });
  };
  if (typeof document !== "undefined") {
    (globalThis.requestIdleCallback ?? setTimeout)(() => (ramp ??= build()));
  }
  return {
    look(p, look) {
      ramp ??= build();
      look.color = ramp[Math.round(progress(p) * (STEPS - 1))]!;
    },
  };
}
