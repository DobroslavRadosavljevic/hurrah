import { glow } from "../behaviors/glow.ts";
import { over } from "../behaviors/over.ts";
import { vortex } from "../behaviors/vortex.ts";
import { burst } from "../burst.ts";
import { sizeOf } from "../edges.ts";
import { preset } from "../preset.ts";
import type { Preset } from "../preset.ts";
import { circle } from "../shapes/circle.ts";
import type { Spawner } from "../types.ts";
import { webgl } from "../webgl.ts";

/** Arms of the spiral, and how far each one winds, in radians per px from the center. */
const ARMS = 3;
const WIND = 0.018;

/**
 * Six thousand stars appear along three spiral arms around the button and turn as one galaxy,
 * the inner stars faster, so the arms wind up; they burn white to violet to deep blue. Drawn with
 * WebGL: a launch, a level up, a big moment. Best on dark pages. `radius` is its size in px.
 */
export const galaxy: Preset<{ radius?: number }> = preset<{ radius?: number }>(
  {
    count: 6000,
    speed: 0.01,
    gravity: 0,
    drag: 0.96,
    sway: 0,
    emit: 0.5,
    duration: 4200,
    fade: 1.2,
    shapes: [circle({ size: [1.4, 3], flip: false })],
    renderer: webgl,
  },
  async ({ radius = 240, ...options }) => {
    // It measures its target before the engine's own server check, so it checks first.
    if (typeof window === "undefined") {
      return;
    }
    const size = sizeOf(options);
    const { from } = options;
    const target =
      from && typeof from !== "function" ? from : { x: size.width / 2, y: size.height / 2 };
    // Where the center is, in the canvas's px: an element is measured once, when it fires.
    const box = target instanceof Element ? target.getBoundingClientRect() : undefined;
    const arms: Spawner = (random, index, offset) => {
      const x0 = box ? box.left + box.width / 2 - offset.x : (target as { x: number }).x;
      const y0 = box ? box.top + box.height / 2 - offset.y : (target as { y: number }).y;
      // More stars near the middle (the square root spreads them evenly over the disc, its
      // square packs the core), each on its arm with a little scatter.
      const distance = radius * random() ** 1.6;
      const angle =
        ((index % ARMS) * Math.PI * 2) / ARMS + distance * WIND + (random() - 0.5) * 0.55;
      return { x: x0 + Math.cos(angle) * distance, y: y0 + Math.sin(angle) * distance };
    };
    await burst({
      ...options,
      from: arms,
      behaviors: [
        vortex(target, { strength: 0.06, pull: 0.004 }),
        glow(),
        over({
          color: ["#ffffff", "#c4b5fd", "#7c3aed", "#1e3a8a"],
          alpha: [0, 1, 1, 1],
          size: [1.3, 0.7],
        }),
        ...(options.behaviors ?? []),
      ],
    });
  }
);
