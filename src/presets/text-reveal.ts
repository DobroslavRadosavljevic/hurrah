import { burst } from "../burst.ts";
import { preset } from "../preset.ts";
import type { Preset } from "../preset.ts";
import { wordBox } from "../recipes/placement.ts";
import { circle } from "../shapes/circle.ts";
import { sample } from "../spawners/sample.ts";
import type { TransformOptions } from "../transformations.ts";
/** Reveal a message from left to right with a sweep of rising dots. */
export const textReveal: Preset<{
  message?: string;
  box?: TransformOptions["box"];
  gap?: number;
  font?: string;
}> = preset<{ message?: string; box?: TransformOptions["box"]; gap?: number; font?: string }>(
  {
    gravity: 0,
    speed: 0,
    sway: 0,
    emit: 0,
    duration: 3100,
    colors: ["#0ea5e9", "#6366f1", "#a855f7"],
    shapes: [circle({ size: 4, flip: false })],
  },
  async ({ message = "HELLO", box, font, gap = 4, ...options }) => {
    if (typeof document === "undefined") {
      return;
    }
    const area = box ?? wordBox(options);
    const shape = sample(message, { box: area, gap, font });
    const bounds = area instanceof Element ? area.getBoundingClientRect() : area;
    const offset = options.canvas?.getBoundingClientRect().left ?? 0;
    await burst({
      count: shape.points.length / 2,
      ...options,
      from: shape,
      behaviors: [
        {
          init(p) {
            p.age -= (0.8 * (p.x + offset - bounds.x)) / Math.max(1, bounds.width);
            p.y += 28;
            p.py = p.y;
            (p.state ??= {}).baseline = p.y - 28;
          },
          step(p) {
            p.y = Number(p.state!.baseline) + 28 * Math.max(0, 1 - p.age * 3) ** 2;
          },
        },
        ...(options.behaviors ?? []),
      ],
    });
  }
);
