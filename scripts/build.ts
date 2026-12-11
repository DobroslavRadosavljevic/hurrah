/**
 * Builds `dist/index.js` and one `dist/presets/<name>.js` per preset (minified ES modules), with
 * the code they share in `dist/chunks/`, so a preset import loads the engine once and no other
 * preset. Then TypeScript's own declarations. Bun's bundler is the minifier, so the package needs
 * no bundler dependency.
 */
import { rmSync } from "node:fs";

import { Glob } from "bun";

const started = performance.now();
rmSync("dist", { recursive: true, force: true });
const result = await Bun.build({
  entrypoints: ["src/index.ts", ...new Glob("src/presets/*.ts").scanSync(".")],
  outdir: "dist",
  root: "src",
  splitting: true,
  naming: { entry: "[dir]/[name].[ext]", chunk: "chunks/[hash].[ext]" },
  target: "browser",
  format: "esm",
  minify: true,
  sourcemap: "linked",
});
if (!result.success) {
  for (const log of result.logs) {
    console.error(log);
  }
  throw new Error("The bundle failed; see the logs above.");
}
const types = Bun.spawnSync(["bun", "x", "tsrs", "-p", "tsconfig.build.json"], {
  stdout: "inherit",
  stderr: "inherit",
});
if (types.exitCode !== 0) {
  throw new Error(`Declarations failed (tsrs exit ${String(types.exitCode)}).`);
}
console.log(`built dist/ in ${Math.round(performance.now() - started)}ms`);
