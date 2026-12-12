import { useEffect, useState } from "react";

import "./examples.css";

// The examples come from our own snippets. Keep the text copyable without injecting HTML.
const tokens = /(\/\/[^\n]*|"[^"\n]*"|\b(?:import|from|const|await|true|false)\b|\b\w+(?=\())/gu;

export function ExampleCode({ code }: { code: string }) {
  const [status, setStatus] = useState("");
  useEffect(() => {
    if (!status) {
      return undefined;
    }
    const timer = setTimeout(() => setStatus(""), 2000);
    return () => clearTimeout(timer);
  }, [status]);

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(code);
      setStatus("Copied");
    } catch {
      setStatus("Select the code to copy it manually.");
    }
  };

  return (
    <div className="example-code">
      <div className="example-source font-mono">
        {code.split(tokens).map((part, i, parts) => {
          if (i % 2 === 0) {
            return part;
          }
          let kind = "keyword";
          if (part.startsWith("//")) {
            kind = "comment";
          } else if (part.startsWith('"')) {
            kind = "string";
          } else if (parts[i + 1]?.startsWith("(")) {
            kind = "call";
          }
          return (
            <span key={i} className={`token-${kind}`}>
              {part}
            </span>
          );
        })}
      </div>
      <button
        type="button"
        className="example-copy"
        onClick={() => {
          void copy();
        }}
        aria-label="Copy code"
        title="Copy code"
      >
        <svg
          width="16"
          height="16"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.8"
          strokeLinecap="round"
          strokeLinejoin="round"
          aria-hidden="true"
        >
          {status === "Copied" ? (
            <path d="m5 12 4 4L19 6" />
          ) : (
            <>
              <rect x="8" y="8" width="12" height="13" rx="2" />
              <path d="M15 5a2 2 0 0 0-2-2H5a2 2 0 0 0-2 2v9a2 2 0 0 0 2 2" />
            </>
          )}
        </svg>
      </button>
      <output className={status === "Copied" ? "sr-only" : "example-feedback"}>{status}</output>
    </div>
  );
}
