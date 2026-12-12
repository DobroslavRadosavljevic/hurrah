import { over } from "../behaviors/over.ts";
import { burst } from "../burst.ts";
import { sizeOf } from "../edges.ts";
import { followPath } from "../interaction.ts";
import { preset } from "../preset.ts";
import type { Preset } from "../preset.ts";
import { image } from "../shapes/image.ts";
import { path } from "../shapes/path.ts";
import type { Target } from "../world.ts";

/** Send a product thumbnail on a curved path toward the cart. */
export const addToCart: Preset<{ to?: Target; thumbnail?: string | CanvasImageSource }> = preset<{
  to?: Target;
  thumbnail?: string | CanvasImageSource;
}>(
  {
    count: 1,
    duration: 950,
    speed: 0,
    gravity: 0,
    sway: 0,
    fade: 0.1,
    emit: 0,
    colors: ["#7c3aed"],
  },
  async ({ to, thumbnail, ...options }) => {
    const { width } = sizeOf(options);
    const icon =
      thumbnail === undefined
        ? path("M4 6h16v16H4z M8 6V5a4 4 0 0 1 8 0v1h-2V5a2 2 0 0 0-4 0v1Z", {
            size: 34,
            flip: false,
            spin: false,
          })
        : image(thumbnail, { size: 44, spin: false });
    await burst({
      shapes: [icon],
      ...options,
      behaviors: [
        followPath({ to: to ?? { x: width - 42, y: 48 }, curve: -0.23 }),
        over({ size: [1, 1.3, 0.3] }),
        ...(options.behaviors ?? []),
      ],
    });
  }
);
