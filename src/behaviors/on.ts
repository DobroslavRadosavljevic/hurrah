import type { Behavior, Particle, ParticleEvent } from "../types.ts";

/**
 * Calls `listener` when `name` happens to a particle: `death`, `out`, `hit`, `land`, `arrive`, `pop`, or a name
 * of your own. The hook for sounds, haptics and counters; the engine plays nothing itself.
 * ```ts
 * burst({ shapes: [coin], behaviors: [collide({ edges: ["floor"] }), on("land", () => clink.play())] });
 * ```
 */
export const on = (
  name: string,
  listener: (particle: Particle, detail: ParticleEvent) => void
): Behavior => ({
  event(p, event, detail) {
    if (event === name) {
      listener(p, detail ?? {});
    }
  },
});
