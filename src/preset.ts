import { burst } from "./burst.ts";
import type { BurstOptions } from "./types.ts";

/**
 * A ready-made effect: call it like `burst()`, with your own options on top of its own. Its
 * `options` are what it sends to `burst()`, so a settings panel can show them.
 */
export type Preset = ((options?: BurstOptions) => Promise<void>) & { readonly options: BurstOptions };

/**
 * Makes a preset from `options`. A preset with more than one burst (two cannons, a firework show)
 * passes `run`, which gets the merged options and fires the bursts.
 * ```ts
 * export const gold = preset({ colors: ["#f5c542", "#e0a526"], count: 60 });
 * ```
 */
export function preset(
  options: BurstOptions,
  run: (options: BurstOptions) => Promise<unknown> = burst,
): Preset {
  const fire = (overrides?: BurstOptions) => run({ ...options, ...overrides }).then(() => {});
  return Object.assign(fire, { options });
}
