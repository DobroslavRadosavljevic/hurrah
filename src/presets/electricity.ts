import { twinkle } from "../behaviors/twinkle.ts";
import { burst } from "../burst.ts";
import { sizeOf } from "../edges.ts";
import { connect } from "../physics.ts";
import { preset } from "../preset.ts";
import type { Preset } from "../preset.ts";
import { circle } from "../shapes/circle.ts";

/** Connect a jagged line of flashing blue sparks across the screen. */
export const electricity: Preset = preset(
  {
    count: 96,
    emit: 0,
    gravity: 0,
    sway: 0,
    speed: 0,
    duration: 1200,
    fade: 0.1,
    colors: ["#38bdf8", "#8b5cf6", "#6366f1"],
    shapes: [circle({ size: [1, 3], flip: false })],
    behaviors: [connect({ distance: 26, width: 1.55, opacity: 0.94 }), twinkle({ speed: 9 })],
  },
  async (options) => {
    const { width, height } = sizeOf(options);
    const total = Math.max(1, (options.count ?? 96) - 1);
    await burst({
      ...options,
      from: (random, index) => {
        const t = index / total;
        return {
          x: width * (0.1 + 0.8 * t),
          y: height / 2 + Math.sin(30 * t) * 15 + random() * 11,
        };
      },
      behaviors: [
        {
          step(p) {
            p.y += p.batch.random() * 4 - 2;
          },
        },
        ...(options.behaviors ?? []),
      ],
    });
  }
);
