import { align } from "../behaviors/align.ts";
import { repel } from "../behaviors/repel.ts";
import { wrap } from "../interaction.ts";
import { limitVelocity, flock } from "../physics.ts";
import { preset } from "../preset.ts";
import type { Preset } from "../preset.ts";
import { path } from "../shapes/path.ts";

/** Release a flock of tiny arrows that steer around one another. */
export const swarm: Preset = preset({
  count: 82,
  spread: 110,
  angle: 18,
  speed: 0.21,
  gravity: 0,
  drag: 0.99,
  sway: 0,
  emit: 0.6,
  duration: 7800,
  colors: ["#14b8a6", "#0ea5e9", "#6366f1"],
  shapes: [path("M0 4 24 12 0 20 7 12Z", { size: [7, 13], flip: false, spin: false })],
  behaviors: [
    flock({ radius: 90, separation: 15, alignment: 0.08, cohesion: 0.012 }),
    repel("pointer"),
    limitVelocity(3.2),
    wrap(),
    align(),
  ],
});
