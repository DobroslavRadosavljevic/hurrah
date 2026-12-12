import { atlasCell, clearAtlas } from "./atlas.ts";
import { requestImage, clearImages, shapeImages } from "./shapes/image.ts";
import type { Shape } from "./types.ts";

export { evictImage } from "./shapes/image.ts";

/** Drop shared image and bitmap caches. Existing image shapes retain their own source. */
export function clearAssets(): void {
  clearImages();
  clearAtlas();
}

export type PreloadOptions = {
  images?: readonly string[];
  /** Font family names as used by text(). */
  fonts?: readonly string[];
  shapes?: readonly Shape[];
  crossOrigin?: "anonymous" | "use-credentials";
};

/** Decode image URLs and load font families before preparing shape bitmaps. */
export async function preload({
  images = [],
  fonts = [],
  shapes = [],
  crossOrigin,
}: PreloadOptions): Promise<void> {
  if (typeof document === "undefined") {
    return;
  }
  await Promise.all([
    ...images.map(async (url) => await requestImage(url, crossOrigin).decode()),
    ...shapes.map(async (shape) => {
      const source = shapeImages.get(shape)?.();
      if (source instanceof HTMLImageElement) {
        await source.decode();
      }
    }),
    ...fonts.map(async (family) => await document.fonts.load(`16px ${family}`)),
  ]);
  // An idle text warmup may already have painted with a fallback font.
  if (fonts.length) {
    clearAtlas();
  }
  for (const shape of shapes) {
    if (!shape.draw) {
      continue;
    }
    const size = shape.size ?? 8;
    const width =
      (typeof size === "number" ? size : size[1]) * Math.min(2, window.devicePixelRatio || 1);
    for (const color of shape.mask ? ["#fff"] : (shape.colors ?? ["#fff"])) {
      atlasCell(shape, color, width);
    }
  }
}
