import { confettiShapes } from "./shapes/confetti.ts";
import { stageOf, stages } from "./stage.ts";
import type { Area, BurstOptions, Owner, Particle, Range } from "./types.ts";

/** A bright palette that reads on light and dark pages. */
export const COLORS: readonly string[] = ["#ff5e7e", "#ffb020", "#ffe14d", "#3ddc97", "#38bdf8", "#8b5cf6", "#f472b6"];

/** Short local names, so the minifier can shorten every call to one letter. */
const random = Math.random;
const TAU = Math.PI * 2;

/** What each number option is when a burst does not set it. */
export const DEFAULTS: Readonly<{
  count: number;
  angle: number;
  spread: number;
  speed: number;
  scale: number;
  duration: number;
  gravity: number;
  drag: number;
  wind: number;
  sway: number;
  spin: number;
  flip: number;
  emit: number;
  fade: number;
}> = {
  count: 80,
  angle: 90,
  spread: 70,
  speed: 1,
  scale: 1,
  duration: 3400,
  gravity: 1,
  drag: 0.94,
  wind: 0,
  sway: 1,
  spin: 1,
  flip: 1,
  emit: 0.07,
  fade: 0.6,
};

/** A number from a fixed value or a `[min, max]` range. */
const pick = (range: Range): number =>
  typeof range === "number" ? range : range[0] + random() * (range[1] - range[0]);

/**
 * Colors the canvas cannot parse (`var()`, `color-mix()`, `currentColor`) are read once per burst
 * on a hidden span where it starts, so a burst from a dark card gets the dark tokens. Never on the
 * element itself: a button mid color transition would hand back its own text color.
 */
function resolve(colors: readonly string[], host: Element): readonly string[] {
  if (!colors.some((color) => /var\(|mix\(|currentcolor/i.test(color))) return colors;
  const probe = host.ownerDocument.createElement("span");
  probe.hidden = true;
  (host.closest(":not(svg *)") ?? host.ownerDocument.body).append(probe);
  const style = getComputedStyle(probe);
  const out = colors.map((color) => {
    probe.style.color = color;
    return style.color;
  });
  probe.remove();
  return out;
}

/**
 * Shoots a burst of particles and resolves when the last one is gone (about 3.4s by default).
 * Call it from any handler; no setup, no provider:
 * ```ts
 * button.onclick = (event) => burst({ from: event.currentTarget });
 * ```
 * The physics is a drag and a gravity per 60 Hz step (the canvas-confetti model): the fall reaches
 * a steady speed of gravity / (1 - drag) instead of speeding up, and a sway and a flip make paper.
 * Server-safe: with no `window` it resolves at once and draws nothing.
 * @see https://github.com/catdad/canvas-confetti (the step model)
 */
export function burst(options: BurstOptions = {}): Promise<void> {
  if (typeof window === "undefined") return Promise.resolve();
  const { from, canvas, signal } = options;
  const element = from instanceof Element ? from : undefined;
  const doc = element?.ownerDocument ?? canvas?.ownerDocument ?? document;
  const stage = signal?.aborted ? undefined : stageOf(doc, canvas, options.zIndex);
  if (!stage) return Promise.resolve();

  let area: Area;
  if (element) {
    const box = element.getBoundingClientRect();
    const frame = canvas?.getBoundingClientRect();
    area = {
      x: box.left + box.width / 2 - (frame?.left ?? 0),
      y: box.top + box.height / 2 - (frame?.top ?? 0),
    };
  } else {
    area = (from as Area | undefined) ?? { x: stage.width / 2, y: stage.height / 2 };
  }

  const host = element ?? canvas ?? doc.body;
  const shapes = options.shapes ?? confettiShapes;
  const palette = resolve(options.colors ?? COLORS, host);
  const palettes = shapes.map((shape) => (shape.colors ? resolve(shape.colors, host) : palette));
  const total = shapes.reduce((sum, shape) => sum + (shape.weight ?? 1), 0);

  const count = Math.max(0, Math.round(options.count ?? DEFAULTS.count));
  const center = ((options.angle ?? DEFAULTS.angle) * Math.PI) / 180;
  const half = ((options.spread ?? DEFAULTS.spread) * Math.PI) / 360;
  const speed = options.speed ?? DEFAULTS.speed;
  const scale = options.scale ?? DEFAULTS.scale;
  const duration = (options.duration ?? DEFAULTS.duration) / 1000;
  const gravity = 0.22 * (options.gravity ?? DEFAULTS.gravity);
  const drag = options.drag ?? DEFAULTS.drag;
  const wind = options.wind ?? DEFAULTS.wind;
  const sway = (options.sway ?? DEFAULTS.sway) * scale;
  const spin = 0.12 * (options.spin ?? DEFAULTS.spin);
  const flip = options.flip ?? DEFAULTS.flip;
  const emit = options.emit ?? DEFAULTS.emit;
  const fade = options.fade ?? DEFAULTS.fade;
  const width = area.width ?? 0;
  const height = area.height ?? 0;

  if (count === 0 || total <= 0) return Promise.resolve();
  return new Promise((done) => {
    const owner: Owner = { left: count, done };
    for (let index = 0; index < count; index++) {
      // A weighted pick of the shape; colors go in turn, so no two neighbors match.
      let roll = random() * total;
      let which = 0;
      while (which < shapes.length - 1 && (roll -= shapes[which]!.weight ?? 1) >= 0) which++;
      const shape = shapes[which]!;
      const colors = palettes[which]!;
      const direction = center + (random() * 2 - 1) * half;
      const velocity = (11 + random() * 9) * speed;
      const life = duration * (0.7 + random() * 0.3);
      const w = pick(shape.size ?? 8);
      // Points jitter 4px each way, so a burst from one pixel still reads as a puff.
      const x = area.x + (width ? random() * width : (random() * 2 - 1) * 4);
      const y = area.y + (height ? random() * height : (random() * 2 - 1) * 4);
      const particle: Particle = {
        x,
        y,
        px: x,
        py: y,
        // Screen y grows down, so "up" (90°) is a negative y speed.
        vx: Math.cos(direction) * velocity,
        vy: -Math.sin(direction) * velocity,
        angle: shape.spin === false ? 0 : random() * TAU,
        spin: shape.spin === false ? 0 : (random() * 2 - 1) * spin,
        flip: shape.flip === false ? 0 : random() * Math.PI,
        flipSpeed: shape.flip === false ? 0 : (0.06 + random() * 0.1) * flip,
        sway: random() * TAU,
        swaySpeed: 0.05 + random() * 0.06,
        swayWidth: (0.4 + random() * 0.7) * sway,
        age: -random() * emit,
        life,
        fade: Math.min(fade, life * 0.4),
        w,
        h: w * pick(shape.aspect ?? 1),
        color: colors[index % colors.length] ?? "#888",
        scale,
        drag,
        gravity,
        wind,
        shape,
        owner,
      };
      stage.particles.push(particle);
    }
    // An aborted burst settles now; the next frame drops its particles (`left` is 0).
    signal?.addEventListener("abort", () => owner.left > 0 && ((owner.left = 0), done()), {
      once: true,
    });
  });
}

/** Removes every particle on every stage at once and resolves their bursts. */
export function clear(): void {
  for (const stage of stages.values()) {
    for (const { owner } of stage.particles) owner.left > 0 && ((owner.left = 0), owner.done());
  }
}
