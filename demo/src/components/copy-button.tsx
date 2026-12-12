import { CheckIcon, CopyIcon } from "@phosphor-icons/react/ssr";
import { useEffect, useRef, useState } from "react";

/**
 * Copies `text`. The icon turns into a check for 1.6s; the label stays, so the button never
 * changes width. A screen reader hears "Copied".
 */
export function CopyButton({ text, label = "Copy" }: { text: string; label?: string }) {
  const [copied, setCopied] = useState(false);
  const timer = useRef(0);
  useEffect(() => () => clearTimeout(timer.current), []);
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(text);
      setCopied(true);
      clearTimeout(timer.current);
      timer.current = window.setTimeout(() => {
        setCopied(false);
      }, 1600);
    } catch (error) {
      console.error("Could not copy to the clipboard:", error);
    }
  };
  return (
    <button
      type="button"
      className="ghost-button"
      onClick={() => {
        void copy();
      }}
      data-copied={copied || undefined}
    >
      <span className="swap" aria-hidden>
        <CopyIcon size={14} weight="bold" />
        <CheckIcon size={14} weight="bold" />
      </span>
      {label}
      <span className="sr-only" aria-live="polite">
        {copied ? "Copied" : ""}
      </span>
    </button>
  );
}
