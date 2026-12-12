import { resolveColors } from "../colors.ts";
import type { Shape, ShapeOptions } from "../types.ts";

/**
 * One part of a `path` shape: SVG path data, in the particle's color or a fixed `color` of its own
 * (any CSS color, `var()` too): the eyes of a face, a coin's rim, a two-tone mark.
 */
export type PathPart = string | Readonly<{ d: string; color?: string; rule?: CanvasFillRule }>;

/**
 * Your own shape from SVG path data in its `viewBox` (default `[0, 0, 24, 24]`), drawn `size` wide
 * (default 12px). Parts fill in order. The `Path2D`s and the part colors are built on first draw,
 * once per shape (part colors are read on the canvas, so `var()` resolves in its scope).
 * ```ts
 * const heart = path("M12 21s-8-5.2-8-11a4.5 4.5 0 0 1 8-2.8A4.5 4.5 0 0 1 20 10c0 5.8-8 11-8 11z");
 * ```
 */
export function path(
  parts: PathPart | readonly PathPart[],
  options: ShapeOptions & { viewBox?: readonly [number, number, number, number] } = {}
): Shape {
  const [minX, minY, width, height] = options.viewBox ?? [0, 0, 24, 24];
  const list = (Array.isArray(parts) ? parts : [parts]) as readonly PathPart[];
  const colored = list.some((part) => typeof part !== "string" && part.color !== undefined);
  let built:
    | { path: Path2D; color: string | undefined; rule: CanvasFillRule | undefined }[]
    | undefined;
  return {
    size: 12,
    aspect: height / width,
    ...options,
    mask: colored
      ? undefined
      : `path:${JSON.stringify([[minX, minY, width, height], list, options.aspect])}`,
    draw(context, { w }) {
      built ??= list.map((part) => {
        const { d, color, rule } =
          typeof part === "string" ? { d: part, color: undefined, rule: undefined } : part;
        // Centered on 0,0 at 1 unit wide, so one `transform` scales it to the particle.
        const unit = 1 / width;
        const centered = new Path2D();
        centered.addPath(
          new Path2D(d),
          new DOMMatrix([unit, 0, 0, unit, -(minX + width / 2) * unit, -(minY + height / 2) * unit])
        );
        return { path: centered, color: color && resolveColors([color], context.canvas)[0], rule };
      });
      context.transform(w, 0, 0, w, 0, 0);
      // The engine set the particle's color; a part with its own color puts it back after (read
      // only then: the `fillStyle` getter serializes the color).
      const own = colored ? context.fillStyle : "";
      for (const part of built) {
        if (part.color) {
          context.fillStyle = part.color;
        }
        context.fill(part.path, part.rule);
        if (part.color) {
          context.fillStyle = own;
        }
      }
    },
  };
}
