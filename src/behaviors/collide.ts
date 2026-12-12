import { clock, signal } from "../stage.ts";
import type { Behavior, Particle } from "../types.ts";
import { boxOf } from "../world.ts";

/** Which canvas edges stop particles: the bottom, both sides, the top. */
export type Edge = "floor" | "walls" | "ceiling";

export type CollideOptions = {
  /**
   * Elements particles hit on every side: cards, buttons, a heading. Only these are checked
   * (each measured once a frame), never the whole page. A function is called once per frame, for a
   * list that changes.
   */
  with?: Element | Iterable<Element> | (() => Iterable<Element>);
  /** Canvas edges that stop particles. Default none. */
  edges?: readonly Edge[];
  /** The share of speed kept on a hit, 0 to 1. Default 0.4. */
  bounce?: number;
  /** The share of the sliding speed, spin and sway kept on a hit, 0 to 1. Default 0.8. */
  friction?: number;
};

/** Takes a hit: the speed across the surface flips and shrinks, the rest slows. */
function hit(
  p: Particle,
  across: "x" | "y",
  bounce: number,
  friction: number,
  lands: boolean,
  element?: Element
) {
  const speed = across === "x" ? p.vx : p.vy;
  if (Math.abs(speed) > 1) {
    const n = -Math.sign(speed);
    const detail = {
      element,
      speed: Math.abs(speed),
      normal: across === "x" ? { x: n, y: 0 } : { x: 0, y: n },
    };
    signal(p, "hit", detail);
    if (lands) {
      signal(p, "land", detail);
    }
  }
  if (across === "x") {
    p.vx = -p.vx * bounce;
    p.vy *= friction;
  } else {
    p.vy = -p.vy * bounce;
    p.vx *= friction;
  }
  p.spin *= friction;
  p.flipSpeed *= friction;
  p.rollSpeed *= friction;
  p.swayWidth *= friction;
}

/**
 * Makes particles hit things instead of passing through: page elements on all four sides, and the
 * canvas edges you name. Coins that bounce on the floor, confetti that lands on a card and slides
 * off its edge, sparks that ricochet off a heading.
 * ```ts
 * burst({ behaviors: [collide({ with: document.querySelectorAll(".card"), edges: ["floor"] })] });
 * ```
 * Each hit faster than 1px a step sends `hit`, and a hit on a top (an element's, or the floor)
 * also sends `land`, for a sound or a splash. A particle that starts inside an element (a burst
 * from a button) is let out: only one that comes in from outside is stopped.
 */
export function collide({
  with: solid,
  edges = [],
  bounce = 0.4,
  friction = 0.8,
}: CollideOptions = {}): Behavior {
  const floor = edges.includes("floor");
  const walls = edges.includes("walls");
  const ceiling = edges.includes("ceiling");
  const one = typeof Element !== "undefined" && solid instanceof Element;
  let frame = -1;
  let obstacles: Iterable<Element> = one
    ? [solid]
    : typeof solid === "function"
      ? []
      : ((solid as Iterable<Element>) ?? []);
  const elements = () => {
    if (typeof solid === "function" && frame !== clock.frame) {
      obstacles = [...solid()];
      ({ frame } = clock);
    }
    return obstacles;
  };
  return {
    step(p, width, height) {
      const r = (Math.max(p.w, p.h) * p.scale) / 2;
      if (floor && p.y > height - r && p.vy > 0) {
        p.y = height - r;
        hit(p, "y", bounce, friction, true);
      }
      if (ceiling && p.y < r && p.vy < 0) {
        p.y = r;
        hit(p, "y", bounce, friction, false);
      }
      if (walls && ((p.x < r && p.vx < 0) || (p.x > width - r && p.vx > 0))) {
        p.x = p.x < r ? r : width - r;
        hit(p, "x", bounce, friction, false);
      }
      if (!solid) {
        return;
      }
      for (const element of elements()) {
        const box = boxOf(element, p);
        const left = box.left - r;
        const right = box.right + r;
        const top = box.top - r;
        const bottom = box.bottom + r;
        if (p.x <= left || p.x >= right || p.y <= top || p.y >= bottom) {
          continue;
        }
        // Inside now. If it was inside a step ago too, it started there (or is stuck): let it out.
        if (p.px > left && p.px < right && p.py > top && p.py < bottom) {
          continue;
        }
        // The side it came in through is the one its last place was outside of.
        if (p.py <= top) {
          p.y = top;
          hit(p, "y", bounce, friction, true, element);
        } else if (p.py >= bottom) {
          p.y = bottom;
          hit(p, "y", bounce, friction, false, element);
        } else {
          p.x = p.px <= left ? left : right;
          hit(p, "x", bounce, friction, false, element);
        }
        return;
      }
    },
  };
}
