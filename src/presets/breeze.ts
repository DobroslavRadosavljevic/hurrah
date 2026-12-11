import { wind } from "../behaviors/wind.ts";
import { burst } from "../burst.ts";
import { sizeOf } from "../edges.ts";
import { preset } from "../preset.ts";
import type { Preset } from "../preset.ts";

/**
 * Confetti blows in from the left edge on gusts of wind and tumbles across the page, turning over
 * on both axes as it goes: a light, happy moment that does not cover the content for long.
 */
export const breeze: Preset = preset(
  {
    count: 150,
    angle: 10,
    spread: 30,
    speed: 0.55,
    gravity: 0.3,
    drag: 0.96,
    flip: 1.5,
    roll: 2,
    emit: 1.4,
    duration: 6000,
    behaviors: [wind({ x: 0.06, gusts: 0.9 })],
  },
  async (options) => {
    const { height } = sizeOf(options);
    await burst({
      ...options,
      from: options.from ?? { x: -20, y: height * 0.05, width: 0, height: height * 0.55 },
    });
  }
);
