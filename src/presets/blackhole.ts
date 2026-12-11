import { attract } from "../behaviors/attract.ts";
import { colorOverLife } from "../behaviors/color-over-life.ts";
import { sizeOverLife } from "../behaviors/size-over-life.ts";
import { vortex } from "../behaviors/vortex.ts";
import { burst } from "../burst.ts";
import { sizeOf } from "../edges.ts";
import { preset, type Preset } from "../preset.ts";
import { circle } from "../shapes/circle.ts";
import { ring } from "../spawners/ring.ts";

/**
 * A ring of dust appears around the target, spirals in and vanishes into it, shifting from pale
 * gold to violet to black: deleting, archiving, "sent to the void". The target is `from` (an
 * element or a point), default the middle of the page.
 */
export const blackhole: Preset = preset(
  {
    count: 140,
    speed: 0.04,
    gravity: 0,
    drag: 0.94,
    sway: 0,
    emit: 0.4,
    duration: 3200,
    fade: 0.3,
    shapes: [circle({ size: [2, 4], flip: false })],
  },
  (options) => {
    const size = sizeOf(options);
    const from = options.from;
    const center = from && typeof from !== "function" ? from : { x: size.width / 2, y: size.height / 2 };
    return burst({
      ...options,
      from: ring(center, 150, { outward: false }),
      behaviors: [
        vortex(center, { strength: 0.42 }),
        attract(center, { strength: 0.22, radius: 10 }),
        colorOverLife("#fde68a", "#a855f7", "#1e1b4b"),
        sizeOverLife(1, 0.4),
        ...(options.behaviors ?? []),
      ],
    });
  },
);
