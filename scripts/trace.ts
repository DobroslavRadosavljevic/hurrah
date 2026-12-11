/**
 * Fires presets in the demo at 4x CPU slowdown and prints the frame stats the demo measures
 * itself (frames, frames over 20ms, the worst gap). Needs `bun run demo` on port 4321 and
 * agent-browser.
 *   bun run trace                    every preset
 *   bun run trace confetti emoji     only these
 * Each preset is stopped after 4s (the Stop button); the whole run stops at 90s.
 */
import { Glob } from "bun";

const DEMOS = [...new Glob("*.ts").scanSync(new URL("../src/presets", import.meta.url).pathname)].map((file) => file.slice(0, -3)).sort();
const PAGE = "http://localhost:4321/";
setTimeout(() => {
  console.error("trace: over 90s, stopped.");
  process.exit(1);
}, 90_000).unref();

const run = (...args: string[]) => {
  const out = Bun.spawnSync(["agent-browser", ...args], { env: { ...process.env, AGENT_BROWSER_SESSION: "particle-burst-trace" } });
  if (out.exitCode !== 0) throw new Error(`agent-browser ${args.join(" ")} failed: ${out.stderr.toString()}`);
  return out.stdout.toString().trim().replaceAll('"', "");
};
run("open", PAGE);
const http = run("get", "cdp-url").replace(/^ws/, "http").replace(/\/devtools\/browser\/.*/, "");
const targets = (await (await fetch(`${http}/json/list`)).json()) as { type: string; url: string; webSocketDebuggerUrl: string }[];
const page = targets.find((target) => target.type === "page" && target.url.startsWith(PAGE));
if (!page) throw new Error(`No browser tab on ${PAGE}; is \`bun run demo\` running?`);

const socket = new WebSocket(page.webSocketDebuggerUrl);
await new Promise((ready) => (socket.onopen = ready));
const waiting = new Map<number, (message: { result?: { result?: { value?: unknown } } }) => void>();
socket.onmessage = (event) => {
  const message = JSON.parse(String(event.data));
  waiting.get(message.id)?.(message);
};
let next = 0;
const send = (method: string, params: object = {}) =>
  new Promise<{ result?: { result?: { value?: unknown } } }>((done) => {
    waiting.set(++next, done);
    socket.send(JSON.stringify({ id: next, method, params }));
  });

await send("Emulation.setCPUThrottlingRate", { rate: 4 });
const asked = process.argv.slice(2);
for (const name of asked.length > 0 ? asked : DEMOS) {
  // Let the last run finish and its stats settle, so each preset is measured on its own.
  await Bun.sleep(300);
  const answer = await send("Runtime.evaluate", {
    awaitPromise: true,
    returnByValue: true,
    expression: `new Promise((resolve) => {
      location.hash = "${name}";
      const stats = document.querySelector(".stage-stats");
      const timers = [];
      // Every timer of this preset is cleared when it reports, so none reaches the next preset.
      const done = (text) => { timers.forEach(clearTimeout); clearInterval(poll); resolve(text); };
      let started = false;
      let poll;
      // Two frames for React to show the preset, then press Fire.
      requestAnimationFrame(() => requestAnimationFrame(() => {
        document.querySelector(".fire").click();
        // Wait for "Running" first: "Last run" still shows the previous preset's numbers.
        poll = setInterval(() => {
          started ||= stats.textContent.startsWith("Running");
          if (started && stats.textContent.startsWith("Last run")) done("${name.padEnd(10)} " + stats.textContent.replace("Last run", ""));
        }, 50);
        // Long ambient runs (snow, petals: 9s and more) are cut at 4s with Stop, so all 24 fit in 90s.
        timers.push(setTimeout(() => document.querySelector(".stop")?.click(), 4000));
        timers.push(setTimeout(() => done("${name}: over 15s"), 15000));
      }));
    })`,
  });
  console.log(answer.result?.result?.value);
}
await send("Emulation.setCPUThrottlingRate", { rate: 1 });
socket.close();
run("close");

export {};
