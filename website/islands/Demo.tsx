import type { Stream } from "particle-burst";
import { useEffect, useEffectEvent, useRef, useState, type PointerEvent as ReactPointerEvent } from "react";

import { DEMOS } from "../lib/demos.ts";

/**
 * A live section of a docs page: a stage with its own canvas (the particles stay in the box),
 * the button a reader presses, optional sliders, and the code for what just played. Which demo
 * is the `id` of an entry in `lib/demos.ts`; props must be serializable, so the code lives there.
 */
export default function Demo({ id, height = 260 }: { id: string; height?: number }) {
  const spec = DEMOS[id];
  const canvas = useRef<HTMLCanvasElement>(null);
  const button = useRef<HTMLButtonElement>(null);
  const target = useRef<HTMLDivElement>(null);
  const running = useRef<Stream | null>(null);
  const [streaming, setStreaming] = useState(false);
  const [message, setMessage] = useState("");
  const [values, setValues] = useState<Record<string, number>>(() =>
    Object.fromEntries((spec?.controls ?? []).map((control) => [control.key, control.value])),
  );
  const [drag, setDrag] = useState({ x: 0, y: 0 });

  const fire = () => {
    if (!spec || !canvas.current || !button.current) return;
    if (running.current) {
      running.current.stop();
      running.current = null;
      setStreaming(false);
      return;
    }
    const result = spec.run({ canvas: canvas.current, button: button.current, target: target.current, values, say: setMessage });
    if (!(result instanceof Promise)) {
      running.current = result;
      setStreaming(true);
      void result.done.then(() => {
        if (running.current === result) running.current = null;
        setStreaming(false);
      });
    }
  };

  // Fire once on first show, for demos that open a page; stop a stream when the section leaves.
  // An effect event reads the latest `fire` without making the effect run again.
  const firstShow = useEffectEvent(() => {
    if (spec?.auto) fire();
  });
  useEffect(() => {
    firstShow();
    return () => running.current?.stop();
  }, []);

  if (!spec) return <div className="text-sm text-muted-foreground">Unknown demo: {id}</div>;

  /** The "Drag me" chip follows the pointer, so a `follow` stream has something to follow. */
  const startDrag = (event: ReactPointerEvent<HTMLDivElement>) => {
    if (spec.target?.kind !== "chip" || id !== "follow") return;
    const element = event.currentTarget;
    element.setPointerCapture(event.pointerId);
    const start = { x: event.clientX - drag.x, y: event.clientY - drag.y };
    const move = (next: PointerEvent) => setDrag({ x: next.clientX - start.x, y: next.clientY - start.y });
    const end = () => {
      element.removeEventListener("pointermove", move);
      element.removeEventListener("pointerup", end);
    };
    element.addEventListener("pointermove", move);
    element.addEventListener("pointerup", end);
  };

  const label = streaming ? "Stop" : spec.label;
  const stage = spec.dark ? "bg-[#141210] text-[#f1ece4]" : "bg-muted";

  return (
    <div className="not-prose my-6 overflow-hidden rounded-blume border border-border">
      <div className={`relative ${stage}`} style={{ height }}>
        <canvas ref={canvas} aria-hidden className="pointer-events-none absolute inset-0 h-full w-full" />
        {spec.target?.kind === "chip" && (
          <div
            ref={target}
            onPointerDown={startDrag}
            className={`absolute right-[12%] top-[22%] select-none rounded-full border border-border bg-background px-3 py-1.5 text-sm font-medium text-foreground shadow-sm ${id === "follow" ? "cursor-grab touch-none active:cursor-grabbing" : ""}`}
            style={{ transform: `translate(${drag.x}px, ${drag.y}px)` }}
          >
            {spec.target.label}
          </div>
        )}
        {spec.target?.kind === "card" && (
          <div
            ref={target}
            className="absolute bottom-[18%] left-1/2 h-16 w-[46%] -translate-x-1/2 rounded-blume border border-border bg-background px-4 py-3 text-sm text-muted-foreground shadow-sm"
          >
            {spec.target.label}
          </div>
        )}
        {spec.target?.kind === "word" && (
          <div ref={target} aria-label={spec.target.label} className="absolute inset-x-[10%] top-[10%] h-[45%]" />
        )}
        <button
          ref={button}
          type="button"
          onClick={fire}
          className="absolute bottom-6 left-1/2 min-h-10 -translate-x-1/2 rounded-full bg-accent px-5 text-sm font-medium text-accent-foreground shadow-sm transition-transform duration-150 active:scale-[0.97]"
        >
          {label}
        </button>
        {message && (
          <span aria-live="polite" className="absolute left-3 top-3 rounded-full bg-background/80 px-2.5 py-1 font-mono text-xs text-foreground">
            {message}
          </span>
        )}
      </div>
      {spec.controls && (
        <div className="grid gap-x-6 gap-y-3 border-t border-border px-4 py-3 sm:grid-cols-2">
          {spec.controls.map((control) => (
            <label key={control.key} className="grid gap-1 text-sm">
              <span className="flex justify-between font-mono text-xs text-muted-foreground">
                {control.label}
                <span className="text-foreground">{values[control.key]}</span>
              </span>
              <input
                type="range"
                min={control.min}
                max={control.max}
                step={control.step}
                value={values[control.key]}
                onChange={(event) => setValues({ ...values, [control.key]: Number(event.target.value) })}
                className="w-full accent-[var(--blume-accent)]"
              />
            </label>
          ))}
        </div>
      )}
      {/* A div, not a pre: the page's prose styles frame every pre as a code block of its own. */}
      <div className="overflow-x-auto overflow-y-hidden whitespace-pre border-t border-border bg-code px-4 py-3 font-mono text-[13px] leading-relaxed text-foreground">
        {spec.code(values)}
      </div>
    </div>
  );
}
