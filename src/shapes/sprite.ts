import type { Cell } from "../atlas.ts";
import type { Shape, ShapeOptions } from "../types.ts";
import { loaded, sizeOf } from "./image.ts";

/**
 * An animated picture: `frames` cells of one sheet (a URL or any canvas image source) in a grid of
 * `columns`, played at `fps`, each particle starting on its own frame: butterflies that flap, a
 * coin that spins, a flame that flickers. Drawn once loaded. `size` is the width in CSS px; the
 * height follows the cell's shape unless `aspect` is set. It does not flip by default.
 */
export function sprite(
  source: string | CanvasImageSource,
  {
    frames,
    columns = frames,
    fps = 12,
    ...options
  }: ShapeOptions & { frames: number; columns?: number; fps?: number }
): Shape {
  const url = typeof source === "string" ? source : undefined;
  if (url && typeof Image !== "undefined") {
    loaded(url);
  }
  const rows = Math.ceil(frames / columns);
  // One cell object per frame, made once the sheet is known: no allocation per draw.
  let cells: Cell[] | undefined;
  return {
    size: 24,
    flip: false,
    ...options,
    picture({ age, seed }) {
      if (!cells) {
        const sheet = url ? loaded(url) : (source as CanvasImageSource);
        if (!sheet) {
          return undefined;
        }
        const { width, height } = sizeOf(sheet);
        if (!width) {
          return undefined;
        }
        const cellWidth = width / columns;
        const cellHeight = height / rows;
        cells = Array.from({ length: frames }, (_, frame) => ({
          source: sheet,
          x: (frame % columns) * cellWidth,
          y: Math.floor(frame / columns) * cellHeight,
          width: cellWidth,
          height: cellHeight,
          padX: 0,
          padY: 0,
        }));
      }
      return cells[Math.floor(Math.max(0, age) * fps + seed * frames) % frames];
    },
  };
}
