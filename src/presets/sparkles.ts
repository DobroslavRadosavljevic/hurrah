import { over } from "../behaviors/over.ts";
import { twinkle } from "../behaviors/twinkle.ts";
import { SPARKLE } from "../figures.ts";
import { preset } from "../preset.ts";
import type { Preset } from "../preset.ts";
import { path } from "../shapes/path.ts";

/** Four-point sparkles that spread in a ring and hang in the air: magic, AI, something new. */
export const sparkles: Preset = preset({
  count: 30,
  spread: 360,
  speed: 0.5,
  gravity: 0.08,
  drag: 0.9,
  sway: 0.2,
  duration: 1500,
  behaviors: [twinkle({ speed: 4, depth: 0.5 }), over({ size: [0.3, 1, 0] })],
  colors: ["#ffffff", "#fff4c2", "#c4b5fd", "#a5f3fc"],
  shapes: [path(SPARKLE, { size: [8, 18], flip: false })],
});
