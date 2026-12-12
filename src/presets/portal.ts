import { trail } from "../behaviors/trail.ts";
import { burst } from "../burst.ts";
import { orbit } from "../interaction.ts";
import { preset } from "../preset.ts";
import type { Preset } from "../preset.ts";
import { centerOf } from "../recipes/placement.ts";
import { circle } from "../shapes/circle.ts";
import { ring } from "../spawners/ring.ts";

/** Open a spinning turquoise portal ringed with short luminous arcs. */
export const portal: Preset<{ radius?: number }> = preset<{ radius?: number }>(
  {
    count: 28,
    duration: 3300,
    gravity: 0,
    speed: 0.07,
    sway: 0,
    emit: 0.45,
    colors: ["#2dd4bf", "#22d3ee", "#2563eb"],
    shapes: [circle({ size: [2, 5], flip: false })],
  },
  async ({ radius = 84, ...options }) => {
    const at = centerOf(options);
    await burst({
      ...options,
      from: ring(at, radius),
      behaviors: [
        orbit(at, { radius, speed: 0.58 }),
        trail({ length: 5, width: 0.7 }),
        ...(options.behaviors ?? []),
      ],
    });
  }
);
