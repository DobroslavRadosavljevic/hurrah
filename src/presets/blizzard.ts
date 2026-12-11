import { wind } from "../behaviors/wind.ts";
import { sizeOf } from "../edges.ts";
import { circle } from "../shapes/circle.ts";
import { streamPreset } from "../stream-preset.ts";
import type { StreamPreset } from "../stream-preset.ts";
import { stream } from "../stream.ts";
import { webgl } from "../webgl.ts";

/**
 * A snowstorm of thousands of flakes blown by gusts, drawn with WebGL (far past the 2D canvas's
 * 5,000): a winter launch, a holiday page. Runs until you stop it: `const storm = blizzard(); storm.stop();`.
 */
export const blizzard: StreamPreset = streamPreset(
  {
    rate: 700,
    angle: -90,
    spread: 30,
    speed: 0.1,
    gravity: 0.3,
    drag: 0.97,
    sway: 1.4,
    duration: 6000,
    colors: ["#ffffff", "#f1f7ff", "#dbeafe"],
    shapes: [circle({ size: [2, 5], flip: false })],
    behaviors: [wind({ x: 0.05, gusts: 0.9 })],
    renderer: webgl,
  },
  // The wind blows right, so flakes start from a top edge that reaches a screen past the left side.
  (options) => {
    const { width } = sizeOf(options);
    return stream({
      ...options,
      from: options.from ?? { x: -width * 0.6, y: -10, width: width * 1.6, height: 0 },
    });
  }
);
