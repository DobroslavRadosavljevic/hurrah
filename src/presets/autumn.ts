import { collide } from "../behaviors/collide.ts";
import { wind } from "../behaviors/wind.ts";
import { fromTop } from "../edges.ts";
import { LEAF } from "../figures.ts";
import { preset } from "../preset.ts";
import type { Preset } from "../preset.ts";
import { path } from "../shapes/path.ts";

/** Blow red and gold leaves into a low carpet along the floor. */
export const autumn: Preset = preset(
  {
    count: 95,
    angle: -90,
    spread: 130,
    speed: 0.18,
    gravity: 0.6,
    sway: 1.6,
    drag: 0.975,
    emit: 3,
    duration: 8500,
    colors: ["#b91c1c", "#c2410c", "#d97706", "#eab308"],
    shapes: [path(LEAF, { size: [14, 30] })],
    behaviors: [
      wind({ x: 0.055, gusts: 1 }),
      collide({ edges: ["floor"], bounce: 0.12, friction: 0.27 }),
    ],
  },
  async (options) => await fromTop(options, 12)
);
