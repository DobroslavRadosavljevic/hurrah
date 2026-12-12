import { collide } from "../behaviors/collide.ts";
import { fromTop } from "../edges.ts";
import { DISC, RING } from "../figures.ts";
import { preset } from "../preset.ts";
import type { Preset } from "../preset.ts";
import { path } from "../shapes/path.ts";
import { rect } from "../shapes/rect.ts";

/** Shower the entire page with bouncing gold bars and spinning coins. */
export const goldRush: Preset = preset(
  {
    count: 165,
    emit: 1.85,
    angle: -90,
    spread: 48,
    speed: 0.35,
    gravity: 2.1,
    drag: 0.98,
    sway: 0.3,
    duration: 4400,
    colors: ["#ca8a04", "#eab308", "#facc15"],
    shapes: [
      rect({ size: [15, 24], aspect: 0.45, radius: 2 }),
      path([DISC, { d: RING, rule: "evenodd", color: "#854d0e" }], { size: [9, 17], weight: 3 }),
    ],
    behaviors: [collide({ edges: ["floor", "walls"], bounce: 0.6, friction: 0.85 })],
  },
  async (options) => await fromTop(options, 12)
);
