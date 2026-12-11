import { align } from "../behaviors/align.ts";
import { wind } from "../behaviors/wind.ts";
import { sizeOf } from "../edges.ts";
import { rect } from "../shapes/rect.ts";
import { splash } from "../splash.ts";
import { streamPreset } from "../stream-preset.ts";
import type { StreamPreset } from "../stream-preset.ts";
import { stream } from "../stream.ts";
import { webgl } from "../webgl.ts";

/**
 * A heavy storm: thousands of streaks a second lean with gusts and splash on the bottom of the
 * page, drawn with WebGL. Runs until you stop it: `const storm = downpour(); storm.stop();`.
 */
export const downpour: StreamPreset = streamPreset(
  {
    rate: 900,
    angle: -90,
    spread: 4,
    speed: 0.5,
    gravity: 4,
    drag: 0.97,
    sway: 0,
    duration: 2500,
    colors: ["rgb(147 197 253 / 0.7)", "rgb(186 230 253 / 0.6)"],
    shapes: [rect({ size: [1, 1.6], aspect: [9, 14], radius: 0, flip: false, spin: false })],
    behaviors: [align({ offset: -90 }), wind({ x: 0.06, gusts: 0.8 }), splash(3)],
    renderer: webgl,
  },
  // The wind blows right, so drops start from a top edge that reaches past the left side.
  (options) => {
    const { width } = sizeOf(options);
    return stream({
      ...options,
      from: options.from ?? { x: -width * 0.4, y: -30, width: width * 1.4, height: 0 },
    });
  }
);
