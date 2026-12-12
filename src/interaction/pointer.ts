import { signal } from "../stage.ts";
import type { Behavior, Particle } from "../types.ts";
import { nonnegative } from "../validate.ts";

type Handler = (particle: Particle, event: PointerEvent) => void;

export type InteractiveOptions = {
  /** Move all pressed particles with the primary pointer without intercepting page events. */
  draggable?: boolean;
  /** Multiplier of the particle hit radius. */
  reach?: number;
  onEnter?: Handler;
  onLeave?: Handler;
  onPress?: Handler;
  onDrag?: Handler;
  onRelease?: Handler;
};

type PointerState = {
  count: number;
  serial: number;
  history: (PointerEvent | undefined)[];
  last?: PointerEvent;
  stop: () => void;
};
type Contact = {
  view: Window;
  pointer: PointerState;
  seen: number;
  hovering: boolean;
  pressed: boolean;
  dx: number;
  dy: number;
};

const pointers = new WeakMap<Window, PointerState>();
const HISTORY = 32;

/** One passive listener set per active browser window. The ring preserves clicks between frames. */
function listen(view: Window) {
  const pointer = pointers.get(view);
  if (pointer) {
    pointer.count++;
    return pointer;
  }
  const controller = new AbortController();
  const state: PointerState = { count: 1, serial: 0, history: [], stop: () => controller.abort() };
  const remember = (event: PointerEvent) => {
    if (!event.isPrimary) {
      return;
    }
    if (event.type === "pointerout" && event.relatedTarget) {
      return;
    }
    state.history[state.serial++ % HISTORY] = event;
    state.last = event;
  };
  const options = { passive: true, signal: controller.signal };
  for (const name of [
    "pointermove",
    "pointerdown",
    "pointerup",
    "pointercancel",
    "pointerout",
  ] as const) {
    view.addEventListener(name, remember, options);
  }
  pointers.set(view, state);
  return state;
}

function notify(p: Particle, name: string, event: PointerEvent, handler: Handler | undefined) {
  signal(p, name, { pointer: event });
  if (p.owner.left > 0) {
    handler?.(p, event);
  }
}

/**
 * Send hover, leave, press, drag and release through signal and optional callbacks.
 * The pointer stays available to the page underneath. Disposing the last participant
 * removes the listeners, even on cancellation.
 */
export function interactive(options: InteractiveOptions = {}): Behavior {
  const { draggable = false, reach = 1 } = options;
  nonnegative("reach", reach);
  const contacts = new WeakMap<Particle, Contact>();
  function update(p: Particle, state: Contact, event: PointerEvent, fresh: boolean) {
    const { left, top } = p.batch.stage;
    const x = event.clientX - left;
    const y = event.clientY - top;
    const outside =
      event.type === "pointerout" ||
      event.type === "pointercancel" ||
      (event.type === "pointerup" && event.pointerType === "touch");
    const release = event.type === "pointerup" || outside;
    if (state.pressed && draggable && !outside) {
      p.x = x + state.dx;
      p.y = y + state.dy;
      p.vx = p.vy = 0;
    }
    const hit =
      !outside && Math.hypot(p.x - x, p.y - y) <= (Math.max(p.w, p.h) * p.scale * reach) / 2;
    if (hit !== state.hovering) {
      state.hovering = hit;
      if (hit) {
        notify(p, "hover", event, options.onEnter);
      } else {
        notify(p, "leave", event, options.onLeave);
      }
    }
    if (!fresh) {
      return;
    }
    if (hit && event.type === "pointerdown") {
      state.pressed = true;
      state.dx = p.x - x;
      state.dy = p.y - y;
      notify(p, "press", event, options.onPress);
    } else if (state.pressed && release) {
      state.pressed = false;
      notify(p, "release", event, options.onRelease);
    } else if (state.pressed && event.type === "pointermove") {
      notify(p, "drag", event, options.onDrag);
    }
  }
  return {
    event(p, name) {
      if (name === "birth") {
        const contact = contacts.get(p);
        // A press that happened before a delayed particle became visible did not hit it.
        if (contact && p.age < 1 / 60) {
          contact.seen = contact.pointer.serial;
        }
      }
    },
    init(p) {
      const view = p.batch.stage.canvas.ownerDocument.defaultView;
      if (!view || contacts.has(p)) {
        return;
      }
      const pointer = listen(view);
      contacts.set(p, {
        view,
        pointer,
        seen: pointer.serial,
        hovering: false,
        pressed: false,
        dx: 0,
        dy: 0,
      });
    },
    step(p) {
      const state = contacts.get(p);
      if (!state) {
        return;
      }
      const { pointer } = state;
      if (state.seen === pointer.serial) {
        // A stationary pointer can still enter or leave a moving particle.
        if (pointer.last) {
          update(p, state, pointer.last, false);
        }
        return;
      }
      const end = pointer.serial;
      state.seen = Math.max(state.seen, end - HISTORY);
      while (state.seen < end && p.owner.left > 0) {
        const event = pointer.history[state.seen++ % HISTORY]!;
        update(p, state, event, true);
      }
    },
    dispose(p) {
      const state = contacts.get(p);
      if (!state) {
        return;
      }
      contacts.delete(p);
      if (--state.pointer.count === 0) {
        state.pointer.stop();
        pointers.delete(state.view);
      }
    },
  };
}
