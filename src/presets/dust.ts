import { fadeIn } from "../behaviors/fade-in.ts";
import { over } from "../behaviors/over.ts";
import { turbulence } from "../behaviors/turbulence.ts";
import { wholePage } from "../edges.ts";
import { circle } from "../shapes/circle.ts";
import { streamPreset } from "../stream-preset.ts";
import type { StreamPreset } from "../stream-preset.ts";
import { stream } from "../stream.ts";

/** Let warm motes hang in the air and drift through the page. */
export const dust: StreamPreset = streamPreset(
  {
    rate: 15,
    duration: 7100,
    spread: 360,
    speed: 0.015,
    sway: 0.35,
    gravity: -0.01,
    wind: 0.004,
    shapes: [circle({ size: [1, 4], flip: false })],
    colors: ["#a8a29e", "#ca8a04", "#facc15"],
    behaviors: [fadeIn(1.3), turbulence({ strength: 0.009 }), over({ alpha: [0.1, 0.7, 0.45, 0] })],
  },
  (options) => stream({ ...options, from: wholePage(options) })
);
