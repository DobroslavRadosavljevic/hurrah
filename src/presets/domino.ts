import { burst } from "../burst.ts";
import { sizeOf } from "../edges.ts";
import { preset } from "../preset.ts";
import type { Preset } from "../preset.ts";
import { rect } from "../shapes/rect.ts";

/** Tip a row of tiles one after another in a traveling wave. */
export const domino: Preset = preset(
  {
    count: 18,
    emit: 0,
    speed: 0,
    sway: 0,
    gravity: 0,
    duration: 3400,
    colors: ["#14b8a6", "#0ea5e9", "#6366f1"],
    shapes: [rect({ size: 12, aspect: 3.6, radius: 2, flip: false, spin: false })],
  },
  async (options) => {
    const { width, height } = sizeOf(options);
    const total = Math.max(1, options.count ?? 18);
    const spacing = Math.min(30, (width * 0.85) / total);
    let index = 0;
    await burst({
      ...options,
      from:
        options.from ??
        ((_, i) => ({ x: width / 2 + (i - (total - 1) / 2) * spacing, y: height / 2 })),
      behaviors: [
        {
          init(p) {
            p.scale *= Math.min(1, spacing / 22);
            Object.assign((p.state ??= {}), { time: index++ * 0.075, left: p.x, base: p.y });
          },
          step(p) {
            const t = Math.min(1, Math.max(0, (p.age - Number(p.state!.time)) / 0.22));
            p.angle = t * t * 1.23;
            p.x = Number(p.state!.left) + (Math.sin(p.angle) * p.h * p.scale) / 2;
            p.y = Number(p.state!.base) - (Math.cos(p.angle) * p.h * p.scale) / 2;
          },
        },
        ...(options.behaviors ?? []),
      ],
    });
  }
);
