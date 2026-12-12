import { enqueue, release } from "./lifecycle.ts";
import { make, prepare } from "./spawn.ts";
import type { BurstOptions, Particle } from "./types.ts";

/** A child burst's options: a burst's, plus how much of the parent's speed the children keep. */
export type ChildOptions = BurstOptions & {
  /** The share of the parent's speed every child starts with, 0 to 1. Default 0. */
  inherit?: number;
};

/**
 * Starts a burst where `parent` is now: a firework shell that explodes, a raindrop that splashes,
 * a bubble that pops. The children draw on the parent's canvas with its anchor, take its color
 * unless `colors` is given, and count toward the parent burst's promise, so it settles after the
 * last child. Default 30 children, all leaving at once.
 *
 * Safe to call from any hook: the burst is queued and made right after the current step, so the
 * step loop never sees its list change. The parent's owner is held open until then, so a promise
 * cannot settle in the moment between the parent's death and its children's birth.
 */
export function children(parent: Particle, options: ChildOptions = {}): void {
  const { batch, owner } = parent;
  if (owner.left <= 0) {
    return;
  }
  const inherit = options.inherit ?? 0;
  const from = { x: parent.x, y: parent.y };
  const velocity = {
    x: parent.vx * inherit + (options.velocity?.x ?? 0),
    y: parent.vy * inherit + (options.velocity?.y ?? 0),
  };
  const { color } = parent;
  owner.left++;
  enqueue(batch.stage, owner, () => {
    const child = prepare(
      {
        colors: [color],
        ...options,
        from: options.from ?? from,
        velocity,
        canvas: batch.canvas,
        anchor: batch.page ? "page" : "viewport",
        depth: options.depth ?? batch.depth,
      },
      owner
    );
    const count = Math.round(options.count ?? 30);
    if (child) {
      if (options.seed === undefined) {
        child.random = batch.random;
      }
      make(child, count, options.emit ?? 0, count, options.stagger);
    }
    release(owner);
  });
}
