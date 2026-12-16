import { fileURLToPath } from "node:url";

import { defineConfig } from "blume";

/** The library's source, one folder up. */
const source = fileURLToPath(new URL("../src/", import.meta.url));

export default defineConfig({
  title: "hurrah",
  description:
    "Build particle effects for the web with hurrah. Explore live examples, ready-made presets, and the complete API.",
  logo: { image: "/hurrah.svg", text: "hurrah" },
  github: { owner: "DobroslavRadosavljevic", repo: "hurrah", dir: "website" },
  navigation: {
    actions: [{ label: "GitHub", href: "https://github.com/DobroslavRadosavljevic/hurrah" }],
  },
  theme: {
    // Black and white: the accent is ink, the backgrounds neutral grays.
    accent: { light: "#171717", dark: "#ededed" },
    background: { light: "#fafafa", dark: "#111111" },
    radius: "md",
    mode: "system",
    fonts: { display: "geist", body: "geist", mono: "geist-mono" },
  },
  // Use the public domain for canonical links, the sitemap, RSS and social previews.
  deployment: { site: "https://hurrah.dobroslav.dev" },
  /**
   * The docs import the library's source, not an installed copy: `file:..` copied the repo into
   * node_modules at install time, so the docs missed every engine change until a reinstall. The
   * aliases mirror the package's `exports` (`hurrah` and `hurrah/presets/<name>`),
   * so the pages import exactly what a user writes, as the local demo does.
   */
  integrations: [
    {
      name: "hurrah-source",
      hooks: {
        "astro:config:setup": ({ injectScript, updateConfig }) => {
          const headerCss = fileURLToPath(new URL("./header.css", import.meta.url));
          injectScript("page-ssr", `import ${JSON.stringify(headerCss)};`);
          updateConfig({
            vite: {
              resolve: {
                alias: [
                  { find: /^hurrah\/presets\/(.+)$/u, replacement: `${source}presets/$1.ts` },
                  { find: /^hurrah$/u, replacement: `${source}index.ts` },
                ],
              },
              server: { fs: { allow: [fileURLToPath(new URL("..", import.meta.url))] } },
            },
          });
        },
      },
    },
  ],
  footer: { copyright: `© ${new Date().getFullYear()} Dobroslav Radosavljevič. MIT license.` },
});
