import { outline } from "./spawners/outline.ts";
import { sample } from "./spawners/sample.ts";
import type { Sample, SampleOptions } from "./spawners/sample.ts";
import type { Area, Spawner } from "./types.ts";
import { measure, readPointer, watchPointer } from "./world.ts";

export { polygon } from "./spawners/polygon.ts";
export type { SampleOptions } from "./spawners/sample.ts";
export type SpawnerPoint = Readonly<{ x: number; y: number }>;
type Center = Element | SpawnerPoint;
type Bounds = Required<Area> | Element;

const turn = Math.PI / 180;
function checkRadius(value: number) {
  if (!Number.isFinite(value) || value < 0) {
    throw new RangeError("hurrah: radius must be finite and nonnegative.");
  }
}
function positive(value: number) {
  if (!Number.isSafeInteger(value) || value < 1) {
    throw new RangeError("hurrah: use a positive integer count.");
  }
}

function localCenter(center: Center, offset: SpawnerPoint) {
  if ("getBoundingClientRect" in center) {
    const bounds = measure(center);
    return {
      x: bounds.left + bounds.width / 2 - offset.x,
      y: bounds.top + bounds.height / 2 - offset.y,
    };
  }
  return center;
}

/** Uniform area sampling. Use edge for an oval outline instead. */
export function ellipse(
  center: Center,
  radiusX: number,
  radiusY: number,
  { edge = false, outward = false }: { edge?: boolean; outward?: boolean } = {}
): Spawner {
  checkRadius(radiusX);
  checkRadius(radiusY);
  return (random, _, offset) => {
    const origin = localCenter(center, offset);
    const angle = random() * 360;
    const distance = edge ? 1 : Math.sqrt(random());
    const dx = Math.cos(angle * turn) * radiusX;
    const dy = Math.sin(angle * turn) * radiusY;
    return {
      x: origin.x + dx * distance,
      y: origin.y - dy * distance,
      angle: outward ? Math.atan2(dy, dx) / turn : undefined,
    };
  };
}

export function disk(center: Center, radius: number, options?: { outward?: boolean }): Spawner {
  return ellipse(center, radius, radius, options);
}

/** Endpoints in degrees, counterclockwise from right. Reverse them for a clockwise sweep. */
export function arc(
  center: Center,
  radius: number,
  start: number,
  end: number,
  { outward = true }: { outward?: boolean } = {}
): Spawner {
  checkRadius(radius);
  if (!Number.isFinite(end - start)) {
    throw new RangeError("hurrah arc: angles must be finite.");
  }
  return (random, _, offset) => {
    const origin = localCenter(center, offset);
    const angle = start + random() * (end - start);
    return {
      x: origin.x + radius * Math.cos(angle * turn),
      y: origin.y - radius * Math.sin(angle * turn),
      angle: outward ? angle : undefined,
    };
  };
}

function localBox(bounds: Bounds, offset: SpawnerPoint) {
  if ("getBoundingClientRect" in bounds) {
    const { left, top, width, height } = measure(bounds);
    return { x: left - offset.x, y: top - offset.y, width, height };
  }
  return bounds;
}

export function box(bounds: Bounds): Spawner {
  return (random, _, offset) => {
    const { x, y, width, height } = localBox(bounds, offset);
    return { x: x + random() * width, y: y + random() * height };
  };
}

/** A row-major grid of cell centers. After the last cell, return to the first. */
export function grid(
  bounds: Bounds,
  { columns, rows }: { columns: number; rows: number }
): Spawner {
  positive(columns);
  positive(rows);
  return (_, index, offset) => {
    const { x, y, width, height } = localBox(bounds, offset);
    return {
      x: x + (((index % columns) + 0.5) * width) / columns,
      y: y + (((Math.floor(index / columns) % rows) + 0.5) * height) / rows,
    };
  };
}

export function spiral({
  center,
  radius,
  turns = 3,
  count = 80,
}: {
  center: Center;
  radius: number;
  turns?: number;
  count?: number;
}): Spawner {
  positive(count);
  checkRadius(radius);
  if (!Number.isFinite(turns)) {
    throw new RangeError("hurrah spiral: turns must be finite.");
  }
  return (_, index, offset) => {
    const origin = localCenter(center, offset);
    const t = (index % count) / Math.max(1, count - 1);
    const angle = t * turns * 2 * Math.PI;
    return {
      x: origin.x + radius * t * Math.cos(angle),
      y: origin.y - radius * t * Math.sin(angle),
    };
  };
}

/** Pick a random point on a quadratic or cubic Bézier. */
export function bezier(points: readonly SpawnerPoint[]): Spawner {
  if (points.length !== 3 && points.length !== 4) {
    throw new RangeError("hurrah bezier: supply three or four points.");
  }
  const [a, b, c, d] = points as readonly [SpawnerPoint, SpawnerPoint, SpawnerPoint, SpawnerPoint?];
  return (random) => {
    const t = random();
    const u = 1 - t;
    const aWeight = d ? u * u * u : u * u;
    const bWeight = d ? 3 * u * u * t : 2 * u * t;
    const cWeight = d ? 3 * u * t * t : t * t;
    const dWeight = t * t * t;
    return {
      x: a.x * aWeight + b.x * bWeight + c.x * cWeight + (d?.x ?? 0) * dWeight,
      y: a.y * aWeight + b.y * bWeight + c.y * cWeight + (d?.y ?? 0) * dWeight,
    };
  };
}

/** Sample a rendered path using its screen transform. Raw path data uses canvas coordinates. */
export function svgPath(source: SVGGeometryElement | string): Spawner {
  let path: SVGGeometryElement | undefined;
  return (random, _, offset) => {
    if (typeof source === "string") {
      if (!path) {
        path = document.createElementNS("http://www.w3.org/2000/svg", "path");
        path.setAttribute("d", source);
      }
    } else {
      path = source;
    }
    const point = path.getPointAtLength(random() * path.getTotalLength());
    const matrix = typeof source === "string" ? undefined : path.getScreenCTM();
    if (!matrix) {
      return { x: point.x, y: point.y };
    }
    const screen = point.matrixTransform(matrix);
    return { x: screen.x - offset.x, y: screen.y - offset.y };
  };
}

/** Follow the last press or move. Until then use the local fallback position. */
export function pointer(fallback?: SpawnerPoint): Spawner {
  watchPointer();
  return (_, __, offset) => {
    const point = readPointer();
    return point ? { x: point.x - offset.x, y: point.y - offset.y } : (fallback ?? { x: 0, y: 0 });
  };
}

/** Launch from one side of an element or its complete perimeter. */
export function surface(
  element: Element,
  side: "top" | "bottom" | "left" | "right" | "all" = "all"
): Spawner {
  if (side === "all") {
    return outline(element);
  }
  return (random, _, offset) => {
    const { x, y, width, height } = localBox(element, offset);
    if (side === "top" || side === "bottom") {
      return {
        x: x + random() * width,
        y: side === "top" ? y : y + height,
        angle: side === "top" ? 90 : -90,
      };
    }
    return {
      x: side === "left" ? x : x + width,
      y: y + random() * height,
      angle: side === "left" ? 180 : 0,
    };
  };
}

export function imagePixels(source: CanvasImageSource, options: SampleOptions): Sample {
  return sample(source, { colors: true, ...options });
}

export function textOutline(value: string, options: SampleOptions): Sample {
  return sample(value, { ...options, outline: true });
}
