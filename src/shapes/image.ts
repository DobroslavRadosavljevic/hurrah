import type { Cell } from "../atlas.ts";
import type { Shape, ShapeOptions } from "../types.ts";

/** One load per URL, shared by every `image()` and `sprite()` of that URL: a logo used in many bursts loads once. */
const loads = new Map<string, { picture: HTMLImageElement; broken: boolean }>();

/** The loaded picture at `url`, or undefined while it loads or when it failed (it is then never drawn). */
export const loaded = (url: string): HTMLImageElement | undefined => {
  let load = loads.get(url);
  if (!load) {
    const picture = new Image();
    const entry = { picture, broken: false };
    picture.decoding = "async";
    picture.addEventListener("error", () => {
      entry.broken = true;
    });
    picture.src = url;
    loads.set(url, (load = entry));
  }
  return load.broken || !load.picture.complete || !load.picture.naturalWidth
    ? undefined
    : load.picture;
};

/** A source's size: an image's natural size, else its width and height. */
export const sizeOf = (source: CanvasImageSource): { width: number; height: number } => {
  const picture = source as CanvasImageSource & {
    width?: number;
    height?: number;
    naturalWidth?: number;
    naturalHeight?: number;
  };
  return {
    // A broken or unloaded image reports 0, not undefined, so 0 falls through to the next.
    width:
      [picture.naturalWidth, picture.width].find((value) => value !== undefined && value > 0) ?? 0,
    height:
      [picture.naturalHeight, picture.height].find((value) => value !== undefined && value > 0) ??
      0,
  };
};

/**
 * A picture: a URL (loaded once per URL, drawn once it has loaded) or any canvas image source
 * (an `<img>`, a canvas, an `ImageBitmap`). Without `aspect`, it keeps the picture's own shape, so
 * a wide logo stays wide. SVG files work too, also ones with no width and height of their own
 * (drawn square). It does not flip by default.
 */
export function image(source: string | CanvasImageSource, options: ShapeOptions = {}): Shape {
  const url = typeof source === "string" ? source : undefined;
  if (url && typeof Image !== "undefined") {
    loaded(url);
  }
  let cell: Cell | undefined;
  return {
    size: 16,
    flip: false,
    ...options,
    picture() {
      if (cell) {
        return cell;
      }
      const picture = url ? loaded(url) : (source as CanvasImageSource);
      if (!picture) {
        return undefined;
      }
      const { width, height } = sizeOf(picture);
      // An SVG with no size of its own reports 0 until drawn: draw it square.
      const side = width && height ? { width, height } : { width: 1, height: 1 };
      return (cell = { source: picture, x: 0, y: 0, ...side, padX: 0, padY: 0 });
    },
  };
}
