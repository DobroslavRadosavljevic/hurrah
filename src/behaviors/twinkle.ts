import type { Behavior } from "../types.ts";

/**
 * Flickers the opacity, each particle on its own phase: glitter, stars, magic. `speed` is
 * flickers a second, `depth` how far it dims (0 to 1).
 */
export const twinkle = ({
  speed = 3,
  depth = 0.7,
}: { speed?: number; depth?: number } = {}): Behavior => ({
  look(p, look) {
    look.alpha *= 1 - depth * (0.5 + 0.5 * Math.sin((p.age * speed + p.seed) * Math.PI * 2));
  },
});
