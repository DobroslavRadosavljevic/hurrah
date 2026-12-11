import { atlasCell, warm } from "../atlas.ts";
import type { Shape, ShapeOptions } from "../types.ts";

/**
 * An emoji or a short text, such as "🎉" or "+1". `fillText` is slow (the first color emoji took
 * 83ms of one frame at 4x CPU slowdown: the emoji font loads), so the text is drawn once per size
 * step into the shared atlas (once per color too with `tint`), and each frame copies it. The
 * cells its sizes need are painted ahead when the page is idle (painting a 48px emoji mid-burst
 * cost one 33ms frame at 4x CPU slowdown). It does not flip by default: a mirrored emoji reads wrong.
 */
export function text(
  value: string,
  options: ShapeOptions & { font?: string; tint?: boolean } = {}
): Shape {
  const font =
    options.font ?? "system-ui,'Apple Color Emoji','Segoe UI Emoji','Noto Color Emoji',sans-serif";
  const sizes = options.size ?? [14, 24];
  const shape: Shape = {
    size: sizes,
    flip: false,
    ...options,
    tint: options.tint ?? false,
    picture: (_, color, drawn) => atlasCell(shape, color, drawn),
    draw(context, { w }) {
      context.font = `${w * 0.8}px ${font}`;
      // Shrink long text to fit the square.
      const fit = Math.min(1, w / context.measureText(value).width);
      if (fit < 1) {
        context.font = `${w * 0.8 * fit}px ${font}`;
      }
      context.textAlign = "center";
      context.textBaseline = "middle";
      context.fillText(value, 0, w * 0.04);
    },
  };
  // The emoji's cells at scale 1 on a 2x screen: the biggest size of its range.
  if (!shape.tint) {
    warm(shape, [""], (typeof sizes === "number" ? sizes : sizes[1]) * 2);
  }
  return shape;
}
