import { resolveColors, toRgba } from "../colors.ts";
import type { Behavior } from "../types.ts";
import { at, progress } from "./curve.ts";

/** How many colors a color ramp holds: past about 32 steps no eye sees a band. */
const STEPS = 32;

/** A 32-color ramp through `colors`, as ready canvas colors. */
function build(colors: readonly string[]): string[] {
  const stops = resolveColors(colors, document.documentElement).map(toRgba);
  return Array.from({ length: STEPS }, (_, index) => {
    const position = (index / (STEPS - 1)) * (stops.length - 1);
    const from = stops[Math.floor(position)]!;
    const to = stops[Math.min(stops.length - 1, Math.floor(position) + 1)]!;
    const mix = position - Math.floor(position);
    const channel = (n: number) => from[n]! + (to[n]! - from[n]!) * mix;
    return `rgb(${Math.round(channel(0))} ${Math.round(channel(1))} ${Math.round(channel(2))} / ${channel(3).toFixed(3)})`;
  });
}

/** What `over()` changes, each as stops spread evenly from birth to death. */
export type OverOptions = {
  /** Opacity stops, times the end fade: `[0, 1, 1, 0]` fades in, holds, fades out. */
  alpha?: readonly number[];
  /** Size stops, times the particle's size: `[1, 0]` shrinks away. */
  size?: readonly number[];
  /** Color stops, in place of the particle's own color: any CSS color, `var()` too (read at the page root). */
  color?: readonly string[];
  /** Bends time before the stops are read: `(t) => t * t` lingers at the start. Default linear. */
  ease?: (t: number) => number;
};

/**
 * Changes how particles look over their life: opacity, size and color, each through stops spread
 * evenly from birth to death. One behavior for every property, so a new one is a new key, not a
 * new behavior.
 * ```ts
 * burst({ behaviors: [over({ size: [1, 0.3], color: ["#fff", "#38bdf8", "#1e3a8a"] })] });
 * ```
 * A color ramp is 32 ready canvas colors, so a frame only picks one: no parsing per frame. It is
 * built when the page is idle after the behavior is made (building it on the first draw cost one
 * 67ms frame at 4x CPU slowdown: a pixel read per stop), or on first draw if that comes sooner.
 */
export function over({ alpha, size, color, ease }: OverOptions): Behavior {
  let ramp: string[] | undefined;
  if (color && typeof document !== "undefined") {
    (globalThis.requestIdleCallback ?? setTimeout)(() => {
      ramp ??= build(color);
    });
  }
  return {
    look(p, look) {
      const t = ease ? ease(progress(p)) : progress(p);
      if (alpha) {
        look.alpha *= at(alpha, t);
      }
      if (size) {
        look.scale *= at(size, t);
      }
      if (color) {
        ramp ??= build(color);
        look.color = ramp[Math.round(Math.min(1, Math.max(0, t)) * (STEPS - 1))]!;
      }
    },
  };
}
