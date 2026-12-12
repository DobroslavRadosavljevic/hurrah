import { burst } from "../burst.ts";
import { sizeOf } from "../edges.ts";
import { preset } from "../preset.ts";
import type { Preset } from "../preset.ts";
import { text } from "../shapes/text.ts";

/** Type a short message one character at a time. */
export const typewriter: Preset<{ message?: string; interval?: number }> = preset<{
  message?: string;
  interval?: number;
}>(
  { gravity: 0, speed: 0, sway: 0, emit: 0, fade: 0.5, duration: 2500, colors: ["#8b5cf6"] },
  async ({ message = "hurrah!", interval = 0.1, ...options }) => {
    if (typeof window === "undefined") {
      return;
    }
    if (!Number.isFinite(interval) || interval < 0) {
      throw new RangeError("hurrah: interval must be nonnegative and finite");
    }
    const chars =
      typeof Intl.Segmenter === "function"
        ? [...new Intl.Segmenter().segment(message)].map((part) => part.segment)
        : (message.match(/./gu) ?? []);
    const { width, height } = sizeOf(options);
    const spacing = Math.min(40, (width * 0.8) / Math.max(1, chars.length));
    await Promise.all(
      chars.map(
        async (letter, i) =>
          await burst({
            ...options,
            count: 1,
            from: () => ({ x: width / 2 + (i - (chars.length - 1) / 2) * spacing, y: height / 2 }),
            shapes: [text(letter, { size: spacing * 1.35, tint: true, spin: false })],
            behaviors: [
              {
                init(p) {
                  p.age -= i * interval;
                  p.life += (chars.length - 1 - i) * interval;
                },
              },
              ...(options.behaviors ?? []),
            ],
          })
      )
    );
  }
);
