import { alphaOverLife } from "../behaviors/alpha-over-life.ts";
import { sizeOverLife } from "../behaviors/size-over-life.ts";
import { turbulence } from "../behaviors/turbulence.ts";
import { preset, type Preset } from "../preset.ts";
import { circle } from "../shapes/circle.ts";

/**
 * Soft puffs rise, swell to over twice their size and thin out as they curl: something cooked,
 * something deleted, a gentle poof.
 */
export const smoke: Preset = preset({
  count: 30,
  angle: 90,
  spread: 25,
  speed: 0.25,
  gravity: -0.06,
  drag: 0.97,
  sway: 0.8,
  emit: 0.5,
  duration: 2600,
  fade: 0,
  colors: ["rgb(120 113 108 / 0.35)", "rgb(168 162 158 / 0.3)", "rgb(87 83 78 / 0.3)"],
  shapes: [circle({ size: [14, 22], flip: false })],
  behaviors: [sizeOverLife(0.5, 1.6, 2.4), alphaOverLife(0, 1, 0.6, 0), turbulence({ strength: 0.05 })],
});
