import { collide } from "../behaviors/collide.ts";
import { glow } from "../behaviors/glow.ts";
import { over } from "../behaviors/over.ts";
import { trail } from "../behaviors/trail.ts";
import { burst } from "../burst.ts";
import { preset } from "../preset.ts";
import type { Preset } from "../preset.ts";
import { circle } from "../shapes/circle.ts";

export type RicochetOptions = {
  /** Elements the sparks also bounce off: elements, or a CSS selector read each frame. */
  on?: string | Element | Iterable<Element>;
};

/**
 * Glowing sparks shoot out and ricochet off every edge of the page, and off the elements you name,
 * leaving short trails as they lose speed: a hit, a combo, an energy boost. Best on dark pages.
 */
export const ricochet: Preset<RicochetOptions> = preset<RicochetOptions>(
  {
    count: 36,
    spread: 360,
    speed: 1.5,
    gravity: 0.15,
    drag: 0.992,
    sway: 0,
    duration: 3600,
    colors: ["#fef08a", "#fdba74", "#67e8f9"],
    shapes: [circle({ size: [3, 5], flip: false })],
  },
  async ({ on, ...rest }) =>
    await burst({
      ...rest,
      behaviors: [
        collide({
          with: typeof on === "string" ? () => document.querySelectorAll(on) : on,
          edges: ["floor", "walls", "ceiling"],
          bounce: 0.85,
          friction: 0.97,
        }),
        trail({ length: 7, width: 0.7, alpha: 0.5 }),
        glow(),
        over({ size: [1, 0.4] }),
        ...(rest.behaviors ?? []),
      ],
    })
);
