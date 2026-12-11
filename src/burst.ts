import { DEFAULTS, make, prepare } from "./spawn.ts";
import { cancel, stages } from "./stage.ts";
import type { BurstOptions, Owner } from "./types.ts";

/**
 * Shoots a burst of particles and resolves when the last one is gone (about 3.4s by default).
 * Call it from any handler; no setup, no provider:
 * ```ts
 * button.onclick = (event) => burst({ from: event.currentTarget });
 * ```
 * Server-safe: with no `window` it resolves at once and draws nothing.
 * @see https://github.com/catdad/canvas-confetti (the drag and gravity step model)
 */
export async function burst(options: BurstOptions = {}): Promise<void> {
  await new Promise<void>((resolve) => {
    const owner: Owner = { left: 0, done: resolve };
    const batch = prepare(options, owner);
    const count = Math.max(0, Math.round(options.count ?? DEFAULTS.count));
    if (!batch || make(batch, count, options.emit ?? DEFAULTS.emit, count) === 0) {
      resolve();
      return;
    }
    options.signal?.addEventListener(
      "abort",
      () => {
        cancel(owner);
      },
      { once: true }
    );
  });
}

/** Removes every particle and stops every stream, on every canvas, and settles their promises. */
export function clear(): void {
  for (const stage of stages.values()) {
    for (const emitter of stage.emitters) {
      cancel(emitter.owner);
    }
    for (const particle of stage.particles) {
      cancel(particle.owner);
    }
  }
}
