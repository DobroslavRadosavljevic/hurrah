import { twinkle } from "../behaviors/twinkle.ts";
import { burst } from "../burst.ts";
import { preset } from "../preset.ts";
import type { Preset } from "../preset.ts";
import { wordBox } from "../recipes/placement.ts";
import { circle } from "../shapes/circle.ts";
import { textOutline } from "../spawners.ts";
import type { TransformOptions } from "../transformations.ts";
/** Trace letter outlines with twinkling points of light. */
export const particleText: Preset<{
  message?: string;
  box?: TransformOptions["box"];
  gap?: number;
  font?: string;
}> = preset<{ message?: string; box?: TransformOptions["box"]; gap?: number; font?: string }>(
  {
    gravity: 0,
    speed: 0,
    sway: 0,
    emit: 0.2,
    duration: 3000,
    colors: ["#a855f7", "#2563eb", "#22d3ee"],
    shapes: [circle({ size: 3.3, flip: false })],
    behaviors: [twinkle({ speed: 1.6, depth: 0.55 })],
  },
  async ({ message = "LIGHT", box, gap = 3, font, ...options }) => {
    if (typeof document === "undefined") {
      return;
    }
    const letterPoints = textOutline(message, { box: box ?? wordBox(options), gap, font });
    await burst({ count: letterPoints.points.length / 2, ...options, from: letterPoints });
  }
);
