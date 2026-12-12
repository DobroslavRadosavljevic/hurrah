import { expect, test } from "bun:test";

import { browser } from "../scripts/browser.ts";
import { exportFrame, recordCanvas, renderFrames } from "../src/export.ts";
import type { Scene } from "../src/scene.ts";

function frameCanvas(frame: Blob | null) {
  return {
    toBlob(encode: BlobCallback) {
      encode(frame);
    },
  } as unknown as HTMLCanvasElement;
}

test("PNG sequences advance a manual scene only when a frame is requested", async () => {
  const blob = new Blob(["frame"], { type: "image/png" });
  const steps: (string | number)[] = [];
  const scene = {
    canvas: frameCanvas(blob),
    step: (ms: number) => steps.push(ms),
    render: () => steps.push("render"),
  } as unknown as Scene;
  const controller = new AbortController();
  const frames = renderFrames(scene, { frames: 3, fps: 25, signal: controller.signal });
  expect(steps).toEqual([]);
  const first = await frames.next();
  const second = await frames.next();
  expect(first.value).toBe(blob);
  expect(second.value).toBe(blob);
  controller.abort();
  const reason = await frames.next().catch((error: unknown) => error);
  expect(reason).toBe(controller.signal.reason);
  expect(steps).toEqual([40, "render", 40, "render"]);
});

test("capture errors surface before a video stream opens or a missing PNG can be saved", async () => {
  const canvas = frameCanvas(null);
  expect(() => recordCanvas(canvas, { fps: 0 })).toThrow(RangeError);
  expect(() => recordCanvas(canvas, { duration: Infinity })).toThrow(RangeError);
  expect(() => recordCanvas(canvas, { signal: AbortSignal.abort() })).toThrow();
  const reason = await exportFrame(canvas).catch((error: unknown) => error);
  expect(reason).toBeInstanceOf(Error);
});

// With the demo on localhost:4321, run HURRAH_BROWSER_TESTS=1 bun test test/demo.test.ts
if (process.env.HURRAH_BROWSER_TESTS === "1") {
  test("editor settings round-trip for every preset, and canvas recording produces video", () => {
    const run = browser("hurrah-demo-tests");
    try {
      run("open", "http://localhost:4321/#confetti?count=123&seed=123&colors=%23ff3456");
      const result = run(
        "eval",
        `(async()=>{
        const load=file=>import(performance.getEntriesByType("resource")
          .find(e=>e.name.includes("/src/"+file+".ts")).name);
        const { ENTRIES }=await load("catalog");
        const { shareURL, readSettings, codeFor }=await load("lib/controls");
        const { exportFrame, recordCanvas }=await load("export");
        if(!document.querySelector("pre")?.innerText.includes("count: 123")) throw Error("missing config");
        for(const entry of ENTRIES) {
          const values={seed:0,colors:["#ff3344"],...(entry.stream?{rate:42}:{count:42})};
          const url=new URL(shareURL(location.href,entry,values));
          const settings=readSettings(entry,url.hash.split("?")[1]);
          if(codeFor(entry,settings)!==codeFor(entry,values)) throw Error(entry.name);
          const invalid=readSettings(entry,"count=1.5&rate=Infinity&seed=NaN&colors=oops&canvas=true");
          if(Object.keys(invalid).length) throw Error("bad settings accepted");
        }
        const canvas=document.createElement("canvas");
        const ctx=canvas.getContext("2d");
        const capture=recordCanvas(canvas,{duration:400});
        let x=0;
        const timer=setInterval(()=>ctx.fillRect(x++,10,10,10),20);
        try {
          const png=await exportFrame(canvas);
          const video=await capture.done;
          return !!ENTRIES.length && png.size>0 && video.size>0 && video.type.startsWith("video/");
        } finally {
          clearInterval(timer);
        }
      })()`
      );
      expect(result).toBe("true");
    } finally {
      run("close");
    }
  }, 15_000);
}
