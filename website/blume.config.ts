import { fileURLToPath } from "node:url";

import { defineConfig } from "blume";

/** The library's source, one folder up. */
const source = fileURLToPath(new URL("../src/", import.meta.url));

export default defineConfig({
  title: "hurrah",
  description:
    "A small particle engine for the web: confetti, fireworks, snow, or any particle you define. No dependencies.",
  logo: { image: { light: "/mark.png", dark: "/mark-dark.png", alt: "" }, text: "hurrah" },
  github: { owner: "DobroslavRadosavljevic", repo: "hurrah" },
  theme: {
    // Black and white: the accent is ink, the backgrounds neutral grays.
    accent: { light: "#171717", dark: "#ededed" },
    background: { light: "#fafafa", dark: "#111111" },
    radius: "md",
    mode: "system",
    fonts: { display: "geist", body: "geist", mono: "geist-mono" },
  },
  // The Cloudflare Worker from alchemy.run.ts. Sitemap, RSS, OG images and llms.txt need it.
  deployment: { site: "https://hurrah-docs.dobroslav-radosavljevic.workers.dev" },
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
        "astro:config:setup": ({ updateConfig }) => {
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
