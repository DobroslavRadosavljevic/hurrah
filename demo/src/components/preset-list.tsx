import { MagnifyingGlassIcon } from "@phosphor-icons/react/ssr";
import { useState } from "react";

import { CATEGORIES, ENTRIES, formatSize } from "../catalog.ts";
import type { Entry } from "../catalog.ts";
import type { Overrides } from "../lib/controls.ts";

/** Three dots of the preset's colors, or its emoji. */
export function Swatch({ entry }: { entry: Entry }) {
  if (entry.glyph) {
    return <span className="swatch swatch-glyph">{entry.glyph}</span>;
  }
  return (
    <span className="swatch" aria-hidden>
      {[...new Set(entry.colors)].slice(0, 3).map((color) => (
        <span key={color} style={{ background: color }} />
      ))}
    </span>
  );
}

/**
 * Every preset, grouped. A row is a link to `#name`, so a preset has its own URL and the back
 * button works. On a phone the list turns into one row of chips that scrolls sideways.
 */
export function PresetList({
  selected,
  changed,
}: {
  selected: string;
  changed: Record<string, Overrides>;
}) {
  const [query, setQuery] = useState("");
  const words = query.trim().toLowerCase();
  const shown = ENTRIES.filter(
    (entry) =>
      !words || `${entry.title} ${entry.blurb} ${entry.category}`.toLowerCase().includes(words)
  );
  return (
    <nav className="sidebar" aria-label="Presets">
      <label className="search">
        <MagnifyingGlassIcon size={15} aria-hidden />
        <input
          type="search"
          aria-label="Search presets"
          placeholder="Search presets"
          value={query}
          onChange={(event) => {
            setQuery(event.target.value);
          }}
        />
        <kbd>{shown.length}</kbd>
      </label>
      <div className="groups">
        {CATEGORIES.map((category) => {
          const rows = shown.filter((entry) => entry.category === category);
          if (rows.length === 0) {
            return null;
          }
          return (
            <section key={category} className="group">
              <h2>{category}</h2>
              <ul>
                {rows.map((entry) => (
                  <li key={entry.name}>
                    <a
                      className="row"
                      href={`#${entry.name}`}
                      aria-current={entry.name === selected ? "page" : undefined}
                    >
                      <Swatch entry={entry} />
                      <span className="row-title">{entry.title}</span>
                      {Object.keys(changed[entry.name] ?? {}).length > 0 && (
                        <span className="dot" title="Changed" />
                      )}
                      <span className="row-size">{formatSize(entry.gzip)}</span>
                    </a>
                  </li>
                ))}
              </ul>
            </section>
          );
        })}
        {shown.length === 0 && (
          <div className="empty">
            <span className="empty-glyph" aria-hidden>
              🫥
            </span>
            <p>No preset matches “{query}”.</p>
            <button
              type="button"
              className="ghost-button"
              onClick={() => {
                setQuery("");
              }}
            >
              Clear search
            </button>
          </div>
        )}
      </div>
    </nav>
  );
}
