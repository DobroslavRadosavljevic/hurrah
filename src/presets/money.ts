import { DISC, RING } from "../figures.ts";
import { preset } from "../preset.ts";
import type { Preset } from "../preset.ts";
import { path } from "../shapes/path.ts";
import { text } from "../shapes/text.ts";

/** Bills float and flutter down while coins drop fast, in one burst: a payment, a payout, a sale. */
export const money: Preset = preset({
  count: 40,
  spread: 90,
  speed: 1,
  colors: ["#f5c542", "#e0a526", "#ffd966"],
  shapes: [
    text("💸", { size: [18, 26], weight: 2, physics: { gravity: 0.45, drag: 0.92, sway: 2.2 } }),
    text("💵", { size: [18, 26], weight: 2, physics: { gravity: 0.45, drag: 0.92, sway: 2.2 } }),
    path([DISC, { d: RING, color: "rgb(120 72 0 / 0.28)", rule: "evenodd" }], {
      size: [11, 15],
      weight: 3,
      physics: { gravity: 1.3, flip: 1.6 },
    }),
  ],
});
