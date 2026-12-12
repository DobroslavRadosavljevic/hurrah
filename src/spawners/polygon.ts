import type { SpawnerPoint as Point } from "../spawners.ts";
import type { Spawner } from "../types.ts";

function cross(a: Point, b: Point, c: Point) {
  return (b.x - a.x) * (c.y - a.y) - (b.y - a.y) * (c.x - a.x);
}

/** Split a simple polygon into triangles once, then choose triangles in proportion to area. */
export function polygon(vertices: readonly Point[]): Spawner {
  const points = [...vertices];
  if (points.length > 1 && points[0]!.x === points.at(-1)!.x && points[0]!.y === points.at(-1)!.y) {
    points.pop();
  }
  const signedArea = points.reduce(
    (sum, p, i) => sum + cross(points[0]!, p, points[(i + 1) % points.length]!),
    0
  );
  if (!Number.isFinite(signedArea) || signedArea === 0) {
    throw new RangeError("hurrah polygon: supply a polygon with nonzero area.");
  }
  if (signedArea < 0) {
    points.reverse();
  }
  const triangles: { a: Point; b: Point; c: Point; end: number }[] = [];
  let total = 0;
  while (points.length >= 3) {
    const before = points.length;
    for (let i = 0; i < points.length; i++) {
      const a = points.at(i - 1)!;
      const b = points[i]!;
      const c = points[(i + 1) % points.length]!;
      const area = cross(a, b, c);
      if (area < 0) {
        continue;
      }
      if (area > 0) {
        if (
          points.some(
            (p) =>
              p !== a &&
              p !== b &&
              p !== c &&
              cross(a, b, p) >= 0 &&
              cross(b, c, p) >= 0 &&
              cross(c, a, p) >= 0
          )
        ) {
          continue;
        }
        total += area;
        triangles.push({ a, b, c, end: total });
      }
      points.splice(i, 1);
      break;
    }
    if (points.length === before) {
      throw new RangeError("hurrah polygon: edges must not cross.");
    }
  }
  return (random) => {
    const roll = random() * total;
    const { a, b, c } = triangles.find((triangle) => roll < triangle.end) ?? triangles.at(-1)!;
    const t = Math.sqrt(random());
    const u = random() * t;
    return {
      x: a.x * (1 - t) + b.x * (t - u) + c.x * u,
      y: a.y * (1 - t) + b.y * (t - u) + c.y * u,
    };
  };
}
