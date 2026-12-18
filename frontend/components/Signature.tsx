import { useId } from "react";

/**
 * Text as a gold autograph with a hand-drawn underline that draws in.
 * `label` is what screen readers and search engines get when the visible
 * text is a short form (the name defaults to "K. Manna" / "Koustav Manna").
 * Size it with a font-size class. A "\n" in the text starts a new line.
 */
export default function Signature({
  text = "K. Manna",
  label = text === "K. Manna" ? "Koustav Manna" : undefined,
  className = "",
}: {
  text?: string;
  label?: string;
  className?: string;
}) {
  const gold = useId();
  return (
    <span className={`relative inline-block ${className}`}>
      {label && <span className="sr-only">{label}</span>}
      <span aria-hidden={label ? true : undefined} className="signature">
        {text}
      </span>
      <svg aria-hidden viewBox="0 0 600 40" className="signature-stroke">
        <defs>
          <linearGradient id={gold} x1="0" x2="1">
            <stop offset="0" style={{ stopColor: "var(--metal-1)" }} />
            <stop offset="0.3" style={{ stopColor: "var(--metal-2)" }} />
            <stop offset="0.65" style={{ stopColor: "var(--metal-3)" }} />
            <stop offset="1" style={{ stopColor: "var(--metal-4)" }} />
          </linearGradient>
        </defs>
        <path fill={`url(#${gold})`} d="M2 30 C 150 14, 380 4, 598 6 C 400 9, 170 20, 6 34 Q 0 33, 2 30 Z" />
      </svg>
    </span>
  );
}
