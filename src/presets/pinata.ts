import { collide } from "../behaviors/collide.ts";
import { STAR } from "../figures.ts";
import { preset } from "../preset.ts";
import type { Preset } from "../preset.ts";
import { circle } from "../shapes/circle.ts";
import { path } from "../shapes/path.ts";
import { rect } from "../shapes/rect.ts";
import { text } from "../shapes/text.ts";

/**
 * Candy bursts out of a piñata and bounces on the floor: gumballs drop fast, stars and wrapped
 * sweets tumble, a few lollipops float. A birthday, a surprise, a reward.
 */
export const pinata: Preset = preset({
  count: 60,
  spread: 160,
  speed: 1.1,
  duration: 4500,
  colors: ["#ff5e7e", "#ffb020", "#3ddc97", "#38bdf8", "#8b5cf6", "#f472b6"],
  shapes: [
    circle({ size: [7, 11], weight: 3, flip: false, physics: { gravity: 1.3 } }),
    path(STAR, { size: [10, 14], weight: 2 }),
    rect({ size: [10, 13], aspect: [0.55, 0.65], radius: 3, weight: 2, physics: { flip: 0.6 } }),
    text("🍭", { size: [18, 24], physics: { gravity: 0.7, drag: 0.93 } }),
    text("🍬", { size: [16, 22], physics: { gravity: 0.9 } }),
  ],
  behaviors: [collide({ edges: ["floor"], bounce: 0.5, friction: 0.82 })],
});
