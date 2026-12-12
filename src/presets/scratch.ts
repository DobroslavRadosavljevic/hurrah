import { over } from "../behaviors/over.ts";
import { rect } from "../shapes/rect.ts";
import { pointer } from "../spawners.ts";
import { streamPreset } from "../stream-preset.ts";
import type { StreamPreset } from "../stream-preset.ts";
import { stream } from "../stream.ts";

/** Scratch a trail of silver chips loose with the pointer. */
export const scratch: StreamPreset = streamPreset(
  {
    rate: 90,
    speed: 0.16,
    gravity: 0.8,
    spread: 145,
    sway: 0.2,
    duration: 550,
    colors: ["#64748b", "#94a3b8", "#cbd5e1"],
    shapes: [rect({ size: [1, 4], aspect: [1, 3], radius: 0 })],
    behaviors: [over({ size: [1, 1, 0] })],
  },
  (options) => stream({ ...options, from: options.from ?? pointer() })
);
