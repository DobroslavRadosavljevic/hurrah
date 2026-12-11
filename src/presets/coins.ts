import { DISC, RING } from "../figures.ts";
import { preset, type Preset } from "../preset.ts";
import { path } from "../shapes/path.ts";

/** Gold coins that spin over as they fall: rewards, points, credits. */
export const coins: Preset = preset({
  count: 36,
  spread: 80,
  speed: 1.05,
  gravity: 1.1,
  flip: 1.6,
  colors: ["#f5c542", "#e0a526", "#ffd966"],
  shapes: [path([DISC, { d: RING, color: "rgb(120 72 0 / 0.28)", rule: "evenodd" }], { size: [12, 18], spin: false })],
});
