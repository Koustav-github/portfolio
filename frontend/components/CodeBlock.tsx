"use client";

import { useMemo, type ReactNode } from "react";

type Lang = "ts" | "sol" | "py";

const STRING = /"(?:[^"\\]|\\.)*"|'(?:[^'\\]|\\.)*'|`[^`]*`/.source;
const NUMBER = /\b\d+(?:\.\d+)?(?:e-?\d+)?\b/.source;
const words = (list: string) => `\\b(?:${list})\\b`;

/** One pattern per language; each named group is a `.syntax-*` class. */
const PATTERNS: Record<Lang, RegExp> = {
  ts: new RegExp(
    `(?<comment>//.*)|(?<string>${STRING})` +
      `|(?<keyword>${words("import|export|async|await|const|let|from|return|new|function|type|interface")})` +
      `|(?<type>${words("FormData|Date|string|boolean|number|Promise")})|(?<number>${NUMBER})`,
    "g"
  ),
  sol: new RegExp(
    `(?<comment>//.*)|(?<string>${STRING})` +
      `|(?<keyword>${words("pragma|solidity|import|contract|function|mapping|event|constructor|emit|require|returns|return|external|public|view|internal|uint256|address|bool|string|bytes32|memory|storage|immutable|indexed|msg|block")})` +
      `|(?<type>${words("IERC20|ReentrancyGuard|Ownable|SimpleStaking")})|(?<number>${NUMBER})`,
    "g"
  ),
  py: new RegExp(
    `(?<comment>#.*)|(?<string>${STRING})|(?<function>@\\w+)` +
      `|(?<keyword>${words("from|import|def|class|return|raise|assert|if|else|elif|for|in|is|and|or|not|with|as|lambda|None|True|False")})` +
      `|(?<type>${words("BDH|Optional|HTTPException|dict|bool|float|int|str")})|(?<number>${NUMBER})`,
    "g"
  ),
};

/**
 * Lightweight, dependency-free line highlighter. Reads the line once, left to
 * right, so a keyword inside a string or comment is never coloured twice.
 */
function highlight(line: string, lang: Lang): ReactNode[] {
  const out: ReactNode[] = [];
  let last = 0;
  for (const m of Array.from(line.matchAll(PATTERNS[lang]))) {
    const kind = Object.entries(m.groups ?? {}).find(([, text]) => text !== undefined)?.[0];
    const at = m.index ?? 0;
    out.push(line.slice(last, at), <span key={at} className={`syntax-${kind}`}>{m[0]}</span>);
    last = at + m[0].length;
  }
  out.push(line.slice(last));
  return out;
}

export default function CodeBlock({
  code,
  filename,
  lang,
  label,
  source,
  maxHeight,
}: {
  code: string;
  filename: string;
  lang: Lang;
  label: string;
  /** where the file lives, linked from the tab bar */
  source?: string;
  maxHeight?: number;
}) {
  const lines = useMemo(() => code.split("\n"), [code]);

  return (
    <div className="overflow-hidden rounded-[4px] border border-line bg-raised">
      {/* tab bar */}
      <div className="flex items-center border-b border-line bg-surface">
        <div className="flex items-center gap-2 border-r border-line px-4 py-2.5">
          <span className="h-1.5 w-1.5 rounded-full" style={{ background: "var(--accent)" }} />
          <span className="font-mono text-xs text-fg">{filename}</span>
        </div>
        <span className="ml-auto px-4 text-xs text-fg-faint">
          {source ? (
            <a
              href={source}
              target="_blank"
              rel="noopener noreferrer"
              className="text-fg-mute underline decoration-line-strong underline-offset-4 transition-colors hover:text-fg"
            >
              Full file on GitHub
            </a>
          ) : (
            label
          )}
        </span>
      </div>

      {/* code */}
      <div className="overflow-auto p-4" style={maxHeight ? { maxHeight } : undefined}>
        <pre className="font-code text-[12.5px] leading-relaxed">
          <code>
            {lines.map((line, i) => (
              <div key={i} className="group flex">
                <span className="mr-4 w-7 shrink-0 select-none text-right text-fg-faint/70 tabular-nums">
                  {i + 1}
                </span>
                <span className="text-fg-mute">{line ? highlight(line, lang) : "\u00a0"}</span>
              </div>
            ))}
          </code>
        </pre>
      </div>
    </div>
  );
}
