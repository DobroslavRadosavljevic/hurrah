import type { Behavior } from "../types.ts";

/**
 * Gusty, uneven air: a push that changes with place and time, so petals and leaves drift and
 * curl instead of swinging on one clean sine. Two crossing waves per axis, each particle on its
 * own phase: no noise table, no allocation. The drag keeps the push from adding up.
 * `strength` is px a step², `scale` how wide a gust is (smaller is wider).
 */
export const turbulence = ({
  strength = 0.12,
  scale = 0.008,
}: { strength?: number; scale?: number } = {}): Behavior => ({
  step(p) {
    const phase = p.seed * 40;
    p.vx +=
      strength *
      (Math.sin(p.y * scale + p.age * 1.3 + phase) +
        0.5 * Math.sin(p.y * scale * 2.7 - p.age * 2.1));
    p.vy += strength * 0.5 * Math.cos(p.x * scale * 1.4 + p.age * 1.7 + phase);
  },
});
