import { form } from "../behaviors/form.ts";
import { burst } from "../burst.ts";
import { preset } from "../preset.ts";
import type { Preset } from "../preset.ts";
import { wordBox } from "../recipes/placement.ts";
import { circle } from "../shapes/circle.ts";
import { sample } from "../spawners/sample.ts";
import type { TransformOptions } from "../transformations.ts";
/** Count down from three as the dots change shape, then scatter. */
export const countdown: Preset<{ box?: TransformOptions["box"] }> = preset<{
  box?: TransformOptions["box"];
}>(
  {
    gravity: 0,
    speed: 0.3,
    sway: 0,
    emit: 0,
    duration: 5400,
    colors: ["#8b5cf6", "#14b8a6", "#f43f5e"],
    shapes: [circle({ size: 4.7, flip: false })],
  },
  async ({ box, ...options }) => {
    if (typeof document === "undefined") {
      return;
    }
    const area = box ?? wordBox(options);
    const digits = ["3", "2", "1"].map((s) => sample(s, { box: area, gap: 5 }));
    await burst({
      count: Math.max(...digits.map((s) => s.points.length / 2)),
      ...options,
      behaviors: [form(digits, { hold: 1 }), ...(options.behaviors ?? [])],
    });
  }
);
