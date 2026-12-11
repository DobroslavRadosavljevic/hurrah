import { ArrowCounterClockwiseIcon } from "@phosphor-icons/react/ssr";
import { useId } from "react";

import type { Control } from "../lib/controls.ts";

type Props = {
  control: Control;
  value: number;
  changed: boolean;
  onChange: (value: number) => void;
  onReset: () => void;
};

const decimals = (step: number) => (String(step).split(".")[1] ?? "").length;

/** One setting: label, value, a reset for a changed value, and the slider with its fill. */
export function SliderField({ control, value, changed, onChange, onReset }: Props) {
  const id = useId();
  const fill = ((value - control.min) / (control.max - control.min)) * 100;
  return (
    <div className="field" data-changed={changed || undefined}>
      <div className="field-head">
        <label htmlFor={id} title={control.hint}>
          {control.label}
        </label>
        <button
          type="button"
          className="reset"
          onClick={onReset}
          disabled={!changed}
          aria-label={`Reset ${control.label}`}
          title="Back to the preset's value"
        >
          <ArrowCounterClockwiseIcon size={12} weight="bold" />
        </button>
        <output htmlFor={id}>
          {value.toFixed(decimals(control.step))}
          {control.unit && <span className="unit">{control.unit}</span>}
        </output>
      </div>
      <input
        id={id}
        type="range"
        min={control.min}
        max={control.max}
        step={control.step}
        value={value}
        style={{ "--fill": `${Math.min(100, Math.max(0, fill))}%` } as React.CSSProperties}
        onChange={(event) => {
          onChange(Number(event.target.value));
        }}
      />
    </div>
  );
}
