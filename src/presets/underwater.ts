import { over } from "../behaviors/over.ts";
import { pop } from "../behaviors/pop.ts";
import { bottomEdge } from "../edges.ts";
import { RING } from "../figures.ts";
import { path } from "../shapes/path.ts";
import { streamPreset } from "../stream-preset.ts";
import type { StreamPreset } from "../stream-preset.ts";
import { stream } from "../stream.ts";

/** Raise blue bubbles from the floor and watch them expand. */
export const underwater: StreamPreset = streamPreset(
  {
    rate: 22,
    duration: 8500,
    speed: 0.13,
    gravity: -0.32,
    sway: 1,
    spread: 24,
    drag: 0.97,
    colors: ["#0ea5e9", "#22d3ee", "#38bdf8"],
    shapes: [path({ d: RING, rule: "evenodd" }, { size: [7, 22], flip: false })],
    behaviors: [over({ alpha: [0.25, 0.85, 0.5, 0], size: [0.45, 0.8, 1.2, 1.4] }), pop()],
  },
  (options) => stream({ ...options, from: bottomEdge(options, 15) })
);
