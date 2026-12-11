/**
 * Prints what a user ships, raw, gzip and brotli: the whole package, and an app that imports only
 * `burst` (the shapes it does not import are tree-shaken away, as `sideEffects: false` allows).
 */
import { brotliCompressSync, gzipSync } from "node:zlib";

const kb = (bytes: number) => `${(bytes / 1024).toFixed(2)} kB`;
const report = (label: string, code: Uint8Array) => {
  console.log(
    `${label.padEnd(22)} ${kb(code.length)} raw  ${kb(gzipSync(code, { level: 9 }).length)} gzip  ${kb(brotliCompressSync(code).length)} brotli`,
  );
};

const bundle = async (source: string) => {
  const result = await Bun.build({
    entrypoints: ["entry.ts"],
    files: { "entry.ts": source },
    target: "browser",
    format: "esm",
    minify: true,
  });
  if (!result.success) throw new Error(`Could not bundle: ${source}`);
  return new Uint8Array(await result.outputs[0]!.arrayBuffer());
};

const dist = new URL("../dist/index.js", import.meta.url).pathname;
report("everything", await bundle(`export * from "${dist}";`));
report("burst() only", await bundle(`import { burst } from "${dist}"; burst();`));
report("burst() + text()", await bundle(`import { burst, text } from "${dist}"; burst({ shapes: [text("🎉")] });`));
