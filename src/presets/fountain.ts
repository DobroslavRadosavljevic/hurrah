import { colorOverLife } from "../behaviors/color-over-life.ts";
import { sizeOverLife } from "../behaviors/size-over-life.ts";
import { circle } from "../shapes/circle.ts";
import { streamPreset, type StreamPreset } from "../stream-preset.ts";

/**
 * A jet of drops shoots up from an element for 2.5 seconds and arcs back down, deepening from
 * foam to blue: a refill, a top-up, a fresh start. Anchored to the page, so it stays with the
 * element while you scroll.
 */
export const fountain: StreamPreset = streamPreset({
  rate: 90,
  for: 2500,
  angle: 90,
  spread: 18,
  speed: 0.95,
  gravity: 1,
  duration: 1600,
  fade: 0.3,
  anchor: "page",
  shapes: [circle({ size: [3, 6], flip: false })],
  behaviors: [colorOverLife("#e0f2fe", "#38bdf8", "#1d4ed8"), sizeOverLife(1, 0.5)],
});
