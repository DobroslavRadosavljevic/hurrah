import { release, stageOf } from "./stage.ts";
import type { Owner, Stream } from "./types.ts";

/** One beat of a sequence: when (ms from the start) and what to fire. */
export type Beat = readonly [at: number, fire: () => Promise<unknown> | Stream | void];

/**
 * Fires effects at set times on the engine's own 60 Hz clock, not on timers: a show of cannons,
 * then fireworks, then a confetti rain. It pauses with the tab and stays in time with the
 * particles. Resolves when every beat has fired and everything it started is done (a stream
 * counts by its `done`).
 * ```ts
 * sequence([[0, () => cannons()], [600, () => fireworks()], [1800, () => confettiRain()]]);
 * ```
 */
export async function sequence(
  beats: readonly Beat[],
  { canvas }: { canvas?: HTMLCanvasElement } = {}
): Promise<void> {
  await new Promise<void>((resolve) => {
    const stage =
      typeof window === "undefined"
        ? undefined
        : stageOf(canvas?.ownerDocument ?? document, canvas);
    if (!stage || beats.length === 0) {
      resolve();
      return;
    }
    const owner: Owner = { left: 1, done: resolve };
    const order = beats.toSorted((a, b) => a[0] - b[0]);
    let next = 0;
    let steps = 0;
    stage.emitters.push({
      owner,
      tick() {
        if (owner.left <= 0) {
          return false;
        }
        const now = (steps++ * 1000) / 60;
        while (next < order.length && order[next]![0] <= now) {
          const result = order[next++]![1]();
          const running = result instanceof Promise ? result : result?.done;
          if (running) {
            owner.left++;
            void running.finally(() => {
              release(owner);
            });
          }
        }
        if (next < order.length) {
          return true;
        }
        release(owner);
        return false;
      },
    });
  });
}
