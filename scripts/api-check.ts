/**
 * Checks the engine's API in a real browser: child bursts and their promise, events, seeds, depth
 * order, object reuse, landing, attract, repel, spawners, sample and form, sequences, a rate
 * function, follow, fields, pop, morphing, the WebGL limit and ribbons. Runs `api-check-page.js` inside the demo (it imports the demo's own module
 * instances) and compares the results. Needs `bun run demo` on port 4321 and agent-browser.
 * About 10s; stops at 90s.
 */
import { browser } from "./browser.ts";

setTimeout(() => {
  console.error("api-check: over 90s, stopped.");
  process.exit(1);
}, 90_000).unref();

const PAGE = "http://localhost:4321/#confetti";
const run = browser("hurrah-api-check");

run("open", PAGE);
run("wait", "1500");
const script = await Bun.file(new URL("api-check-page.js", import.meta.url)).text();
const raw = run("eval", script);
run("close");
const result = JSON.parse(JSON.parse(raw) as string) as Record<string, unknown> & {
  landed: { lands: number; resting: number };
  rateRamp: { early: number; late: number };
};

const checks: [string, boolean][] = [
  ["children count toward the parent promise", result.childrenWaited === true],
  ["death events reach parents and children", result.deaths === 3 && result.childDeaths === 15],
  ["a seed repeats a burst", result.seedSame === true],
  ["depth sets the draw order", result.depthOrder === "000111"],
  ["dead particles are reused", result.poolReused === true],
  ["land rests particles on an element", result.landed.resting >= 8 && result.landed.lands >= 8],
  ["attract sends arrive", result.arrived === 10],
  ["repel keeps particles off the pointer", (result.repelledMin as number) >= 100],
  ["ring spawns on its radius", result.ringRadius === 0],
  ["outline spawns on the edge", result.outlineOnEdge === true],
  ["sample finds the text's pixels", (result.samplePoints as number) > 0],
  ["form flies particles into the shape", (result.formInside as number) >= 55],
  ["sequence fires on time", result.sequenceAt300 === true],
  ["a rate function shapes a stream", result.rateRamp.early === 0 && result.rateRamp.late > 20],
  ["follow tracks a moving element", result.followMoved === true],
  ["a field moves particles already in flight", result.fieldMoved === true],
  ["a press pops the particle under it only", result.popped === true],
  [
    "form morphs from one shape to the next",
    (result.morphed as { firstLeft: number; thenRight: number }).firstLeft >= 35 &&
      (result.morphed as { thenRight: number }).thenRight >= 35,
  ],
  [
    "webgl holds past the 2D limit",
    JSON.stringify(result.webgl) === JSON.stringify({ limit: 50_000, held: 6000, gl: true }),
  ],
  ["a ribbon keeps its links at their length", result.ribbonLinks === true],
  [
    "webgl skips a cross-origin picture and keeps running",
    JSON.stringify(result.crossOrigin) === JSON.stringify({ after: "settled", warned: true }),
  ],
  ["scene seed and capacity", result.repeat === true],
  ["pause and time scaling stay local", result.independent === true],
  ["formation clock stays local", result.localClock === true],
  ["recycled members leave formations and init sends events", result.formation === true],
  ["nested bursts preserve depth and canceled children stay canceled", result.reentrant === true],
  ["failures settle without stopping other effects", result.isolation === true],
  ["effects and scenes remove their overlays", result.teardown === true],
  ["destroy during initialization releases the scene", result.initDestroy === true],
  ["reduced motion preference and overrides", result.motionPolicy === true],
  ["the controller exposes the run promise", result.finishedIdentity === true],
  ["the exports exist", result.exports === true],
];
for (const [name, ok] of checks) {
  console.log(`${ok ? "pass" : "FAIL"}  ${name}`);
}
const failed = checks.filter(([, ok]) => !ok).length;
if (failed) {
  console.error(`${failed} failed. Raw: ${JSON.stringify(result)}`);
  process.exit(1);
}
