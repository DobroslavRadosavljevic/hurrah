import { preset } from "../preset.ts";
import type { Preset } from "../preset.ts";
import { text } from "../shapes/text.ts";

/** A handful of thumbs up: approved, done, nice. */
export const thumbs: Preset = preset({
  count: 14,
  spread: 70,
  speed: 0.6,
  gravity: 0.6,
  duration: 2000,
  shapes: [text("👍", { size: [18, 28], spin: false })],
});
