import { gzipSync } from "node:zlib";

/**
 * Prints what a user ships, minified and gzipped, as a bundler would build it from `dist/`: the
 * whole package, `burst()` alone, and each preset alone. Writes the preset sizes to
 * `demo/src/sizes.json` for the demo's size labels.
 */
import { Glob } from "bun";

const root = new URL("..", import.meta.url).pathname;
const bundle = async (source: string) => {
  const result = await Bun.build({
    entrypoints: ["entry.ts"],
    files: { "entry.ts": source },
    target: "browser",
    format: "esm",
    minify: true,
  });
  if (!result.success) {
    throw new Error(`Could not bundle: ${source}\n${result.logs.map(String).join("\n")}`);
  }
  const code = new Uint8Array(await result.outputs[0]!.arrayBuffer());
  return { raw: code.length, gzip: gzipSync(code, { level: 9 }).length };
};
const kb = (bytes: number) => `${(bytes / 1024).toFixed(2)} kB`;
const line = (label: string, size: { raw: number; gzip: number }) => {
  console.log(
    `${label.padEnd(22)} ${kb(size.raw).padStart(9)} raw ${kb(size.gzip).padStart(9)} gzip`
  );
};

line("everything", await bundle(`export * from "${root}dist/index.js";`));
line("burst() only", await bundle(`import { burst } from "${root}dist/index.js"; burst();`));

const names = [...new Glob("*.js").scanSync(`${root}dist/presets`)]
  .map((file) => file.slice(0, -3))
  .toSorted();
const sizes: Record<string, number> = {};
await Promise.all(
  names.map(async (name) => {
    const size = await bundle(
      `import * as preset from "${root}dist/presets/${name}.js"; Object.values(preset)[0]();`
    );
    sizes[name] = size.gzip;
  })
);
for (const name of names) {
  console.log(`presets/${name}`.padEnd(22), `${kb(sizes[name]!).padStart(19)} gzip`);
}
await Bun.write(`${root}demo/src/sizes.json`, `${JSON.stringify(sizes, null, 2)}\n`);
