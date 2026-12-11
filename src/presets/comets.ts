import { glow } from "../behaviors/glow.ts";
import { over } from "../behaviors/over.ts";
import { trail } from "../behaviors/trail.ts";
import { burst } from "../burst.ts";
import { sizeOf } from "../edges.ts";
import { preset } from "../preset.ts";
import type { Preset } from "../preset.ts";
import { circle } from "../shapes/circle.ts";

/**
 * Shooting stars streak across the sky from the left edge, with long glowing tails that cool
 * from white to blue: a wish, a launch, a new start. Best on dark pages.
 */
export const comets: Preset = preset(
  {
    count: 7,
    angle: -18,
    spread: 14,
    speed: 1.35,
    gravity: 0.04,
    drag: 0.99,
    sway: 0,
    emit: 1.4,
    duration: 2000,
    fade: 0.4,
    shapes: [circle({ size: [3, 4.5], flip: false })],
    behaviors: [
      trail({ length: 9, width: 0.8, alpha: 0.55 }),
      glow(),
      over({ color: ["#ffffff", "#a5f3fc", "#38bdf8"] }),
    ],
  },
  async (options) => {
    const { height } = sizeOf(options);
    await burst({
      ...options,
      from: options.from ?? { x: -10, y: height * 0.05, width: 0, height: height * 0.35 },
    });
  }
);
