import type { Behavior } from "../types.ts";

/**
 * Adds light instead of covering what is under it (`lighter`): sparks that overlap burn brighter.
 * Best on dark pages; on white, light added to white stays white. No `shadowBlur`, which costs a
 * blur per particle.
 */
export const glow = (): Behavior => ({
  look(_, look) {
    look.blend = "lighter";
  },
});
