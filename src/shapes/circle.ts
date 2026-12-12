import type { Shape, ShapeOptions } from "../types.ts";

/** A round dot, 5 to 10px across by default (an ellipse when `aspect` is not 1). */
export function circle(options: ShapeOptions = {}): Shape {
  return {
    size: [5, 10],
    ...options,
    mask: `circle:${String(options.aspect ?? 1)}`,
    draw(context, { w, h }) {
      context.beginPath();
      context.ellipse(0, 0, w / 2, h / 2, 0, 0, Math.PI * 2);
      context.fill();
    },
  };
}
