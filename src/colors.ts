/** Colors the canvas cannot parse on its own. */
const NEEDS_DOM = /var\(|mix\(|currentcolor/iu;

/**
 * Turns CSS colors into canvas colors. `var()`, `color-mix()` and `currentColor` are read on a
 * hidden span inside `host`, so a burst from a dark card gets that card's tokens. Never on `host`
 * itself: a button mid color transition would hand back its own text color. Plain colors pass
 * through untouched, with no DOM work.
 */
export function resolveColors(colors: readonly string[], host: Element): readonly string[] {
  if (!colors.some((color) => NEEDS_DOM.test(color))) {
    return colors;
  }
  const probe = host.ownerDocument.createElement("span");
  probe.hidden = true;
  (host.closest(":not(svg *)") ?? host.ownerDocument.body).append(probe);
  const style = getComputedStyle(probe);
  const out = colors.map((color) => {
    probe.style.color = color;
    return style.color;
  });
  probe.remove();
  return out;
}

/** One reused 1x1 canvas that turns any canvas color into its RGBA bytes. */
let pixel: CanvasRenderingContext2D | null | undefined;

/**
 * The RGBA of a canvas color (0-255, alpha 0-1), read by painting one pixel: it handles every
 * syntax the browser knows (hex, rgb, hsl, oklch, named) with no parser in the bundle.
 */
export function toRgba(color: string): [number, number, number, number] {
  pixel ??= document.createElement("canvas").getContext("2d", { willReadFrequently: true });
  if (!pixel) {
    return [0, 0, 0, 1];
  }
  pixel.clearRect(0, 0, 1, 1);
  pixel.fillStyle = color;
  pixel.fillRect(0, 0, 1, 1);
  const [r, g, b, a] = pixel.getImageData(0, 0, 1, 1).data;
  return [r!, g!, b!, a! / 255];
}
