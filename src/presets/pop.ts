import { preset } from "../preset.ts";
import type { Preset } from "../preset.ts";

/** A small, quick pop from a button: a reward that does not take over the page. */
export const pop: Preset = preset({
  count: 26,
  spread: 100,
  speed: 0.55,
  scale: 0.75,
  gravity: 0.7,
  duration: 1300,
  fade: 0.4,
});
