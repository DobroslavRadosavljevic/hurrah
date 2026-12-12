import type { Behavior, Particle } from "../types.ts";

type Track = { points: Float32Array; head: number };

/**
 * A tail behind the particle: its last `length` places, drawn as one tapered line under it, in
 * its color. Fireworks, comets, shooting stars. `width` is the line's width as a share of the
 * particle's, `alpha` its opacity. The places live in one `Float32Array` per particle, written
 * in a ring, so a step stores two numbers and allocates nothing.
 */
/** The particle's track, written by `init`. */
const trackOf = (p: Particle) => (p.state as { track: Track }).track;

export function trail({
  length = 10,
  width = 0.6,
  alpha = 0.5,
}: { length?: number; width?: number; alpha?: number } = {}): Behavior {
  if (!Number.isInteger(length) || length < 1 || length > 65_536) {
    throw new RangeError("hurrah trail: length must be an integer from 1 to 65536");
  }
  return {
    init(p) {
      const points = new Float32Array(length * 2);
      for (let index = 0; index < length; index++) {
        points[index * 2] = p.x;
        points[index * 2 + 1] = p.y;
      }
      (p.state ??= {}).track = { points, head: 0 } satisfies Track;
    },
    step(p) {
      const t = trackOf(p);
      t.points[t.head * 2] = p.x;
      t.points[t.head * 2 + 1] = p.y;
      t.head = (t.head + 1) % length;
    },
    segments(draw, p, look) {
      if (p.age <= 0) {
        return;
      }
      const { points, head } = trackOf(p);
      const size = p.w * p.scale * look.scale * width;
      const shown = Math.max(1, Math.ceil(length * p.batch.stage.quality));
      for (let index = length - shown; index < length; index++) {
        const at = ((head + index) % length) * 2;
        const next = (at + 2) % points.length;
        draw(
          points[at]!,
          points[at + 1]!,
          index === length - 1 ? p.x : points[next]!,
          index === length - 1 ? p.y : points[next + 1]!,
          size,
          look.color,
          alpha
        );
      }
    },
    under(context, p, look, ratio) {
      if (p.age <= 0) {
        return;
      }
      const { points, head } = trackOf(p);
      const kept = context.globalAlpha;
      context.globalAlpha = kept * alpha;
      context.strokeStyle = look.color;
      context.lineCap = "round";
      context.lineWidth = Math.max(0.5, p.w * p.scale * look.scale * width * ratio);
      context.beginPath();
      // Oldest place first, then round the ring to the newest, then the particle itself.
      const first = length - Math.max(1, Math.ceil(length * p.batch.stage.quality));
      for (let index = first; index < length; index++) {
        const slot = ((head + index) % length) * 2;
        const x = points[slot]! * ratio;
        const y = points[slot + 1]! * ratio;
        if (index === first) {
          context.moveTo(x, y);
        } else {
          context.lineTo(x, y);
        }
      }
      context.lineTo(p.x * ratio, p.y * ratio);
      context.stroke();
      context.globalAlpha = kept;
    },
  };
}
