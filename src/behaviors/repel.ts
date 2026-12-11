import type { Behavior } from "../types.ts";
import { locate, watchPointer } from "../world.ts";
import type { Target } from "../world.ts";

/**
 * Pushes particles away from `target` (default the pointer) when they come within `radius` px,
 * harder the closer they are: a cursor that parts the snow, a button that brushes confetti aside.
 */
export const repel = (
  target: Target = "pointer",
  { radius = 120, strength = 1.4 }: { radius?: number; strength?: number } = {}
): Behavior => {
  if (target === "pointer") {
    watchPointer();
  }
  return {
    step(p) {
      const at = locate(target, p);
      if (!at) {
        return;
      }
      const dx = p.x - at.x;
      const dy = p.y - at.y;
      const distance = Math.hypot(dx, dy);
      if (distance >= radius || distance === 0) {
        return;
      }
      const push = (1 - distance / radius) * strength;
      p.vx += (dx / distance) * push;
      p.vy += (dy / distance) * push;
    },
  };
};
