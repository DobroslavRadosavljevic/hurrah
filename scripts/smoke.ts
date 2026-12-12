/**
 * Tests the package as a user gets it, before a release (`bun run smoke`):
 * 1. Build, then `npm pack` with scripts off (the build's own log would land in its JSON), and
 *    check it ships only `dist/` and the package files.
 * 2. Install the tarball into an empty project in a temporary folder.
 * 3. Import every subpath of `exports`, check each preset exports one function, and call `burst()`
 *    and a preset: with no `window` they must resolve at once (server-safe).
 * About 5 s; stops at 90 s.
 */
import { copyFileSync, mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";

setTimeout(() => {
  console.error("smoke: over 90s, stopped.");
  process.exit(1);
}, 90_000).unref();

const root = path.join(import.meta.dirname, "..");
const run = (command: string[], cwd: string) => {
  const out = Bun.spawnSync(command, { cwd, stderr: "pipe", stdout: "pipe" });
  if (out.exitCode !== 0) {
    throw new Error(`${command.join(" ")} failed in ${cwd}:\n${out.stderr.toString()}`);
  }
  return out.stdout.toString();
};

const folder = mkdtempSync(path.join(tmpdir(), "hurrah-smoke-"));
try {
  run(["bun", "run", "build"], root);
  const [packed] = JSON.parse(
    run(["npm", "pack", "--json", "--ignore-scripts", "--pack-destination", folder], root)
  ) as {
    filename: string;
    files: { path: string }[];
    size: number;
  }[];
  if (!packed) {
    throw new Error("npm pack gave no tarball.");
  }
  const stray = packed.files.filter(
    (file) => !/^(dist\/|package\.json$|README\.md$|LICENSE$|CHANGELOG\.md$)/u.test(file.path)
  );
  if (stray.length > 0) {
    throw new Error(
      `The tarball ships files it should not: ${stray.map((file) => file.path).join(", ")}`
    );
  }
  console.log(
    `packed ${packed.filename}: ${packed.files.length} files, ${(packed.size / 1024).toFixed(1)} kB`
  );

  await Bun.write(
    path.join(folder, "package.json"),
    JSON.stringify({ name: "smoke", private: true, type: "module" })
  );
  run(["bun", "add", path.join(folder, packed.filename)], folder);

  const manifest = (await Bun.file(
    path.join(folder, "node_modules/hurrah/package.json")
  ).json()) as {
    exports: Record<string, unknown>;
  };
  const subpaths = Object.keys(manifest.exports).filter((key) => key !== "./package.json");
  const probe = `
    const subpaths = ${JSON.stringify(subpaths)};
    const problems = [];
    for (const subpath of subpaths) {
      const name = subpath === "." ? "hurrah" : "hurrah/" + subpath.slice(2);
      const module = await import(name);
      if (subpath === ".") {
        if (typeof module.burst !== "function") problems.push(name + ": no burst()");
        await module.burst();
        continue;
      }
      if (!subpath.startsWith("./presets/")) {
        if (Object.keys(module).length === 0) problems.push(name + ": empty entry");
        continue;
      }
      const values = Object.values(module);
      if (values.length !== 1 || typeof values[0] !== "function") problems.push(name + ": not one preset");
      else if (!("rate" in values[0].options)) await values[0]();
    }
    console.log(JSON.stringify({ imported: subpaths.length, problems }));
  `;
  await Bun.write(path.join(folder, "probe.mjs"), probe);
  const result = JSON.parse(run(["bun", "probe.mjs"], folder)) as {
    imported: number;
    problems: string[];
  };
  if (result.problems.length > 0) {
    throw new Error(`Smoke test failed:\n${result.problems.join("\n")}`);
  }
  // Publish exactly the archive that passed the import checks.
  const destination = process.env.HURRAH_TARBALL;
  if (destination) {
    copyFileSync(path.join(folder, packed.filename), destination);
  }
  console.log(
    `imported ${result.imported} subpaths from the installed tarball; burst() and presets resolve on a server.`
  );
} finally {
  rmSync(folder, { recursive: true, force: true });
}
