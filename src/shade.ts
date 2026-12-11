import { toRgba } from "./colors.ts";

/** How many light levels a tumbling particle has: enough that no step shows, few enough to cache. */
export const LEVELS = 6;

/** Each color's darker steps (keyed by depth and color), darkest last, made on first use. */
const shades = new Map<string, string[]>();

/** The most colors kept: a page that makes endless new colors never grows this without end. */
const KEPT = 1024;

/**
 * RGBA of a canvas color without touching the DOM for the common forms (`#rgb`, `#rrggbb`,
 * `rgb(r g b / a)`, `rgb(r, g, b)`), else read from one pixel by `toRgba` (any other syntax).
 * Shades are made when a burst starts, inside the click: a pixel read per color there cost 1ms
 * each at 4x CPU slowdown, the hex path costs nothing.
 */
function parse(color: string): [number, number, number, number] {
  const hex = /^#([0-9a-f]{3}|[0-9a-f]{6})$/iu.exec(color)?.[1];
  if (hex) {
    const full = hex.length === 3 ? hex.replaceAll(/./gu, "$&$&") : hex;
    return [
      Number.parseInt(full.slice(0, 2), 16),
      Number.parseInt(full.slice(2, 4), 16),
      Number.parseInt(full.slice(4, 6), 16),
      1,
    ];
  }
  const rgb = /^rgba?\(\s*([\d.]+)[\s,]+([\d.]+)[\s,]+([\d.]+)(?:[\s,/]+([\d.]+))?\s*\)$/u.exec(
    color
  );
  if (rgb) {
    return [
      Number(rgb[1]),
      Number(rgb[2]),
      Number(rgb[3]),
      rgb[4] === undefined ? 1 : Number(rgb[4]),
    ];
  }
  return toRgba(color);
}

/**
 * `color` at light `level` (0 is full light, `LEVELS - 1` the darkest, `1 - depth` of the light).
 * A paper strip turned away from the viewer catches less light, so its color darkens: that is
 * what makes confetti read as paper in 3D, not as flat cards.
 */
export function shade(color: string, level: number, depth: number): string {
  if (level <= 0) {
    return color;
  }
  const key = depth + color;
  let steps = shades.get(key);
  if (!steps) {
    const [r, g, b, a] = parse(color);
    steps = Array.from({ length: LEVELS }, (_, index) => {
      const light = 1 - (depth * index) / (LEVELS - 1);
      return `rgb(${Math.round(r * light)} ${Math.round(g * light)} ${Math.round(b * light)} / ${a})`;
    });
    if (shades.size >= KEPT) {
      shades.clear();
    }
    shades.set(key, steps);
  }
  return steps[level]!;
}
