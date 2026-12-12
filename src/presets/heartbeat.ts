import type { Preset } from "../preset.ts";
import { formation } from "../recipes/formation.ts";

/** A heart outline with a strong first beat and a softer second beat. */
export const heartbeat: Preset = formation(
  { count: 96, colors: ["#f43f5e", "#fb7185", "#db2777"], duration: 3400 },
  (p, { index, x, y }, count, radius) => {
    const angle = (index * Math.PI * 2) / count;
    const time = p.age % 1;
    const pulse =
      Math.exp(-(((time - 0.3) * 13) ** 2)) + 0.6 * Math.exp(-(((time - 0.53) * 16) ** 2));
    const unit = (radius * (0.76 + pulse * 0.18)) / 16;
    p.x = x + unit * 16 * Math.sin(angle) ** 3;
    p.y =
      y -
      unit *
        (13 * Math.cos(angle) -
          5 * Math.cos(2 * angle) -
          2 * Math.cos(3 * angle) -
          Math.cos(4 * angle) +
          2);
  }
);
