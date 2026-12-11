import type { Shape, ShapeOptions } from "../types.ts";

/**
 * An animated picture: `frames` cells of one sheet (a URL or any canvas image source) in a grid of
 * `columns`, played at `fps`, each particle starting on its own frame: butterflies that flap, a
 * coin that spins, a flame that flickers. Drawn once loaded. `size` is the width in CSS px; the
 * height follows the cell's shape unless `aspect` is set. It does not flip by default.
 */
export function sprite(
  source: string | CanvasImageSource,
  { frames, columns = frames, fps = 12, ...options }: ShapeOptions & { frames: number; columns?: number; fps?: number },
): Shape {
  let sheet: CanvasImageSource | undefined = typeof source === "string" ? undefined : source;
  const load = () => {
    const img = new Image();
    img.decoding = "async";
    img.src = source as string;
    return img;
  };
  if (!sheet && typeof Image !== "undefined") sheet = load();
  const rows = Math.ceil(frames / columns);
  return {
    size: 24,
    flip: false,
    ...options,
    draw(context, { w, h, age, seed }) {
      sheet ??= load();
      const full = sheet as CanvasImageSource & { width: number; height: number; naturalWidth?: number };
      if (full instanceof HTMLImageElement && !full.naturalWidth) return;
      const cellWidth = full.width / columns;
      const cellHeight = full.height / rows;
      const frame = Math.floor(Math.max(0, age) * fps + seed * frames) % frames;
      const height = options.aspect === undefined ? w * (cellHeight / cellWidth) : h;
      context.drawImage(
        full,
        (frame % columns) * cellWidth,
        Math.floor(frame / columns) * cellHeight,
        cellWidth,
        cellHeight,
        -w / 2,
        -height / 2,
        w,
        height,
      );
    },
  };
}
