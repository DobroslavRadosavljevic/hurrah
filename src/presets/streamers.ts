import { preset } from "../preset.ts";
import type { Preset } from "../preset.ts";
import { circle } from "../shapes/circle.ts";
import { ribbon } from "../shapes/ribbon.ts";

/** Paper streamers that trail, sag and twist as they fall, with a few dots between them. */
export const streamers: Preset = preset({
  count: 34,
  spread: 80,
  speed: 1.15,
  drag: 0.95,
  gravity: 0.75,
  duration: 4600,
  shapes: [ribbon({ size: [5, 7], length: 100, weight: 2 }), circle({ size: [4, 7] })],
});
