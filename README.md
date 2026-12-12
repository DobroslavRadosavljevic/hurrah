<p align="center">
  <a href="https://hurrah.dobroslav.dev/guides/presets">
    <img src="https://hurrah.dobroslav.dev/readme/hurrah.svg" width="100%" alt="hurrah — A particle engine for the web">
  </a>
</p>

<p align="center">
  <a href="https://www.npmjs.com/package/hurrah"><img alt="npm version" src="https://img.shields.io/npm/v/hurrah?style=flat-square&amp;color=CB3837&amp;logo=npm&amp;logoColor=white"></a>
  <a href="https://www.npmjs.com/package/hurrah"><img alt="Monthly npm downloads" src="https://img.shields.io/npm/dm/hurrah?style=flat-square&amp;color=087F72"></a>
  <a href="https://hurrah.dobroslav.dev/reference/presets"><img alt="100+ presets" src="https://img.shields.io/badge/100%2B_presets-7900FF?style=flat-square"></a>
  <a href="https://hurrah.dobroslav.dev/reference/types"><img alt="TypeScript" src="https://img.shields.io/badge/TypeScript-3178C6?style=flat-square&amp;logo=typescript&amp;logoColor=white"></a>
  <a href="https://www.npmjs.com/package/hurrah"><img alt="Zero runtime dependencies" src="https://img.shields.io/badge/0_runtime_dependencies-087F72?style=flat-square"></a>
  <a href="LICENSE"><img alt="MIT license" src="https://img.shields.io/badge/MIT-342D46?style=flat-square"></a>
</p>

<p align="center">
  <a href="#install"><strong>Install</strong></a> ·
  <a href="#quick-start">Quick start</a> ·
  <a href="https://hurrah.dobroslav.dev/guides/presets">Gallery ↗</a> ·
  <a href="#recipes">Recipes</a> ·
  <a href="https://hurrah.dobroslav.dev">hurrah.dobroslav.dev ↗</a>
</p>

**hurrah** is a particle engine for the web. Fire confetti from a button, turn words into drifting dots, or build a constellation that follows the cursor. Choose from **100+ presets** or make your own with JavaScript or TypeScript.

<p align="center">
  <a href="src/presets/confetti.ts"><img src="website/public/readme/confetti.gif" width="32%" alt="Confetti bursts into colorful paper strips and dots"></a>
  <a href="src/presets/emoji.ts"><img src="website/public/readme/emoji.gif" width="32%" alt="Party faces, poppers and sparkles fly into the air"></a>
  <a href="src/presets/money.ts"><img src="website/public/readme/money.gif" width="32%" alt="Banknotes flutter down among spinning gold coins"></a>
</p>

<p align="center"><sub>Rendered with hurrah · <a href="src/presets/confetti.ts">confetti</a> · <a href="src/presets/emoji.ts">emoji</a> · <a href="src/presets/money.ts">money</a></sub></p>

<a id="install"></a>

## 📦 Install

Choose your package manager and run one command.

```sh
npm install hurrah
pnpm add hurrah
yarn add hurrah
bun add hurrah
```

<a id="quick-start"></a>

## 🎉 Quick start

Run this in a browser module to launch confetti from the center of the page.

```js
import { burst } from "hurrah";

await burst();
```

hurrah creates a transparent canvas, launches 80 pieces of paper, and removes the canvas when the last effect finishes. Clicks pass through to the page underneath.

### Celebrate a click

```html
<button id="celebrate" type="button">Celebrate</button>
```

Load this module after the button exists. The confetti starts at the button’s center.

```js
import { burst, configure } from "hurrah";

configure({ reducedMotion: "respect" });

const button = document.querySelector("#celebrate");
button?.addEventListener("click", () => {
  void burst({ from: button, count: 60, spread: 110 });
});
```

With `"respect"`, hurrah skips particles for people who prefer reduced motion. Keep the confirmation visible in text, too.

### React, Vue and Svelte

Use the button’s own click handler. `currentTarget` keeps the confetti centered on the button even when someone clicks an icon inside it.

#### React

```jsx
"use client";

import { burst } from "hurrah";

export function Celebrate() {
  return (
    <button type="button" onClick={(e) => burst({ from: e.currentTarget })}>
      Celebrate
    </button>
  );
}
```

#### Vue 3

```vue
<script setup>
import { burst } from "hurrah";
</script>

<template>
  <button type="button" @click="burst({ from: $event.currentTarget })">Celebrate</button>
</template>
```

#### Svelte 5

```svelte
<script>
  import { burst } from "hurrah";
</script>

<button type="button" onclick={e => burst({ from: e.currentTarget })}>
  Celebrate
</button>
```

You can import hurrah during server rendering. Call `burst()` in the browser and wait until the component mounts before measuring elements. [More on server rendering and reduced motion →](https://hurrah.dobroslav.dev/installation)

## ✨ Pick an effect

Each of the **83 bursts** and **21 streams** has its own import path. Import just the effects you use.

```js
import { fireworks } from "hurrah/presets/fireworks";

await fireworks();
```

| What you’re building | Presets to try |
| --- | --- |
| A checkout or reward | [Add to cart](src/presets/add-to-cart.ts) · [Collect](src/presets/collect.ts) · [Gold rush](src/presets/gold-rush.ts) |
| A celebration | [Fireworks](src/presets/fireworks.ts) · [Champagne](src/presets/champagne.ts) · [Stars](src/presets/stars.ts) |
| A title or logo reveal | [Assemble](src/presets/assemble.ts) · [Morph](src/presets/morph.ts) · [Disintegrate](src/presets/disintegrate.ts) |
| An interactive background | [Network](src/presets/network.ts) · [Swarm](src/presets/swarm.ts) · [Cursor trail](src/presets/cursor-trail.ts) |
| A rhythmic pattern | [Double helix](src/presets/double-helix.ts) · [Equalizer](src/presets/equalizer.ts) · [Heartbeat](src/presets/heartbeat.ts) · [Kaleidoscope](src/presets/kaleidoscope.ts) · [Pendulum wave](src/presets/pendulum-wave.ts) |
| A change of season | [Cherry blossom](src/presets/cherry-blossom.ts) · [Autumn](src/presets/autumn.ts) · [Snowfall](src/presets/snowfall.ts) |

[Browse all 104 presets and their options →](https://hurrah.dobroslav.dev/reference/presets)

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

Lower `gap` to fit more dots into each letter. You can also [sample a logo, SVG, or canvas](https://hurrah.dobroslav.dev/guides/transformations).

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
| [`burst()`](https://hurrah.dobroslav.dev/guides/bursts) | Launch one group | Await the burst and its children. |
| [`stream()`](https://hurrah.dobroslav.dev/guides/streams) | Keep emitting particles | Call `stop()`, then await `done`. |
| [`sequence()`](https://hurrah.dobroslav.dev/guides/timelines) | Overlap effects on a timeline | Await the sequence. |
| [`createEffect()`](https://hurrah.dobroslav.dev/guides/scenes) | Pause, update, or replay one burst | Await `finished` or call `cancel()`. |
| [`createScene()`](https://hurrah.dobroslav.dev/guides/scenes) | Give a component its own clock and canvas | Call `destroy()` on unmount. |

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
| Launch and appearance | [Spawners](https://hurrah.dobroslav.dev/reference/spawners) · [Shapes](https://hurrah.dobroslav.dev/guides/shapes) · [Keyframes and easing](https://hurrah.dobroslav.dev/guides/looks) |
| Movement | [Forces and dragging](https://hurrah.dobroslav.dev/guides/physics) · [Collisions](https://hurrah.dobroslav.dev/guides/collisions) · [Events and children](https://hurrah.dobroslav.dev/reference/events) |
| Rendering | [Canvas setup](https://hurrah.dobroslav.dev/guides/canvas) · [WebGL2 and shaders](https://hurrah.dobroslav.dev/guides/webgl) · [Performance](https://hurrah.dobroslav.dev/guides/performance) |
| Integration | [Frameworks](https://hurrah.dobroslav.dev/installation) · [React, debugging, and recording](https://hurrah.dobroslav.dev/guides/tools) · [Troubleshooting](https://hurrah.dobroslav.dev/guides/troubleshooting) |
| Extend hurrah | [Custom behaviors](https://hurrah.dobroslav.dev/guides/custom-behaviors) · [Burst options](https://hurrah.dobroslav.dev/reference/burst) · [Types](https://hurrah.dobroslav.dev/reference/types) |

**Timing.** Use milliseconds for `duration`, `for`, timeline offsets, and `step()`. Use seconds for `emit`, `fade`, and `stagger.each`. Positions are in CSS pixels. An angle of 90° points up.

**Rendering.** Canvas 2D is the default and holds up to 5,000 particles per surface. WebGL2 raises the limit to 50,000. These are capacity limits. Test your effects on the devices you support.

**Cleanup.** Pass an `AbortSignal` to cancel one group, including its children. Use `scene.clear()` for one scene. The top-level `clear()` cancels effects across every canvas.

## 🤝 Contributing

Want to add a preset or improve an example? [Run the playground and contribute](CONTRIBUTING.md) or [report a bug](https://github.com/DobroslavRadosavljevic/hurrah/issues).

## 📄 License

[MIT](LICENSE) © Dobroslav Radosavljevič
