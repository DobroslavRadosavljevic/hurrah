import { over } from "../behaviors/over.ts";
import { burst } from "../burst.ts";
import { SPARKLE } from "../figures.ts";
import { preset } from "../preset.ts";
import type { Preset } from "../preset.ts";
import { path } from "../shapes/path.ts";
import { text } from "../shapes/text.ts";

/** Open a golden lock and scatter bright diamond sparks. */
export const unlock: Preset = preset(
  {
    count: 35,
    spread: 270,
    speed: 0.46,
    gravity: 0.48,
    duration: 1350,
    colors: ["#f59e0b", "#fde047"],
    shapes: [path(SPARKLE, { size: [6, 14], flip: false })],
  },
  async (options) => {
    await Promise.all([
      burst(options),
      burst({
        ...options,
        count: 1,
        speed: 0.22,
        gravity: 0,
        spread: 0,
        shapes: [text("🔓", { size: 48, spin: false })],
        behaviors: [over({ size: [0.5, 1.3, 1, 0.95] })],
      }),
    ]);
  }
);
