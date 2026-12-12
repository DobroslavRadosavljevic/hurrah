import { expect, test } from "bun:test";

import { Glob } from "bun";

import { PRESETS } from "../catalog/presets.ts";
import manifest from "../package.json" with { type: "json" };

const folder = new URL("../src/presets/", import.meta.url).pathname;
const names = [...new Glob("*.ts").scanSync(folder)].map((file) => file.slice(0, -3)).toSorted();

test("the gallery lists every preset shipped by the package", () => {
  const paths = Object.keys(manifest.exports).filter((path) => path.startsWith("./presets/"));
  expect(paths.toSorted()).toEqual(names.map((name) => `./presets/${name}`));
  expect(Object.keys(PRESETS).toSorted()).toEqual(names);
});

test("every preset file exports one preset of its own name", async () => {
  const modules = await Promise.all(
    names.map(async (name) => (await import(`${folder}${name}.ts`)) as Record<string, unknown>)
  );
  for (const [index, name] of names.entries()) {
    const module = modules[index]!;
    const camel = name.replaceAll(/-(\w)/gu, (_, letter: string) => letter.toUpperCase());
    expect(Object.keys(module)).toEqual([camel]);
    const preset = module[camel] as { options?: unknown };
    expect(typeof preset).toBe("function");
    expect(typeof preset.options).toBe("object");
  }
});

test("a preset bundled alone holds no other preset", async () => {
  const leaks: string[] = [];
  await Promise.all(
    names.map(async (name) => {
      const result = await Bun.build({
        entrypoints: [`${folder}${name}.ts`],
        target: "browser",
        metafile: true,
      });
      const presets = Object.keys(result.metafile!.inputs).flatMap((file) => {
        const match = /(?:^|\/)src\/presets\/([^/]+)\.ts$/u.exec(file.replaceAll("\\", "/"));
        return match ? [match[1]!] : [];
      });
      expect(presets).toContain(name);
      for (const other of presets) {
        if (other !== name) {
          leaks.push(`${name} → ${other}`);
        }
      }
    })
  );
  expect(leaks).toEqual([]);
});

test("every preset resolves at once on a server, with no window", async () => {
  expect(typeof window).toBe("undefined");
  const modules = await Promise.all(
    names.map(async (name) => (await import(`${folder}${name}.ts`)) as Record<string, unknown>)
  );
  const fired = modules.map(async (module) => {
    const preset = Object.values(module)[0] as ((options?: object) => unknown) & {
      options: object;
    };
    const result = preset();
    // A stream preset returns its stream; its `done` settles at once with nothing to draw.
    await ("rate" in preset.options ? (result as { done: Promise<void> }).done : result);
  });
  await Promise.all(fired);
});
