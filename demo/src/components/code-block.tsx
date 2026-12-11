import { Fragment } from "react";

/** Keywords, strings and numbers, enough to read a two-line snippet. No highlighter dependency. */
const TOKEN = /(\bimport\b|\bfrom\b)|("[^"]*")|(\b\d+(?:\.\d+)?\b)/g;

export function CodeBlock({ code }: { code: string }) {
  const parts: React.ReactNode[] = [];
  let last = 0;
  for (const match of code.matchAll(TOKEN)) {
    parts.push(code.slice(last, match.index));
    const kind = match[1] ? "keyword" : match[2] ? "string" : "number";
    parts.push(
      <span key={match.index} className={`token-${kind}`}>
        {match[0]}
      </span>,
    );
    last = match.index + match[0].length;
  }
  parts.push(code.slice(last));
  return (
    <pre className="code">
      <code>
        {parts.map((part, index) => (
          <Fragment key={index}>{part}</Fragment>
        ))}
      </code>
    </pre>
  );
}
