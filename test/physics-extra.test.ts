import { expect, test } from "bun:test";

import {
  collideParticles,
  connect,
  constrain,
  flock,
  limitVelocity,
  mass,
  noise,
  radialGravity,
  spring,
  zone,
} from "../src/physics.ts";
import type { Behavior, Particle } from "../src/types.ts";

const makeGroup = (...behaviors: Behavior[]) => {
  const stage = { ticks: 0, particles: [] as Particle[], left: 0, top: 0 };
  const make = (x: number, vx = 0) => {
    const p = {
      x,
      y: 10,
      vx,
      vy: 0,
      age: 0,
      w: 10,
      h: 10,
      scale: 1,
      owner: { left: 1 },
      batch: { stage },
      behaviors,
    } as unknown as Particle;
    stage.particles.push(p);
    for (const behavior of behaviors) {
      behavior.init?.(p);
    }
    return p;
  };
  return {
    make,
    tick() {
      stage.ticks++;
      for (const p of stage.particles) {
        for (const behavior of behaviors) {
          behavior.step?.(p, 300, 200);
        }
      }
    },
  };
};

test("a pair across a cell boundary has one elastic collision, conserving momentum", () => {
  const heard: Particle[] = [];
  const group = makeGroup(collideParticles({ bounce: 1, friction: 0 }), {
    event(_, name, detail) {
      if (name === "collision" && detail?.other) {
        heard.push(detail.other);
      }
    },
  });
  const a = group.make(19, 3);
  const b = group.make(26, -1);
  mass(3).init!(b);
  group.tick();
  expect(a.vx).toBeCloseTo(-3);
  expect(b.vx).toBeCloseTo(1);
  expect(a.vx + 3 * b.vx).toBeCloseTo(0);
  expect(b.x - a.x).toBeCloseTo(10);
  expect(heard).toHaveLength(2);
  expect(heard.includes(a) && heard.includes(b)).toBe(true);
  group.tick();
  expect(heard).toHaveLength(2);
});

test("shared forces ignore other canvases, handle negative cells and separate coincident centers", () => {
  const behavior = collideParticles();
  const first = makeGroup(behavior);
  const second = makeGroup(behavior);
  const a = first.make(-3);
  const b = first.make(-3);
  const c = second.make(-3);
  first.tick();
  second.tick();
  expect(Math.hypot(a.x - b.x, a.y - b.y)).toBeCloseTo(10);
  expect(c.x).toBe(-3);
});

test("flocking steers close neighbors apart without touching distant particles", () => {
  const group = makeGroup(flock({ radius: 25, separation: 10 }));
  const a = group.make(-1);
  const b = group.make(1);
  const far = group.make(99);
  group.tick();
  expect(a.vx).toBeLessThan(0);
  expect(b.vx).toBeGreaterThan(0);
  expect(far.vx).toBe(0);
});

test("a chain only constrains consecutive members, local links obey their cutoff", () => {
  const group = makeGroup(constrain({ chain: true, length: 10, stiffness: 1, distance: 25 }));
  const a = group.make(0);
  const b = group.make(10);
  const c = group.make(20);
  group.tick();
  expect([a.x, b.x, c.x]).toEqual([0, 10, 20]);
  const pair = makeGroup(constrain({ distance: 25, length: 10, stiffness: 1 }));
  const left = pair.make(0);
  const right = pair.make(20);
  const far = pair.make(50);
  pair.tick();
  expect(right.x - left.x).toBeCloseTo(10);
  expect(far.x).toBe(50);
});

test("connection drawing is one segment per pair, even over multiple steps", () => {
  const links = connect({ distance: 18 });
  const group = makeGroup(links);
  const points = [group.make(-1), group.make(1), group.make(100)];
  group.tick();
  group.tick();
  let strokes = 0;
  const context = {
    globalAlpha: 1,
    beginPath() {},
    moveTo() {},
    lineTo() {},
    stroke() {
      strokes++;
    },
    save() {},
    restore() {},
  } as unknown as CanvasRenderingContext2D;
  for (const p of points) {
    links.under!(context, p, { alpha: 1, scale: 1, color: "red", blend: "source-over" }, 2);
  }
  expect(strokes).toBe(1);
});

test("zones emit once per crossing and only apply force inside", () => {
  const events: string[] = [];
  const group = makeGroup(
    zone(
      { x: 0, y: 0, width: 20, height: 30 },
      spring(() => ({ x: 20, y: 10 }))
    ),
    {
      event(_, name) {
        events.push(name);
      },
    }
  );
  const p = group.make(1);
  group.tick();
  group.tick();
  expect(p.vx).toBeGreaterThan(0);
  p.x = 40;
  p.vx = 0;
  group.tick();
  group.tick();
  expect(events).toEqual(["enterZone", "exitZone"]);
  expect(p.vx).toBe(0);
});

test("finite force near a gravity center and bounded noise", () => {
  const group = makeGroup(
    radialGravity(() => ({ x: 10, y: 10 })),
    noise(),
    limitVelocity(1)
  );
  const p = group.make(10, 30);
  group.tick();
  expect(Math.hypot(p.vx, p.vy)).toBeCloseTo(1);
  expect(() => mass(0)).toThrow();
  expect(() => connect({ distance: 0 })).toThrow();
});

test("dense connection sets stop at their link budget without losing the next cell's points", () => {
  const links = connect({ distance: 30, maxLinks: 3 });
  const group = makeGroup(links);
  const points = Array.from({ length: 100 }, (_, i) => group.make(i % 3));
  const isolated = group.make(70);
  group.tick();
  let segments = 0;
  const look = { alpha: 1, scale: 1, color: "red", blend: "source-over" } as const;
  const count = () => {
    segments++;
  };
  for (const p of points) {
    links.segments!(count, p, look);
  }
  expect(segments).toBe(1 + 2 + 97 * 3);
  links.segments!(count, isolated, look);
  expect(segments).toBe(1 + 2 + 97 * 3);
});
