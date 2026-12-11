import { fadeIn } from "../behaviors/fade-in.ts";
import { over } from "../behaviors/over.ts";
import { HEART } from "../figures.ts";
import { preset } from "../preset.ts";
import type { Preset } from "../preset.ts";
import { path } from "../shapes/path.ts";

/** Hearts that float up from a like button one by one, as on a live stream. */
export const likes: Preset = preset({
  count: 14,
  angle: 90,
  spread: 30,
  speed: 0.32,
  gravity: -0.12,
  drag: 0.96,
  sway: 2.4,
  emit: 0.9,
  duration: 2600,
  behaviors: [fadeIn(0.15), over({ size: [0.6, 1, 1.1] })],
  colors: ["#ff3b6b", "#ff7a9c", "#f472b6", "#fb7185"],
  shapes: [path(HEART, { size: [14, 22], flip: false, spin: false })],
});
