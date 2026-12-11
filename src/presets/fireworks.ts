import { burst } from "../burst.ts";
import { sizeOf } from "../edges.ts";
import { preset, type Preset } from "../preset.ts";
import { circle } from "../shapes/circle.ts";
import type { BurstOptions } from "../types.ts";
import { sizeOverLife } from "../behaviors/size-over-life.ts";
import { trail } from "../behaviors/trail.ts";

const PALETTES = [
  ["#ff5e7e", "#ffd1dc"],
  ["#ffb020", "#fff1c2"],
  ["#38bdf8", "#e0f2fe"],
  ["#8b5cf6", "#ede9fe"],
  ["#3ddc97", "#d1fae5"],
];

/**
 * A short show: shells burst in an even ring with trails at random places over the top of the page, each in its own
 * two colors, one after another for about 2.5 seconds.
 */
export const fireworks: Preset = preset(
  {
    count: 70,
    spread: 360,
    even: true,
    behaviors: [trail({ length: 8, width: 0.5, alpha: 0.45 }), sizeOverLife(1, 0.4)],
    speed: 0.62,
    gravity: 0.32,
    drag: 0.93,
    duration: 2000,
    emit: 0,
    sway: 0.3,
    shapes: [circle({ size: [3, 5], flip: false })],
  },
  (options: BurstOptions) => {
    const { width, height } = sizeOf(options);
    const shells: Promise<void>[] = [];
    const fire = (index: number) => {
      const area = options.from && !(options.from instanceof Element) ? options.from : undefined;
      shells.push(
        burst({
          colors: PALETTES[index % PALETTES.length],
          ...options,
          from: area ?? { x: width * (0.15 + Math.random() * 0.7), y: height * (0.15 + Math.random() * 0.35) },
        }),
      );
    };
    return new Promise<unknown>((done) => {
      for (let index = 0; index < 6; index++) {
        setTimeout(() => {
          fire(index);
          if (index === 5) void Promise.all(shells).then(done);
        }, index * 420);
      }
    });
  },
);
