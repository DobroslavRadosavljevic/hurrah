import { collide } from "../behaviors/collide.ts";
import { DISC, RING } from "../figures.ts";
import { preset } from "../preset.ts";
import type { Preset } from "../preset.ts";
import { path } from "../shapes/path.ts";

/** Gold coins that spin over, drop, and bounce on the bottom of the page: rewards, points, credits. */
export const coins: Preset = preset({
  count: 36,
  spread: 80,
  speed: 1.05,
  gravity: 1.3,
  flip: 1.6,
  duration: 4200,
  colors: ["#f5c542", "#e0a526", "#ffd966"],
  shapes: [
    path([DISC, { d: RING, color: "rgb(120 72 0 / 0.28)", rule: "evenodd" }], {
      size: [12, 18],
      spin: false,
    }),
  ],
  behaviors: [collide({ edges: ["floor"], bounce: 0.4, friction: 0.85 })],
});
