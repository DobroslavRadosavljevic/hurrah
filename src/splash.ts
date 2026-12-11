import { children } from "./children.ts";
import { circle } from "./shapes/circle.ts";
import type { Behavior } from "./types.ts";

/**
 * Shared by the rain presets, not by any one preset: a drop that reaches the bottom of the canvas
 * bursts into `count` tiny droplets and ends there.
 */
export const splash = (count = 4): Behavior => {
  const droplet = circle({ size: [1.5, 2.5], flip: false });
  return {
    step(p, _, height) {
      if (p.y < height - 2) {
        return undefined;
      }
      children(p, {
        count,
        angle: 90,
        spread: 120,
        speed: 0.16,
        gravity: 0.7,
        duration: 380,
        fade: 0.2,
        shapes: [droplet],
      });
      return false;
    },
  };
};
