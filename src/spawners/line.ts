import type { Spawner } from "../types.ts";

/**
 * Starts particles anywhere on the line from `a` to `b` (canvas px): a curtain, a ground line, the
 * edge of a progress bar. `angle` (degrees) throws them all one way; default is the burst's.
 */
export const line =
  (
    a: { x: number; y: number },
    b: { x: number; y: number },
    { angle }: { angle?: number } = {}
  ): Spawner =>
  (random) => {
    const t = random();
    return { x: a.x + (b.x - a.x) * t, y: a.y + (b.y - a.y) * t, angle };
  };
