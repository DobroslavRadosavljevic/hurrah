import { over } from "../behaviors/over.ts";
import { trail } from "../behaviors/trail.ts";
import { circle } from "../shapes/circle.ts";
import { pointer } from "../spawners.ts";
import { streamPreset } from "../stream-preset.ts";
import type { StreamPreset } from "../stream-preset.ts";
import { stream } from "../stream.ts";

/** Move a fingertip or pointer to sprinkle short golden sparks. */
export const sparkTouch: StreamPreset = streamPreset(
  {
    rate: 140,
    speed: 0.34,
    gravity: 0.5,
    sway: 0,
    spread: 360,
    duration: 580,
    colors: ["#f97316", "#eab308", "#fde047"],
    shapes: [circle({ size: [2, 4], flip: false })],
    behaviors: [trail({ length: 6 }), over({ size: [1, 0.2] })],
  },
  (options) => stream({ ...options, from: options.from ?? pointer() })
);
