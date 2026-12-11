import { preset, type Preset } from "../preset.ts";
import { rect } from "../shapes/rect.ts";

/** Long thin ribbons that twist slowly as they fall. */
export const streamers: Preset = preset({
  count: 45,
  spread: 80,
  speed: 1.1,
  drag: 0.95,
  flip: 0.6,
  duration: 4200,
  shapes: [rect({ size: [3, 4], aspect: [6, 9], radius: 1.5 })],
});
