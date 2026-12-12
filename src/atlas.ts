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

// Four bounded pages. Dropping a page evicts its lookup tables together with its pixels.
// Use a fresh canvas on replacement so pending WebGL draws can still flush the old one.
const SIDE = 1024;
const MAX_PAGES = 4;
type Page = {
  pen: CanvasRenderingContext2D;
  x: number;
  y: number;
  row: number;
  used: number;
  last: number;
  shapes: WeakMap<Shape, Map<string, Cell>>;
  masks: Map<string, Cell>;
};
const pages: Page[] = [];
const versions = new WeakMap<CanvasImageSource, number>();
let tick = 0;

/** Fraction of the maximum pixel budget in use, including cell padding. */
export function atlasUsage(): number {
  return pages.reduce((area, page) => area + page.used, 0) / (SIDE * SIDE * MAX_PAGES);
}

export function atlasVersion(source: CanvasImageSource): number | undefined {
  return versions.get(source);
}

/** Release cached drawings. Active effects fill new pages on demand. */
export function clearAtlas(): void {
  pages.length = 0;
}

const mean = (range: Range | undefined, fallback: number) =>
  range === undefined ? fallback : typeof range === "number" ? range : (range[0] + range[1]) / 2;

function findPage(width: number, height: number): Page | undefined {
  for (const page of pages) {
    if (page.x + width <= SIDE && page.y + height <= SIDE) {
      return page;
    }
    if (page.y + page.row + height <= SIDE) {
      page.x = 0;
      page.y += page.row;
      page.row = 0;
      return page;
    }
  }
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = SIDE;
  const pen = canvas.getContext("2d");
  if (!pen) {
    return undefined;
  }
  if (pages.length === MAX_PAGES) {
    let oldest = pages[0]!;
    for (const page of pages) {
      if (page.last < oldest.last) {
        oldest = page;
      }
    }
    pages.splice(pages.indexOf(oldest), 1);
  }
  const page: Page = {
    pen,
    x: 0,
    y: 0,
    row: 0,
    used: 0,
    last: 0,
    shapes: new WeakMap(),
    masks: new Map(),
  };
  pages.push(page);
  return page;
}

/**
 * Cache a drawing by shape, size and color. WebGL can reuse one white mask across
 * equivalent single-color shapes and apply each particle's color in the shader.
 * Oversized drawings use the largest cell and scale at draw time.
 */
export function atlasCell(shape: Shape, color: string, drawn: number): Cell | undefined {
  if (!shape.draw) {
    return undefined;
  }
  const side = SIDES.find((candidate) => candidate >= drawn) ?? SIDES.at(-1)!;
  const tone = shape.tint === false ? "" : color;
  const key = `${side}:${tone}`;
  const maskKey = shape.mask ? `${shape.mask}:${key}` : undefined;
  for (const page of pages) {
    const kept = maskKey ? page.masks.get(maskKey) : page.shapes.get(shape)?.get(key);
    if (kept) {
      page.last = ++tick;
      return kept;
    }
  }
  const width = mean(shape.size, 8);
  const height = width * mean(shape.aspect, 1);
  if (!(width > 0 && height > 0)) {
    return undefined;
  }
  const tall = Math.min(SIDE - PAD * 2, Math.max(1, Math.round((side * height) / width)));
  const cellWidth = side + PAD * 2;
  const cellHeight = tall + PAD * 2;
  const page = findPage(cellWidth, cellHeight);
  if (!page) {
    return undefined;
  }
  const { pen, x, y } = page;
  const stand = {
    w: width,
    h: height,
    color: tone,
    scale: 1,
    age: 0,
    life: 1,
    seed: 0,
  } as Particle;
  pen.save();
  try {
    pen.clearRect(x, y, cellWidth, cellHeight);
    pen.beginPath();
    pen.rect(x, y, cellWidth, cellHeight);
    pen.clip();
    pen.setTransform(side / width, 0, 0, tall / height, x + cellWidth / 2, y + cellHeight / 2);
    pen.fillStyle = tone || "#000";
    shape.draw(pen, stand);
  } finally {
    pen.restore();
  }
  const cell: Cell = {
    source: pen.canvas,
    x,
    y,
    width: cellWidth,
    height: cellHeight,
    padX: PAD / side,
    padY: PAD / tall,
  };
  if (maskKey) {
    page.masks.set(maskKey, cell);
  } else {
    let mine = page.shapes.get(shape);
    if (!mine) {
      mine = new Map();
      page.shapes.set(shape, mine);
    }
    mine.set(key, cell);
  }
  page.x += cellWidth;
  page.row = Math.max(page.row, cellHeight);
  page.used += cellWidth * cellHeight;
  page.last = ++tick;
  versions.set(pen.canvas, tick);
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
