/** A runner for agent-browser commands in one named session; throws with stderr on a failure. */
export const browser =
  (session: string) =>
  (...args: string[]): string => {
    const out = Bun.spawnSync(["agent-browser", ...args], {
      env: { ...process.env, AGENT_BROWSER_SESSION: session },
    });
    if (out.exitCode !== 0) {
      throw new Error(`agent-browser ${args.join(" ")} failed: ${out.stderr.toString()}`);
    }
    return out.stdout.toString().trim();
  };

/** What a DevTools protocol call answers. */
export type Answer = { result?: { result?: { value?: unknown } } };

/**
 * Opens `page` in agent-browser and connects to its tab over the DevTools protocol, for what the
 * CLI cannot do (CPU slowdown, awaiting a page promise). Stops the whole script at `cap` seconds,
 * so a hung page never waits forever.
 */
export async function devtools(page: string, session: string, cap = 90) {
  setTimeout(() => {
    console.error(`${session}: over ${cap}s, stopped.`);
    process.exit(1);
  }, cap * 1000).unref();
  const run = browser(session);
  run("open", page);
  const http = run("get", "cdp-url")
    .replaceAll('"', "")
    .replace(/^ws/u, "http")
    .replace(/\/devtools\/browser\/.*/u, "");
  const list = await fetch(`${http}/json/list`);
  const targets = (await list.json()) as {
    type: string;
    url: string;
    webSocketDebuggerUrl: string;
  }[];
  const tab = targets.find(
    (target) => target.type === "page" && target.url.startsWith(page.split("#")[0]!)
  );
  if (!tab) {
    throw new Error(`No browser tab on ${page}; is \`bun run demo\` running?`);
  }
  const socket = new WebSocket(tab.webSocketDebuggerUrl);
  await new Promise((resolve) => {
    socket.addEventListener("open", resolve, { once: true });
  });
  const waiting = new Map<number, (message: Answer) => void>();
  socket.addEventListener("message", (event) => {
    const message = JSON.parse(String(event.data)) as Answer & { id: number };
    waiting.get(message.id)?.(message);
  });
  let next = 0;
  const send = async (method: string, params: object = {}) =>
    await new Promise<Answer>((resolve) => {
      waiting.set(++next, resolve);
      socket.send(JSON.stringify({ id: next, method, params }));
    });
  /** Runs `expression` in the page, awaits it, and returns its value. */
  const evaluate = async (expression: string) => {
    const answer = await send("Runtime.evaluate", {
      awaitPromise: true,
      returnByValue: true,
      expression,
    });
    return answer.result?.result?.value;
  };
  return { run, send, evaluate, close: () => run("close") };
}
