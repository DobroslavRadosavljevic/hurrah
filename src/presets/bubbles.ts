import { fadeIn } from "../behaviors/fade-in.ts";
import { on } from "../behaviors/on.ts";
import { over } from "../behaviors/over.ts";
import { pop } from "../behaviors/pop.ts";
import { children } from "../children.ts";
import { DISC, RING } from "../figures.ts";
import { preset } from "../preset.ts";
import type { Preset } from "../preset.ts";
import { circle } from "../shapes/circle.ts";
import { path } from "../shapes/path.ts";

const SHINE = "M7.5 8.5a2 1.4 -40 1 0 4 0a2 1.4 -40 1 0-4 0Z";

/** Soap bubbles float up and wobble, and pop into droplets when you click or tap one: calm, fresh, clean. */
export const bubbles: Preset = preset({
  count: 26,
  spread: 110,
  speed: 0.4,
  gravity: -0.35,
  drag: 0.95,
  sway: 2,
  emit: 0.5,
  duration: 3600,
  behaviors: [
    fadeIn(0.3),
    over({ size: [0.6, 1] }),
    pop({ reach: 1.2 }),
    on("pop", (bubble) => {
      children(bubble, {
        count: 10,
        spread: 360,
        even: true,
        speed: 0.3,
        gravity: 0.4,
        duration: 450,
        fade: 0.3,
        colors: ["rgb(255 255 255 / 0.85)"],
        shapes: [circle({ size: [2, 3], flip: false })],
      });
    }),
  ],
  colors: ["rgb(56 189 248 / 0.22)", "rgb(167 139 250 / 0.22)", "rgb(244 114 182 / 0.2)"],
  shapes: [
    path(
      [
        DISC,
        { d: RING, color: "rgb(255 255 255 / 0.35)", rule: "evenodd" },
        { d: SHINE, color: "rgb(255 255 255 / 0.8)" },
      ],
      {
        size: [12, 26],
        flip: false,
        spin: false,
      }
    ),
  ],
});
