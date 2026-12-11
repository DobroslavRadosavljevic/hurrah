import { DEFAULTS, make, prepare } from "./spawn.ts";
import { cancel, release } from "./stage.ts";
import type { Owner, Stream, StreamOptions } from "./types.ts";

/**
 * Emits particles steadily, `rate` a second, until `stop()`, the `for` time, or the signal. For
 * snow that falls while a page is open, sparks from a dragged item, a fountain under a button.
 * It runs on the engine's own 60 Hz clock, not on timers, so it pauses with the tab and spawns
 * the same amount on any screen. `rate` can be a function of time (a build-up), and with
 * `follow` the stream measures its `from` element on every step, so it follows a dragged item. `done` resolves when the last particle is gone.
 * ```ts
 * const snow = stream({ ...snowfall, rate: 40 });
 * snow.stop();
 * ```
 * The stream holds its owner open with one extra count until it stops, so `done` cannot settle
 * while it still emits, even in a moment with no particle in flight.
 */
export function stream(options: StreamOptions = {}): Stream {
  let stopped = false;
  // Set by the promise below, synchronously. Not `Promise.withResolvers`: it needs Safari 17.4.
  let settle!: () => void;
  const done = new Promise<void>((resolve) => {
    settle = resolve;
  });
  const owner: Owner = { left: 1, done: settle };
  const batch = prepare(options, owner);
  if (!batch) {
    settle();
    // Nothing runs, so stopping has nothing to stop.
    return { stop: settle, done };
  }
  const rate = options.rate ?? DEFAULTS.rate;
  const steps = options.for === undefined ? Infinity : (options.for / 1000) * 60;
  let carry = 0;
  let ran = 0;
  batch.stage.emitters.push({
    owner,
    tick() {
      if (owner.left <= 0) {
        return false;
      }
      if (stopped || ran++ >= steps) {
        release(owner);
        return false;
      }
      // A rate function gets the seconds since the stream started, on the engine's clock.
      carry += (typeof rate === "number" ? rate : Math.max(0, rate(ran / 60))) / 60;
      const count = Math.floor(carry);
      carry -= count;
      // Spread the step's particles over its 1/60s, so a fast stream does not come out in clumps.
      if (count > 0) {
        make(batch, count, 1 / 60);
      }
      return true;
    },
  });
  options.signal?.addEventListener(
    "abort",
    () => {
      cancel(owner);
    },
    { once: true }
  );
  return {
    stop() {
      stopped = true;
    },
    done,
  };
}
