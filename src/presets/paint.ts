import { over } from "../behaviors/over.ts";
import { circle } from "../shapes/circle.ts";
import { pointer } from "../spawners.ts";
import { streamPreset } from "../stream-preset.ts";
import type { StreamPreset } from "../stream-preset.ts";
import { stream } from "../stream.ts";

/** Draw a fading ribbon of color with the pointer. */
export const paint: StreamPreset = streamPreset(
  {
    rate: 90,
    speed: 0,
    gravity: 0,
    sway: 0,
    duration: 2200,
    fade: 0.8,
    colors: ["#8b5cf6", "#f472b6", "#22d3ee"],
    shapes: [circle({ size: [18, 28], flip: false })],
    behaviors: [over({ alpha: [0.85, 0.65, 0], size: [0.75, 1.3, 1.3] })],
  },
  (options) => stream({ ...options, from: options.from ?? pointer() })
);
