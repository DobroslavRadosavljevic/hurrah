import { neighbors } from "./physics/grid.ts";
import { signal } from "./stage.ts";
import type { Stage } from "./stage.ts";
import type { Behavior, Particle } from "./types.ts";
import { boxOf, locate } from "./world.ts";
import type { Target } from "./world.ts";

function positive(value: number, name: string) {
  if (!(value > 0 && Number.isFinite(value))) {
    throw new RangeError(`hurrah: ${name} must be a positive finite number`);
  }
  return value;
}

/** Set relative mass for springs, buoyancy and pair collisions. The default mass is one. */
export function mass(value: number): Behavior {
  positive(value, "mass");
  return {
    init(p) {
      p.mass = value;
    },
  };
}

/** Pull toward a live target. Damping is the fraction of speed retained per step. */
export function spring(
  target: Target,
  { stiffness = 0.08, damping = 0.85 }: { stiffness?: number; damping?: number } = {}
): Behavior {
  return {
    step(p) {
      const point = locate(target, p);
      if (!point) {
        return;
      }
      const k = stiffness / (p.mass ?? 1);
      p.vx = (p.vx + k * (point.x - p.x)) * damping;
      p.vy = (p.vy + k * (point.y - p.y)) * damping;
    },
  };
}

/** Gravity with a softened core. At twice the radius, acceleration is one quarter as strong. */
export function radialGravity(
  target: Target,
  { strength = 0.5, radius = 50 }: { strength?: number; radius?: number } = {}
): Behavior {
  positive(radius, "radius");
  return {
    step(p) {
      const point = locate(target, p);
      if (!point) {
        return;
      }
      const dx = point.x - p.x;
      const dy = point.y - p.y;
      const d = Math.max(radius, Math.hypot(dx, dy));
      const k = (strength * radius * radius) / (d * d * d);
      p.vx += dx * k;
      p.vy += dy * k;
    },
  };
}

/** Continuous, repeatable waves. Nearby points see similar pushes. */
export function noise({
  strength = 0.12,
  frequency = 0.01,
  speed = 1,
}: { strength?: number; frequency?: number; speed?: number } = {}): Behavior {
  return {
    step(p) {
      const t = (p.batch.stage.ticks * speed) / 60;
      const x = p.x * frequency;
      const y = p.y * frequency;
      p.vx += strength * (Math.sin(y + t) + 0.5 * Math.sin(2.4 * x - y - t * 0.7));
      p.vy += strength * (Math.cos(x - t) + 0.5 * Math.cos(2.4 * y + x + t * 0.7));
    },
  };
}

/** Cap speed in CSS pixels per step without rotating the velocity vector. */
export function limitVelocity(max: number): Behavior {
  positive(max, "maximum speed");
  return {
    step(p) {
      const square = p.vx * p.vx + p.vy * p.vy;
      if (square > max * max) {
        const k = max / Math.sqrt(square);
        p.vx *= k;
        p.vy *= k;
      }
    },
  };
}

/** Upward force per step. The default balances standard gravity at unit mass. */
export function buoyancy(strength = 0.22): Behavior {
  return {
    step(p) {
      p.vy -= strength / (p.mass ?? 1);
    },
  };
}

/** Increase spin by this many radians per step squared. */
export function angularAcceleration(value = 0.001): Behavior {
  return {
    step(p) {
      p.spin += value;
    },
  };
}

export type Zone = Element | { x: number; y: number; width: number; height: number };

/** Apply a force inside a rectangle. Entry and exit are based on the particle center. */
export function zone(area: Zone, force: Behavior): Behavior {
  const inside = new WeakSet<Particle>();
  return {
    init(p) {
      inside.delete(p);
      force.init?.(p);
    },
    step(p, width, height) {
      const inZone =
        "getBoundingClientRect" in area
          ? inElement(area, p)
          : p.x >= area.x &&
            p.x <= area.x + area.width &&
            p.y >= area.y &&
            p.y <= area.y + area.height;
      if (inZone !== inside.has(p)) {
        if (inZone) {
          inside.add(p);
        } else {
          inside.delete(p);
        }
        signal(p, inZone ? "enterZone" : "exitZone");
      }
      if (inZone) {
        return force.step?.(p, width, height);
      }
      return undefined;
    },
    dispose(p) {
      inside.delete(p);
      force.dispose?.(p);
    },
  };
}

function inElement(element: Element, p: Particle) {
  const box = boxOf(element, p);
  return p.x >= box.left && p.x <= box.right && p.y >= box.top && p.y <= box.bottom;
}

function diameter(p: Particle) {
  return Math.max(p.w, p.h) * p.scale;
}

function largestDiameter(stage: Stage) {
  let largest = 1;
  for (const p of stage.particles) {
    largest = Math.max(largest, diameter(p));
  }
  return largest;
}

function separate(a: Particle, b: Particle, x: number, y: number, offset: number, share: number) {
  a.x -= x * offset * share;
  a.y -= y * offset * share;
  b.x += x * offset * (1 - share);
  b.y += y * offset * (1 - share);
}

export type ParticleCollisionOptions = { bounce?: number; friction?: number };

/**
 * Resolve circle contacts between particles sharing this behavior. Bounce is restitution and
 * friction is the fraction of relative tangential speed removed per impact, both from 0 to 1.
 */
export function collideParticles({
  bounce = 0.65,
  friction = 0.1,
}: ParticleCollisionOptions = {}): Behavior {
  if (!(bounce >= 0 && bounce <= 1 && friction >= 0 && friction <= 1)) {
    throw new RangeError("hurrah: bounce and friction must be between zero and one");
  }
  return {
    step: neighbors(largestDiameter, (a, b, dx, dy, d) => {
      const overlap = (diameter(a) + diameter(b)) / 2 - d;
      if (overlap < 0) {
        return;
      }
      const vx = a.vx - b.vx;
      const vy = a.vy - b.vy;
      const speed = Math.hypot(vx, vy);
      const x = d > 0 ? dx / d : speed > 0 ? vx / speed : 1;
      const y = d > 0 ? dy / d : speed > 0 ? vy / speed : 0;
      const share = (b.mass ?? 1) / ((a.mass ?? 1) + (b.mass ?? 1));
      separate(a, b, x, y, overlap, share);
      const normal = vx * x + vy * y;
      if (normal <= 0) {
        return;
      }
      const tangent = (vy * x - vx * y) * friction;
      const jx = x * (1 + bounce) * normal - y * tangent;
      const jy = y * (1 + bounce) * normal + x * tangent;
      a.vx -= jx * share;
      a.vy -= jy * share;
      b.vx += jx * (1 - share);
      b.vy += jy * (1 - share);
      signal(a, "collision", { other: b, speed: normal, normal: { x: -x, y: -y } });
      signal(b, "collision", { other: a, speed: normal, normal: { x, y } });
    }),
  };
}

export type FlockOptions = {
  radius?: number;
  separation?: number;
  alignment?: number;
  cohesion?: number;
  strength?: number;
};

/** Keep a gap in pixels, match nearby velocities and steer toward the rest of the flock. */
export function flock({
  radius = 80,
  separation = 20,
  alignment = 0.4,
  cohesion = 0.2,
  strength = 0.08,
}: FlockOptions = {}): Behavior {
  positive(radius, "flock radius");
  return {
    step: neighbors(radius, (a, b, dx, dy, d) => {
      const k = strength * (1 - d / radius);
      const force = d < separation ? d / separation - 1 : (cohesion * (d - separation)) / radius;
      const x = k * (force * (d > 0 ? dx / d : 1) + alignment * (b.vx - a.vx));
      const y = k * (force * (d > 0 ? dy / d : 0) + alignment * (b.vy - a.vy));
      a.vx += x;
      a.vy += y;
      b.vx -= x;
      b.vy -= y;
    }),
  };
}

export type ConstraintOptions = {
  length?: number;
  distance?: number;
  stiffness?: number;
  chain?: boolean;
};

/**
 * Move linked particles toward a rest length. Chains join consecutive live pieces in step
 * order. Otherwise links are local to the distance cutoff. A heavier end moves less.
 */
export function constrain({
  length = 16,
  distance = 32,
  stiffness = 0.5,
  chain = false,
}: ConstraintOptions = {}): Behavior {
  positive(length, "link length");
  positive(distance, "link distance");
  const join = (a: Particle, b: Particle, dx: number, dy: number, d: number) => {
    const share = (b.mass ?? 1) / ((a.mass ?? 1) + (b.mass ?? 1));
    separate(a, b, d > 0 ? dx / d : 1, d > 0 ? dy / d : 0, (length - d) * stiffness, share);
  };
  if (!chain) {
    return { step: neighbors(distance, join) };
  }
  const tails = new WeakMap<Stage, { tick: number; last: Particle }>();
  return {
    step(p) {
      const { stage } = p.batch;
      const tail = tails.get(stage);
      if (!tail) {
        tails.set(stage, { tick: stage.ticks, last: p });
        return;
      }
      if (
        tail.tick === stage.ticks &&
        tail.last !== p &&
        tail.last.batch?.stage === stage &&
        tail.last.owner.left > 0
      ) {
        const dx = tail.last.x - p.x;
        const dy = tail.last.y - p.y;
        join(p, tail.last, dx, dy, Math.hypot(dx, dy));
      }
      tail.tick = stage.ticks;
      tail.last = p;
    },
  };
}

export type ConnectOptions = {
  distance?: number;
  width?: number;
  opacity?: number;
  color?: string;
  maxLinks?: number;
};

/** Draw local links on Canvas 2D and WebGL. Limit links per particle for dense fields. */
export function connect({
  distance = 100,
  width = 1,
  opacity = 0.3,
  color,
  maxLinks = 12,
}: ConnectOptions = {}): Behavior {
  positive(distance, "connection distance");
  positive(width, "line width");
  if (!(opacity >= 0 && opacity <= 1) || !Number.isSafeInteger(maxLinks) || maxLinks < 0) {
    throw new RangeError(
      "hurrah: opacity must be between zero and one and maxLinks must be a nonnegative integer"
    );
  }
  const links = new WeakMap<Particle, Particle[]>();
  const index = neighbors(
    distance,
    (a, b) => {
      links.get(a)!.push(b);
    },
    maxLinks
  );
  return {
    step(p) {
      const list = links.get(p);
      if (list) {
        list.length = 0;
      } else {
        links.set(p, []);
      }
      index(p);
    },
    dispose(p) {
      links.delete(p);
    },
    under(ctx, p, look, ratio) {
      const list = links.get(p);
      if (!list || list.length === 0) {
        return;
      }
      ctx.save();
      ctx.strokeStyle = color ?? look.color;
      ctx.lineWidth = width * ratio;
      ctx.globalAlpha *= opacity;
      ctx.beginPath();
      for (const q of list) {
        if (!links.has(q) || q.owner.left <= 0) {
          continue;
        }
        ctx.moveTo(p.x * ratio, p.y * ratio);
        ctx.lineTo(q.x * ratio, q.y * ratio);
      }
      ctx.stroke();
      ctx.restore();
    },
    segments(draw, p, look) {
      const list = links.get(p);
      if (!list) {
        return;
      }
      for (const q of list) {
        if (links.has(q) && q.owner.left > 0) {
          draw(p.x, p.y, q.x, q.y, width, color ?? look.color, opacity);
        }
      }
    },
  };
}
