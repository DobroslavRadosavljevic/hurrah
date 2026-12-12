import { resolveColors } from "./colors.ts";
import { motionScale } from "./config.ts";
import { register } from "./lifecycle.ts";
import { confettiShapes } from "./shapes/confetti.ts";
import { pool, recycle, stageOf } from "./stage.ts";
import type { Stage } from "./stage.ts";
import type {
  Area,
  Behavior,
  BurstOptions,
  EmitOptions,
  Owner,
  Particle,
  Physics,
  Range,
  Shape,
  Spawner,
} from "./types.ts";
import { validate } from "./validate.ts";

/** A bright palette that reads on light and dark pages. */
export const COLORS: readonly string[] = [
  "#ff5e7e",
  "#ffb020",
  "#ffe14d",
  "#3ddc97",
  "#38bdf8",
  "#8b5cf6",
  "#f472b6",
];

/** What each number option is when nothing sets it. */
export const DEFAULTS: Readonly<
  Physics & {
    count: number;
    angle: number;
    spread: number;
    scale: number;
    duration: number;
    emit: number;
    fade: number;
    rate: number;
    shade: number;
  }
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
  roll: 1,
  shade: 0.4,
  emit: 0.07,
  fade: 0.6,
  rate: 60,
};

const TAU = Math.PI * 2;

/**
 * A small seeded random source (mulberry32): the same seed gives the same numbers in the same
 * order, so a seeded burst plays the same every time. 32-bit state, one multiply-xorshift a call.
 * @see https://gist.github.com/tommyettinger/46a874533244883189143505d203312c
 */
export function seeded(seed: number): () => number {
  let state = seed >>> 0;
  return () => {
    state = (state + 0x6d_2b_79_f5) >>> 0;
    let t = Math.imul(state ^ (state >>> 15), state | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4_294_967_296;
  };
}

/** One shape of a batch with everything resolved once: its colors, physics and behaviors. */
type Kind = {
  shape: Shape;
  colors: readonly string[];
  physics: Physics;
  behaviors: readonly Behavior[];
};

/**
 * Everything a burst or a stream needs to make particles, worked out once: the stage, the start
 * area, each shape's colors, physics and behaviors, and the owner whose promise settles when the
 * last particle is gone. `make` then only rolls dice.
 */
export type Batch = {
  stage: Stage;
  motion: number;
  area: Area;
  /** Set when `from` is a spawner: called per particle instead of `area`. */
  spawner: Spawner | undefined;
  /** Set with `follow`: the element whose center is measured again on each `make`. */
  follow: Element | undefined;
  canvas: HTMLCanvasElement | undefined;
  random: () => number;
  velocity: { x: number; y: number } | undefined;
  depth: number;
  page: boolean;
  kinds: readonly Kind[];
  total: number;
  center: number;
  half: number;
  even: boolean;
  scale: number;
  duration: number;
  fade: number;
  shade: number;
  owner: Owner;
  /** Particles made so far: colors go in turn and an even spread takes the next slot. */
  made: number;
};

/** The center of `element`, in the canvas's own px (viewport px for the page overlay). */
const centerOf = (element: Element, canvas: HTMLCanvasElement | undefined): Area => {
  const box = element.getBoundingClientRect();
  const frame = canvas?.getBoundingClientRect();
  return {
    x: box.left + box.width / 2 - (frame?.left ?? 0),
    y: box.top + box.height / 2 - (frame?.top ?? 0),
  };
};

/** Resolves `options` into a batch, or undefined where nothing can draw (a server, no canvas). */
export function prepare(options: EmitOptions, owner: Owner): Batch | undefined {
  if (typeof window === "undefined" || options.signal?.aborted) {
    return undefined;
  }
  validate(options);
  const { from, canvas } = options;
  const element = from instanceof Element ? from : undefined;
  const doc = element?.ownerDocument ?? canvas?.ownerDocument ?? document;
  const stage = stageOf(doc, canvas, options.zIndex, options.renderer);
  if (!stage) {
    return undefined;
  }

  register(owner, stage);
  const motion = motionScale(options.reducedMotion ?? stage.motion);
  if (!motion) {
    return undefined;
  }
  const spawner = typeof from === "function" ? from : undefined;
  const area: Area = element
    ? centerOf(element, canvas)
    : ((spawner ? undefined : (from as Area | undefined)) ?? {
        x: stage.width / 2,
        y: stage.height / 2,
      });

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
    roll: options.roll ?? DEFAULTS.roll,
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
    motion,
    area,
    spawner,
    follow: options.follow ? element : undefined,
    canvas,
    random: options.seed === undefined ? (stage.random ?? Math.random) : seeded(options.seed),
    velocity: options.velocity,
    depth: options.depth ?? 0,
    page: options.anchor === "page" && stage.overlay,
    kinds,
    total: kinds.reduce((sum, kind) => sum + (kind.shape.weight ?? 1), 0),
    center: ((options.angle ?? DEFAULTS.angle) * Math.PI) / 180,
    half: ((options.spread ?? DEFAULTS.spread) * Math.PI) / 360,
    even: options.even ?? false,
    scale: options.scale ?? DEFAULTS.scale,
    duration: (motion * (options.duration ?? DEFAULTS.duration)) / 1000,
    fade: options.fade ?? DEFAULTS.fade,
    shade: options.shade ?? DEFAULTS.shade,
    owner,
    made: 0,
  };
}

/**
 * Makes up to `count` particles of `batch` and returns how many it made (fewer when the canvas is
 * full). Each waits up to `delay` seconds before it leaves. With `slots` (a burst's count),
 * an even spread puts particle i at (i + 0.5) / slots of the fan: a clean ring. A stream does not
 * know its count, so it steps by the golden ratio, which fills the fan evenly at any count.
 *
 * Particles are reused from `pool` and written field by field (no object literal, no allocation).
 * They are inserted by `depth`, so the draw order is the depth order; the common case, everything
 * at depth 0, only appends.
 */
function staggerIndex(
  index: number,
  count: number,
  order: NonNullable<BurstOptions["stagger"]>["order"]
) {
  if (order === "reverse") {
    return count - 1 - index;
  }
  if (order === "center-out" || order === "outside-in") {
    const offset = index - Math.floor((count - 1) / 2);
    const rank =
      count % 2 === 0
        ? offset > 0
          ? offset * 2 - 1
          : -offset * 2
        : offset < 0
          ? -offset * 2 - 1
          : offset * 2;
    return order === "center-out" ? rank : count - 1 - rank;
  }
  return index;
}

export function make(
  batch: Batch,
  count: number,
  delay: number,
  slots?: number,
  stagger?: BurstOptions["stagger"]
): number {
  if (batch.owner.left <= 0) {
    return 0;
  }
  const { stage, kinds, owner, random } = batch;
  const { particles } = stage;
  const requested = slots === undefined ? count : Math.ceil(count * batch.motion * stage.quality);
  const room = Math.max(0, Math.min(requested, stage.limit - particles.length));
  stage.dropped += count - room;

  if (batch.follow) {
    batch.area = centerOf(batch.follow, batch.canvas);
  }
  const { area, spawner } = batch;
  const offset = spawner && batch.canvas ? batch.canvas.getBoundingClientRect() : { x: 0, y: 0 };
  // Where these go in the depth order: after every particle at the same depth or lower.
  let at = particles.length;
  while (at > 0 && particles[at - 1]!.depth > batch.depth) {
    at--;
  }
  const made: Particle[] = at < particles.length ? [] : particles;
  const pick = (range: Range) =>
    typeof range === "number" ? range : range[0] + random() * (range[1] - range[0]);
  const processing = stage.busy;
  stage.busy = true;
  try {
    for (let n = 0; n < room && owner.left > 0; n++) {
      const index = batch.made++;
      let roll = random() * batch.total;
      let which = 0;
      while (which < kinds.length - 1 && (roll -= kinds[which]!.shape.weight ?? 1) >= 0) {
        which++;
      }
      const { shape, colors, physics, behaviors } = kinds[which]!;
      const spot = spawner?.(random, index, offset);
      const share = batch.even
        ? slots !== undefined && requested > 0
          ? (index + 0.5) / requested
          : (index * 0.618034) % 1
        : random();
      const center = spot?.angle === undefined ? batch.center : (spot.angle * Math.PI) / 180;
      const direction = center + (share * 2 - 1) * batch.half;
      const velocity = (11 + random() * 9) * physics.speed;
      const life = batch.duration * (0.7 + random() * 0.3);
      const w = pick(shape.size ?? 8);
      // A point jitters 4px each way, so a burst from one pixel still reads as a puff.
      const x = spot
        ? spot.x
        : area.x +
          (area.width !== undefined && area.width > 0
            ? random() * area.width
            : (random() * 2 - 1) * 4);
      const y = spot
        ? spot.y
        : area.y +
          (area.height !== undefined && area.height > 0
            ? random() * area.height
            : (random() * 2 - 1) * 4);
      const turns = shape.spin !== false;
      const flips = shape.flip !== false;
      const p = pool.pop() ?? ({} as Particle);
      p.generation = (p.generation ?? 0) + 1;
      p.mass = 1;
      p.born = p.resting = false;
      p.x = p.px = x;
      p.y = p.py = y;
      // Screen y grows down, so "up" (90°) is a negative y speed.
      p.vx = Math.cos(direction) * velocity + (batch.velocity?.x ?? 0);
      p.vy = -Math.sin(direction) * velocity + (batch.velocity?.y ?? 0);
      p.angle = turns ? random() * TAU : 0;
      p.spin = turns ? (random() * 2 - 1) * 0.12 * physics.spin : 0;
      p.flip = flips ? random() * Math.PI : 0;
      p.flipSpeed = flips ? (0.06 + random() * 0.1) * physics.flip : 0;
      // The second 3D axis turns slower and either way, so strips tumble instead of only flipping.
      p.roll = flips ? random() * Math.PI : 0;
      p.rollSpeed = flips ? (random() * 2 - 1) * 0.06 * physics.roll : 0;
      p.shade = flips ? batch.shade : 0;
      p.sway = random() * TAU;
      p.swaySpeed = 0.05 + random() * 0.06;
      // The sway scales with the particle: a small burst from an icon swings less.
      p.swayWidth = (0.4 + random() * 0.7) * physics.sway * batch.scale;
      p.age = stagger ? -stagger.each * staggerIndex(n, room, stagger.order) : -random() * delay;
      p.life = life;
      p.fade = Math.min(batch.fade, life * 0.4);
      p.w = w;
      p.h = w * pick(shape.aspect ?? 1);
      p.color = spot?.color ?? colors[index % colors.length] ?? "#888";
      p.scale = batch.scale;
      p.drag = physics.drag;
      p.gravity = 0.22 * physics.gravity;
      p.wind = physics.wind;
      p.seed = random();
      p.page = batch.page;
      p.depth = batch.depth;
      p.shape = shape;
      p.behaviors = behaviors;
      p.owner = owner;
      p.batch = batch;
      owner.left++;
      try {
        for (const behavior of behaviors) {
          behavior.init?.(p);
        }
      } catch (error) {
        recycle(p);
        throw error;
      }
      made.push(p);
    }
  } finally {
    stage.busy = processing;
    if (made !== particles) {
      particles.splice(at, 0, ...made);
    }
    if (!processing && stage.closed) {
      stage.stop();
    }
  }
  return room;
}
