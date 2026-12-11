import { over } from "../behaviors/over.ts";
import { burst } from "../burst.ts";
import { preset } from "../preset.ts";
import type { Preset } from "../preset.ts";
import { circle } from "../shapes/circle.ts";
import { image } from "../shapes/image.ts";
import { rect } from "../shapes/rect.ts";
import type { Range } from "../types.ts";

/** What the `logo` preset takes beyond a burst's options. */
export type LogoOptions = {
  /** Your logo: a URL (SVG, PNG, WebP) or any canvas image source. */
  image?: string | CanvasImageSource;
  /** The logo's width in CSS px, a number or a `[min, max]` range. Default `[20, 30]`. */
  logoSize?: Range;
};

/**
 * Your logo, thrown with confetti in your brand colors: a launch, a signup, a "welcome to Acme".
 * The logos are the bigger, heavier pieces; they never spin or flip, so they always read the
 * right way up, and they pop in as they leave. Pass `colors` for your palette. Logos load once per
 * URL; one already shown on the page (in the header) is in the browser cache, so the first burst
 * has it. With no `image`, it is plain confetti.
 * ```ts
 * logo({ from: button, image: "/acme.svg", colors: ["#0a66ff", "#00c2a8"] });
 * ```
 */
export const logo: Preset<LogoOptions> = preset<LogoOptions>(
  { count: 60, spread: 90, speed: 1 },
  async (options) => {
    const { image: source, logoSize, ...rest } = options;
    const shapes =
      source === undefined
        ? undefined
        : [
            image(source, {
              size: logoSize ?? [20, 30],
              spin: false,
              weight: 1,
              physics: { gravity: 0.75, drag: 0.95, sway: 1.6 },
              behaviors: [over({ size: [0.5, 1, 1, 1] })],
            }),
            rect({ weight: 2 }),
            circle({ weight: 1 }),
          ];
    await burst({ shapes, ...rest });
  }
);
