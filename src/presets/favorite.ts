import { over } from "../behaviors/over.ts";
import { burst } from "../burst.ts";
import { HEART } from "../figures.ts";
import { preset } from "../preset.ts";
import type { Preset } from "../preset.ts";
import { path } from "../shapes/path.ts";

/** Pop a single heart and ripple smaller hearts around it. */
export const favorite: Preset = preset(
  {
    count: 14,
    spread: 360,
    even: true,
    gravity: 0,
    speed: 0.37,
    sway: 0,
    duration: 1000,
    colors: ["#fb7185", "#e11d48"],
    shapes: [path(HEART, { size: [7, 14], flip: false, spin: false })],
  },
  async (options) => {
    await Promise.all([
      burst(options),
      burst({
        ...options,
        count: 1,
        speed: 0,
        shapes: [path(HEART, { size: 36, flip: false, spin: false })],
        behaviors: [over({ size: [0.15, 1.4, 1, 1] })],
      }),
    ]);
  }
);
