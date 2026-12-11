import { signal } from "../stage.ts";
import type { Behavior } from "../types.ts";

/**
 * The last press in viewport px and a count of presses. One passive `pointerdown` listener on the
 * window, added by the first `pop()`, never removed (it only writes three numbers). It does not
 * stop the press: the page under the particles gets it as usual.
 */
const press = { x: 0, y: 0, count: 0, watched: false };

/**
 * Lets people pop particles with a click or a tap: bubbles to burst, coins to catch, balloons. A
 * press within the particle's size (times `reach`, plus 8px for a fingertip) ends it and sends
 * `pop`, then `death`; add `on("pop", …)` for a sound or a splash. Several particles under one
 * press all pop. The overlay canvas never takes the press away from the page.
 * ```ts
 * burst({ shapes: [bubble], behaviors: [pop(), on("pop", (p) => children(p, { count: 8 }))] });
 * ```
 */
export function pop({ reach = 1 }: { reach?: number } = {}): Behavior {
  if (!press.watched && typeof addEventListener !== "undefined") {
    press.watched = true;
    const down = (event: PointerEvent) => {
      press.x = event.clientX;
      press.y = event.clientY;
      press.count++;
    };
    addEventListener("pointerdown", down, { passive: true });
  }
  return {
    init(p) {
      // Presses from before it was born do not count.
      (p.state ??= {}).press = press.count;
    },
    step(p) {
      const state = p.state!;
      if (state.press === press.count) {
        return undefined;
      }
      state.press = press.count;
      const { left, top } = p.batch.stage;
      const size = (Math.max(p.w, p.h) * p.scale * reach) / 2 + 8;
      if (Math.hypot(press.x - left - p.x, press.y - top - p.y) > size) {
        return undefined;
      }
      signal(p, "pop");
      return false;
    },
  };
}
