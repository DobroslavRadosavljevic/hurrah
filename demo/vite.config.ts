import react from "@vitejs/plugin-react";
import { fileURLToPath } from "node:url";
import { defineConfig } from "vite";

const source = fileURLToPath(new URL("../src/", import.meta.url));

/**
 * The demo runs on the library's source, not on `dist/`, so an edit to the engine or a preset
 * shows at once. The aliases mirror the package's `exports`: `particle-burst` and
 * `particle-burst/presets/<name>`, so the demo imports exactly what a user writes.
 */
export default defineConfig({
  plugins: [react()],
  resolve: {
    alias: [
      { find: /^particle-burst\/presets\/(.+)$/, replacement: `${source}presets/$1.ts` },
      { find: /^particle-burst$/, replacement: `${source}index.ts` },
    ],
  },
  server: { port: 4321, strictPort: true, fs: { allow: [".."] } },
});
