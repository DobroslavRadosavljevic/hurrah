import { fromTop } from "../edges.ts";
import { preset, type Preset } from "../preset.ts";
import { rect } from "../shapes/rect.ts";

/** Thin streaks fall fast from the top edge for about three seconds. */
export const rain: Preset = preset(
  {
    count: 220,
    angle: -90,
    spread: 4,
    speed: 0.4,
    gravity: 4,
    drag: 0.97,
    sway: 0,
    emit: 3,
    duration: 2500,
    colors: ["rgb(147 197 253 / 0.7)", "rgb(186 230 253 / 0.6)"],
    shapes: [rect({ size: [1, 1.6], aspect: [9, 14], radius: 0, flip: false, spin: false })],
  },
  (options) => fromTop(options, 30),
);
