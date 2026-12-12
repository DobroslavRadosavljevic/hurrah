import { over } from "../behaviors/over.ts";
import { preset } from "../preset.ts";
import type { Preset } from "../preset.ts";
import { wordBox } from "../recipes/placement.ts";
import type { SampledContent } from "../recipes/placement.ts";
import { rect } from "../shapes/rect.ts";
import { dissolve as disperse } from "../transformations.ts";

/** Expand a grid of square pixels and shrink it into empty space. */
export const pixelate: Preset<SampledContent> = preset<SampledContent>(
  {
    gravity: 0,
    speed: 0,
    sway: 0,
    emit: 0,
    fade: 0,
    duration: 2300,
    colors: ["#14b8a6", "#06b6d4", "#2563eb"],
    behaviors: [over({ size: [0.2, 1.02, 1.02, 0] })],
  },
  async ({ source = "8BIT", box, gap = 10, ...options }) => {
    await disperse(source, {
      shapes: [rect({ size: gap, aspect: 1, flip: false, spin: false, radius: 0 })],
      ...options,
      box: box ?? wordBox(options),
      gap,
    });
  }
);
