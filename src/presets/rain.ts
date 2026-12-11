import { align } from "../behaviors/align.ts";
import { children } from "../children.ts";
import { fromTop } from "../edges.ts";
import { preset, type Preset } from "../preset.ts";
import { circle } from "../shapes/circle.ts";
import { rect } from "../shapes/rect.ts";
import type { Behavior } from "../types.ts";

const droplet = circle({ size: [1.5, 2.5], flip: false });

/** A drop that hits the bottom of the page bursts into a few tiny droplets and is gone. */
const splash: Behavior = {
  step(p, _, height) {
    if (p.y < height - 2) return;
    children(p, { count: 4, angle: 90, spread: 120, speed: 0.16, gravity: 0.7, duration: 380, fade: 0.2, shapes: [droplet] });
    return false;
  },
};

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
    behaviors: [align({ offset: -90 }), splash],
  },
  (options) => fromTop(options, 30),
);
