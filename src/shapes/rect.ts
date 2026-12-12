import type { Shape, ShapeOptions } from "../types.ts";

/**
 * A paper strip: 5 to 10px wide and 1.4 to 2 times as tall by default, corners rounded by
 * `radius`. With `radius: 0` it draws with `fillRect`, the cheapest fill there is.
 */
export function rect(options: ShapeOptions & { radius?: number } = {}): Shape {
  const radius = options.radius ?? 0.8;
  return {
    size: [5, 10],
    aspect: [1.4, 2],
    ...options,
    mask: `rect:${[radius, options.size ?? [5, 10], options.aspect ?? [1.4, 2]].join("/")}`,
    draw(context, { w, h }) {
      if (radius) {
        context.beginPath();
        context.roundRect(-w / 2, -h / 2, w, h, radius);
        context.fill();
      } else {
        context.fillRect(-w / 2, -h / 2, w, h);
      }
    },
  };
}
