import { form } from "../src/behaviors/form";
import { burst } from "../src/burst";
import { confetti } from "../src/presets/confetti";
import { hearts } from "../src/presets/hearts";
import { streamers } from "../src/presets/streamers";
import { supernova } from "../src/presets/supernova";
import { canvas2d } from "../src/render";
import { circle } from "../src/shapes/circle";
import { sample } from "../src/spawners/sample";
import { stageOf } from "../src/stage";

const colors = ["#ff5025", "#ff98c8", "#514aff", "#ffb000", "#179764", "#fe3862"];
export type Scene = "title" | "confetti" | "hearts" | "streamers" | "supernova" | "form" | "end";

export function paint(canvas: HTMLCanvasElement, scene: Scene, seconds: number) {
  const steps = Math.round(seconds * 60) + (scene === "title" ? 15 : 0);
  simulate(canvas, steps, (tick) => {
    const shared = { canvas, seed: 109, emit: 0, from: { x: 540, y: 720 } };
    if (scene === "title" || scene === "end") {
      if (tick === 0) {
        void confetti({
          ...shared,
          colors,
          from: { x: 540, y: 515 },
          spread: 360,
          count: 380,
          speed: 2.55,
          scale: 2.4,
          drag: 0.948,
          gravity: 1.55,
          emit: 0.12,
        });
      }
    } else if (scene === "form") {
      if (tick !== 0) {
        return;
      }
      const { left, top } = canvas.getBoundingClientRect();
      const words = ["Hi!", "WOW!", "hurrah"].map((word) =>
        sample(word, {
          font: "Arial",
          gap: 8,
          box: { x: left + 106, y: top + 243, width: 868, height: 430 },
        })
      );
      void burst({
        ...shared,
        count: Math.max(...words.map((w) => w.points.length / 2)),
        from: { x: 0, y: 0, width: 1080, height: 940 },
        colors: ["#ff6339", "#ffbd3e", "#ff96ce", "#fff4d0"],
        gravity: 0,
        duration: 9000,
        shapes: [circle({ size: 6.8, flip: false })],
        // oxlint-disable-next-line unicorn/no-thenable -- Hurrah uses then to specify how the last shape ends.
        behaviors: [form(words, { hold: 1.33, then: "stay", strength: 0.077, damping: 0.77 })],
      });
    } else if (scene === "supernova") {
      const point = [
        [540, 440],
        [240, 305],
        [800, 572],
        [640, 269],
      ][tick / 30];
      if (point) {
        void supernova({
          ...shared,
          seed: tick + 7,
          from: { x: point[0]!, y: point[1]! },
          scale: 2.6,
          speed: tick ? 1.65 : 2.75,
          count: 200,
        });
      }
    } else if (tick === 0 || tick === 60) {
      const preset = { confetti, hearts, streamers }[scene];
      void preset({
        ...shared,
        seed: tick + 4,
        colors: scene === "hearts" ? undefined : colors,
        from: { x: tick ? 690 : 404, y: 736 },
        angle: tick ? 110 : 70,
        spread: 98,
        speed: scene === "streamers" ? 2.1 : 2.55,
        gravity: 2.3,
        drag: 0.954,
        scale: scene === "hearts" ? 2.9 : 2.35,
        count: scene === "streamers" ? 38 : scene === "hearts" ? 74 : 175,
        emit: 0.19,
      });
    }
  });
}

export function simulate(canvas: HTMLCanvasElement, steps: number, launch: (tick: number) => void) {
  // Drive a private Hurrah stage synchronously so seeking and parallel renders agree.
  let draw!: FrameRequestCallback;
  const view = {
    devicePixelRatio: 1,
    scrollX: 0,
    scrollY: 0,
    requestAnimationFrame(nextFrame: FrameRequestCallback) {
      draw = nextFrame;
      return 1;
    },
  };
  let visible = false;
  const painter = canvas2d(canvas)!;
  const stage = stageOf({ defaultView: view } as unknown as Document, canvas, 0, () => ({
    ...painter,
    draw(...args) {
      if (visible) {
        painter.draw(...args);
      }
    },
  }))!;
  try {
    for (let i = 0; i <= steps; i += 1) {
      if (i === 0) {
        launch(0);
      }
      if (i % 30 === 0 || i === steps) {
        visible = i === steps;
        stage.carry = i === 0 ? 0 : i % 30 || 30;
        draw(1);
        if (i > 0) {
          launch(i);
        }
      }
    }
  } finally {
    stage.stop();
  }
}
