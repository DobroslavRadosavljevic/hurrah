import type { Spawner } from "../types.ts";
import { measure } from "../world.ts";

/**
 * Starts particles on a circle of `radius` px around `center` (an element's center or a point in
 * the canvas's px), each thrown straight out from the middle (`outward`, default) or in the
 * burst's `angle`. With `spread: 0` the ring grows as one clean circle.
 */
export const ring =
  (
    center: Element | { x: number; y: number },
    radius: number,
    { outward = true }: { outward?: boolean } = {}
  ): Spawner =>
  (random, _, offset) => {
    const box = center instanceof Element ? measure(center) : undefined;
    const x = box ? box.left + box.width / 2 - offset.x : (center as { x: number }).x;
    const y = box ? box.top + box.height / 2 - offset.y : (center as { y: number }).y;
    const turn = random() * Math.PI * 2;
    return {
      x: x + Math.cos(turn) * radius,
      y: y - Math.sin(turn) * radius,
      angle: outward ? (turn * 180) / Math.PI : undefined,
    };
  };
