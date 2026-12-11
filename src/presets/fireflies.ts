import { fadeIn } from "../behaviors/fade-in.ts";
import { glow } from "../behaviors/glow.ts";
import { turbulence } from "../behaviors/turbulence.ts";
import { twinkle } from "../behaviors/twinkle.ts";
import { wholePage } from "../edges.ts";
import { circle } from "../shapes/circle.ts";
import { streamPreset } from "../stream-preset.ts";
import type { StreamPreset } from "../stream-preset.ts";
import { stream } from "../stream.ts";

/**
 * Fireflies light up all over the page, drift, blink and go out, until you stop them: a calm
 * night page, an empty state at night. Best on dark pages.
 */
export const fireflies: StreamPreset = streamPreset(
  {
    rate: 7,
    spread: 360,
    speed: 0.03,
    gravity: 0,
    drag: 0.98,
    sway: 0.6,
    duration: 6000,
    fade: 1,
    colors: ["#d9f99d", "#fef08a", "#bef264"],
    shapes: [circle({ size: [3, 5], flip: false })],
    behaviors: [
      fadeIn(0.8),
      glow(),
      twinkle({ speed: 1.2, depth: 0.9 }),
      turbulence({ strength: 0.04 }),
    ],
  },
  (options) => stream({ ...options, from: wholePage(options) })
);
