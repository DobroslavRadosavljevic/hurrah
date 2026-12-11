import { on } from "../behaviors/on.ts";
import { pop } from "../behaviors/pop.ts";
import { burst } from "../burst.ts";
import { children } from "../children.ts";
import { bottomEdge } from "../edges.ts";
import { preset } from "../preset.ts";
import type { Preset } from "../preset.ts";
import { path } from "../shapes/path.ts";

const BALLOON =
  "M12 1.5c4.4 0 7.5 3.4 7.5 7.9 0 4.9-3.8 8.7-6.6 9.5l1 1.8h-3.8l1-1.8C8.3 18.1 4.5 14.3 4.5 9.4 4.5 4.9 7.6 1.5 12 1.5Z";
const SHINE = "M8.3 6.6c.7-1.5 2-2.4 3.4-2.6-.3.9-1.4 2.1-2.5 3.6-.6.4-1.2-.3-.9-1Z";

/**
 * Balloons rise from the bottom edge and sway. Click or tap one and it pops into confetti in its
 * own color: a birthday, an anniversary, a goal reached.
 */
export const balloons: Preset = preset(
  {
    count: 16,
    angle: 90,
    spread: 18,
    speed: 0.25,
    gravity: -0.3,
    drag: 0.97,
    sway: 1.6,
    emit: 1.6,
    duration: 8000,
    fade: 0.8,
    colors: ["#ff5e7e", "#ffb020", "#38bdf8", "#8b5cf6", "#3ddc97"],
    shapes: [
      path([BALLOON, { d: SHINE, color: "rgb(255 255 255 / 0.55)" }], {
        size: [44, 60],
        flip: false,
        spin: false,
      }),
    ],
    behaviors: [
      pop({ reach: 0.9 }),
      on("pop", (balloon) => {
        children(balloon, {
          count: 36,
          spread: 360,
          even: true,
          speed: 0.55,
          gravity: 0.8,
          duration: 1600,
        });
      }),
    ],
  },
  async (options) => await burst({ ...options, from: bottomEdge(options, 40) })
);
