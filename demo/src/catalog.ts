import { COLORS, type Preset, type StreamPreset } from "particle-burst";

import sizes from "./sizes.json";

export type Category = "Celebrate" | "Reactions" | "Ambient" | "Streams";

export type Entry = {
  name: string;
  /** The export name, as a user imports it. */
  id: string;
  preset: Preset | StreamPreset;
  /** A stream runs until it ends or is stopped and returns a handle; a burst returns a promise. */
  stream: boolean;
  category: Category;
  title: string;
  blurb: string;
  /** What the list row shows: color dots, or the preset's emoji. */
  colors: readonly string[];
  glyph?: string;
  /** Minified and gzipped, engine included, from `bun run size`. */
  gzip: number | undefined;
  /** Starts at the page's edges, whatever `from` is. */
  edges: boolean;
};

/**
 * The demo's words for each preset. The list of presets itself comes from the files in
 * `src/presets`, so a new preset shows up here on its own and fails loudly until it has a row.
 */
const META: Record<string, { category: Category; title: string; blurb: string; glyph?: string; edges?: boolean }> = {
  confetti: { category: "Celebrate", title: "Confetti", blurb: "The classic paper burst: strips and dots that flip and sway as they fall." },
  realistic: { category: "Celebrate", title: "Realistic", blurb: "Five layers in one shot, so it looks like a real party popper." },
  cannons: { category: "Celebrate", title: "Cannons", blurb: "Two cannons fire from the bottom corners toward the middle.", edges: true },
  fireworks: { category: "Celebrate", title: "Fireworks", blurb: "Six shells rise on trails and burst into rings at their peak.", edges: true },
  pop: { category: "Celebrate", title: "Pop", blurb: "A small, quick reward for a button that should not take over the page." },
  streamers: { category: "Celebrate", title: "Streamers", blurb: "Long ribbons that twist slowly as they fall." },
  glitter: { category: "Celebrate", title: "Glitter", blurb: "Tiny gold and silver flakes that shimmer as they flip." },
  sides: { category: "Celebrate", title: "Sides", blurb: "A two-second stream from both edges, in your brand colors.", edges: true },
  pride: { category: "Celebrate", title: "Pride", blurb: "A rainbow stream from both edges of the page.", edges: true },
  hearts: { category: "Reactions", title: "Hearts", blurb: "A burst of hearts for a like, a favorite or a match." },
  likes: { category: "Reactions", title: "Likes", blurb: "Hearts that float up one by one, as on a live stream." },
  stars: { category: "Reactions", title: "Stars", blurb: "Gold stars for a rating, a level up or a top score." },
  sparkles: { category: "Reactions", title: "Sparkles", blurb: "Four-point sparkles that hang in the air: magic, AI, something new." },
  emoji: { category: "Reactions", title: "Emoji", blurb: "Party emoji. Swap in your own with text().", glyph: "🎉" },
  thumbs: { category: "Reactions", title: "Thumbs up", blurb: "A handful of thumbs up: approved, done, nice.", glyph: "👍" },
  money: { category: "Reactions", title: "Money", blurb: "Bills and coins for a payment, a payout or a sale.", glyph: "💸" },
  coins: { category: "Reactions", title: "Coins", blurb: "Gold coins that spin over as they fall: rewards, points, credits." },
  shockwave: { category: "Reactions", title: "Shockwave", blurb: "A fast ring that stops short and fades: an impact that lands." },
  snow: { category: "Ambient", title: "Snow", blurb: "Soft flakes drift down from the top edge for about four seconds.", edges: true },
  rain: { category: "Ambient", title: "Rain", blurb: "Streaks lean with the wind and splash on the bottom of the page.", edges: true },
  petals: { category: "Ambient", title: "Petals", blurb: "Cherry blossom petals drift down on a light wind.", edges: true },
  leaves: { category: "Ambient", title: "Leaves", blurb: "Autumn leaves tumble down from the top edge.", edges: true },
  bubbles: { category: "Ambient", title: "Bubbles", blurb: "Soap bubbles float up and wobble." },
  embers: { category: "Ambient", title: "Embers", blurb: "Hot sparks rise, cool from yellow to red and glow where they overlap." },
  comets: { category: "Celebrate", title: "Comets", blurb: "Shooting stars with long glowing tails streak in from the left.", edges: true },
  supernova: { category: "Celebrate", title: "Supernova", blurb: "A perfect ring of light that burns white to violet to blue." },
  pinata: { category: "Celebrate", title: "Piñata", blurb: "Candy bursts out and bounces on the floor, each kind with its own weight.", glyph: "🍭" },
  jackpot: { category: "Reactions", title: "Jackpot", blurb: "Coins, money bags and gems rain down and bounce.", glyph: "💰" },
  magic: { category: "Reactions", title: "Magic", blurb: "Sparkles drift up on a breeze, twinkling pink to cyan." },
  smoke: { category: "Ambient", title: "Smoke", blurb: "Soft puffs rise, swell and thin out as they curl." },
  lanterns: { category: "Ambient", title: "Lanterns", blurb: "Paper lanterns rise slowly from the bottom of the page.", edges: true },
  blackhole: { category: "Reactions", title: "Black hole", blurb: "A ring of dust spirals into the button and vanishes: delete, archive." },
  pollen: { category: "Streams", title: "Pollen", blurb: "Warm motes drift over the page and move aside from the cursor.", edges: true },
  snowfall: { category: "Streams", title: "Snowfall", blurb: "Snow that keeps falling until you press Stop.", edges: true },
  fireflies: { category: "Streams", title: "Fireflies", blurb: "Fireflies blink all over the page until you press Stop.", edges: true },
  "confetti-rain": { category: "Streams", title: "Confetti rain", blurb: "Confetti rains over the whole page for 3.5 seconds.", edges: true },
  fountain: { category: "Streams", title: "Fountain", blurb: "A jet of drops from the button for 2.5 seconds, anchored to the page." },
  sparkler: { category: "Streams", title: "Sparkler", blurb: "Glowing sparks spit from the button for 3 seconds." },
};

export const CATEGORIES: readonly Category[] = ["Celebrate", "Reactions", "Ambient", "Streams"];
const ORDER = Object.keys(META);

const modules = import.meta.glob<Record<string, Preset | StreamPreset>>("../../src/presets/*.ts", { eager: true });

export const ENTRIES: readonly Entry[] = Object.entries(modules)
  .map(([file, module]) => {
    const name = file.slice(file.lastIndexOf("/") + 1, -3);
    const [id, preset] = Object.entries(module)[0] ?? [];
    const meta = META[name];
    if (!meta || !id || !preset) throw new Error(`The demo has no catalog row for the preset "${name}" (demo/src/catalog.ts).`);
    return {
      name,
      id,
      preset,
      stream: "rate" in preset.options,
      ...meta,
      edges: meta.edges ?? false,
      colors: preset.options.colors ?? COLORS,
      gzip: (sizes as Record<string, number>)[name],
    } satisfies Entry;
  })
  // The order of META: grouped by category, the most used first.
  .sort((a, b) => ORDER.indexOf(a.name) - ORDER.indexOf(b.name));

export const formatSize = (bytes: number | undefined): string => (bytes ? `${(bytes / 1024).toFixed(1)} kB` : "—");
