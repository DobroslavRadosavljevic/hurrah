import { attract } from "../behaviors/attract.ts";
import { trail } from "../behaviors/trail.ts";
import { vortex } from "../behaviors/vortex.ts";
import { burst } from "../burst.ts";
import { preset } from "../preset.ts";
import type { Preset } from "../preset.ts";
import { centerOf } from "../recipes/placement.ts";
import { circle } from "../shapes/circle.ts";
import { spiral } from "../spawners.ts";

/** Draw a spiral of blue and violet particles into a narrow tunnel. */
export const wormhole: Preset = preset(
  {
    count: 380,
    emit: 0.6,
    speed: 0,
    sway: 0,
    gravity: 0,
    drag: 0.97,
    duration: 2800,
    colors: ["#6366f1", "#8b5cf6", "#06b6d4"],
    shapes: [circle({ size: [1.5, 4], flip: false })],
  },
  async (options) => {
    const target = centerOf(options);
    await burst({
      ...options,
      from: spiral({
        center: target,
        radius: 180,
        turns: 5,
        count: Math.max(1, Math.round(options.count ?? 380)),
      }),
      behaviors: [
        vortex(target, { strength: 0.13, pull: 0.24 }),
        attract(target, { strength: 0.22, radius: 13 }),
        trail({ length: 9 }),
        ...(options.behaviors ?? []),
      ],
    });
  }
);
