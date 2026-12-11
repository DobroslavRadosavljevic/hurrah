import { DISC, RING } from "../figures.ts";
import { preset, type Preset } from "../preset.ts";
import { path } from "../shapes/path.ts";
import { fadeIn } from "../behaviors/fade-in.ts";
import { sizeOverLife } from "../behaviors/size-over-life.ts";

const SHINE = "M7.5 8.5a2 1.4 -40 1 0 4 0a2 1.4 -40 1 0-4 0Z";

/** Soap bubbles float up and wobble: calm, fresh, clean. */
export const bubbles: Preset = preset({
  count: 26,
  spread: 110,
  speed: 0.4,
  gravity: -0.35,
  drag: 0.95,
  sway: 2,
  emit: 0.5,
  duration: 3200,
  behaviors: [fadeIn(0.3), sizeOverLife(0.6, 1)],
  colors: ["rgb(56 189 248 / 0.22)", "rgb(167 139 250 / 0.22)", "rgb(244 114 182 / 0.2)"],
  shapes: [
    path([DISC, { d: RING, color: "rgb(255 255 255 / 0.35)", rule: "evenodd" }, { d: SHINE, color: "rgb(255 255 255 / 0.8)" }], {
      size: [12, 26],
      flip: false,
      spin: false,
    }),
  ],
});
