"use client";

import { useEffect, useState } from "react";
import { motion, useMotionValue, useSpring } from "framer-motion";

const INTERACTIVE = "a, button, [role='button'], input, textarea, select, label, summary, [data-cursor]";

/**
 * Custom pointer: an instant dot + a trailing ring that adopts the active
 * domain accent (reads the cascading --accent under the pointer) and grows
 * over interactive elements. Over a [data-pen] surface it becomes a fountain
 * pen, its tip at the pointer. Mouse only; hidden on touch / reduced-motion.
 */
export default function Cursor() {
  const x = useMotionValue(-100);
  const y = useMotionValue(-100);
  const rx = useSpring(x, { stiffness: 350, damping: 28, mass: 0.4 });
  const ry = useSpring(y, { stiffness: 350, damping: 28, mass: 0.4 });

  const [enabled, setEnabled] = useState(false);
  const [visible, setVisible] = useState(false);
  const [hovering, setHovering] = useState(false);
  const [pen, setPen] = useState(false);
  const [accent, setAccent] = useState("var(--fg)");

  useEffect(() => {
    const fine = window.matchMedia("(pointer: fine)").matches;
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (!fine || reduced) return;
    setEnabled(true);
    document.documentElement.classList.add("cursor-none");

    const move = (e: PointerEvent) => {
      x.set(e.clientX);
      y.set(e.clientY);
      setVisible(true);
    };
    const over = (e: PointerEvent) => {
      const t = e.target as HTMLElement;
      if (!t || !t.closest) return;
      setHovering(!!t.closest(INTERACTIVE));
      setPen(!!t.closest("[data-pen]"));
      const a = getComputedStyle(t).getPropertyValue("--accent").trim();
      if (a) setAccent(a);
    };
    const leave = () => setVisible(false);

    window.addEventListener("pointermove", move, { passive: true });
    window.addEventListener("pointerover", over, { passive: true });
    document.documentElement.addEventListener("pointerleave", leave);
    return () => {
      window.removeEventListener("pointermove", move);
      window.removeEventListener("pointerover", over);
      document.documentElement.removeEventListener("pointerleave", leave);
      document.documentElement.classList.remove("cursor-none");
    };
  }, [x, y]);

  if (!enabled) return null;

  return (
    <>
      {/* trailing ring */}
      <motion.div
        aria-hidden
        className="pointer-events-none fixed left-0 top-0 z-[90]"
        style={{ x: rx, y: ry, opacity: visible && !pen ? 1 : 0 }}
      >
        <motion.div
          className="rounded-full border"
          style={{ borderColor: accent, translate: "-50% -50%" }}
          animate={{
            width: hovering ? 46 : 28,
            height: hovering ? 46 : 28,
            backgroundColor: hovering
              ? `color-mix(in srgb, ${accent} 12%, transparent)`
              : "rgba(0,0,0,0)",
          }}
          transition={{ type: "spring", stiffness: 300, damping: 24 }}
        />
      </motion.div>

      {/* instant dot */}
      <motion.div
        aria-hidden
        className="pointer-events-none fixed left-0 top-0 z-[90]"
        style={{ x, y, opacity: visible ? 1 : 0 }}
      >
        {pen ? (
          <svg width="44" height="44" viewBox="0 0 44 44" className="absolute bottom-0 left-0">
            {/* nib, its slit, and the barrel */}
            <path d="M0 44 L5 29 Q8 25 12 24 L20 32 Q19 36 15 39 Z" fill="#d5dae1" />
            <path d="M1 43 L10.5 33.5" stroke="#0a0a0b" strokeWidth="1" />
            <circle cx="11" cy="33" r="1.5" fill="#0a0a0b" />
            <path d="M13 23 L34 2 Q37 0 40 3 L41 4 Q44 7 42 10 L21 31 Z" fill="#2b2b30" stroke="#868e99" strokeWidth="0.8" />
          </svg>
        ) : (
          <motion.div
            className="rounded-full"
            style={{ backgroundColor: accent, translate: "-50% -50%" }}
            animate={{ width: hovering ? 5 : 6, height: hovering ? 5 : 6 }}
            transition={{ duration: 0.15 }}
          />
        )}
      </motion.div>
    </>
  );
}
