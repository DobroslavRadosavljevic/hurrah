const stamp = (scene) => scene.inspect().map((p) => [p.x, p.y, p.seed]);
// Runs inside the demo page (see api-check.ts): exercises the engine API and returns the results as JSON.
// The last value is the promise the runner awaits, so the IIFE has no `void` in front.
const url = (file) =>
  performance
    .getEntriesByType("resource")
    .map((e) => e.name)
    .filter((n) => n.includes(`/src/${file}.ts`))
    .toSorted()
    .at(-1);
const wait = async (ms) => {
  await new Promise((resolve) => {
    setTimeout(resolve, ms);
  });
};
(async () => {
  const pb = await import(url("index"));
  const st = await import(url("stage"));
  const all = () => [...st.stages.values()].flatMap((s) => s.particles);
  const out = {};
  pb.clear();
  await wait(100);

  // A + H: children count toward the parent promise; death and land events fire.
  let born = 0;
  let deaths = 0;
  const t0 = performance.now();
  await pb.burst({
    count: 3,
    duration: 300,
    gravity: 0,
    from: { x: 400, y: 300 },
    behaviors: [
      pb.on("death", () => deaths++),
      pb.explode({ count: 5, duration: 400, behaviors: [pb.on("death", () => born++)] }),
    ],
  });
  out.childrenWaited = Math.round(performance.now() - t0) >= 450;
  out.deaths = deaths;
  out.childDeaths = born;

  // G: same seed, same particles.
  pb.burst({ count: 5, seed: 7, from: { x: 300, y: 300 }, duration: 2000 });
  const a = all()
    .slice(-5)
    .map((p) => [p.vx.toFixed(4), p.w.toFixed(3)].join(","));
  pb.burst({ count: 5, seed: 7, from: { x: 300, y: 300 }, duration: 2000 });
  const b = all()
    .slice(-5)
    .map((p) => [p.vx.toFixed(4), p.w.toFixed(3)].join(","));
  out.seedSame = JSON.stringify(a) === JSON.stringify(b);
  pb.clear();
  await wait(60);

  // E: depth order (a depth 1 burst made first still draws above a later depth 0 one).
  // A separate scene excludes canceled particles awaiting the demo's next frame.
  const layers = pb.createScene({ manual: true });
  try {
    void layers.burst({ count: 3, depth: 1 });
    void layers.burst({ count: 3, depth: 0 });
    out.depthOrder = layers
      .inspect()
      .map((p) => p.depth)
      .join("");
  } finally {
    layers.destroy();
  }

  // F: reuse. After a burst dies, the next one takes objects from the pool.
  await pb.burst({ count: 20, duration: 200 });
  const before = st.pool.length;
  pb.burst({ count: 20, duration: 200 });
  out.poolReused = before >= 20 && st.pool.length === before - 20;
  pb.clear();
  await wait(60);

  // B: land on an element. Drop onto the card; particles should rest on its top edge.
  const card = document.querySelector(".scene-card");
  const box = card.getBoundingClientRect();
  let lands = 0;
  pb.burst({
    count: 10,
    from: { x: box.left + box.width / 2, y: box.top - 150 },
    spread: 10,
    angle: -90,
    speed: 0.1,
    sway: 0,
    duration: 3000,
    behaviors: [pb.collide({ with: card }), pb.on("land", () => lands++)],
  });
  await wait(1500);
  const resting = all().filter((p) => Math.abs(p.y + (p.h * p.scale) / 2 - box.top) < 2).length;
  out.landed = { lands, resting };
  pb.clear();
  await wait(60);

  // B: attract + arrive.
  let arrived = 0;
  await pb.burst({
    count: 10,
    from: { x: 200, y: 200 },
    gravity: 0,
    duration: 4000,
    behaviors: [pb.attract({ x: 600, y: 500 }), pb.on("arrive", () => arrived++)],
  });
  out.arrived = arrived;

  // B: repel the pointer (a synthetic move puts the pointer at 500,300).
  pb.burst({
    count: 20,
    from: { x: 505, y: 300 },
    speed: 0.01,
    gravity: 0,
    drag: 0.9,
    sway: 0,
    duration: 2000,
    behaviors: [pb.repel("pointer", { radius: 120 })],
  });
  // The pointer moves after the burst starts, as a real one keeps moving.
  dispatchEvent(new PointerEvent("pointermove", { clientX: 500, clientY: 300 }));
  await wait(600);
  out.repelledMin = Math.round(Math.min(...all().map((p) => Math.hypot(p.x - 500, p.y - 300))));
  pb.clear();
  await wait(60);

  // C: ring, outline, sample + seek.
  pb.burst({
    count: 30,
    from: pb.ring({ x: 400, y: 400 }, 100),
    speed: 0.001,
    gravity: 0,
    duration: 2000,
  });
  out.ringRadius = all()
    .map((p) => Math.round(Math.hypot(p.x - 400, p.y - 400)))
    .filter((r) => r < 95 || r > 105).length;
  pb.clear();
  await wait(60);
  pb.burst({ count: 40, from: pb.outline(card), speed: 0.001, gravity: 0, duration: 2000 });
  out.outlineOnEdge = all().every(
    (p) =>
      Math.min(
        Math.abs(p.x - box.left),
        Math.abs(p.x - box.right),
        Math.abs(p.y - box.top),
        Math.abs(p.y - box.bottom)
      ) < 6
  );
  pb.clear();
  await wait(60);
  const word = pb.sample("HI", { box: { x: 300, y: 200, width: 300, height: 120 } });
  out.samplePoints = word.points.length / 2;
  pb.burst({
    count: 60,
    from: { x: 450, y: 600 },
    gravity: 0,
    duration: 4000,
    behaviors: [pb.form([word], { then: "stay" })],
  });
  await wait(1800);
  out.formInside = all().filter((p) => p.x > 295 && p.x < 605 && p.y > 195 && p.y < 325).length;
  pb.clear();
  await wait(60);

  // D: sequence timing, rate function, follow.
  const fired = [];
  const s0 = performance.now();
  await pb.sequence([
    [0, () => fired.push(0)],
    [300, () => fired.push(Math.round(performance.now() - s0))],
  ]);
  out.sequenceAt300 = fired[1] >= 280 && fired[1] < 420;
  const ramp = pb.stream({ rate: (t) => (t < 0.5 ? 0 : 120), duration: 3000, gravity: 0 });
  await wait(300);
  const early = all().length;
  await wait(600);
  const late = all().length;
  ramp.stop();
  pb.clear();
  await wait(60);
  out.rateRamp = { early, late };
  const mover = document.createElement("div");
  mover.style.cssText = "position:fixed;left:100px;top:100px;width:10px;height:10px";
  document.body.append(mover);
  const f = pb.stream({
    from: mover,
    follow: true,
    rate: 60,
    speed: 0.001,
    gravity: 0,
    sway: 0,
    duration: 3000,
  });
  await wait(200);
  mover.style.left = "700px";
  await wait(300);
  out.followMoved = all().some((p) => p.x > 650);
  f.stop();
  pb.clear();
  mover.remove();
  await wait(60);

  // E: a field moves particles already in flight.
  pb.burst({
    count: 20,
    from: { x: 200, y: 300 },
    speed: 0.001,
    gravity: 0,
    sway: 0,
    duration: 3000,
  });
  await wait(100);
  const stopWind = pb.field(pb.wind({ x: 0.3, gusts: 0 }));
  await wait(400);
  // Without a field they stay within 4 px of x = 200. The lightest particles (0.8 of the push)
  // move about 45 px in 400 ms, so 215 px proves the push without timing noise.
  out.fieldMoved = all().every((p) => p.x > 215);
  stopWind();
  pb.clear();
  await wait(60);

  // F: a press pops the particle under it, not one far away.
  let popped = 0;
  pb.burst({
    count: 1,
    from: { x: 300, y: 300 },
    speed: 0.001,
    gravity: 0,
    sway: 0,
    duration: 3000,
    shapes: [pb.circle({ size: 20 })],
    behaviors: [pb.pop(), pb.on("pop", () => popped++)],
  });
  await wait(150);
  window.dispatchEvent(new PointerEvent("pointerdown", { clientX: 600, clientY: 600 }));
  await wait(80);
  const farKept = all().length === 1;
  window.dispatchEvent(new PointerEvent("pointerdown", { clientX: 302, clientY: 298 }));
  await wait(80);
  out.popped = farKept && popped === 1 && all().length === 0;
  pb.clear();
  await wait(60);

  // G: form morphs from one shape to the next.
  const left = pb.sample("I", { box: { x: 100, y: 200, width: 120, height: 120 } });
  const right = pb.sample("I", { box: { x: 600, y: 200, width: 120, height: 120 } });
  pb.burst({
    count: 40,
    from: { x: 400, y: 500 },
    gravity: 0,
    duration: 5000,
    behaviors: [pb.form([left, right], { hold: 0.7, then: "stay" })],
  });
  await wait(600);
  const firstLeft = all().filter((p) => p.x < 260).length;
  await wait(1400);
  out.morphed = { firstLeft, thenRight: all().filter((p) => p.x > 560).length };
  pb.clear();
  await wait(60);

  // H: the WebGL renderer holds past the 2D limit.
  const glCanvas = document.createElement("canvas");
  glCanvas.style.cssText = "position:fixed;inset:0;width:100%;height:100%;pointer-events:none";
  document.body.append(glCanvas);
  pb.burst({
    canvas: glCanvas,
    renderer: pb.webgl,
    count: 6000,
    gravity: 0,
    speed: 0.1,
    duration: 2000,
  });
  const glStage = st.stages.get(glCanvas);
  out.webgl = {
    limit: glStage?.painter.limit,
    held: glStage?.particles.length,
    gl: !!glCanvas.getContext("webgl2"),
  };
  pb.clear();
  await wait(100);
  glCanvas.remove();

  // I: a ribbon keeps its links at their length.
  pb.burst({
    count: 3,
    gravity: 0.5,
    duration: 3000,
    shapes: [pb.ribbon({ length: 60, segments: 6 })],
  });
  await wait(500);
  const chain = all()[0]?.state?.chain?.points ?? new Float32Array(0);
  const links = [];
  for (let i = 1; i <= 6 && chain.length > i * 4 + 1; i++) {
    links.push(
      Math.hypot(chain[i * 4] - chain[(i - 1) * 4], chain[i * 4 + 1] - chain[(i - 1) * 4 + 1])
    );
  }
  out.ribbonLinks = links.length === 6 && links.every((l) => Math.abs(l - 10) < 0.5);
  pb.clear();
  await wait(60);

  // J: WebGL skips a picture it may not read (another origin, no CORS) instead of stopping.
  // `[::1]` is another origin than `localhost`, and a plain <img> loads it without CORS.
  const crossCanvas = document.createElement("canvas");
  crossCanvas.style.cssText = "position:fixed;inset:0;width:100%;height:100%;pointer-events:none";
  document.body.append(crossCanvas);
  const crossImage = pb.image(`http://[::1]:${location.port}/mark.png`);
  const warned = [];
  const { warn } = console;
  console.warn = (...args) => {
    warned.push(String(args[0]));
  };
  pb.burst({
    canvas: crossCanvas,
    renderer: pb.webgl,
    count: 10,
    duration: 1200,
    shapes: [crossImage],
  });
  await wait(700);
  const after = await Promise.race([
    pb
      .burst({ canvas: crossCanvas, renderer: pb.webgl, count: 5, duration: 300 })
      .then(() => "settled"),
    wait(2500).then(() => "stuck"),
  ]);
  console.warn = warn;
  out.crossOrigin = { after, warned: warned.some((text) => String(text).includes("CORS")) };
  pb.clear();
  await wait(100);
  crossCanvas.remove();

  // align + sprite exist.
  out.exports = [
    "align",
    "sprite",
    "children",
    "signal",
    "seeded",
    "line",
    "vortex",
    "over",
    "collide",
    "field",
    "wind",
    "form",
    "pop",
    "ribbon",
    "webgl",
    "canvas2d",
  ].every((k) => typeof pb[k] === "function");
  {
    // Drive separate clocks without relying on refresh rate or timer accuracy.
    const sceneOptions = { manual: true, seed: 51, maxParticles: 2 };
    const still = { count: 1, duration: 2000, emit: 0, speed: 0, sway: 0, gravity: 0 };
    const primary = pb.createScene(sceneOptions);
    const secondary = pb.createScene(sceneOptions);
    const start = { ...still, count: 3 };
    const first = primary.burst(start);
    const second = secondary.burst(start);
    out.repeat =
      JSON.stringify(stamp(primary)) === JSON.stringify(stamp(secondary)) &&
      primary.stats().droppedParticles === 1;
    primary.pause();
    primary.step(200);
    secondary.timeScale = 0.5;
    secondary.step(400);
    out.independent = primary.stats().ticks === 0 && secondary.stats().ticks === 12;
    primary.resume();
    primary.clear();
    await first;
    const letter = pb.sample("Q", { box: { x: 100, y: 100, width: 100, height: 100 } });
    let forms = 0;
    let initEvents = 0;
    let temporary;
    const formation = primary.burst({
      ...still,
      count: 2,
      behaviors: [
        pb.form([letter], { hold: 0.4 }),
        {
          init(p) {
            pb.signal(p, "ready");
            if (temporary === undefined) {
              temporary = p;
              p.life = 0.05;
            }
          },
        },
        pb.on("ready", () => {
          initEvents++;
        }),
        pb.on("form", () => {
          forms++;
        }),
      ],
    });
    primary.step(100);
    const reused = primary.burst({
      ...still,
      behaviors: [
        pb.on("form", () => {
          forms += 10;
        }),
      ],
    });
    const recycled = primary.inspect().includes(temporary);
    secondary.step(2000);
    primary.step(100);
    out.localClock = forms === 0;
    primary.step(200);
    out.formation = recycled === true && forms === 1 && initEvents === 2;
    primary.clear();
    await Promise.all([formation, reused]);
    const abort = new AbortController();
    let extra = 0;
    let nested = Promise.resolve();
    const parent = primary.burst({
      ...still,
      duration: 40,
      signal: abort.signal,
      behaviors: [
        pb.on("death", (p) => {
          pb.children(p, {
            count: 1,
            behaviors: [
              {
                init() {
                  extra++;
                },
              },
            ],
          });
          abort.abort();
          nested = primary.burst({ ...still, depth: -1 });
        }),
      ],
    });
    const neighbor = primary.burst({ ...still, depth: 2 });
    primary.step(100);
    await parent;
    out.reentrant =
      extra === 0 &&
      primary
        .inspect()
        .map((p) => p.depth)
        .join(",") === "-1,2";
    primary.clear();
    await Promise.all([nested, neighbor]);
    const errors = [];
    const handle = (error) => {
      errors.push(error.message);
    };
    const jobs = [
      primary
        .sequence([
          [
            0,
            () => {
              throw new Error("sync");
            },
          ],
        ])
        .catch(handle),
      primary
        .sequence([
          [
            0,
            async () => {
              await Promise.resolve();
              throw new Error("async");
            },
          ],
        ])
        .catch(handle),
      primary.stream({ rate: () => Number.NaN }).done.catch(handle),
      primary
        .burst({
          ...still,
          behaviors: [
            {
              step() {
                throw new Error("step");
              },
            },
          ],
        })
        .catch(handle),
      primary.burst({ shapes: [] }).catch(handle),
    ];
    let completed = 0;
    const good = primary.burst({
      ...still,
      duration: 50,
      onComplete() {
        completed++;
      },
    });
    primary.step(150);
    primary.render();
    await Promise.all([...jobs, good]);
    out.isolation = errors.length === 5 && completed === 1 && primary.stats().particles === 0;
    primary.destroy();
    secondary.destroy();
    await second;
    const interrupted = pb.createScene({ manual: true });
    await interrupted.burst({
      ...still,
      behaviors: [
        {
          init() {
            interrupted.destroy();
          },
        },
      ],
    });
    out.initDestroy =
      interrupted.canvas.isConnected === false && interrupted.inspect().length === 0;
    const originalMatch = window.matchMedia;
    const restoreMotion = pb.configure({ reducedMotion: "respect" });
    const accessible = pb.createScene({ manual: true });
    try {
      window.matchMedia = () => ({ matches: true });
      await accessible.burst(still);
      const reduced = accessible.burst({ ...still, count: 16, reducedMotion: "reduce" });
      out.motionPolicy = accessible.stats().particles === 4;
      accessible.clear();
      await reduced;
    } finally {
      window.matchMedia = originalMatch;
      restoreMotion();
      accessible.destroy();
    }
    const overlays = document.querySelectorAll("canvas").length;
    const effect = pb.createEffect(still);
    const run = effect.play();
    out.finishedIdentity = effect.finished === run;
    effect.pause();
    effect.update({ gravity: 0.5 });
    const restarted = effect.restart();
    effect.cancel();
    await Promise.all([run, restarted, effect.finished]);
    out.teardown =
      primary.canvas.isConnected === false &&
      secondary.canvas.isConnected === false &&
      document.querySelectorAll("canvas").length === overlays;
  }
  return JSON.stringify(out);
})();
