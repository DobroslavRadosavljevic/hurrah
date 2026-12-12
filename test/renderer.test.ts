import { expect, test } from "bun:test";

import { browser } from "../scripts/browser.ts";
import { createWebGL, LIMIT, path, rect, ribbon, STAR, trail, webgl } from "../src/index.ts";

test("WebGL falls back to the 2D painter and its actual limit unless explicitly disabled", () => {
  const canvas = {
    getContext: (kind: string) => (kind === "2d" ? {} : null),
  } as unknown as HTMLCanvasElement;
  expect(webgl(canvas)?.limit).toBe(LIMIT);
  expect(createWebGL({ fallback: false })(canvas)).toBeUndefined();
});

test("reusable masks preserve distinct radii and fixed part colors", () => {
  expect(rect().mask).toBe(rect().mask);
  expect(rect({ radius: 0 }).mask).not.toBe(rect().mask);
  expect(path(STAR).mask).toBeDefined();
  expect(path([STAR, { d: STAR, color: "#fff" }]).mask).toBeUndefined();
});

test("trails and ribbons reject invalid buffer lengths before allocation", () => {
  for (const length of [0, -1, 0.5, Number.NaN, Infinity]) {
    expect(() => trail({ length })).toThrow(RangeError);
    expect(() => ribbon({ segments: length })).toThrow(RangeError);
  }
});

// With bun run demo running: HURRAH_BROWSER_TESTS=1 bun test test/renderer.test.ts
// Keep browser integration opt-in so package tests still run on a host without a browser.
if (process.env.HURRAH_BROWSER_TESTS === "1") {
  test("WebGL readback, atlas eviction, context lifecycle, deterministic clouds and segments", () => {
    const run = browser("hurrah-renderer-tests");
    try {
      run("open", "http://localhost:4321/bench.html");
      const result = run(
        "eval",
        `(async()=>{
        const load=async file=>import(performance.getEntriesByType("resource")
          .find(e=>e.name.includes("/src/"+file+".ts")).name);
        const h=await load("index");
        const atlas=await load("atlas");
        h.clearAtlas();
        // Force enough new static geometry to exceed a complete set of pages.
        const first=atlas.atlasCell(h.circle({size:400}),"red",400);
        for(let i=0;i<130;i++){
          if(!atlas.atlasCell(h.circle({size:400}),"rgb("+i+",10,10)",400))
            throw Error("missing oversized cell");
        }
        const again=atlas.atlasCell(h.circle({size:400}),"red",400);
        if(first.source===again.source||h.atlasUsage()>1)throw Error("no bounded eviction");

        const canvas=document.createElement("canvas");
        const gl=canvas.getContext("webgl2");
        if(!gl)throw Error("WebGL2 required");
        let listeners=0;
        for(const name of ["addEventListener","removeEventListener"]){
          const original=canvas[name].bind(canvas);
          canvas[name]=(type,...args)=>{
            if(type.startsWith("webgl"))listeners+=name==="addEventListener"?1:-1;
            return original(type,...args);
          };
        }
        const look={alpha:1,color:"#ff0000",scale:1,blend:"source-over"};
        const pixel=new Uint8Array(4);
        const pixels=new Uint8Array(canvas.width*canvas.height*4);
        const checksum=()=>{
          gl.readPixels(0,0,canvas.width,canvas.height,gl.RGBA,gl.UNSIGNED_BYTE,pixels);
          return pixels.reduce((a,b)=>a+b,0);
        };
        const paint=(f,shape,behaviors=[],seconds=0)=>{
          const p={w:14,h:14,x:10,y:100,age:1,scale:1,seed:0.2,behaviors,batch:{stage:{quality:1}},shape};
          for(const b of behaviors)b.init(p);
          for(let i=0;i<20;i++){p.x+=4; for(const b of behaviors)b.step(p,300,150)}
          f.begin(300,150,seconds);
          f.draw(p,look,1,0,0,1,p.x,p.y,1);
          f.end();
          gl.readPixels(90,50,1,1,gl.RGBA,gl.UNSIGNED_BYTE,pixel);
          return pixel.join(",");
        };
        const red=h.circle();
        const f=h.webgl(canvas);
        if(paint(f,red)!=="255,0,0,255")throw Error("mask tint");
        paint(f,{},[h.trail()]);
        if(!checksum())throw Error("no trail");
        const ribbon=h.ribbon();
        paint(f,ribbon,ribbon.behaviors);
        if(!checksum())throw Error("no ribbon");
        const ext=gl.getExtension("WEBGL_lose_context");
        if(ext){
          const wait=ms=>new Promise(resolve=>setTimeout(resolve,ms));
          ext.loseContext();
          await wait(100);
          f.begin(300,150);
          if(f.drawCalls!==0)throw Error("lost context still drawing");
          ext.restoreContext();
          for(let i=0;i<100 && gl.isContextLost();i++)await wait(20);
          if(paint(f,red)!=="255,0,0,255")throw Error("context restore");
        }
        f.dispose();
        f.dispose();
        const custom=h.createWebGL({fragment:"return pixel.bgra;"})(canvas);
        if(paint(custom,red)!=="0,0,255,255")throw Error("custom shader");
        custom.dispose();
        const cloud=h.createGPUCloud({canvas,count:500,seed:7});
        cloud.render(1);
        const before=checksum();
        cloud.render(2);
        if(!before||before===checksum())throw Error("cloud animation");
        cloud.render(1);
        if(before!==checksum())throw Error("cloud replay");
        cloud.destroy();
        if(checksum())throw Error("cloud left visible");
        const combined=h.gpu({count:500,seed:7})(canvas);
        combined.begin(300,150,1);
        combined.end();
        if(before!==checksum())throw Error("missing background");
        combined.begin(300,150);
        if(checksum())throw Error("background left visible");
        combined.dispose();
        if(listeners!==0)throw Error("leaked canvas listeners");
        if(gl.getError()!==gl.NO_ERROR)throw Error("GL error");
        h.clearAtlas();
        return h.atlasUsage();
      })()`
      );
      expect(result).toBe("0");
    } finally {
      run("close");
    }
  }, 15_000);
}
