"use client";

import { useEffect, useState } from "react";
import { motion } from "framer-motion";
import { PenLine } from "lucide-react";
import { fadeUp } from "./Reveal";
import Signature from "./Signature";

const PAUSE = 1500; // ms between the signature being finished and the hint

/**
 * The name on the home page, with a quiet hint that visitors can sign too. It
 * fades in once the name is written; GuestPen.tsx opens from [data-open-pen].
 */
export default function HeroSignature() {
  const [written, setWritten] = useState(false);
  const [hint, setHint] = useState(false);

  useEffect(() => {
    if (!written) return;
    const t = window.setTimeout(() => setHint(true), PAUSE);
    return () => window.clearTimeout(t);
  }, [written]);

  return (
    <div className="relative w-fit">
      <motion.h1 variants={fadeUp}>
        <Signature className="text-[clamp(4.25rem,22vw,11rem)]" onWritten={() => setWritten(true)} />
      </motion.h1>
      {hint && (
        // in the gap under the name on a phone, beside it on wider screens
        <motion.button
          type="button"
          data-open-pen
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ duration: 1.2 }}
          className="absolute right-0 top-full flex items-center gap-2 whitespace-nowrap rounded-full border border-line-strong bg-[#0a0a0bcc] px-3.5 py-1.5 text-sm text-fg transition-colors hover:border-fg-faint md:bottom-[14%] md:left-full md:right-auto md:top-auto md:ml-4"
        >
          <PenLine size={14} aria-hidden /> psst, sign beside me
        </motion.button>
      )}
    </div>
  );
}
