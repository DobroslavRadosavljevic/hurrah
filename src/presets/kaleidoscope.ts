import type { Preset } from "../preset.ts";
import { formation } from "../recipes/formation.ts";

/** Mirror one moving arc across six wedges to form a changing rosette. */
export const kaleidoscope: Preset = formation(
  { count: 180, colors: ["#a855f7", "#f97316", "#ec4899", "#06b6d4"] },
  (p, { index, x, y, size }, count, radius) => {
    const wedge = Math.PI / 3;
    const t = (Math.floor(index / 12) + 0.5) / Math.ceil(count / 12);
    const arc = (0.26 + 0.23 * Math.sin(t * 5 + p.age * 2.4)) * wedge;
    const angle = Math.floor((index % 12) / 2) * wedge + (index % 2 ? arc : -arc) + p.age * 0.45;
    const distance = radius * (0.12 + 0.82 * t) * (0.85 + 0.15 * Math.cos(p.age * 3 + t * 7));
    p.x = x + distance * Math.cos(angle);
    p.y = y + distance * Math.sin(angle);
    p.w = p.h = size * (0.6 + t);
  }
);
