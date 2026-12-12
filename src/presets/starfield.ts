import { fadeIn } from "../behaviors/fade-in.ts";
import { twinkle } from "../behaviors/twinkle.ts";
import { wholePage } from "../edges.ts";
import { SPARKLE } from "../figures.ts";
import { circle } from "../shapes/circle.ts";
import { path } from "../shapes/path.ts";
import { streamPreset } from "../stream-preset.ts";
import type { StreamPreset } from "../stream-preset.ts";
import { stream } from "../stream.ts";

/** Fill the night sky with stars that brighten and dim independently. */
export const starfield: StreamPreset = streamPreset(
  {
    rate: 48,
    speed: 0,
    sway: 0,
    gravity: 0,
    duration: 11_000,
    fade: 2,
    colors: ["#818cf8", "#7dd3fc", "#fef3c7"],
    shapes: [
      circle({ size: [1, 3], flip: false, weight: 7 }),
      path(SPARKLE, { size: [4, 8], flip: false, spin: false }),
    ],
    behaviors: [fadeIn(0.9), twinkle({ speed: 0.65, depth: 0.85 })],
  },
  (options) => stream({ ...options, from: wholePage(options) })
);
