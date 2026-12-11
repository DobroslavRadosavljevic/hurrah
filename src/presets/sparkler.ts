import { glow } from "../behaviors/glow.ts";
import { over } from "../behaviors/over.ts";
import { trail } from "../behaviors/trail.ts";
import { rect } from "../shapes/rect.ts";
import { streamPreset } from "../stream-preset.ts";
import type { StreamPreset } from "../stream-preset.ts";

/**
 * A handheld sparkler: short glowing sparks spit out in every direction for three seconds, white
 * hot, then gold. Anchored to the page, so it stays on its element while you scroll.
 */
export const sparkler: StreamPreset = streamPreset({
  rate: 140,
  for: 3000,
  spread: 360,
  even: true,
  speed: 0.35,
  drag: 0.88,
  gravity: 0.25,
  sway: 0,
  duration: 520,
  fade: 0.2,
  anchor: "page",
  shapes: [rect({ size: [1, 1.5], aspect: [3, 6], radius: 0, flip: false })],
  behaviors: [
    glow(),
    trail({ length: 4, width: 1, alpha: 0.6 }),
    over({ color: ["#ffffff", "#fde68a", "#f59e0b"] }),
  ],
});
