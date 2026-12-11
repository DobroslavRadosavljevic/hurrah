import type { Behavior } from "../types.ts";
import { at, progress } from "./curve.ts";

/**
 * Opacity over the particle's life, as stops spread evenly from birth to death, times the end
 * fade. `alphaOverLife(0, 1, 1)` fades in over the first half.
 */
export const alphaOverLife = (...stops: number[]): Behavior => ({
  look(p, look) {
    look.alpha *= at(stops, progress(p));
  },
});
