import { turbulence } from "../behaviors/turbulence.ts";
import { topEdge } from "../edges.ts";
import { streamPreset } from "../stream-preset.ts";
import type { StreamPreset } from "../stream-preset.ts";
import { stream } from "../stream.ts";

/** Confetti rains over the whole page for 3.5 seconds: a launch day, a milestone, a big thank you. */
export const confettiRain: StreamPreset = streamPreset(
  {
    rate: 70,
    for: 3500,
    angle: -90,
    spread: 30,
    speed: 0.1,
    gravity: 0.5,
    duration: 5000,
    behaviors: [turbulence({ strength: 0.03 })],
  },
  (options) => stream({ ...options, from: topEdge(options, 20) })
);
