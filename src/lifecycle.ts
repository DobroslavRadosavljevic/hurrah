import type { Stage } from "./stage.ts";
import type { EmitOptions, Owner } from "./types.ts";

/** Each effect starts with a hold during setup or emission, plus one per live particle. */
export function own(
  options: Pick<EmitOptions, "signal" | "onComplete" | "onError">,
  resolve: () => void,
  reject: (reason: unknown) => void
): Owner {
  const owner: Owner = {
    left: 1,
    done: resolve,
    fail(error) {
      reject(error);
      try {
        options.onError?.(error);
      } catch (handlerError) {
        console.error(handlerError);
      }
    },
  };
  const abort = () => cancel(owner);
  const { signal } = options;
  owner.cleanup = () => {
    signal?.removeEventListener("abort", abort);
    const { stage } = owner;
    if (stage) {
      stage.owners.delete(owner);
      if (!stage.owners.size && !stage.persistent) {
        stage.wake();
      }
      owner.stage = undefined;
    }
  };
  owner.complete = options.onComplete;
  if (signal?.aborted) {
    cancel(owner);
  } else {
    signal?.addEventListener("abort", abort, { once: true });
  }
  return owner;
}

export function register(owner: Owner, stage: Stage): void {
  if (owner.left > 0) {
    owner.stage = stage;
    stage.owners.add(owner);
  }
}

export function fail(owner: Owner, error: unknown): void {
  if (owner.left <= 0) {
    return;
  }
  owner.left = 0;
  owner.cleanup?.();
  owner.fail?.(error);
}

export function release(owner: Owner): void {
  if (owner.left <= 0 || --owner.left !== 0) {
    return;
  }
  owner.cleanup?.();
  try {
    owner.complete?.();
    owner.done();
  } catch (error) {
    owner.fail?.(error);
  }
}

export function cancel(owner: Owner): void {
  if (owner.left <= 0) {
    return;
  }
  owner.left = 0;
  owner.cleanup?.();
  owner.done();
}

/** Run at a safe insertion point. Queue callbacks may themselves request new effects. */
export function enqueue(stage: Stage, owner: Owner, work: () => void): void {
  stage.queue.push(() => {
    if (owner.left <= 0) {
      return;
    }
    try {
      work();
    } catch (error) {
      fail(owner, error);
    }
  });
}
