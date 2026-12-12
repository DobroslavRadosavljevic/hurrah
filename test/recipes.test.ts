import { expect, test } from "bun:test";

import { Glob } from "bun";

import { PRESETS } from "../catalog/presets.ts";
import type { Preset } from "../src/preset.ts";
import type { StreamPreset } from "../src/stream-preset.ts";

test("the gallery lists every import and can distinguish bursts from streams", async () => {
  const dir = new URL("../src/presets/", import.meta.url).pathname;
  const names = [...new Glob("*.ts").scanSync(dir)].map((file) => file.slice(0, -3)).toSorted();
  expect(Object.keys(PRESETS).toSorted()).toEqual(names);
  await Promise.all(
    names.map(async (name) => {
      const exports = (await import(`${dir}${name}.ts`)) as Record<string, Preset | StreamPreset>;
      const [effect] = Object.values(exports);
      expect("rate" in effect!.options).toBe(PRESETS[name]!.category === "Streams");
    })
  );
});
