import { trail } from "../behaviors/trail.ts";
import { burst } from "../burst.ts";
import { wholePage } from "../edges.ts";
import { magnet } from "../interaction.ts";
import { preset } from "../preset.ts";
import type { Preset } from "../preset.ts";
import { circle } from "../shapes/circle.ts";

/** Bend scattered beads toward the pointer as it moves nearby. */
export const magnetic: Preset = preset(
  {
    count: 130,
    spread: 360,
    speed: 0.23,
    sway: 0,
    gravity: 0,
    drag: 0.98,
    emit: 0.4,
    duration: 4800,
    colors: ["#6366f1", "#14b8a6"],
    shapes: [circle({ size: [3, 7], flip: false })],
    behaviors: [
      magnet("pointer", { strength: 0.006, radius: 180 }),
      trail({ length: 6, width: 0.5 }),
    ],
  },
  async (options) => {
    await burst({ ...options, from: wholePage(options) });
  }
);
