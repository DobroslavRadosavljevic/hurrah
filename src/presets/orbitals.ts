import { trail } from "../behaviors/trail.ts";
import { burst } from "../burst.ts";
import { orbit } from "../interaction.ts";
import { preset } from "../preset.ts";
import type { Preset } from "../preset.ts";
import { centerOf } from "../recipes/placement.ts";
import { circle } from "../shapes/circle.ts";
import { ring } from "../spawners/ring.ts";

/** Trace three counter-rotating tracks around a shared center. */
export const orbitals: Preset = preset(
  {
    count: 6,
    speed: 0,
    sway: 0,
    gravity: 0,
    emit: 0,
    duration: 4400,
    colors: ["#ef4444", "#f59e0b", "#0ea5e9"],
    shapes: [circle({ size: [4, 8], flip: false })],
  },
  async (options) => {
    const target = centerOf(options);
    await Promise.all(
      [38, 68, 101].map(
        async (radius, i) =>
          await burst({
            ...options,
            from: ring(target, radius),
            behaviors: [
              orbit(target, { radius, speed: i === 1 ? -0.47 : 0.78 - i * 0.23 }),
              trail({ length: 14 }),
              ...(options.behaviors ?? []),
            ],
          })
      )
    );
  }
);
