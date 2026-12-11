import { measure } from "../world.ts";
import type { Spawner } from "../types.ts";

/**
 * Starts particles on the edge of `element`'s box, each thrown straight away from its side
 * (`outward`, default): a card that sparkles all around, a button that sheds its border. Sides
 * are picked by length, so particles spread evenly around the box.
 */
export const outline = (element: Element, { outward = true }: { outward?: boolean } = {}): Spawner => (random, _, offset) => {
  const box = measure(element);
  const left = box.left - offset.x;
  const top = box.top - offset.y;
  const around = (box.width + box.height) * 2;
  let along = random() * around;
  let place: { x: number; y: number; angle: number };
  if ((along -= box.width) < 0) place = { x: left + box.width + along, y: top, angle: 90 };
  else if ((along -= box.height) < 0) place = { x: left + box.width, y: top + box.height + along, angle: 0 };
  else if ((along -= box.width) < 0) place = { x: left - along, y: top + box.height, angle: -90 };
  else place = { x: left, y: top + box.height - along, angle: 180 };
  return outward ? place : { x: place.x, y: place.y };
};
