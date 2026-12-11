import { collide } from "../behaviors/collide.ts";
import { DISC, RING } from "../figures.ts";
import { preset } from "../preset.ts";
import type { Preset } from "../preset.ts";
import { path } from "../shapes/path.ts";
import { text } from "../shapes/text.ts";

/**
 * A shower of coins, money bags and gems that rains down and bounces on the bottom of the page,
 * each with its own weight: a big win, a payout, a top seller.
 */
export const jackpot: Preset = preset({
  count: 70,
  spread: 100,
  speed: 1.25,
  duration: 4500,
  colors: ["#f5c542", "#e0a526", "#ffd966"],
  shapes: [
    path([DISC, { d: RING, color: "rgb(120 72 0 / 0.28)", rule: "evenodd" }], {
      size: [12, 18],
      spin: false,
      weight: 5,
      physics: { gravity: 1.4, flip: 1.8 },
    }),
    text("💰", { size: [20, 28], physics: { gravity: 1.1, drag: 0.93 } }),
    text("💎", { size: [16, 22], physics: { gravity: 1.25 } }),
  ],
  behaviors: [collide({ edges: ["floor"], bounce: 0.45 })],
});
