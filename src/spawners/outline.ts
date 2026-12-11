import type { Spawner } from "../types.ts";
import { measure } from "../world.ts";

/**
 * Starts particles on the edge of `element`'s box, each thrown straight away from its side
 * (`outward`, default): a card that sparkles all around, a button that sheds its border. Sides
 * are picked by length, so particles spread evenly around the box.
 */
export const outline =
  (element: Element, { outward = true }: { outward?: boolean } = {}): Spawner =>
  (random, _, offset) => {
    const box = measure(element);
    const left = box.left - offset.x;
    const top = box.top - offset.y;
    const around = (box.width + box.height) * 2;
    // One place along the perimeter, clockwise from the top left: top, right, bottom, left.
    const along = random() * around;
    const { width, height } = box;
    const place =
      along < width
        ? { x: left + along, y: top, angle: 90 }
        : along < width + height
          ? { x: left + width, y: top + along - width, angle: 0 }
          : along < width * 2 + height
            ? { x: left + width * 2 + height - along, y: top + height, angle: -90 }
            : { x: left, y: top + height * 2 + width * 2 - along, angle: 180 };
    return outward ? place : { x: place.x, y: place.y };
  };
