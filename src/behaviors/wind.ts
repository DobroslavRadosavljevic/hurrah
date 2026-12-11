import { clock } from "../stage.ts";
import type { Behavior } from "../types.ts";

/**
 * A wind that blows in gusts: a push of `x` and `y` px a step² (as the `wind` option), that rises
 * and falls by `gusts` (0 steady, 1 from still to twice as strong) on a slow, uneven beat. Every
 * particle feels the same gust at the same moment, so a field of snow sways as one. Best as a
 * `field()`, so it moves particles that are already in flight:
 * ```ts
 * const stop = field(wind({ x: 0.15, gusts: 0.8 }));
 * ```
 */
export const wind = ({
  x = 0.1,
  y = 0,
  gusts = 0.6,
}: { x?: number; y?: number; gusts?: number } = {}): Behavior => ({
  step(p) {
    // Two slow waves of unrelated lengths (about 4.7s and 2.9s): their sum does not repeat soon,
    // so gusts feel uneven. Light particles (small) are pushed a little more than heavy ones.
    const t = clock.step / 60;
    const gust = 1 + gusts * (0.6 * Math.sin(t * 1.33) + 0.4 * Math.sin(t * 2.17 + 1.7));
    const light = 1.2 - 0.4 * p.seed;
    p.vx += x * gust * light;
    p.vy += y * gust * light;
  },
});
