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
    blurb: "Launch a mix of colorful paper strips and dots.",
  },
  realistic: {
    category: "Celebrate",
    title: "Realistic",
    blurb: "Five overlapping fans give the center a faster, denser spray.",
  },
  cannons: {
    category: "Celebrate",
    title: "Cannons",
    blurb: "Send paper up from both lower corners at once.",
    edges: true,
  },
  fireworks: {
    category: "Celebrate",
    title: "Fireworks",
    blurb: "Watch six rising points open into rings of sparks.",
    edges: true,
  },
  pop: {
    category: "Celebrate",
    title: "Pop",
    blurb: "Give a single click a brief, compact spray of paper.",
  },
  streamers: {
    category: "Celebrate",
    title: "Streamers",
    blurb: "Long ribbons curl behind the leading pieces.",
  },
  spell: {
    category: "Celebrate",
    title: "Spell",
    blurb: "Turn loose paper into a series of words before it scatters.",
    example: { words: ["HELLO", "WORLD"] },
  },
  pile: {
    category: "Celebrate",
    title: "Pile",
    blurb: "Watch paper collect on the cards and slip over their edges.",
    edges: true,
    example: { on: ".scene-card, .gallery-card" },
  },
  glitter: {
    category: "Celebrate",
    title: "Glitter",
    blurb: "Catch flashes of silver and gold as the flakes turn.",
  },
  sides: {
    category: "Celebrate",
    title: "Sides",
    blurb: "Fill the center with two colors over two seconds.",
    edges: true,
  },
  pride: {
    category: "Celebrate",
    title: "Pride",
    blurb: "Sweep rainbow stripes inward from both sides.",
    edges: true,
  },
  hearts: {
    category: "Reactions",
    title: "Hearts",
    blurb: "Mark a favorite with a fan of little hearts.",
  },
  likes: {
    category: "Reactions",
    title: "Likes",
    blurb: "Send hearts upward in a loose column.",
  },
  stars: {
    category: "Reactions",
    title: "Stars",
    blurb: "Celebrate a new score with twinkling gold stars.",
  },
  sparkles: {
    category: "Reactions",
    title: "Sparkles",
    blurb: "Four-point stars grow and shrink in place as they drift.",
  },
  emoji: {
    category: "Reactions",
    title: "Emoji",
    blurb: "Scatter party symbols in a single burst.",
    glyph: "🎉",
  },
  thumbs: {
    category: "Reactions",
    title: "Thumbs up",
    blurb: "Show approval with a cluster of thumbs-up emoji.",
    glyph: "👍",
  },
  money: {
    category: "Reactions",
    title: "Money",
    blurb: "Watch bills drift while the heavier coins drop.",
    glyph: "💸",
  },
  coins: {
    category: "Reactions",
    title: "Coins",
    blurb: "Flip gold coins into the air and watch them bounce.",
  },
  shockwave: {
    category: "Reactions",
    title: "Shockwave",
    blurb: "Send a circle outward and watch it shrink away.",
  },
  snow: {
    category: "Ambient",
    title: "Snow",
    blurb: "Let a single flurry cross the screen.",
    edges: true,
  },
  rain: {
    category: "Ambient",
    title: "Rain",
    blurb: "Thin drops fall at an angle and splash on impact.",
    edges: true,
  },
  petals: {
    category: "Ambient",
    title: "Petals",
    blurb: "A gentle breeze carries pink petals across the page.",
    edges: true,
  },
  leaves: {
    category: "Ambient",
    title: "Leaves",
    blurb: "See autumn colors twist and turn on the way down.",
    edges: true,
  },
  bubbles: {
    category: "Ambient",
    title: "Bubbles",
    blurb: "Tap a rising bubble to break it.",
  },
  embers: {
    category: "Ambient",
    title: "Embers",
    blurb: "Bright yellow flecks cool to red as they climb.",
  },
  comets: {
    category: "Celebrate",
    title: "Comets",
    blurb: "Follow the bright trails sweeping in from the left.",
    edges: true,
  },
  supernova: {
    category: "Celebrate",
    title: "Supernova",
    blurb: "A circle of sparks changes from white through violet to blue.",
  },
  logo: {
    category: "Celebrate",
    title: "Your logo",
    blurb: "Mix upright copies of a mark with colored paper.",
    example: { image: "/hurrah.svg", colors: ["#7900ff", "#ff354b", "#ffbe00", "#00d4b5"] },
  },
  balloons: {
    category: "Celebrate",
    title: "Balloons",
    blurb: "Tap a balloon to release a handful of paper.",
    edges: true,
  },
  parade: {
    category: "Celebrate",
    title: "Parade",
    blurb: "Gusts carry long ribbons through a shower of ticker tape.",
    edges: true,
  },
  breeze: {
    category: "Celebrate",
    title: "Breeze",
    blurb: "A sideways gust rolls paper across the screen.",
    edges: true,
  },
  galaxy: {
    category: "Celebrate",
    title: "Galaxy",
    blurb: "Watch 6,000 stars wind into tighter spiral arms with WebGL.",
  },
  assemble: {
    category: "Celebrate",
    title: "Assemble",
    blurb: "Gather scattered pieces into a single picture, then release them.",
    example: { image: "/hurrah.svg", colors: ["#7900ff", "#ff354b", "#ffbe00", "#00d4b5"] },
  },
  pinata: {
    category: "Celebrate",
    title: "Piñata",
    blurb: "Different kinds of candy tumble and bounce at different speeds.",
    glyph: "🍭",
  },
  jackpot: {
    category: "Reactions",
    title: "Jackpot",
    blurb: "Scatter bouncing gems, bags, and coins together.",
    glyph: "💰",
  },
  ricochet: {
    category: "Reactions",
    title: "Ricochet",
    blurb: "Follow sparks as they rebound from cards and edges.",
    example: { on: ".scene-card, .gallery-card" },
  },
  magic: {
    category: "Reactions",
    title: "Magic",
    blurb: "Points of light shift from pink to cyan as they rise.",
  },
  smoke: {
    category: "Ambient",
    title: "Smoke",
    blurb: "Watch small clouds expand and fade on the way up.",
  },
  lanterns: {
    category: "Ambient",
    title: "Lanterns",
    blurb: "Float warm lights upward from the lower edge.",
    edges: true,
  },
  blackhole: {
    category: "Reactions",
    title: "Black hole",
    blurb: "Draw a circle of dust into a shrinking spiral.",
  },
  pollen: {
    category: "Streams",
    title: "Pollen",
    blurb: "Move the pointer to part a cloud of drifting specks.",
    edges: true,
  },
  snowfall: {
    category: "Streams",
    title: "Snowfall",
    blurb: "Keep a light flurry going until you stop it.",
    edges: true,
  },
  downpour: {
    category: "Streams",
    title: "Downpour",
    blurb: "Use WebGL for dense rain with gusts and splashes.",
    edges: true,
  },
  blizzard: {
    category: "Streams",
    title: "Blizzard",
    blurb: "Send waves of wind through thousands of WebGL snowflakes.",
    edges: true,
  },
  fireflies: {
    category: "Streams",
    title: "Fireflies",
    blurb: "Keep scattered lights blinking across the page.",
    edges: true,
  },
  "confetti-rain": {
    category: "Streams",
    title: "Confetti rain",
    blurb: "Cover the page with a 3.5-second paper shower.",
    edges: true,
  },
  fountain: {
    category: "Streams",
    title: "Fountain",
    blurb: "Send a jet upward from the button for 2.5 seconds.",
  },
  sparkler: {
    category: "Streams",
    title: "Sparkler",
    blurb: "Light up the button with three seconds of sparks.",
  },
  "add-to-cart": {
    category: "Reactions",
    title: "Add to cart",
    blurb: "Send a product thumbnail on a curved path toward the cart.",
    example: { thumbnail: "/hurrah.svg" },
  },
  collect: {
    category: "Reactions",
    title: "Collect",
    blurb: "Gather scattered gold tokens into a score counter.",
  },
  reward: {
    category: "Reactions",
    title: "Reward",
    blurb: "Raise a point label through a spray of little stars.",
  },
  save: {
    category: "Reactions",
    title: "Save",
    blurb: "Draw a check mark above the button with a sparkling green stroke.",
  },
  favorite: {
    category: "Reactions",
    title: "Favorite",
    blurb: "Pop a single heart and ripple smaller hearts around it.",
  },
  unlock: {
    category: "Reactions",
    title: "Unlock",
    blurb: "Open a golden lock and scatter bright diamond sparks.",
  },
  dissolve: {
    category: "Celebrate",
    title: "Dissolve",
    blurb: "Blow a word or image away in a stream of colored grains.",
    edges: true,
  },
  rebuild: {
    category: "Celebrate",
    title: "Rebuild",
    blurb: "Gather scattered tiles to rebuild a picture or word.",
    edges: true,
  },
  shatter: {
    category: "Celebrate",
    title: "Shatter",
    blurb: "Break a rectangular pane into spinning triangular shards that bounce.",
  },
  pixelate: {
    category: "Celebrate",
    title: "Pixelate",
    blurb: "Expand a grid of square pixels and shrink it into empty space.",
    edges: true,
  },
  disintegrate: {
    category: "Celebrate",
    title: "Disintegrate",
    blurb: "Send tiny orange fragments upward as a word disintegrates.",
    edges: true,
  },
  morph: {
    category: "Celebrate",
    title: "Morph",
    blurb: "Transform one word or picture into another with the same dots.",
    edges: true,
  },
  "cursor-trail": {
    category: "Streams",
    title: "Cursor trail",
    blurb: "Move the pointer to leave a trail of shrinking stars.",
    edges: true,
  },
  magnetic: {
    category: "Reactions",
    title: "Magnetic",
    blurb: "Bend scattered beads toward the pointer as it moves nearby.",
    edges: true,
  },
  scratch: {
    category: "Streams",
    title: "Scratch",
    blurb: "Scratch a trail of silver chips loose with the pointer.",
    edges: true,
  },
  paint: {
    category: "Streams",
    title: "Paint",
    blurb: "Draw a fading ribbon of color with the pointer.",
    edges: true,
  },
  "spark-touch": {
    category: "Streams",
    title: "Spark touch",
    blurb: "Move a fingertip or pointer to sprinkle short golden sparks.",
    edges: true,
  },
  aurora: {
    category: "Streams",
    title: "Aurora",
    blurb: "Ripple a curtain of green and violet light across the upper sky.",
    edges: true,
  },
  constellation: {
    category: "Ambient",
    title: "Constellation",
    blurb: "Link drifting stars into constellations that part around the pointer.",
    edges: true,
  },
  dust: {
    category: "Streams",
    title: "Dust",
    blurb: "Let warm motes hang in the air and drift through the page.",
    edges: true,
  },
  underwater: {
    category: "Streams",
    title: "Underwater",
    blurb: "Raise blue bubbles from the floor and watch them expand.",
    edges: true,
  },
  starfield: {
    category: "Streams",
    title: "Starfield",
    blurb: "Fill the night sky with stars that brighten and dim independently.",
    edges: true,
  },
  "fireflies-swarm": {
    category: "Streams",
    title: "Fireflies swarm",
    blurb: "Watch blinking fireflies move together and scatter around your pointer.",
    edges: true,
  },
  sandstorm: {
    category: "Streams",
    title: "Sandstorm",
    blurb: "Sweep a dense cloud of ochre grains in from the left.",
    edges: true,
  },
  hail: {
    category: "Ambient",
    title: "Hail",
    blurb: "Drop ice pellets that bounce off the floor before melting.",
    edges: true,
  },
  fog: {
    category: "Streams",
    title: "Fog",
    blurb: "Drift overlapping banks of mist along the lower edge.",
    edges: true,
  },
  autumn: {
    category: "Ambient",
    title: "Autumn",
    blurb: "Blow red and gold leaves into a low carpet along the floor.",
    edges: true,
  },
  "cherry-blossom": {
    category: "Ambient",
    title: "Cherry blossom",
    blurb: "Scatter blossoms that open into individual petals as they descend.",
    edges: true,
  },
  "warp-speed": {
    category: "Celebrate",
    title: "Warp speed",
    blurb: "Accelerate outward through a tunnel of long starlight streaks.",
  },
  portal: {
    category: "Celebrate",
    title: "Portal",
    blurb: "Open a spinning turquoise portal ringed with short luminous arcs.",
  },
  wormhole: {
    category: "Celebrate",
    title: "Wormhole",
    blurb: "Draw a spiral of blue and violet particles into a narrow tunnel.",
  },
  electricity: {
    category: "Celebrate",
    title: "Electricity",
    blurb: "Connect a jagged line of flickering blue sparks across the screen.",
    edges: true,
  },
  plasma: {
    category: "Celebrate",
    title: "Plasma",
    blurb: "Stretch a violet cloud into glowing filaments that curl around your pointer.",
  },
  champagne: {
    category: "Celebrate",
    title: "Champagne",
    blurb: "Pop a cork and let golden bubbles fizz upward.",
  },
  festival: {
    category: "Celebrate",
    title: "Festival",
    blurb: "Throw curled ribbons and colorful paper into the air from below.",
    edges: true,
  },
  "gold-rush": {
    category: "Celebrate",
    title: "Gold rush",
    blurb: "Shower the entire page with bouncing gold bars and spinning coins.",
    edges: true,
  },
  "raining-stars": {
    category: "Celebrate",
    title: "Raining stars",
    blurb: "Watch a diagonal meteor shower end in tiny sparks.",
    edges: true,
  },
  typewriter: {
    category: "Celebrate",
    title: "Typewriter",
    blurb: "Type a short message one character at a time.",
    edges: true,
  },
  "particle-text": {
    category: "Celebrate",
    title: "Particle text",
    blurb: "Trace letter outlines with twinkling points of light.",
    edges: true,
  },
  countdown: {
    category: "Celebrate",
    title: "Countdown",
    blurb: "Count down from three as the dots change shape, then scatter.",
  },
  "text-reveal": {
    category: "Celebrate",
    title: "Text reveal",
    blurb: "Reveal a message from left to right with a sweep of rising dots.",
    edges: true,
  },
  marbles: {
    category: "Reactions",
    title: "Marbles",
    blurb: "Roll glossy marbles into one another and bounce them off the walls.",
  },
  domino: {
    category: "Reactions",
    title: "Domino",
    blurb: "Tip a row of tiles one after another in a traveling wave.",
    edges: true,
  },
  "coin-stack": {
    category: "Reactions",
    title: "Coin stack",
    blurb: "Build a tidy stack of flat coins one drop at a time.",
  },
  elastic: {
    category: "Reactions",
    title: "Elastic",
    blurb: "Stretch a linked chain of beads and pull it toward your pointer.",
  },
  network: {
    category: "Streams",
    title: "Network",
    blurb: "Grow a mesh of moving links that bends around the pointer.",
    edges: true,
  },
  waves: {
    category: "Ambient",
    title: "Waves",
    blurb: "Send three rows of dots rolling in waves across the screen.",
    edges: true,
  },
  orbitals: {
    category: "Celebrate",
    title: "Orbitals",
    blurb: "Trace three counter-rotating tracks around a shared center.",
  },
  swarm: {
    category: "Ambient",
    title: "Swarm",
    blurb: "Release a flock of tiny arrows that steer around one another.",
  },
  "flow-field": {
    category: "Streams",
    title: "Flow field",
    blurb: "Map changing currents with fine trails of turquoise and violet.",
    edges: true,
  },
  "double-helix": {
    category: "Ambient",
    title: "Double helix",
    blurb: "Twist two strands of dots around each other, with nearer dots growing larger.",
  },
  equalizer: {
    category: "Reactions",
    title: "Equalizer",
    blurb: "Pulse a row of colorful bars to a simulated beat. No audio input needed.",
  },
  heartbeat: {
    category: "Reactions",
    title: "Heartbeat",
    blurb: "Draw a heart in dots and give it a double beat.",
  },
  kaleidoscope: {
    category: "Celebrate",
    title: "Kaleidoscope",
    blurb: "Turn six mirrored patterns into a rotating flower.",
  },
  "pendulum-wave": {
    category: "Ambient",
    title: "Pendulum wave",
    blurb: "Watch a row of swinging beads drift out of sync and line up again.",
  },
};
