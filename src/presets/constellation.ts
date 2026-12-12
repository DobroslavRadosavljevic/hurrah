import { repel } from "../behaviors/repel.ts";
import { twinkle } from "../behaviors/twinkle.ts";
import { burst } from "../burst.ts";
import { wholePage } from "../edges.ts";
import { connect } from "../physics.ts";
import { preset } from "../preset.ts";
import type { Preset } from "../preset.ts";
import { circle } from "../shapes/circle.ts";

/** Link drifting stars into constellations that part around the pointer. */
export const constellation: Preset = preset(
  {
    count: 125,
    emit: 0,
    spread: 360,
    speed: 0.022,
    sway: 0,
    gravity: 0,
    drag: 1,
    duration: 7200,
    fade: 1.5,
    colors: ["#60a5fa", "#818cf8", "#14b8a6"],
    shapes: [circle({ size: [2, 5], flip: false })],
    behaviors: [
      connect({ distance: 132, width: 0.8, opacity: 0.55 }),
      twinkle({ speed: 1 }),
      repel("pointer", { strength: 0.07 }),
    ],
  },
  async (options) => await burst({ ...options, from: wholePage(options) })
);
