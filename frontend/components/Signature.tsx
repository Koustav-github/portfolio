import { useId } from "react";

/**
 * "K. Manna" as a gold autograph with a hand-drawn underline that draws in.
 * The visible lettering is decorative; screen readers and search engines get
 * the full name. Size it with a font-size class.
 */
export default function Signature({ className = "" }: { className?: string }) {
  const gold = useId();
  return (
    <span className={`relative inline-block ${className}`}>
      <span className="sr-only">Koustav Manna</span>
      <span aria-hidden className="signature">
        K. Manna
      </span>
      <svg aria-hidden viewBox="0 0 600 40" className="signature-stroke">
        <defs>
          <linearGradient id={gold} x1="0" x2="1">
            <stop offset="0" stopColor="#fff3c4" />
            <stop offset="0.3" stopColor="#f2cc60" />
            <stop offset="0.65" stopColor="#c8901f" />
            <stop offset="1" stopColor="#f6dc8b" />
          </linearGradient>
        </defs>
        <path fill={`url(#${gold})`} d="M2 30 C 150 14, 380 4, 598 6 C 400 9, 170 20, 6 34 Q 0 33, 2 30 Z" />
      </svg>
    </span>
  );
}
