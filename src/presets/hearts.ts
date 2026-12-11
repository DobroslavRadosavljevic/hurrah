import { HEART } from "../figures.ts";
import { preset } from "../preset.ts";
import type { Preset } from "../preset.ts";
import { path } from "../shapes/path.ts";

/** A burst of hearts for a like, a favorite, or a match. */
export const hearts: Preset = preset({
  count: 40,
  spread: 90,
  speed: 0.85,
  gravity: 0.7,
  colors: ["#ff3b6b", "#ff7a9c", "#ffb3c6", "#e11d48"],
  shapes: [path(HEART, { size: [12, 20], flip: false })],
});
