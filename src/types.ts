/** A fixed number, or a `[min, max]` range picked per particle. */
export type Range = number | readonly [min: number, max: number];

/**
 * A point in CSS px (viewport px, or the canvas's own px when `canvas` is set). Give `width` and
 * `height` to spawn anywhere in that box instead, for snow or rain across the top edge.
 */
export type Area = Readonly<{ x: number; y: number; width?: number; height?: number }>;

/** Where a burst starts: an element (from its center) or a point or box. */
export type Origin = Element | Area;

/**
 * One particle in flight. The engine mutates it in place each step (no allocation per frame).
 * A shape's `draw` reads `w`, `h`, `color`, `age` and `life`; the other fields are physics state.
 */
export interface Particle {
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
  /** The flip around the long axis: the height scales by `cos(flip)`, so it shows its back. */
  flip: number;
  flipSpeed: number;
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
  shape: Shape;
  /** @internal The burst it belongs to. */
  owner: Owner;
}

/** @internal A burst still in flight: its particles left and the promise to settle. */
export type Owner = { left: number; done: () => void };

/**
 * What a particle is. The engine sets the transform (place, turn, flip, scale and device pixels)
 * and `fillStyle` to the particle's color, then calls `draw` with the origin at the particle's
 * center and 1 unit = 1 CSS px. Draw `p.w` by `p.h` around 0,0.
 * ```ts
 * const square: Shape = { size: 8, draw: (c, p) => c.fillRect(-p.w / 2, -p.h / 2, p.w, p.h) };
 * ```
 */
export interface Shape {
  draw(context: CanvasRenderingContext2D, particle: Particle): void;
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
}

/** What every built-in shape takes besides its own options. */
export type ShapeOptions = Pick<Shape, "size" | "aspect" | "weight" | "colors" | "flip" | "spin">;

export interface BurstOptions {
  /** Where it starts. Default: the center of the viewport (or of `canvas`). */
  from?: Origin;
  /** What to throw. Default: confetti (strips and dots). */
  shapes?: readonly Shape[];
  /**
   * Colors, in turn: any CSS color, `var(--token)` too, read where the burst starts. Shapes with
   * their own `colors` use those. Default: a bright seven-color palette.
   */
  colors?: readonly string[];
  /** How many particles. Default 80. */
  count?: number;
  /** Direction in degrees: 90 is up (default), 0 is right, -90 is down. */
  angle?: number;
  /** Width of the fan in degrees, centered on `angle`. Default 70. */
  spread?: number;
  /** Start speed: times 11 to 20 px a step. Default 1. */
  speed?: number;
  /** Size of every particle, times its shape's size. Default 1. */
  scale?: number;
  /** Life of the longest particle in ms; each lives 70% to 100% of it. Default 3400. */
  duration?: number;
  /** The pull down, times 0.22 px a step². Negative floats up. Default 1. */
  gravity?: number;
  /** The share of speed kept each step. Default 0.94 (falls at a steady 3.7 px a step). */
  drag?: number;
  /** A steady push sideways, px a step² (+ is right). Default 0. */
  wind?: number;
  /** Times the sideways sway. Default 1. */
  sway?: number;
  /** Times the turn speed. Default 1. */
  spin?: number;
  /** Times the flip speed. Default 1. */
  flip?: number;
  /** Seconds over which the particles leave, so it reads as a puff, not one pop. Default 0.07. */
  emit?: number;
  /** Seconds of fade at the end of each life (at most 40% of it). Default 0.6. */
  fade?: number;
  /** Draw on this canvas instead of the page overlay. Points are then in its CSS px. */
  canvas?: HTMLCanvasElement;
  /** The overlay's z-index. Default 2147483647. */
  zIndex?: number;
  /** Abort to remove this burst's particles at once; the promise then resolves. */
  signal?: AbortSignal;
}
