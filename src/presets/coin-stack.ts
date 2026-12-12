import { burst } from "../burst.ts";
import { preset } from "../preset.ts";
import type { Preset } from "../preset.ts";
import { centerOf } from "../recipes/placement.ts";
import { rect } from "../shapes/rect.ts";
import { disk } from "../spawners.ts";

/** Build a tidy stack of flat coins one drop at a time. */
export const coinStack: Preset = preset(
  {
    count: 10,
    emit: 0,
    stagger: { each: 0.11 },
    speed: 0,
    gravity: 0,
    sway: 0,
    duration: 3500,
    colors: ["#ca8a04", "#eab308", "#facc15"],
    shapes: [rect({ size: 40, aspect: 0.2, radius: 3, flip: false, spin: false })],
  },
  async (options) => {
    let index = 0;
    await burst({
      ...options,
      from: typeof options.from === "function" ? options.from : disk(centerOf(options), 0),
      behaviors: [
        {
          init(p) {
            const t = index++;
            const state = (p.state ??= {});
            state.top = p.y - 8 * t;
            state.center = p.x;
            p.y = p.py = Number(state.top) - 130;
          },
          step(p) {
            const t = Math.min(1, p.age / 0.55);
            p.x = Number(p.state!.center);
            p.y = Number(p.state!.top) - 130 * (1 - t * t);
          },
        },
        ...(options.behaviors ?? []),
      ],
    });
  }
);
