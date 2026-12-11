# particle-burst

Confetti, emoji, hearts, snow, or any particle you define, thrown from a button or a point on one shared canvas. No dependencies. An app that calls only `burst()` ships 2.3 kB gzip.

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

## Presets

24 ready-made effects. Each one has its own import path, so you ship that preset and the engine, and nothing else. A preset is 2.5 to 3.2 kB gzip with the engine included.

```ts
import { fireworks } from "particle-burst/presets/fireworks";
import { hearts } from "particle-burst/presets/hearts";

fireworks();
hearts({ from: likeButton, count: 60 }); // your options go on top of the preset's own
```

| Group     | Presets |
| --------- | ------- |
| Celebrate | `confetti`, `realistic`, `cannons`, `fireworks`, `pop`, `streamers`, `glitter`, `sides`, `pride` |
| Reactions | `hearts`, `likes`, `stars`, `sparkles`, `emoji`, `thumbs`, `money`, `coins`, `shockwave` |
| Ambient   | `snow`, `rain`, `petals`, `leaves`, `bubbles`, `embers` |

`cannons`, `fireworks`, `sides`, `pride`, `snow`, `rain`, `petals` and `leaves` start at the page's edges, so they need no `from`. Each preset keeps its options on `preset.options`.

Make your own the same way:

```ts
import { preset, path, HEART } from "particle-burst";

export const valentine = preset({ count: 50, colors: ["#e11d48", "#fb7185"], shapes: [path(HEART)] });
```

## How it works

- **One canvas per page.** The first burst adds a fixed canvas over the viewport (`aria-hidden`, no pointer events). Bursts that overlap share it. The last particle removes it and stops the frame loop, so an idle page has no canvas, no listener and no loop.
- **The same physics on every screen.** Each particle moves in fixed 60 Hz steps, and each frame draws it between its last two steps. A 120 Hz screen looks smoother but moves the same way.
- **Paper physics.** Each step applies drag and gravity, so a piece falls at a steady speed instead of speeding up. A sway and a 3D flip make strips look like paper. The model comes from canvas-confetti.
- **No allocation per frame.** Particles change in place. Dead ones are swap-removed. Each particle gets one `setTransform` and one fill.
- **Safe on the server.** With no `window`, `burst()` resolves at once.
- **Decoration only.** Screen readers skip the canvas. Say what happened in words too ("€50 sent").

## Options

| Option     | Default            | What it does                                                         |
| ---------- | ------------------ | -------------------------------------------------------------------- |
| `from`     | viewport center    | An element (its center), `{ x, y }`, or `{ x, y, width, height }` to spawn anywhere in a box |
| `shapes`   | `confetti`         | What to throw (see below)                                            |
| `colors`   | 7 bright colors    | Used in turn. Any CSS color, `var(--token)` too, read where the burst starts |
| `count`    | `80`               | How many particles                                                   |
| `angle`    | `90`               | Direction in degrees: 90 is up, 0 is right, -90 is down             |
| `spread`   | `70`               | Width of the fan in degrees                                          |
| `speed`    | `1`                | Start speed, times 11 to 20 px a step                                |
| `scale`    | `1`                | Size of every particle                                               |
| `duration` | `3400`             | Life of the longest particle, ms (each lives 70% to 100% of it)      |
| `gravity`  | `1`                | Pull down, times 0.22 px a step². Negative floats up                 |
| `drag`     | `0.94`             | Share of speed kept each step                                        |
| `wind`     | `0`                | Steady push sideways (+ is right)                                    |
| `sway`, `spin`, `flip` | `1`    | Multipliers for the sideways sway, the turn and the 3D flip          |
| `emit`     | `0.07`             | Seconds over which particles leave (a puff, not one pop)             |
| `fade`     | `0.6`              | Seconds of fade at the end of each life                              |
| `canvas`   | page overlay       | Draw into your own canvas; points are then in its CSS px            |
| `zIndex`   | `2147483647`       | The overlay's z-index                                                |
| `signal`   | —                  | An `AbortSignal`: aborting removes this burst's particles at once    |

`clear()` removes every particle from every canvas.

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

Shapes also take `colors` (their own palette), `flip: false` and `spin: false`.

Built-in shapes (each one is tree-shaken away unless you import it). `HEART`, `STAR`, `SPARKLE`, `PETAL`, `LEAF`, `DISC` and `RING` are ready-made path data for `path()`:

```ts
import { burst, circle, confettiShapes, image, path, rect, text } from "particle-burst";

rect({ radius: 0 }); // paper strip; radius 0 uses fillRect, the cheapest fill
circle({ size: [3, 6] }); // dot
path("M12 21s-8-5.2-8-11a4.5 4.5 0 0 1 8-2.8A4.5 4.5 0 0 1 20 10c0 5.8-8 11-8 11z"); // any SVG path
path([{ d: face }, { d: eyes, color: "#fff" }], { viewBox: [0, 0, 32, 32] }); // parts with their own color
text("🎉"); // emoji or short text, drawn once into a bitmap
text("+1", { tint: true }); // in the burst's colors
image("/logo.png", { size: 20 }); // a picture, or any CanvasImageSource
confettiShapes; // the default: three strips for each dot
```

## Recipes

```ts
// Two cannons from the bottom corners
burst({ from: { x: 0, y: innerHeight }, angle: 60, spread: 50, speed: 1.4, count: 120 });
burst({ from: { x: innerWidth, y: innerHeight }, angle: 120, spread: 50, speed: 1.4, count: 120 });

// Snow across the top edge
burst({
  from: { x: 0, y: -20, width: innerWidth, height: 0 },
  shapes: [circle({ size: [3, 7] })],
  colors: ["#fff", "#dbeafe"],
  count: 150, angle: -90, spread: 30, speed: 0.05, gravity: 0.15, drag: 0.98, duration: 7000, emit: 2.5,
});

// Fireworks
burst({ from: button, spread: 360, speed: 0.7, gravity: 0.35 });

// Bubbles that float up
burst({ from: button, shapes: [circle({ flip: false })], gravity: -0.4, spread: 120, speed: 0.4 });
```

## Performance

`bun run trace` fires every preset in the demo app in headless Chrome at 4× CPU slowdown and reads the frame gaps the page measures itself. 19 of the 24 presets ran with 0 frames over 20 ms. The other 5 each had one 33 ms frame (one dropped frame), with no common cause. 1,000 confetti pieces also ran with 0 frames over 20 ms. The device pixel ratio is capped at 2, because a third device pixel adds fill cost no one can see.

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
