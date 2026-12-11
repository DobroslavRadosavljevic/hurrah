import { describe, expect, test } from "bun:test";

import { at } from "../src/behaviors/curve.ts";
import { align, burst, collide, on, rect, seeded, stream, trail } from "../src/index.ts";
import type { Batch } from "../src/spawn.ts";
import { ALIVE, DEAD, OUT, signal, step } from "../src/stage.ts";
import type { Particle } from "../src/types.ts";

const particle = (overrides: Partial<Particle> = {}): Particle => ({
  x: 100,
  y: 100,
  px: 100,
  py: 100,
  vx: 0,
  vy: -15,
  angle: 0,
  spin: 0,
  flip: 0,
  flipSpeed: 0,
  roll: 0,
  rollSpeed: 0,
  shade: 0,
  sway: 0,
  swaySpeed: 0,
  swayWidth: 0,
  age: 0,
  life: 10,
  fade: 0.6,
  w: 8,
  h: 8,
  color: "#000",
  scale: 1,
  drag: 0.94,
  gravity: 0.22,
  wind: 0,
  seed: 0.5,
  page: false,
  shape: rect(),
  behaviors: [],
  depth: 0,
  state: undefined,
  owner: { left: 1, done: () => {} },
  batch: { stage: { left: 0, top: 0 } } as unknown as Batch,
  ...overrides,
});

describe("step", () => {
  test("a throw up slows, turns and falls at the steady speed gravity / (1 - drag)", () => {
    const p = particle();
    for (let index = 0; index < 400; index++) {
      step(p, 10_000, 100_000);
    }
    expect(p.vy).toBeCloseTo(0.22 / 0.06, 3);
  });

  test("keeps the last place, so a frame can draw between two steps", () => {
    const p = particle();
    step(p, 1000, 1000);
    expect(p.py).toBe(100);
    expect(p.y).toBeLessThan(100);
  });

  test("a particle waiting for its turn only ages", () => {
    const p = particle({ age: -0.05 });
    expect(step(p, 1000, 1000)).toBe(ALIVE);
    expect(p.y).toBe(100);
  });

  test("ends with its life, under the bottom, and past a side", () => {
    expect(step(particle({ age: 10 }), 1000, 1000)).toBe(DEAD);
    expect(step(particle({ y: 1041 }), 1000, 1000)).toBe(OUT);
    expect(step(particle({ x: -101 }), 1000, 1000)).toBe(OUT);
    expect(step(particle({ x: 1101 }), 1000, 1000)).toBe(OUT);
  });

  test("a rising particle ends once it is over the top with nothing to pull it back", () => {
    expect(step(particle({ y: -41, vy: -1, gravity: -0.05 }), 1000, 1000)).toBe(OUT);
    // Thrown up but falling back (gravity down): it stays, confetti comes back into view.
    expect(step(particle({ y: -41, vy: -1, gravity: 0.22 }), 1000, 1000)).toBe(ALIVE);
  });

  test("a behavior's step runs after the physics and can end the particle", () => {
    const seen: number[] = [];
    const p = particle({
      behaviors: [
        {
          step: (q) => {
            seen.push(q.y);
          },
        },
        { step: () => false },
      ],
    });
    expect(step(p, 1000, 1000)).toBe(DEAD);
    expect(seen[0]).toBeLessThan(100);
  });

  test("collide keeps a falling particle on the floor", () => {
    const p = particle({ y: 990, vy: 20, behaviors: [collide({ edges: ["floor"] })] });
    step(p, 1000, 1000);
    expect(p.y).toBeLessThanOrEqual(1000);
    expect(p.vy).toBeLessThan(0);
  });

  test("collide stops particles on an element's top and side, and lets out one that starts inside", () => {
    const card = {
      getBoundingClientRect: () => ({ left: 200, top: 300, right: 400, bottom: 400 }),
    } as unknown as Element;
    const behaviors = [collide({ with: [card], bounce: 0 })];
    const falling = particle({ x: 300, y: 280, px: 300, py: 280, vy: 30, gravity: 0, behaviors });
    step(falling, 1000, 1000);
    expect(falling.y).toBeLessThan(300);
    expect(falling.vy).toBe(-0);
    const sideways = particle({
      x: 180,
      y: 350,
      px: 180,
      py: 350,
      vx: 30,
      vy: 0,
      gravity: 0,
      behaviors,
    });
    step(sideways, 1000, 1000);
    expect(sideways.x).toBeLessThan(200);
    const inside = particle({
      x: 300,
      y: 350,
      px: 300,
      py: 350,
      vx: 0,
      vy: -5,
      gravity: 0,
      behaviors,
    });
    step(inside, 1000, 1000);
    expect(inside.vy).toBeLessThan(0);
  });

  test("trail stores the last places in a ring", () => {
    const behavior = trail({ length: 3 });
    const p = particle({ behaviors: [behavior] });
    behavior.init!(p);
    for (let index = 0; index < 5; index++) {
      step(p, 1000, 1000);
    }
    const { points } = (p.state as { track: { points: Float32Array } }).track;
    expect(points.length).toBe(6);
    expect([points[1], points[3], points[5]].every((y) => y! < 100)).toBe(true);
  });

  test("wind pushes sideways up to wind / (1 - drag)", () => {
    const p = particle({ wind: 0.06 });
    for (let index = 0; index < 400; index++) {
      step(p, 1e9, 1e9);
    }
    expect(p.vx).toBeCloseTo(1, 3);
  });
});

test("a seed gives the same numbers every time", () => {
  const a = seeded(42);
  const b = seeded(42);
  const first = [a(), a(), a()];
  expect([b(), b(), b()]).toEqual(first);
  expect(first.every((value) => value >= 0 && value < 1)).toBe(true);
  expect(seeded(43)()).not.toBe(first[0]);
});

test("on() hears events, and collide sends land on a hard hit", () => {
  const heard: string[] = [];
  const p = particle({
    y: 990,
    vy: 20,
    behaviors: [
      collide({ edges: ["floor"] }),
      on("land", () => {
        heard.push("land");
      }),
    ],
  });
  step(p, 1000, 1000);
  expect(heard).toEqual(["land"]);
  signal(p, "custom");
  expect(heard).toEqual(["land"]);
  // An aborted burst's particles send nothing.
  p.owner.left = 0;
  signal(p, "land");
  expect(heard).toEqual(["land"]);
});

test("align points a particle the way it moves", () => {
  const p = particle({ vx: 0, vy: -10, gravity: 0, behaviors: [align()] });
  step(p, 1000, 1000);
  expect(p.angle).toBeCloseTo(-Math.PI / 2, 1);
});

test("stops spread evenly over a life", () => {
  expect(at([1, 0], 0.25)).toBeCloseTo(0.75);
  expect(at([0, 1, 1, 0], 0.5)).toBe(1);
  expect(at([0, 1, 1, 0], 1)).toBe(0);
  expect(at([0.4], 0.7)).toBe(0.4);
});

test("burst() and stream() do nothing on the server", async () => {
  await Promise.resolve();
  expect(typeof window).toBe("undefined");
  expect(burst()).resolves.toBeUndefined();
  expect(stream({ rate: 10 }).done).resolves.toBeUndefined();
});
