import { turbulence } from "../behaviors/turbulence.ts";
import { fromTop } from "../edges.ts";
import { PETAL } from "../figures.ts";
import { preset } from "../preset.ts";
import type { Preset } from "../preset.ts";
import { path } from "../shapes/path.ts";

/** Cherry blossom petals drift down and across on a light wind. */
export const petals: Preset = preset(
  {
    count: 70,
    angle: -90,
    spread: 40,
    speed: 0.08,
    gravity: 0.1,
    drag: 0.98,
    wind: 0.012,
    sway: 2.5,
    flip: 0.5,
    emit: 4,
    behaviors: [turbulence({ strength: 0.1 })],
    duration: 9000,
    colors: ["#ffc8dd", "#ffafcc", "#fde2ea", "#f9a8d4"],
    shapes: [path(PETAL, { size: [9, 14] })],
  },
  async (options) => await fromTop(options, 16)
);
