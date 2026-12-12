import { repel } from "../behaviors/repel.ts";
import { twinkle } from "../behaviors/twinkle.ts";
import { wholePage } from "../edges.ts";
import { wrap } from "../interaction.ts";
import { limitVelocity, flock } from "../physics.ts";
import { circle } from "../shapes/circle.ts";
import { streamPreset } from "../stream-preset.ts";
import type { StreamPreset } from "../stream-preset.ts";
import { stream } from "../stream.ts";

/** Watch blinking fireflies move together and scatter around your pointer. */
export const firefliesSwarm: StreamPreset = streamPreset(
  {
    rate: 22,
    speed: 0.06,
    spread: 360,
    sway: 0.15,
    gravity: 0,
    duration: 7500,
    drag: 0.985,
    colors: ["#a3e635", "#84cc16", "#facc15"],
    shapes: [circle({ size: [3, 6], flip: false })],
    behaviors: [
      flock({ radius: 110, separation: 18 }),
      limitVelocity(2.2),
      repel("pointer"),
      twinkle({ speed: 0.9, depth: 0.93 }),
      wrap(),
    ],
  },
  (options) => stream({ ...options, from: wholePage(options) })
);
