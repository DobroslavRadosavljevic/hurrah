import { fadeIn } from "../behaviors/fade-in.ts";
import { trail } from "../behaviors/trail.ts";
import { wholePage } from "../edges.ts";
import { noise, limitVelocity } from "../physics.ts";
import { circle } from "../shapes/circle.ts";
import { streamPreset } from "../stream-preset.ts";
import type { StreamPreset } from "../stream-preset.ts";
import { stream } from "../stream.ts";

/** Map changing currents with fine trails of turquoise and violet. */
export const flowField: StreamPreset = streamPreset(
  {
    rate: 85,
    speed: 0.12,
    spread: 20,
    angle: 0,
    sway: 0,
    gravity: 0,
    drag: 0.98,
    duration: 6000,
    colors: ["#8b5cf6", "#2563eb", "#14b8a6"],
    shapes: [circle({ size: 2, flip: false })],
    behaviors: [
      noise({ strength: 0.23, frequency: 0.007 }),
      limitVelocity(3.6),
      trail({ length: 23, width: 0.72, alpha: 0.48 }),
      fadeIn(0.6),
    ],
  },
  (options) => stream({ ...options, from: wholePage(options) })
);
