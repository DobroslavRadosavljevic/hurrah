import { wind } from "../behaviors/wind.ts";
import { fromTop } from "../edges.ts";
import { preset } from "../preset.ts";
import type { Preset } from "../preset.ts";
import { rect } from "../shapes/rect.ts";
import { ribbon } from "../shapes/ribbon.ts";

/**
 * A ticker-tape parade: paper strips and long streamers rain from the top edge and drift on gusts
 * of wind. A big win, a launch day, a championship.
 */
export const parade: Preset = preset(
  {
    count: 150,
    angle: -90,
    spread: 40,
    speed: 0.2,
    gravity: 0.5,
    drag: 0.95,
    emit: 2.4,
    duration: 6500,
    colors: ["#ffffff", "#fff7e0", "#f5d06b", "#dfe7ef"],
    shapes: [
      rect({ size: [4, 6], aspect: [2.2, 3], radius: 0.4, weight: 4 }),
      ribbon({ size: [4, 6], length: 110, weight: 1 }),
    ],
    behaviors: [wind({ x: 0.03, gusts: 0.9 })],
  },
  async (options) => await fromTop(options, 20)
);
