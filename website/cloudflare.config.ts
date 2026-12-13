import { defineConfig } from "cf/config";

export default defineConfig({
  worker: {
    name: "hurrah-docs",
    compatibilityDate: "2026-11-17",
    domains: ["hurrah.dobroslav.dev"],
    workersDev: true,
    assets: {
      htmlHandling: "drop-trailing-slash",
      notFoundHandling: "404-page",
    },
  },
});
