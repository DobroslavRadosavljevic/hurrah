import { resolveColors } from "./colors.ts";
import { confettiShapes } from "./shapes/confetti.ts";
import { LIMIT, stageOf, type Stage } from "./stage.ts";
import type { Area, Behavior, EmitOptions, Owner, Particle, Physics, Range, Shape } from "./types.ts";

/** A bright palette that reads on light and dark pages. */
export const COLORS: readonly string[] = ["#ff5e7e", "#ffb020", "#ffe14d", "#3ddc97", "#38bdf8", "#8b5cf6", "#f472b6"];

/** What each number option is when nothing sets it. */
export const DEFAULTS: Readonly<
  Physics & { count: number; angle: number; spread: number; scale: number; duration: number; emit: number; fade: number; rate: number }
> = {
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
  rate: 60,
};

/** Short local names, so the minifier shortens every call to one letter. */
const random = Math.random;
const TAU = Math.PI * 2;

/** A number from a fixed value or a `[min, max]` range. */
const pick = (range: Range): number => (typeof range === "number" ? range : range[0] + random() * (range[1] - range[0]));

/** One shape of a batch with everything resolved once: its colors, physics and behaviors. */
type Kind = { shape: Shape; colors: readonly string[]; physics: Physics; behaviors: readonly Behavior[] };

/**
 * Everything a burst or a stream needs to make particles, worked out once: the stage, the start
 * area, each shape's colors, physics and behaviors, and the owner whose promise settles when the
 * last particle is gone. `make` then only rolls dice.
 */
export type Batch = {
  stage: Stage;
  area: Area;
  page: boolean;
  kinds: readonly Kind[];
  total: number;
  center: number;
  half: number;
  even: boolean;
  scale: number;
  duration: number;
  fade: number;
  owner: Owner;
  /** Particles made so far: colors go in turn and an even spread takes the next slot. */
  made: number;
};

/** Resolves `options` into a batch, or undefined where nothing can draw (a server, no canvas). */
export function prepare(options: EmitOptions, owner: Owner): Batch | undefined {
  if (typeof window === "undefined" || options.signal?.aborted) return;
  const { from, canvas } = options;
  const element = from instanceof Element ? from : undefined;
  const doc = element?.ownerDocument ?? canvas?.ownerDocument ?? document;
  const stage = stageOf(doc, canvas, options.zIndex);
  if (!stage) return;

  let area: Area;
  if (element) {
    const box = element.getBoundingClientRect();
    const frame = canvas?.getBoundingClientRect();
    area = { x: box.left + box.width / 2 - (frame?.left ?? 0), y: box.top + box.height / 2 - (frame?.top ?? 0) };
  } else {
    area = (from as Area | undefined) ?? { x: stage.width / 2, y: stage.height / 2 };
  }

  const host = element ?? canvas ?? doc.body;
  const palette = resolveColors(options.colors ?? COLORS, host);
  const base: Physics = {
    speed: options.speed ?? DEFAULTS.speed,
    gravity: options.gravity ?? DEFAULTS.gravity,
    drag: options.drag ?? DEFAULTS.drag,
    wind: options.wind ?? DEFAULTS.wind,
    sway: options.sway ?? DEFAULTS.sway,
    spin: options.spin ?? DEFAULTS.spin,
    flip: options.flip ?? DEFAULTS.flip,
  };
  const behaviors = options.behaviors ?? [];
  const kinds = (options.shapes ?? confettiShapes).map((shape) => ({
    shape,
    colors: shape.colors ? resolveColors(shape.colors, host) : palette,
    physics: shape.physics ? { ...base, ...shape.physics } : base,
    behaviors: shape.behaviors ? [...behaviors, ...shape.behaviors] : behaviors,
  }));
  return {
    stage,
    area,
    page: options.anchor === "page" && stage.overlay,
    kinds,
    total: kinds.reduce((sum, kind) => sum + (kind.shape.weight ?? 1), 0),
    center: ((options.angle ?? DEFAULTS.angle) * Math.PI) / 180,
    half: ((options.spread ?? DEFAULTS.spread) * Math.PI) / 360,
    even: options.even ?? false,
    scale: options.scale ?? DEFAULTS.scale,
    duration: (options.duration ?? DEFAULTS.duration) / 1000,
    fade: options.fade ?? DEFAULTS.fade,
    owner,
    made: 0,
  };
}

/**
 * Makes up to `count` particles of `batch` and returns how many it made (fewer when the canvas is
 * at `LIMIT`). Each waits up to `delay` seconds before it leaves. With `slots` (a burst's count),
 * an even spread puts particle i at (i + 0.5) / slots of the fan: a clean ring. A stream does not
 * know its count, so it steps by the golden ratio, which fills the fan evenly at any count.
 */
export function make(batch: Batch, count: number, delay: number, slots?: number): number {
  const { stage, area, kinds, owner } = batch;
  const room = Math.max(0, Math.min(count, LIMIT - stage.particles.length));
  for (let made = 0; made < room; made++) {
    const index = batch.made++;
    let roll = random() * batch.total;
    let which = 0;
    while (which < kinds.length - 1 && (roll -= kinds[which]!.shape.weight ?? 1) >= 0) which++;
    const { shape, colors, physics, behaviors } = kinds[which]!;
    const share = batch.even ? (slots ? (index + 0.5) / slots : (index * 0.618034) % 1) : random();
    const direction = batch.center + (share * 2 - 1) * batch.half;
    const velocity = (11 + random() * 9) * physics.speed;
    const life = batch.duration * (0.7 + random() * 0.3);
    const w = pick(shape.size ?? 8);
    // A point jitters 4px each way, so a burst from one pixel still reads as a puff.
    const x = area.x + (area.width ? random() * area.width : (random() * 2 - 1) * 4);
    const y = area.y + (area.height ? random() * area.height : (random() * 2 - 1) * 4);
    const turns = shape.spin !== false;
    const flips = shape.flip !== false;
    const particle: Particle = {
      x,
      y,
      px: x,
      py: y,
      // Screen y grows down, so "up" (90°) is a negative y speed.
      vx: Math.cos(direction) * velocity,
      vy: -Math.sin(direction) * velocity,
      angle: turns ? random() * TAU : 0,
      spin: turns ? (random() * 2 - 1) * 0.12 * physics.spin : 0,
      flip: flips ? random() * Math.PI : 0,
      flipSpeed: flips ? (0.06 + random() * 0.1) * physics.flip : 0,
      sway: random() * TAU,
      swaySpeed: 0.05 + random() * 0.06,
      // The sway scales with the particle: a small burst from an icon swings less.
      swayWidth: (0.4 + random() * 0.7) * physics.sway * batch.scale,
      age: -random() * delay,
      life,
      fade: Math.min(batch.fade, life * 0.4),
      w,
      h: w * pick(shape.aspect ?? 1),
      color: colors[index % colors.length] ?? "#888",
      scale: batch.scale,
      drag: physics.drag,
      gravity: 0.22 * physics.gravity,
      wind: physics.wind,
      seed: random(),
      page: batch.page,
      shape,
      behaviors,
      state: undefined,
      owner,
    };
    for (const behavior of behaviors) behavior.init?.(particle);
    stage.particles.push(particle);
  }
  owner.left += room;
  return room;
}
