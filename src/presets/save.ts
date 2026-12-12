import { burst } from "../burst.ts";
import { preset } from "../preset.ts";
import type { Preset } from "../preset.ts";
import { centerOf } from "../recipes/placement.ts";
import { circle } from "../shapes/circle.ts";
import { disk } from "../spawners.ts";

/** Draw a check mark above the button with a sparkling green stroke. */
export const save: Preset = preset(
  {
    count: 44,
    speed: 0,
    gravity: 0,
    sway: 0,
    emit: 0,
    duration: 1250,
    colors: ["#10b981", "#059669"],
    shapes: [circle({ size: 7, flip: false })],
  },
  async (options) => {
    const total = Math.max(1, (options.count ?? 44) - 1);
    let index = 0;
    await burst({
      ...options,
      from: typeof options.from === "function" ? options.from : disk(centerOf(options), 0),
      behaviors: [
        {
          init(p) {
            const t = index++ / total;
            p.x += t * 60 - 30;
            p.y += t < 0.35 ? -48 + t * 60 : -27 - (t - 0.35) * 68;
            p.px = p.x;
            p.py = p.y;
            p.age -= t * 0.36;
          },
        },
        ...(options.behaviors ?? []),
      ],
    });
  }
);
