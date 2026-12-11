import type { Behavior } from "../types.ts";
import { at, progress } from "./curve.ts";

/** Size over the particle's life, as stops spread evenly from birth to death: `sizeOverLife(1, 0)` shrinks away. */
export const sizeOverLife = (...stops: number[]): Behavior => ({
  look(p, look) {
    look.scale *= at(stops, progress(p));
  },
});
