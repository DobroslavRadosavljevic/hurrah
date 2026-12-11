import { children } from "../children.ts";
import type { ChildOptions } from "../children.ts";
import type { Behavior, Particle } from "../types.ts";

/**
 * When a particle's life ends, it bursts into children: a firework shell at its peak, a seed pod,
 * a chain reaction (children can explode too). `options` can be a function of the dying particle,
 * to vary each explosion. Not on `out`: nothing explodes off screen.
 * ```ts
 * burst({ count: 1, duration: 900, behaviors: [explode({ count: 60, spread: 360, even: true })] });
 * ```
 */
export const explode = (
  options: ChildOptions | ((particle: Particle) => ChildOptions) = {}
): Behavior => ({
  event(p, name) {
    if (name === "death") {
      children(p, typeof options === "function" ? options(p) : options);
    }
  },
});
