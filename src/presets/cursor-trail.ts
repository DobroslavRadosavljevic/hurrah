import { over } from "../behaviors/over.ts";
import { SPARKLE } from "../figures.ts";
import { path } from "../shapes/path.ts";
import { pointer } from "../spawners.ts";
import { streamPreset } from "../stream-preset.ts";
import type { StreamPreset } from "../stream-preset.ts";
import { stream } from "../stream.ts";

/** Move the pointer to leave a trail of shrinking stars. */
export const cursorTrail: StreamPreset = streamPreset(
  {
    rate: 75,
    speed: 0.05,
    gravity: 0.24,
    sway: 0,
    spread: 360,
    duration: 700,
    colors: ["#38bdf8", "#8b5cf6", "#f472b6"],
    shapes: [path(SPARKLE, { size: [6, 14], flip: false })],
    behaviors: [over({ size: [1, 0] })],
  },
  (options) => stream({ ...options, from: options.from ?? pointer() })
);
