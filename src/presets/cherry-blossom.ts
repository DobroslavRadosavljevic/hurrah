import { explode } from "../behaviors/explode.ts";
import { turbulence } from "../behaviors/turbulence.ts";
import { fromTop } from "../edges.ts";
import { PETAL } from "../figures.ts";
import { preset } from "../preset.ts";
import type { Preset } from "../preset.ts";
import { path } from "../shapes/path.ts";
import { text } from "../shapes/text.ts";

/** Scatter blossoms that open into individual petals as they descend. */
export const cherryBlossom: Preset = preset(
  {
    count: 22,
    angle: -90,
    spread: 44,
    speed: 0.28,
    drag: 0.993,
    gravity: 0.11,
    sway: 1,
    emit: 2.2,
    duration: 1550,
    fade: 0.07,
    colors: ["#f472b6", "#fb7185", "#f9a8d4"],
    shapes: [text("🌸", { size: [16, 28] })],
    behaviors: [
      explode({
        count: 5,
        even: true,
        spread: 360,
        speed: 0.19,
        gravity: 0.4,
        drag: 0.97,
        duration: 4700,
        shapes: [path(PETAL, { size: [8, 14] })],
        behaviors: [turbulence({ strength: 0.06 })],
      }),
    ],
  },
  async (options) => await fromTop(options, 12)
);
