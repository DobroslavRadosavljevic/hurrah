# particle-burst

A small particle engine for the web: confetti, emoji, hearts, fireworks, snow, or any particle you define. It draws on one shared canvas and has no dependencies. An app that calls only `burst()` ships 3.4 kB gzip. Each of the 39 presets ships about 3.6 to 4.8 kB with the engine included.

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
| **Emitters** | Start particles                                                    | `burst()` (all at once), `stream()` (steadily, until stopped), `children()` (from a particle), `sequence()` (a timeline) |
| **Spawners** | Where each particle starts                                         | `ring`, `line`, `outline`, `sample` (the pixels of a text or picture), or any function            |
| **Shapes**   | What a particle looks like                                         | `rect`, `circle`, `path`, `text`, `image`, `sprite` (animated)                                    |
| **Behaviors**| What a particle does over its life                                 | Look: `alphaOverLife`, `sizeOverLife`, `colorOverLife`, `fadeIn`, `twinkle`, `glow`, `trail`, `align`. Motion: `turbulence`, `attract`, `repel`, `vortex`, `seek`. Collisions: `bounce`, `land`. Events: `on`, `explode` |
| **Presets**  | A ready config: shapes + behaviors + physics                       | 39 (33 bursts, 6 streams), each at `particle-burst/presets/<name>`                                |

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
| Celebrate | `confetti`, `realistic`, `cannons`, `fireworks` (shells rise on trails and explode into even rings at their peak), `pop`, `streamers`, `glitter` (twinkle), `sides`, `pride`, `comets` (glowing tails from the left edge), `supernova` (even ring, glow, white to violet to blue, shrink), `logo` (your logo with confetti in your brand colors), `pinata` (candy with a weight per kind, bounces) |
| Reactions | `hearts`, `likes` (fade in, grow), `stars` (twinkle), `sparkles` (twinkle, grow and shrink), `emoji`, `thumbs`, `money` (floating bills and falling coins in one burst), `coins` (bounce on the floor), `shockwave` (even ring, shrink), `blackhole` (ring spawner, vortex, attract into the target), `jackpot` (coins, bags and gems, each its own weight, bounce), `magic` (twinkle, turbulence, pink to cyan) |
| Ambient   | `snow`, `rain` (leans with the wind, splashes on the floor), `petals`, `leaves` (with turbulence), `bubbles` (fade in, grow), `embers` (glow, cools from yellow to red, shrinks), `smoke` (swells, thins out, curls), `lanterns` (rise from the bottom edge) |
| Streams   | `snowfall`, `fireflies` and `pollen` (moves aside from the cursor) run until you stop them;, `confetti-rain` (3.5 s over the page), `fountain` and `sparkler` (from an element, anchored to the page) |

`cannons`, `fireworks`, `sides`, `pride`, `comets`, `snow`, `rain`, `petals`, `leaves`, `lanterns`, `snowfall`, `fireflies`, `pollen` and `confetti-rain` start at the page's edges or across it, so they need no `from`.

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
| `follow`    | `false`         | Measure a `from` element again each time particles are made (a stream that follows a dragged item) |
| `velocity`  | none            | A speed `{ x, y }` every particle starts with on top of its throw |
| `depth`     | `0`             | Draw order: higher draws on top |
| `seed`      | random          | The same seed gives the same burst every time |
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

`burst()` also takes `count` (default 80) and `emit` (seconds over which they leave, default 0.07). `stream()` takes `rate` (particles a second, default 60, or a function of the seconds since it started) and `for` (ms; default: until `stop()`).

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
| `bounce({ bounce, friction })` | Lands on the bottom edge and bounces; sends `land` |
| `land({ on, bounce, friction })` | Lands on the top edge of the elements you name; sends `land` |
| `attract(target, { strength, radius, absorb })` | Pulls toward a target; sends `arrive` and ends there |
| `repel(target, { radius, strength })` | Pushes away within a radius (default target: the pointer) |
| `vortex(target, { strength, pull })` | Swirls around a target |
| `seek(sample, { strength, damping })` | Flies each particle to its own place in a sampled shape and holds it |
| `align({ offset })` | Points each particle the way it moves (rain, arrows) |
| `explode(options)` | Bursts into children when its life ends |
| `on(name, fn)` | Calls `fn` on an event: the hook for sounds and counters |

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
| `event(particle, name)` | When something happens to it | Children, sounds, counters |
| `look(particle, look)` | Each frame, before the draw | Change `look.alpha`, `look.scale`, `look.color`, `look.blend` |
| `under(context, particle, look, ratio)` | Each frame, under the particle, in device px | Trails, halos |

`particle.seed` is a fixed random number from 0 to 1, so each particle can differ.

## Events and child particles

Things that happen to a particle are events: `death` (its life ended), `out` (it left the canvas), `land` (from `bounce` and `land`), `arrive` (from `attract`), or any name you send with `signal(particle, name)`. The engine plays no sound; these are the hooks for sound, haptics and counters.

```ts
import { bounce, burst, explode, on } from "particle-burst";

burst({ behaviors: [bounce(), on("land", () => clink.play())] });

// A shell that bursts at its peak into an even ring in its own color
burst({ count: 1, angle: 90, speed: 1.5, duration: 1000, behaviors: [explode({ count: 60, spread: 360, even: true, inherit: 0.2 })] });
```

`children(particle, options)` starts a burst where a particle is, from any hook: a splash, a pop, a chain reaction. Children take the parent's color unless `colors` is set, keep `inherit` of its speed, and count toward the parent burst's promise.

## A shared world

Behaviors can react to the page. A target is an element (its center), a point, `"pointer"`, or a function that returns a point. Elements are measured at most once a frame.

```ts
import { attract, burst, land, repel, vortex } from "particle-burst";

burst({ gravity: 0, behaviors: [attract(walletIcon)] }); // coins fly into the wallet, then send "arrive"
burst({ behaviors: [land({ on: document.querySelectorAll(".card") })] }); // confetti lands on cards and slides off
burst({ behaviors: [repel("pointer")] }); // the cursor pushes particles away
burst({ gravity: 0, behaviors: [vortex(button), attract(button)] }); // a drain into the button
```

`land` checks only the elements you name, never the whole page.

## Start shapes and shapes from text

`from` can be a spawner: a function called for each particle that returns where it starts and, optionally, its own direction.

```ts
import { burst, outline, ring, sample, seek } from "particle-burst";

burst({ from: ring(button, 80) }); // on a circle, thrown outward
burst({ from: outline(card) }); // on the card's edge, thrown away from each side
const word = sample("THANK YOU", { box: heading }); // the solid pixels of a text or picture
burst({ count: word.points.length / 2, gravity: 0, duration: 6000, behaviors: [seek(word)] }); // confetti forms the words
```

## Timelines and live values

```ts
import { sequence, stream } from "particle-burst";
import { cannons } from "particle-burst/presets/cannons";
import { fireworks } from "particle-burst/presets/fireworks";

await sequence([[0, () => cannons()], [600, () => fireworks()]]); // on the engine clock, not timers
stream({ from: draggedItem, follow: true, rate: (seconds) => Math.min(120, seconds * 60) }); // follows, builds up
```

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
sprite("/butterfly.png", { frames: 8, columns: 4, fps: 12 }); // an animated sheet, each particle on its own frame
rect({ physics: { gravity: 0.4 }, behaviors: [twinkle()] }); // per-shape physics and behaviors
```

## How it works

- **One canvas per page.** The first burst adds a fixed canvas over the viewport (`aria-hidden`, no pointer events). Every burst and stream shares it. Its bitmap always matches its CSS box (a ResizeObserver), so it never stretches, including on iOS Safari with the toolbar showing. When the last particle is gone, the canvas, the observer and the loop are removed, so an idle page holds nothing.
- **The same physics on every screen.** Physics runs in fixed 60 Hz steps, and each frame draws between the last two steps. A tab you come back to doesn't fast-forward, because a frame runs at most 6 steps.
- **Paper physics.** Each step applies drag and gravity, so a fall settles at a steady speed instead of speeding up. Sway and a 3D flip make strips look like paper. The model comes from canvas-confetti.
- **No allocation per frame, little per burst.** Particles change in place, one `look` object is reused for every draw, and dead particle objects go back to a pool that the next burst reuses. Dead particles are compacted out in order, so the draw order (by `depth`, then age) never jumps. `fillStyle` and the blend mode are written only when they change.
- **Children wait their turn.** A child burst started inside a hook is queued and made right after the step, so the step loop never sees its list change.
- **Removed where nothing shows.** A particle is removed 40 px under the bottom, 100 px past a side, or 40 px over the top when it rises with nothing to pull it back.
- **Safe on the server.** With no `window`, `burst()` and `stream()` resolve at once.
- **Decoration only.** Screen readers skip the canvas. Say what happened in words too ("€50 sent").

## Performance

`bun run trace` fires every preset in the demo app in headless Chrome at 4× CPU slowdown and reads the frame gaps the page measures itself. On the last full run, 34 of the 38 presets had 0 frames over 20 ms, including the shell fireworks, rain splashes, the black hole, landing and streams. `bubbles`, `leaves`, `snow` and `streamers` each had one 33 ms frame (one dropped frame). Earlier runs dropped one frame on other presets, so these look random rather than tied to a preset. The device pixel ratio is capped at 2, because a third device pixel adds fill cost no one can see.

## Development

```sh
bun install && (cd demo && bun install)
bun run demo    # the Vite + React playground: http://localhost:4321
bun run check   # types, tests, build, sizes
bun run api-check # the engine API in a real browser (needs the demo running and agent-browser)
bun run trace   # presets at 4x CPU slowdown; 38 at 4 s each passes the 90 s cap, so name them in groups:
                # bun run trace fireworks rain blackhole … (needs the demo running and agent-browser)
```

The demo runs on `src/` directly, with the same import paths a user writes. Its preset list comes from the files in `src/presets`.

## Docs site

The docs live in `website/`: [Blume](https://useblume.dev) pages in `website/docs/`, live demo islands in `website/islands/`, deployed to Cloudflare Workers with [Alchemy](https://alchemy.run).

Live: https://particle-burst-docs.dobroslav-radosavljevic.workers.dev

```sh
cd website && bun install
bun run dev                          # local docs
bun run build                        # static site in website/dist
bun x alchemy deploy --stage prod    # build and deploy (Alchemy's default profile)
```

The docs import the library's source through an alias that mirrors the package's import paths (set in `website/blume.config.ts`), so they always match the code. Preset titles and blurbs live in `catalog/presets.ts`, shared by the docs and the local demo.

## License

MIT
