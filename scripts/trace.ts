/**
 * Runs demo buttons at 4x CPU slowdown and prints the frame stats the demo page measures itself
 * (frames, frames over 20ms, the worst gap). Needs `bun run demo` on port 4321 and agent-browser.
 *   bun run trace                    every demo
 *   bun run trace confetti emoji     only these
 * Each demo has a 15s deadline; the whole run stops at 90s.
 */
const DEMOS = ["confetti", "emoji", "hearts", "snow", "cannons", "fireworks", "bubbles", "canvas", "stress", "abort"];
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
  const answer = await send("Runtime.evaluate", {
    awaitPromise: true,
    returnByValue: true,
    expression: `new Promise((done) => {
      const stats = document.querySelector("#stats");
      const button = document.querySelector('[data-demo="${name}"]');
      if (!button) return done("${name}: no such demo");
      button.click();
      const poll = setInterval(() => {
        if (!stats.textContent.includes("running")) { clearInterval(poll); done(stats.textContent); }
      }, 100);
      setTimeout(() => { clearInterval(poll); done("${name}: over 15s"); }, 15000);
    })`,
  });
  console.log(answer.result?.result?.value);
}
await send("Emulation.setCPUThrottlingRate", { rate: 1 });
socket.close();
run("close");

export {};
