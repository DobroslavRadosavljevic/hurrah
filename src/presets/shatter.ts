import { collide } from "../behaviors/collide.ts";
import { burst } from "../burst.ts";
import { preset } from "../preset.ts";
import type { Preset } from "../preset.ts";
import { path } from "../shapes/path.ts";

/** Break a rectangular pane into spinning triangular shards that bounce. */
export const shatter: Preset = preset(
  {
    count: 74,
    duration: 2350,
    gravity: 1.4,
    speed: 0.52,
    spread: 360,
    emit: 0,
    colors: ["#0ea5e9", "#67e8f9", "#a78bfa"],
    shapes: [
      path("M0 0L24 0L4 24Z", { size: [10, 25] }),
      path("M0 0L24 5L12 24Z", { size: [8, 17] }),
    ],
    behaviors: [collide({ edges: ["floor"], bounce: 0.35 })],
  },
  async (options) => {
    await burst({
      ...options,
      behaviors: [
        {
          init(p) {
            p.x += p.seed * 150 - 75;
            p.y += (p.batch.random() - 0.5) * 82;
            p.px = p.x;
            p.py = p.y;
          },
        },
        ...(options.behaviors ?? []),
      ],
    });
  }
);
