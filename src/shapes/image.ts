import type { Shape, ShapeOptions } from "../types.ts";

/** One load per URL, shared by every `image()` of that URL: a logo used in many bursts loads once. */
const loads = new Map<string, { picture: HTMLImageElement; broken: boolean }>();

const loadOf = (url: string) => {
  let load = loads.get(url);
  if (!load) {
    const picture = new Image();
    const entry = { picture, broken: false };
    picture.decoding = "async";
    picture.onerror = () => {
      entry.broken = true;
    };
    picture.src = url;
    loads.set(url, (load = entry));
  }
  return load;
};

/**
 * A picture: a URL (loaded once per URL, drawn once it has loaded) or any canvas image source
 * (an `<img>`, a canvas, an `ImageBitmap`). Without `aspect`, it keeps the picture's own shape, so
 * a wide logo stays wide. SVG files work too, also ones with no width and height of their own
 * (drawn square until the browser knows their shape). It does not flip by default.
 */
export function image(source: string | CanvasImageSource, options: ShapeOptions = {}): Shape {
  const url = typeof source === "string" ? source : undefined;
  if (url && typeof Image !== "undefined") loadOf(url);
  return {
    size: 16,
    flip: false,
    ...options,
    draw(context, { w, h }) {
      let picture = source as CanvasImageSource & { width?: number; height?: number; naturalWidth?: number; naturalHeight?: number };
      if (url) {
        const load = loadOf(url);
        // Not loaded yet, or broken (`drawImage` throws on a broken image).
        if (load.broken || !load.picture.complete) return;
        picture = load.picture;
      }
      const width = picture.naturalWidth || picture.width || 0;
      const height = picture.naturalHeight || picture.height || 0;
      const tall = options.aspect === undefined ? (width && height ? (w * height) / width : w) : h;
      context.drawImage(picture, -w / 2, -tall / 2, w, tall);
    },
  };
}
