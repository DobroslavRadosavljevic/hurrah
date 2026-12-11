# hurrah

A small particle engine for the web: confetti, emoji, hearts, fireworks, snow, or any particle you define. It draws on one shared canvas and has no dependencies. An app that calls only `burst()` ships 4.3 kB gzip. Each of the 49 presets ships about 4.5 to 7.7 kB with the engine included. Paper tumbles in 3D, streamers are real ribbons, particles hit your page's elements, form words and morph between shapes, pop on click, and feel wind across every effect. A WebGL renderer draws up to 50,000 particles.

```sh
bun add hurrah
```

```ts
import { burst } from "hurrah";

button.addEventListener("click", (event) => {
  void burst({ from: event.currentTarget as Element });
});
```

`burst()` returns a promise that resolves when the last particle is gone.

## The parts

The engine has five kinds of parts. Each lives in its own module, so a bundle keeps only what it imports.

| Part | What it is | Built-in |
| --- | --- | --- |
| **Emitters** | Start particles | `burst()` (all at once), `stream()` (steadily, until stopped), `children()` (from a particle), `sequence()` (a timeline) |
| **Spawners** | Where each particle starts | `ring`, `line`, `outline`, `sample` (the pixels of a text or picture), or any function |
| **Shapes** | What a particle looks like | `rect`, `circle`, `ribbon` (a twisting streamer), `path`, `text`, `image`, `sprite` (animated) |
| **Behaviors** | What a particle does over its life | Look: `over`, `fadeIn`, `twinkle`, `glow`, `trail`, `align`. Motion: `turbulence`, `wind`, `attract`, `repel`, `vortex`, `form`. Collisions: `collide`. Events: `on`, `explode`, `pop`. Any behavior can act on every particle as a `field()` |
| **Renderers** | What draws the particles | `canvas2d` (default, 5,000 particles), `webgl` (50,000) |
| **Presets** | A ready config: shapes + behaviors + physics | 49 (41 bursts, 8 streams), each at `hurrah/presets/<name>` |

To add a feature, you write one of these, not a change to the engine.

## Presets

```ts
import { fireworks } from "hurrah/presets/fireworks";
import { hearts } from "hurrah/presets/hearts";

fireworks();
hearts({ from: likeButton, count: 60 }); // your options go on top of the preset's own
```

| Group | Presets |
| --- | --- |
| Celebrate | `confetti`, `realistic`, `cannons`, `fireworks` (shells rise on trails and explode into even rings at their peak), `pop`, `streamers` (twisting ribbons), `spell` (confetti spells your words, then bursts), `pile` (lands on the elements you name), `glitter` (twinkle), `sides`, `pride`, `comets` (glowing tails from the left edge), `supernova` (even ring, glow, white to violet to blue, shrink), `logo` (your logo with confetti in your brand colors), `assemble` (confetti assembles into your logo, then bursts), `balloons` (rise; click to pop into confetti), `parade` (ticker tape and streamers on gusts), `breeze` (blows in from the left, tumbling), `galaxy` (6,000 stars on winding spiral arms, WebGL), `pinata` (candy with a weight per kind, bounces) |
| Reactions | `hearts`, `likes` (fade in, grow), `stars` (twinkle), `sparkles` (twinkle, grow and shrink), `emoji`, `thumbs`, `money` (floating bills and falling coins in one burst), `coins` (bounce on the floor), `shockwave` (even ring, shrink), `blackhole` (ring spawner, vortex, attract into the target), `jackpot` (coins, bags and gems, each its own weight, bounce), `ricochet` (glowing sparks bounce off every edge and the elements you name), `magic` (twinkle, turbulence, pink to cyan) |
| Ambient | `snow`, `rain` (leans with the wind, splashes on the floor), `petals`, `leaves` (with turbulence), `bubbles` (fade in, grow, pop on click), `embers` (glow, cools from yellow to red, shrinks), `smoke` (swells, thins out, curls), `lanterns` (rise from the bottom edge) |
| Streams | `snowfall`, `blizzard` (thousands of flakes in gusts, WebGL), `downpour` (a heavy storm in gusts, WebGL), `fireflies` and `pollen` (moves aside from the cursor) run until you stop them; `confetti-rain` (3.5 s over the page), `fountain` and `sparkler` (from an element, anchored to the page) |

`cannons`, `fireworks`, `sides`, `pride`, `comets`, `pile`, `balloons`, `parade`, `breeze`, `snow`, `rain`, `petals`, `leaves`, `lanterns`, `snowfall`, `blizzard`, `downpour`, `fireflies`, `pollen` and `confetti-rain` start at the page's edges or across it, so they need no `from`.

A stream preset returns the stream, so you can stop it:

````ts
import { snowfall } from "hurrah/presets/snowfall";

const snow = snowfall();
snow.stop(); // `snow.done` resolves when the last flake is gone
``` A test checks that no preset pulls in another preset. Each preset keeps its options on `.options`.

Make your own the same way:

```ts
import { HEART, over, path, preset } from "hurrah";

// `streamPreset()` makes a stream preset the same way.
export const valentine = preset({
  count: 50,
  colors: ["#e11d48", "#fb7185"],
  shapes: [path(HEART)],
  behaviors: [over({ size: [0.5, 1, 0.8] })],
});
````

## Options

`burst()` and `stream()` share these:

| Option | Default | What it does |
| --- | --- | --- |
| `from` | viewport center | An element (its center), `{ x, y }`, or `{ x, y, width, height }` to start anywhere in a box |
| `shapes` | confetti | What to throw |
| `colors` | 7 bright colors | Used in turn. Any CSS color, `var(--token)` too, read where it starts |
| `behaviors` | none | Features every particle gets (see below) |
| `angle` | `90` | Direction in degrees: 90 is up, 0 is right, -90 is down |
| `spread` | `70` | Width of the fan in degrees |
| `even` | `false` | Space the directions evenly: a clean ring at `spread: 360` |
| `follow` | `false` | Measure a `from` element again each time particles are made (a stream that follows a dragged item) |
| `velocity` | none | A speed `{ x, y }` every particle starts with on top of its throw |
| `depth` | `0` | Draw order: higher draws on top |
| `seed` | random | The same seed gives the same burst every time |
| `speed` | `1` | Start speed, times 11 to 20 px a step |
| `scale` | `1` | Size of every particle |
| `duration` | `3400` | Life of the longest particle, ms (each lives 70% to 100% of it) |
| `gravity` | `1` | Pull down, times 0.22 px a step². Negative floats up |
| `drag` | `0.94` | Share of speed kept each step |
| `wind` | `0` | Steady push sideways (+ is right) |
| `sway`, `spin`, `flip`, `roll` | `1` | Multipliers for the sideways sway, the turn, and the 3D tumble over the long and the short axis |
| `shade` | `0.4` | How much darker a tumbling particle's back side is, 0 to 1 |
| `renderer` | `canvas2d` | What draws: `canvas2d` or `webgl` (for tens of thousands) |
| `fade` | `0.6` | Seconds of fade at the end of each life |
| `canvas` | page overlay | Draw into your own canvas; points are then in its CSS px |
| `anchor` | `"viewport"` | `"page"`: particles move with the page when it scrolls |
| `zIndex` | `2147483647` | The overlay's z-index |
| `signal` | — | An `AbortSignal`: aborting removes these particles on the next frame |

`burst()` also takes `count` (default 80) and `emit` (seconds over which they leave, default 0.07). `stream()` takes `rate` (particles a second, default 60, or a function of the seconds since it started) and `for` (ms; default: until `stop()`).

`clear()` removes every particle and stops every stream. `DEFAULTS` and `COLORS` hold the defaults. A 2D canvas holds at most `LIMIT` (5,000) particles at once, a WebGL canvas 50,000; past that, a burst skips the rest instead of freezing the page.

## Streams

```ts
import { stream, circle, turbulence } from "hurrah";

const snow = stream({
  from: { x: 0, y: -10, width: innerWidth, height: 0 },
  angle: -90,
  speed: 0.05,
  gravity: 0.12,
  drag: 0.98,
  duration: 7000,
  rate: 30,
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
import { burst, glow, over, trail } from "hurrah";

burst({
  spread: 360,
  even: true,
  speed: 0.6,
  gravity: 0.3,
  behaviors: [
    trail({ length: 8 }),
    glow(),
    over({ color: ["#fff", "#38bdf8", "#1e3a8a"], size: [1, 0.3] }),
  ],
});
```

| Behavior | What it does |
| --- | --- |
| `over({ alpha, size, color, ease })` | Opacity, size and color through stops spread evenly over the life: `over({ alpha: [0, 1, 1], size: [1, 0] })`. A color ramp is prepared as 32 colors when the page is idle, so a frame only picks one |
| `fadeIn(seconds)` | Fades each particle in instead of popping |
| `twinkle({ speed, depth })` | Opacity flickers, each particle on its own phase |
| `turbulence({ strength, scale })` | Gusty air that changes with place and time |
| `trail({ length, width, alpha })` | A tapered tail of its last places, stored in a ring with no allocation |
| `glow()` | Adds light (`lighter` blend): overlapping sparks burn brighter. Best on dark pages |
| `collide({ with, edges, bounce, friction })` | Hits the elements you name on every side, and the canvas edges you name (`floor`, `walls`, `ceiling`); sends `hit`, and `land` on a top |
| `wind({ x, y, gusts })` | A push in gusts, the same for every particle at a moment. Best as a `field()` |
| `attract(target, { strength, radius, absorb })` | Pulls toward a target; sends `arrive` and ends there |
| `repel(target, { radius, strength })` | Pushes away within a radius (default target: the pointer) |
| `vortex(target, { strength, pull })` | Swirls around a target |
| `form(samples, { hold, then })` | Flies particles into sampled shapes one after another (a morph), then scatters them or holds the last |
| `pop({ reach })` | A click or tap on a particle pops it; sends `pop` |
| `align({ offset })` | Points each particle the way it moves (rain, arrows) |
| `explode(options)` | Bursts into children when its life ends |
| `on(name, fn)` | Calls `fn` on an event: the hook for sounds and counters |

`field(behavior)` puts a behavior in force on every particle in flight, also on ones already in the air, and returns a function that removes it: `const stop = field(wind({ x: 0.15, gusts: 0.8 }))`.

Write your own:

```ts
import type { Behavior } from "hurrah";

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

Things that happen to a particle are events: `death` (its life ended), `out` (it left the canvas), `hit` and `land` (from `collide`), `arrive` (from `attract`), `form` (from `form`), `pop` (from `pop`), or any name you send with `signal(particle, name)`. The engine plays no sound; these are the hooks for sound, haptics and counters.

```ts
import { burst, collide, explode, on } from "hurrah";

burst({ behaviors: [collide({ edges: ["floor"] }), on("land", () => clink.play())] });

// A shell that bursts at its peak into an even ring in its own color
burst({
  count: 1,
  angle: 90,
  speed: 1.5,
  duration: 1000,
  behaviors: [explode({ count: 60, spread: 360, even: true, inherit: 0.2 })],
});
```

`children(particle, options)` starts a burst where a particle is, from any hook: a splash, a pop, a chain reaction. Children take the parent's color unless `colors` is set, keep `inherit` of its speed, and count toward the parent burst's promise.

## A shared world

Behaviors can react to the page. A target is an element (its center), a point, `"pointer"`, or a function that returns a point. Elements are measured at most once a frame.

```ts
import { attract, burst, collide, repel, vortex } from "hurrah";

burst({ gravity: 0, behaviors: [attract(walletIcon)] }); // coins fly into the wallet, then send "arrive"
burst({ behaviors: [collide({ with: document.querySelectorAll(".card") })] }); // confetti hits cards, lands on top and slides off
burst({ behaviors: [repel("pointer")] }); // the cursor pushes particles away
burst({ gravity: 0, behaviors: [vortex(button), attract(button)] }); // a drain into the button
```

`collide` checks only the elements you name, never the whole page. A particle that starts inside an element (a burst from a button) is let out.

## Start shapes and shapes from text

`from` can be a spawner: a function called for each particle that returns where it starts and, optionally, its own direction.

```ts
import { burst, form, outline, ring, sample } from "hurrah";

burst({ from: ring(button, 80) }); // on a circle, thrown outward
burst({ from: outline(card) }); // on the card's edge, thrown away from each side
const word = sample("THANK YOU", { box: heading }); // the solid pixels of a text or picture
const logo = sample(logoImage, { box: heading });
burst({ count: 400, gravity: 0, duration: 6000, behaviors: [form([word, logo])] }); // forms the words, morphs into the logo, bursts apart
```

## Timelines and live values

```ts
import { sequence, stream } from "hurrah";
import { cannons } from "hurrah/presets/cannons";
import { fireworks } from "hurrah/presets/fireworks";

await sequence([
  [0, () => cannons()],
  [600, () => fireworks()],
]); // on the engine clock, not timers
stream({ from: draggedItem, follow: true, rate: (seconds) => Math.min(120, seconds * 60) }); // follows, builds up
```

## Renderers

The default renderer is the 2D canvas, up to 5,000 particles. For snowstorms and galaxies, draw with WebGL2, up to 50,000:

```ts
import { burst, webgl } from "hurrah";

burst({ count: 20000, spread: 360, renderer: webgl });
```

Each particle is one textured square, 4,096 to a draw call, from a shared atlas the shapes are drawn into once per color and size. At 4× CPU slowdown, 5,000 particles take 4.3 ms a frame with WebGL against 12.3 ms on the 2D canvas (`bun run bench`). WebGL skips `trail()` and `ribbon()` (they need the 2D context), and a shape that changes with its age shows its first look.

On the 2D canvas, vector shapes are drawn as paths each frame, not copied from the atlas: Chrome fills small paths faster than it copies small bitmaps (5,000 hearts: 9.5 ms as paths, 13.4 ms from the atlas). Only `text()` uses the atlas there, because drawing text is slow.

## Shapes

A shape is a plain object. The engine sets the transform and `fillStyle`, then calls `draw` with the particle's center at 0,0 and 1 unit = 1 CSS px:

```ts
import { burst, type Shape } from "hurrah";

const square: Shape = {
  size: [6, 10], // width in px: a number or [min, max]
  aspect: 1, // height / width
  weight: 2, // how often it is picked next to the others
  draw: (context, p) => context.fillRect(-p.w / 2, -p.h / 2, p.w, p.h),
};

burst({ shapes: [square] });
```

`ribbon({ size, length, segments, twist })` is a paper streamer: a short chain of points that trails behind the particle, sags, flutters and twists, darker where it turns over (2D canvas only).

Shapes also take:

- `colors`: their own palette.
- `flip: false` and `spin: false`: switch off the 3D tumble or the turn.
- `physics`: their own physics, for example heavy coins and floating bills in one burst.
- `behaviors`: their own behaviors.

A shape that changes `fillStyle` must set it back before it returns.

```ts
import {
  circle,
  confettiShapes,
  DISC,
  HEART,
  image,
  path,
  rect,
  RING,
  text,
  twinkle,
} from "hurrah";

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
- **Paper physics.** Each step applies drag and gravity, so a fall settles at a steady speed instead of speeding up. Sway and a 3D tumble on two axes, with a darker back side, make strips look like paper. The model comes from canvas-confetti.
- **No allocation per frame, little per burst.** Particles change in place, one `look` object is reused for every draw, and dead particle objects go back to a pool that the next burst reuses. Dead particles are compacted out in order, so the draw order (by `depth`, then age) never jumps. `fillStyle` and the blend mode are written only when they change.
- **Children wait their turn.** A child burst started inside a hook is queued and made right after the step, so the step loop never sees its list change.
- **Removed where nothing shows.** A particle is removed 40 px under the bottom, 100 px past a side, or 40 px over the top when it rises with nothing to pull it back.
- **Safe on the server.** With no `window`, `burst()` and `stream()` resolve at once.
- **Decoration only.** Screen readers skip the canvas. Say what happened in words too ("€50 sent").

## Performance

`bun run trace` fires every preset in the demo app in headless Chrome at 4× CPU slowdown and reads the frame gaps the page measures itself. Every preset ran with 0 frames over 20 ms on its last runs, including the 3D-tumbling confetti, the ribbons, spell, pile and the WebGL galaxy, blizzard and downpour. `comets`, `hearts`, `snow`, `sparkler` and `breeze` each had one 33 ms frame on some runs and none on the runs right after, so these look random rather than tied to a preset. `bun run bench` compares the renderers (see [Renderers](#renderers)). The device pixel ratio is capped at 2, because a third device pixel adds fill cost no one can see.

## Development

```sh
bun install && (cd demo && bun install)
bun run demo        # the Vite + React playground: http://localhost:4321
bun run check       # lint with type check, format check, skif, tests, build, sizes
bun run lint        # Oxlint with Ultracite's rules; type-aware rules and the type check run in it through tsrs
bun run format      # Oxfmt, Ultracite's format
bun run skif        # unused files, exports, types and dependencies, and unlisted ones, in all three packages
bun run build       # tsdown: dist/, package.json exports, publint, Are the Types Wrong, API snapshot
bun run dev         # tsdown in watch mode
bun run smoke       # packs the tarball, installs it in an empty project, imports every export
bun run api-check   # the engine API in a real browser (needs the demo running and agent-browser)
bun run bench       # renderer frame cost at 4x CPU slowdown (needs the demo running and agent-browser)
bun run trace       # presets at 4x CPU slowdown, 4 s each, so name them in groups under the 90 s cap:
                    # bun run trace fireworks rain blackhole … (needs the demo running and agent-browser)
```

The demo and the docs run on `src/` directly, with the same import paths a user writes. Their preset lists come from the files in `src/presets`.

### The build

`tsdown.config.ts` builds the engine and one entry per preset as ES modules for Baseline Widely Available browsers, with source maps and `.d.ts` files (Oxc, from `isolatedDeclarations`). Shared code goes to `dist/chunks/`. It writes `exports` in `package.json` from the output, so commit that file after a build that adds or removes a preset.

Every build checks the package with publint and Are the Types Wrong, and compares the public API with the snapshots in `__snapshots__/tsnapi/`. An API change fails the build once and shows the diff. Accept it with `bun run build:update-api`; a breaking change (an export or a member removed) also needs `TSNAPI_ALLOW_BREAKING=1`.

### Releases

Releases run from this machine; there is no CI.

```sh
bun run changeset   # for each change: the bump (patch, minor, major) and one changelog line
bun run version     # applies them: bumps package.json, writes CHANGELOG.md
bun run release     # check + smoke test, then `changeset publish` (npm asks for your 2FA)
git push --follow-tags
```

## Docs site

The docs live in `website/`: [Blume](https://useblume.dev) pages in `website/docs/`, live demo islands in `website/islands/`, deployed to Cloudflare Workers with [Alchemy](https://alchemy.run).

Live: https://hurrah-docs.dobroslav-radosavljevic.workers.dev

```sh
cd website && bun install
bun run dev                          # local docs
bun run build                        # static site in website/dist
bun x alchemy deploy --stage prod    # build and deploy (Alchemy's default profile)
```

The docs import the library's source through an alias that mirrors the package's import paths (set in `website/blume.config.ts`), so they always match the code. Preset titles and blurbs live in `catalog/presets.ts`, shared by the docs and the local demo.

## License

MIT
