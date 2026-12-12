import { explode } from "../behaviors/explode.ts";
import { over } from "../behaviors/over.ts";
import { trail } from "../behaviors/trail.ts";
import { burst } from "../burst.ts";
import { sizeOf } from "../edges.ts";
import { preset } from "../preset.ts";
import type { Preset } from "../preset.ts";
import { sequence } from "../sequence.ts";
import { circle } from "../shapes/circle.ts";
import { seeded } from "../spawn.ts";
import { stages } from "../stage.ts";

const PALETTES = [
  ["#ff5e7e", "#ffd1dc"],
  ["#ffb020", "#fff1c2"],
  ["#38bdf8", "#e0f2fe"],
  ["#8b5cf6", "#ede9fe"],
  ["#3ddc97", "#d1fae5"],
];

const spark = circle({ size: [3, 5], flip: false });

/**
 * A real show: six shells rise from the bottom of the page on short trails, one every 0.35s, and
 * each bursts at its peak into an even ring of sparks in its own two colors. The shell is one
 * particle whose life ends near its peak; `explode` turns its death into the ring, which keeps a
 * little of the shell's speed. Timed on the engine's clock (`sequence`), so it pauses with the tab.
 * Your options shape the shells; pass `from` to launch them all from one place.
 */
export const fireworks: Preset = preset(
  {
    count: 1,
    angle: 90,
    spread: 8,
    speed: 1.5,
    gravity: 1,
    drag: 0.965,
    sway: 0,
    emit: 0,
    duration: 1000,
    fade: 0,
    colors: ["#fff4d6"],
    shapes: [circle({ size: 3.5, flip: false })],
    behaviors: [
      trail({ length: 10, width: 0.6, alpha: 0.5 }),
      explode((shell) => ({
        count: 70,
        spread: 360,
        even: true,
        speed: 0.62,
        gravity: 0.32,
        drag: 0.93,
        sway: 0.3,
        duration: 1800,
        inherit: 0.2,
        colors: PALETTES[Math.floor(shell.seed * PALETTES.length)],
        shapes: [spark],
        behaviors: [trail({ length: 6, width: 0.5, alpha: 0.4 }), over({ size: [1, 0.3] })],
      })),
    ],
  },
  async (options) => {
    const { width, height } = sizeOf(options);
    const random =
      options.seed === undefined
        ? ((options.canvas && stages.get(options.canvas)?.random) ?? Math.random)
        : seeded(options.seed);
    await sequence(
      Array.from({ length: 6 }, (_, index) => [
        index * 350,
        async () =>
          await burst({
            ...options,
            seed: options.seed === undefined ? undefined : Math.floor(random() * 2 ** 32),
            from: options.from ?? { x: width * (0.15 + random() * 0.7), y: height + 10 },
          }),
      ]),
      { canvas: options.canvas, signal: options.signal, renderer: options.renderer }
    );
  }
);
