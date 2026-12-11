import { fromSides } from "../edges.ts";
import { preset, type Preset } from "../preset.ts";

/**
 * A steady stream from both sides of the page for two seconds, in two brand colors: pass your
 * own `colors`. `emit` sets how long the stream runs.
 */
export const sides: Preset = preset(
  { count: 70, spread: 55, speed: 1.05, emit: 2, colors: ["#38bdf8", "#f472b6"] },
  (options) => fromSides(options, 0.65, 55),
);
