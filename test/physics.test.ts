import { describe, expect, test } from "bun:test";

import { at } from "../src/behaviors/curve.ts";
import { bounce, burst, rect, stream, trail } from "../src/index.ts";
import { step } from "../src/stage.ts";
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
  state: undefined,
  owner: { left: 1, done: () => {} },
  ...overrides,
});

describe("step", () => {
  test("a throw up slows, turns and falls at the steady speed gravity / (1 - drag)", () => {
    const p = particle();
    for (let index = 0; index < 400; index++) step(p, 10_000, 100_000);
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
    expect(step(p, 1000, 1000)).toBe(true);
    expect(p.y).toBe(100);
  });

  test("ends with its life, under the bottom, and past a side", () => {
    expect(step(particle({ age: 10 }), 1000, 1000)).toBe(false);
    expect(step(particle({ y: 1041 }), 1000, 1000)).toBe(false);
    expect(step(particle({ x: -101 }), 1000, 1000)).toBe(false);
    expect(step(particle({ x: 1101 }), 1000, 1000)).toBe(false);
  });

  test("a rising particle ends once it is over the top with nothing to pull it back", () => {
    expect(step(particle({ y: -41, vy: -1, gravity: -0.05 }), 1000, 1000)).toBe(false);
    // Thrown up but falling back (gravity down): it stays, confetti comes back into view.
    expect(step(particle({ y: -41, vy: -1, gravity: 0.22 }), 1000, 1000)).toBe(true);
  });

  test("a behavior's step runs after the physics and can end the particle", () => {
    const seen: number[] = [];
    const p = particle({ behaviors: [{ step: (q) => void seen.push(q.y) }, { step: () => false }] });
    expect(step(p, 1000, 1000)).toBe(false);
    expect(seen[0]).toBeLessThan(100);
  });

  test("bounce keeps a falling particle on the floor", () => {
    const p = particle({ y: 990, vy: 20, behaviors: [bounce()] });
    step(p, 1000, 1000);
    expect(p.y).toBeLessThanOrEqual(1000);
    expect(p.vy).toBeLessThan(0);
  });

  test("trail stores the last places in a ring", () => {
    const behavior = trail({ length: 3 });
    const p = particle({ behaviors: [behavior] });
    behavior.init!(p);
    for (let index = 0; index < 5; index++) step(p, 1000, 1000);
    const { points } = (p.state as { track: { points: Float32Array } }).track;
    expect(points.length).toBe(6);
    expect([points[1], points[3], points[5]].every((y) => y! < 100)).toBe(true);
  });

  test("wind pushes sideways up to wind / (1 - drag)", () => {
    const p = particle({ wind: 0.06 });
    for (let index = 0; index < 400; index++) step(p, 1e9, 1e9);
    expect(p.vx).toBeCloseTo(1, 3);
  });
});

test("stops spread evenly over a life", () => {
  expect(at([1, 0], 0.25)).toBeCloseTo(0.75);
  expect(at([0, 1, 1, 0], 0.5)).toBe(1);
  expect(at([0, 1, 1, 0], 1)).toBe(0);
  expect(at([0.4], 0.7)).toBe(0.4);
});

test("burst() and stream() do nothing on the server", async () => {
  expect(typeof window).toBe("undefined");
  await expect(burst()).resolves.toBeUndefined();
  await expect(stream({ rate: 10 }).done).resolves.toBeUndefined();
});
