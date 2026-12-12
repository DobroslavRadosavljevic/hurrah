import { cancel, enqueue, fail, own, release } from "./lifecycle.ts";
import { DEFAULTS, make, prepare } from "./spawn.ts";
import { stages } from "./stage.ts";
import type { BurstOptions } from "./types.ts";

/** Launch one group and wait for its last descendant. */
export async function burst(options: BurstOptions = {}): Promise<void> {
  await new Promise<void>((resolve, reject) => {
    const owner = own(options, resolve, reject);
    try {
      const batch = prepare(options, owner);
      if (!batch) {
        release(owner);
        return;
      }
      const count = Math.round(options.count ?? DEFAULTS.count);
      const launch = () => {
        make(batch, count, options.emit ?? DEFAULTS.emit, count, options.stagger);
        release(owner);
      };
      if (batch.stage.busy) {
        enqueue(batch.stage, owner, launch);
      } else {
        launch();
      }
    } catch (error) {
      fail(owner, error);
    }
  });
}

/** Cancel every group, including queued work. */
export function clear(): void {
  for (const stage of stages.values()) {
    for (const owner of stage.owners) {
      cancel(owner);
    }
  }
}
