import { attract } from "../behaviors/attract.ts";
import { trail } from "../behaviors/trail.ts";
import { burst } from "../burst.ts";
import { sizeOf } from "../edges.ts";
import { DISC, RING } from "../figures.ts";
import { preset } from "../preset.ts";
import type { Preset } from "../preset.ts";
import { path } from "../shapes/path.ts";
import type { Target } from "../world.ts";

/** Gather scattered gold tokens into a score counter. */
export const collect: Preset<{ to?: Target }> = preset<{ to?: Target }>(
  {
    count: 20,
    duration: 2100,
    spread: 360,
    speed: 0.42,
    gravity: 0,
    sway: 0,
    emit: 0.24,
    colors: ["#fbbf24", "#f59e0b"],
    shapes: [
      path([DISC, { d: RING, rule: "evenodd", color: "#854d0e" }], { size: [10, 16], flip: false }),
    ],
  },
  async ({ to, ...options }) => {
    const { width } = sizeOf(options);
    await burst({
      ...options,
      behaviors: [
        attract(to ?? { x: width - 42, y: 48 }, { strength: 1.55, radius: 20 }),
        trail({ length: 5, width: 0.33 }),
        ...(options.behaviors ?? []),
      ],
    });
  }
);
