import { COLORS } from "hurrah";
import type { Preset, StreamPreset } from "hurrah";

import { PRESETS as META } from "../../catalog/presets.ts";
import type { Category } from "../../catalog/presets.ts";
import { toRgba } from "../../src/colors.ts";
import sizes from "./sizes.json";

export { CATEGORIES } from "../../catalog/presets.ts";

export type Entry = {
  name: string;
  /** The export name, as a user imports it. */
  id: string;
  preset: Preset | StreamPreset;
  /** A stream runs until it ends or is stopped and returns a handle; a burst returns a promise. */
  stream: boolean;
  category: Category;
  title: string;
  blurb: string;
  /** What the list row shows: color dots, or the preset's emoji. */
  colors: readonly string[];
  glyph?: string;
  /** Minified and gzipped, engine included, from `bun run size`. */
  gzip: number | undefined;
  /** Starts at the page's edges, whatever `from` is. */
  edges: boolean;
  /** Options the demo passes when it fires (what it needs to show, such as a logo). */
  example?: Record<string, unknown>;
};

// Color inputs edit RGB only. Keep the preset's alpha when changing translucent pieces.
function hexColor(color: string): string {
  if (/^#[\da-f]{6}$/iu.test(color)) {
    return color;
  }
  const [r, g, b, a] = toRgba(color);
  return `#${[r, g, b, Math.round(a * 255)]
    .map((value) => value.toString(16).padStart(2, "0"))
    .join("")}`;
}

const ORDER = Object.keys(META);

const modules = import.meta.glob<Record<string, Preset | StreamPreset>>("../../src/presets/*.ts", {
  eager: true,
});

export const ENTRIES: readonly Entry[] = Object.entries(modules)
  .map(([file, module]) => {
    const name = file.slice(file.lastIndexOf("/") + 1, -3);
    const [id, preset] = Object.entries(module)[0] ?? [];
    const meta = META[name];
    if (!meta || !id || !preset) {
      throw new Error(
        `The demo has no catalog row for the preset "${name}" (demo/src/catalog.ts).`
      );
    }
    const palette = meta.example?.colors;
    const colors =
      Array.isArray(palette) && palette.every((color): color is string => typeof color === "string")
        ? palette
        : (preset.options.colors ?? COLORS);
    return {
      name,
      id,
      preset,
      stream: "rate" in preset.options,
      ...meta,
      edges: meta.edges ?? false,
      colors: colors.map(hexColor),
      gzip: (sizes as Record<string, number>)[name],
    } satisfies Entry;
  })
  // The order of META: grouped by category, the most used first.
  .toSorted((a, b) => ORDER.indexOf(a.name) - ORDER.indexOf(b.name));

export const formatSize = (bytes: number | undefined): string =>
  bytes === undefined ? "—" : `${(bytes / 1024).toFixed(1)} kB`;
