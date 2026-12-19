"use client";

import { useEffect, useRef, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { PenLine } from "lucide-react";
import { fadeUp } from "./Reveal";
import Signature from "./Signature";

const LINGER = 2500; // ms the hint stays after the pointer leaves, time enough to reach it
const random = (from: number, to: number) => from + Math.floor(Math.random() * (to - from + 1));

/**
 * The name on the home page. Hovering it (or tapping it on a phone) now and
 * then brings up a quiet hint that visitors can sign too; GuestPen.tsx opens
 * from [data-open-pen].
 */
export default function HeroSignature() {
  const [hint, setHint] = useState(false);
  const written = useRef(false);
  const hoversLeft = useRef(0); // until the hint shows; 0 = not drawn yet
  const hide = useRef(0);

  useEffect(() => () => window.clearTimeout(hide.current), []);

  const enter = () => {
    window.clearTimeout(hide.current);
    if (hint || !written.current) return;
    if (!hoversLeft.current) hoversLeft.current = random(1, 3);
    hoversLeft.current -= 1;
    if (hoversLeft.current) return;
    hoversLeft.current = random(2, 4); // so never on two hovers in a row
    setHint(true);
  };
  const leave = () => {
    window.clearTimeout(hide.current);
    hide.current = window.setTimeout(() => setHint(false), LINGER);
  };

  return (
    <div data-name className="relative w-fit" onPointerEnter={enter} onPointerLeave={leave}>
      <motion.h1 variants={fadeUp}>
        <Signature className="text-[clamp(4.25rem,22vw,11rem)]" onWritten={() => (written.current = true)} />
      </motion.h1>
      <AnimatePresence>
        {hint && (
          // in the gap under the name on a phone, beside it on wider screens
          <motion.button
            type="button"
            data-open-pen
            initial={{ opacity: 0, y: 6 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 6 }}
            transition={{ duration: 0.35 }}
            className="absolute right-0 top-full -mt-1 flex items-center gap-2 whitespace-nowrap rounded-full border border-line-strong bg-[#0a0a0bcc] px-3.5 py-1.5 text-sm text-fg transition-colors hover:border-fg-faint md:bottom-[14%] md:left-full md:right-auto md:top-auto md:ml-4 md:mt-0"
          >
            <PenLine size={14} aria-hidden /> psst, sign beside me
          </motion.button>
        )}
      </AnimatePresence>
    </div>
  );
}
