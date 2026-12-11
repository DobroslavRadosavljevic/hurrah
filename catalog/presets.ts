export type Category = "Celebrate" | "Reactions" | "Ambient" | "Streams";

export const CATEGORIES: readonly Category[] = ["Celebrate", "Reactions", "Ambient", "Streams"];

/**
 * The words for each preset, shared by the local demo and the docs site (never shipped: the
 * package's `files` is `dist` only). The list of presets itself comes from the files in
 * `src/presets`, so a new preset shows up here on its own and fails loudly until it has a row.
 */
export const PRESETS: Record<
  string,
  {
    category: Category;
    title: string;
    blurb: string;
    /** An emoji the list shows in place of color dots. */
    glyph?: string;
    /** It starts at the page's edges or across it, and ignores `from`. */
    edges?: boolean;
    /** Options the demo and the docs pass when they fire it: what it needs to show (a logo). */
    example?: Record<string, unknown>;
  }
> = {
  confetti: {
    category: "Celebrate",
    title: "Confetti",
    blurb: "The classic paper burst: strips and dots that flip and sway as they fall.",
  },
  realistic: {
    category: "Celebrate",
    title: "Realistic",
    blurb: "Five layers in one shot, so it looks like a real party popper.",
  },
  cannons: {
    category: "Celebrate",
    title: "Cannons",
    blurb: "Two cannons fire from the bottom corners toward the middle.",
    edges: true,
  },
  fireworks: {
    category: "Celebrate",
    title: "Fireworks",
    blurb: "Six shells rise on trails and burst into rings at their peak.",
    edges: true,
  },
  pop: {
    category: "Celebrate",
    title: "Pop",
    blurb: "A small, quick reward for a button that should not take over the page.",
  },
  streamers: {
    category: "Celebrate",
    title: "Streamers",
    blurb: "Paper streamers that trail, sag and twist as they fall.",
  },
  spell: {
    category: "Celebrate",
    title: "Spell",
    blurb: "Confetti flies out, spells your words one by one, then bursts apart.",
    example: { words: ["HELLO", "WORLD"] },
  },
  pile: {
    category: "Celebrate",
    title: "Pile",
    blurb: "Confetti falls on the cards you name, piles up and slides off their edges.",
    edges: true,
    example: { on: ".scene-card, .gallery-card" },
  },
  glitter: {
    category: "Celebrate",
    title: "Glitter",
    blurb: "Tiny gold and silver flakes that shimmer as they flip.",
  },
  sides: {
    category: "Celebrate",
    title: "Sides",
    blurb: "A two-second stream from both edges, in your brand colors.",
    edges: true,
  },
  pride: {
    category: "Celebrate",
    title: "Pride",
    blurb: "A rainbow stream from both edges of the page.",
    edges: true,
  },
  hearts: {
    category: "Reactions",
    title: "Hearts",
    blurb: "A burst of hearts for a like, a favorite or a match.",
  },
  likes: {
    category: "Reactions",
    title: "Likes",
    blurb: "Hearts that float up one by one, as on a live stream.",
  },
  stars: {
    category: "Reactions",
    title: "Stars",
    blurb: "Gold stars for a rating, a level up or a top score.",
  },
  sparkles: {
    category: "Reactions",
    title: "Sparkles",
    blurb: "Four-point sparkles that hang in the air: magic, AI, something new.",
  },
  emoji: {
    category: "Reactions",
    title: "Emoji",
    blurb: "Party emoji. Swap in your own with text().",
    glyph: "🎉",
  },
  thumbs: {
    category: "Reactions",
    title: "Thumbs up",
    blurb: "A handful of thumbs up: approved, done, nice.",
    glyph: "👍",
  },
  money: {
    category: "Reactions",
    title: "Money",
    blurb: "Bills and coins for a payment, a payout or a sale.",
    glyph: "💸",
  },
  coins: {
    category: "Reactions",
    title: "Coins",
    blurb: "Gold coins that spin over as they fall: rewards, points, credits.",
  },
  shockwave: {
    category: "Reactions",
    title: "Shockwave",
    blurb: "A fast ring that stops short and fades: an impact that lands.",
  },
  snow: {
    category: "Ambient",
    title: "Snow",
    blurb: "Soft flakes drift down from the top edge for about four seconds.",
    edges: true,
  },
  rain: {
    category: "Ambient",
    title: "Rain",
    blurb: "Streaks lean with the wind and splash on the bottom of the page.",
    edges: true,
  },
  petals: {
    category: "Ambient",
    title: "Petals",
    blurb: "Cherry blossom petals drift down on a light wind.",
    edges: true,
  },
  leaves: {
    category: "Ambient",
    title: "Leaves",
    blurb: "Autumn leaves tumble down from the top edge.",
    edges: true,
  },
  bubbles: {
    category: "Ambient",
    title: "Bubbles",
    blurb: "Soap bubbles float up and wobble. Click one to pop it.",
  },
  embers: {
    category: "Ambient",
    title: "Embers",
    blurb: "Hot sparks rise, cool from yellow to red and glow where they overlap.",
  },
  comets: {
    category: "Celebrate",
    title: "Comets",
    blurb: "Shooting stars with long glowing tails streak in from the left.",
    edges: true,
  },
  supernova: {
    category: "Celebrate",
    title: "Supernova",
    blurb: "A perfect ring of light that burns white to violet to blue.",
  },
  logo: {
    category: "Celebrate",
    title: "Your logo",
    blurb: "Your logo thrown with confetti in your brand colors: a launch, a signup, a welcome.",
    example: { image: "/mark.png", colors: ["#ff4f73", "#ffb020", "#fff4d6"] },
  },
  balloons: {
    category: "Celebrate",
    title: "Balloons",
    blurb: "Balloons rise and sway. Click one and it pops into confetti.",
    edges: true,
  },
  parade: {
    category: "Celebrate",
    title: "Parade",
    blurb: "Ticker tape and streamers rain down and drift on gusts of wind.",
    edges: true,
  },
  breeze: {
    category: "Celebrate",
    title: "Breeze",
    blurb: "Confetti blows in from the left and tumbles across the page.",
    edges: true,
  },
  galaxy: {
    category: "Celebrate",
    title: "Galaxy",
    blurb: "Six thousand stars turn as a spiral galaxy whose arms wind up, drawn with WebGL.",
  },
  assemble: {
    category: "Celebrate",
    title: "Assemble",
    blurb: "Confetti assembles into your logo, holds it, then bursts apart.",
    example: { image: "/mark.png", colors: ["#ff4f73", "#ffb020", "#fff4d6"] },
  },
  pinata: {
    category: "Celebrate",
    title: "Piñata",
    blurb: "Candy bursts out and bounces on the floor, each kind with its own weight.",
    glyph: "🍭",
  },
  jackpot: {
    category: "Reactions",
    title: "Jackpot",
    blurb: "Coins, money bags and gems rain down and bounce.",
    glyph: "💰",
  },
  ricochet: {
    category: "Reactions",
    title: "Ricochet",
    blurb: "Glowing sparks bounce off every edge of the page and leave short trails.",
    example: { on: ".scene-card, .gallery-card" },
  },
  magic: {
    category: "Reactions",
    title: "Magic",
    blurb: "Sparkles drift up on a breeze, twinkling pink to cyan.",
  },
  smoke: {
    category: "Ambient",
    title: "Smoke",
    blurb: "Soft puffs rise, swell and thin out as they curl.",
  },
  lanterns: {
    category: "Ambient",
    title: "Lanterns",
    blurb: "Paper lanterns rise slowly from the bottom of the page.",
    edges: true,
  },
  blackhole: {
    category: "Reactions",
    title: "Black hole",
    blurb: "A ring of dust spirals into the button and vanishes: delete, archive.",
  },
  pollen: {
    category: "Streams",
    title: "Pollen",
    blurb: "Warm motes drift over the page and move aside from the cursor.",
    edges: true,
  },
  snowfall: {
    category: "Streams",
    title: "Snowfall",
    blurb: "Snow that keeps falling until you press Stop.",
    edges: true,
  },
  downpour: {
    category: "Streams",
    title: "Downpour",
    blurb: "A heavy storm of streaks that lean with gusts and splash, drawn with WebGL.",
    edges: true,
  },
  blizzard: {
    category: "Streams",
    title: "Blizzard",
    blurb: "Thousands of flakes blown by gusts, drawn with WebGL.",
    edges: true,
  },
  fireflies: {
    category: "Streams",
    title: "Fireflies",
    blurb: "Fireflies blink all over the page until you press Stop.",
    edges: true,
  },
  "confetti-rain": {
    category: "Streams",
    title: "Confetti rain",
    blurb: "Confetti rains over the whole page for 3.5 seconds.",
    edges: true,
  },
  fountain: {
    category: "Streams",
    title: "Fountain",
    blurb: "A jet of drops from the button for 2.5 seconds, anchored to the page.",
  },
  sparkler: {
    category: "Streams",
    title: "Sparkler",
    blurb: "Glowing sparks spit from the button for 3 seconds.",
  },
};
