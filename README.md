# particle-burst

A small particle engine for the web: confetti, emoji, hearts, fireworks, snow, or any particle you define. It draws on one shared canvas and has no dependencies. An app that calls only `burst()` ships 2.9 kB gzip. Each of the 36 presets ships about 3.1 to 4.1 kB with the engine included.

```sh
bun add particle-burst
```

```ts
import { burst } from "particle-burst";

button.addEventListener("click", (event) => {
  void burst({ from: event.currentTarget as Element });
});
```

`burst()` returns a promise that resolves when the last particle is gone.

## The parts

The engine has four kinds of parts. Each lives in its own module, so a bundle keeps only what it imports.

| Part         | What it is                                                         | Built-in                                                                                          |
| ------------ | ------------------------------------------------------------------ | ------------------------------------------------------------------------------------------------- |
| **Emitters** | Start particles                                                    | `burst()` (all at once), `stream()` (steadily, until stopped)                                     |
| **Shapes**   | What a particle looks like                                         | `rect`, `circle`, `path`, `text`, `image`                                                         |
| **Behaviors**| What a particle does over its life                                 | `alphaOverLife`, `sizeOverLife`, `colorOverLife`, `fadeIn`, `twinkle`, `turbulence`, `trail`, `glow`, `bounce` |
| **Presets**  | A ready config: shapes + behaviors + physics                       | 36 (31 bursts, 5 streams), each at `particle-burst/presets/<name>`                                |

To add a feature, you write one of these, not a change to the engine.

## Presets

```ts
import { fireworks } from "particle-burst/presets/fireworks";
import { hearts } from "particle-burst/presets/hearts";

fireworks();
hearts({ from: likeButton, count: 60 }); // your options go on top of the preset's own
```

| Group     | Presets |
| --------- | ------- |
| Celebrate | `confetti`, `realistic`, `cannons`, `fireworks` (trails, even rings), `pop`, `streamers`, `glitter` (twinkle), `sides`, `pride`, `comets` (glowing tails from the left edge), `supernova` (even ring, glow, white to violet to blue, shrink), `pinata` (candy with a weight per kind, bounces) |
| Reactions | `hearts`, `likes` (fade in, grow), `stars` (twinkle), `sparkles` (twinkle, grow and shrink), `emoji`, `thumbs`, `money` (floating bills and falling coins in one burst), `coins` (bounce on the floor), `shockwave` (even ring, shrink), `jackpot` (coins, bags and gems, each its own weight, bounce), `magic` (twinkle, turbulence, pink to cyan) |
| Ambient   | `snow`, `rain`, `petals`, `leaves` (all with turbulence), `bubbles` (fade in, grow), `embers` (glow, cools from yellow to red, shrinks), `smoke` (swells, thins out, curls), `lanterns` (rise from the bottom edge) |
| Streams   | `snowfall` and `fireflies` (until you stop them), `confetti-rain` (3.5 s over the page), `fountain` and `sparkler` (from an element, anchored to the page) |

`cannons`, `fireworks`, `sides`, `pride`, `comets`, `snow`, `rain`, `petals`, `leaves`, `lanterns`, `snowfall`, `fireflies` and `confetti-rain` start at the page's edges or across it, so they need no `from`.

A stream preset returns the stream, so you can stop it:

```ts
import { snowfall } from "particle-burst/presets/snowfall";

const snow = snowfall();
snow.stop(); // `snow.done` resolves when the last flake is gone
``` A test checks that no preset pulls in another preset. Each preset keeps its options on `.options`.

Make your own the same way:

```ts
import { HEART, path, preset, sizeOverLife } from "particle-burst";

// `streamPreset()` makes a stream preset the same way.
export const valentine = preset({
  count: 50,
  colors: ["#e11d48", "#fb7185"],
  shapes: [path(HEART)],
  behaviors: [sizeOverLife(0.5, 1, 0.8)],
});
```

## Options

`burst()` and `stream()` share these:

| Option      | Default         | What it does |
| ----------- | --------------- | ------------ |
| `from`      | viewport center | An element (its center), `{ x, y }`, or `{ x, y, width, height }` to start anywhere in a box |
| `shapes`    | confetti        | What to throw |
| `colors`    | 7 bright colors | Used in turn. Any CSS color, `var(--token)` too, read where it starts |
| `behaviors` | none            | Features every particle gets (see below) |
| `angle`     | `90`            | Direction in degrees: 90 is up, 0 is right, -90 is down |
| `spread`    | `70`            | Width of the fan in degrees |
| `even`      | `false`         | Space the directions evenly: a clean ring at `spread: 360` |
| `speed`     | `1`             | Start speed, times 11 to 20 px a step |
| `scale`     | `1`             | Size of every particle |
| `duration`  | `3400`          | Life of the longest particle, ms (each lives 70% to 100% of it) |
| `gravity`   | `1`             | Pull down, times 0.22 px a step². Negative floats up |
| `drag`      | `0.94`          | Share of speed kept each step |
| `wind`      | `0`             | Steady push sideways (+ is right) |
| `sway`, `spin`, `flip` | `1`  | Multipliers for the sideways sway, the turn and the 3D flip |
| `fade`      | `0.6`           | Seconds of fade at the end of each life |
| `canvas`    | page overlay    | Draw into your own canvas; points are then in its CSS px |
| `anchor`    | `"viewport"`    | `"page"`: particles move with the page when it scrolls |
| `zIndex`    | `2147483647`    | The overlay's z-index |
| `signal`    | —               | An `AbortSignal`: aborting removes these particles on the next frame |

`burst()` also takes `count` (default 80) and `emit` (seconds over which they leave, default 0.07). `stream()` takes `rate` (particles a second, default 60) and `for` (ms; default: until `stop()`).

`clear()` removes every particle and stops every stream. `DEFAULTS` and `COLORS` hold the defaults. A canvas holds at most `LIMIT` (5,000) particles at once; past that, a burst skips the rest instead of freezing the page.

## Streams

```ts
import { stream, circle, turbulence } from "particle-burst";

const snow = stream({
  from: { x: 0, y: -10, width: innerWidth, height: 0 },
  angle: -90, speed: 0.05, gravity: 0.12, drag: 0.98, duration: 7000, rate: 30,
  colors: ["#fff", "#dbeafe"],
  shapes: [circle({ size: [3, 7], flip: false })],
  behaviors: [turbulence({ strength: 0.05 })],
});

snow.stop(); // stops emitting; `snow.done` resolves when the last flake is gone
```

A stream runs on the engine's own 60 Hz clock, not on timers. It spawns the same number of particles on any screen and pauses with the tab.

## Behaviors

A behavior is a plain object with optional hooks. A burst's `behaviors` apply to every particle; a shape's `behaviors` apply to that shape only.

```ts
import { burst, colorOverLife, glow, sizeOverLife, trail } from "particle-burst";

burst({
  spread: 360, even: true, speed: 0.6, gravity: 0.3,
  behaviors: [trail({ length: 8 }), glow(), colorOverLife("#fff", "#38bdf8", "#1e3a8a"), sizeOverLife(1, 0.3)],
});
```

| Behavior | What it does |
| --- | --- |
| `alphaOverLife(...stops)` | Opacity through stops spread evenly over the life: `alphaOverLife(0, 1, 1)` fades in over the first half |
| `sizeOverLife(...stops)` | Size through stops: `sizeOverLife(1, 0)` shrinks away |
| `colorOverLife(...colors)` | Color through a ramp (any CSS colors, `var()` too). Prepared as 32 colors when the page is idle, so a frame only picks one |
| `fadeIn(seconds)` | Fades each particle in instead of popping |
| `twinkle({ speed, depth })` | Opacity flickers, each particle on its own phase |
| `turbulence({ strength, scale })` | Gusty air that changes with place and time |
| `trail({ length, width, alpha })` | A tapered tail of its last places, stored in a ring with no allocation |
| `glow()` | Adds light (`lighter` blend): overlapping sparks burn brighter. Best on dark pages |
| `bounce({ bounce, friction })` | Lands on the bottom edge and bounces |

Write your own:

```ts
import type { Behavior } from "particle-burst";

/** Pulls every particle toward a point, like a magnet. */
export const attract = (x: number, y: number, strength = 0.02): Behavior => ({
  step(p) {
    p.vx += (x - p.x) * strength * 0.01;
    p.vy += (y - p.y) * strength * 0.01;
  },
});
```

| Hook | When it runs | Use it for |
| --- | --- | --- |
| `init(particle)` | Once, when the particle is made | Per-particle data in `particle.state` |
| `step(particle, width, height)` | Each 60 Hz step, after the physics | Forces, collisions; return `false` to end the particle |
| `look(particle, look)` | Each frame, before the draw | Change `look.alpha`, `look.scale`, `look.color`, `look.blend` |
| `under(context, particle, look, ratio)` | Each frame, under the particle, in device px | Trails, halos |

`particle.seed` is a fixed random number from 0 to 1, so each particle can differ.

## Shapes

A shape is a plain object. The engine sets the transform and `fillStyle`, then calls `draw` with the particle's center at 0,0 and 1 unit = 1 CSS px:

```ts
import { burst, type Shape } from "particle-burst";

const square: Shape = {
  size: [6, 10], // width in px: a number or [min, max]
  aspect: 1, // height / width
  weight: 2, // how often it is picked next to the others
  draw: (context, p) => context.fillRect(-p.w / 2, -p.h / 2, p.w, p.h),
};

burst({ shapes: [square] });
```

Shapes also take:
- `colors`: their own palette.
- `flip: false` and `spin: false`: switch off the 3D flip or the turn.
- `physics`: their own physics, for example heavy coins and floating bills in one burst.
- `behaviors`: their own behaviors.

A shape that changes `fillStyle` must set it back before it returns.

```ts
import { circle, confettiShapes, DISC, HEART, image, path, rect, RING, text, twinkle } from "particle-burst";

rect({ radius: 0 }); // paper strip; radius 0 uses fillRect, the cheapest fill
circle({ size: [3, 6] }); // dot
path(HEART); // any SVG path; HEART, STAR, SPARKLE, PETAL, LEAF, DISC, RING are included
path([DISC, { d: RING, color: "var(--rim)", rule: "evenodd" }]); // parts with their own color
text("🎉"); // emoji or short text, drawn once into a bitmap sized for how big it is drawn
text("+1", { tint: true }); // in the burst's colors
image("/logo.png", { size: 20 }); // a picture, or any CanvasImageSource
rect({ physics: { gravity: 0.4 }, behaviors: [twinkle()] }); // per-shape physics and behaviors
```

## How it works

- **One canvas per page.** The first burst adds a fixed canvas over the viewport (`aria-hidden`, no pointer events). Every burst and stream shares it. Its bitmap always matches its CSS box (a ResizeObserver), so it never stretches, including on iOS Safari with the toolbar showing. When the last particle is gone, the canvas, the observer and the loop are removed, so an idle page holds nothing.
- **The same physics on every screen.** Physics runs in fixed 60 Hz steps, and each frame draws between the last two steps. A tab you come back to doesn't fast-forward, because a frame runs at most 6 steps.
- **Paper physics.** Each step applies drag and gravity, so a fall settles at a steady speed instead of speeding up. Sway and a 3D flip make strips look like paper. The model comes from canvas-confetti.
- **No allocation per frame.** Particles change in place, and one `look` object is reused for every particle's draw. Dead particles are swap-removed. `fillStyle` and the blend mode are written only when they change.
- **Removed where nothing shows.** A particle is removed 40 px under the bottom, 100 px past a side, or 40 px over the top when it rises with nothing to pull it back.
- **Safe on the server.** With no `window`, `burst()` and `stream()` resolve at once.
- **Decoration only.** Screen readers skip the canvas. Say what happened in words too ("€50 sent").

## Performance

`bun run trace` fires every preset in the demo app in headless Chrome at 4× CPU slowdown and reads the frame gaps the page measures itself. Across the runs, every preset had 0 frames over 20 ms on at least one run, including the trails, glow, color ramps, bounce and streams. A few (`sparkles`, `thumbs`, `jackpot`) had one 33 ms frame (one dropped frame) on some runs, with no common cause. The device pixel ratio is capped at 2, because a third device pixel adds fill cost no one can see.

## Development

```sh
bun install && (cd demo && bun install)
bun run demo    # the Vite + React playground: http://localhost:4321
bun run check   # types, tests, build, sizes
bun run trace   # every preset at 4x CPU slowdown (needs the demo running and agent-browser)
```

The demo runs on `src/` directly, with the same import paths a user writes. Its preset list comes from the files in `src/presets`.

## License

MIT
