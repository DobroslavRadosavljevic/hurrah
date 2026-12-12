import { burst } from "./burst.ts";
import { field } from "./field.ts";
import { cancel } from "./lifecycle.ts";
import type { Renderer } from "./render.ts";
import { sequence } from "./sequence.ts";
import type { Beat, SequenceOptions } from "./sequence.ts";
import { seeded } from "./spawn.ts";
import { advance, recycle, shutdown, stageOf, stages, wake } from "./stage.ts";
import type { Stage } from "./stage.ts";
import { stream } from "./stream.ts";
import type {
  Behavior,
  BurstOptions,
  MotionPreference,
  Particle,
  Stream,
  StreamOptions,
} from "./types.ts";
import { nonnegative, validate } from "./validate.ts";

export interface SceneOptions {
  canvas?: HTMLCanvasElement;
  manual?: boolean;
  renderer?: Renderer;
  seed?: number;
  quality?: "auto" | number;
  targetFPS?: number;
  maxParticles?: number;
  reducedMotion?: MotionPreference;
  timeScale?: number;
  zIndex?: number;
  onError?: (error: unknown) => void;
}

export type SceneStats = {
  particles: number;
  streams: number;
  fps: number;
  updateMs: number;
  renderMs: number;
  drawCalls: number;
  droppedParticles: number;
  atlasUsage: number;
  quality: number;
  ticks: number;
};

export interface Scene {
  readonly canvas: HTMLCanvasElement;
  readonly paused: boolean;
  readonly destroyed: boolean;
  timeScale: number;
  burst(options?: BurstOptions): Promise<void>;
  stream(options?: StreamOptions): Stream;
  sequence(beats: readonly Beat[], options?: SequenceOptions): Promise<void>;
  field(behavior: Behavior): () => void;
  inspect(): readonly Particle[];
  stats(): SceneStats;
  pause(): void;
  resume(): void;
  step(ms: number): void;
  render(): void;
  clear(): void;
  destroy(): void;
}

function overlay(zIndex: number) {
  const canvas = document.createElement("canvas");
  canvas.style.cssText = `position:fixed;inset:0;width:100%;height:100%;pointer-events:none;z-index:${zIndex}`;
  canvas.setAttribute("aria-hidden", "true");
  document.body.append(canvas);
  return canvas;
}

function speed(value: number) {
  if (!Number.isFinite(value) || value < 0 || value > 100) {
    throw new RangeError("timeScale must be between 0 and 100");
  }
  return value;
}

/** One scene owns one surface. Omit canvas to create a private page overlay. */
export function createScene(options: SceneOptions = {}): Scene {
  if (typeof document === "undefined" && !options.canvas) {
    throw new Error("createScene requires a browser canvas");
  }
  const { manual = false, quality = 1, targetFPS = 60, maxParticles, renderer } = options;
  const scale = speed(options.timeScale ?? 1);
  if (options.seed !== undefined && !Number.isFinite(options.seed)) {
    throw new RangeError("Invalid seed");
  }
  if (!Number.isFinite(targetFPS) || targetFPS <= 0) {
    throw new RangeError("Invalid targetFPS");
  }
  if (maxParticles !== undefined && (!Number.isSafeInteger(maxParticles) || maxParticles < 1)) {
    throw new RangeError("Invalid maxParticles");
  }
  if (quality !== "auto" && (!Number.isFinite(quality) || quality <= 0 || quality > 1)) {
    throw new RangeError("quality must be 'auto' or a fraction above zero and at most one");
  }
  const canvas = options.canvas ?? overlay(options.zIndex ?? 2_147_483_647);
  if (stages.has(canvas)) {
    throw new Error("This canvas already has an active effect or scene");
  }
  let opened: Stage | undefined;
  try {
    opened = stageOf(canvas.ownerDocument, canvas, undefined, renderer, true);
  } finally {
    if (!opened && !options.canvas) {
      canvas.remove();
    }
  }
  if (!opened) {
    throw new Error("Cannot initialize the requested canvas renderer");
  }
  const stage = opened;
  stage.overlay = !options.canvas;
  stage.motion = options.reducedMotion;
  stage.manual = manual;
  stage.timeScale = scale;
  stage.quality = quality === "auto" ? 1 : quality;
  stage.limit = Math.min(maxParticles ?? stage.limit, stage.limit);
  if (options.seed !== undefined) {
    stage.random = seeded(options.seed);
  }
  let fps = 0;
  let renderMs = 0;
  let updateMs = 0;
  let elapsed = 0;
  let frames = 0;
  stage.report = (interval, update, render) => {
    if (!manual && interval > 0) {
      elapsed += interval;
      frames++;
      if (elapsed >= 500) {
        fps = (1000 * frames) / elapsed;
        frames = elapsed = 0;
        if (quality === "auto") {
          if (fps < targetFPS * 0.85) {
            stage.quality = Math.max(0.25, stage.quality - 0.1);
          } else if (fps >= targetFPS * 0.97) {
            stage.quality = Math.min(1, stage.quality + 0.05);
          }
        }
      }
    }
    if (!manual || interval > 0) {
      updateMs = update;
    }
    if (!manual || interval === 0) {
      renderMs = render;
    }
  };
  const assertOpen = () => {
    if (stage.closed) {
      throw new Error("Scene has been destroyed");
    }
  };
  const removeFields = new Set<() => void>();
  const { stop } = stage;
  stage.stop = () => {
    for (const remove of removeFields) {
      remove();
    }
    stop();
  };
  const bind = <T extends { onError?: (error: unknown) => void }>(settings: T) => {
    assertOpen();
    return { onError: options.onError, ...settings, canvas };
  };
  return {
    canvas,
    get destroyed() {
      return stage.closed;
    },
    get paused() {
      return stage.paused;
    },
    get timeScale() {
      return stage.timeScale;
    },
    set timeScale(value) {
      assertOpen();
      stage.timeScale = speed(value);
    },
    async burst(settings = {}) {
      await burst(bind(settings));
    },
    stream(settings = {}) {
      return stream(bind(settings));
    },
    async sequence(beats, settings = {}) {
      await sequence(beats, bind(settings));
    },
    field(behavior) {
      assertOpen();
      const unregister = field(behavior, { canvas });
      const remove = () => {
        unregister();
        removeFields.delete(remove);
      };
      removeFields.add(remove);
      return remove;
    },
    inspect() {
      return stage.particles;
    },
    stats() {
      return {
        particles: stage.particles.length,
        streams: stage.emitters.filter((e) => !e.timeline).length,
        fps,
        updateMs,
        renderMs,
        drawCalls: stage.painter.drawCalls ?? 0,
        atlasUsage: stage.painter.atlasUsage ?? 0,
        droppedParticles: stage.dropped,
        quality: stage.quality,
        ticks: stage.ticks,
      };
    },
    pause() {
      assertOpen();
      stage.paused = true;
      stage.last = 0;
    },
    resume() {
      assertOpen();
      stage.paused = false;
      wake(stage);
    },
    step(ms) {
      assertOpen();
      if (!manual) {
        throw new Error("step requires manual: true");
      }
      nonnegative("step", ms);
      if (ms * stage.timeScale > 3_600_000) {
        throw new RangeError("Advance at most one simulated hour per step");
      }
      advance(stage, ms, false);
    },
    render() {
      assertOpen();
      advance(stage, 0, true);
    },
    clear() {
      if (stage.closed) {
        return;
      }
      for (const owner of stage.owners) {
        cancel(owner);
      }
      if (stage.busy) {
        return;
      }
      for (const particle of stage.particles) {
        recycle(particle);
      }
      stage.particles.length = stage.emitters.length = stage.queue.length = 0;
      stage.last = stage.carry = 0;
      stage.painter.begin(canvas.width, canvas.height);
    },
    destroy() {
      shutdown(stage);
    },
  };
}

export type LiveOptions = Pick<
  BurstOptions,
  "gravity" | "wind" | "drag" | "scale" | "spin" | "sway" | "speed"
>;
export interface Effect {
  readonly finished: Promise<void>;
  timeScale: number;
  play(overrides?: BurstOptions): Promise<void>;
  pause(): void;
  resume(): void;
  restart(): Promise<void>;
  cancel(): void;
  update(options: LiveOptions): void;
}

/** An independently controllable burst. Each play replaces this controller's previous run. */
export function createEffect(defaults: BurstOptions = {}): Effect {
  let settings = { ...defaults };
  let overrides: BurstOptions = {};
  let scene: Scene | undefined;
  let finished = Promise.resolve();
  let timeScale = 1;
  const cancelRun = () => {
    scene?.destroy();
    scene = undefined;
  };
  const run = async (next: BurstOptions) => {
    cancelRun();
    overrides = next;
    const config = { ...settings, ...overrides };
    if (typeof window === "undefined" || config.signal?.aborted) {
      return;
    }
    const current = createScene({
      canvas: config.canvas,
      renderer: config.renderer,
      zIndex: config.zIndex,
      timeScale,
    });
    scene = current;
    try {
      await current.burst(config);
    } finally {
      if (scene === current) {
        cancelRun();
      }
    }
  };
  // Return the same promise exposed by finished so either path handles a rejection.
  // oxlint-disable-next-line typescript/promise-function-async -- async would wrap finished in a second promise.
  const play: Effect["play"] = (next = {}) => {
    finished = run(next);
    return finished;
  };
  const stopped = new WeakMap<
    Particle,
    { generation?: number; spin?: number; sway?: number; vx?: number; vy?: number }
  >();

  return {
    get finished() {
      return finished;
    },
    get timeScale() {
      return timeScale;
    },
    set timeScale(value) {
      timeScale = speed(value);
      if (scene) {
        scene.timeScale = timeScale;
      }
    },
    play,
    pause() {
      scene?.pause();
    },
    resume() {
      scene?.resume();
    },
    // oxlint-disable-next-line typescript/promise-function-async -- preserve the same promise as play.
    restart: () => play(overrides),
    cancel: cancelRun,
    update(changes) {
      validate(changes);
      const before = { ...settings, ...overrides };
      settings = { ...settings, ...changes };
      overrides = { ...overrides, ...changes };
      for (const p of scene?.inspect() ?? []) {
        if (changes.gravity !== undefined) {
          p.gravity = changes.gravity * 0.22;
        }
        if (changes.wind !== undefined) {
          p.wind = changes.wind;
        }
        if (changes.drag !== undefined) {
          p.drag = changes.drag;
        }
        if (changes.scale !== undefined) {
          p.scale = changes.scale;
        }
        if (
          changes.spin === undefined &&
          changes.sway === undefined &&
          changes.speed === undefined
        ) {
          continue;
        }
        let saved = stopped.get(p);
        if (!saved || saved.generation !== p.generation) {
          saved = { generation: p.generation };
          stopped.set(p, saved);
        }
        if (changes.spin !== undefined) {
          saved.spin = before.spin === 0 ? (saved.spin ?? 0) : p.spin / (before.spin ?? 1);
          p.spin = saved.spin * changes.spin;
        }
        if (changes.sway !== undefined) {
          saved.sway = before.sway === 0 ? (saved.sway ?? 0) : p.swayWidth / (before.sway ?? 1);
          p.swayWidth = saved.sway * changes.sway;
        }
        if (changes.speed !== undefined) {
          if (before.speed !== 0) {
            saved.vx = p.vx / (before.speed ?? 1);
            saved.vy = p.vy / (before.speed ?? 1);
          }
          p.vx = (saved.vx ?? p.vx) * changes.speed;
          p.vy = (saved.vy ?? p.vy) * changes.speed;
        }
      }
    },
  };
}
