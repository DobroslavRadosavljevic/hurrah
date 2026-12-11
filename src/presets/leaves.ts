import { turbulence } from "../behaviors/turbulence.ts";
import { fromTop } from "../edges.ts";
import { LEAF } from "../figures.ts";
import { preset } from "../preset.ts";
import type { Preset } from "../preset.ts";
import { path } from "../shapes/path.ts";

/** Autumn leaves tumble down from the top edge. */
export const leaves: Preset = preset(
  {
    count: 45,
    angle: -90,
    spread: 40,
    speed: 0.08,
    gravity: 0.14,
    drag: 0.97,
    wind: -0.01,
    sway: 3,
    flip: 0.7,
    emit: 4,
    behaviors: [turbulence({ strength: 0.12 })],
    duration: 9000,
    colors: ["#e76f24", "#d9480f", "#f4a259", "#c08a2b", "#9c3d10"],
    shapes: [path(LEAF, { size: [14, 22] })],
  },
  async (options) => await fromTop(options, 24)
);
