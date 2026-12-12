import { burst } from "./burst.ts";
import { easeInOut } from "./easing.ts";
import { circle } from "./shapes/circle.ts";
import { sample } from "./spawners/sample.ts";
import type { Sample, SampleOptions } from "./spawners/sample.ts";
import type { Behavior, BurstOptions, Spawner } from "./types.ts";

export type TransformSource = string | CanvasImageSource | Element | Sample;
export type TransformOptions = BurstOptions & {
  box?: SampleOptions["box"];
  gap?: number;
  font?: string;
  sourceColors?: boolean;
  direction?: "left" | "right" | "up" | "down";
};
export type MorphOptions = Omit<TransformOptions, "from"> & {
  from: TransformSource;
  to: TransformSource;
};

function areaOf(source: TransformSource, canvas?: HTMLCanvasElement) {
  if (source instanceof Element) {
    const bounds = source.getBoundingClientRect();
    if (bounds.width && bounds.height) {
      return bounds;
    }
  }
  const area = canvas?.getBoundingClientRect();
  const width = area?.width ?? window.innerWidth;
  const height = area?.height ?? window.innerHeight;
  return {
    x: (area?.x ?? 0) + width * 0.15,
    y: (area?.y ?? 0) + height * 0.3,
    width: width * 0.7,
    height: height * 0.4,
  };
}

/** Strings are text. Text elements use their text and font, without mutating page content. */
async function read(source: TransformSource, options: TransformOptions): Promise<Sample> {
  if (typeof source === "function") {
    return source;
  }
  const box = options.box ?? areaOf(source, options.canvas);
  const { font, gap } = options;
  const colors = options.sourceColors ?? (typeof source !== "string" && !options.colors);
  if (source instanceof SVGSVGElement) {
    const svg = new XMLSerializer().serializeToString(source);
    const picture = new Image();
    picture.src = `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`;
    await picture.decode();
    return sample(picture, { box, gap, colors });
  }
  if (source instanceof HTMLImageElement && !source.complete) {
    await source.decode();
  }
  if (
    source instanceof Element &&
    !(
      source instanceof HTMLImageElement ||
      source instanceof HTMLCanvasElement ||
      source instanceof HTMLVideoElement ||
      source instanceof SVGImageElement
    )
  ) {
    const style = getComputedStyle(source);
    return sample(source.textContent?.trim() ?? "", {
      box,
      gap,
      colors,
      font: font ?? style.fontFamily,
      textColor: style.color,
    });
  }
  return sample(source, { box, gap, font, colors });
}

// Even a capped burst should cover the entire picture. A stride coprime to count
// visits each slot once, so full quality still uses every sampled point.
function pointOrder(shape: Sample, count: number) {
  let stride = Math.floor(count * 0.618034);
  while (stride > 1 && Number.isSafeInteger(stride)) {
    let a = count;
    let b = stride;
    while (b) {
      [a, b] = [b, a % b];
    }
    if (a === 1) {
      break;
    }
    stride--;
  }
  return (index: number) =>
    Math.floor((((index * stride) % count) * (shape.points.length / 2)) / count);
}

function originOf(shape: Sample, count: number, sourceColors?: boolean): Spawner {
  const pointIndex = pointOrder(shape, count);
  return (random, index, offset) => {
    const point = shape(random, pointIndex(index), offset);
    if (sourceColors === false) {
      return { x: point.x, y: point.y };
    }
    return point;
  };
}

function dots(options: TransformOptions) {
  return options.shapes ?? [circle({ size: options.gap ?? 5, flip: false, spin: false })];
}

/** Scatter pieces from a word, picture or sampled silhouette. The caller owns DOM visibility. */
export async function dissolve(
  source: TransformSource,
  options: TransformOptions = {}
): Promise<void> {
  if (typeof document === "undefined" || options.signal?.aborted) {
    return;
  }
  const shape = await read(source, options);
  if (!shape.points.length) {
    return;
  }
  const count = Math.round(options.count ?? shape.points.length / 2);
  const { direction } = options;
  const angle = direction ? { left: 180, up: 90, right: 0, down: -90 }[direction] : 90;
  await burst({
    speed: 0.14,
    gravity: 0.12,
    sway: 0.2,
    duration: 1600,
    emit: 0,
    spread: direction ? 45 : 360,
    angle,
    ...options,
    count,
    shapes: dots(options),
    from: originOf(shape, count, options.sourceColors),
  });
}

async function assemble(target: Sample, options: TransformOptions, source?: Sample) {
  if (!target.points.length || (source && !source.points.length)) {
    return;
  }
  const count = Math.round(
    options.count ?? Math.max(target.points.length, source?.points.length ?? 0) / 2
  );
  const pointIndex = pointOrder(target, count);
  let next = 0;
  // A fixed pairing gives deterministic playback even on a manual scene clock.
  const positions = new WeakMap<object, { x: number; y: number; index: number }>();
  const move: Behavior = {
    init(p) {
      positions.set(p, { x: p.x, y: p.y, index: pointIndex(next++) });
    },
    step(p) {
      const start = positions.get(p)!;
      const t = easeInOut(Math.min(1, Math.max(0, (p.age / p.life - 0.1) * 2)));
      const { left, top } = p.batch.stage;
      p.x = start.x + (target.points[start.index * 2]! - left - start.x) * t;
      p.y = start.y + (target.points[start.index * 2 + 1]! - top - start.y) * t;
      if (t >= 0.5 && options.sourceColors !== false) {
        p.color = target.colors?.[start.index] ?? p.color;
      }
    },
  };
  await burst({
    gravity: 0,
    speed: 0,
    sway: 0,
    duration: 2000,
    emit: 0,
    fade: 0.2,
    ...options,
    from: source ? originOf(source, count, options.sourceColors) : options.from,
    count,
    shapes: dots(options),
    behaviors: [move, ...(options.behaviors ?? [])],
  });
}

/** Bring particles from the chosen origin into a word or image. */
export async function reveal(
  source: TransformSource,
  options: TransformOptions = {}
): Promise<void> {
  if (typeof document === "undefined" || options.signal?.aborted) {
    return;
  }
  await assemble(await read(source, options), options);
}

/** Move dots from one sampled picture to the other, preserving their reading order. */
export async function morph({ from, to, ...options }: MorphOptions): Promise<void> {
  if (typeof document === "undefined" || options.signal?.aborted) {
    return;
  }
  const [start, end] = await Promise.all([read(from, options), read(to, options)]);
  await assemble(end, options, start);
}
