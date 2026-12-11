import { ArrowCounterClockwiseIcon, LightningIcon } from "@phosphor-icons/react/ssr";

import type { Target } from "../app.tsx";
import { formatSize } from "../catalog.ts";
import type { Entry } from "../catalog.ts";
import { codeFor, controlsOf, valueOf } from "../lib/controls.ts";
import type { Overrides } from "../lib/controls.ts";
import { CodeBlock } from "./code-block.tsx";
import { CopyButton } from "./copy-button.tsx";
import { Swatch } from "./preset-list.tsx";
import { SliderField } from "./slider-field.tsx";

type Props = {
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
export function Inspector({ entry, overrides, onChange, target, onTarget, onFire }: Props) {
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
            <CopyButton text={codeFor(entry, overrides)} />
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
        <button type="button" className="primary-button fire" onClick={onFire}>
          <LightningIcon size={16} weight="fill" />
          Fire {entry.title}
          <kbd>Space</kbd>
        </button>
      </footer>
    </aside>
  );
}
