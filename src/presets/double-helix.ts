import type { Preset } from "../preset.ts";
import { formation } from "../recipes/formation.ts";

/** Paired dots trade places as the nearer strand grows and the far one recedes. */
export const doubleHelix: Preset = formation(
  { count: 72, colors: ["#06b6d4", "#f43f5e"] },
  (p, { index, x, y, size }, count, radius) => {
    const column = (Math.floor(index / 2) + 0.5) / Math.ceil(count / 2);
    const phase = column * Math.PI * 4 + p.age * 4 + (index % 2) * Math.PI;
    p.x = x + (column * 2 - 1) * radius;
    p.y = y + Math.sin(phase) * radius * 0.36;
    p.w = p.h = size * (1 + 0.48 * Math.cos(phase));
  }
);
