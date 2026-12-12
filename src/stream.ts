import { fail, own, release } from "./lifecycle.ts";
import { DEFAULTS, make, prepare } from "./spawn.ts";
import type { Stream, StreamOptions } from "./types.ts";

/** A rate in particles per second. stop() lets pieces finish, abort cancels the group. */
export function stream(options: StreamOptions = {}): Stream {
  let stopped = false;
  const done = new Promise<void>((resolve, reject) => {
    const owner = own(options, resolve, reject);
    try {
      const batch = prepare(options, owner);
      if (!batch) {
        release(owner);
        return;
      }
      const rate = options.rate ?? DEFAULTS.rate;
      const steps = options.for === undefined ? Infinity : options.for * 0.06;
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
          const current = typeof rate === "number" ? rate : rate(ran / 60);
          if (!Number.isFinite(current) || current < 0) {
            throw new RangeError("rate must be finite and nonnegative");
          }
          carry += (current * batch.motion * batch.stage.quality) / 60;
          const count = Math.floor(carry);
          carry -= count;
          if (count > 0) {
            make(batch, count, 1 / 60);
          }
          return true;
        },
      });
    } catch (error) {
      fail(owner, error);
    }
  });
  return {
    stop() {
      stopped = true;
    },
    done,
  };
}
