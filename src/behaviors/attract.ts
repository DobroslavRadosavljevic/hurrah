import { signal } from "../stage.ts";
import type { Behavior } from "../types.ts";
import { locate, watchPointer } from "../world.ts";
import type { Target } from "../world.ts";

/**
 * Pulls particles toward `target` (an element, a point, `"pointer"`): coins that fly into a
 * wallet icon, sparks drawn to the cursor. `strength` is px a step² (with the default drag a
 * particle settles near strength / 0.06 px a step). Within `radius` px it sends `arrive`, and with
 * `absorb` (default) it ends there, as if taken in. Set the burst's `gravity: 0` for a clean pull.
 */
export const attract = (
  target: Target,
  {
    strength = 0.6,
    radius = 14,
    absorb = true,
  }: { strength?: number; radius?: number; absorb?: boolean } = {}
): Behavior => {
  if (target === "pointer") {
    watchPointer();
  }
  return {
    step(p) {
      const at = locate(target, p);
      if (!at) {
        return undefined;
      }
      const dx = at.x - p.x;
      const dy = at.y - p.y;
      const distance = Math.hypot(dx, dy) || 1;
      if (distance < radius) {
        if (p.state?.arrived !== true) {
          (p.state ??= {}).arrived = true;
          signal(p, "arrive");
        }
        if (absorb) {
          return false;
        }
      }
      p.vx += (dx / distance) * strength;
      p.vy += (dy / distance) * strength;
      return undefined;
    },
    init(p) {
      if (p.state) {
        p.state.arrived = false;
      }
    },
  };
};
