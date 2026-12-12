import { LEVELS, shade } from "../shade.ts";
import type { Particle, Range, Shape, ShapeOptions } from "../types.ts";

/** A ribbon's chain: x, y, last x, last y per point (point 0 is the particle), and how far it has turned. */
type Chain = { points: Float32Array; phase: number; turn: number };

/**
 * A streamer: a long paper ribbon that trails behind the particle, sags, flutters and twists as
 * it falls, showing its darker back where it turns over. `size` is its width, `length` its length
 * in CSS px, `segments` how many links it has (more is smoother and costs more), `twist` how far
 * it turns from one link to the next (radians).
 *
 * The chain is a few points joined at a fixed distance (Verlet: each point keeps its own speed,
 * falls, then is pulled back to its link length), stored in one `Float32Array` per particle. It
 * draws with Canvas 2D polygons or WebGL instanced strips.
 * @see https://www.gamedeveloper.com/programming/advanced-character-physics (Jakobsen, Verlet chains)
 */
/** The particle's chain, written by the ribbon's `init`. */
const chainOf = (p: Particle) => (p.state as { chain: Chain }).chain;

export function ribbon({
  length = 90,
  segments = 12,
  twist = 0.45,
  ...options
}: ShapeOptions & {
  length?: number;
  segments?: number;
  twist?: number;
  size?: Range;
} = {}): Shape {
  if (!Number.isInteger(segments) || segments < 1 || segments > 65_536) {
    throw new RangeError("hurrah ribbon: segments must be an integer from 1 to 65536");
  }
  const link = length / segments;
  return {
    size: [5, 8],
    flip: false,
    spin: false,
    ...options,
    // The ribbon is all chain, drawn by its `under` hook: the particle itself has no `draw`.
    behaviors: [
      ...(options.behaviors ?? []),
      {
        init(p) {
          const state = (p.state ??= {});
          const kept = (state.chain as Chain | undefined)?.points;
          const points =
            kept?.length === (segments + 1) * 4 ? kept : new Float32Array((segments + 1) * 4);
          for (let index = 0; index <= segments; index++) {
            points[index * 4] = points[index * 4 + 2] = p.x;
            points[index * 4 + 1] = points[index * 4 + 3] = p.y;
          }
          state.chain = {
            points,
            phase: p.seed * Math.PI * 2,
            turn: (p.seed - 0.5) * 0.16,
          } satisfies Chain;
        },
        step(p) {
          const chain = chainOf(p);
          const { points } = chain;
          chain.phase += chain.turn;
          points[0] = p.x;
          points[1] = p.y;
          for (let index = 1; index <= segments; index++) {
            const at = index * 4;
            const x = points[at]!;
            const y = points[at + 1]!;
            // Keep 90% of its own speed, fall a little slower than the head (so the tail trails
            // above it as it falls), and flutter sideways. A stronger flutter (0.18) coiled the
            // ribbons into tight springs; 0.05 leaves a loose wave.
            const flutter = Math.sin(chain.phase * 3 + index * 0.9) * 0.05;
            points[at] = x + (x - points[at + 2]!) * 0.9 + flutter;
            points[at + 1] = y + (y - points[at + 3]!) * 0.9 + 0.05;
            points[at + 2] = x;
            points[at + 3] = y;
            // Pull back to the link length from the point in front.
            const dx = points[at] - points[at - 4]!;
            const dy = points[at + 1]! - points[at - 3]!;
            const distance = Math.hypot(dx, dy) || 1;
            const k = (link * p.scale) / distance;
            points[at] = points[at - 4]! + dx * k;
            points[at + 1] = points[at - 3]! + dy * k;
          }
        },
        segments(draw, p, look) {
          if (p.age <= 0) {
            return;
          }
          const { points, phase } = chainOf(p);
          const width = p.w * p.scale * look.scale;
          for (let index = 0; index < segments; index++) {
            const at = index * 4;
            const seen = Math.cos(phase + index * twist);
            const level = Math.min(
              LEVELS - 1,
              Math.round((1 - Math.abs(seen)) * (LEVELS - 1)) + (seen < 0 ? 1 : 0)
            );
            draw(
              points[at]!,
              points[at + 1]!,
              points[at + 4]!,
              points[at + 5]!,
              width * Math.abs(seen),
              shade(look.color, level, 0.45),
              1
            );
          }
        },
        under(context, p, look, ratio) {
          if (p.age <= 0) {
            return;
          }
          const { points, phase } = chainOf(p);
          const half = (p.w * p.scale * look.scale) / 2;
          let fill = "";
          for (let index = 0; index < segments; index++) {
            const at = index * 4;
            const x0 = points[at]!;
            const y0 = points[at + 1]!;
            const x1 = points[at + 4]!;
            const y1 = points[at + 5]!;
            const span = Math.hypot(x1 - x0, y1 - y0) || 1;
            // The width seen from the front shrinks as the paper turns edge-on; the far side is darker.
            const seen = Math.cos(phase + index * twist);
            const nx = (-(y1 - y0) / span) * half * seen;
            const ny = ((x1 - x0) / span) * half * seen;
            const level = Math.min(
              LEVELS - 1,
              Math.round((1 - Math.abs(seen)) * (LEVELS - 1)) + (seen < 0 ? 1 : 0)
            );
            const color = shade(look.color, level, 0.45);
            if (color !== fill) {
              context.fillStyle = fill = color;
            }
            context.beginPath();
            context.moveTo((x0 + nx) * ratio, (y0 + ny) * ratio);
            context.lineTo((x1 + nx) * ratio, (y1 + ny) * ratio);
            context.lineTo((x1 - nx) * ratio, (y1 - ny) * ratio);
            context.lineTo((x0 - nx) * ratio, (y0 - ny) * ratio);
            context.fill();
          }
        },
      },
    ],
  };
}
