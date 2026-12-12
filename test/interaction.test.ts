import { expect, test } from "bun:test";

import {
  attach,
  followPath,
  freeze,
  interactive,
  orbit,
  returnToOrigin,
  scatter,
  slide,
  stick,
  wrap,
} from "../src/interaction.ts";
import type { Behavior, Particle } from "../src/types.ts";

function simulate(behavior: Behavior) {
  const view = new EventTarget();
  const events: string[] = [];
  const p = {
    x: 5,
    y: 10,
    px: 5,
    py: 10,
    vx: 0,
    vy: 0,
    w: 4,
    h: 4,
    scale: 1,
    life: 2,
    age: 0,
    seed: 0,
    angle: 0,
    flip: 0,
    roll: 0,
    spin: 0,
    flipSpeed: 0,
    rollSpeed: 0,
    batch: { stage: { left: 1, top: 2, canvas: { ownerDocument: { defaultView: view } } } },
    owner: { left: 1 },
    behaviors: [
      behavior,
      {
        event(_p: Particle, name: string) {
          events.push(name);
        },
      },
    ],
  } as unknown as Particle;
  behavior.init?.(p);
  return {
    p,
    events,
    view,
    tick: (time: number) => {
      p.age = time;
      return behavior.step?.(p, 100, 100);
    },
  };
}

test("a curved path ends at a moving target and signals a single arrival", () => {
  const target = { x: 25, y: 10 };
  const { p, events, tick } = simulate(followPath({ to: () => target, curve: 0.5, duration: 1 }));
  tick(0.5);
  expect(p.x).toBeCloseTo(15);
  expect(Math.abs(p.y - 10)).toBeCloseTo(10);
  target.x = 35;
  tick(1);
  tick(1.2);
  expect(p.x).toBe(35);
  expect(p.y).toBe(10);
  expect(events).toEqual(["arrive"]);
});

test("an orbit follows a moving center and a wrap never interpolates across the canvas", () => {
  const center = { x: 2, y: 4 };
  const { p, tick } = simulate(orbit(() => center, { radius: 12, speed: 1 }));
  tick(0.25);
  expect(p.y).toBeCloseTo(16);
  center.x = 10;
  tick(0.5);
  expect(p.x).toBeCloseTo(-2);
  wrap().step!(p, 100, 100);
  expect(p.x).toBeCloseTo(98);
  expect(p.px).toBeCloseTo(p.x);
});

test("return resets its origin when a particle object is reused", () => {
  const behavior = returnToOrigin({ after: 0.5 });
  const { p, tick } = simulate(behavior);
  p.x = 80;
  tick(1.99);
  expect(p.x).toBeCloseTo(5);
  p.x = 18;
  p.age = 0;
  behavior.init!(p);
  p.x = 80;
  tick(1.99);
  expect(p.x).toBeCloseTo(18);
});

test("scatter applies one impulse and freeze suspends movement for the requested interval", () => {
  const { p, tick } = simulate(scatter({ from: () => ({ x: 0, y: 10 }), after: 0.5, speed: 2 }));
  tick(0.2);
  expect(p.vx).toBe(0);
  tick(0.6);
  tick(0.7);
  expect(p.vx).toBeCloseTo(2);
  const frozen = freeze({ duration: 1 });
  p.x = 7;
  frozen.step!(p, 100, 100);
  expect(p.x).toBe(p.px);
  p.age = 1.1;
  p.x = 9;
  frozen.step!(p, 100, 100);
  expect(p.x).toBe(9);
});

test("stick, slide, and attach respond to surface motion", () => {
  const floor = simulate(stick());
  floor.p.y = 101;
  floor.p.vy = 1;
  floor.tick(0.1);
  floor.p.y = 102;
  floor.tick(0.2);
  expect(floor.p.y).toBe(98);
  const moving = simulate(slide(undefined, { speed: 2 }));
  moving.p.y = 102;
  moving.p.vy = 1;
  moving.tick(0.1);
  expect(moving.p.vx).toBe(2);
  const target = { x: 30, y: 0 };
  const pinned = simulate(attach(() => target));
  target.x = 40;
  pinned.tick(0.1);
  expect(pinned.p.x).toBe(15);
});

test("passive pointer hooks support short presses, dragging, and cleanup", () => {
  const behavior = interactive({ draggable: true });
  const { view, events, tick, p } = simulate(behavior);
  const dispatch = (name: string, x: number) =>
    view.dispatchEvent(
      Object.assign(new Event(name), { clientX: x, clientY: 12, pointerId: 1, isPrimary: true })
    );
  dispatch("pointermove", 6);
  tick(0.1);
  dispatch("pointerdown", 6);
  dispatch("pointerup", 6);
  tick(0.2);
  expect(events).toEqual(["hover", "press", "release"]);
  dispatch("pointerdown", 6);
  tick(0.3);
  dispatch("pointermove", 30);
  tick(0.4);
  expect(p.x).toBe(29);
  dispatch("pointerup", 30);
  tick(0.5);
  dispatch("pointermove", 90);
  tick(0.6);
  expect(events.slice(3)).toEqual(["press", "drag", "release", "leave"]);
  behavior.dispose!(p);
  dispatch("pointerdown", 30);
  behavior.init!(p);
  tick(0.7);
  expect(events.at(-1)).toBe("leave");
  behavior.dispose!(p);
});
