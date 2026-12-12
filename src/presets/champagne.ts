import { over } from "../behaviors/over.ts";
import { pop } from "../behaviors/pop.ts";
import { burst } from "../burst.ts";
import { RING } from "../figures.ts";
import { preset } from "../preset.ts";
import type { Preset } from "../preset.ts";
import { circle } from "../shapes/circle.ts";
import { path } from "../shapes/path.ts";
import { rect } from "../shapes/rect.ts";

/** Pop a cork and let golden bubbles fizz upward. */
export const champagne: Preset = preset(
  {
    count: 105,
    emit: 1.4,
    spread: 34,
    speed: 0.64,
    gravity: -0.33,
    sway: 0.5,
    duration: 2500,
    colors: ["#ca8a04", "#eab308", "#fde68a"],
    shapes: [
      circle({ size: [2, 6], flip: false, weight: 3 }),
      path({ d: RING, rule: "evenodd" }, { size: [7, 15], flip: false }),
    ],
    behaviors: [over({ size: [0.4, 1, 1.3, 1.5] }), pop()],
  },
  async (options) => {
    await Promise.all([
      burst(options),
      burst({
        ...options,
        shapes: [rect({ size: 13, aspect: 1.5, radius: 3, flip: false })],
        colors: ["#a16207"],
        count: 1,
        emit: 0,
        angle: 66,
        spread: 0,
        speed: 1.3,
        drag: 0.97,
        gravity: 2.3,
        behaviors: [],
      }),
    ]);
  }
);
