import type { Sample } from "../spawners/sample.ts";
import { signal } from "../stage.ts";
import type { Behavior, Owner, Particle } from "../types.ts";

export type FormOptions = {
  /** Seconds each shape is held (flying there included) before the next. Default 1.6. */
  hold?: number;
  /** After the last shape: `scatter` throws the particles out and lets them fall; `stay` holds it. Default `scatter`. */
  then?: "scatter" | "stay";
  /** The spring toward each place. Default 0.06. */
  strength?: number;
  /** The share of speed kept each step: lower settles faster. Default 0.82. */
  damping?: number;
};

/** One burst's formation: its particles, when it started, and the shape it is on. */
type Group = { members: Set<Particle>; start: number; shape: number };

/** Spreads the 16 bits of a coordinate (shifted by 8192 px, so off-screen places count) one apart. */
function spread(value: number): number {
  let n = Math.max(0, Math.min(65_535, Math.round(value + 8192))) & 0xff_ff;
  n = (n | (n << 8)) & 0x00_ff_00_ff;
  n = (n | (n << 4)) & 0x0f_0f_0f_0f;
  n = (n | (n << 2)) & 0x33_33_33_33;
  return (n | (n << 1)) & 0x55_55_55_55;
}

/**
 * A sort key that keeps near places near each other (a Morton, or Z-order, key: the bits of x and
 * y interleaved). Sorting particles and places by it, then pairing them in order, gives each
 * particle a place close to where it is, so a morph flows instead of every particle crossing the
 * screen. O(n log n), no matching search.
 * @see https://en.wikipedia.org/wiki/Z-order_curve
 */
function zKey(x: number, y: number): number {
  return (spread(x) | (spread(y) << 1)) >>> 0;
}

/**
 * Flies particles into shapes from `sample()` and morphs them from one to the next: confetti that
 * forms a word, then your logo, then bursts apart. Each shape is held `hold` seconds; on each
 * change every particle is sent `form`. After the last, `then: "scatter"` throws them out under
 * gravity, `"stay"` holds the shape until they die. One shape with `then: "stay"` assembles a
 * shape and keeps it. Use `gravity: 0` and a `duration` long enough for every shape.
 * ```ts
 * const hi = sample("HI", { box: hero });
 * const logo = sample(mark, { box: hero });
 * burst({ count: 300, gravity: 0, duration: 7000, behaviors: [form([hi, logo])] });
 * ```
 * The first shape's places are handed out in order, so it fills evenly; each later shape pairs
 * particles with the nearest places along a Z-order sort. Bursts that share this behavior (a
 * preset fired twice) each run their own formation.
 */
export function form(
  shapes: readonly Sample[],
  { hold = 1.6, then = "scatter", strength = 0.06, damping = 0.82 }: FormOptions = {}
): Behavior {
  if (!shapes.length || !Number.isFinite(hold) || hold <= 0) {
    throw new RangeError("form needs at least one sample and a positive hold time");
  }
  const groups = new WeakMap<Owner, Group>();
  // Each shape's places, sorted along the Z-order curve once.
  const sorted = shapes.map((shape) => {
    const count = shape.points.length / 2;
    const order = Array.from({ length: count }, (_, index) => index);
    const keys = order.map((index) => zKey(shape.points[index * 2]!, shape.points[index * 2 + 1]!));
    return order.toSorted((a, b) => keys[a]! - keys[b]!);
  });
  const aim = (p: Particle, shape: number, index: number) => {
    const { points } = shapes[shape]!;
    const count = points.length / 2;
    const at = (count ? index % count : 0) * 2;
    const state = p.state!;
    state.tx = points[at] ?? p.x;
    state.ty = points[at + 1] ?? p.y;
  };
  const reshape = (group: Group, shape: number) => {
    group.shape = shape;
    const alive = [...group.members];
    if (shape >= shapes.length) {
      if (then === "stay") {
        return;
      }
      for (const p of alive) {
        const angle = p.batch.random() * Math.PI * 2;
        const speed = 4 + p.batch.random() * 8;
        p.vx += Math.cos(angle) * speed;
        p.vy += Math.sin(angle) * speed - 3;
        p.gravity = 0.22;
        p.state!.free = true;
        signal(p, "form");
      }
      return;
    }
    const { left, top } = alive[0]?.batch.stage ?? { left: 0, top: 0 };
    const keyed = alive
      .map((p) => [zKey(p.x + left, p.y + top), p] as const)
      .toSorted((a, b) => a[0] - b[0]);
    const places = sorted[shape]!;
    for (const [rank, [, p]] of keyed.entries()) {
      aim(p, shape, places[Math.floor((rank * places.length) / Math.max(1, keyed.length))] ?? 0);
      signal(p, "form");
    }
  };
  return {
    init(p) {
      let group = groups.get(p.owner);
      if (!group) {
        groups.set(p.owner, (group = { members: new Set(), start: p.batch.stage.ticks, shape: 0 }));
      }
      const state = (p.state ??= {});
      state.group = group;
      state.free = group.shape >= shapes.length && then === "scatter";
      // The first shape fills in order, as particles are made.
      aim(p, Math.min(group.shape, shapes.length - 1), group.members.size);
      group.members.add(p);
    },
    dispose(p) {
      groups.get(p.owner)?.members.delete(p);
    },
    step(p) {
      const state = p.state as { group: Group; tx: number; ty: number; free: boolean };
      const { group } = state;
      const shape = Math.floor((p.batch.stage.ticks - group.start) / (hold * 60));
      if (shape > group.shape && group.shape < shapes.length) {
        reshape(group, Math.min(shape, shapes.length));
      }
      if (state.free) {
        return;
      }
      const { left, top } = p.batch.stage;
      p.vx = (p.vx + (state.tx - left - p.x) * strength) * damping;
      p.vy = (p.vy + (state.ty - top - p.y) * strength) * damping;
      // Settle flat and still, so the shape reads.
      p.spin *= damping;
      p.rollSpeed *= damping;
      p.swayWidth *= damping;
    },
  };
}
