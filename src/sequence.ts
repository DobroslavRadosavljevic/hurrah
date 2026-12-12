import { fail, own, register, release } from "./lifecycle.ts";
import { stageOf } from "./stage.ts";
import type { EmitOptions, Stream } from "./types.ts";

export type Beat = readonly [at: number, fire: () => Promise<unknown> | Stream | void];
export type SequenceOptions = Pick<
  EmitOptions,
  "canvas" | "signal" | "renderer" | "onComplete" | "onError"
>;

/** Schedule absolute millisecond offsets. Return each beat's work to track completion. */
export async function sequence(
  beats: readonly Beat[],
  options: SequenceOptions = {}
): Promise<void> {
  await new Promise<void>((resolve, reject) => {
    const owner = own(options, resolve, reject);
    try {
      if (typeof window === "undefined" || !owner.left || !beats.length) {
        release(owner);
        return;
      }
      if (beats.some(([at]) => !Number.isFinite(at) || at < 0)) {
        throw new RangeError("Invalid beat time");
      }
      const { canvas } = options;
      const stage = stageOf(canvas?.ownerDocument ?? document, canvas, undefined, options.renderer);
      if (!stage) {
        release(owner);
        return;
      }
      register(owner, stage);
      const order = beats.toSorted((a, b) => a[0] - b[0]);
      let next = 0;
      let steps = 0;
      stage.emitters.push({
        timeline: true,
        owner,
        tick() {
          if (owner.left <= 0) {
            return false;
          }
          const now = (steps++ * 1000) / 60;
          while (owner.left > 0 && next < order.length && order[next]![0] <= now) {
            const result = order[next++]![1]();
            const running = result instanceof Promise ? result : result?.done;
            if (running) {
              if (owner.left > 0) {
                owner.left++;
              }
              void running.then(() => release(owner)).catch((error: unknown) => fail(owner, error));
            }
          }
          if (next < order.length && owner.left > 0) {
            return true;
          }
          release(owner);
          return false;
        },
      });
    } catch (error) {
      fail(owner, error);
    }
  });
}
