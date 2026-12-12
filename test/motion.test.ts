import { expect, test } from "bun:test";

import { over } from "../src/behaviors/over.ts";
import { sprite } from "../src/shapes/sprite.ts";
import { seeded } from "../src/spawn.ts";
import { arc, bezier, disk, grid, polygon, spiral } from "../src/spawners.ts";
import { sample } from "../src/spawners/sample.ts";
import { dissolve, morph, reveal } from "../src/transformations.ts";
import type { Look, Particle } from "../src/types.ts";

const center = { x: 20, y: 30 };
const offset = { x: 0, y: 0 };
test("keyframes honor explicit timing, units and normalized lifetime", () => {
  const behavior = over({
    size: [
      [0, 0],
      [0.2, 2],
      [1, 1],
    ],
    rotation: [0, 180],
    wind: [0, 0.5],
    gravity: [1, 0],
  });
  const p = { age: 1, life: 5 } as Particle;
  const look: Look = { scale: 2, alpha: 1, color: "#fff", blend: "source-over" };
  behavior.look?.(p, look);
  behavior.step?.(p, 0, 0);
  expect(look.scale).toBe(4);
  expect(look.rotation).toBeCloseTo(Math.PI / 5);
  expect(p.wind).toBeCloseTo(0.1);
  expect(p.gravity).toBeCloseTo(0.176);
  expect(() =>
    over({
      size: [
        [0.5, 2],
        [0.5, 3],
      ],
    })
  ).toThrow();
  expect(() => over({ color: [] })).toThrow();
});
test("sampling rejects non-advancing loops before accessing the DOM", () => {
  for (const gap of [0, -1, 0.5, Number.NaN, Infinity]) {
    expect(() => sample("x", { box: { ...center, width: 50, height: 25 }, gap })).toThrow(
      RangeError
    );
  }
  expect(() => sprite("bad", { frames: 0 })).toThrow(RangeError);
  expect(() => sprite("bad", { frames: 8, columns: 0 })).toThrow(RangeError);
});
test("local spawners keep canvas coordinates and repeat with a seed", () => {
  const diskStart = disk(center, 10);
  expect(diskStart(seeded(5), 0, center)).toEqual(diskStart(seeded(5), 0, offset));
  const top = arc(center, 10, 90, 90)(seeded(10), 0, offset);
  expect(top.y).toBeCloseTo(20);
  expect(top.angle).toBe(90);
  const rows = grid({ ...center, width: 20, height: 30 }, { rows: 3, columns: 2 });
  expect(rows(Math.random, 5, offset)).toEqual({ x: 35, y: 55 });
  expect(rows(Math.random, 6, offset)).toEqual(rows(Math.random, 0, offset));
  const curve = bezier([offset, { x: 10, y: 30 }, { x: 20, y: 0 }]);
  expect(curve(() => 0.5, 1, offset)).toEqual({ x: 10, y: 15 });
  const start = spiral({ center, radius: 100, turns: 2, count: 24 });
  expect(start(Math.random, 23, offset).x).toBeCloseTo(120);
});
test("concave polygons never spawn in their empty corner", () => {
  const shape = polygon([
    offset,
    { x: 10, y: 0 },
    { x: 10, y: 1 },
    { x: 1, y: 1 },
    { x: 1, y: 10 },
    { x: 0, y: 10 },
  ]);
  const random = seeded(13);
  for (let i = 0; i < 200; i++) {
    const { x, y } = shape(random, i, offset);
    expect(x >= 0 && y >= 0 && x <= 10 && y <= 10 && (x <= 1 || y <= 1)).toBe(true);
  }
  expect(() => polygon([offset, offset, offset])).toThrow();
});
test("transform helpers resolve during server rendering", async () => {
  await dissolve("hello");
  await reveal("hello");
  await morph({ from: "before", to: "after" });
});
