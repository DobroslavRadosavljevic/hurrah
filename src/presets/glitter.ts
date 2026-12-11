import { preset, type Preset } from "../preset.ts";
import { rect } from "../shapes/rect.ts";

/** Tiny gold and silver flakes that shimmer as they flip fast. */
export const glitter: Preset = preset({
  count: 180,
  spread: 110,
  speed: 0.95,
  flip: 2.4,
  duration: 3000,
  colors: ["#f5c542", "#ffe9a8", "#d4d4d8", "#ffffff", "#e0a526"],
  shapes: [rect({ size: [2, 4], aspect: 1, radius: 0 })],
});
