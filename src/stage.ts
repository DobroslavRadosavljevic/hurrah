import { canvas2d, LIMIT } from "./render.ts";
import type { Painter, Renderer } from "./render.ts";
import { LEVELS, shade } from "./shade.ts";
import type { Behavior, Look, Owner, Particle } from "./types.ts";

/** Device pixels per CSS px, capped at 2: a third device pixel adds fill cost no eye sees. */
const MAX_RATIO = 2;

/**
 * Dead particle objects, kept for the next burst: making 80 particles then reuses objects instead
 * of allocating them, so a page that bursts often makes no garbage for the collector. Capped at
 * `LIMIT`, the most a canvas holds anyway.
 */
export const pool: Particle[] = [];

/**
 * Counts frames on every stage, and 60 Hz steps (`step`: the engine's time, 60 a second). Behaviors that measure the page (an element's box) keep the
 * frame they measured in and measure again only in a new one: one layout read per frame at most.
 */
export const clock: { frame: number; step: number } = { frame: 0, step: 0 };

/**
 * Something that adds particles while the stage runs: a stream. `tick` runs once per step and
 * returns false when it is done. `owner` lets `clear()` stop it.
 */
export type Emitter = { tick: () => boolean; owner: Owner };

/**
 * A canvas the engine draws on and its one frame loop. Overlapping bursts and streams share a
 * stage: one clear and one draw pass a frame. The page overlay is made by the first burst and
 * removed with the last particle, so an idle page holds no canvas, no observer and no loop.
 */
export type Stage = {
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
function fit(stage: Stage, view: Window) {
  const { canvas } = stage;
  const ratio = Math.min(MAX_RATIO, view.devicePixelRatio || 1);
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
  p.vx = p.vx * p.drag + p.wind;
  p.vy = p.vy * p.drag + p.gravity;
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
  return ALIVE;
}

/**
 * Tells every behavior of `p` that `name` happened (`land`, `arrive`, or your own), unless its
 * burst was aborted. Behaviors such as `bounce` and `attract` send it; `on()` listens.
 */
export function signal(p: Particle, name: string): void {
  if (p.owner.left > 0) {
    for (const behavior of p.behaviors) {
      behavior.event?.(p, name);
    }
  }
}

/** Ends one particle's (or a stream's) hold on its owner; the promise settles at the last. */
export function release(owner: Owner): void {
  if (--owner.left === 0) {
    owner.done();
  }
}

/** Settles an owner at once (abort, `clear()`); its particles drop on the next step. */
export function cancel(owner: Owner): void {
  if (owner.left > 0) {
    owner.left = 0;
    owner.done();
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

/**
 * One frame. First the page scroll for anchored particles; then the whole 60 Hz steps the time
 * since the last frame holds (capped at 6, 0.1s, so a tab that comes back does not fast-forward),
 * each running the streams and then every particle; then one draw of every particle, placed
 * between its last two steps. Dead particles are compacted out in order and go back to the pool;
 * queued child bursts run after each step. `fillStyle` and the blend are written only when they
 * change.
 */
function frame(stage: Stage, view: Window, now: number) {
  const { particles, painter, emitters } = stage;
  stage.carry += stage.last ? Math.min((now - stage.last) * 0.06, 6) : 0;
  stage.last = now;
  if (stage.dirty || Math.min(MAX_RATIO, view.devicePixelRatio || 1) !== stage.ratio) {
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
  for (; stage.carry >= 1; stage.carry--) {
    clock.step++;
    for (let index = emitters.length - 1; index >= 0; index--) {
      if (!emitters[index]!.tick()) {
        const tail = emitters.pop()!;
        if (index < emitters.length) {
          emitters[index] = tail;
        }
      }
    }
    // Compacted in place, in order: the draw order (oldest under newest, by depth) never jumps.
    // Swap-removing moved the last particle into the hole, and overlapping ones flipped.
    let kept = 0;
    for (const p of particles) {
      let fate = p.owner.left > 0 ? step(p, stage.width, stage.height) : DEAD;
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
      if (fate === ALIVE) {
        particles[kept++] = p;
        continue;
      }
      signal(p, fate === OUT ? "out" : "death");
      release(p.owner);
      if (pool.length < LIMIT) {
        pool.push(p);
      }
    }
    particles.length = kept;
    if (stage.queue.length > 0) {
      for (const work of stage.queue.splice(0)) {
        work();
      }
    }
  }
  if (particles.length === 0 && emitters.length === 0 && stage.queue.length === 0) {
    painter.begin(stage.canvas.width, stage.canvas.height);
    stage.stop();
    return;
  }
  const alpha = stage.carry;
  const { ratio } = stage;
  painter.begin(stage.canvas.width, stage.canvas.height);
  for (const p of particles) {
    // Waiting for its turn, or its burst was aborted (it is removed on the next step; until then,
    // it is not drawn, so an abort clears the screen on the very next frame).
    if (p.age < 0 || p.owner.left <= 0) {
      continue;
    }
    const left = p.life - p.age;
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
    const ca = Math.cos(p.angle);
    const sa = Math.sin(p.angle);
    const cf = Math.cos(p.flip);
    const sf = Math.sin(p.flip);
    const cr = Math.cos(p.roll);
    const sr = Math.sin(p.roll);
    if (p.shade > 0) {
      look.color = shade(look.color, Math.round((1 - Math.abs(cf * cr)) * (LEVELS - 1)), p.shade);
    }
    painter.draw(
      p,
      look,
      k * (ca * cr - sa * sf * sr),
      k * (sa * cr + ca * sf * sr),
      -k * sa * cf,
      k * ca * cf,
      (p.px + (p.x - p.px) * alpha) * ratio,
      (p.py + (p.y - p.py) * alpha) * ratio,
      ratio
    );
  }
  painter.end();
  view.requestAnimationFrame((time) => {
    frame(stage, view, time);
  });
}

/**
 * The stage for `doc`'s overlay, or for `target`, made on first use with its size watch and frame
 * loop. Undefined when the canvas has no 2D context.
 */
export function stageOf(
  doc: Document,
  target?: HTMLCanvasElement,
  zIndex = 2_147_483_647,
  renderer: Renderer = canvas2d
): Stage | undefined {
  const key = target ?? doc;
  const kept = stages.get(key);
  if (kept) {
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
  const stage: Stage = {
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
    left: 0,
    top: 0,
    queue: [],
    // Only a frame calls this, when its stage is empty, so no frame of this stage is still queued
    // and a new stage for the same key is never removed by an old one.
    stop() {
      stages.delete(key);
      observer.disconnect();
      if (!target) {
        canvas.remove();
      }
    },
  };
  // A burst needs the size now (its default start, the edges); this one read lays out once.
  fit(stage, view);
  stages.set(key, stage);
  view.requestAnimationFrame((time) => {
    frame(stage, view, time);
  });
  return stage;
}
