import { fadeIn } from "../behaviors/fade-in.ts";
import { repel } from "../behaviors/repel.ts";
import { turbulence } from "../behaviors/turbulence.ts";
import { wholePage } from "../edges.ts";
import { circle } from "../shapes/circle.ts";
import { streamPreset } from "../stream-preset.ts";
import type { StreamPreset } from "../stream-preset.ts";
import { stream } from "../stream.ts";

/**
 * Warm motes drift all over the page and move aside from the cursor as it passes, until you stop
 * them: a calm hero, an empty state with life in it.
 */
export const pollen: StreamPreset = streamPreset(
  {
    rate: 10,
    spread: 360,
    speed: 0.02,
    gravity: 0,
    drag: 0.96,
    sway: 0.5,
    duration: 7000,
    fade: 1.2,
    colors: ["#facc15", "#fde68a", "#fbbf24"],
    shapes: [circle({ size: [2, 4], flip: false })],
    behaviors: [
      fadeIn(1),
      turbulence({ strength: 0.03 }),
      repel("pointer", { radius: 110, strength: 0.9 }),
    ],
  },
  (options) => stream({ ...options, from: wholePage(options) })
);
