import { burst } from "../burst.ts";
import { connect, constrain, spring } from "../physics.ts";
import { preset } from "../preset.ts";
import type { Preset } from "../preset.ts";
import { centerOf } from "../recipes/placement.ts";
import { circle } from "../shapes/circle.ts";
import { disk } from "../spawners.ts";

/** Stretch a linked chain of beads and pull it toward your pointer. */
export const elastic: Preset = preset(
  {
    count: 15,
    emit: 0,
    speed: 0,
    sway: 0,
    gravity: 0.012,
    duration: 6300,
    drag: 0.97,
    colors: ["#8b5cf6", "#0ea5e9", "#14b8a6"],
    shapes: [circle({ size: 7, flip: false })],
  },
  async (options) => {
    const origin = typeof options.from === "function" ? options.from : disk(centerOf(options), 0);
    const pull = spring("pointer", { stiffness: 0.06, damping: 0.88 });
    const middle = Math.floor((options.count ?? 15) / 2);
    let index = 0;
    await burst({
      ...options,
      from: (random, i, offset) => {
        const point = origin(random, i, offset);
        return { ...point, x: point.x + (i - middle) * 18 };
      },
      behaviors: [
        {
          init(p) {
            (p.state ??= {}).handle = index++ === middle;
          },
          step(p, width, height) {
            if (p.state?.handle === true) {
              pull.step!(p, width, height);
            }
          },
        },
        constrain({ chain: true, length: 18, stiffness: 0.8 }),
        connect({ distance: 36, width: 1.6, opacity: 0.8 }),
        ...(options.behaviors ?? []),
      ],
    });
  }
);
