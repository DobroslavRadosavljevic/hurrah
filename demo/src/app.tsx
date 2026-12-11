import type { Area } from "hurrah";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";

import { ENTRIES } from "./catalog.ts";
import { Header } from "./components/header.tsx";
import { Inspector } from "./components/inspector.tsx";
import { PresetList } from "./components/preset-list.tsx";
import { Stage } from "./components/stage.tsx";
import type { Overrides } from "./lib/controls.ts";
import { measure } from "./lib/frame-stats.ts";
import { useHash } from "./lib/use-hash.ts";

export type Target = "page" | "stage";

export function App() {
  const hash = useHash();
  const entry = ENTRIES.find((item) => item.name === hash) ?? ENTRIES[0]!;
  const [overrides, setOverrides] = useState<Record<string, Overrides>>({});
  const [target, setTarget] = useState<Target>("page");
  const canvas = useRef<HTMLCanvasElement>(null);
  const trigger = useRef<HTMLButtonElement>(null);
  const changes = useMemo(() => overrides[entry.name] ?? {}, [overrides, entry.name]);

  /** Fires the selected preset from an element or a viewport point, onto the page or the stage. */
  const fire = useCallback(
    (from?: Element | Area) => {
      const into = target === "stage" ? (canvas.current ?? undefined) : undefined;
      let origin: Element | Area | undefined = from ?? trigger.current ?? undefined;
      if (into && origin && !(origin instanceof Element)) {
        const box = into.getBoundingClientRect();
        origin = { x: origin.x - box.left, y: origin.y - box.top };
      }
      // Edge presets pick their own start (the top edge, the corners), so they get no `from`.
      const run = entry.preset({
        ...entry.example,
        ...changes,
        ...(entry.edges ? {} : { from: origin }),
        canvas: into,
      });
      measure(run instanceof Promise ? run : run.done);
    },
    [changes, entry, target]
  );

  // Space fires from the scene's button, unless a control has focus (Space is its own key there).
  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (event.code !== "Space" || event.repeat) {
        return;
      }
      const focused = document.activeElement;
      if (
        focused &&
        focused !== document.body &&
        focused.matches("input, button, a, [role=radio]")
      ) {
        return;
      }
      event.preventDefault();
      fire();
    };
    addEventListener("keydown", onKey);
    return () => {
      removeEventListener("keydown", onKey);
    };
  }, [fire]);

  return (
    <div className="shell">
      <Header />
      <div className="layout">
        <PresetList selected={entry.name} changed={overrides} />
        <Stage
          entry={entry}
          target={target}
          canvasRef={canvas}
          triggerRef={trigger}
          onFire={fire}
        />
        <Inspector
          entry={entry}
          overrides={changes}
          onChange={(next) => {
            setOverrides((all) => ({ ...all, [entry.name]: next }));
          }}
          target={target}
          onTarget={setTarget}
          onFire={() => {
            fire();
          }}
        />
      </div>
    </div>
  );
}
