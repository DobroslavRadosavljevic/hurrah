import type { BurstOptions, StreamOptions } from "./types.ts";

export function nonnegative(name: string, value: number): number {
  if (!Number.isFinite(value) || value < 0) {
    throw new RangeError(`hurrah: ${name} must be finite and nonnegative`);
  }
  return value;
}

/** Validate once per effect, outside the per-particle path. */
export function validate(options: BurstOptions & StreamOptions): void {
  for (const key of [
    "duration",
    "count",
    "emit",
    "fade",
    "for",
    "scale",
    "speed",
    "spread",
    "drag",
    "shade",
    "rate",
  ] as const) {
    const value = options[key];
    if (typeof value === "number") {
      nonnegative(key, value);
    }
  }
  for (const key of [
    "angle",
    "spin",
    "gravity",
    "flip",
    "roll",
    "sway",
    "wind",
    "seed",
    "depth",
  ] as const) {
    if (options[key] !== undefined && !Number.isFinite(options[key])) {
      throw new RangeError(`hurrah: invalid ${key}`);
    }
  }
  if (options.velocity && ![options.velocity.x, options.velocity.y].every(Number.isFinite)) {
    throw new RangeError("hurrah: invalid velocity");
  }
  if (options.stagger) {
    nonnegative("stagger", options.stagger.each);
  }
  if (options.shapes?.length === 0 || options.colors?.length === 0) {
    throw new RangeError("hurrah: supply at least one shape and color");
  }
  if (options.shapes) {
    let total = 0;
    for (const shape of options.shapes) {
      total += nonnegative("weight", shape.weight ?? 1);
      if (shape.colors?.length === 0) {
        throw new RangeError("hurrah: empty shape palette");
      }
      for (const size of [shape.size, shape.aspect]) {
        if (size === undefined) {
          continue;
        }
        for (const n of typeof size === "number" ? [size] : size) {
          if (!Number.isFinite(n) || n <= 0) {
            throw new RangeError("hurrah: shape dimensions must be positive");
          }
        }
      }
    }
    if (!total || !Number.isFinite(total)) {
      throw new RangeError("hurrah: invalid total shape weight");
    }
  }
}
