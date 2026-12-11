import { colorOverLife } from "../behaviors/color-over-life.ts";
import { glow } from "../behaviors/glow.ts";
import { sizeOverLife } from "../behaviors/size-over-life.ts";
import { preset, type Preset } from "../preset.ts";
import { circle } from "../shapes/circle.ts";

/**
 * Hot sparks rise, cool from white-yellow to deep red, shrink and fade, and glow brighter where
 * they overlap: streaks, heat, hype. The glow adds light, so it shows best on dark pages.
 */
export const embers: Preset = preset({
  count: 60,
  spread: 70,
  speed: 0.55,
  gravity: -0.18,
  drag: 0.95,
  sway: 1.4,
  emit: 0.8,
  duration: 2200,
  shapes: [circle({ size: [2, 5], flip: false })],
  behaviors: [glow(), colorOverLife("#fff3b0", "#ffb020", "#ff4d2e", "#8a1c0c"), sizeOverLife(1, 0.35)],
});
