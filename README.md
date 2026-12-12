<p align="center">
  <a href="https://hurrah-docs.dobroslav-radosavljevic.workers.dev/guides/presets">
    <img src=".github/assets/hurrah.svg" width="100%" alt="hurrah — A particle engine for the web">
  </a>
</p>

<p align="center">
  <a href="website/docs/04-reference/09-presets.mdx"><img alt="99 presets" src="https://img.shields.io/badge/99_presets-7900FF?style=flat-square"></a>
  <a href="website/docs/04-reference/10-types.mdx"><img alt="TypeScript" src="https://img.shields.io/badge/TypeScript-3178C6?style=flat-square&amp;logo=typescript&amp;logoColor=white"></a>
  <a href="package.json"><img alt="Zero runtime dependencies" src="https://img.shields.io/badge/0_runtime_dependencies-087F72?style=flat-square"></a>
  <a href="LICENSE"><img alt="MIT license" src="https://img.shields.io/badge/MIT-342D46?style=flat-square"></a>
</p>

<p align="center">
  <a href="https://hurrah-docs.dobroslav-radosavljevic.workers.dev/guides/presets"><strong>Gallery ↗</strong></a> ·
  <a href="#quick-start">Quick start</a> ·
  <a href="#recipes">Recipes</a> ·
  <a href="#guides">Docs</a>
</p>

**hurrah** makes particle effects for the browser. Fire confetti from a button, turn a word into a cloud of dots, or let visitors pull a constellation apart with their cursor.

<p align="center">
  <a href="src/presets/confetti.ts"><img src=".github/assets/confetti.png" width="32%" alt="A burst of colorful paper confetti"></a>
  <a href="src/presets/morph.ts"><img src=".github/assets/morph.png" width="32%" alt="Gold, coral and violet dots spelling YES!"></a>
  <a href="src/presets/network.ts"><img src=".github/assets/network.png" width="32%" alt="Blue and mint dots linked into a moving network"></a>
</p>

<p align="center"><sub>Rendered with hurrah · <a href="src/presets/confetti.ts">confetti</a> · <a href="src/presets/morph.ts">morph</a> · <a href="src/presets/network.ts">network</a></sub></p>

<a id="quick-start"></a>

## 🎉 Quick start

A single call creates a transparent canvas over the page, launches 80 pieces of paper, and removes the canvas when the last effect finishes. Clicks pass through to the page underneath.

```ts
import { burst, configure } from "hurrah";

configure({ reducedMotion: "respect" });

const button = document.querySelector("#celebrate");
button?.addEventListener("click", () => {
  void burst({ from: button });
});
```

Add `<button id="celebrate">Celebrate</button>` to the page and load the module after it. With `"respect"`, hurrah skips the particles for people who prefer reduced motion. Keep the confirmation visible in text, too.

### Run it locally

> [!NOTE]
> The engine in this repository is ahead of the [npm release](https://www.npmjs.com/package/hurrah). Use the local playground or build the package from source to try these examples.

```sh
git clone https://github.com/DobroslavRadosavljevic/hurrah.git
cd hurrah
bun install
(cd demo && bun install)
bun run demo
```

Pick a preset, change the colors or speed, then copy the code. Set a seed to replay the same random choices while you tune the effect.

<details>
<summary><strong>Use this checkout in your own app</strong></summary>

From the repository root, build and pack the library.

```sh
bun run build
npm pack --ignore-scripts
```

In your app, run `npm install /path/to/hurrah-0.1.0.tgz` using the filename printed by the pack command. You can now import `hurrah` and individual presets.

The package ships ES modules and TypeScript declarations. Server-side imports are safe. Create scenes, measure elements, and sample images after the page mounts.

</details>

## ✨ Pick an effect

Choose from **78 bursts** and **21 streams**. Each preset has its own import path, so you can ship just the effects you use.

| What you’re building | Presets to try |
| --- | --- |
| A checkout or reward | [Add to cart](src/presets/add-to-cart.ts) · [Collect](src/presets/collect.ts) · [Gold rush](src/presets/gold-rush.ts) |
| A celebration | [Fireworks](src/presets/fireworks.ts) · [Champagne](src/presets/champagne.ts) · [Stars](src/presets/stars.ts) |
| A title or logo reveal | [Assemble](src/presets/assemble.ts) · [Morph](src/presets/morph.ts) · [Disintegrate](src/presets/disintegrate.ts) |
| An interactive background | [Network](src/presets/network.ts) · [Swarm](src/presets/swarm.ts) · [Cursor trail](src/presets/cursor-trail.ts) |
| A change of season | [Cherry blossom](src/presets/cherry-blossom.ts) · [Autumn](src/presets/autumn.ts) · [Snowfall](src/presets/snowfall.ts) |

[Browse all 99 presets and their options →](website/docs/04-reference/09-presets.mdx)

<a id="recipes"></a>

## 🪄 Recipes

### Start with stars, then let confetti rain down

```ts
import { sequence } from "hurrah";
import { confettiRain } from "hurrah/presets/confetti-rain";
import { stars } from "hurrah/presets/stars";

await sequence([
  [0, () => stars({ count: 24 })],
  [650, () => confettiRain({ for: 1800 })],
]);
```

The rain starts 650 milliseconds into the show, while the stars are still falling. Return each effect from its callback so the timeline waits for the last particle.

### Turn one word into another

```ts
import { morph } from "hurrah/presets/morph";

await morph({
  source: "GO",
  to: "YES!",
  colors: ["#ff6587", "#ffa532", "#be92ff", "#ffe361"],
  gap: 6,
  duration: 2200,
});
```

Lower `gap` to fit more dots into each letter. You can also [sample a logo, SVG, or canvas](website/docs/03-guides/17-transformations.mdx).

<details>
<summary><strong>❄️ Keep snow inside a card</strong></summary>

Give the canvas a CSS width and height. Save the returned cleanup function and call it when the card closes.

```ts
import { snowfall } from "hurrah/presets/snowfall";

export function decorateCard(canvas: HTMLCanvasElement) {
  const controller = new AbortController();
  snowfall({ canvas, rate: 25, signal: controller.signal });
  return () => controller.abort();
}
```

For a gentler ending, keep the stream handle, call `stop()`, and await `done` while the remaining flakes fall.

</details>

<details>
<summary><strong>⭐ Make a reusable reward with bouncing dots</strong></summary>

Put a behavior on a shape to affect just that shape. Here the dots bounce off the floor, the stars fall through, and both shrink as they fade.

```ts
import { circle, collide, over, path, preset, STAR } from "hurrah";

export const reward = preset({
  count: 32,
  colors: ["#ffbe00", "#ff354b", "#7900ff"],
  shapes: [
    path(STAR, { size: 16, flip: false }),
    circle({
      weight: 2,
      physics: { gravity: 1.5 },
      behaviors: [collide({ edges: ["floor"] })],
    }),
  ],
  behaviors: [over({ size: [1, 1, 0.4] })],
});

await reward({ spread: 120 });
```

</details>

<details>
<summary><strong>🪐 Build a draggable constellation</strong></summary>

Each dot steers toward nearby dots. Drag one to pull its neighbors along. The connecting lines show which dots are close.

```ts
import { burst, circle, connect, flock, interactive, wrap } from "hurrah";

await burst({
  from: { x: 0, y: 0, width: innerWidth, height: innerHeight },
  count: 100,
  duration: 12000,
  gravity: 0,
  sway: 0,
  speed: 0.1,
  spread: 360,
  shapes: [circle({ size: 12, flip: false })],
  behaviors: [
    flock({ radius: 110, separation: 32 }),
    wrap({ padding: 8 }),
    interactive({ draggable: true, reach: 2 }),
    connect({ distance: 110, maxLinks: 5 }),
  ],
});
```

To link particles across two bursts, pass the same `connect()` behavior instance to both on the same canvas.

</details>

## 🎛️ Control playback

| Use | When you want to… | How to finish |
| --- | --- | --- |
| [`burst()`](website/docs/03-guides/02-bursts.mdx) | Launch one group | Await the burst and its children. |
| [`stream()`](website/docs/03-guides/03-streams.mdx) | Keep emitting particles | Call `stop()`, then await `done`. |
| [`sequence()`](website/docs/03-guides/10-timelines.mdx) | Overlap effects on a timeline | Await the sequence. |
| [`createEffect()`](website/docs/03-guides/19-scenes.mdx) | Pause, update, or replay one burst | Await `finished` or call `cancel()`. |
| [`createScene()`](website/docs/03-guides/19-scenes.mdx) | Give a component its own clock and canvas | Call `destroy()` on unmount. |

### Draw an exact frame

A manual scene lets you choose the moment to capture. With a fixed seed and the same inputs, you can reproduce a frame for a test or a thumbnail.

```ts
import { exportFrame } from "hurrah/export";
import { createScene } from "hurrah/scene";

export async function thumbnail(canvas: HTMLCanvasElement) {
  const scene = createScene({ canvas, manual: true, seed: 17 });
  try {
    const done = scene.burst({ count: 120, spread: 140 });
    scene.step(350);
    scene.render();
    const png = exportFrame(canvas);
    scene.clear();
    const [image] = await Promise.all([png, done]);
    return image;
  } finally {
    scene.destroy();
  }
}
```

> [!TIP]
> Advance a manual scene before awaiting its effects. Its clock only moves when you call `step()`. For a live scene, use `quality: "auto"` and set `maxParticles` to cap the work.

<a id="guides"></a>

## 📚 Engine guides

| Explore | Read |
| --- | --- |
| Launch and appearance | [Spawners](website/docs/04-reference/07-spawners.mdx) · [Shapes](website/docs/03-guides/04-shapes.mdx) · [Keyframes and easing](website/docs/03-guides/05-looks.mdx) |
| Movement | [Forces and dragging](website/docs/03-guides/16-physics.mdx) · [Collisions](website/docs/03-guides/07-collisions.mdx) · [Events and children](website/docs/04-reference/03-events.mdx) |
| Rendering | [Canvas setup](website/docs/03-guides/11-canvas.mdx) · [WebGL2 and shaders](website/docs/03-guides/14-webgl.mdx) · [Performance](website/docs/03-guides/13-performance.mdx) |
| Integration | [Frameworks](website/docs/01-installation.mdx) · [React, debugging, and recording](website/docs/03-guides/18-tools.mdx) · [Troubleshooting](website/docs/03-guides/15-troubleshooting.mdx) |
| Extend hurrah | [Custom behaviors](website/docs/03-guides/12-custom-behaviors.mdx) · [Burst options](website/docs/04-reference/01-burst.mdx) · [Types](website/docs/04-reference/10-types.mdx) |

**Timing.** Use milliseconds for `duration`, `for`, timeline offsets, and `step()`. Use seconds for `emit`, `fade`, and `stagger.each`. Positions are in CSS pixels. An angle of 90° points up.

**Rendering.** Canvas 2D is the default and holds up to 5,000 particles per surface. WebGL2 raises the limit to 50,000. These are capacity limits. Test your effects on the devices you support.

**Cleanup.** Pass an `AbortSignal` to cancel one group, including its children. Use `scene.clear()` for one scene. The top-level `clear()` cancels effects across every canvas.

## 🤝 Contributing

Have an effect in mind? Start with [a reusable preset](website/docs/04-reference/09-presets.mdx). Add one named export in [src/presets](src/presets) and a description and example in [the gallery catalog](catalog/presets.ts). Try it in the playground and check the copied snippet.

<details>
<summary><strong>Local development and release checks</strong></summary>

Install the documentation dependencies with `(cd website && bun install)`. Run `bun run demo` for the playground or `cd website && bun run dev` for the documentation site. Both load the library from `src/`. Edit pages in `website/docs/`, interactive examples in `website/lib/demos.ts`, and shared gallery descriptions in `catalog/presets.ts`.

### Check a change

Run these commands from the repository root.

| Command | What it covers |
| --- | --- |
| `bun test` | Engine tests |
| `bun run lint` and `bun run format:check` | Type-aware linting and formatting |
| `bun run skif` | Unused files, exports, and dependencies |
| `bun run build` | ES modules, declarations, package checks, and API snapshots |
| `bun run size` | Compressed bundle sizes after a build |
| `bun run check` | Combined checks including tests, build, and sizes |
| `bun run smoke` | Install the packed library in a temporary project and exercise exports |
| `cd website && bun run validate && bun run build` | Strict link checks and static output in `website/dist/` |

With the playground running and `agent-browser` available, use `bun run api-check` for browser behavior. Use `HURRAH_BROWSER_TESTS=1 bun test` to include WebGL recovery and recording tests. Run `bun run bench` to compare renderers or `bun run trace hearts rain` to measure individual presets.

### Maintain the package

The build creates entries for the root, optional modules, and each preset. Review generated changes to `package.json` when preset files change. Inspect public API differences in `__snapshots__/tsnapi/` before accepting intentional changes with `bun run build:update-api`. Breaking changes also require `TSNAPI_ALLOW_BREAKING=1`.

For a release, `bun run changeset` records the version bump and release note. `bun run version` applies pending notes. The publishing command `bun run release` runs checks and a smoke test before publishing to npm. Publishing the library and deploying the site are separate operations. The website’s Alchemy configuration lives in `website/alchemy.run.ts`.

</details>

## 📄 License

[MIT](LICENSE) · Free to use in personal and commercial projects.
