"use client";

import { motion, type Variants } from "framer-motion";

const easeOut = [0.22, 1, 0.36, 1] as const;

export const fadeUp: Variants = {
  hidden: { opacity: 0, y: 22 },
  show: { opacity: 1, y: 0, transition: { duration: 0.6, ease: easeOut } },
};

export const fadeIn: Variants = {
  hidden: { opacity: 0 },
  show: { opacity: 1, transition: { duration: 0.7, ease: easeOut } },
};

export const stagger = (s = 0.08, d = 0): Variants => ({
  hidden: {},
  show: { transition: { staggerChildren: s, delayChildren: d } },
});

/**
 * A section whose children carry the shared variants. They render in their
 * final state: the page's motion is the hero's load sequence and the
 * signature, not a fade on every section scrolled into view.
 */
export default function Reveal({
  children,
  className = "",
  variants,
  as = "section",
  id,
  scene,
}: {
  children: React.ReactNode;
  className?: string;
  variants?: Variants;
  as?: "section" | "div";
  id?: string;
  /** what the enhanced site shows here (enhanced/scenes.ts) */
  scene?: string;
}) {
  const Comp = as === "div" ? motion.div : motion.section;
  return (
    <Comp id={id} data-scene={scene} variants={variants ?? stagger(0.1)} initial={false} animate="show" className={className}>
      {children}
    </Comp>
  );
}
