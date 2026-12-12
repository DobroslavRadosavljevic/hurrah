import type { Cell } from "../atlas.ts";
import type { Shape, ShapeOptions } from "../types.ts";

// Keep only recent URLs. A live shape keeps its own reference so an eviction
// between frames never causes flicker or an additional download.
const pictures = new Map<string, HTMLImageElement>();
const MAX_PICTURES = 64;

export function evictImage(url: string): boolean {
  return pictures.delete(url);
}

export function clearImages(): void {
  pictures.clear();
}

export function requestImage(
  url: string,
  crossOrigin?: "anonymous" | "use-credentials"
): HTMLImageElement {
  let picture = pictures.get(url);
  if (!picture || (crossOrigin && picture.crossOrigin !== crossOrigin)) {
    picture = new Image();
    picture.decoding = "async";
    if (crossOrigin) {
      picture.crossOrigin = crossOrigin;
    }
    picture.src = url;
  }
  pictures.delete(url);
  pictures.set(url, picture);
  if (pictures.size > MAX_PICTURES) {
    pictures.delete(pictures.keys().next().value!);
  }
  return picture;
}

// Shared by image and sprite. The weak key lets detached shapes release their images.
export const shapeImages: WeakMap<Shape, () => CanvasImageSource> = new WeakMap();

/** Start the load at construction time in a browser, or lazily after SSR. */
export function imageSource(
  source: string | CanvasImageSource,
  shape: Shape
): () => CanvasImageSource | undefined {
  let picture =
    typeof source === "string"
      ? typeof Image === "undefined"
        ? undefined
        : requestImage(source)
      : source;
  const load = () => (picture ??= requestImage(source as string));
  shapeImages.set(shape, load);
  return () => {
    const current = load();
    if (current instanceof HTMLImageElement && (!current.complete || !current.naturalWidth)) {
      return undefined;
    }
    return current;
  };
}

/** A source's size: an image's natural size, else its width and height. */
export const sizeOf = (source: CanvasImageSource): { width: number; height: number } => {
  const picture = source as CanvasImageSource & {
    width?: number;
    height?: number;
    naturalWidth?: number;
    naturalHeight?: number;
    videoWidth?: number;
    videoHeight?: number;
    displayWidth?: number;
    displayHeight?: number;
  };
  return {
    // A broken or unloaded image reports 0, not undefined, so 0 falls through to the next.
    width:
      [picture.naturalWidth, picture.videoWidth, picture.displayWidth, picture.width].find(
        (value) => value !== undefined && value > 0
      ) ?? 0,
    height:
      [picture.naturalHeight, picture.videoHeight, picture.displayHeight, picture.height].find(
        (value) => value !== undefined && value > 0
      ) ?? 0,
  };
};

/**
 * A picture: a URL (loaded once per URL, drawn once it has loaded) or any canvas image source
 * (an `<img>`, a canvas, an `ImageBitmap`). Without `aspect`, it keeps the picture's own shape, so
 * a wide logo stays wide. SVG files work too, also ones with no width and height of their own
 * (drawn square). It does not flip by default.
 */
export function image(source: string | CanvasImageSource, options: ShapeOptions = {}): Shape {
  let cell: Cell | undefined;
  const shape: Shape = {
    size: 16,
    flip: false,
    ...options,
    picture() {
      if (cell) {
        return cell;
      }
      const picture = read();
      if (!picture) {
        return undefined;
      }
      const { width, height } = sizeOf(picture);
      // An SVG with no size of its own reports 0 until drawn: draw it square.
      const side = width && height ? { width, height } : { width: 1, height: 1 };
      return (cell = { source: picture, x: 0, y: 0, ...side, padX: 0, padY: 0 });
    },
  };
  const read = imageSource(source, shape);
  return shape;
}
