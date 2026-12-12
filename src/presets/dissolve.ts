import { preset } from "../preset.ts";
import type { Preset } from "../preset.ts";
import { wordBox } from "../recipes/placement.ts";
import type { SampledContent } from "../recipes/placement.ts";
import { dissolve as disperse } from "../transformations.ts";
import type { TransformOptions } from "../transformations.ts";

/** Blow a word or image away in a stream of colored grains. */
export const dissolve: Preset<SampledContent & { direction?: TransformOptions["direction"] }> =
  preset<SampledContent & { direction?: TransformOptions["direction"] }>(
    { duration: 2000, colors: ["#8b5cf6", "#f472b6", "#0ea5e9"] },
    async ({ source = "BYE", box, ...options }) => {
      await disperse(source, { direction: "right", ...options, box: box ?? wordBox(options) });
    }
  );
