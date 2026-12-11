import type { Particle, Range, Shape } from "./types.ts";

/**
 * A part of a bitmap a particle is drawn from. `padX` and `padY` are the clear border around the
 * shape, as a share of the shape's own width and height, so the edge's soft pixels are kept.
 */
export type Cell = {
  source: CanvasImageSource;
  x: number;
  y: number;
  width: number;
  height: number;
  padX: number;
  padY: number;
};

/** Cell widths in device px: the smallest one that covers the drawn width is used. */
const SIDES = [16, 32, 64, 128, 256];

/** Clear device px around each cell, so a scaled cell never samples its neighbor. */
const PAD = 2;

/** The atlas width, and its most height: it starts at 256 rows and doubles when a cell does not fit. */
const WIDTH = 2048;
const MOST = 2048;

/**
 * The shared atlas: one canvas shapes are drawn into once per color and size, so a frame copies
 * pixels instead of drawing them again. `version` grows with each new cell, so a WebGL
 * renderer knows to upload it again.
 */
export const atlas: {
  canvas: HTMLCanvasElement | undefined;
  pen: CanvasRenderingContext2D | undefined;
  x: number;
  y: number;
  row: number;
  full: boolean;
  version: number;
} = { canvas: undefined, pen: undefined, x: 0, y: 0, row: 0, full: false, version: 0 };

/** Each shape's cells, by size step and color. `null` marks one that did not fit. */
const cells = new WeakMap<Shape, Map<string, Cell | null>>();

const mean = (range: Range | undefined, fallback: number) =>
  range === undefined ? fallback : typeof range === "number" ? range : (range[0] + range[1]) / 2;

/** Room for a `width` by `height` block, growing the canvas downward when needed. */
function place(width: number, height: number): { x: number; y: number } | undefined {
  if (!atlas.canvas) {
    const canvas = document.createElement("canvas");
    const pen = canvas.getContext("2d");
    if (!pen) {
      atlas.full = true;
      return undefined;
    }
    canvas.width = WIDTH;
    canvas.height = 256;
    atlas.canvas = canvas;
    atlas.pen = pen;
  }
  if (atlas.x + width > WIDTH) {
    atlas.x = 0;
    atlas.y += atlas.row;
    atlas.row = 0;
  }
  const { canvas } = atlas;
  if (atlas.y + height > canvas.height) {
    if (atlas.y + height > MOST) {
      atlas.full = true;
      return undefined;
    }
    // A canvas loses its pixels when it is resized: copy them over to the taller one.
    const copy = document.createElement("canvas");
    copy.width = canvas.width;
    copy.height = canvas.height;
    copy.getContext("2d")?.drawImage(canvas, 0, 0);
    canvas.height = Math.min(MOST, canvas.height * 2);
    atlas.pen!.drawImage(copy, 0, 0);
  }
  const spot = { x: atlas.x, y: atlas.y };
  atlas.x += width;
  atlas.row = Math.max(atlas.row, height);
  return spot;
}

/**
 * The cell of `shape` in `color` for a particle drawn `drawn` device px wide, painted on first
 * use: `shape.draw` runs once with a stand-in particle of the shape's mean size, scaled to the
 * size step, so corner radii keep their share of the shape. Shapes that look the same in any
 * color (`tint: false`) share one cell per size. Undefined when the drawn size is past the
 * largest step or the atlas is full: the caller then draws the shape itself.
 *
 * Who uses it: `text` on the 2D canvas (one `fillText` of a color emoji costs more than a
 * hundred copies of its cell), and the WebGL renderer for every shape, as its one texture.
 * Vector shapes (`rect`, `circle`, `path`) do not use it on the 2D canvas: `bun run bench` at 4x
 * CPU slowdown measured 5,000 hearts at 9.5ms a frame drawn as paths and 13.4ms copied from the
 * atlas (60 against 42 fps), and strips and dots no faster either. Chrome fills small paths on
 * the GPU already; copying many tiny bitmaps costs more.
 */
export function atlasCell(shape: Shape, color: string, drawn: number): Cell | undefined {
  if (atlas.full && !cells.has(shape)) {
    return undefined;
  }
  const side = SIDES.find((candidate) => candidate >= drawn);
  if (side === undefined) {
    return undefined;
  }
  const tone = shape.tint === false ? "" : color;
  let mine = cells.get(shape);
  if (!mine) {
    cells.set(shape, (mine = new Map<string, Cell | null>()));
  }
  const key = side + tone;
  const kept = mine.get(key);
  if (kept !== undefined) {
    return kept ?? undefined;
  }
  const width = mean(shape.size, 8);
  const tall = Math.max(1, Math.round(side * mean(shape.aspect, 1)));
  const spot = place(side + PAD * 2, tall + PAD * 2);
  if (!spot) {
    mine.set(key, null);
    return undefined;
  }
  const pen = atlas.pen!;
  const k = side / width;
  const stand = {
    w: width,
    h: width * mean(shape.aspect, 1),
    color: tone,
    scale: 1,
    age: 0,
    life: 1,
    seed: 0,
  } as Particle;
  pen.save();
  pen.beginPath();
  pen.rect(spot.x, spot.y, side + PAD * 2, tall + PAD * 2);
  pen.clip();
  pen.setTransform(k, 0, 0, k, spot.x + PAD + side / 2, spot.y + PAD + tall / 2);
  pen.fillStyle = tone || "#000";
  shape.draw?.(pen, stand);
  pen.restore();
  const cell: Cell = {
    source: atlas.canvas!,
    x: spot.x,
    y: spot.y,
    width: side + PAD * 2,
    height: tall + PAD * 2,
    padX: PAD / side,
    padY: PAD / tall,
  };
  mine.set(key, cell);
  atlas.version++;
  return cell;
}

/** Paints `shape`'s cells ahead, when the page is idle, so the first burst frame has no paint work. */
export function warm(shape: Shape, colors: readonly string[], drawn: number): void {
  if (typeof document === "undefined") {
    return;
  }
  (globalThis.requestIdleCallback ?? setTimeout)(() => {
    for (const color of colors) {
      atlasCell(shape, color, drawn);
    }
  });
}
