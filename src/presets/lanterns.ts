import { fadeIn } from "../behaviors/fade-in.ts";
import { turbulence } from "../behaviors/turbulence.ts";
import { burst } from "../burst.ts";
import { bottomEdge } from "../edges.ts";
import { preset } from "../preset.ts";
import type { Preset } from "../preset.ts";
import { rect } from "../shapes/rect.ts";

/** Paper lanterns rise slowly from the bottom of the page on a warm breeze: a festival, a wish, a goodnight. */
export const lanterns: Preset = preset(
  {
    count: 16,
    angle: 90,
    spread: 20,
    speed: 0.12,
    gravity: -0.05,
    drag: 0.99,
    sway: 1.5,
    emit: 3,
    duration: 9000,
    fade: 1.5,
    colors: ["#ffb347", "#ff8c42", "#ffd27f", "#ff7043"],
    shapes: [rect({ size: [14, 20], aspect: [1.2, 1.4], radius: 4, flip: false, spin: false })],
    behaviors: [fadeIn(0.8), turbulence({ strength: 0.03 })],
  },
  async (options) => await burst({ ...options, from: bottomEdge(options, 20) })
);
