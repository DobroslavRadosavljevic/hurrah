import { describe, expect, test } from "bun:test";

import { burst, rect } from "../src/index.ts";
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
  shape: rect(),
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

  test("wind pushes sideways up to wind / (1 - drag)", () => {
    const p = particle({ wind: 0.06 });
    for (let index = 0; index < 400; index++) step(p, 1e9, 1e9);
    expect(p.vx).toBeCloseTo(1, 3);
  });
});

test("burst() resolves at once and draws nothing on the server", async () => {
  expect(typeof window).toBe("undefined");
  await expect(burst()).resolves.toBeUndefined();
});
