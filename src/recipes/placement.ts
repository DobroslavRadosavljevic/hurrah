import { sizeOf } from "../edges.ts";
import type { TransformSource, TransformOptions } from "../transformations.ts";
import type { EmitOptions } from "../types.ts";

/** Local coordinates for radial effects whose center may be a moving button. */
export function centerOf(options: EmitOptions): Element | { x: number; y: number } {
  if (options.from && typeof options.from !== "function") {
    return options.from;
  }
  const { width, height } = sizeOf(options);
  return { x: width / 2, y: height / 2 };
}

/** Sampling uses viewport pixels even when the presentation is confined to a canvas. */
export function wordBox(options: EmitOptions): {
  x: number;
  y: number;
  width: number;
  height: number;
} {
  const frame = options.canvas?.getBoundingClientRect();
  const { width, height } = sizeOf(options);
  const w = Math.min(540, width * 0.8);
  const h = Math.min(180, height * 0.35);
  return {
    x: (frame?.left ?? 0) + (width - w) / 2,
    y: (frame?.top ?? 0) + (height - h) / 2,
    width: w,
    height: h,
  };
}

export type SampledContent = Pick<TransformOptions, "box" | "gap" | "font" | "sourceColors"> & {
  source?: TransformSource;
};
