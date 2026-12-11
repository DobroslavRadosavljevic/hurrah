import type { Shape, ShapeOptions } from "../types.ts";

/** The side of the bitmap a `text` shape draws once and then scales, in px. */
const BITMAP = 96;

/**
 * An emoji or a short text, such as "🎉" or "+1". `fillText` is slow (the first color emoji took
 * 83ms of one frame at 4x CPU slowdown: the emoji font loads), so it is drawn once into a bitmap,
 * per color when `tint` is on, and each frame only scales that bitmap. The plain bitmap is drawn
 * ahead, when the page is idle, so the first burst does not pay for it. It does not flip by
 * default: a mirrored emoji reads wrong.
 */
export function text(value: string, options: ShapeOptions & { font?: string; tint?: boolean } = {}): Shape {
  const font = options.font ?? "system-ui,'Apple Color Emoji','Segoe UI Emoji','Noto Color Emoji',sans-serif";
  const bitmaps = new Map<string, HTMLCanvasElement>();
  const paint = (color: string) => {
    let bitmap = bitmaps.get(color);
    if (!bitmap) {
      bitmap = document.createElement("canvas");
      bitmap.width = bitmap.height = BITMAP;
      const pen = bitmap.getContext("2d")!;
      pen.font = `${BITMAP * 0.8}px ${font}`;
      // Shrink long text to fit the square.
      const fit = Math.min(1, BITMAP / pen.measureText(value).width);
      pen.font = `${BITMAP * 0.8 * fit}px ${font}`;
      pen.textAlign = "center";
      pen.textBaseline = "middle";
      pen.fillStyle = color || "#000";
      pen.fillText(value, BITMAP / 2, BITMAP * 0.54);
      bitmaps.set(color, bitmap);
    }
    return bitmap;
  };
  // Safari has no `requestIdleCallback`; a timeout still keeps the work out of the burst's frame.
  if (!options.tint && typeof document !== "undefined") {
    (globalThis.requestIdleCallback ?? setTimeout)(() => paint(""));
  }
  return {
    size: [14, 24],
    flip: false,
    ...options,
    draw(context, { w, h, color }) {
      context.drawImage(paint(options.tint ? color : ""), -w / 2, -h / 2, w, h);
    },
  };
}
