"use client";

import { useEffect, useId, useRef, useState } from "react";
import { PEN_LINES, type PenLine } from "./signature-strokes";

/** Seconds for a line with no pen strokes, revealed left to right instead. */
const lineTime = (line: string) => Math.min(0.6 + line.length * 0.08, 2.2);
const START = 0.3; // seconds before the pen starts
const UNDERLINE_LEAD = 0.2; // the underline starts this long before the last line ends
const UNDERLINE_TIME = 0.7; // matches .signature-stroke's animation in globals.css

/**
 * Text as a metallic autograph written out by a pen, stroke by stroke and
 * line by line, then underlined. The strokes come from
 * scripts/signature_strokes.py; a line it hasn't traced is revealed left to
 * right instead. It waits until it is in view (and, for an untraced line,
 * until its font has loaded), then writes again each time it scrolls back
 * into view and when the intro curtain lifts ("km:intro-done"). With `once`
 * it is written a single time and then left alone.
 * `label` is what screen readers and search engines get when the visible
 * text is a short form (the name defaults to "K. Manna" / "Koustav Manna").
 * Size it with a font-size class. A "\n" in the text starts a new line.
 */
export default function Signature({
  text = "K. Manna",
  label = text === "K. Manna" ? "Koustav Manna" : undefined,
  className = "",
  once = false,
  onWritten,
}: {
  text?: string;
  label?: string;
  className?: string;
  once?: boolean;
  /** called once the text and its underline have been written */
  onWritten?: () => void;
}) {
  const id = useId();
  const ref = useRef<HTMLSpanElement>(null);
  // 0 = not written yet (held at the start), then one more per writing
  const [take, setTake] = useState(0);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    let visible = false;
    let written = false;
    let away = true; // so the first time it is seen counts as coming into view
    // while the intro curtain is up, only the curtain's own signature writes
    const covered = () =>
      document.documentElement.hasAttribute("data-intro") && !el.closest("[data-intro-curtain]");
    const io = new IntersectionObserver(([e]) => {
      visible = e.isIntersecting;
      if (!visible) away = !(once && written);
      else if (away && !covered()) {
        away = false;
        written = true;
        setTake((t) => t + 1);
      }
    });
    let live = true;
    // a line revealed in the font must wait for the font; traced lines need no font
    if (text.split("\n").every((line) => PEN_LINES[line])) io.observe(el);
    else document.fonts.ready.then(() => live && io.observe(el));
    const onIntro = () => {
      if (!visible || (once && written)) return;
      away = false;
      written = true;
      setTake((t) => t + 1);
    };
    window.addEventListener("km:intro-done", onIntro);
    return () => {
      live = false;
      io.disconnect();
      window.removeEventListener("km:intro-done", onIntro);
    };
  }, [text, once]);
  const held = take === 0 ? "paused" : undefined;

  let at = START;
  const lines = text.split("\n").map((line) => {
    const pen = PEN_LINES[line];
    const t = { line, pen, delay: at, time: pen ? pen.seconds : lineTime(line) };
    at += t.time;
    return t;
  });
  const uid = id.replace(/:/g, "");

  const done = useRef(onWritten);
  done.current = onWritten;
  const total = at - UNDERLINE_LEAD + UNDERLINE_TIME;
  useEffect(() => {
    if (!take) return;
    const t = window.setTimeout(() => done.current?.(), total * 1000);
    return () => window.clearTimeout(t);
  }, [take, total]);

  return (
    // data-signature: three taps open the guest pen (GuestPen.tsx); the cursor
    // grows over it as the only hint
    <span ref={ref} data-signature data-cursor className={`relative inline-block touch-manipulation select-none ${className}`}>
      <span className="sr-only">{label ?? text.replace(/\n/g, " ")}</span>
      {/* a new key restarts the animations */}
      <span key={`text-${take}`} aria-hidden className="signature">
        {lines.map(({ line, pen, delay, time }, i) =>
          pen ? (
            <Written key={i} pen={pen} delay={delay} held={held} id={`${uid}-${i}`} />
          ) : (
            <span
              key={i}
              className="signature-line"
              style={{ animationDelay: `${delay}s`, animationDuration: `${time}s`, animationPlayState: held }}
            >
              {line}
            </span>
          ),
        )}
      </span>
      <Flourish
        key={`stroke-${take}`}
        className="signature-stroke"
        style={{ animationDelay: `${at - UNDERLINE_LEAD}s`, animationPlayState: held }}
      />
    </span>
  );
}

export const FLOURISH = "M2 30 C 150 14, 380 4, 598 6 C 400 9, 170 20, 6 34 Q 0 33, 2 30 Z";

/** The pen stroke under a signature, 600 by 40. */
export function Flourish({ className, style }: { className: string; style?: React.CSSProperties }) {
  const metal = useId();
  return (
    <svg aria-hidden viewBox="0 0 600 40" className={className} style={style}>
      <defs>
        <linearGradient id={metal} x1="0" x2="1">
          <stop offset="0" style={{ stopColor: "var(--metal-1)" }} />
          <stop offset="0.3" style={{ stopColor: "var(--metal-2)" }} />
          <stop offset="0.65" style={{ stopColor: "var(--metal-3)" }} />
          <stop offset="1" style={{ stopColor: "var(--metal-4)" }} />
        </linearGradient>
      </defs>
      <path fill={`url(#${metal})`} d={FLOURISH} />
    </svg>
  );
}

const STOPS = [0, 0.28, 0.58, 0.8, 1];

/** One traced line: the glyphs, shown only where the pen strokes have been. */
function Written({ pen, delay, held, id }: { pen: PenLine; delay: number; held?: "paused"; id: string }) {
  const [x, y, w, h] = pen.box;
  return (
    <svg
      viewBox={`${x} ${y} ${w} ${h}`}
      className="signature-pen"
      style={{ width: `${w / 1000}em`, height: `${h / 1000}em` }}
    >
      <defs>
        {/* the --metal gradient, in the line's own coordinates */}
        <linearGradient id={`${id}g`} gradientUnits="userSpaceOnUse" x1={x} y1={y} x2={x + w} y2={y + h * 0.27}>
          {STOPS.map((o, i) => (
            <stop key={o} offset={o} style={{ stopColor: `var(--metal-${i + 1})` }} />
          ))}
        </linearGradient>
        <mask id={`${id}m`} maskUnits="userSpaceOnUse" x={x} y={y} width={w} height={h}>
          {pen.strokes.map((s, i) => (
            <path
              key={i}
              d={s.d}
              pathLength={1}
              strokeWidth={s.w}
              className="pen-stroke"
              style={{ animationDelay: `${delay + s.t}s`, animationDuration: `${s.s}s`, animationPlayState: held }}
            />
          ))}
        </mask>
      </defs>
      <path d={pen.ink} fill={`url(#${id}g)`} mask={`url(#${id}m)`} />
      {/* the finished line, faded in over the last of the pen's gaps */}
      <path
        d={pen.ink}
        fill={`url(#${id}g)`}
        className="pen-settle"
        style={{ animationDelay: `${delay + pen.seconds}s`, animationPlayState: held }}
      />
    </svg>
  );
}
