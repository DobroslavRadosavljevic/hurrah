import { preset } from "../preset.ts";
import type { Preset } from "../preset.ts";
import { wordBox } from "../recipes/placement.ts";
import type { SampledContent } from "../recipes/placement.ts";
import { morph as changeShape } from "../transformations.ts";
import type { TransformSource } from "../transformations.ts";

/** Transform one word or picture into another with the same dots. */
export const morph: Preset<SampledContent & { to?: TransformSource }> = preset<
  SampledContent & { to?: TransformSource }
>(
  { duration: 3500, colors: ["#7c3aed", "#ef4444", "#f59e0b"] },
  async ({ source = "HI", to = "HEY", box, ...options }) => {
    await changeShape({ ...options, from: source, to, box: box ?? wordBox(options) });
  }
);
