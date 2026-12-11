import { burst, circle, path, text, type BurstOptions } from "../src/index.ts";

const heart = path("M12 21s-8-5.2-8-11a4.5 4.5 0 0 1 8-2.8A4.5 4.5 0 0 1 20 10c0 5.8-8 11-8 11z", {
  size: [12, 18],
  flip: false,
});
const star = path("M12 2l3 7h7l-5.5 4.5 2 7.5L12 17l-6.5 4 2-7.5L2 9h7z", { size: [10, 16] });
const target = document.querySelector<HTMLCanvasElement>("#target")!;
const stats = document.querySelector<HTMLElement>("#stats")!;

const demos: Record<string, (from: Element) => BurstOptions | BurstOptions[]> = {
  confetti: (from) => ({ from }),
  emoji: (from) => ({ from, shapes: [text("🎉"), text("✨"), text("🥳")], count: 30, speed: 0.9 }),
  hearts: (from) => ({ from, shapes: [heart], colors: ["var(--accent)", "#f472b6", "#ffb020"], count: 40 }),
  snow: () => ({
    from: { x: 0, y: -20, width: innerWidth, height: 0 },
    shapes: [circle({ size: [3, 7] })],
    colors: ["#ffffff", "#dbeafe", "#e0f2fe"],
    count: 150,
    angle: -90,
    spread: 30,
    speed: 0.05,
    gravity: 0.15,
    drag: 0.98,
    duration: 7000,
    emit: 2.5,
  }),
  cannons: () => [
    { from: { x: 0, y: innerHeight }, angle: 60, spread: 50, speed: 1.4, count: 120 },
    { from: { x: innerWidth, y: innerHeight }, angle: 120, spread: 50, speed: 1.4, count: 120 },
  ],
  fireworks: (from) => ({ from, spread: 360, speed: 0.7, gravity: 0.35, shapes: [star, circle({ size: [3, 5] })], count: 120 }),
  bubbles: (from) => ({
    from,
    shapes: [circle({ size: [6, 14], flip: false })],
    colors: ["rgb(56 189 248 / 0.6)", "rgb(139 92 246 / 0.5)"],
    gravity: -0.4,
    angle: 90,
    spread: 120,
    speed: 0.4,
    count: 40,
  }),
  canvas: () => ({ canvas: target, from: { x: target.clientWidth / 2, y: 260 }, count: 150, speed: 1.1 }),
  stress: (from) => ({ from, count: 1000, spread: 160, speed: 1.3 }),
  abort: (from) => {
    const controller = new AbortController();
    setTimeout(() => controller.abort(), 600);
    return { from, count: 150, signal: controller.signal };
  },
};

/** The longest frame while particles fly, so a regression shows on the page itself. */
function watchFrames(done: Promise<unknown>, label: string) {
  let last = performance.now();
  let worst = 0;
  let frames = 0;
  let over = 0;
  let running = true;
  const tick = (now: number) => {
    const gap = now - last;
    last = now;
    frames++;
    worst = Math.max(worst, gap);
    if (gap > 20) over++;
    if (running) requestAnimationFrame(tick);
  };
  requestAnimationFrame(tick);
  const started = performance.now();
  void done.then(() => {
    running = false;
    stats.textContent = `${label}: ${frames} frames in ${Math.round(performance.now() - started)}ms, ${over} over 20ms, worst ${worst.toFixed(1)}ms`;
  });
}

document.addEventListener("click", (event) => {
  const button = (event.target as Element).closest<HTMLButtonElement>("button[data-demo]");
  if (!button) return;
  const name = button.dataset.demo!;
  const config = demos[name]!(button);
  const runs = (Array.isArray(config) ? config : [config]).map((options) => burst(options));
  stats.textContent = `${name}: running`;
  watchFrames(Promise.all(runs), name);
});

