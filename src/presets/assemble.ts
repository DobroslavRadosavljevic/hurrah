import { form } from "../behaviors/form.ts";
import { burst } from "../burst.ts";
import { preset } from "../preset.ts";
import type { Preset } from "../preset.ts";
import { circle } from "../shapes/circle.ts";
import { rect } from "../shapes/rect.ts";
import { sample } from "../spawners/sample.ts";

export type AssembleOptions = {
  /** Your logo or any picture: a URL (SVG, PNG, WebP) or a canvas image source. Its solid pixels are the places. */
  image?: string | CanvasImageSource;
  /** Where it forms: an element's box, or a box in viewport px. Default: the middle of the viewport. */
  box?: Element | { x: number; y: number; width: number; height: number };
  /** Seconds the picture is held before it bursts apart. Default 2. */
  hold?: number;
};

/**
 * Confetti flies out of the button, assembles into your logo, holds it, then bursts apart: a
 * launch, a rebrand, a welcome screen. Use your brand colors. Without `image`, it does nothing.
 */
export const assemble: Preset<AssembleOptions> = preset<AssembleOptions>(
  {
    speed: 1.2,
    spread: 360,
    gravity: 0,
    emit: 0.2,
    shapes: [rect({ size: [3, 4.5], aspect: [1.2, 1.6] }), circle({ size: [3, 4.5], flip: false })],
  },
  async ({ image, box, hold = 2, ...rest }) => {
    if (typeof document === "undefined" || image === undefined) {
      return;
    }
    let source = image;
    if (typeof image === "string") {
      const picture = new Image();
      // Its pixels are read (`sample`), which an image from another origin allows only with CORS.
      picture.crossOrigin = "anonymous";
      picture.src = image;
      // A picture that fails to load gives no shape, and nothing fires: say why.
      await picture.decode().catch((error: unknown) => {
        throw new Error(
          `hurrah assemble: could not load ${image} (an image from another origin needs CORS headers)`,
          { cause: error }
        );
      });
      source = picture;
    }
    const area = box ?? {
      x: innerWidth * 0.3,
      y: innerHeight * 0.22,
      width: innerWidth * 0.4,
      height: innerHeight * 0.4,
    };
    const size = area instanceof Element ? area.getBoundingClientRect() : area;
    // About 700 places in the box, whatever its size.
    const gap = Math.max(3, Math.round(Math.sqrt((size.width * size.height) / 700)));
    const shape = sample(source, { box: area, gap });
    await burst({
      count: Math.min(1200, shape.points.length / 2),
      duration: (hold + 2.6) * 1000,
      ...rest,
      behaviors: [form([shape], { hold: hold + 0.8 }), ...(rest.behaviors ?? [])],
    });
  }
);
