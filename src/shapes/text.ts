import type { Shape, ShapeOptions } from "../types.ts";

/** Bitmap sides a `text` shape draws at, in device px: the smallest that covers the drawn size. */
const SIDES = [48, 96, 192];

/**
 * An emoji or a short text, such as "🎉" or "+1". `fillText` is slow (the first color emoji took
 * 83ms of one frame at 4x CPU slowdown: the emoji font loads), so it is drawn once into a bitmap,
 * per color when `tint` is on and per size step, and each frame only scales that bitmap. The size
 * step is the smallest of 48, 96 and 192 device px that covers the drawn size, so a big emoji on
 * a 2x screen stays sharp and a small one costs a small bitmap. It does not flip by
 * default: a mirrored emoji reads wrong.
 */
export function text(value: string, options: ShapeOptions & { font?: string; tint?: boolean } = {}): Shape {
  const font = options.font ?? "system-ui,'Apple Color Emoji','Segoe UI Emoji','Noto Color Emoji',sans-serif";
  const bitmaps = new Map<string, HTMLCanvasElement>();
  const paint = (color: string, side: number) => {
    const key = `${side}${color}`;
    let bitmap = bitmaps.get(key);
    if (!bitmap) {
      bitmap = document.createElement("canvas");
      bitmap.width = bitmap.height = side;
      const pen = bitmap.getContext("2d")!;
      pen.font = `${side * 0.8}px ${font}`;
      // Shrink long text to fit the square.
      const fit = Math.min(1, side / pen.measureText(value).width);
      pen.font = `${side * 0.8 * fit}px ${font}`;
      pen.textAlign = "center";
      pen.textBaseline = "middle";
      pen.fillStyle = color || "#000";
      pen.fillText(value, side / 2, side * 0.54);
      bitmaps.set(key, bitmap);
    }
    return bitmap;
  };
  const sizes = options.size ?? [14, 24];
  const sideOf = (drawn: number) => SIDES.find((candidate) => candidate >= drawn) ?? 192;
  // The bitmaps its sizes will use at scale 1 are drawn ahead, when the page is idle (Safari has
  // no `requestIdleCallback`; a timeout still keeps the work out of the burst's frame). Painting a
  // 48px emoji bitmap mid-burst cost one 33ms frame at 4x CPU slowdown.
  if (!options.tint && typeof document !== "undefined") {
    (globalThis.requestIdleCallback ?? setTimeout)(() => {
      for (const size of typeof sizes === "number" ? [sizes] : sizes) paint("", sideOf(size * 2));
    });
  }
  return {
    size: sizes,
    flip: false,
    ...options,
    draw(context, { w, h, color, scale }) {
      // The drawn size in device px at the engine's 2x cap. Not read from the transform:
      // `getTransform()` makes a new DOMMatrix, and this runs for every particle every frame.
      const drawn = Math.max(w, h) * scale * 2;
      context.drawImage(paint(options.tint ? color : "", sideOf(drawn)), -w / 2, -h / 2, w, h);
    },
  };
}
