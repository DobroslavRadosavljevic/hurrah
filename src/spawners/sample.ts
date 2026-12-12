import { sizeOf } from "../shapes/image.ts";
import type { Spawner } from "../types.ts";

/** A spawner over the solid pixels of a text or a picture, with those places for `form()`. */
export type Sample = Spawner & {
  /** x, y pairs in viewport px, in reading order. */
  readonly points: Float32Array;
  /** CSS colors in point order when colors is enabled. */
  readonly colors?: readonly string[];
};

export type SampleOptions = {
  box: Element | { x: number; y: number; width: number; height: number };
  gap?: number;
  font?: string;
  colors?: boolean;
  outline?: boolean;
  /** Fill used when sampling text colors. */
  textColor?: string;
};

/**
 * The solid pixels of `source` (a text, or any canvas image source) laid out in `box` (an
 * element's box, or a box in viewport px), one place every `gap` px. Use it as `from` to make
 * particles appear in the shape of a word or a logo, or give it to `form()` so particles thrown
 * from anywhere fly into that shape. Text is drawn bold in `font` (a family), as large as fits.
 * Read once, when you call it: one offscreen draw and one pixel read.
 * ```ts
 * const word = sample("THANK YOU", { box: heading });
 * burst({ count: word.points.length / 2, behaviors: [form([word], { then: "stay" })], gravity: 0 });
 * ```
 */
export function sample(
  source: string | CanvasImageSource,
  {
    box,
    gap = 5,
    font = "system-ui, sans-serif",
    colors = false,
    outline = false,
    textColor = "#000",
  }: SampleOptions
): Sample {
  if (!Number.isSafeInteger(gap) || gap < 1) {
    throw new RangeError("hurrah sample: gap must be a positive whole number.");
  }
  const palette: string[] | undefined = colors ? [] : undefined;
  const area = box instanceof Element ? box.getBoundingClientRect() : box;
  if (
    ![area.x, area.y, area.width, area.height].every(Number.isFinite) ||
    area.width < 0 ||
    area.height < 0
  ) {
    throw new RangeError("hurrah sample: use finite coordinates and nonnegative dimensions.");
  }
  const width = Math.max(1, Math.round(area.width));
  const height = Math.max(1, Math.round(area.height));
  const pen = document.createElement("canvas").getContext("2d", { willReadFrequently: true });
  const found: number[] = [];
  if (pen) {
    pen.canvas.width = width;
    pen.canvas.height = height;
    if (typeof source === "string") {
      pen.font = `700 ${height}px ${font}`;
      const size = Math.min(
        height * 0.9,
        (height * width) / Math.max(1, pen.measureText(source).width)
      );
      pen.font = `700 ${size}px ${font}`;
      pen.textAlign = "center";
      pen.textBaseline = "middle";
      pen.fillStyle = textColor;
      pen.fillText(source, width / 2, height / 2);
    } else {
      const image = sizeOf(source);
      const fit = Math.min(width / Math.max(1, image.width), height / Math.max(1, image.height));
      pen.drawImage(
        source,
        (width - image.width * fit) / 2,
        (height - image.height * fit) / 2,
        image.width * fit,
        image.height * fit
      );
    }
    let pixels: Uint8ClampedArray;
    try {
      ({ data: pixels } = pen.getImageData(0, 0, width, height));
    } catch (error) {
      // A picture from another origin without CORS headers taints the canvas, and reading it throws.
      throw new Error(
        'hurrah sample: cannot read this picture\'s pixels; an image from another origin needs CORS headers (and `crossOrigin = "anonymous"` on the <img>).',
        { cause: error }
      );
    }
    const solid = (x: number, y: number) =>
      x >= 0 && y >= 0 && x < width && y < height && pixels[(y * width + x) * 4 + 3]! > 128;
    for (let y = 0; y < height; y += gap) {
      for (let x = 0; x < width; x += gap) {
        if (!solid(x, y)) {
          continue;
        }
        if (
          outline &&
          solid(x - gap, y) &&
          solid(x + gap, y) &&
          solid(x, y - gap) &&
          solid(x, y + gap)
        ) {
          continue;
        }
        found.push(area.x + x, area.y + y);
        if (palette) {
          const at = (y * width + x) * 4;
          palette.push(
            `rgb(${pixels[at]} ${pixels[at + 1]} ${pixels[at + 2]} / ${pixels[at + 3]! / 255})`
          );
        }
      }
    }
  }
  const points = new Float32Array(found);
  const count = points.length / 2;
  const spawner = (random: () => number, index: number, offset: { x: number; y: number }) => {
    const at = count ? (index % count) * 2 : 0;
    return count
      ? {
          x: points[at]! - offset.x + random() - 0.5,
          y: points[at + 1]! - offset.y + random() - 0.5,
          color: palette?.[at / 2],
        }
      : { x: area.x - offset.x, y: area.y - offset.y };
  };
  return Object.assign(spawner, { points, colors: palette });
}
