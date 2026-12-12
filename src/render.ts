import { atlasCell, atlasUsage } from "./atlas.ts";
import type { Look, Particle } from "./types.ts";

/** The most particles one 2D canvas holds at once: past it a burst skips the rest, never freezes. */
export const LIMIT = 5000;

/**
 * What draws a stage's particles on its canvas, once a frame: `begin` clears, `draw` paints one
 * particle, `end` finishes the frame. The engine works out each particle's look and its 2D matrix
 * (turn, 3D tumble, scale, device px) and the painter only paints, so a new way to draw (WebGL)
 * is a new painter, not a new engine.
 */
export interface Painter {
  /** Omit simulationSeconds to clear without drawing ambient layers. */
  begin(width: number, height: number, simulationSeconds?: number): void;
  /**
   * Paints `p` with `look`. `a`, `b`, `c`, `d` map the particle's own units (CSS px, origin at its
   * center) to device px, `x`, `y` is its center in device px, `ratio` device px per CSS px.
   */
  draw(
    p: Particle,
    look: Look,
    a: number,
    b: number,
    c: number,
    d: number,
    x: number,
    y: number,
    ratio: number
  ): void;
  end(): void;
  /** Releases resources when the surface closes. */
  dispose?(): void;
  readonly drawCalls?: number;
  readonly atlasUsage?: number;
  /** The most particles this painter holds. */
  readonly limit: number;
}

/**
 * Makes a painter for a canvas, or undefined when the canvas cannot do it (no WebGL2). A canvas
 * keeps the renderer it was first drawn with: a canvas has one kind of context for life.
 */
export type Renderer = (canvas: HTMLCanvasElement) => Painter | undefined;

/**
 * The default renderer: the canvas 2D context. Pictures (`image`, `sprite`, and `text`'s cells in
 * the atlas) are copied from their bitmap with one `drawImage`, and any other shape draws itself:
 * Chrome fills small vector shapes faster than it copies bitmaps (`bun run bench`). Behaviors' `under` hooks (trails) draw here too. `fillStyle` and the
 * blend are written only when they change.
 */
export const canvas2d: Renderer = (canvas) => createPainter(canvas);

/** Draw static vector shapes as cached bitmaps. Designed for comparing renderer costs. */
export const cached2d: Renderer = (canvas) => createPainter(canvas, atlasCell, atlasUsage);

function createPainter(
  canvas: HTMLCanvasElement,
  cache?: typeof atlasCell,
  usage?: typeof atlasUsage
): Painter | undefined {
  const context = canvas.getContext("2d");
  if (!context) {
    return undefined;
  }
  let drawCalls = 0;
  let filter = "none";
  let fill = "";
  let blend: GlobalCompositeOperation = "source-over";
  return {
    limit: LIMIT,
    get drawCalls() {
      return drawCalls;
    },
    get atlasUsage() {
      return usage?.() ?? 0;
    },
    begin() {
      drawCalls = 0;
      context.filter = filter = "none";
      context.setTransform(1, 0, 0, 1, 0, 0);
      context.clearRect(0, 0, canvas.width, canvas.height);
      context.globalCompositeOperation = blend = "source-over";
      fill = "";
    },
    draw(p, look, a, b, c, d, x, y, ratio) {
      const blur = Math.max(0, look.blur ?? 0);
      const brightness = Math.max(0, look.brightness ?? 1);
      const temperature = look.temperature ?? 0;
      const next =
        blur === 0 && brightness === 1 && temperature === 0
          ? "none"
          : `blur(${blur * ratio}px) brightness(${brightness}) sepia(${Math.min(1, Math.abs(temperature))}) hue-rotate(${temperature < 0 ? 180 : 0}deg)`;
      if (next !== filter) {
        context.filter = filter = next;
      }
      context.globalAlpha = Math.min(1, look.alpha);
      if (look.blend !== blend) {
        ({ blend } = look);
        context.globalCompositeOperation = blend;
      }
      for (const behavior of p.behaviors) {
        if (behavior.under) {
          context.setTransform(1, 0, 0, 1, 0, 0);
          behavior.under(context, p, look, ratio);
          drawCalls++;
          fill = "";
        }
      }
      context.setTransform(a, b, c, d, x, y);
      const { shape, w } = p;
      const drawn = w * p.scale * look.scale * ratio;
      const cell = shape.picture?.(p, look.color, drawn) ?? cache?.(shape, look.color, drawn);
      if (cell) {
        // A picture keeps its own shape unless the shape sets an `aspect`.
        const h = shape.aspect === undefined && !cell.padY ? (w * cell.height) / cell.width : p.h;
        const padX = w * cell.padX;
        const padY = h * cell.padY;
        drawCalls++;
        context.drawImage(
          cell.source,
          cell.x,
          cell.y,
          cell.width,
          cell.height,
          -w / 2 - padX,
          -h / 2 - padY,
          w + padX * 2,
          h + padY * 2
        );
        return;
      }
      if (look.color !== fill) {
        context.fillStyle = fill = look.color;
      }
      // A shape that paints in other colors (a two-tone path) puts `fillStyle` back when it is done.
      if (shape.draw) {
        drawCalls++;
        shape.draw(context, p);
      }
    },
    end() {
      if (filter !== "none") {
        context.filter = filter = "none";
      }
      context.globalAlpha = 1;
      context.globalCompositeOperation = "source-over";
    },
  };
}
