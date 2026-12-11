import { fromSides } from "../edges.ts";
import { preset, type Preset } from "../preset.ts";

/** Two cannons fire from the bottom corners of the page toward the middle. */
export const cannons: Preset = preset({ count: 110, spread: 50, speed: 1.45, duration: 3800 }, (options) =>
  fromSides(options, 1, 62),
);
