/**
 * Builds `dist/index.js` (one minified ES module) and `dist/index.d.ts` (TypeScript's own
 * declarations). Bun's bundler is the minifier, so the package needs no bundler dependency.
 */
import { rmSync } from "node:fs";

const started = performance.now();
rmSync("dist", { recursive: true, force: true });
const result = await Bun.build({
  entrypoints: ["src/index.ts"],
  outdir: "dist",
  target: "browser",
  format: "esm",
  minify: true,
  sourcemap: "linked",
});
if (!result.success) {
  for (const log of result.logs) console.error(log);
  throw new Error("The bundle failed; see the logs above.");
}
const types = Bun.spawnSync(["bun", "x", "tsc", "-p", "tsconfig.build.json"], { stdout: "inherit", stderr: "inherit" });
if (types.exitCode !== 0) throw new Error(`Declarations failed (tsc exit ${String(types.exitCode)}).`);
console.log(`built dist/ in ${Math.round(performance.now() - started)}ms`);
