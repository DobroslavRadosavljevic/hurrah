import { colorOverLife } from "../behaviors/color-over-life.ts";
import { sizeOverLife } from "../behaviors/size-over-life.ts";
import { turbulence } from "../behaviors/turbulence.ts";
import { twinkle } from "../behaviors/twinkle.ts";
import { SPARKLE } from "../figures.ts";
import { preset, type Preset } from "../preset.ts";
import { circle } from "../shapes/circle.ts";
import { path } from "../shapes/path.ts";

/**
 * Sparkles and motes drift up on a shimmering breeze, twinkling from pink to violet to cyan, then
 * shrink away: AI that just did something, a wand, an unlock.
 */
export const magic: Preset = preset({
  count: 44,
  spread: 120,
  speed: 0.5,
  gravity: -0.08,
  drag: 0.95,
  sway: 0.6,
  emit: 0.3,
  duration: 2200,
  fade: 0.3,
  shapes: [path(SPARKLE, { size: [8, 16], flip: false }), circle({ size: [2, 4], flip: false, weight: 2 })],
  behaviors: [
    twinkle({ speed: 4, depth: 0.6 }),
    colorOverLife("#f0abfc", "#a78bfa", "#67e8f9"),
    turbulence({ strength: 0.06 }),
    sizeOverLife(0.4, 1, 0),
  ],
});
