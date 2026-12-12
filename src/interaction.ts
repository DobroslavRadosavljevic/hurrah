import { spring } from "./physics.ts";
import { signal } from "./stage.ts";
import type { Behavior, Particle } from "./types.ts";
import { nonnegative } from "./validate.ts";
import { boxOf, locate, watchPointer } from "./world.ts";
import type { Target } from "./world.ts";

export { interactive, type InteractiveOptions } from "./interaction/pointer.ts";

type Point = { x: number; y: number };

function position(p: Particle, x: number, y: number) {
  p.x = x;
  p.y = y;
  p.vx = x - p.px;
  p.vy = y - p.py;
}

/** Circle a moving target at a constant radius in CSS pixels. Positive speed is clockwise in turns per second. */
export function orbit(
  target: Target,
  { radius = 50, speed = 0.5 }: { radius?: number; speed?: number } = {}
): Behavior {
  nonnegative("radius", radius);
  return {
    step(p) {
      const center = locate(target, p);
      if (!center) {
        return;
      }
      const t = (p.seed + p.age * speed) * 2 * Math.PI;
      position(p, center.x + Math.cos(t) * radius, center.y + Math.sin(t) * radius);
    },
  };
}

export type PathOptions = {
  to: Target;
  /** Signed midpoint displacement as a share of the distance to the destination. */
  curve?: number;
  /** Seconds before movement starts. */
  after?: number;
  /** Seconds spent traveling. By default use the remaining life. */
  duration?: number;
  ease?: (progress: number) => number;
  absorb?: boolean;
};

/** Move each particle along a quadratic arc and send arrive once, even if the target then moves. */
export function followPath({
  to,
  curve = 0,
  after = 0,
  duration,
  ease,
  absorb = false,
}: PathOptions): Behavior {
  nonnegative("after", after);
  if (duration !== undefined) {
    nonnegative("duration", duration);
  }
  const starts = new WeakMap<Particle, Point & { arrived: boolean }>();
  return {
    init(p) {
      starts.set(p, { x: p.x, y: p.y, arrived: false });
    },
    step(p) {
      const start = starts.get(p);
      if (!start) {
        return undefined;
      }
      const end = locate(to, p);
      if (!end || p.age < after) {
        position(p, start.x, start.y);
        return undefined;
      }
      const seconds = duration ?? Math.max(0, p.life - after - 1 / 60);
      const progress = seconds === 0 ? 1 : Math.min(1, (p.age - after) / seconds);
      const t = progress === 1 ? 1 : (ease?.(progress) ?? progress);
      const bend = 4 * curve * t * (1 - t);
      const dx = end.x - start.x;
      const dy = end.y - start.y;
      position(p, start.x + dx * t - dy * bend, start.y + dy * t + dx * bend);
      if (progress === 1 && !start.arrived) {
        start.arrived = true;
        signal(p, "arrive");
        if (absorb) {
          return false;
        }
      }
      return undefined;
    },
    dispose(p) {
      starts.delete(p);
    },
  };
}

/** Follow target movement while keeping the particle's initial offset from the target. */
export function attach(target: Target): Behavior {
  const offsets = new WeakMap<Particle, Point>();
  function capture(p: Particle) {
    const center = locate(target, p);
    if (center) {
      offsets.set(p, { x: p.x - center.x, y: p.y - center.y });
    }
  }
  return {
    init: capture,
    step(p) {
      const offset = offsets.get(p);
      if (!offset) {
        capture(p);
        return;
      }
      const center = locate(target, p);
      if (center) {
        position(p, center.x + offset.x, center.y + offset.y);
      }
    },
    dispose(p) {
      offsets.delete(p);
    },
  };
}

/** Catch the top face, keeping an offset in the element's local space while it moves. */
function surface(element: Element | undefined, speed: number): Behavior {
  const offsets = new WeakMap<Particle, number>();
  return {
    step(p, width, height) {
      const box = element ? boxOf(element, p) : undefined;
      const left = box?.left ?? 0;
      const right = box?.right ?? width;
      const top = (box?.top ?? height) - (Math.max(p.w, p.h) * p.scale) / 2;
      let offset = offsets.get(p);
      if (offset === undefined) {
        if (p.py > top || p.y < top || p.x < left || p.x > right || p.vy < 0) {
          return;
        }
        offset = p.x - left;
        const detail = { element, speed: p.vy, normal: { x: 0, y: -1 } };
        signal(p, "hit", detail);
        signal(p, "land", detail);
      } else {
        offset += speed;
      }
      p.x = left + offset;
      p.y = top;
      p.vx = speed;
      p.vy = 0;
      if (p.x < left || p.x > right) {
        offsets.delete(p);
      } else {
        offsets.set(p, offset);
      }
    },
    dispose(p) {
      offsets.delete(p);
    },
  };
}

/** Land on a moving element or the canvas floor. */
export function stick(element?: Element): Behavior {
  return surface(element, 0);
}

/** Slide along the top edge until reaching a side. Positive speed moves to the right. */
export function slide(element?: Element, { speed = 1 }: { speed?: number } = {}): Behavior {
  return surface(element, speed);
}

/** Repel near a rectangular obstacle and push particles that cross it back out. */
export function avoid(
  element: Element,
  { radius = 50, strength = 0.6 }: { radius?: number; strength?: number } = {}
): Behavior {
  nonnegative("radius", radius);
  return {
    step(p) {
      const box = boxOf(element, p);
      const padding = (Math.max(p.w, p.h) * p.scale) / 2;
      const left = box.left - padding - p.x;
      const right = p.x - box.right - padding;
      const top = box.top - padding - p.y;
      const bottom = p.y - box.bottom - padding;
      const distance = Math.max(left, right, top, bottom);
      if (distance >= radius) {
        return;
      }
      const x = distance === left ? -1 : distance === right ? 1 : 0;
      const y = x === 0 ? (distance === top ? -1 : 1) : 0;
      if (distance < 0) {
        p.x -= distance * x;
        p.y -= distance * y;
        if (x === 0) {
          p.vy = 0;
        } else {
          p.vx = 0;
        }
      }
      const push = distance <= 0 ? strength : strength * (1 - distance / radius);
      p.vx += push * x;
      p.vy += push * y;
    },
  };
}

function wrapped(value: number, length: number, padding: number) {
  const span = length + 2 * padding;
  if (span <= 0 || (value >= -padding && value <= length + padding)) {
    return value;
  }
  return ((((value + padding) % span) + span) % span) - padding;
}

/** Re-enter through the opposite edge. Reset the old position to avoid drawing across the canvas. */
export function wrap({
  x = true,
  y = true,
  padding = 0,
}: { x?: boolean; y?: boolean; padding?: number } = {}): Behavior {
  nonnegative("padding", padding);
  return {
    step(p, width, height) {
      const nextX = x ? wrapped(p.x, width, padding) : p.x;
      const nextY = y ? wrapped(p.y, height, padding) : p.y;
      if (nextX !== p.x) {
        p.px = p.x = nextX;
      }
      if (nextY !== p.y) {
        p.py = p.y = nextY;
      }
    },
  };
}

/** Pull nearby particles in, then hold them on the target. */
export function magnet(
  target: Target,
  {
    radius = 100,
    strength = 0.1,
    snap = 2,
  }: { radius?: number; strength?: number; snap?: number } = {}
): Behavior {
  nonnegative("radius", radius);
  nonnegative("snap", snap);
  const held = new WeakSet<Particle>();
  return {
    init(p) {
      held.delete(p);
    },
    step(p) {
      const center = locate(target, p);
      if (!center) {
        return;
      }
      const dx = center.x - p.x;
      const dy = center.y - p.y;
      const distance = Math.hypot(dx, dy);
      if (held.has(p) || distance <= snap) {
        p.x = center.x;
        p.y = center.y;
        p.vx = p.vy = 0;
        if (!held.has(p)) {
          held.add(p);
          signal(p, "arrive");
        }
      } else if (distance <= radius) {
        p.vx = (p.vx + dx * strength) * 0.76;
        p.vy = (p.vy + dy * strength) * 0.76;
      }
    },
    dispose(p) {
      held.delete(p);
    },
  };
}

/** Spring toward the last observed pointer position. */
export function followPointer({
  strength = 0.08,
  damping = 0.85,
}: { strength?: number; damping?: number } = {}): Behavior {
  watchPointer();
  return spring("pointer", { stiffness: strength, damping });
}

/** One impulse away from a point or in a seeded random direction. Time is in seconds. */
export function scatter({
  from,
  speed = 6,
  after = 0,
}: { from?: Target; speed?: number; after?: number } = {}): Behavior {
  nonnegative("after", after);
  const fired = new WeakSet<Particle>();
  return {
    init(p) {
      fired.delete(p);
    },
    step(p) {
      if (fired.has(p) || p.age < after) {
        return;
      }
      const center = from === undefined ? undefined : locate(from, p);
      if (from !== undefined && !center) {
        return;
      }
      const angle =
        center && (center.x !== p.x || center.y !== p.y)
          ? Math.atan2(p.y - center.y, p.x - center.x)
          : p.seed * 2 * Math.PI;
      p.vx += Math.cos(angle) * speed;
      p.vy += Math.sin(angle) * speed;
      fired.add(p);
    },
    dispose(p) {
      fired.delete(p);
    },
  };
}

/** Hold position and rotation without stopping the particle's lifetime clock. */
export function freeze({
  after = 0,
  duration,
}: { after?: number; duration?: number } = {}): Behavior {
  nonnegative("after", after);
  if (duration !== undefined) {
    nonnegative("duration", duration);
  }
  const held = new WeakMap<
    Particle,
    { vx: number; vy: number; angle: number; flip: number; roll: number }
  >();
  return {
    init(p) {
      held.delete(p);
    },
    step(p) {
      if (p.age < after || (duration !== undefined && p.age >= after + duration)) {
        return;
      }
      let at = held.get(p);
      if (!at) {
        at = {
          vx: p.vx,
          vy: p.vy,
          angle: p.angle - p.spin,
          flip: p.flip - p.flipSpeed,
          roll: p.roll - p.rollSpeed,
        };
        held.set(p, at);
      }
      p.x = p.px;
      p.y = p.py;
      p.vx = at.vx;
      p.vy = at.vy;
      p.angle = at.angle;
      p.flip = at.flip;
      p.roll = at.roll;
    },
    dispose(p) {
      held.delete(p);
    },
  };
}

/** Start the journey back after a delay in seconds. Ease toward the original launch coordinates. */
export function returnToOrigin({ after = 0.5 }: { after?: number } = {}): Behavior {
  nonnegative("after", after);
  const starts = new WeakMap<Particle, Point & { from?: Point }>();
  return {
    init(p) {
      starts.set(p, { x: p.x, y: p.y });
    },
    step(p) {
      const start = starts.get(p);
      if (!start || p.age < after) {
        return;
      }
      start.from ??= { x: p.x, y: p.y };
      const duration = p.life - after - 1 / 60;
      const t = duration <= 0 ? 1 : Math.min(1, (p.age - after) / duration);
      const mix = t * t * (3 - 2 * t);
      position(
        p,
        start.from.x + (start.x - start.from.x) * mix,
        start.from.y + (start.y - start.from.y) * mix
      );
    },
    dispose(p) {
      starts.delete(p);
    },
  };
}
