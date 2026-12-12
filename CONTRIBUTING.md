# Contributing to hurrah

## Run the playground

Use Bun to install the library and playground dependencies. From your fork or a local clone, run the following commands at the repository root.

```sh
bun install
(cd demo && bun install)
bun run demo
```

Pick a preset, change the colors or speed, then copy the code. Set a seed to replay the same random choices while you tune the effect.

## Share a preset

Have an effect in mind? Start with [a reusable preset](website/docs/04-reference/09-presets.mdx). Add one named export in [src/presets](src/presets) and a description and example in [the gallery catalog](catalog/presets.ts). Try it in the playground and check the copied snippet.

Keep shared helpers outside `src/presets/`. Use a kebab-case filename and a camelCase export, such as `star-shower.ts` and `starShower`.

## Work on the docs

```sh
(cd website && bun install)
(cd website && bun run dev)
```

The playground and docs load the library from `src/`. Edit pages in `website/docs/`, interactive examples in `website/lib/demos.ts`, and shared gallery descriptions in `catalog/presets.ts`.

## Check a change

Run these commands from the repository root.

| Command | What it covers |
| --- | --- |
| `bun test` | Engine tests |
| `bun run lint` and `bun run format:check` | Type-aware linting and formatting |
| `bun run skif` | Unused files, exports, and dependencies |
| `bun run build` | ES modules, TypeScript declarations, and package checks |
| `bun run size` | Compressed bundle sizes after a build |
| `bun run check` | Combined checks including tests, build, and sizes |
| `bun run smoke` | Install the packed library in a temporary project and exercise exports |
| `cd website && bun run validate && bun run build` | Strict link checks and static output in `website/dist/` |

With the playground running and `agent-browser` available, use `bun run api-check` for browser behavior. Use `HURRAH_BROWSER_TESTS=1 bun test` to include WebGL recovery and recording tests. Run `bun run bench` to compare renderers or `bun run trace hearts rain` to measure individual presets.

## Maintain the package

The build creates entries for the root, optional modules, and each preset. Review generated changes to `package.json` when preset files change.

Before publishing, update the version in `package.json`, then run `bun run check` and `bun run smoke`. Publishing the library and deploying the site are separate operations. The [documentation site](https://hurrah.dobroslav.dev) runs on the `hurrah-docs` Cloudflare Worker. From `website/`, preview production changes with `bun run deploy --stage prod --dry-run` and deploy with `bun run deploy --stage prod`. The domain is configured in `website/alchemy.run.ts` and `website/blume.config.ts`.
