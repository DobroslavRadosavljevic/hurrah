import { burst } from "../burst.ts";
import { sizeOf } from "../edges.ts";
import { preset } from "../preset.ts";
import type { Preset } from "../preset.ts";
import { circle } from "../shapes/circle.ts";

/** Send three rows of dots rolling in waves across the screen. */
export const waves: Preset = preset(
  {
    count: 240,
    speed: 0,
    gravity: 0,
    sway: 0,
    duration: 6200,
    emit: 0,
    colors: ["#0ea5e9", "#8b5cf6", "#14b8a6"],
    shapes: [circle({ size: 5, flip: false })],
  },
  async (options) => {
    const { width, height } = sizeOf(options);
    const columns = Math.max(1, Math.ceil((options.count ?? 240) / 3));
    let index = 0;
    await burst({
      ...options,
      from:
        options.from ??
        ((_, i) => ({ x: width * ((Math.floor(i / 3) + 0.5) / columns), y: height / 2 })),
      behaviors: [
        {
          init(p) {
            Object.assign((p.state ??= {}), { band: index++ % 3, base: p.y });
          },
          step(p) {
            const band = Number(p.state!.band);
            p.y =
              Number(p.state!.base) +
              Math.sin(p.x * 0.013 + p.age * 3.1 + band * 0.75) * 42 +
              (band - 1) * 23;
          },
        },
        ...(options.behaviors ?? []),
      ],
    });
  }
);
