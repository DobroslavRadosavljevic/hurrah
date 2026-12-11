import type { Behavior } from "../types.ts";
import { locate } from "../world.ts";
import type { Target } from "../world.ts";

/**
 * Swirls particles around `target`: a push across the line to it (counterclockwise for a positive
 * `strength`), plus an optional `pull` in. With `attract()` on the same target it makes a drain or
 * a black hole; alone, a whirlwind.
 */
export const vortex = (
  target: Target,
  { strength = 0.5, pull = 0 }: { strength?: number; pull?: number } = {}
): Behavior => ({
  step(p) {
    const at = locate(target, p);
    if (!at) {
      return;
    }
    const dx = at.x - p.x;
    const dy = at.y - p.y;
    const distance = Math.hypot(dx, dy) || 1;
    p.vx += (dy / distance) * strength + (dx / distance) * pull;
    p.vy += (-dx / distance) * strength + (dy / distance) * pull;
  },
});
