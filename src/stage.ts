import { cancel, fail, release } from "./lifecycle.ts";
import { canvas2d, LIMIT } from "./render.ts";
import type { Painter, Renderer } from "./render.ts";
import { LEVELS, shade } from "./shade.ts";
import type { Behavior, Look, Owner, Particle, ParticleEvent, MotionPreference } from "./types.ts";

/** Device pixels per CSS px, capped at 2: a third device pixel adds fill cost no eye sees. */
const MAX_RATIO = 2;

/**
 * Dead particle objects, kept for the next burst: making 80 particles then reuses objects instead
 * of allocating them, so a page that bursts often makes no garbage for the collector. Capped at
 * `LIMIT`, the most a canvas holds anyway.
 */
export const pool: Particle[] = [];

/** Invalidate cached layout measurements on each rendered frame. */
export const clock: { frame: number } = { frame: 0 };

/**
 * Something that adds particles while the stage runs: a stream. `tick` runs once per step and
 * returns false when it is done. `owner` lets `clear()` stop it.
 */
export type Emitter = { timeline?: boolean; tick: () => boolean; owner: Owner };

/**
 * A canvas the engine draws on and its one frame loop. Overlapping bursts and streams share a
 * stage: one clear and one draw pass a frame. The page overlay is made by the first burst and
 * removed with the last particle, so an idle page holds no canvas, no observer and no loop.
 */
export type Stage = {
  ticks: number;
  owners: Set<Owner>;
  busy: boolean;
  failed?: boolean;
  persistent: boolean;
  paused: boolean;
  manual: boolean;
  closed: boolean;
  frameId?: number;
  timeScale: number;
  quality: number;
  limit: number;
  dropped: number;
  motion?: MotionPreference;
  random?: () => number;
  report?: (interval: number, update: number, render: number) => void;
  canvas: HTMLCanvasElement;
  painter: Painter;
  particles: Particle[];
  emitters: Emitter[];
  /** Size in CSS px and the device pixel ratio in use. */
  width: number;
  height: number;
  ratio: number;
  /** Set by the size watch; the next frame refits before it draws. */
  dirty: boolean;
  /** 60 Hz steps not yet run (a fraction), and the last frame's time. */
  carry: number;
  last: number;
  /** The page scroll at the last frame, for particles anchored to the page. */
  scrollX: number;
  scrollY: number;
  overlay: boolean;
  /** Where the canvas sits in the viewport, per frame (0, 0 for the overlay): for page targets. */
  left: number;
  top: number;
  /**
   * Work that adds particles, queued while the step loop runs (a child burst from a dying
   * particle) and run right after it, so the loop never sees the list change under it.
   */
  queue: (() => void)[];
  wake: () => void;
  stop: () => void;
};

/** One stage per page overlay (keyed by its document) or per caller's canvas. */
export const stages: Map<Document | HTMLCanvasElement, Stage> = new Map();

/**
 * Sizes the bitmap to the canvas's CSS box, for the overlay too, so the two always match: on iOS
 * Safari `100vh` and `innerHeight` disagree while the toolbar shows, and the old bitmap from
 * `innerHeight` under a `100vh` box came out stretched.
 * Writing a canvas size clears and reallocates it even when it is the same, so only a change
 * writes. Called on a size change only: `clientWidth` reads layout.
 */
function pixelRatio(stage: Stage, view: Window) {
  return Math.min(MAX_RATIO, view.devicePixelRatio || 1) * Math.sqrt(stage.quality);
}

function fit(stage: Stage, view: Window) {
  const { canvas } = stage;
  const ratio = pixelRatio(stage, view);
  const width = canvas.clientWidth;
  const height = canvas.clientHeight;
  const pixelWidth = Math.round(width * ratio);
  const pixelHeight = Math.round(height * ratio);
  if (canvas.width !== pixelWidth) {
    canvas.width = pixelWidth;
  }
  if (canvas.height !== pixelHeight) {
    canvas.height = pixelHeight;
  }
  stage.width = width;
  stage.height = height;
  stage.ratio = ratio;
  stage.dirty = false;
}

/** What `step` says about a particle: it lives on, it died, or it left the canvas. */
export const ALIVE = 0;
export const DEAD = 1;
export const OUT = 2;

/**
 * One 60 Hz step (so a 120 Hz screen runs the same physics as a 60 Hz one): a drag on the speed
 * and a gravity and wind added to it, so a fall reaches a steady speed of gravity / (1 - drag)
 * instead of speeding up. Returns `DEAD` once its life is over or a behavior ends it, `OUT` once
 * it left the canvas where nothing shows (40px under the bottom, 100px past a side, or 40px over
 * the top while it rises with no pull to bring it back). A particle waiting for its turn only ages.
 */
export function step(p: Particle, width: number, height: number): number {
  p.px = p.x;
  p.py = p.y;
  p.age += 1 / 60;
  if (p.age < 0) {
    return ALIVE;
  }
  if (p.age >= p.life) {
    return DEAD;
  }
  if (
    p.y > height + 40 ||
    p.x < -100 ||
    p.x > width + 100 ||
    (p.y < -40 && p.vy <= 0 && p.gravity <= 0)
  ) {
    return OUT;
  }
  if (!p.born) {
    p.born = true;
    signal(p, "birth");
  }
  const rising = p.vy < 0;
  p.vx = p.vx * p.drag + p.wind;
  p.vy = p.vy * p.drag + p.gravity;
  if (rising && p.vy >= 0) {
    signal(p, "peak");
  }
  p.sway += p.swaySpeed;
  p.x += p.vx + Math.sin(p.sway) * p.swayWidth;
  p.y += p.vy;
  p.angle += p.spin;
  p.flip += p.flipSpeed;
  p.roll += p.rollSpeed;
  for (const behavior of p.behaviors) {
    if (behavior.step?.(p, width, height) === false) {
      return DEAD;
    }
  }
  const resting = Math.abs(p.x - p.px) < 0.01 && Math.abs(p.y - p.py) < 0.01;
  if (resting && !p.resting) {
    signal(p, "rest");
  }
  p.resting = resting;
  return ALIVE;
}

/**
 * Tells every behavior of `p` that `name` happened (`land`, `arrive`, or your own), unless its
 * burst was aborted. Behaviors such as `bounce` and `attract` send it; `on()` listens.
 */
const empty: ParticleEvent = Object.freeze({});
export function signal(p: Particle, name: string, detail: ParticleEvent = empty): void {
  if (p.owner.left > 0) {
    for (const behavior of p.behaviors) {
      if (p.owner.left <= 0) {
        break;
      }
      behavior.event?.(p, name, detail);
    }
  }
}

/**
 * A behavior that acts on every particle in flight (on one canvas, or all of them), not only on
 * one burst's: a gust of wind, a pull toward the pointer. Added by `field()`.
 */
export type Field = { behavior: Behavior; canvas: HTMLCanvasElement | undefined };

/** The fields in force now. */
export const fields: Set<Field> = new Set();

/** The one look object every particle's draw reuses. */
const look: Look = { alpha: 1, scale: 1, color: "", blend: "source-over" };

/** A pooled particle must not retain an old canvas, target, closure or formation. */
export function recycle(p: Particle): void {
  for (const behavior of p.behaviors) {
    try {
      behavior.dispose?.(p);
    } catch (error) {
      fail(p.owner, error);
    }
  }
  p.state = undefined;
  p.batch = undefined as unknown as Particle["batch"];
  p.owner = inactive;
  p.behaviors = noBehaviors;
  p.shape = emptyShape;
  if (pool.length < LIMIT) {
    pool.push(p);
  }
}
const noBehaviors: Behavior[] = [];
const emptyShape = {};
const inactive: Owner = { left: 0, done: () => undefined };

function simulate(stage: Stage) {
  const { emitters, particles } = stage;
  stage.ticks++;
  for (let index = emitters.length - 1; index >= 0; index--) {
    const emitter = emitters[index]!;
    try {
      if (emitter.owner.left > 0 && emitter.tick()) {
        continue;
      }
    } catch (error) {
      fail(emitter.owner, error);
    }
    const tail = emitters.pop()!;
    if (index < emitters.length) {
      emitters[index] = tail;
    }
  }
  let kept = 0;
  for (const p of particles) {
    const { owner } = p;
    try {
      let fate = owner.left > 0 ? step(p, stage.width, stage.height) : DEAD;
      if (fate === ALIVE && p.age >= 0) {
        for (const field of fields) {
          if (
            (field.canvas === undefined || field.canvas === stage.canvas) &&
            field.behavior.step?.(p, stage.width, stage.height) === false
          ) {
            fate = DEAD;
            break;
          }
        }
      }
      if (fate === ALIVE && owner.left > 0) {
        particles[kept++] = p;
        continue;
      }
      signal(p, fate === OUT ? "out" : "death");
    } catch (error) {
      fail(owner, error);
    }
    recycle(p);
    release(owner);
  }
  particles.length = kept;
  if (stage.queue.length > 0) {
    for (const work of stage.queue.splice(0)) {
      work();
    }
  }
}

function schedule(stage: Stage) {
  if (stage.manual || stage.paused || stage.closed || stage.frameId !== undefined) {
    return;
  }
  const view = stage.canvas.ownerDocument.defaultView!;
  stage.frameId = view.requestAnimationFrame((now) => {
    stage.frameId = undefined;
    if (stage.paused || stage.closed) {
      return;
    }
    const interval = stage.last ? now - stage.last : 0;
    stage.last = now;
    advance(stage, Math.max(0, interval), true);
  });
}

/** Release the surface and all its effects, even while paused. */
export function shutdown(stage: Stage, error?: unknown): void {
  if (stage.closed) {
    return;
  }
  stage.closed = true;
  for (const owner of stage.owners) {
    if (error === undefined) {
      cancel(owner);
    } else {
      fail(owner, error);
    }
  }
  if (!stage.busy) {
    stage.stop();
  }
}

export function wake(stage: Stage): void {
  if (!stage.busy) {
    schedule(stage);
  }
}

export function advance(stage: Stage, elapsed: number, draw: boolean): void {
  if (stage.closed || stage.busy) {
    return;
  }
  stage.busy = true;
  try {
    frame(stage, stage.canvas.ownerDocument.defaultView!, elapsed, draw);
  } catch (error) {
    stage.failed = true;
    shutdown(stage, error);
    if (stage.manual) {
      throw error;
    }
  } finally {
    stage.busy = false;
    if (stage.closed) {
      stage.stop();
    } else if (stage.particles.length || stage.emitters.length || stage.queue.length) {
      schedule(stage);
    } else {
      stage.last = 0;
    }
  }
}

/**
 * One frame. First the page scroll for anchored particles; then the whole 60 Hz steps the time
 * since the last frame holds (capped at 6, 0.1s, so a tab that comes back does not fast-forward),
 * each running the streams and then every particle; then one draw of every particle, placed
 * between its last two steps. Dead particles are compacted out in order and go back to the pool;
 * queued child bursts run after each step. `fillStyle` and the blend are written only when they
 * change.
 */
function frame(stage: Stage, view: Window, elapsed: number, draw: boolean) {
  const { particles, painter, emitters } = stage;
  const started = stage.report ? performance.now() : 0;
  if (!stage.paused) {
    const simulated = stage.manual ? elapsed : Math.min(elapsed, 100);
    stage.carry += simulated * 0.06 * stage.timeScale;
  }
  if (stage.dirty || pixelRatio(stage, view) !== stage.ratio) {
    fit(stage, view);
  }
  clock.frame++;
  if (!stage.overlay) {
    const box = stage.canvas.getBoundingClientRect();
    stage.left = box.left;
    stage.top = box.top;
  }
  if (stage.overlay) {
    const dx = view.scrollX - stage.scrollX;
    const dy = view.scrollY - stage.scrollY;
    stage.scrollX += dx;
    stage.scrollY += dy;
    if (dx || dy) {
      for (const p of particles) {
        if (p.page) {
          p.x -= dx;
          p.px -= dx;
          p.y -= dy;
          p.py -= dy;
        }
      }
    }
  }
  while (stage.carry >= 1 - 1e-10 && !stage.closed) {
    stage.carry = Math.max(0, stage.carry - 1);
    simulate(stage);
  }
  if (stage.closed) {
    return;
  }
  if (!draw) {
    stage.report?.(elapsed, performance.now() - started, 0);
    return;
  }
  if (particles.length === 0 && emitters.length === 0 && stage.queue.length === 0) {
    if (stage.persistent || stage.owners.size > 0) {
      painter.begin(stage.canvas.width, stage.canvas.height);
    } else {
      shutdown(stage);
    }
    return;
  }
  const updated = stage.report ? performance.now() : 0;
  const alpha = stage.manual ? 1 : stage.carry;
  const { ratio } = stage;
  painter.begin(stage.canvas.width, stage.canvas.height, stage.ticks / 60);
  for (const p of particles) {
    // Waiting for its turn, or its burst was aborted (it is removed on the next step; until then,
    // it is not drawn, so an abort clears the screen on the very next frame).
    if (p.age < 0 || p.owner.left <= 0) {
      continue;
    }
    try {
      const left = p.life - p.age;
      look.rotation = look.skewX = look.skewY = look.blur = look.temperature = 0;
      look.scaleX = look.scaleY = look.brightness = 1;
      look.alpha = left < p.fade ? left / p.fade : 1;
      look.scale = 1;
      look.color = p.color;
      look.blend = "source-over";
      for (const behavior of p.behaviors) {
        behavior.look?.(p, look);
      }
      for (const field of fields) {
        if (field.canvas === undefined || field.canvas === stage.canvas) {
          field.behavior.look?.(p, look);
        }
      }
      if (look.alpha <= 0) {
        continue;
      }
      // The 3D tumble seen from the front: turn in the plane, then over the long axis (flip) and
      // the short one (roll). Its 2x2 part is the top left of Rz(angle) * Rx(flip) * Ry(roll); the
      // facing (z of the normal) is cos(flip) * cos(roll), and a face turned away is drawn darker.
      const k = ratio * p.scale * look.scale;
      const ca = Math.cos(p.angle + look.rotation);
      const sa = Math.sin(p.angle + look.rotation);
      const cf = Math.cos(p.flip);
      const sf = Math.sin(p.flip);
      const cr = Math.cos(p.roll);
      const sr = Math.sin(p.roll);
      if (p.shade > 0) {
        look.color = shade(look.color, Math.round((1 - Math.abs(cf * cr)) * (LEVELS - 1)), p.shade);
      }
      const a = k * (ca * cr - sa * sf * sr);
      const b = k * (sa * cr + ca * sf * sr);
      const c = -k * sa * cf;
      const d = k * ca * cf;
      const sx = look.skewX ? Math.tan(look.skewX) : 0;
      const sy = look.skewY ? Math.tan(look.skewY) : 0;
      painter.draw(
        p,
        look,
        (a + c * sy) * look.scaleX,
        (b + d * sy) * look.scaleX,
        (c + a * sx) * look.scaleY,
        (d + b * sx) * look.scaleY,
        (p.px + (p.x - p.px) * alpha) * ratio,
        (p.py + (p.y - p.py) * alpha) * ratio,
        ratio
      );
    } catch (error) {
      fail(p.owner, error);
    }
  }
  painter.end();
  stage.report?.(elapsed, updated - started, performance.now() - updated);
}

/**
 * The stage for `doc`'s overlay, or for `target`, made on first use with its size watch and frame
 * loop. Undefined when the canvas has no 2D context.
 */
export function stageOf(
  doc: Document,
  target?: HTMLCanvasElement,
  zIndex = 2_147_483_647,
  renderer: Renderer = canvas2d,
  persistent = false
): Stage | undefined {
  const key = target ?? doc;
  const kept = stages.get(key);
  if (kept) {
    if (kept.closed) {
      return undefined;
    }
    wake(kept);
    return kept;
  }
  const view = doc.defaultView;
  const canvas = target ?? doc.createElement("canvas");
  const painter = view ? renderer(canvas) : undefined;
  if (!painter || !view) {
    return undefined;
  }
  if (!target) {
    canvas.setAttribute("aria-hidden", "true");
    // Over everything, never in the way of a press. A canvas is a replaced element: `inset: 0`
    // alone keeps its 300x150 default, so it needs the 100% size (of the viewport, as it is fixed).
    canvas.style.cssText = `position:fixed;inset:0;width:100%;height:100%;pointer-events:none;z-index:${zIndex}`;
    doc.body.append(canvas);
  }
  const observer = new ResizeObserver(() => {
    stage.dirty = true;
  });
  observer.observe(canvas);
  const bounds = target?.getBoundingClientRect();
  const stage: Stage = {
    ticks: 0,
    owners: new Set(),
    busy: false,
    closed: false,
    paused: false,
    persistent,
    manual: false,
    timeScale: 1,
    quality: 1,
    limit: painter.limit,
    dropped: 0,
    canvas,
    painter,
    particles: [],
    emitters: [],
    width: 0,
    height: 0,
    ratio: 1,
    dirty: true,
    carry: 0,
    last: 0,
    scrollX: view.scrollX,
    scrollY: view.scrollY,
    overlay: !target,
    left: bounds?.left ?? 0,
    top: bounds?.top ?? 0,
    queue: [],
    wake() {
      wake(stage);
    },
    // Called after the current update releases its particle list, or immediately when idle.
    stop() {
      if (stage.frameId !== undefined) {
        view.cancelAnimationFrame(stage.frameId);
      }
      stages.delete(key);
      observer.disconnect();
      for (const particle of stage.particles) {
        recycle(particle);
      }
      stage.particles.length = stage.emitters.length = stage.queue.length = 0;
      if (stage.overlay) {
        canvas.remove();
      }
      try {
        if (!stage.failed) {
          painter.begin(canvas.width, canvas.height);
        }
      } finally {
        painter.dispose?.();
      }
    },
  };
  // A burst needs the size now (its default start, the edges); this one read lays out once.
  fit(stage, view);
  stages.set(key, stage);
  if (!persistent) {
    schedule(stage);
  }
  return stage;
}
