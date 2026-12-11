import { fileURLToPath } from "node:url";

import react from "@vitejs/plugin-react";
import { defineConfig } from "vite";

const source = fileURLToPath(new URL("../src/", import.meta.url));

/**
 * The demo runs on the library's source, not on `dist/`, so an edit to the engine or a preset
 * shows at once. The aliases mirror the package's `exports`: `hurrah` and
 * `hurrah/presets/<name>`, so the demo imports exactly what a user writes.
 */
export default defineConfig({
  plugins: [react()],
  resolve: {
    alias: [
      { find: /^hurrah\/presets\/(.+)$/u, replacement: `${source}presets/$1.ts` },
      { find: /^hurrah$/u, replacement: `${source}index.ts` },
    ],
  },
  server: { port: 4321, strictPort: true, fs: { allow: [".."] } },
});
