import { defineConfig } from "blume";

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
  footer: { copyright: `© ${new Date().getFullYear()} Dobroslav Radosavljevič. MIT license.` },
});
