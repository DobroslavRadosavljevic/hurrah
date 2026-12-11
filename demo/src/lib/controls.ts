import { DEFAULTS } from "hurrah";
import type { BurstOptions } from "hurrah";

import type { Entry } from "../catalog.ts";

export type NumberKey = keyof typeof DEFAULTS;
export type Overrides = Partial<Record<NumberKey, number>>;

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
export const CONTROLS: readonly Control[] = [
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
  ((entry.preset.options as Record<string, unknown>)[key] as number | undefined) ??
  DEFAULTS[key];

/** The sliders that apply to `entry`. */
export const controlsOf = (entry: Entry): readonly Control[] =>
  CONTROLS.filter(
    (control) => !control.only || control.only === (entry.stream ? "stream" : "burst")
  );

/** The options a fire sends on top of the preset's own. */
export const toOptions = (overrides: Overrides): BurstOptions => ({ ...overrides });

const format = (value: number) => String(Math.round(value * 1000) / 1000);

/** The code a user copies: the import of this preset alone and the call with the changes made. */
export function codeFor(entry: Entry, overrides: Overrides): string {
  const parts = entry.edges ? [] : ["from: button"];
  for (const control of CONTROLS) {
    const value = overrides[control.key];
    if (value !== undefined) {
      parts.push(`${control.key}: ${format(value)}`);
    }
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
    ? `${line}\n\nconst ${entry.id}Stream = ${call}\n${entry.id}Stream.stop();`
    : `${line}\n\n${call}`;
}
