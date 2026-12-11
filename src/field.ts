import { fields } from "./stage.ts";
import type { Field } from "./stage.ts";
import type { Behavior } from "./types.ts";

/**
 * Puts `behavior` in force on every particle in flight, not only on one burst's: a gust that
 * pushes snow that is already falling, a pull toward the pointer that every effect feels. Its
 * `step` and `look` run for each particle (its `init` and `event` do not: the particles were made
 * before). With `canvas`, only that canvas's particles; by default, every canvas's. Returns a
 * function that takes the field away.
 * ```ts
 * const stop = field(wind({ x: 0.4, gusts: 0.6 }));
 * setTimeout(stop, 3000);
 * ```
 */
export function field(
  behavior: Behavior,
  { canvas }: { canvas?: HTMLCanvasElement } = {}
): () => void {
  const entry: Field = { behavior, canvas };
  fields.add(entry);
  return () => {
    fields.delete(entry);
  };
}
