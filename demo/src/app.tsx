import type { Area, Stream } from "hurrah";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";

import { createUseScene } from "../../src/react.ts";
import { ENTRIES } from "./catalog.ts";
import { Header } from "./components/header.tsx";
import { Inspector } from "./components/inspector.tsx";
import { PresetList } from "./components/preset-list.tsx";
import { StageTools } from "./components/stage-tools.tsx";
import { Stage } from "./components/stage.tsx";
import { readSettings } from "./lib/controls.ts";
import type { Overrides } from "./lib/controls.ts";
import { measure } from "./lib/frame-stats.ts";
import { useHash } from "./lib/use-hash.ts";

export type Target = "page" | "stage";

const useScene = createUseScene({ useEffect, useRef });

export function App() {
  const hash = useHash();
  const [name, query = ""] = hash.split("?");
  const entry = ENTRIES.find((item) => item.name === name) ?? ENTRIES[0]!;
  const [overrides, setOverrides] = useState<Record<string, Overrides>>({});
  const [target, setTarget] = useState<Target>("page");
  const [message, setMessage] = useState("");
  const canvas = useRef<HTMLCanvasElement>(null);
  const trigger = useRef<HTMLButtonElement>(null);
  const active = useRef<Stream | null>(null);
  const controller = useRef<AbortController | null>(null);
  const options = useMemo(() => ({ renderer: entry.preset.options.renderer }), [entry]);
  const inactive = useRef(null);
  const scene = useScene(target === "stage" ? canvas : inactive, options);
  const key = query ? hash : entry.name;
  const changes = useMemo(
    () => overrides[key] ?? readSettings(entry, query),
    [overrides, key, entry, query]
  );
  const stop = useCallback(() => {
    active.current?.stop();
    active.current = null;
    controller.current?.abort();
    controller.current = null;
    scene.current?.clear();
  }, [scene]);

  // Cancel only this demo's effects. A preset can finish loading a picture after navigation.
  useEffect(() => {
    addEventListener("hashchange", stop);
    return () => {
      removeEventListener("hashchange", stop);
      stop();
    };
  }, [stop]);

  const fire = useCallback(
    (from?: Element | Area) => {
      if (active.current) {
        stop();
      }
      setMessage("");
      if (!from && trigger.current) {
        const rect = trigger.current.getBoundingClientRect();
        if (rect.bottom < 0 || rect.top > innerHeight) {
          trigger.current.scrollIntoView({ block: "center", behavior: "instant" });
        }
      }
      const into = target === "stage" ? (canvas.current ?? undefined) : undefined;
      let origin: Element | Area | undefined = from ?? trigger.current ?? undefined;
      if (into && origin && !(origin instanceof Element)) {
        const box = into.getBoundingClientRect();
        origin = { x: origin.x - box.left, y: origin.y - box.top };
      }
      const { signal } = (controller.current ??= new AbortController());
      const report = (error: unknown) => {
        if (!signal.aborted) {
          setMessage(error instanceof Error ? error.message : "The effect could not play.");
        }
      };
      try {
        const run = entry.preset({
          ...entry.example,
          ...changes,
          ...(entry.edges ? {} : { from: origin }),
          canvas: into,
          signal,
        });
        if (run instanceof Promise) {
          measure(run.catch(report));
        } else {
          active.current = run;
          measure(
            run.done.catch(report).finally(() => {
              if (active.current === run) {
                active.current = null;
              }
            })
          );
        }
      } catch (error) {
        report(error);
      }
    },
    [changes, entry, stop, target]
  );

  // Space fires from the scene's button, unless a control has focus.
  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (event.code !== "Space" || event.repeat) {
        return;
      }
      const focused = document.activeElement;
      if (
        focused &&
        focused !== document.body &&
        focused.matches("input, button, a, select, [role=radio]")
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
        <PresetList selected={entry.name} changed={{ ...overrides, [entry.name]: changes }} />
        <Stage
          entry={entry}
          target={target}
          canvasRef={canvas}
          triggerRef={trigger}
          onFire={fire}
          onStop={stop}
        />
        <Inspector
          entry={entry}
          overrides={changes}
          onChange={(next) => {
            setOverrides((all) => ({ ...all, [key]: next }));
          }}
          target={target}
          onTarget={(next) => {
            if (target !== next) {
              stop();
              setTarget(next);
            }
          }}
          onFire={() => {
            fire();
          }}
          message={message}
        >
          {target === "stage" ? (
            <StageTools key={entry.name} name={entry.name} scene={scene} onFire={() => fire()} />
          ) : null}
        </Inspector>
      </div>
    </div>
  );
}
