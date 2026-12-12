import { trail } from "../behaviors/trail.ts";
import { vortex } from "../behaviors/vortex.ts";
import { noise, connect } from "../physics.ts";
import { preset } from "../preset.ts";
import type { Preset } from "../preset.ts";
import { circle } from "../shapes/circle.ts";

/** Stretch a violet cloud into glowing filaments that curl around your pointer. */
export const plasma: Preset = preset({
  count: 135,
  speed: 0.28,
  spread: 360,
  sway: 0,
  drag: 0.982,
  gravity: 0,
  emit: 0.45,
  duration: 4100,
  colors: ["#a855f7", "#db2777", "#22d3ee"],
  shapes: [circle({ size: [2, 5], flip: false })],
  behaviors: [
    noise({ frequency: 0.014, strength: 0.27 }),
    vortex("pointer", { strength: 0.14, pull: 0.2 }),
    trail({ length: 22, width: 0.82 }),
    connect({ distance: 32, opacity: 0.3 }),
  ],
});
