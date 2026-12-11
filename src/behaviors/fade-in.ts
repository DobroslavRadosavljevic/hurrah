import type { Behavior } from "../types.ts";

/** Fades each particle in over its first `seconds`, so it appears instead of popping in. */
export const fadeIn = (seconds = 0.25): Behavior => ({
  look(p, look) {
    if (p.age < seconds) {
      look.alpha *= p.age / seconds;
    }
  },
});
