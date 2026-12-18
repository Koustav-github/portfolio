"use client";

import { useEffect, useId, useRef, useState } from "react";

/** Seconds the pen takes over one line: longer text takes longer, within limits. */
const lineTime = (line: string) => Math.min(0.6 + line.length * 0.08, 2.2);
const START = 0.3; // seconds before the pen starts
const UNDERLINE_LEAD = 0.2; // the underline starts this long before the last line ends

/**
 * Text as a metallic autograph that writes itself left to right, line by
 * line, then draws its underline. It waits for its font and for being in
 * view, then writes again each time it scrolls back into view and when the
 * intro curtain lifts ("km:intro-done").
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
  const metal = useId();
  const ref = useRef<HTMLSpanElement>(null);
  // 0 = not written yet (held at the start), then one more per writing
  const [take, setTake] = useState(0);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    let visible = false;
    let away = true; // so the first time it is seen counts as coming into view
    // while the intro curtain is up, only the curtain's own signature writes
    const covered = () =>
      document.documentElement.hasAttribute("data-intro") && !el.closest("[data-intro-curtain]");
    const io = new IntersectionObserver(([e]) => {
      visible = e.isIntersecting;
      if (!visible) away = true;
      else if (away && !covered()) {
        away = false;
        setTake((t) => t + 1);
      }
    });
    let live = true;
    // don't write with the pen while the handwriting font is still loading
    document.fonts.ready.then(() => live && io.observe(el));
    const onIntro = () => {
      if (!visible) return;
      away = false;
      setTake((t) => t + 1);
    };
    window.addEventListener("km:intro-done", onIntro);
    return () => {
      live = false;
      io.disconnect();
      window.removeEventListener("km:intro-done", onIntro);
    };
  }, []);
  const held = take === 0 ? "paused" : undefined;

  let at = START;
  const lines = text.split("\n").map((line) => {
    const t = { line, delay: at, time: lineTime(line) };
    at += t.time;
    return t;
  });

  return (
    <span ref={ref} className={`relative inline-block ${className}`}>
      {label && <span className="sr-only">{label}</span>}
      {/* a new key restarts the animations */}
      <span key={`text-${take}`} aria-hidden={label ? true : undefined} className="signature">
        {lines.map(({ line, delay, time }, i) => (
          <span
            key={i}
            className="signature-line"
            style={{ animationDelay: `${delay}s`, animationDuration: `${time}s`, animationPlayState: held }}
          >
            {line}
          </span>
        ))}
      </span>
      <svg
        key={`stroke-${take}`}
        aria-hidden
        viewBox="0 0 600 40"
        className="signature-stroke"
        style={{ animationDelay: `${at - UNDERLINE_LEAD}s`, animationPlayState: held }}
      >
        <defs>
          <linearGradient id={metal} x1="0" x2="1">
            <stop offset="0" style={{ stopColor: "var(--metal-1)" }} />
            <stop offset="0.3" style={{ stopColor: "var(--metal-2)" }} />
            <stop offset="0.65" style={{ stopColor: "var(--metal-3)" }} />
            <stop offset="1" style={{ stopColor: "var(--metal-4)" }} />
          </linearGradient>
        </defs>
        <path fill={`url(#${metal})`} d="M2 30 C 150 14, 380 4, 598 6 C 400 9, 170 20, 6 34 Q 0 33, 2 30 Z" />
      </svg>
    </span>
  );
}
