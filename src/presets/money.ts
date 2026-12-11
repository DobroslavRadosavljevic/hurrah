import { DISC, RING } from "../figures.ts";
import { preset, type Preset } from "../preset.ts";
import { path } from "../shapes/path.ts";
import { text } from "../shapes/text.ts";

/** Bills and coins: a payment, a payout, a sale. */
export const money: Preset = preset({
  count: 40,
  spread: 90,
  speed: 1,
  gravity: 0.85,
  colors: ["#f5c542", "#e0a526", "#ffd966"],
  shapes: [
    text("💸", { size: [18, 26], weight: 2 }),
    text("💵", { size: [18, 26], weight: 2 }),
    path([DISC, { d: RING, color: "rgb(120 72 0 / 0.28)", rule: "evenodd" }], { size: [11, 15], weight: 3 }),
  ],
});
