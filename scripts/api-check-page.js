// Runs inside the demo page (see api-check.ts): exercises the engine API and returns the results as JSON.
(async () => {
  const url = (file) => performance.getEntriesByType("resource").map((e) => e.name).filter((n) => n.includes(`/src/${file}.ts`)).sort().at(-1);
  const pb = await import(url("index"));
  const st = await import(url("stage"));
  const all = () => [...st.stages.values()].flatMap((s) => s.particles);
  const wait = (ms) => new Promise((r) => setTimeout(r, ms));
  const out = {};
  pb.clear(); await wait(100);

  // A + H: children count toward the parent promise; death and land events fire.
  let deaths = 0, born = 0;
  const t0 = performance.now();
  await pb.burst({ count: 3, duration: 300, gravity: 0, from: { x: 400, y: 300 },
    behaviors: [pb.on("death", () => deaths++), pb.explode({ count: 5, duration: 400, behaviors: [pb.on("death", () => born++)] })] });
  out.childrenWaited = Math.round(performance.now() - t0) >= 450;
  out.deaths = deaths; out.childDeaths = born;

  // G: same seed, same particles.
  pb.burst({ count: 5, seed: 7, from: { x: 300, y: 300 }, duration: 2000 });
  const a = all().slice(-5).map((p) => [p.vx.toFixed(4), p.w.toFixed(3)].join());
  pb.burst({ count: 5, seed: 7, from: { x: 300, y: 300 }, duration: 2000 });
  const b = all().slice(-5).map((p) => [p.vx.toFixed(4), p.w.toFixed(3)].join());
  out.seedSame = JSON.stringify(a) === JSON.stringify(b);
  pb.clear(); await wait(60);

  // E: depth order (a depth 1 burst made first still draws above a later depth 0 one).
  pb.burst({ count: 3, depth: 1, duration: 2000 });
  pb.burst({ count: 3, depth: 0, duration: 2000 });
  out.depthOrder = all().map((p) => p.depth).join("");
  pb.clear(); await wait(60);

  // F: reuse. After a burst dies, the next one takes objects from the pool.
  await pb.burst({ count: 20, duration: 200 });
  const before = st.pool.length;
  pb.burst({ count: 20, duration: 200 });
  out.poolReused = before >= 20 && st.pool.length === before - 20;
  pb.clear(); await wait(60);

  // B: land on an element. Drop onto the card; particles should rest on its top edge.
  const card = document.querySelector(".scene-card");
  const box = card.getBoundingClientRect();
  let lands = 0;
  pb.burst({ count: 10, from: { x: box.left + box.width / 2, y: box.top - 150 }, spread: 10, angle: -90, speed: 0.1, sway: 0, duration: 3000,
    behaviors: [pb.land({ on: card }), pb.on("land", () => lands++)] });
  await wait(1500);
  const resting = all().filter((p) => Math.abs(p.y + (p.h * p.scale) / 2 - box.top) < 2).length;
  out.landed = { lands, resting };
  pb.clear(); await wait(60);

  // B: attract + arrive.
  let arrived = 0;
  await pb.burst({ count: 10, from: { x: 200, y: 200 }, gravity: 0, duration: 4000, behaviors: [pb.attract({ x: 600, y: 500 }), pb.on("arrive", () => arrived++)] });
  out.arrived = arrived;

  // B: repel the pointer (a synthetic move puts the pointer at 500,300).
  pb.burst({ count: 20, from: { x: 505, y: 300 }, speed: 0.01, gravity: 0, drag: 0.9, sway: 0, duration: 2000, behaviors: [pb.repel("pointer", { radius: 120 })] });
  // The pointer moves after the burst starts, as a real one keeps moving.
  dispatchEvent(new PointerEvent("pointermove", { clientX: 500, clientY: 300 }));
  await wait(600);
  out.repelledMin = Math.round(Math.min(...all().map((p) => Math.hypot(p.x - 500, p.y - 300))));
  pb.clear(); await wait(60);

  // C: ring, outline, sample + seek.
  pb.burst({ count: 30, from: pb.ring({ x: 400, y: 400 }, 100), speed: 0.001, gravity: 0, duration: 2000 });
  out.ringRadius = all().map((p) => Math.round(Math.hypot(p.x - 400, p.y - 400))).filter((r) => r < 95 || r > 105).length;
  pb.clear(); await wait(60);
  pb.burst({ count: 40, from: pb.outline(card), speed: 0.001, gravity: 0, duration: 2000 });
  out.outlineOnEdge = all().every((p) => Math.min(Math.abs(p.x - box.left), Math.abs(p.x - box.right), Math.abs(p.y - box.top), Math.abs(p.y - box.bottom)) < 6);
  pb.clear(); await wait(60);
  const word = pb.sample("HI", { box: { x: 300, y: 200, width: 300, height: 120 } });
  out.samplePoints = word.points.length / 2;
  pb.burst({ count: 60, from: { x: 450, y: 600 }, gravity: 0, duration: 4000, behaviors: [pb.seek(word)] });
  await wait(1800);
  out.seekInside = all().filter((p) => p.x > 295 && p.x < 605 && p.y > 195 && p.y < 325).length;
  pb.clear(); await wait(60);

  // D: sequence timing, rate function, follow.
  const fired = [];
  const s0 = performance.now();
  await pb.sequence([[0, () => fired.push(0)], [300, () => fired.push(Math.round(performance.now() - s0))]]);
  out.sequenceAt300 = fired[1] >= 280 && fired[1] < 420;
  const ramp = pb.stream({ rate: (t) => (t < 0.5 ? 0 : 120), duration: 3000, gravity: 0 });
  await wait(300); const early = all().length; await wait(600); const late = all().length;
  ramp.stop(); pb.clear(); await wait(60);
  out.rateRamp = { early, late };
  const mover = document.createElement("div");
  mover.style.cssText = "position:fixed;left:100px;top:100px;width:10px;height:10px";
  document.body.append(mover);
  const f = pb.stream({ from: mover, follow: true, rate: 60, speed: 0.001, gravity: 0, sway: 0, duration: 3000 });
  await wait(200); mover.style.left = "700px"; await wait(300);
  out.followMoved = all().some((p) => p.x > 650);
  f.stop(); pb.clear(); mover.remove(); await wait(60);

  // align + sprite exist.
  out.exports = ["align", "sprite", "children", "signal", "seeded", "line", "vortex"].every((k) => typeof pb[k] === "function");
  return JSON.stringify(out);
})()
