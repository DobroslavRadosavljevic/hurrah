import { useSyncExternalStore } from "react";

export type FrameStats = {
  running: boolean;
  frames: number;
  over: number;
  worst: number;
  ms: number;
};

/**
 * The frame gaps while bursts fly, kept outside React: only the stats bar reads them, so a fire
 * re-renders that bar and nothing else (a whole-app render was the one slow frame of every run
 * at 4x CPU slowdown). The bar updates 4 times a second, not every frame. Overlapping runs share
 * one watch.
 */
let snapshot: FrameStats | null = null;
const listeners = new Set<() => void>();
const publish = (next: FrameStats) => {
  snapshot = next;
  for (const listener of listeners) {
    listener();
  }
};

let watch: {
  pending: number;
  frames: number;
  over: number;
  worst: number;
  last: number;
  started: number;
  shown: number;
} | null = null;

export function measure(run: Promise<unknown>): void {
  if (!watch) {
    const now = performance.now();
    const current = {
      pending: 0,
      frames: 0,
      over: 0,
      worst: 0,
      last: now,
      started: now,
      shown: now,
    };
    watch = current;
    const tick = (time: number) => {
      if (watch !== current) {
        return;
      }
      const gap = time - current.last;
      current.last = time;
      current.frames++;
      current.worst = Math.max(current.worst, gap);
      if (gap > 20) {
        current.over++;
      }
      if (time - current.shown > 250) {
        current.shown = time;
        publish({
          running: true,
          frames: current.frames,
          over: current.over,
          worst: current.worst,
          ms: Math.round(time - current.started),
        });
      }
      requestAnimationFrame(tick);
    };
    requestAnimationFrame(tick);
    publish({ running: true, frames: 0, over: 0, worst: 0, ms: 0 });
  }
  const current = watch;
  current.pending++;
  void run.finally(() => {
    if (--current.pending > 0) {
      return;
    }
    watch = null;
    publish({
      running: false,
      frames: current.frames,
      over: current.over,
      worst: current.worst,
      ms: Math.round(performance.now() - current.started),
    });
  });
}

const subscribe = (listener: () => void) => {
  listeners.add(listener);
  return () => listeners.delete(listener);
};

export const useFrameStats = (): FrameStats | null =>
  useSyncExternalStore(subscribe, () => snapshot);
