import { over } from "../behaviors/over.ts";
import { sizeOf } from "../edges.ts";
import { circle } from "../shapes/circle.ts";
import { streamPreset } from "../stream-preset.ts";
import type { StreamPreset } from "../stream-preset.ts";
import { stream } from "../stream.ts";

/** Ripple a curtain of green and violet light across the upper sky. */
export const aurora: StreamPreset = streamPreset(
  {
    rate: 55,
    speed: 0.02,
    sway: 0.65,
    gravity: 0,
    angle: 0,
    spread: 12,
    drag: 1,
    duration: 4300,
    colors: ["#14b8a6", "#10b981", "#8b5cf6"],
    shapes: [circle({ size: [18, 42], aspect: [4, 8], flip: false, spin: false })],
    behaviors: [over({ alpha: [0, 0.14, 0.09, 0] })],
  },
  (options) => {
    const { width, height } = sizeOf(options);
    return stream({
      ...options,
      from:
        options.from ??
        ((random) => {
          const u = random();
          return {
            x: u * width,
            y: height * (0.28 + 0.07 * Math.sin(u * 11) + 0.06 * Math.sin(u * 15)),
          };
        }),
    });
  }
);
