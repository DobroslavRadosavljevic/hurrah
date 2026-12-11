import { collide } from "../behaviors/collide.ts";
import { fromTop } from "../edges.ts";
import { preset } from "../preset.ts";
import type { Preset } from "../preset.ts";

export type PileOptions = {
  /** What the confetti lands on: elements, or a CSS selector (read each frame, so new matches count). The floor always stops it. */
  on?: string | Element | Iterable<Element>;
};

/**
 * Confetti falls from the top edge, lands on the cards and headings you name, piles up and slides
 * off their edges. It starts above them on purpose: a particle that starts inside an element is
 * let out, not stopped.
 */
export const pile: Preset<PileOptions> = preset<PileOptions>(
  { count: 180, angle: -90, spread: 30, speed: 0.25, emit: 1, duration: 6500, fade: 1.2 },
  async ({ on, ...rest }) =>
    await fromTop(
      {
        ...rest,
        behaviors: [
          collide({
            with: typeof on === "string" ? () => document.querySelectorAll(on) : on,
            edges: ["floor"],
            bounce: 0.2,
            friction: 0.6,
          }),
          ...(rest.behaviors ?? []),
        ],
      },
      10
    )
);
