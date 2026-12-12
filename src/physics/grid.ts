import type { Stage } from "../stage.ts";
import type { Particle } from "../types.ts";

type Pair = (a: Particle, b: Particle, dx: number, dy: number, distance: number) => void;

type Grid = {
  tick: number;
  size: number;
  heads: Int32Array;
  next: Int32Array;
  columns: Int32Array;
  rows: Int32Array;
  particles: Particle[];
};

function createGrid(capacity: number): Grid {
  // A fixed hash table avoids allocating a list for each occupied cell at every step.
  const length = 2 ** Math.ceil(Math.log2(Math.max(16, capacity)));
  return {
    tick: -1,
    size: 1,
    heads: new Int32Array(length * 2),
    next: new Int32Array(length),
    columns: new Int32Array(length),
    rows: new Int32Array(length),
    particles: [],
  };
}

function slot(x: number, y: number, grid: Grid) {
  return (Math.imul(x, 73_856_093) ^ Math.imul(y, 19_349_663)) & (grid.heads.length - 1);
}

/**
 * Each behavior instance owns a group per canvas. Index particles as their step finishes,
 * so only live, already advanced neighbors participate. Each pair visits the callback once.
 * A dynamic cell size lets collision checks include larger pieces without a fixed radius cap.
 */
export function neighbors(
  range: number | ((stage: Stage) => number),
  pair: Pair,
  limit?: number
): (p: Particle) => void {
  const grids = new WeakMap<Stage, Grid>();
  return (p) => {
    const { stage } = p.batch;
    let grid = grids.get(stage);
    if (!grid || (grid.tick !== stage.ticks && grid.next.length < stage.particles.length)) {
      grid = createGrid(stage.particles.length);
      grids.set(stage, grid);
    }
    if (grid.tick !== stage.ticks) {
      grid.tick = stage.ticks;
      grid.size = typeof range === "number" ? range : range(stage);
      grid.particles.length = 0;
      grid.heads.fill(-1);
    }
    const x = Math.floor(p.x / grid.size);
    const y = Math.floor(p.y / grid.size);
    let remaining = limit ?? Infinity;
    for (let d = -1; d <= 1 && remaining > 0; d++) {
      for (let e = -1; e <= 1 && remaining > 0; e++) {
        const col = x + d;
        const row = y + e;
        let index = grid.heads[slot(col, row, grid)]!;
        while (index !== -1 && remaining > 0) {
          const q = grid.particles[index]!;
          if (
            grid.columns[index] === col &&
            grid.rows[index] === row &&
            q !== p &&
            q.batch?.stage === stage &&
            q.owner.left > 0
          ) {
            const dx = q.x - p.x;
            const dy = q.y - p.y;
            const square = dx * dx + dy * dy;
            if (square <= grid.size * grid.size) {
              pair(p, q, dx, dy, Math.sqrt(square));
              remaining--;
            }
          }
          index = grid.next[index]!;
        }
      }
    }
    const cell = slot(x, y, grid);
    const index = grid.particles.length;
    // A duplicated behavior in the same list must never create a cyclic chain.
    if (index >= grid.next.length) {
      return;
    }
    grid.columns[index] = x;
    grid.rows[index] = y;
    grid.next[index] = grid.heads[cell]!;
    grid.heads[cell] = index;
    grid.particles.push(p);
  };
}
