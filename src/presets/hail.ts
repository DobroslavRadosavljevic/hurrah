import { collide } from "../behaviors/collide.ts";
import { over } from "../behaviors/over.ts";
import { fromTop } from "../edges.ts";
import { preset } from "../preset.ts";
import type { Preset } from "../preset.ts";
import { circle } from "../shapes/circle.ts";

/** Drop ice pellets that bounce off the floor before melting. */
export const hail: Preset = preset(
  {
    count: 150,
    angle: -90,
    spread: 8,
    speed: 0.75,
    gravity: 2.1,
    sway: 0,
    drag: 0.99,
    emit: 1.75,
    duration: 3200,
    colors: ["#38bdf8", "#7dd3fc", "#bae6fd"],
    shapes: [circle({ size: [5, 9], flip: false })],
    behaviors: [collide({ edges: ["floor"], bounce: 0.68 }), over({ size: [1, 1, 1, 0] })],
  },
  async (options) => await fromTop(options, 12)
);
