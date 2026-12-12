import { GithubLogoIcon, MoonIcon, SunIcon } from "@phosphor-icons/react/ssr";
import { useState } from "react";

import { ENTRIES } from "../catalog.ts";
import { CopyButton } from "./copy-button.tsx";

const INSTALL = "bun add hurrah";

export function Header() {
  const [theme, setTheme] = useState(() => document.documentElement.dataset.theme ?? "light");
  const toggle = () => {
    const next = theme === "dark" ? "light" : "dark";
    document.documentElement.dataset.theme = next;
    localStorage.setItem("theme", next);
    setTheme(next);
  };
  return (
    <header className="header">
      <a className="brand" href="/">
        <img className="mark-light" src="/mark.png" alt="" width={28} height={28} />
        <img className="mark-dark" src="/mark-dark.png" alt="" width={28} height={28} />
        <span className="brand-name">hurrah</span>
        <span className="chip">v0.1.0</span>
      </a>
      <p className="tagline">
        {ENTRIES.length} effects. Zero dependencies. Each preset is about 5 kB.
      </p>
      <div className="header-actions">
        <div className="install">
          <code>{INSTALL}</code>
          <CopyButton text={INSTALL} />
        </div>
        <a
          className="icon-button"
          href="https://github.com/DobroslavRadosavljevic/hurrah"
          target="_blank"
          rel="noreferrer"
          aria-label="GitHub repository (opens in a new tab)"
        >
          <GithubLogoIcon size={18} />
        </a>
        <button
          type="button"
          className="icon-button"
          onClick={toggle}
          aria-label={theme === "dark" ? "Switch to light theme" : "Switch to dark theme"}
        >
          {theme === "dark" ? <SunIcon size={18} /> : <MoonIcon size={18} />}
        </button>
      </div>
    </header>
  );
}
