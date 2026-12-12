import { wholePage } from "../edges.ts";
import { preset } from "../preset.ts";
import type { Preset } from "../preset.ts";
import { wordBox } from "../recipes/placement.ts";
import type { SampledContent } from "../recipes/placement.ts";
import { rect } from "../shapes/rect.ts";
import { reveal } from "../transformations.ts";

/** Gather scattered tiles to rebuild a picture or word. */
export const rebuild: Preset<SampledContent> = preset<SampledContent>(
  {
    duration: 3100,
    colors: ["#34d399", "#0d9488", "#3b82f6"],
    shapes: [rect({ flip: false, spin: false, aspect: 1, size: 5, radius: 0 })],
  },
  async ({ source = "BUILD", box, ...options }) => {
    await reveal(source, {
      gap: 5,
      ...options,
      from: wholePage(options),
      box: box ?? wordBox(options),
    });
  }
);
