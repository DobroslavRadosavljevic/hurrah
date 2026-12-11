import type { Shape } from "./types.ts";

/** What every built-in shape takes besides its own options. */
type Common = Pick<Shape, "size" | "aspect" | "weight" | "colors" | "flip" | "spin">;

/**
 * A paper strip: 5 to 10px wide and 1.4 to 2 times as tall by default, corners rounded by
 * `radius`. With `radius: 0` it draws with `fillRect`, the cheapest fill there is.
 */
export function rect(options: Common & { radius?: number } = {}): Shape {
  const radius = options.radius ?? 0.8;
  return {
    size: [5, 10],
    aspect: [1.4, 2],
    ...options,
    draw(context, { w, h }) {
      if (radius) {
        context.beginPath();
        context.roundRect(-w / 2, -h / 2, w, h, radius);
        context.fill();
      } else {
        context.fillRect(-w / 2, -h / 2, w, h);
      }
    },
  };
}

/** A round dot, 5 to 10px across by default (an ellipse when `aspect` is not 1). */
export function circle(options: Common = {}): Shape {
  return {
    size: [5, 10],
    ...options,
    draw(context, { w, h }) {
      context.beginPath();
      context.ellipse(0, 0, w / 2, h / 2, 0, 0, Math.PI * 2);
      context.fill();
    },
  };
}

/**
 * One part of a `path` shape: SVG path data, in the particle's color or a fixed `color` of its own
 * (a canvas color, not a `var()`): the eyes of a face in the page background, a two-tone mark.
 */
export type PathPart = string | Readonly<{ d: string; color?: string; rule?: CanvasFillRule }>;

/**
 * Your own shape from SVG path data in its `viewBox` (default `[0, 0, 24, 24]`), drawn `size` wide
 * (default 12px). Parts fill in order. The `Path2D` is built on first draw, once per shape.
 * ```ts
 * const heart = path("M12 21s-8-5.2-8-11a4.5 4.5 0 0 1 8-2.8A4.5 4.5 0 0 1 20 10c0 5.8-8 11-8 11z");
 * ```
 */
export function path(
  parts: PathPart | readonly PathPart[],
  options: Common & { viewBox?: readonly [number, number, number, number] } = {},
): Shape {
  const [minX, minY, width, height] = options.viewBox ?? [0, 0, 24, 24];
  const list = (Array.isArray(parts) ? parts : [parts]) as readonly PathPart[];
  let built: { path: Path2D; color?: string; rule?: CanvasFillRule }[] | undefined;
  return {
    size: 12,
    aspect: height / width,
    ...options,
    draw(context, { w, color }) {
      built ??= list.map((part) => {
        const { d, ...rest } = typeof part === "string" ? { d: part } : part;
        // Centered on 0,0 at 1 unit wide, so one `transform` scales it to the particle.
        const unit = 1 / width;
        const centered = new Path2D();
        centered.addPath(
          new Path2D(d),
          new DOMMatrix([unit, 0, 0, unit, -(minX + width / 2) * unit, -(minY + height / 2) * unit]),
        );
        return { path: centered, ...rest };
      });
      context.transform(w, 0, 0, w, 0, 0);
      for (const part of built) {
        context.fillStyle = part.color ?? color;
        context.fill(part.path, part.rule);
      }
    },
  };
}

/** The side of the bitmap a `text` shape draws once and then scales, in px. */
const BITMAP = 96;

/**
 * An emoji or a short text, such as "🎉" or "+1". `fillText` is slow (the first color emoji took
 * 83ms of one frame at 4x CPU slowdown: the emoji font loads), so it is drawn once into a bitmap,
 * per color when `tint` is on, and each frame only scales that bitmap. The plain bitmap is drawn
 * ahead, when the page is idle, so the first burst does not pay for it. It does not flip by
 * default: a mirrored emoji reads wrong.
 */
export function text(value: string, options: Common & { font?: string; tint?: boolean } = {}): Shape {
  const font = options.font ?? "system-ui,'Apple Color Emoji','Segoe UI Emoji','Noto Color Emoji',sans-serif";
  const bitmaps = new Map<string, HTMLCanvasElement>();
  const paint = (color: string) => {
    let bitmap = bitmaps.get(color);
    if (!bitmap) {
      bitmap = document.createElement("canvas");
      bitmap.width = bitmap.height = BITMAP;
      const pen = bitmap.getContext("2d")!;
      pen.font = `${BITMAP * 0.8}px ${font}`;
      // Shrink long text to fit the square.
      const fit = Math.min(1, BITMAP / pen.measureText(value).width);
      pen.font = `${BITMAP * 0.8 * fit}px ${font}`;
      pen.textAlign = "center";
      pen.textBaseline = "middle";
      pen.fillStyle = color || "#000";
      pen.fillText(value, BITMAP / 2, BITMAP * 0.54);
      bitmaps.set(color, bitmap);
    }
    return bitmap;
  };
  // Safari has no `requestIdleCallback`; a timeout still keeps the work out of the burst's frame.
  if (!options.tint && typeof document !== "undefined") {
    (globalThis.requestIdleCallback ?? setTimeout)(() => paint(""));
  }
  return {
    size: [14, 24],
    flip: false,
    ...options,
    draw(context, { w, h, color }) {
      context.drawImage(paint(options.tint ? color : ""), -w / 2, -h / 2, w, h);
    },
  };
}

/**
 * A picture: a URL (loaded once, drawn once it has loaded) or any canvas image source (an
 * `<img>`, a canvas, an `ImageBitmap`). Set `aspect` to the picture's height / width.
 */
export function image(source: string | CanvasImageSource, options: Common = {}): Shape {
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

/** Classic confetti: three paper strips for each round dot. */
export const confetti: readonly Shape[] = [rect({ weight: 3 }), circle()];

