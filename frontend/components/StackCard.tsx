import type { CSSProperties } from "react";
import FlipText from "./FlipText";

/** A group of tools: its name over a rule, then the list. `color` is the rule's on hover. */
export default function StackCard({ title, items, color = "var(--fg)" }: { title: string; items: string[]; color?: string }) {
  return (
    <div className="stack group" style={{ ["--c"]: color } as CSSProperties}>
      <h3 className="mb-3 font-display text-xl text-fg">{title}</h3>
      <ul>
        {items.map((t) => (
          <li key={t}>
            <FlipText label={t} light="var(--fg)" />
          </li>
        ))}
      </ul>
    </div>
  );
}
