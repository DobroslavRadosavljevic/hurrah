import { burst } from "./burst.ts";
import type { BurstOptions } from "./types.ts";

/**
 * Shared by the presets that start at the page's edges, not by any one preset: importing a preset
 * never pulls another preset in.
 */

/** The size of where a burst draws, in CSS px: its `canvas`, or the viewport. */
export const sizeOf = (options: BurstOptions): { width: number; height: number } => ({
  width: options.canvas?.clientWidth ?? innerWidth,
  height: options.canvas?.clientHeight ?? innerHeight,
});

/** The whole top edge as a start area, `above` px over it (particles start out of sight). */
export const topEdge = (options: BurstOptions, above: number): BurstOptions["from"] =>
  options.from ?? { x: 0, y: -above, width: sizeOf(options).width, height: 0 };

/**
 * One burst across the whole top edge. A `from` you pass wins; an explicit `from: undefined` does
 * not wipe out the edge.
 */
export const fromTop = (options: BurstOptions, above: number): Promise<void> =>
  burst({ ...options, from: topEdge(options, above) });

/** Two bursts, from the left and the right edge at `height` share of the page, aimed in at `angle`. */
export const fromSides = (options: BurstOptions, height: number, angle: number): Promise<unknown> => {
  const size = sizeOf(options);
  return Promise.all([
    burst({ ...options, from: { x: 0, y: size.height * height }, angle }),
    burst({ ...options, from: { x: size.width, y: size.height * height }, angle: 180 - angle }),
  ]);
};
