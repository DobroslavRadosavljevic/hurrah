import { collide } from "../behaviors/collide.ts";
import { explode } from "../behaviors/explode.ts";
import { on } from "../behaviors/on.ts";
import { trail } from "../behaviors/trail.ts";
import { fromTop } from "../edges.ts";
import { STAR } from "../figures.ts";
import { preset } from "../preset.ts";
import type { Preset } from "../preset.ts";
import { circle } from "../shapes/circle.ts";
import { path } from "../shapes/path.ts";

/** Watch a diagonal meteor shower end in tiny sparks. */
export const rainingStars: Preset = preset(
  {
    count: 50,
    angle: -61,
    spread: 8,
    speed: 0.75,
    drag: 0.99,
    gravity: 0.72,
    sway: 0,
    emit: 2.1,
    duration: 2600,
    colors: ["#8b5cf6", "#facc15", "#38bdf8"],
    shapes: [path(STAR, { size: [9, 18], flip: false })],
    behaviors: [
      trail({ length: 10, width: 0.33 }),
      collide({ edges: ["floor"], bounce: 0 }),
      on("land", (p) => {
        p.life = p.age;
      }),
      explode({
        count: 6,
        speed: 0.15,
        gravity: 0.4,
        duration: 490,
        shapes: [circle({ size: 3, flip: false })],
      }),
    ],
  },
  async (options) => await fromTop(options, 12)
);
