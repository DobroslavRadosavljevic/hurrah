import type { Cell } from "./atlas.ts";
import type { Renderer } from "./render.ts";
import type { Batch } from "./spawn.ts";
import type { Stage } from "./stage.ts";

/** A fixed number, or a `[min, max]` range picked per particle. */
export type Range = number | readonly [min: number, max: number];

/**
 * A point in CSS px (viewport px, or the canvas's own px when `canvas` is set). Give `width` and
 * `height` to spawn anywhere in that box instead, for snow or rain across the top edge.
 */
export type Area = Readonly<{ x: number; y: number; width?: number; height?: number }>;

/**
 * Where one particle starts, from a spawner: a place, and optionally its own direction in degrees
 * (the burst's `spread` then fans around it): a ring throws outward, an outline away from the edge.
 */
export type SpawnPoint = { x: number; y: number; color?: string; angle?: number };

/**
 * A start shape: called once per particle with the burst's random source, the particle's index,
 * and where the canvas sits in the viewport (0, 0 for the page overlay), so a spawner measured
 * from an element can return the canvas's own px. `ring()`, `line()`, `outline()` and `sample()`
 * are spawners; any function of this shape is one too, and it can move over time (it is called
 * when each particle is made).
 */
export type Spawner = (
  random: () => number,
  index: number,
  offset: { x: number; y: number }
) => SpawnPoint;

/** Where particles start: an element (from its center), a point or box, or a spawner. */
export type Origin = Element | Area | Spawner;

/**
 * How a particle moves. A burst sets these for all its particles; a shape's `physics` overrides
 * them for its own (heavy coins and floating bills in one burst). Every value is a multiplier of
 * the engine's base, except `drag` (the share of speed kept each step) and `wind` (px a step²).
 */
export type Physics = {
  /** Start speed: times 11 to 20 px a step. */
  speed: number;
  /** The pull down, times 0.22 px a step². Negative floats up. */
  gravity: number;
  drag: number;
  wind: number;
  sway: number;
  spin: number;
  /** The turn over the long axis (paper showing its back). */
  flip: number;
  /** The turn over the short axis. With `flip`, a real 3D tumble. */
  roll: number;
};

/**
 * How a particle looks on this frame. The engine fills it (alpha from the end fade, scale 1, the
 * particle's color, normal blending), each behavior's `look` may change it, then the engine draws
 * with it. One object is reused for every particle: no allocation per frame.
 */
export type Look = {
  rotation?: number;
  scaleX?: number;
  scaleY?: number;
  skewX?: number;
  skewY?: number;
  brightness?: number;
  blur?: number;
  temperature?: number;
  alpha: number;
  scale: number;
  color: string;
  blend: GlobalCompositeOperation;
};

/**
 * A feature a particle can have: change over its life, react to noise, leave a trail. Behaviors
 * are plain objects with optional hooks, so each lives in its own module and a bundle keeps only
 * the ones it imports. A burst's `behaviors` apply to all its particles, a shape's to its own.
 */
export interface Behavior {
  /** Runs once before recycling, including cancellation. */
  dispose?(particle: Particle): void;
  /** Line segments in CSS pixels for renderers without a 2D context. */
  segments?(
    draw: (
      x1: number,
      y1: number,
      x2: number,
      y2: number,
      width: number,
      color: string,
      alpha: number
    ) => void,
    p: Particle,
    look: Look
  ): void;

  /** Once, when the particle is made. Keep per-particle data in `particle.state`. */
  init?(particle: Particle): void;
  /**
   * Every 60 Hz step, after the physics, with the canvas size in CSS px. Return false to end the
   * particle early.
   */
  step?(particle: Particle, width: number, height: number): boolean | void;
  /**
   * When something happens to the particle: `death` (its life ended, or a behavior ended it),
   * `out` (it left the canvas), `land` (it hit a floor or an element, from `bounce` and `land`),
   * `arrive` (it reached an `attract` target), or any name a behavior sends with `signal()`.
   * Not sent when its burst was aborted or cleared.
   */
  event?(particle: Particle, name: string, detail?: ParticleEvent): void;
  /** Every frame, before the draw: change the look (fade, size, color, blend). */
  look?(particle: Particle, look: Look): void;
  /**
   * Every frame, before the particle itself, in device px (the transform is the identity): draw
   * what goes under it, such as a trail. `ratio` is device px per CSS px.
   */
  under?(context: CanvasRenderingContext2D, particle: Particle, look: Look, ratio: number): void;
}

/**
 * One particle in flight. The engine mutates it in place each step (no allocation per frame).
 * A shape's `draw` reads `w`, `h`, `color`, `age` and `life`; the other fields are physics state.
 */
export interface Particle {
  generation?: number;
  mass?: number;
  /** @internal */
  born?: boolean;
  /** @internal */
  resting?: boolean;

  /** The place now and one step ago, in CSS px: a frame draws between them (120 Hz screens). */
  x: number;
  y: number;
  px: number;
  py: number;
  /** Speed in CSS px per 60 Hz step. */
  vx: number;
  vy: number;
  /** The turn in the plane (radians) and its speed per step. */
  angle: number;
  spin: number;
  /**
   * The 3D tumble: `flip` turns it over its long axis, `roll` over its short one, each with its
   * speed per step. Drawn as the 3D turn seen from the front, so a strip shows its edge and back.
   */
  flip: number;
  flipSpeed: number;
  roll: number;
  rollSpeed: number;
  /** How much darker its back side is, 0 to 1 (0: no shading). */
  shade: number;
  /** The sideways sway: phase, phase speed per step, and px per step at its peak. */
  sway: number;
  swaySpeed: number;
  swayWidth: number;
  /** Seconds since it left (below 0: still waiting for its turn), its life, and its fade-out. */
  age: number;
  life: number;
  fade: number;
  /** Size in CSS px before `scale`. */
  w: number;
  h: number;
  /** A canvas color, already resolved. */
  color: string;
  scale: number;
  drag: number;
  gravity: number;
  wind: number;
  /** A random number from 0 to 1, fixed for the particle: behaviors use it to differ. */
  seed: number;
  /** Moves with the page when it scrolls (the overlay's `anchor: "page"`). */
  page: boolean;
  shape: Shape;
  behaviors: readonly Behavior[];
  /** Draw order: higher draws on top. From the burst's `depth`. */
  depth: number;
  /**
   * Free space for behaviors' per-particle data, made by the first behavior that needs it. Particle objects are reused, but the state is cleared between lifetimes.
   */
  state: Record<string, unknown> | undefined;
  /** The burst it belongs to. @internal */
  owner: Owner;
  /** The batch that made it: its canvas, anchor and random source. @internal */
  batch: Batch;
}

/** A burst or stream still in flight: its particles left, and the promise to settle. @internal */
export type Owner = {
  left: number;
  done: () => void;
  fail?: (error: unknown) => void;
  cleanup?: () => void;
  complete?: () => void;
  stage?: Stage;
};
export type ParticleEvent = {
  element?: Element;
  speed?: number;
  normal?: { x: number; y: number };
  other?: Particle;
  pointer?: PointerEvent;
};
export type MotionPreference = "respect" | "reduce" | "ignore";

/**
 * What a particle is. The engine sets the transform (place, turn, flip, scale and device pixels)
 * and `fillStyle` to the particle's color, then calls `draw` with the origin at the particle's
 * center and 1 unit = 1 CSS px. Draw `p.w` by `p.h` around 0,0. A shape that changes
 * `fillStyle` (to paint a second color) sets it back before it returns: the engine writes
 * `fillStyle` only when the color changes from one particle to the next.
 * ```ts
 * const square: Shape = { size: 8, draw: (c, p) => c.fillRect(-p.w / 2, -p.h / 2, p.w, p.h) };
 * ```
 */
export interface Shape {
  /** Shared cache key for identical monochrome vector geometry. */
  mask?: string;

  /** Draws the shape. Optional for a shape that gives a `picture`. */
  draw?(context: CanvasRenderingContext2D, particle: Particle): void;
  /**
   * A bitmap to copy instead of drawing: an image, a sprite's frame, an emoji's cell in the atlas.
   * `color` is the particle's color on this frame and `drawn` its width in device px, for a
   * picture made per color and size. Undefined while it loads (the particle is then not drawn).
   * Without `aspect`, an image keeps its own shape.
   */
  picture?(particle: Particle, color: string, drawn: number): Cell | undefined;
  /**
   * The particle's color changes how it looks. Default true; false for emoji, which keep their own
   * colors (the atlas then keeps one cell per size, not per color).
   */
  tint?: boolean;
  /** Width in CSS px. Default 8. */
  size?: Range;
  /** Height as a share of width. Default 1. */
  aspect?: Range;
  /** How often this shape is picked next to the others. Default 1. */
  weight?: number;
  /** This shape's own colors, in place of the burst's. */
  colors?: readonly string[];
  /** Turn over in 3D (paper). Default true. */
  flip?: boolean;
  /** Turn in the plane. Default true. */
  spin?: boolean;
  /** Physics for this shape only, over the burst's. */
  physics?: Partial<Physics>;
  /** Behaviors for this shape only, after the burst's. */
  behaviors?: readonly Behavior[];
}

/** What every built-in shape takes besides its own options. */
export type ShapeOptions = Pick<
  Shape,
  "size" | "aspect" | "weight" | "colors" | "flip" | "spin" | "physics" | "behaviors"
>;

/** What a burst and a stream share: where, what, and how it moves and looks. */
export interface EmitOptions extends Partial<Physics> {
  reducedMotion?: MotionPreference;
  onError?: (error: unknown) => void;
  /** Called after all pieces and descendants finish normally. */
  onComplete?: () => void;

  /** Where it starts. Default: the center of the viewport (or of `canvas`). */
  from?: Origin;
  /** Measure a `from` element again each time particles are made: a stream that follows a dragged item. */
  follow?: boolean;
  /** A speed every particle starts with on top of its own throw, px a step: throw from something moving. */
  velocity?: { x: number; y: number };
  /** Draw order: particles with a higher depth draw on top of lower ones. Default 0. */
  depth?: number;
  /** A seed for the random choices: the same seed gives the same burst every time. Default: random. */
  seed?: number;
  /** What to throw. Default: confetti (strips and dots). */
  shapes?: readonly Shape[];
  /**
   * Colors, in turn: any CSS color, `var(--token)` too, read where it starts. Shapes with their
   * own `colors` use those. Default: a bright seven-color palette.
   */
  colors?: readonly string[];
  /** Features every particle gets, such as `trail()` or `over({ color: [] })`. */
  behaviors?: readonly Behavior[];
  /** Direction in degrees: 90 is up (default), 0 is right, -90 is down. */
  angle?: number;
  /** Width of the fan in degrees, centered on `angle`. Default 70. */
  spread?: number;
  /** Space the directions evenly over the fan (a clean ring at 360°) instead of at random. */
  even?: boolean;
  /** Size of every particle, times its shape's size. Default 1. */
  scale?: number;
  /** Life of the longest particle in ms; each lives 70% to 100% of it. Default 3400. */
  duration?: number;
  /** Seconds of fade at the end of each life (at most 40% of it). Default 0.6. */
  fade?: number;
  /** Draw on this canvas instead of the page overlay. Points are then in its CSS px. */
  canvas?: HTMLCanvasElement;
  /**
   * On the page overlay: `viewport` (default) keeps particles where they are on the screen;
   * `page` moves them with the page when it scrolls, so they stay by what fired them.
   */
  anchor?: "viewport" | "page";
  /** The overlay's z-index. Default 2147483647. */
  zIndex?: number;
  /**
   * How much darker a tumbling particle gets as it turns its back, 0 to 1: what makes paper read
   * as paper. Default 0.4. Only particles that flip are shaded.
   */
  shade?: number;
  /**
   * What draws the particles: the 2D canvas (default) or `webgl` for tens of thousands. A canvas,
   * and the page overlay while it is up, keeps the renderer it was made with.
   */
  renderer?: Renderer;
  /** Abort to remove these particles at once; the promise then resolves. */
  signal?: AbortSignal;
}

export interface BurstOptions extends EmitOptions {
  /** Delay in seconds between launches. Overrides emit. */
  stagger?: { each: number; order?: "forward" | "reverse" | "center-out" | "outside-in" };
  /** How many particles. Default 80. A canvas holds at most 5,000 at once (50,000 with `webgl`); the rest are skipped. */
  count?: number;
  /** Seconds over which the particles leave, so it reads as a puff, not one pop. Default 0.07. */
  emit?: number;
}

export interface StreamOptions extends EmitOptions {
  /** Particles per second, or a function of the seconds since it started (a build-up, a pulse). Default 60. */
  rate?: number | ((seconds: number) => number);
  /** How long it runs, in ms. Default: until `stop()` or the signal aborts. */
  for?: number;
}

/** A running stream: stop it, or wait for its last particle. */
export type Stream = { stop: () => void; done: Promise<void> };
