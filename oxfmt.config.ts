import { defineConfig } from "oxfmt";
import ultracite from "ultracite/oxfmt";

/**
 * Ultracite's format, as published, with one change: a 100-column line, as in Gelatin UI (Ultracite
 * uses 80). The engine's physics and draw code reads as one expression a line; at 80 columns most
 * of its matrix and spawn math wraps.
 * @see https://www.ultracite.ai/docs/configuration
 */
export default defineConfig({
  ...ultracite,
  printWidth: 100,
  ignorePatterns: [
    ...(ultracite.ignorePatterns ?? []),
    "website/.blume/**",
    "website/.alchemy/**",
    "demo/src/sizes.json",
  ],
});
