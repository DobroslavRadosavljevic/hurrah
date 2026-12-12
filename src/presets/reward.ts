import { over } from "../behaviors/over.ts";
import { twinkle } from "../behaviors/twinkle.ts";
import { burst } from "../burst.ts";
import { STAR } from "../figures.ts";
import { preset } from "../preset.ts";
import type { Preset } from "../preset.ts";
import { path } from "../shapes/path.ts";
import { text } from "../shapes/text.ts";

/** Raise a point label through a spray of little stars. */
export const reward: Preset<{ label?: string }> = preset<{ label?: string }>(
  {
    count: 20,
    spread: 115,
    speed: 0.66,
    gravity: 0.7,
    duration: 1400,
    colors: ["#f59e0b", "#facc15", "#e879f9"],
    shapes: [path(STAR, { size: [7, 15], flip: false })],
    behaviors: [twinkle({ depth: 0.4 }), over({ size: [1, 0] })],
  },
  async ({ label = "+100", ...options }) => {
    await Promise.all([
      burst(options),
      burst({
        ...options,
        shapes: [text(label, { size: 64, spin: false, tint: true })],
        count: 1,
        emit: 0,
        gravity: 0,
        angle: 90,
        speed: 0.35,
        sway: 0,
        spread: 0,
        behaviors: [over({ size: [0.6, 1.3, 1, 1] })],
      }),
    ]);
  }
);
