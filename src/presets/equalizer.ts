import type { Preset } from "../preset.ts";
import { formation } from "../recipes/formation.ts";
import { rect } from "../shapes/rect.ts";

/** A simulated level meter. The bars move independently over a common bass pulse. */
export const equalizer: Preset = formation(
  {
    count: 23,
    colors: ["#14b8a6", "#06b6d4", "#3b82f6", "#8b5cf6", "#d946ef"],
    shapes: [rect({ size: 8, aspect: 1, radius: 4, spin: false, flip: false })],
  },
  (p, { index, x, y, size }, count, radius) => {
    const position = (index + 0.5) / count;
    const beat = Math.cos(p.age * Math.PI * 2) ** 6;
    const level = Math.sin(p.age * (4 + p.seed * 3) + position * 9) ** 2;
    p.x = x + (position * 2 - 1) * radius;
    p.y = y;
    p.w = Math.min(size, (radius * 1.55) / count);
    p.h = p.w + radius * (0.12 + level * 0.78 + beat * 0.47) * Math.sin(position * Math.PI);
  }
);
