import { wind } from "../behaviors/wind.ts";
import { burst } from "../burst.ts";
import { bottomEdge } from "../edges.ts";
import { preset } from "../preset.ts";
import type { Preset } from "../preset.ts";
import { circle } from "../shapes/circle.ts";
import { rect } from "../shapes/rect.ts";
import { ribbon } from "../shapes/ribbon.ts";

/** Throw curled ribbons and colorful paper into the air from below. */
export const festival: Preset = preset(
  {
    count: 175,
    emit: 1.25,
    spread: 65,
    speed: 1.7,
    drag: 0.975,
    gravity: 1.25,
    sway: 1.5,
    duration: 5300,
    colors: ["#f43f5e", "#f59e0b", "#10b981", "#8b5cf6"],
    shapes: [ribbon({ length: 135, twist: 0.7 }), rect({ weight: 5 }), circle({ weight: 2 })],
    behaviors: [wind({ x: 0.055, gusts: 0.85 })],
  },
  async (options) => await burst({ ...options, from: bottomEdge(options, 15) })
);
