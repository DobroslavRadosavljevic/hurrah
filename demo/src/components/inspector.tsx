import { ArrowCounterClockwiseIcon, LightningIcon } from "@phosphor-icons/react/ssr";
import type { ReactNode } from "react";

import type { Target } from "../app.tsx";
import { formatSize } from "../catalog.ts";
import type { Entry } from "../catalog.ts";
import { codeFor, controlsOf, shareURL, valueOf } from "../lib/controls.ts";
import type { Overrides } from "../lib/controls.ts";
import { CodeBlock } from "./code-block.tsx";
import { CopyButton } from "./copy-button.tsx";
import { Swatch } from "./preset-list.tsx";
import { SliderField } from "./slider-field.tsx";

type Props = {
  children: ReactNode;
  message: string;
  entry: Entry;
  overrides: Overrides;
  onChange: (next: Overrides) => void;
  target: Target;
  onTarget: (target: Target) => void;
  onFire: () => void;
};

const TARGETS: { value: Target; label: string }[] = [
  { value: "page", label: "Whole page" },
  { value: "stage", label: "Stage canvas" },
];

/** The selected preset: what it is, the code to copy, every setting, and where it draws. */
export function Inspector({
  entry,
  overrides,
  onChange,
  target,
  onTarget,
  onFire,
  children,
  message,
}: Props) {
  const palette = overrides.colors ?? entry.colors.slice(0, 8);
  const changed = Object.keys(overrides).length > 0;
  return (
    <aside className="inspector" aria-label={`${entry.title} settings`}>
      <div className="inspector-scroll">
        <header className="inspector-head">
          <Swatch entry={entry} />
          <h1>{entry.title}</h1>
          <span className="chip">{entry.category}</span>
        </header>
        <p className="muted blurb">{entry.blurb}</p>
        <dl className="facts">
          <div>
            <dt>Size</dt>
            <dd>{formatSize(entry.gzip)} gzip</dd>
          </div>
          <div>
            <dt>Pulls in</dt>
            <dd>Engine + preset</dd>
          </div>
        </dl>

        <section className="panel-section">
          <div className="section-head">
            <h2>Code</h2>
            <div className="tool-row">
              <CopyButton text={shareURL(location.href, entry, overrides)} label="Link" />
              <CopyButton text={codeFor(entry, overrides)} />
            </div>
          </div>
          <CodeBlock code={codeFor(entry, overrides)} />
        </section>

        <section className="panel-section">
          <div className="section-head">
            <h2>Draw into</h2>
          </div>
          <fieldset className="segmented" aria-label="Draw into">
            {TARGETS.map((option) => (
              <button
                key={option.value}
                type="button"
                aria-pressed={target === option.value}
                onClick={() => {
                  onTarget(option.value);
                }}
              >
                {option.label}
              </button>
            ))}
          </fieldset>
          {children ?? (
            <p className="tool-hint muted">Choose Stage canvas to pause, debug, or export.</p>
          )}
        </section>

        <section className="panel-section">
          <div className="section-head">
            <h2>Settings</h2>
            <button
              type="button"
              className="ghost-button"
              disabled={!changed}
              onClick={() => {
                onChange({});
              }}
            >
              <ArrowCounterClockwiseIcon size={14} weight="bold" />
              Reset all
            </button>
          </div>
          <div className="fields">
            <div>
              <div className="section-head">
                <h2>Colors</h2>
                <button
                  className="ghost-button"
                  type="button"
                  disabled={!overrides.colors}
                  onClick={() => {
                    const next = { ...overrides };
                    Reflect.deleteProperty(next, "colors");
                    onChange(next);
                  }}
                >
                  Reset colors
                </button>
              </div>
              <div className="palette">
                {palette.map((color, i) => (
                  <input
                    key={i}
                    type="color"
                    value={color.slice(0, 7)}
                    aria-label={`Color ${i + 1}`}
                    onChange={(event) => {
                      const colors = [...palette];
                      colors[i] = event.currentTarget.value + color.slice(7);
                      onChange({ ...overrides, colors });
                    }}
                  />
                ))}
                <button
                  className="ghost-button"
                  disabled={palette.length >= 8}
                  type="button"
                  aria-label="Add color"
                  onClick={() => onChange({ ...overrides, colors: [...palette, "#7900ff"] })}
                >
                  +
                </button>
                <button
                  className="ghost-button"
                  disabled={palette.length <= 1}
                  type="button"
                  aria-label="Remove last color"
                  onClick={() => onChange({ ...overrides, colors: palette.slice(0, -1) })}
                >
                  −
                </button>
              </div>
            </div>
            <label className="seed">
              Random seed
              <input
                type="text"
                inputMode="numeric"
                placeholder="Auto"
                value={overrides.seed ?? ""}
                maxLength={9}
                onChange={(event) => {
                  const { value } = event.currentTarget;
                  if (!/^\d{0,9}$/u.test(value)) {
                    return;
                  }
                  const next = { ...overrides };
                  if (value === "") {
                    Reflect.deleteProperty(next, "seed");
                  } else {
                    next.seed = Number(value);
                  }
                  onChange(next);
                }}
              />
            </label>
            {controlsOf(entry).map((control) => (
              <SliderField
                key={control.key}
                control={control}
                value={valueOf(entry, overrides, control.key)}
                changed={overrides[control.key] !== undefined}
                onChange={(value) => {
                  onChange({ ...overrides, [control.key]: value });
                }}
                onReset={() => {
                  const rest = { ...overrides };
                  // A fresh copy, so deleting from it never touches the parent's state.
                  Reflect.deleteProperty(rest, control.key);
                  onChange(rest);
                }}
              />
            ))}
          </div>
        </section>
      </div>
      <footer className="inspector-foot">
        {message && <p role="alert">{message}</p>}
        <button type="button" className="primary-button fire" onClick={onFire}>
          <LightningIcon size={16} weight="fill" />
          Fire {entry.title}
          <kbd>Space</kbd>
        </button>
      </footer>
    </aside>
  );
}
