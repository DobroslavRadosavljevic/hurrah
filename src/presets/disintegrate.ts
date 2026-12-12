import { over } from "../behaviors/over.ts";
import { noise } from "../physics.ts";
import { preset } from "../preset.ts";
import type { Preset } from "../preset.ts";
import { wordBox } from "../recipes/placement.ts";
import type { SampledContent } from "../recipes/placement.ts";
import { circle } from "../shapes/circle.ts";
import { dissolve as disperse } from "../transformations.ts";

/** Send tiny orange fragments upward as a word disintegrates. */
export const disintegrate: Preset<SampledContent> = preset<SampledContent>(
  {
    speed: 0.04,
    gravity: -0.12,
    wind: 0.025,
    sway: 0,
    duration: 2400,
    colors: ["#f97316", "#e11d48", "#facc15"],
    shapes: [circle({ size: [2, 4], flip: false })],
    behaviors: [noise({ strength: 0.07 }), over({ size: [1, 0.8, 0] })],
  },
  async ({ source = "POOF", box, ...options }) => {
    await disperse(source, { ...options, box: box ?? wordBox(options), direction: "up" });
  }
);
