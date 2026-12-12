import { over } from "../behaviors/over.ts";
import { trail } from "../behaviors/trail.ts";
import { preset } from "../preset.ts";
import type { Preset } from "../preset.ts";
import { circle } from "../shapes/circle.ts";

/** Accelerate outward through a tunnel of long starlight streaks. */
export const warpSpeed: Preset = preset({
  count: 460,
  emit: 0.95,
  duration: 1800,
  spread: 360,
  speed: 0.2,
  sway: 0,
  gravity: 0,
  drag: 1.06,
  colors: ["#38bdf8", "#6366f1", "#f0abfc"],
  shapes: [circle({ size: [1.5, 3], flip: false })],
  behaviors: [trail({ length: 9, width: 0.8, alpha: 0.72 }), over({ size: [0.1, 1, 2.1] })],
});
