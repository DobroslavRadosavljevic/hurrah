import { fadeIn } from "../behaviors/fade-in.ts";
import { repel } from "../behaviors/repel.ts";
import { wholePage } from "../edges.ts";
import { wrap } from "../interaction.ts";
import { connect } from "../physics.ts";
import { circle } from "../shapes/circle.ts";
import { streamPreset } from "../stream-preset.ts";
import type { StreamPreset } from "../stream-preset.ts";
import { stream } from "../stream.ts";

/** Grow a mesh of moving links that bends around the pointer. */
export const network: StreamPreset = streamPreset(
  {
    rate: 24,
    spread: 360,
    speed: 0.03,
    sway: 0,
    drag: 1,
    gravity: 0,
    duration: 9500,
    fade: 1.5,
    colors: ["#0ea5e9", "#0d9488"],
    shapes: [circle({ size: 3.5, flip: false })],
    behaviors: [
      fadeIn(0.45),
      connect({ distance: 112, width: 1, opacity: 0.45 }),
      repel("pointer", { strength: 0.08 }),
      wrap(),
    ],
  },
  (options) => stream({ ...options, from: wholePage(options) })
);
