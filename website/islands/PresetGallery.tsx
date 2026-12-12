import type { Preset, StreamPreset } from "hurrah";
import { useEffect, useRef, useState } from "react";

import { CATEGORIES, PRESETS } from "../../catalog/presets.ts";
import { ExampleCode } from "../lib/example-code.tsx";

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

type Entry = (typeof entries)[number];
const pageSize = 8;

function example(entry: Entry) {
  const settings = entry.meta.example ?? {};
  const options = Object.entries(settings);
  const args = options.length
    ? `{\n${options.map(([key, value]) => `  ${key}: ${JSON.stringify(value)},`).join("\n")}\n}`
    : "";
  const call = `${entry.id}(${args});`;
  const run = entry.stream
    ? `const effect = ${call}\n// Call effect.stop() to stop emitting.`
    : call;
  let note = "";
  if ("image" in settings || "thumbnail" in settings) {
    note = "// Replace /hurrah.svg with your own image.\n";
  } else if ("on" in settings) {
    note = "// Replace the selector with your elements.\n";
  }
  return `import { ${entry.id} } from "hurrah/presets/${entry.name}";\n\n${note}${run}`;
}

function PresetRow({
  entry,
  expanded,
  playing,
  onRun,
}: {
  entry: Entry;
  expanded: boolean;
  playing: boolean;
  onRun: () => void;
}) {
  const [open, setOpen] = useState(expanded);
  const { title, blurb } = entry.meta;
  const action = playing ? "Stop" : entry.stream ? "Start" : "Run";
  return (
    <div className="gallery-card">
      <div className="preset-summary">
        <button
          type="button"
          className="preset-toggle"
          aria-label={`Code for ${title}`}
          aria-expanded={open}
          aria-controls={`code-${entry.name}`}
          onClick={() => setOpen(!open)}
        >
          <svg
            width="16"
            height="16"
            viewBox="0 0 16 16"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.6"
            strokeLinecap="round"
            strokeLinejoin="round"
            aria-hidden="true"
          >
            <path d="m6 4 4 4-4 4" />
          </svg>
          <span>
            <strong>{title}</strong>
            <span className="preset-description">{blurb}</span>
          </span>
        </button>
        <button
          type="button"
          className="preset-run"
          data-active={playing || open}
          aria-label={`${action} ${title}`}
          onClick={onRun}
        >
          <svg width="12" height="12" viewBox="0 0 12 12" fill="currentColor" aria-hidden="true">
            {playing ? (
              <rect x="1" y="1" width="10" height="10" rx="2" />
            ) : (
              <path d="M2 1.8a.8.8 0 0 1 1.2-.7l7 4.2a.8.8 0 0 1 0 1.4l-7 4.2A.8.8 0 0 1 2 10.2Z" />
            )}
          </svg>
          {action}
        </button>
      </div>
      <div id={`code-${entry.name}`} hidden={!open}>
        {open && <ExampleCode code={example(entry)} />}
      </div>
    </div>
  );
}

export default function PresetGallery() {
  const [query, setQuery] = useState("");
  const [category, setCategory] = useState("All");
  const [limit, setLimit] = useState(pageSize);
  const [playing, setPlaying] = useState("");
  const [error, setError] = useState("");
  const active = useRef<AbortController | null>(null);
  useEffect(() => () => active.current?.abort(), []);

  const stop = () => {
    active.current?.abort();
    active.current = null;
    setPlaying("");
    setError("");
  };

  const preview = async (entry: Entry) => {
    stop();
    if (playing === entry.name) {
      return;
    }
    const controller = new AbortController();
    active.current = controller;
    setPlaying(entry.name);
    try {
      const result = entry.run({ ...entry.meta.example, signal: controller.signal });
      await ("done" in result ? result.done : result);
    } catch {
      if (!controller.signal.aborted) {
        setError(`Could not play ${entry.meta.title}. Try another preset.`);
      }
    }
    if (active.current === controller) {
      active.current = null;
      setPlaying("");
    }
  };

  const filter = (text: string, group: string) => {
    stop();
    setLimit(pageSize);
    setQuery(text);
    setCategory(group);
  };
  const term = query.trim().toLowerCase();
  const matches = entries.filter(
    ({ meta, name, id }) =>
      (category === "All" || meta.category === category) &&
      `${meta.title} ${id} ${name} ${meta.blurb}`.toLowerCase().includes(term)
  );

  return (
    <div className="not-prose preset-gallery" id="try-every-preset">
      <div className="preset-search">
        <svg
          width="18"
          height="18"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="2"
          strokeLinecap="round"
          aria-hidden="true"
        >
          <circle cx="10.5" cy="10.5" r="7" />
          <path d="m16 16 5 5" />
        </svg>
        <input
          type="search"
          placeholder="Search presets"
          aria-label="Search presets"
          value={query}
          onChange={(event) => filter(event.target.value, category)}
        />
        <output>
          {matches.length} {matches.length === 1 ? "preset" : "presets"}
        </output>
      </div>
      <fieldset className="preset-filters" aria-label="Preset category">
        {["All", ...CATEGORIES].map((group) => (
          <button
            type="button"
            key={group}
            aria-pressed={group === category}
            onClick={() => filter(query, group)}
          >
            {group}
          </button>
        ))}
      </fieldset>
      {error && <div role="alert">{error}</div>}
      <div className="preset-list" key={`${category}:${term}`}>
        {matches.slice(0, limit).map((entry, i) => (
          <PresetRow
            key={entry.name}
            entry={entry}
            expanded={i === 0}
            playing={playing === entry.name}
            onRun={() => {
              void preview(entry);
            }}
          />
        ))}
        {matches.length === 0 && (
          <div className="preset-empty">
            No matching presets.{" "}
            <button type="button" onClick={() => filter("", "All")}>
              Clear filters
            </button>
          </div>
        )}
      </div>
      {matches.length > limit && (
        <button type="button" className="preset-more" onClick={() => setLimit(limit + pageSize)}>
          Show {Math.min(pageSize, matches.length - limit)} more
        </button>
      )}
    </div>
  );
}
