import { stream } from "./stream.ts";
import type { Stream, StreamOptions } from "./types.ts";

/**
 * A ready-made stream: call it like `stream()`, with your own options on top of its own, and stop
 * it with the handle it returns. Its `options` are what it sends to `stream()`.
 */
export type StreamPreset = ((options?: StreamOptions) => Stream) & {
  readonly options: StreamOptions;
};

/**
 * Makes a stream preset from `options`. One that starts somewhere it works out at call time (the
 * top edge of the page) passes `run`, which gets the merged options and starts the stream.
 * ```ts
 * export const drizzle = streamPreset({ rate: 30, angle: -90, gravity: 3 });
 * const rain = drizzle();
 * rain.stop();
 * ```
 */
export function streamPreset(
  options: StreamOptions,
  run: (options: StreamOptions) => Stream = stream
): StreamPreset {
  return Object.assign((overrides?: StreamOptions) => run({ ...options, ...overrides }), {
    options,
  });
}
