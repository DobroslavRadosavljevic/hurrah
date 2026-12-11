import { burst } from "./burst.ts";
import type { BurstOptions } from "./types.ts";

/**
 * A ready-made effect: call it like `burst()`, with your own options on top of its own. Its
 * `options` are what it sends to `burst()`, so a settings panel can show them. `Extra` is what a
 * preset takes beyond a burst's options, such as the `image` of the `logo` preset.
 */
export type Preset<Extra extends object = Record<never, never>> = ((options?: BurstOptions & Extra) => Promise<void>) & {
  readonly options: BurstOptions;
};

/**
 * Makes a preset from `options`. A preset with more than one burst (two cannons, a firework show),
 * or one that takes extra options, passes `run`, which gets the merged options and fires.
 * ```ts
 * export const gold = preset({ colors: ["#f5c542", "#e0a526"], count: 60 });
 * ```
 */
export function preset<Extra extends object = Record<never, never>>(
  options: BurstOptions,
  run: (options: BurstOptions & Extra) => Promise<unknown> = burst,
): Preset<Extra> {
  const fire = (overrides?: BurstOptions & Extra) => run({ ...options, ...overrides } as BurstOptions & Extra).then(() => {});
  return Object.assign(fire, { options });
}
