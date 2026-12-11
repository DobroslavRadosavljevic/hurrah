import { burst } from "../burst.ts";
import { preset } from "../preset.ts";
import type { Preset } from "../preset.ts";

/**
 * Five bursts in one: a fast narrow core, a wide slow cloud, and big and small pieces at
 * different speeds, so it looks like one real popper, not one even fan.
 */
export const realistic: Preset = preset({ count: 200 }, async (options) => {
  const total = options.count ?? 200;
  const layer = async (share: number, extra: Parameters<typeof burst>[0]) =>
    await burst({ ...options, ...extra, count: Math.round(total * share) });
  return await Promise.all([
    layer(0.25, { spread: 26, speed: 1.25 }),
    layer(0.2, { spread: 60 }),
    layer(0.35, { spread: 100, drag: 0.91, scale: 0.8 }),
    layer(0.1, { spread: 120, speed: 0.6, drag: 0.92, scale: 1.2 }),
    layer(0.1, { spread: 120, speed: 1.1 }),
  ]);
});
