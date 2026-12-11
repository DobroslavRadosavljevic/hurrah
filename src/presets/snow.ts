import { turbulence } from "../behaviors/turbulence.ts";
import { fromTop } from "../edges.ts";
import { preset } from "../preset.ts";
import type { Preset } from "../preset.ts";
import { circle } from "../shapes/circle.ts";

/** Soft flakes drift down from the top edge for about four seconds. */
export const snow: Preset = preset(
  {
    count: 160,
    angle: -90,
    spread: 30,
    speed: 0.05,
    gravity: 0.12,
    drag: 0.98,
    sway: 1.6,
    emit: 4,
    behaviors: [turbulence({ strength: 0.05 })],
    duration: 7000,
    colors: ["#ffffff", "#eef6ff", "#dbeafe"],
    shapes: [circle({ size: [3, 7], flip: false })],
  },
  async (options) => await fromTop(options, 10)
);
