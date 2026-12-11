import type { Sample } from "../spawners/sample.ts";
import type { Behavior } from "../types.ts";

/**
 * Flies each particle to its own place in `shape` (from `sample()`) on a spring and holds it
 * there: confetti that forms a word, a logo that assembles itself. Places are handed out in
 * order, so the shape fills evenly. `strength` is the spring, `damping` the share of speed kept
 * each step (lower settles faster). Use `gravity: 0` and a long `duration`.
 */
export function seek(shape: Sample, { strength = 0.06, damping = 0.82 }: { strength?: number; damping?: number } = {}): Behavior {
  let next = 0;
  const count = shape.points.length / 2;
  return {
    init(p) {
      const at = (next++ % Math.max(1, count)) * 2;
      const state = (p.state ??= {});
      state.tx = shape.points[at] ?? p.x;
      state.ty = shape.points[at + 1] ?? p.y;
    },
    step(p) {
      const { tx, ty } = p.state as { tx: number; ty: number };
      const { left, top } = p.batch.stage;
      p.vx = (p.vx + (tx - left - p.x) * strength) * damping;
      p.vy = (p.vy + (ty - top - p.y) * strength) * damping;
      // Settle flat and still, so the shape reads.
      p.spin *= damping;
      p.swayWidth *= damping;
    },
  };
}
