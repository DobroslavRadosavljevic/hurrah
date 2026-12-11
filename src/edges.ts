import { burst } from "./burst.ts";
import type { BurstOptions, EmitOptions } from "./types.ts";

/**
 * Shared by the presets that start at the page's edges, not by any one preset: importing a preset
 * never pulls another preset in.
 */

/**
 * The size of where a burst draws, in CSS px: its `canvas`, or the viewport. 0 by 0 on a server
 * (no `window`), where the burst then resolves at once and draws nothing, like every other call.
 */
export const sizeOf = (options: EmitOptions): { width: number; height: number } => ({
  width: options.canvas?.clientWidth ?? (typeof window === "undefined" ? 0 : window.innerWidth),
  height: options.canvas?.clientHeight ?? (typeof window === "undefined" ? 0 : window.innerHeight),
});

/** The whole top edge as a start area, `above` px over it (particles start out of sight). */
export const topEdge = (options: EmitOptions, above: number): EmitOptions["from"] =>
  options.from ?? { x: 0, y: -above, width: sizeOf(options).width, height: 0 };

/**
 * One burst across the whole top edge. A `from` you pass wins; an explicit `from: undefined` does
 * not wipe out the edge.
 */
export const fromTop = async (options: BurstOptions, above: number): Promise<void> =>
  await burst({ ...options, from: topEdge(options, above) });

/** Two bursts, from the left and the right edge at `height` share of the page, aimed in at `angle`. */
export const fromSides = async (
  options: BurstOptions,
  height: number,
  angle: number
): Promise<unknown> => {
  const size = sizeOf(options);
  return await Promise.all([
    burst({ ...options, from: { x: 0, y: size.height * height }, angle }),
    burst({ ...options, from: { x: size.width, y: size.height * height }, angle: 180 - angle }),
  ]);
};

/** The whole bottom edge as a start area, `below` px under it: lanterns, bubbles from the floor. */
export const bottomEdge = (options: EmitOptions, below: number): EmitOptions["from"] => {
  const size = sizeOf(options);
  return options.from ?? { x: 0, y: size.height + below, width: size.width, height: 0 };
};

/** The whole page as a start area: fireflies, dust, anything that appears in place. */
export const wholePage = (options: EmitOptions): EmitOptions["from"] => {
  const size = sizeOf(options);
  return options.from ?? { x: 0, y: 0, width: size.width, height: size.height };
};
