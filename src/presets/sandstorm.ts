import { over } from "../behaviors/over.ts";
import { turbulence } from "../behaviors/turbulence.ts";
import { wind } from "../behaviors/wind.ts";
import { sizeOf } from "../edges.ts";
import { circle } from "../shapes/circle.ts";
import { streamPreset } from "../stream-preset.ts";
import type { StreamPreset } from "../stream-preset.ts";
import { stream } from "../stream.ts";

/** Sweep a dense cloud of ochre grains in from the left. */
export const sandstorm: StreamPreset = streamPreset(
  {
    rate: 420,
    angle: 0,
    spread: 16,
    speed: 0.65,
    gravity: 0,
    sway: 0.5,
    drag: 0.995,
    duration: 5200,
    colors: ["#d97706", "#ca8a04", "#fcd34d"],
    shapes: [circle({ size: [1, 4], flip: false })],
    behaviors: [
      wind({ x: 0.17, gusts: 0.91 }),
      turbulence({ strength: 0.29 }),
      over({ alpha: [0.1, 0.7, 0.55, 0] }),
    ],
  },
  (options) =>
    stream({ ...options, from: options.from ?? { x: -8, y: 0, height: sizeOf(options).height } })
);
