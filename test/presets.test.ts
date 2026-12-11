import { expect, test } from "bun:test";

import { Glob } from "bun";

const folder = new URL("../src/presets/", import.meta.url).pathname;
const names = [...new Glob("*.ts").scanSync(folder)].map((file) => file.slice(0, -3)).toSorted();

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
      const result = await Bun.build({ entrypoints: [`${folder}${name}.ts`], target: "browser" });
      const code = await result.outputs[0]!.text();
      for (const other of names) {
        if (other !== name && new RegExp(`\\b(var|const|let) ${other} =`, "u").test(code)) {
          leaks.push(`${name} → ${other}`);
        }
      }
    })
  );
  expect(leaks).toEqual([]);
});
