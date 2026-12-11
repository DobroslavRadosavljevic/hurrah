import * as Cloudflare from "@alchemy.run/cloudflare";
import * as Alchemy from "alchemy";
import * as Effect from "effect/Effect";

/**
 * The docs site on Cloudflare: Blume builds static HTML into `dist/`, and a Worker serves it as
 * static assets. `htmlHandling: "drop-trailing-slash"` gives clean URLs: `/guides/bursts` serves
 * `guides/bursts/index.html`, and `/guides/bursts/` or `/guides/bursts/index.html` redirect to it.
 * Blume's own `404.html` answers unknown paths.
 * @see https://alchemy.run/cloudflare/frontend/static-site
 * @see https://developers.cloudflare.com/workers/static-assets/routing/advanced/html-handling/
 */
export default Alchemy.Stack(
  "particle-burst-docs",
  {
    providers: Cloudflare.providers(),
    state: Cloudflare.state(),
  },
  Effect.gen(function* () {
    const site = yield* Cloudflare.Website.StaticSite("Docs", {
      // A fixed name gives a clean workers.dev URL; the derived one ends in a random suffix.
      name: "particle-burst-docs",
      command: "bun run build",
      outdir: "dist",
      assets: {
        htmlHandling: "drop-trailing-slash",
        notFoundHandling: "404-page",
      },
    });
    return { url: site.url };
  }),
);
