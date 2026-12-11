import type { Owner, Particle } from "./types.ts";

/** Device pixels per CSS px, capped at 2: a third device pixel adds fill cost no eye sees. */
const MAX_RATIO = 2;

/**
 * A canvas the engine draws on and its one frame loop. Overlapping bursts share a stage: one
 * clear and one draw pass a frame. The page overlay is made by the first burst and removed with
 * the last particle, so an idle page holds no canvas, no listener and no frame loop.
 */
export type Stage = {
  canvas: HTMLCanvasElement;
  context: CanvasRenderingContext2D;
  particles: Particle[];
  /** Size in CSS px and the device pixel ratio in use. */
  width: number;
  height: number;
  ratio: number;
  /** Set by a resize; the next frame refits before it draws. */
  dirty: boolean;
  /** 60 Hz steps not yet run (a fraction), and the last frame's time. */
  carry: number;
  last: number;
  stop: () => void;
};

/** One stage per page overlay (keyed by its document) or per caller's canvas. */
export const stages: Map<Document | HTMLCanvasElement, Stage> = new Map<Document | HTMLCanvasElement, Stage>();

/**
 * Sizes the bitmap to the CSS box. Writing a canvas size clears and reallocates it even when it
 * is the same, so only a real change writes.
 */
function fit(stage: Stage, overlay: boolean) {
  const view = stage.canvas.ownerDocument.defaultView ?? window;
  const ratio = Math.min(MAX_RATIO, view.devicePixelRatio || 1);
  const width = overlay ? view.innerWidth : stage.canvas.clientWidth;
  const height = overlay ? view.innerHeight : stage.canvas.clientHeight;
  const pixelWidth = Math.round(width * ratio);
  const pixelHeight = Math.round(height * ratio);
  if (stage.canvas.width !== pixelWidth) stage.canvas.width = pixelWidth;
  if (stage.canvas.height !== pixelHeight) stage.canvas.height = pixelHeight;
  stage.width = width;
  stage.height = height;
  stage.ratio = ratio;
  stage.dirty = false;
}

/**
 * One 60 Hz step (so a 120 Hz screen runs the same physics as a 60 Hz one); false once the particle's life is over or it left the canvas (40px under the
 * bottom, 100px past a side: nothing there shows). A particle waiting for its turn only ages.
 */
export function step(p: Particle, width: number, height: number): boolean {
  p.px = p.x;
  p.py = p.y;
  p.age += 1 / 60;
  if (p.age < 0) return true;
  if (p.age >= p.life || p.y > height + 40 || p.x < -100 || p.x > width + 100) return false;
  p.vx = p.vx * p.drag + p.wind;
  p.vy = p.vy * p.drag + p.gravity;
  p.sway += p.swaySpeed;
  p.x += p.vx + Math.sin(p.sway) * p.swayWidth;
  p.y += p.vy;
  p.angle += p.spin;
  p.flip += p.flipSpeed;
  return true;
}

/** Ends a particle's part in its burst; the burst's promise settles with its last particle. */
function release(owner: Owner): void {
  if (--owner.left === 0) owner.done();
}

/** True while `p` should stay: alive, on the canvas, and its burst not aborted. */
const keep = (p: Particle, width: number, height: number) => p.owner.left > 0 && step(p, width, height);

/**
 * One frame: the whole 60 Hz steps the time since the last frame holds (capped at 0.1s, so a tab
 * that comes back does not fast-forward), then one draw of every particle placed between its last
 * two steps. Dead particles are swap-removed: order does not matter and `splice` would shift.
 */
function frame(stage: Stage, overlay: boolean, now: number) {
  const view = stage.canvas.ownerDocument.defaultView ?? window;
  const { particles, context } = stage;
  stage.carry += stage.last ? Math.min((now - stage.last) * 0.06, 6) : 0;
  stage.last = now;
  if (stage.dirty || Math.min(MAX_RATIO, view.devicePixelRatio || 1) !== stage.ratio) {
    fit(stage, overlay);
  }
  for (; stage.carry >= 1; stage.carry--) {
    for (let index = particles.length - 1; index >= 0; index--) {
      const p = particles[index]!;
      if (!keep(p, stage.width, stage.height)) {
        const tail = particles.pop()!;
        if (index < particles.length) particles[index] = tail;
        release(p.owner);
      }
    }
  }
  context.setTransform(1, 0, 0, 1, 0, 0);
  context.clearRect(0, 0, stage.canvas.width, stage.canvas.height);
  if (particles.length === 0) {
    stage.stop();
    return;
  }
  const alpha = stage.carry;
  const ratio = stage.ratio;
  for (const p of particles) {
    if (p.age < 0) continue;
    const left = p.life - p.age;
    context.globalAlpha = left < p.fade ? left / p.fade : 1;
    context.fillStyle = p.color;
    const k = ratio * p.scale;
    const cos = Math.cos(p.angle) * k;
    const sin = Math.sin(p.angle) * k;
    const flip = Math.cos(p.flip);
    context.setTransform(
      cos,
      sin,
      -sin * flip,
      cos * flip,
      (p.px + (p.x - p.px) * alpha) * ratio,
      (p.py + (p.y - p.py) * alpha) * ratio,
    );
    p.shape.draw(context, p);
  }
  context.globalAlpha = 1;
  view.requestAnimationFrame((time) => frame(stage, overlay, time));
}

/**
 * The stage for `doc`'s overlay, or for `target`, made on first use with its size watch and frame
 * loop. Undefined when the canvas has no 2D context.
 */
export function stageOf(
  doc: Document,
  target?: HTMLCanvasElement,
  zIndex = 2147483647,
): Stage | undefined {
  const key = target ?? doc;
  const kept = stages.get(key);
  if (kept) return kept;
  const overlay = !target;
  const canvas = target ?? doc.createElement("canvas");
  const context = canvas.getContext("2d");
  if (!context) return;
  const view = doc.defaultView ?? window;
  const resize = () => {
    stage.dirty = true;
  };
  let observer: ResizeObserver | undefined;
  if (overlay) {
    canvas.setAttribute("aria-hidden", "true");
    // Over everything, never in the way of a press. Fixed to the viewport, not the page.
    canvas.style.cssText = `position:fixed;inset:0;width:100vw;height:100vh;pointer-events:none;z-index:${zIndex}`;
    doc.body.append(canvas);
    view.addEventListener("resize", resize);
  } else {
    observer = new ResizeObserver(resize);
    observer.observe(canvas);
  }
  const stage: Stage = {
    canvas,
    context,
    particles: [],
    width: 0,
    height: 0,
    ratio: 1,
    dirty: true,
    carry: 0,
    last: 0,
    // Only a frame calls this, when its stage is empty, so no frame of this stage is still queued
    // and a new stage for the same key is never removed by an old one.
    stop() {
      stages.delete(key);
      observer?.disconnect();
      view.removeEventListener("resize", resize);
      if (overlay) canvas.remove();
    },
  };
  fit(stage, overlay);
  stages.set(key, stage);
  view.requestAnimationFrame((time) => frame(stage, overlay, time));
  return stage;
}
