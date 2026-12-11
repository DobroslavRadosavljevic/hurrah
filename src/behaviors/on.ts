import type { Behavior, Particle } from "../types.ts";

/**
 * Calls `listener` when `name` happens to a particle: `death`, `out`, `land`, `arrive`, or a name
 * of your own. The hook for sounds, haptics and counters; the engine plays nothing itself.
 * ```ts
 * burst({ shapes: [coin], behaviors: [bounce(), on("land", () => clink.play())] });
 * ```
 */
export const on = (name: string, listener: (particle: Particle) => void): Behavior => ({
  event(p, event) {
    if (event === name) listener(p);
  },
});
