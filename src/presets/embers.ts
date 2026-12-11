import { preset, type Preset } from "../preset.ts";
import type { Shape } from "../types.ts";

/**
 * A glowing spark: drawn with `lighter`, so sparks that overlap add up to a hotter glow. It puts
 * the composite mode back after its fill, so the next particle draws normally.
 */
const spark: Shape = {
  size: [2, 5],
  flip: false,
  draw(context, { w }) {
    context.globalCompositeOperation = "lighter";
    context.beginPath();
    context.arc(0, 0, w / 2, 0, Math.PI * 2);
    context.fill();
    context.globalCompositeOperation = "source-over";
  },
};

/** Hot sparks rise and fade, like a campfire: streaks, heat, hype. */
export const embers: Preset = preset({
  count: 60,
  spread: 70,
  speed: 0.55,
  gravity: -0.18,
  drag: 0.95,
  sway: 1.4,
  emit: 0.8,
  duration: 2200,
  colors: ["#ffb020", "#ff7a1a", "#ff4d2e", "#ffd166"],
  shapes: [spark],
});
