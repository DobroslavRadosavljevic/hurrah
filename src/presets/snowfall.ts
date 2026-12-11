import { turbulence } from "../behaviors/turbulence.ts";
import { topEdge } from "../edges.ts";
import { circle } from "../shapes/circle.ts";
import { streamPreset } from "../stream-preset.ts";
import type { StreamPreset } from "../stream-preset.ts";
import { stream } from "../stream.ts";

/**
 * Snow that keeps falling until you stop it: a holiday page, a winter sale. Returns the stream:
 * `const snow = snowfall(); snow.stop();`.
 */
export const snowfall: StreamPreset = streamPreset(
  {
    rate: 22,
    angle: -90,
    spread: 30,
    speed: 0.05,
    gravity: 0.12,
    drag: 0.98,
    sway: 1.6,
    duration: 9000,
    colors: ["#ffffff", "#eef6ff", "#dbeafe"],
    shapes: [circle({ size: [3, 7], flip: false })],
    behaviors: [turbulence({ strength: 0.05 })],
  },
  (options) => stream({ ...options, from: topEdge(options, 10) })
);
