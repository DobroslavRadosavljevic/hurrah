import { twinkle } from "../behaviors/twinkle.ts";
import { STAR } from "../figures.ts";
import { preset } from "../preset.ts";
import type { Preset } from "../preset.ts";
import { path } from "../shapes/path.ts";

/** Gold stars for a rating, a level up, or a top score. */
export const stars: Preset = preset({
  count: 45,
  spread: 120,
  speed: 0.9,
  behaviors: [twinkle({ speed: 2, depth: 0.4 })],
  colors: ["#f5c542", "#ffd966", "#ffe9a8", "#e0a526"],
  shapes: [path(STAR, { size: [10, 18] })],
});
