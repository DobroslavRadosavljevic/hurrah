import { useEffect, useRef, useState } from "react";
import type { RefObject } from "react";

import { debugScene } from "../../../src/debug.ts";
import { exportFrame, recordCanvas } from "../../../src/export.ts";
import type { Recording } from "../../../src/export.ts";
import type { Scene } from "../../../src/scene.ts";

function setSpeed(scene: Scene | null, rate: number) {
  if (scene) {
    scene.timeScale = rate;
  }
}

function save(blob: Blob, name: string) {
  const anchor = document.createElement("a");
  anchor.href = URL.createObjectURL(blob);
  anchor.download = name;
  anchor.click();
  setTimeout(() => URL.revokeObjectURL(anchor.href), 1000);
}

type StageToolsProps = { scene: RefObject<Scene | null>; name: string; onFire: () => void };

export function StageTools({ scene, name, onFire }: StageToolsProps) {
  const [debug, setDebug] = useState(false);
  const [paused, setPaused] = useState(false);
  const [recording, setRecording] = useState(false);
  const [error, setError] = useState("");
  const active = useRef<Recording | null>(null);

  useEffect(() => {
    if (debug && scene.current) {
      return debugScene(scene.current);
    }
    return undefined;
  }, [debug, scene]);
  useEffect(
    () => () => {
      const capture = active.current;
      active.current = null;
      capture?.stop();
    },
    []
  );

  const report = (reason: unknown) => {
    setError(reason instanceof Error ? reason.message : "Could not save this recording.");
  };

  const record = async () => {
    if (active.current) {
      active.current.stop();
      return;
    }
    const { current } = scene;
    if (!current) {
      return;
    }
    setError("");
    try {
      current.resume();
      current.clear();
      setPaused(false);
      const capture = recordCanvas(current.canvas, { duration: 4000 });
      active.current = capture;
      setRecording(true);
      onFire();
      const blob = await capture.done;
      if (active.current === capture) {
        save(blob, name + (blob.type.includes("mp4") ? ".mp4" : ".webm"));
      }
    } catch (error_) {
      report(error_);
    }
    active.current = null;
    setRecording(false);
  };

  const snapshot = async () => {
    const { current } = scene;
    if (!current) {
      return;
    }
    setError("");
    try {
      current.render();
      save(await exportFrame(current.canvas), `${name}.png`);
    } catch (error_) {
      report(error_);
    }
  };

  return (
    <section className="stage-tools">
      <div className="tool-row">
        <button
          className="ghost-button"
          type="button"
          disabled={recording}
          onClick={() => {
            const { current } = scene;
            if (!current) {
              return;
            }
            if (paused) {
              current.resume();
            } else {
              current.pause();
            }
            setPaused(!paused);
          }}
        >
          {paused ? "Resume" : "Pause"}
        </button>
        <select
          aria-label="Playback speed"
          defaultValue="1"
          onChange={(event) => {
            setSpeed(scene.current, Number(event.currentTarget.value));
          }}
        >
          {[0.25, 0.5, 1, 1.5, 2].map((rate) => (
            <option key={rate} value={rate}>
              {rate}×
            </option>
          ))}
        </select>
        <button
          className="ghost-button"
          type="button"
          aria-pressed={debug}
          onClick={() => setDebug(!debug)}
        >
          Debug
        </button>
      </div>
      <div className="tool-row">
        <button
          className="ghost-button"
          type="button"
          onClick={() => {
            void snapshot();
          }}
        >
          Save PNG
        </button>
        <button
          className="ghost-button"
          type="button"
          onClick={() => {
            void record();
          }}
        >
          {recording ? "Finish recording" : "Record 4 s"}
        </button>
      </div>
      <p className="muted">Exports include particles only.</p>
      {error && <p role="alert">{error}</p>}
    </section>
  );
}
