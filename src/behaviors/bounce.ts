import type { Behavior } from "../types.ts";

/**
 * Lands on the bottom edge and bounces instead of falling through: coins on a counter, confetti
 * that piles for a moment. `bounce` is the share of speed kept on each hit; `friction` slows the
 * slide. It lives out its `duration` on the floor, then fades.
 */
export const bounce = ({ bounce = 0.45, friction = 0.85 }: { bounce?: number; friction?: number } = {}): Behavior => ({
  step(p, _, height) {
    const floor = height - (p.h * p.scale) / 2;
    if (p.y > floor && p.vy > 0) {
      p.y = floor;
      p.vy *= -bounce;
      p.vx *= friction;
      p.spin *= friction;
      p.flipSpeed *= friction;
      p.swayWidth *= friction;
    }
  },
});
