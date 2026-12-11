import { signal } from "../stage.ts";
import { boxOf } from "../world.ts";
import type { Behavior, Particle } from "../types.ts";

/**
 * Lands on the top edge of page elements instead of falling past them: confetti that settles on a
 * card and slides off its edge, snow that piles on a heading. Only the elements you name are
 * checked (measured once a frame each), never the whole page. `bounce` is the share of speed kept
 * on a hit, `friction` slows the slide. Each hit faster than 1px a step sends `land`.
 * ```ts
 * burst({ behaviors: [land({ on: document.querySelectorAll(".card") })] });
 * ```
 */
export const land = ({
  on,
  bounce = 0.2,
  friction = 0.7,
}: {
  on: Element | Iterable<Element> | (() => Iterable<Element>);
  bounce?: number;
  friction?: number;
}): Behavior => {
  const elements = (): Iterable<Element> => (typeof on === "function" ? on() : on instanceof Element ? [on] : on);
  return {
    step(p: Particle) {
      if (p.vy <= 0) return;
      const half = (p.h * p.scale) / 2;
      for (const element of elements()) {
        const box = boxOf(element, p);
        // It crossed the top edge during this step, inside the element's width.
        if (p.x < box.left || p.x > box.right || p.py + half > box.top + 1 || p.y + half < box.top) continue;
        if (p.vy > 1) signal(p, "land");
        p.y = box.top - half;
        p.vy *= -bounce;
        p.vx *= friction;
        p.spin *= friction;
        p.flipSpeed *= friction;
        p.swayWidth *= friction;
        return;
      }
    },
  };
};
