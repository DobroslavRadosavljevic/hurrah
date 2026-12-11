import { align } from "../behaviors/align.ts";
import { fromTop } from "../edges.ts";
import { preset } from "../preset.ts";
import type { Preset } from "../preset.ts";
import { rect } from "../shapes/rect.ts";
import { splash } from "../splash.ts";

/** Thin streaks fall fast from the top edge, lean with the wind, and splash on the bottom of the page. */
export const rain: Preset = preset(
  {
    count: 200,
    angle: -90,
    spread: 4,
    speed: 0.4,
    gravity: 4,
    drag: 0.97,
    wind: 0.04,
    sway: 0,
    emit: 3,
    duration: 2500,
    colors: ["rgb(147 197 253 / 0.7)", "rgb(186 230 253 / 0.6)"],
    shapes: [rect({ size: [1, 1.6], aspect: [9, 14], radius: 0, flip: false, spin: false })],
    behaviors: [align({ offset: -90 }), splash()],
  },
  async (options) => await fromTop(options, 30)
);
