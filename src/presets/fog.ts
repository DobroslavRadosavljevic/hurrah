import { over } from "../behaviors/over.ts";
import { sizeOf } from "../edges.ts";
import { circle } from "../shapes/circle.ts";
import { streamPreset } from "../stream-preset.ts";
import type { StreamPreset } from "../stream-preset.ts";
import { stream } from "../stream.ts";

/** Drift overlapping banks of mist along the lower edge. */
export const fog: StreamPreset = streamPreset(
  {
    rate: 9,
    speed: 0.08,
    drag: 0.995,
    gravity: 0,
    sway: 0.35,
    angle: 0,
    spread: 12,
    duration: 8400,
    colors: ["#64748b", "#94a3b8", "#cbd5e1"],
    shapes: [circle({ size: [180, 370], aspect: [0.4, 0.65], flip: false, spin: false })],
    behaviors: [over({ alpha: [0, 0.08, 0.1, 0], size: [0.7, 1, 1.35] })],
  },
  (options) => {
    const { width, height } = sizeOf(options);
    return stream({
      ...options,
      from: options.from ?? { x: -80, y: height * 0.68, width: width + 80, height: height * 0.32 },
    });
  }
);
