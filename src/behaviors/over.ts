import { resolveColors, toRgba } from "../colors.ts";
import { easing } from "../easing.ts";
import type { Easing } from "../easing.ts";
import type { Behavior, Particle } from "../types.ts";
import { at, progress } from "./curve.ts";

const STEPS = 32;
const radians = Math.PI / 180;

/** Values are either evenly spaced, or pairs of [fraction of lifetime, value]. */
type Stops<T> = readonly T[] | readonly (readonly [number, T])[];
type Numbers = Stops<number>;
export type OverOptions = {
  alpha?: Numbers;
  opacity?: Numbers;
  size?: Numbers;
  scaleX?: Numbers;
  scaleY?: Numbers;
  /** Stretch along the local x axis. */
  stretch?: Numbers;
  /** Rotation and skew angles use degrees. */
  rotation?: Numbers;
  skewX?: Numbers;
  skewY?: Numbers;
  brightness?: Numbers;
  blur?: Numbers;
  temperature?: Numbers;
  gravity?: Numbers;
  drag?: Numbers;
  wind?: Numbers;
  /** Absolute speed in CSS pixels per simulation step. */
  speed?: Numbers;
  color?: Stops<string>;
  ease?: Easing | keyof typeof easing;
};

/** Validate and split once. The common evenly spaced path only needs the original array. */
function split<T extends string | number>(stops: Stops<T>) {
  if (!stops.length) {
    throw new RangeError("hurrah over: supply at least one stop.");
  }
  if (!Array.isArray(stops[0])) {
    return { values: stops as readonly T[], times: undefined };
  }
  const values: T[] = [];
  const times: number[] = [];
  for (const stop of stops as readonly (readonly [number, T])[]) {
    const [time, value] = stop;
    if (!Number.isFinite(time) || time < 0 || time > 1 || time <= (times.at(-1) ?? -1)) {
      throw new RangeError("hurrah over: keyframe times must increase from 0 to 1.");
    }
    times.push(time);
    values.push(value);
  }
  return { values, times };
}

/** Translate explicit timing to the equivalent position in an evenly spaced array. */
function position(times: readonly number[] | undefined, t: number) {
  if (!times) {
    return t;
  }
  if (t <= times[0]!) {
    return 0;
  }
  for (let i = 1; i < times.length; i++) {
    if (t <= times[i]!) {
      const start = times[i - 1]!;
      return (i - 1 + (t - start) / (times[i]! - start)) / (times.length - 1);
    }
  }
  return 1;
}

function track(stops: Numbers | undefined): Easing | undefined {
  if (!stops) {
    return undefined;
  }
  const { times, values } = split(stops);
  if (!values.every(Number.isFinite)) {
    throw new RangeError("hurrah over: stops must be finite.");
  }
  return (t) => at(values, position(times, t));
}

/** Precompute colors once so drawing needs no DOM lookups or CSS parsing. */
function ramp(stops: Stops<string>) {
  const { times, values } = split(stops);
  let palette: string[] | undefined;
  const build = () => {
    const colors = resolveColors(values, document.documentElement).map(toRgba);
    return Array.from({ length: STEPS }, (_, i) => {
      const index = position(times, i / (STEPS - 1)) * (colors.length - 1);
      const from = colors[Math.floor(index)]!;
      const to = colors[Math.ceil(index)]!;
      const mix = index - Math.floor(index);
      const channel = (n: number) => from[n]! + (to[n]! - from[n]!) * mix;
      return `rgb(${Math.round(channel(0))} ${Math.round(channel(1))} ${Math.round(channel(2))} / ${channel(3).toFixed(3)})`;
    });
  };
  if (typeof document !== "undefined") {
    (globalThis.requestIdleCallback ?? setTimeout)(() => {
      palette ??= build();
    });
  }
  return (t: number) =>
    (palette ??= build())[Math.round(Math.min(1, Math.max(0, t)) * (STEPS - 1))]!;
}

/**
 * Animate appearance and physics across each particle's lifetime.
 * Simple arrays use even spacing. A pair like [0.2, 1.5] sets a value at 20%.
 */
export function over(options: OverOptions): Behavior {
  const { ease } = options;
  const warp = typeof ease === "string" ? easing[ease] : (ease ?? easing.linear);
  const alpha = track(options.alpha ?? options.opacity);
  const size = track(options.size);
  const scaleX = track(options.scaleX ?? options.stretch);
  const scaleY = track(options.scaleY);
  const rotation = track(options.rotation);
  const skewX = track(options.skewX);
  const skewY = track(options.skewY);
  const blur = track(options.blur);
  const brightness = track(options.brightness);
  const temperature = track(options.temperature);
  const color = options.color ? ramp(options.color) : undefined;
  const gravity = track(options.gravity);
  const drag = track(options.drag);
  const wind = track(options.wind);
  const speed = track(options.speed);
  const behavior: Behavior = {
    look(p, look) {
      const t = warp(progress(p));
      if (alpha) {
        look.alpha *= alpha(t);
      }
      if (size) {
        look.scale *= size(t);
      }
      if (color) {
        look.color = color(t);
      }
      if (scaleX) {
        look.scaleX = (look.scaleX ?? 1) * scaleX(t);
      }
      if (scaleY) {
        look.scaleY = (look.scaleY ?? 1) * scaleY(t);
      }
      if (rotation) {
        look.rotation = (look.rotation ?? 0) + rotation(t) * radians;
      }
      if (skewX) {
        look.skewX = (look.skewX ?? 0) + skewX(t) * radians;
      }
      if (skewY) {
        look.skewY = (look.skewY ?? 0) + skewY(t) * radians;
      }
      if (blur) {
        look.blur = Math.max(0, blur(t));
      }
      if (brightness) {
        look.brightness = Math.max(0, brightness(t));
      }
      if (temperature) {
        look.temperature = Math.max(-1, Math.min(1, temperature(t)));
      }
    },
  };
  if (gravity || wind || drag || speed) {
    const headings = speed ? new WeakMap<Particle, number>() : undefined;
    const apply = (p: Particle) => {
      const t = warp(progress(p));
      if (gravity) {
        p.gravity = gravity(t) * 0.22;
      }
      if (wind) {
        p.wind = wind(t);
      }
      if (drag) {
        p.drag = drag(t);
      }
      if (speed) {
        const magnitude = Math.hypot(p.vx, p.vy);
        if (magnitude > 0) {
          const desired = Math.max(0, speed(t));
          if (desired === 0) {
            headings!.set(p, Math.atan2(p.vy, p.vx));
          }
          const factor = desired / magnitude;
          p.vx *= factor;
          p.vy *= factor;
        } else {
          const heading = headings!.get(p);
          if (heading !== undefined) {
            const desired = Math.max(0, speed(t));
            p.vx = Math.cos(heading) * desired;
            p.vy = Math.sin(heading) * desired;
          }
        }
      }
    };
    behavior.init = (p) => {
      headings?.delete(p);
      apply(p);
    };
    behavior.step = apply;
  }
  return behavior;
}
