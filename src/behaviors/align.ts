import type { Behavior } from "../types.ts";

/**
 * Turns each particle to point the way it moves: rain streaks that lean with the wind, arrows,
 * comets, fish. `offset` (degrees) turns the shape first: a shape drawn pointing up needs 90.
 * Its own spin is replaced; use it on shapes with `flip: false`.
 */
export const align = ({ offset = 0 }: { offset?: number } = {}): Behavior => {
  const turn = (offset * Math.PI) / 180;
  return {
    step(p) {
      if (p.vx || p.vy) {
        p.angle = Math.atan2(p.vy, p.vx) + turn;
      }
    },
  };
};
