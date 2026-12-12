import { collide } from "../behaviors/collide.ts";
import { DISC } from "../figures.ts";
import { collideParticles } from "../physics.ts";
import { preset } from "../preset.ts";
import type { Preset } from "../preset.ts";
import { path } from "../shapes/path.ts";

/** Roll glossy marbles into one another and bounce them off the walls. */
export const marbles: Preset = preset({
  count: 24,
  emit: 0.55,
  speed: 0.85,
  gravity: 1.35,
  drag: 0.986,
  sway: 0,
  spread: 116,
  duration: 5400,
  colors: ["#ef4444", "#8b5cf6", "#0ea5e9", "#22c55e"],
  shapes: [
    path([DISC, { d: "M4 10Q7 2 15 5Q8 7 6 12Z", color: "#ffffff9c" }], {
      size: [16, 32],
      flip: false,
      spin: false,
    }),
  ],
  behaviors: [
    collideParticles({ bounce: 0.83, friction: 0.97 }),
    collide({ edges: ["floor", "walls", "ceiling"], bounce: 0.77, friction: 0.96 }),
  ],
});
