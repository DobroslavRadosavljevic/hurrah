import { fromSides } from "../edges.ts";
import { preset } from "../preset.ts";
import type { Preset } from "../preset.ts";

/** A rainbow stream from both sides of the page for two seconds. */
export const pride: Preset = preset(
  {
    count: 90,
    spread: 55,
    speed: 1.05,
    emit: 2,
    colors: ["#e40303", "#ff8c00", "#ffed00", "#008026", "#004dff", "#750787"],
  },
  async (options) => await fromSides(options, 0.65, 55)
);
