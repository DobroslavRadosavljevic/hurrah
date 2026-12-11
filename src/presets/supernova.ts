import { colorOverLife } from "../behaviors/color-over-life.ts";
import { glow } from "../behaviors/glow.ts";
import { sizeOverLife } from "../behaviors/size-over-life.ts";
import { trail } from "../behaviors/trail.ts";
import { preset, type Preset } from "../preset.ts";
import { circle } from "../shapes/circle.ts";

/**
 * A perfect ring of light bursts out, burns from white through violet to deep blue, and shrinks
 * as it slows: a big launch, a level cleared, a power-up.
 */
export const supernova: Preset = preset({
  count: 120,
  spread: 360,
  even: true,
  speed: 0.9,
  drag: 0.9,
  gravity: 0.05,
  sway: 0.2,
  emit: 0,
  duration: 1600,
  fade: 0.3,
  shapes: [circle({ size: [2, 4], flip: false })],
  behaviors: [
    trail({ length: 5, width: 0.7, alpha: 0.4 }),
    glow(),
    colorOverLife("#ffffff", "#e9d5ff", "#a855f7", "#312e81"),
    sizeOverLife(1.4, 0.2),
  ],
});
