import {
  align,
  attract,
  burst,
  children,
  circle,
  collide,
  explode,
  fadeIn,
  field,
  form,
  glow,
  HEART,
  image,
  line,
  on,
  outline,
  over,
  path,
  pop,
  rect,
  repel,
  ribbon,
  ring,
  sample,
  sequence,
  SPARKLE,
  sprite,
  STAR,
  stream,
  text,
  trail,
  turbulence,
  twinkle,
  vortex,
  webgl,
  wind,
} from "hurrah";
import type { Stream } from "hurrah";
import { logo } from "hurrah/presets/logo";

/** A slider of a demo: which value it sets, its range, and where it starts. */
type Control = {
  key: string;
  label: string;
  min: number;
  max: number;
  step: number;
  value: number;
};

/** What a demo's `run` gets: where to draw, what to fire from, and the slider values. */
type DemoContext = {
  canvas: HTMLCanvasElement;
  /** The demo's fire button. */
  button: HTMLButtonElement;
  /** The demo's target element, when the demo has one. */
  target: HTMLElement | null;
  values: Record<string, number>;
  /** Writes a line under the demo: a count, a status. */
  say: (message: string) => void;
};

/**
 * One live section of a docs page. `run` fires it (a burst returns a promise; a stream returns
 * the stream, and the demo shows Start and Stop). `code` is the snippet shown under it, built
 * from the slider values so it always matches what plays.
 */
export type DemoSpec = {
  label: string;
  run: (context: DemoContext) => Promise<unknown> | Stream;
  code: (values: Record<string, number>) => string;
  controls?: Control[];
  /** A dark stage, for effects that add light (glow). */
  dark?: boolean;
  /** An element in the stage the demo aims at, lands on, or spells. */
  target?: { kind: "chip" | "card" | "word"; label: string };
  /** Fire once when it first shows. */
  auto?: boolean;
};

const fmt = (value: number) => String(Math.round(value * 1000) / 1000);

/** The butterfly sprite sheet in `public/`: 4 frames in one row. */
const butterflies =
  typeof Image === "undefined"
    ? undefined
    : sprite("/butterfly-sheet.png", { frames: 4, fps: 10, size: [22, 30] });
const mark =
  typeof Image === "undefined" ? undefined : image("/hurrah.svg", { size: [16, 24], flip: false });

export const DEMOS: Record<string, DemoSpec> = {
  quick: {
    label: "Celebrate",
    auto: true,
    run: async ({ canvas, button }) => await burst({ from: button, canvas }),
    code: () => `burst({ from: button });`,
  },
  logo: {
    label: "Launch",
    run: async ({ canvas, button }) =>
      await logo({
        from: button,
        canvas,
        image: "/hurrah.svg",
        colors: ["#7900ff", "#ff354b", "#ffbe00", "#00d4b5"],
      }),
    code: () =>
      `logo({ from: button, image: "/hurrah.svg", colors: ["#7900ff", "#ff354b", "#ffbe00", "#00d4b5"] });`,
  },
  aim: {
    label: "Fire",
    controls: [
      { key: "angle", label: "angle", min: -180, max: 180, step: 1, value: 90 },
      { key: "spread", label: "spread", min: 0, max: 360, step: 1, value: 70 },
      { key: "count", label: "count", min: 1, max: 300, step: 1, value: 80 },
    ],
    run: async ({ canvas, button, values }) => await burst({ from: button, canvas, ...values }),
    code: (v) =>
      `burst({ from: button, angle: ${v.angle}, spread: ${v.spread}, count: ${v.count} });`,
  },
  physics: {
    label: "Fire",
    controls: [
      { key: "speed", label: "speed", min: 0.1, max: 2, step: 0.05, value: 1 },
      { key: "gravity", label: "gravity", min: -1, max: 3, step: 0.05, value: 1 },
      { key: "drag", label: "drag", min: 0.85, max: 0.995, step: 0.005, value: 0.94 },
      { key: "wind", label: "wind", min: -0.1, max: 0.1, step: 0.005, value: 0 },
    ],
    run: async ({ canvas, button, values }) => await burst({ from: button, canvas, ...values }),
    code: (v) =>
      `burst({ from: button, speed: ${fmt(v.speed!)}, gravity: ${fmt(v.gravity!)}, drag: ${fmt(v.drag!)}, wind: ${fmt(v.wind!)} });`,
  },
  even: {
    label: "Ring",
    controls: [{ key: "count", label: "count", min: 6, max: 120, step: 1, value: 36 }],
    run: async ({ canvas, button, values }) =>
      await burst({
        from: button,
        canvas,
        count: values.count,
        spread: 360,
        even: true,
        speed: 0.6,
        gravity: 0.2,
        shapes: [circle({ size: 5, flip: false })],
      }),
    code: (v) => `burst({ from: button, count: ${v.count}, spread: 360, even: true, speed: 0.6 });`,
  },
  emit: {
    label: "Puff",
    controls: [{ key: "emit", label: "emit", min: 0, max: 2, step: 0.05, value: 0.07 }],
    run: async ({ canvas, button, values }) =>
      await burst({ from: button, canvas, emit: values.emit }),
    code: (v) => `burst({ from: button, emit: ${fmt(v.emit!)} });`,
  },
  seed: {
    label: "Fire seed",
    controls: [{ key: "seed", label: "seed", min: 1, max: 50, step: 1, value: 7 }],
    run: async ({ canvas, button, values }) =>
      await burst({ from: button, canvas, seed: values.seed, count: 40 }),
    code: (v) => `burst({ from: button, seed: ${v.seed} }); // the same burst every time`,
  },
  stream: {
    label: "Start",
    controls: [{ key: "rate", label: "rate", min: 5, max: 200, step: 5, value: 40 }],
    run: ({ canvas, values }) =>
      stream({
        canvas,
        from: { x: 0, y: -10, width: canvas.clientWidth, height: 0 },
        rate: values.rate,
        angle: -90,
        spread: 30,
        speed: 0.08,
        gravity: 0.3,
        duration: 4000,
      }),
    code: (v) =>
      `const rain = stream({ from: topEdge, rate: ${v.rate}, angle: -90, for: 4000 });\nawait rain.done;`,
  },
  "rate-fn": {
    label: "Start",
    run: ({ canvas, button }) =>
      stream({
        canvas,
        from: button,
        rate: (seconds) => Math.min(200, seconds * 80),
        for: 3000,
        angle: 90,
        spread: 30,
        speed: 0.9,
      }),
    code: () =>
      `stream({ from: button, rate: (seconds) => Math.min(200, seconds * 80), for: 3000 });`,
  },
  follow: {
    label: "Start",
    target: { kind: "chip", label: "Drag me" },
    run: ({ canvas, target }) =>
      stream({
        canvas,
        from: target!,
        follow: true,
        rate: 90,
        spread: 360,
        speed: 0.25,
        gravity: 0.4,
        duration: 1400,
        shapes: [circle({ size: [3, 5], flip: false })],
      }),
    code: () => `stream({ from: item, follow: true, rate: 90, spread: 360, for: 3000 });`,
  },
  "shape-rect": {
    label: "Strips",
    run: async ({ canvas, button }) =>
      await burst({ from: button, canvas, shapes: [rect({ size: [6, 10], aspect: [1.4, 2] })] }),
    code: () => `burst({ from: button, shapes: [rect({ size: [6, 10], aspect: [1.4, 2] })] });`,
  },
  "shape-path": {
    label: "Hearts and stars",
    run: async ({ canvas, button }) =>
      await burst({
        from: button,
        canvas,
        count: 50,
        colors: ["#ff3b6b", "#ffb020", "#f472b6"],
        shapes: [path(HEART, { size: [12, 18], flip: false }), path(STAR, { size: [10, 16] })],
      }),
    code: () => `burst({ from: button, shapes: [path(HEART), path(STAR)] });`,
  },
  "shape-text": {
    label: "Emoji",
    run: async ({ canvas, button }) =>
      await burst({
        from: button,
        canvas,
        count: 30,
        shapes: [text("🎉"), text("🥳"), text("✨")],
      }),
    code: () => `burst({ from: button, shapes: [text("🎉"), text("🥳"), text("✨")] });`,
  },
  "shape-image": {
    label: "Logos",
    run: async ({ canvas, button }) =>
      await burst({ from: button, canvas, count: 24, shapes: mark ? [mark] : undefined }),
    code: () => `burst({ from: button, shapes: [image("/hurrah.svg", { size: [16, 24] })] });`,
  },
  "shape-sprite": {
    label: "Butterflies",
    run: async ({ canvas, button }) =>
      await burst({
        from: button,
        canvas,
        count: 14,
        speed: 0.5,
        gravity: -0.15,
        drag: 0.97,
        sway: 2,
        duration: 4000,
        shapes: butterflies ? [butterflies] : undefined,
        behaviors: [turbulence({ strength: 0.08 })],
      }),
    code: () =>
      `const butterfly = sprite("/butterfly-sheet.png", { frames: 4, fps: 10 });\nburst({ from: button, shapes: [butterfly], gravity: -0.15 });`,
  },
  "over-alpha": {
    label: "Fade in and out",
    run: async ({ canvas, button }) =>
      await burst({ from: button, canvas, fade: 0, behaviors: [over({ alpha: [0, 1, 1, 0] })] }),
    code: () => `burst({ from: button, fade: 0, behaviors: [over({ alpha: [0, 1, 1, 0] })] });`,
  },
  "over-size": {
    label: "Shrink away",
    run: async ({ canvas, button }) =>
      await burst({ from: button, canvas, behaviors: [over({ size: [1.6, 1, 0] })] }),
    code: () => `burst({ from: button, behaviors: [over({ size: [1.6, 1, 0] })] });`,
  },
  "over-color": {
    label: "Cool down",
    dark: true,
    run: async ({ canvas, button }) =>
      await burst({
        from: button,
        canvas,
        count: 70,
        gravity: -0.2,
        speed: 0.6,
        shapes: [circle({ size: [3, 5], flip: false })],
        behaviors: [over({ color: ["#fff3b0", "#ffb020", "#ff4d2e", "#5a1208"] })],
      }),
    code: () =>
      `burst({ from: button, behaviors: [over({ color: ["#fff3b0", "#ffb020", "#ff4d2e", "#5a1208"] })] });`,
  },
  "fade-in": {
    label: "Appear",
    run: async ({ canvas, button }) =>
      await burst({ from: button, canvas, emit: 0.6, behaviors: [fadeIn(0.4)] }),
    code: () => `burst({ from: button, behaviors: [fadeIn(0.4)] });`,
  },
  twinkle: {
    label: "Twinkle",
    controls: [
      { key: "speed", label: "speed", min: 0.5, max: 10, step: 0.5, value: 4 },
      { key: "depth", label: "depth", min: 0, max: 1, step: 0.05, value: 0.7 },
    ],
    run: async ({ canvas, button, values }) =>
      await burst({
        from: button,
        canvas,
        count: 40,
        speed: 0.5,
        gravity: 0.05,
        duration: 3000,
        colors: ["#f5c542", "#ffe9a8"],
        shapes: [path(SPARKLE, { size: [10, 16], flip: false })],
        behaviors: [twinkle({ speed: values.speed, depth: values.depth })],
      }),
    code: (v) =>
      `burst({ from: button, behaviors: [twinkle({ speed: ${fmt(v.speed!)}, depth: ${fmt(v.depth!)} })] });`,
  },
  glow: {
    label: "Glow",
    dark: true,
    run: async ({ canvas, button }) =>
      await burst({
        from: button,
        canvas,
        count: 120,
        spread: 360,
        speed: 0.5,
        gravity: 0.1,
        colors: ["#38bdf8", "#a855f7", "#f472b6"],
        shapes: [circle({ size: [4, 8], flip: false })],
        behaviors: [glow()],
      }),
    code: () => `burst({ from: button, spread: 360, behaviors: [glow()] });`,
  },
  trail: {
    label: "Trails",
    dark: true,
    controls: [{ key: "length", label: "length", min: 2, max: 24, step: 1, value: 10 }],
    run: async ({ canvas, button, values }) =>
      await burst({
        from: button,
        canvas,
        count: 40,
        spread: 360,
        even: true,
        speed: 0.8,
        gravity: 0.4,
        drag: 0.95,
        shapes: [circle({ size: 3, flip: false })],
        behaviors: [trail({ length: values.length }), glow()],
      }),
    code: (v) =>
      `burst({ from: button, spread: 360, even: true, behaviors: [trail({ length: ${v.length} }), glow()] });`,
  },
  align: {
    label: "Arrows",
    run: async ({ canvas, button }) =>
      await burst({
        from: button,
        canvas,
        count: 30,
        speed: 1.1,
        shapes: [rect({ size: 2, aspect: [6, 8], radius: 1, flip: false })],
        behaviors: [align({ offset: -90 })],
      }),
    code: () =>
      `burst({ from: button, shapes: [rect({ size: 2, aspect: 7, flip: false })], behaviors: [align({ offset: -90 })] });`,
  },
  turbulence: {
    label: "Gusts",
    controls: [{ key: "strength", label: "strength", min: 0, max: 0.4, step: 0.01, value: 0.12 }],
    run: async ({ canvas, values }) =>
      await burst({
        canvas,
        from: { x: 0, y: -10, width: canvas.clientWidth, height: 0 },
        count: 60,
        angle: -90,
        speed: 0.05,
        gravity: 0.15,
        drag: 0.98,
        emit: 2,
        duration: 6000,
        behaviors: [turbulence({ strength: values.strength })],
      }),
    code: (v) =>
      `burst({ from: topEdge, angle: -90, behaviors: [turbulence({ strength: ${fmt(v.strength!)} })] });`,
  },
  attract: {
    label: "Pay out",
    target: { kind: "chip", label: "Wallet" },
    run: async ({ canvas, button, target, say }) => {
      let arrived = 0;
      say("0 arrived");
      await burst({
        from: button,
        canvas,
        count: 30,
        speed: 0.8,
        gravity: 0,
        duration: 4000,
        colors: ["#f5c542", "#e0a526"],
        shapes: [circle({ size: [6, 9] })],
        behaviors: [
          attract(target!, { strength: 0.5 }),
          on("arrive", () => {
            say(`${++arrived} arrived`);
          }),
        ],
      });
    },
    code: () =>
      `burst({ from: button, gravity: 0, behaviors: [attract(wallet), on("arrive", count)] });`,
  },
  repel: {
    label: "Start",
    run: ({ canvas }) =>
      stream({
        canvas,
        from: { x: 0, y: 0, width: canvas.clientWidth, height: canvas.clientHeight },
        rate: 20,
        spread: 360,
        speed: 0.02,
        gravity: 0,
        drag: 0.92,
        duration: 5000,
        shapes: [circle({ size: [3, 6], flip: false })],
        behaviors: [fadeIn(0.5), repel("pointer", { radius: 90, strength: 1.2 })],
      }),
    code: () =>
      `stream({ from: wholeBox, for: 4000, gravity: 0, behaviors: [repel("pointer", { radius: 90 })] });\n// Move the pointer through the box.`,
  },
  vortex: {
    label: "Drain",
    dark: true,
    run: async ({ canvas, button }) =>
      await burst({
        canvas,
        from: ring(button, 110, { outward: false }),
        count: 120,
        speed: 0.05,
        gravity: 0,
        emit: 0.3,
        duration: 3200,
        shapes: [circle({ size: [2, 4], flip: false })],
        behaviors: [
          vortex(button, { strength: 0.4 }),
          attract(button, { strength: 0.2, radius: 10 }),
          over({ color: ["#fde68a", "#a855f7", "#1e1b4b"] }),
        ],
      }),
    code: () =>
      `burst({ from: ring(button, 110), gravity: 0, behaviors: [vortex(button), attract(button)] });`,
  },
  form: {
    label: "Spell it",
    target: { kind: "word", label: "HELLO, then WORLD" },
    run: async ({ canvas, button, target }) => {
      const hello = sample("HELLO", { box: target!, gap: 5 });
      const world = sample("WORLD", { box: target!, gap: 5 });
      await burst({
        from: button,
        canvas,
        count: 260,
        speed: 0.9,
        gravity: 0,
        duration: 5200,
        shapes: [circle({ size: 3.5, flip: false })],
        behaviors: [form([hello, world], { hold: 1.6 })],
      });
    },
    code: () =>
      `const hello = sample("HELLO", { box: heading });\nconst world = sample("WORLD", { box: heading });\nburst({ from: button, count: 260, gravity: 0, duration: 5200, behaviors: [form([hello, world])] });`,
  },
  "collide-floor": {
    label: "Drop coins",
    run: async ({ canvas, button, say }) => {
      let hits = 0;
      await burst({
        from: button,
        canvas,
        count: 24,
        speed: 1,
        gravity: 1.3,
        duration: 4000,
        colors: ["#f5c542", "#e0a526"],
        shapes: [circle({ size: [8, 12] })],
        behaviors: [
          collide({ edges: ["floor", "walls"], bounce: 0.5 }),
          on("land", () => {
            say(`${++hits} landings`);
          }),
        ],
      });
    },
    code: () =>
      `burst({ from: button, behaviors: [collide({ edges: ["floor", "walls"], bounce: 0.5 }), on("land", playClink)] });`,
  },
  "collide-card": {
    label: "Drop",
    target: { kind: "card", label: "Card" },
    run: async ({ canvas, target }) =>
      await burst({
        canvas,
        from: { x: canvas.clientWidth * 0.2, y: -10, width: canvas.clientWidth * 0.6, height: 0 },
        count: 60,
        angle: -90,
        spread: 20,
        speed: 0.1,
        emit: 0.8,
        duration: 4500,
        behaviors: [collide({ with: target!, bounce: 0.2, friction: 0.6 })],
      }),
    code: () =>
      `burst({ from: topEdge, angle: -90, behaviors: [collide({ with: card, bounce: 0.2, friction: 0.6 })] });`,
  },
  tumble: {
    label: "Fire",
    controls: [
      { key: "flip", label: "flip", min: 0, max: 2, step: 0.1, value: 1 },
      { key: "roll", label: "roll", min: 0, max: 3, step: 0.1, value: 1 },
      { key: "shade", label: "shade", min: 0, max: 1, step: 0.05, value: 0.4 },
    ],
    run: async ({ canvas, button, values }) =>
      await burst({ from: button, canvas, count: 60, scale: 1.8, speed: 0.8, ...values }),
    code: (v) =>
      `burst({ from: button, flip: ${fmt(v.flip!)}, roll: ${fmt(v.roll!)}, shade: ${fmt(v.shade!)} });`,
  },
  ribbon: {
    label: "Streamers",
    run: async ({ canvas, button }) =>
      await burst({
        from: button,
        canvas,
        count: 18,
        speed: 1.05,
        drag: 0.95,
        gravity: 0.75,
        duration: 4200,
        shapes: [ribbon({ size: [5, 7], length: 100 })],
      }),
    code: () => `burst({ from: button, shapes: [ribbon({ size: [5, 7], length: 100 })] });`,
  },
  wind: {
    label: "Start",
    run: ({ canvas, say }) => {
      const snow = stream({
        canvas,
        from: { x: -canvas.clientWidth * 0.5, y: -10, width: canvas.clientWidth * 1.5, height: 0 },
        rate: 50,
        angle: -90,
        spread: 30,
        speed: 0.05,
        gravity: 0.12,
        drag: 0.98,
        duration: 5000,
        colors: ["#ffffff", "#dbeafe"],
        shapes: [circle({ size: [3, 6], flip: false })],
      });
      // The field starts a second in, so you see it take the snow that is already falling.
      const start = setTimeout(() => {
        const stop = field(wind({ x: 0.12, gusts: 0.9 }), { canvas });
        say("Watch the wind bend the falling snow.");
        void snow.done.then(stop);
      }, 1000);
      void (async () => {
        await snow.done;
        clearTimeout(start);
      })();
      return snow;
    },
    dark: true,
    code: () =>
      `const snow = stream({ from: topEdge, rate: 50, angle: -90, for: 4000 });\nconst removeWind = field(wind({ x: 0.12, gusts: 0.9 }));\nawait snow.done;\nremoveWind();`,
  },
  pop: {
    label: "Blow bubbles",
    run: async ({ canvas, button, say }) => {
      let popped = 0;
      await burst({
        from: button,
        canvas,
        count: 14,
        spread: 100,
        speed: 0.35,
        gravity: -0.25,
        drag: 0.95,
        sway: 2,
        emit: 0.6,
        duration: 6000,
        colors: ["rgb(56 189 248 / 0.35)", "rgb(244 114 182 / 0.35)"],
        shapes: [circle({ size: [18, 30], flip: false })],
        behaviors: [
          pop(),
          on("pop", (bubble) => {
            say(`${++popped} popped`);
            children(bubble, {
              count: 10,
              spread: 360,
              even: true,
              speed: 0.3,
              gravity: 0.4,
              duration: 450,
              colors: ["#ffffff"],
              shapes: [circle({ size: [2, 3], flip: false })],
            });
          }),
        ],
      });
    },
    code: () =>
      `burst({ shapes: [bubble], behaviors: [pop(), on("pop", (p) => children(p, { count: 10, spread: 360 }))] });`,
  },
  webgl: {
    label: "Fire",
    dark: true,
    controls: [{ key: "count", label: "count", min: 1000, max: 20_000, step: 1000, value: 8000 }],
    run: async ({ canvas, button, values }) =>
      await burst({
        from: button,
        canvas,
        renderer: webgl,
        count: values.count,
        spread: 360,
        speed: 1.2,
        scale: 0.7,
        duration: 3200,
      }),
    code: (v) =>
      `import { burst, webgl } from "hurrah";\nburst({ from: button, renderer: webgl, count: ${v.count}, spread: 360 });`,
  },
  explode: {
    label: "Launch",
    dark: true,
    run: async ({ canvas, button }) =>
      await burst({
        from: button,
        canvas,
        count: 1,
        spread: 6,
        speed: 1.25,
        drag: 0.96,
        duration: 900,
        fade: 0,
        colors: ["#fff4d6"],
        shapes: [circle({ size: 3.5, flip: false })],
        behaviors: [
          trail({ length: 10 }),
          explode({
            count: 60,
            spread: 360,
            even: true,
            speed: 0.55,
            gravity: 0.3,
            drag: 0.93,
            duration: 1600,
            inherit: 0.2,
            colors: ["#ff5e7e", "#ffd1dc"],
            shapes: [circle({ size: 3, flip: false })],
            behaviors: [trail({ length: 5 }), glow()],
          }),
        ],
      }),
    code: () =>
      `burst({ count: 1, duration: 900, behaviors: [trail(), explode({ count: 60, spread: 360, even: true })] });`,
  },
  ring: {
    label: "Ring",
    run: async ({ canvas, button }) =>
      await burst({
        canvas,
        from: ring(button, 40),
        count: 60,
        spread: 0,
        speed: 0.5,
        gravity: 0.2,
      }),
    code: () => `burst({ from: ring(button, 40), spread: 0 });`,
  },
  line: {
    label: "Curtain",
    run: async ({ canvas }) => {
      const y = canvas.clientHeight - 4;
      await burst({
        canvas,
        from: line({ x: 0, y }, { x: canvas.clientWidth, y }, { angle: 90 }),
        count: 120,
        spread: 20,
        speed: 0.7,
        emit: 0.5,
      });
    },
    code: () => `burst({ from: line(bottomLeft, bottomRight, { angle: 90 }), count: 120 });`,
  },
  outline: {
    label: "Outline",
    target: { kind: "card", label: "Card" },
    run: async ({ canvas, target }) =>
      await burst({
        canvas,
        from: outline(target!),
        count: 80,
        spread: 20,
        speed: 0.25,
        gravity: 0.1,
        shapes: [circle({ size: [2, 4], flip: false })],
      }),
    code: () => `burst({ from: outline(card), spread: 20, speed: 0.25 });`,
  },
  sequence: {
    label: "Play show",
    run: async ({ canvas, button }) =>
      await sequence(
        [
          [
            0,
            async () =>
              await burst({
                canvas,
                from: { x: 0, y: canvas.clientHeight },
                angle: 60,
                spread: 40,
                speed: 1.1,
                count: 60,
              }),
          ],
          [
            300,
            async () =>
              await burst({
                canvas,
                from: { x: canvas.clientWidth, y: canvas.clientHeight },
                angle: 120,
                spread: 40,
                speed: 1.1,
                count: 60,
              }),
          ],
          [
            900,
            async () =>
              await burst({
                canvas,
                from: button,
                spread: 360,
                even: true,
                count: 50,
                speed: 0.6,
                shapes: [path(STAR, { size: [10, 14] })],
              }),
          ],
        ],
        { canvas }
      ),
    code: () =>
      `sequence([\n  [0, () => burst({ from: bottomLeft, angle: 60 })],\n  [300, () => burst({ from: bottomRight, angle: 120 })],\n  [900, () => burst({ from: button, spread: 360, shapes: [path(STAR)] })],\n]);`,
  },
};
