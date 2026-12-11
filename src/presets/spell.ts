import { form } from "../behaviors/form.ts";
import { burst } from "../burst.ts";
import { preset } from "../preset.ts";
import type { Preset } from "../preset.ts";
import { circle } from "../shapes/circle.ts";
import { rect } from "../shapes/rect.ts";
import { sample } from "../spawners/sample.ts";

export type SpellOptions = {
  /** The words to form, one after another. Default `["HELLO"]`. */
  words?: readonly string[];
  /** Where the words go: an element's box, or a box in viewport px. Default: the middle of the viewport. */
  box?: Element | { x: number; y: number; width: number; height: number };
  /** Seconds each word is held. Default 1.6. */
  hold?: number;
};

/**
 * Confetti flies out of the button, spells each word in turn, then bursts apart: a launch, a
 * "thank you", a name. As many pieces as the longest word needs, at most 900.
 */
export const spell: Preset<SpellOptions> = preset<SpellOptions>(
  {
    speed: 1.2,
    spread: 360,
    gravity: 0,
    emit: 0.2,
    shapes: [circle({ size: [3, 4.5], flip: false }), rect({ size: [3, 4], aspect: [1.2, 1.6] })],
  },
  async ({ words = ["HELLO"], box, hold = 1.6, ...rest }) => {
    if (typeof document === "undefined") {
      return;
    }
    const area = box ?? {
      x: innerWidth * 0.12,
      y: innerHeight * 0.32,
      width: innerWidth * 0.76,
      height: innerHeight * 0.26,
    };
    const size = area instanceof Element ? area.getBoundingClientRect() : area;
    // About 500 places in the box, whatever its size.
    const gap = Math.max(3, Math.round(Math.sqrt((size.width * size.height) / 2400)));
    const shapes = words.map((word) => sample(word, { box: area, gap }));
    const most = Math.max(...shapes.map((shape) => shape.points.length / 2));
    await burst({
      count: Math.min(900, most),
      duration: (words.length * hold + 2.2) * 1000,
      ...rest,
      behaviors: [form(shapes, { hold }), ...(rest.behaviors ?? [])],
    });
  }
);
