import type { Shape, ShapeOptions } from "../types.ts";

/**
 * A picture: a URL (loaded once, drawn once it has loaded) or any canvas image source (an
 * `<img>`, a canvas, an `ImageBitmap`). Set `aspect` to the picture's height / width.
 */
export function image(source: string | CanvasImageSource, options: ShapeOptions = {}): Shape {
  let picture: CanvasImageSource | undefined = typeof source === "string" ? undefined : source;
  const load = () => {
    const img = new Image();
    img.decoding = "async";
    img.src = source as string;
    return img;
  };
  if (!picture && typeof Image !== "undefined") picture = load();
  return {
    size: 16,
    flip: false,
    ...options,
    draw(context, { w, h }) {
      picture ??= load();
      // Not loaded yet, or broken (`drawImage` throws on a broken image).
      if (picture instanceof HTMLImageElement && !picture.naturalWidth) return;
      context.drawImage(picture, -w / 2, -h / 2, w, h);
    },
  };
}
