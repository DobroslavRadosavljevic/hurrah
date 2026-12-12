import type { Preset, Stream, StreamPreset } from "hurrah";
import { useEffect, useRef, useState } from "react";

import { CATEGORIES, PRESETS } from "../../catalog/presets.ts";

const ORDER = Object.keys(PRESETS);

/**
 * Every preset the package ships, from the library's `src/presets` folder, so a new preset
 * shows up here with no list to update. Its words come from `catalog/presets.ts`,
 * which the local demo reads too.
 */
const modules = import.meta.glob<Record<string, Preset | StreamPreset>>("../../src/presets/*.ts", {
  eager: true,
});

const entries = Object.entries(modules)
  .map(([file, module]) => {
    const name = file.slice(file.lastIndexOf("/") + 1, -3); // drops ".ts"
    const [id, run] = Object.entries(module)[0] ?? [];
    const meta = PRESETS[name];
    return meta && id && run ? { name, id, run, meta, stream: "rate" in run.options } : undefined;
  })
  .filter((entry) => entry !== undefined)
  // The catalog's order: grouped, the most used first.
  .toSorted((a, b) => ORDER.indexOf(a.name) - ORDER.indexOf(b.name));

/**
 * One preset: what it is, its import, and a button that fires it on this page. Text uses spans,
 * not p or h3: the page's prose styles add margins to those inside an island.
 */
function Card({ entry }: { entry: (typeof entries)[number] }) {
  const button = useRef<HTMLButtonElement>(null);
  const running = useRef<Stream | null>(null);
  const [streaming, setStreaming] = useState(false);
  useEffect(() => () => running.current?.stop(), []);
  const fire = () => {
    if (running.current) {
      running.current.stop();
      running.current = null;
      setStreaming(false);
      return;
    }
    const result = entry.run({
      ...entry.meta.example,
      ...(entry.meta.edges ? {} : { from: button.current ?? undefined }),
    });
    if (!(result instanceof Promise)) {
      running.current = result;
      setStreaming(true);
      void (async () => {
        await result.done;
        if (running.current === result) {
          running.current = null;
          setStreaming(false);
        }
      })();
    }
  };
  return (
    <div className="gallery-card rounded-blume border-border bg-background flex flex-col gap-2 border p-4">
      <div className="flex items-center justify-between gap-2">
        <span className="text-foreground font-medium">
          {entry.meta.glyph ? `${entry.meta.glyph} ` : ""}
          {entry.meta.title}
        </span>
        <span className="border-border text-muted-foreground rounded-full border px-2 py-0.5 font-mono text-[11px]">
          {entry.stream ? "stream" : "burst"}
        </span>
      </div>
      <span className="text-muted-foreground flex-1 text-sm">{entry.meta.blurb}</span>
      <code className="text-muted-foreground block font-mono text-xs break-all">
        {`import { ${entry.id} } from "hurrah/presets/${entry.name}";`}
      </code>
      <button
        ref={button}
        type="button"
        onClick={fire}
        className="bg-accent text-accent-foreground min-h-10 rounded-full px-4 text-sm font-medium transition-transform duration-150 active:scale-[0.97]"
      >
        {streaming ? "Stop" : entry.stream ? "Start" : "Fire"}
      </button>
    </div>
  );
}

export default function PresetGallery() {
  return (
    <div className="not-prose my-6 grid gap-8">
      {CATEGORIES.map((category) => (
        <section key={category} className="grid gap-3">
          <span className="text-muted-foreground text-sm font-medium tracking-wide uppercase">
            {category}
          </span>
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {entries
              .filter((entry) => entry.meta.category === category)
              .map((entry) => (
                <Card key={entry.name} entry={entry} />
              ))}
          </div>
        </section>
      ))}
    </div>
  );
}
