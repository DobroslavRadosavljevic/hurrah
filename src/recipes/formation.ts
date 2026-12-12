import { burst } from "../burst.ts";
import { preset } from "../preset.ts";
import type { Preset } from "../preset.ts";
import { circle } from "../shapes/circle.ts";
import type { BurstOptions, Particle } from "../types.ts";

type Slot = { index: number; x: number; y: number; size: number };

/** A synchronized burst. Use the actual number emitted, including quality and motion limits. */
export function formation(
  defaults: BurstOptions,
  place: (p: Particle, slot: Slot, count: number, radius: number) => void
): Preset {
  return preset(
    {
      duration: 4400,
      emit: 0,
      speed: 0,
      gravity: 0,
      sway: 0,
      shapes: [circle({ size: 6, flip: false })],
      ...defaults,
    },
    async (options) => {
      let count = 0;
      await burst({
        ...options,
        behaviors: [
          {
            init(p) {
              // Skip the normal burst jitter so neighboring dots share an exact center.
              const origin = p.batch.spawner ? p : p.batch.area;
              (p.state ??= {}).formationSlot = {
                index: count++,
                x: origin.x,
                y: origin.y,
                size: p.w,
              } satisfies Slot;
            },
            step(p, width, height) {
              const radius = Math.min(140, width * 0.42, height * 0.4);
              place(p, p.state!.formationSlot as Slot, count, radius * Math.min(1, p.age * 4));
            },
          },
          ...(options.behaviors ?? []),
        ],
      });
    }
  );
}
