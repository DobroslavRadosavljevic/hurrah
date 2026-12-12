import { trail } from "../behaviors/trail.ts";
import type { Preset } from "../preset.ts";
import { formation } from "../recipes/formation.ts";
import { circle } from "../shapes/circle.ts";

/** Swing along nested arcs, spreading the phases apart and bringing them together every four seconds. */
export const pendulumWave: Preset = formation(
  {
    count: 15,
    duration: 6500,
    colors: ["#f59e0b", "#ec4899", "#8b5cf6", "#0ea5e9", "#10b981"],
    shapes: [circle({ size: 10, flip: false })],
    behaviors: [trail({ length: 8, width: 0.55 })],
  },
  (p, { index, x, y }, count, radius) => {
    const position = (index + 0.5) / count;
    const length = radius * (0.32 + position);
    const delay = Math.sin((p.age * Math.PI) / 4) * position * Math.PI * 2;
    const angle = 0.86 * Math.cos(p.age * Math.PI * 2 - delay);
    p.x = x + length * Math.sin(angle);
    p.y = y + length * Math.cos(angle) - radius * 0.75;
  }
);
