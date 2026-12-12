import { DEFAULTS } from "hurrah";

import type { Entry } from "../catalog.ts";

export type NumberKey = keyof typeof DEFAULTS;
export type Overrides = Partial<Record<NumberKey, number>> & { colors?: string[]; seed?: number };

export type Control = {
  key: NumberKey;
  label: string;
  min: number;
  max: number;
  step: number;
  unit?: string;
  hint: string;
  /** Shown for bursts only, or for streams only. */
  only?: "burst" | "stream";
};

/** The sliders of the inspector, in the order a person tunes a burst. */
const CONTROLS: readonly Control[] = [
  {
    key: "count",
    label: "Count",
    min: 1,
    max: 400,
    step: 1,
    hint: "How many particles",
    only: "burst",
  },
  {
    key: "rate",
    label: "Rate",
    min: 1,
    max: 300,
    step: 1,
    unit: "/s",
    hint: "Particles a second",
    only: "stream",
  },
  {
    key: "angle",
    label: "Angle",
    min: -180,
    max: 180,
    step: 1,
    unit: "°",
    hint: "90 is up, 0 is right",
  },
  {
    key: "spread",
    label: "Spread",
    min: 0,
    max: 360,
    step: 1,
    unit: "°",
    hint: "Width of the fan",
  },
  { key: "speed", label: "Speed", min: 0.05, max: 3, step: 0.05, unit: "×", hint: "Start speed" },
  { key: "scale", label: "Scale", min: 0.2, max: 3, step: 0.05, unit: "×", hint: "Particle size" },
  {
    key: "gravity",
    label: "Gravity",
    min: -2,
    max: 5,
    step: 0.05,
    unit: "×",
    hint: "Negative floats up",
  },
  {
    key: "drag",
    label: "Drag",
    min: 0.8,
    max: 0.999,
    step: 0.001,
    hint: "Share of speed kept each step",
  },
  { key: "wind", label: "Wind", min: -0.1, max: 0.1, step: 0.002, hint: "Push sideways" },
  { key: "sway", label: "Sway", min: 0, max: 5, step: 0.1, unit: "×", hint: "Side to side swing" },
  { key: "flip", label: "Flip", min: 0, max: 4, step: 0.1, unit: "×", hint: "3D turn speed" },
  {
    key: "roll",
    label: "Roll",
    min: 0,
    max: 4,
    step: 0.1,
    unit: "×",
    hint: "Turn around the second axis",
  },
  { key: "spin", label: "Spin", min: 0, max: 4, step: 0.1, unit: "×", hint: "Rotation speed" },
  { key: "shade", label: "Shade", min: 0, max: 1, step: 0.05, hint: "How dark pieces turn" },
  { key: "fade", label: "Fade", min: 0, max: 5, step: 0.05, unit: "s", hint: "Fade at the end" },
  {
    key: "duration",
    label: "Duration",
    min: 300,
    max: 10_000,
    step: 100,
    unit: "ms",
    hint: "Life of the longest particle",
  },
  {
    key: "emit",
    label: "Emit",
    min: 0,
    max: 5,
    step: 0.01,
    unit: "s",
    hint: "Time over which they leave",
    only: "burst",
  },
];

/** What a slider shows: your change, else the preset's value, else the engine's default. */
export const valueOf = (entry: Entry, overrides: Overrides, key: NumberKey): number =>
  overrides[key] ??
  (typeof (entry.preset.options as Record<string, unknown>)[key] === "number"
    ? (entry.preset.options as Record<string, number>)[key]!
    : DEFAULTS[key]);

/** The sliders that apply to `entry`. */
export const controlsOf = (entry: Entry): readonly Control[] =>
  CONTROLS.filter(
    (control) => !control.only || control.only === (entry.stream ? "stream" : "burst")
  ).map((control) => {
    const value = valueOf(entry, {}, control.key);
    return { ...control, min: Math.min(value, control.min), max: Math.max(value, control.max) };
  });

/** The code a user copies: the import of this preset alone and the call with the changes made. */
export function codeFor(entry: Entry, overrides: Overrides): string {
  const parts = entry.edges ? [] : ["from: button"];
  for (const control of CONTROLS) {
    const value = overrides[control.key];
    if (value !== undefined) {
      parts.push(`${control.key}: ${value}`);
    }
  }
  const extras = {
    ...entry.example,
    ...(overrides.colors ? { colors: overrides.colors } : {}),
    ...(overrides.seed === undefined ? {} : { seed: overrides.seed }),
  };
  for (const [key, value] of Object.entries(extras)) {
    if (!(key in overrides) || key === "colors" || key === "seed") {
      parts.push(`${key}: ${JSON.stringify(value)}`);
    }
  }
  if (entry.stream && !("for" in entry.preset.options)) {
    parts.push("for: 4000");
  }
  const inline = `${entry.id}({ ${parts.join(", ")} });`;
  const call =
    parts.length === 0
      ? `${entry.id}();`
      : inline.length <= 38
        ? inline
        : `${entry.id}({\n${parts.map((part) => `  ${part},`).join("\n")}\n});`;
  const from = `"hurrah/presets/${entry.name}"`;
  // One line when it fits the inspector's code box (about 38 characters), else broken after "from".
  const head = `import { ${entry.id} } from`;
  const line = `${head} ${from};`.length <= 38 ? `${head} ${from};` : `${head}\n  ${from};`;
  return entry.stream
    ? `${line}\n\nconst ${entry.id}Stream = ${call}\nawait ${entry.id}Stream.done;`
    : `${line}\n\n${call}`;
}

/** Only allow known slider values and hex colors in shared links. */
export function readSettings(entry: Entry, query: string): Overrides {
  const params = new URLSearchParams(query);
  const settings: Overrides = {};
  for (const control of controlsOf(entry)) {
    const raw = params.get(control.key);
    if (!raw?.trim()) {
      continue;
    }
    const value = Number(raw);
    if (
      Number.isFinite(value) &&
      value >= control.min &&
      value <= control.max &&
      (control.key !== "count" || Number.isInteger(value))
    ) {
      settings[control.key] = value;
    }
  }
  const seed = params.get("seed");
  if (seed && /^\d{1,9}$/u.test(seed)) {
    settings.seed = Number(seed);
  }
  const colors = params.get("colors")?.split(",");
  if (
    colors &&
    colors.length <= 8 &&
    colors.every((color) => /^#[\da-f]{6}(?:[\da-f]{2})?$/iu.test(color))
  ) {
    settings.colors = colors;
  }
  return settings;
}

export function shareURL(page: string, entry: Entry, settings: Overrides): string {
  const result = new URL(page);
  const params = new URLSearchParams();
  for (const [key, value] of Object.entries(settings)) {
    params.set(key, String(value));
  }
  result.search = "";
  result.hash = entry.name + (params.size > 0 ? `?${params.toString()}` : "");
  return result.href;
}
