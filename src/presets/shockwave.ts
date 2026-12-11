import { preset, type Preset } from "../preset.ts";
import { circle } from "../shapes/circle.ts";
import { sizeOverLife } from "../behaviors/size-over-life.ts";

/** A fast, even ring of dots that stops short and fades: an impact, a hit, a click that lands. */
export const shockwave: Preset = preset({
  count: 48,
  spread: 360,
  even: true,
  behaviors: [sizeOverLife(1, 0.3)],
  speed: 0.75,
  drag: 0.84,
  gravity: 0,
  sway: 0,
  emit: 0,
  duration: 700,
  fade: 0.35,
  shapes: [circle({ size: [3, 5], flip: false })],
});
