import { defineConfig } from "tsdown";
import ApiSnapshot from "tsnapi/rolldown";

/**
 * The package build (`bun run build`, and `prepack` before every publish).
 * - Entries: the engine (`hurrah`) and one entry per preset (`hurrah/presets/<name>`). Code they
 *   share goes to chunks, so a preset import loads the engine once and no other preset; the
 *   preset test checks that a preset bundled alone holds no other preset.
 * - ESM only, `neutral` platform: it runs in browsers, and importing it on a server is safe (every
 *   call resolves at once with no `window`). No Node built-ins.
 * - Target: Baseline Widely Available browsers (Safari 16.4, Chrome 111, Firefox 114), the same
 *   floor the runtime APIs it uses (`toSorted`, `roundRect`) set. Syntax past that is lowered.
 * - Not minified: the app that installs it minifies its own bundle, and readable code with source
 *   maps is easier to debug. `bun run size` reports the minified, gzipped size a user ships.
 * - Declarations come from Oxc, fast, because `tsconfig.build.json` sets `isolatedDeclarations`.
 * - `exports` in package.json is written from the build output: commit the result.
 * - Every build checks the package: publint (package.json against the files), Are the Types Wrong
 *   (types resolve under ESM), and an API snapshot (`__snapshots__/tsnapi/`). A change to the
 *   public API fails the build once and shows the diff; `bun run build:update-api` accepts an
 *   additive change and refuses a breaking one unless `TSNAPI_ALLOW_BREAKING=1` is set.
 * @see https://tsdown.dev/options/package-exports
 * @see https://tsdown.dev/options/lint
 * @see https://github.com/made-in-common/tsnapi
 */
export default defineConfig({
  entry: {
    physics: "src/physics.ts",
    interaction: "src/interaction.ts",
    easing: "src/easing.ts",
    webgl: "src/webgl.ts",
    gpu: "src/gpu.ts",
    debug: "src/debug.ts",
    export: "src/export.ts",
    react: "src/react.ts",
    assets: "src/assets.ts",
    spawners: "src/spawners.ts",
    transformations: "src/transformations.ts",
    scene: "src/scene.ts",
    index: "src/index.ts",
    "presets/*": "src/presets/*.ts",
  },
  format: "esm",
  platform: "neutral",
  target: "baseline-widely-available",
  sourcemap: true,
  // Shared code in its own folder, so `dist/` lists the engine and the presets, nothing else.
  outputOptions: { chunkFileNames: "chunks/[name]-[hash].js" },
  dts: true,
  tsconfig: "tsconfig.build.json",
  exports: {
    customExports(exports) {
      exports["./package.json"] = "./package.json";
      return exports;
    },
  },
  publint: { level: "suggestion" },
  attw: { profile: "esm-only", level: "error" },
  failOnWarn: true,
  plugins: [ApiSnapshot()],
});
