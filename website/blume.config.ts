import { defineConfig } from "blume";
import { fileURLToPath } from "node:url";

/** The library's source, one folder up. */
const source = fileURLToPath(new URL("../src/", import.meta.url));

export default defineConfig({
  title: "particle-burst",
  description: "A small particle engine for the web: confetti, fireworks, snow, or any particle you define. No dependencies.",
  logo: { image: "/mark.png", text: "particle-burst" },
  github: { owner: "DobroslavRadosavljevic", repo: "particle-burst" },
  theme: {
    accent: { light: "#e8395f", dark: "#ff6b88" },
    // Warm neutrals, never pure white or black.
    background: { light: "#faf8f5", dark: "#121110" },
    radius: "md",
    mode: "system",
    fonts: { display: "geist", body: "geist", mono: "geist-mono" },
  },
  // The Cloudflare Worker from alchemy.run.ts. Sitemap, RSS, OG images and llms.txt need it.
  deployment: { site: "https://particle-burst-docs.dobroslav-radosavljevic.workers.dev" },
  /**
   * The docs import the library's source, not an installed copy: `file:..` copied the repo into
   * node_modules at install time, so the docs missed every engine change until a reinstall. The
   * aliases mirror the package's `exports` (`particle-burst` and `particle-burst/presets/<name>`),
   * so the pages import exactly what a user writes, as the local demo does.
   */
  integrations: [
    {
      name: "particle-burst-source",
      hooks: {
        "astro:config:setup": ({ updateConfig }) => {
          updateConfig({
            vite: {
              resolve: {
                alias: [
                  { find: /^particle-burst\/presets\/(.+)$/, replacement: `${source}presets/$1.ts` },
                  { find: /^particle-burst$/, replacement: `${source}index.ts` },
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
