import { clock } from "./stage.ts";
import type { Particle } from "./types.ts";

/**
 * Something on the page a behavior reacts to: an element (its center), a point in the canvas's
 * px, `"pointer"` (the mouse, pen or finger), or a function that returns a point each step (or
 * nothing, to pause the pull).
 */
export type Target =
  | Element
  | { x: number; y: number }
  | "pointer"
  | (() => { x: number; y: number } | undefined);

/** A box in the canvas's px. */
export type Box = { left: number; top: number; right: number; bottom: number };

/**
 * The last pointer place in viewport px, or undefined before the first move. One passive
 * listener on the window, added the first time a behavior asks for the pointer, never removed
 * (it does nothing but write two numbers).
 */
const pointer: { x: number; y: number; seen: boolean; watched: boolean } = {
  x: 0,
  y: 0,
  seen: false,
  watched: false,
};

/**
 * Starts watching the pointer, once. Behaviors that target `"pointer"` call it when they are made
 * (for a preset, at import), so the place is known before their first step; waiting for the first
 * step missed every move made before it.
 */
export const watchPointer = (): void => {
  if (pointer.watched || typeof addEventListener === "undefined") {
    return;
  }
  pointer.watched = true;
  const move = (event: PointerEvent) => {
    pointer.x = event.clientX;
    pointer.y = event.clientY;
    pointer.seen = true;
  };
  addEventListener("pointermove", move, { passive: true });
  addEventListener("pointerdown", move, { passive: true });
};

/**
 * Element boxes with the frame they were measured in: one layout read a frame. Each keeps the box
 * in canvas px too, for the canvas offset it was made for, so a collision check for thousands of
 * particles reuses one object instead of making one per particle per step.
 */
const boxes = new WeakMap<
  Element,
  { frame: number; box: DOMRect; local: Box; left: number; top: number }
>();

const entryOf = (element: Element) => {
  let kept = boxes.get(element);
  if (!kept || kept.frame !== clock.frame) {
    const box = element.getBoundingClientRect();
    kept = {
      frame: clock.frame,
      box,
      local: { left: 0, top: 0, right: 0, bottom: 0 },
      left: Number.NaN,
      top: Number.NaN,
    };
    boxes.set(element, kept);
  }
  return kept;
};

/** `element`'s viewport box, measured at most once a frame (and once per burst between frames). */
export const measure = (element: Element): DOMRect => entryOf(element).box;

/** `element`'s box in the canvas px of `p` (viewport px on the page overlay). Do not keep it: it is reused. */
export function boxOf(element: Element, p: Particle): Box {
  const kept = entryOf(element);
  const { left, top } = p.batch.stage;
  if (kept.left !== left || kept.top !== top) {
    const { box, local } = kept;
    local.left = box.left - left;
    local.top = box.top - top;
    local.right = box.right - left;
    local.bottom = box.bottom - top;
    kept.left = left;
    kept.top = top;
  }
  return kept.local;
}

/** Where `target` is now, in the canvas px of `p`, or undefined when it has no place yet. */
export function locate(target: Target, p: Particle): { x: number; y: number } | undefined {
  if (target === "pointer") {
    watchPointer();
    if (!pointer.seen) {
      return undefined;
    }
    return { x: pointer.x - p.batch.stage.left, y: pointer.y - p.batch.stage.top };
  }
  if (typeof target === "function") {
    return target();
  }
  if (target instanceof Element) {
    const box = boxOf(target, p);
    return { x: (box.left + box.right) / 2, y: (box.top + box.bottom) / 2 };
  }
  return target;
}

/** Most recent pointer position in viewport coordinates. */
export function readPointer(): { x: number; y: number } | undefined {
  watchPointer();
  return pointer.seen ? pointer : undefined;
}
