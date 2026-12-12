/**
 * Measures the engine's frame cost per renderer at 4x CPU slowdown: the main-thread time of each
 * frame (steps and draw) and the frames a second, for thousands of particles (`demo/bench.html`).
 * Needs `bun run demo` on port 4321 and agent-browser. Stops at 90s.
 *   bun run bench                          direct, cache and webgl at 2,000 and 5,000 strips and dots
 *   bun run bench webgl:20000 direct-path:5000   only these (`-path`: hearts and stars)
 * Modes: `direct` (2D, vector draw), `cache` (2D, copied from the atlas), `webgl`.
 */
import { devtools } from "./browser.ts";

const asked = process.argv.slice(2);
const cases =
  asked.length > 0
    ? asked
    : ["direct:2000", "cache:2000", "webgl:2000", "direct:5000", "cache:5000", "webgl:5000"];
const requests = cases.map((item) => {
  const match = /^(?<mode>(?:direct|cache|webgl)(?:-path)?):(?<count>[1-9]\d*)$/u.exec(item);
  const count = Number(match?.groups?.count);
  if (!match?.groups || !Number.isSafeInteger(count)) {
    throw new TypeError(`Invalid benchmark "${item}". Try cache:2000 or webgl-path:5000.`);
  }
  return { mode: match.groups.mode, count };
});
const page = await devtools("http://localhost:4321/bench.html", "hurrah-bench");
try {
  await page.send("Emulation.setCPUThrottlingRate", { rate: 4 });
  for (const { mode, count } of requests) {
    const result = await page.evaluate(`bench(${JSON.stringify(mode)}, ${count})`);
    if (result === undefined) {
      throw new Error(`Benchmark failed for ${mode}:${count}. Check renderer support.`);
    }
    console.log(JSON.stringify(result));
  }
} finally {
  page.close();
}
