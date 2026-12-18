"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import Image from "next/image";
import { usePathname } from "next/navigation";
import { AnimatePresence, motion } from "framer-motion";
import Signature from "./Signature";

const WORDS = ["webdev", "mlops", "ai/ml"];
// the signature takes the colour of the page it opens on (Others stays gold)
const METAL: Record<string, string> = {
  "/": "metal-silver",
  "/webdev": "metal-blue",
  "/ai-ml": "metal-purple",
};
const TRAVEL = 32; // knob travel: track(64) - padding(8) - knob(24)

export default function Loader() {
  const [done, setDone] = useState(false);
  const [reduced, setReduced] = useState(false);
  const [on, setOn] = useState(false);
  const [signed, setSigned] = useState(false);
  const played = useRef(false); // the intro actually played (not skipped as already seen)
  const metal = METAL[usePathname()] ?? "";

  const finish = useCallback(() => {
    setDone(true);
    try {
      sessionStorage.setItem("km_intro", "1");
    } catch {
      /* storage may be blocked — ignore */
    }
    document.body.style.overflow = "";
  }, []);

  useEffect(() => {
    let seen = false;
    try {
      seen = !!sessionStorage.getItem("km_intro");
    } catch {
      seen = false;
    }

    const prefersReduced =
      typeof window !== "undefined" &&
      window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    setReduced(prefersReduced);

    if (seen) {
      setDone(true);
      return;
    }

    played.current = true;
    document.body.style.overflow = "hidden";
    document.documentElement.setAttribute("data-intro", ""); // holds the page's signature back

    if (prefersReduced) {
      setOn(true);
      const t = window.setTimeout(finish, 450);
      return () => {
        window.clearTimeout(t);
        document.body.style.overflow = "";
      };
    }

    // the curtain lifts once the signature is written (below); this is the
    // backstop in case that never comes
    const close = window.setTimeout(finish, 6000);
    return () => {
      window.clearTimeout(close);
      document.body.style.overflow = "";
    };
  }, [finish]);

  // signature written: flip the switch on, leave it a beat, lift the curtain
  useEffect(() => {
    if (!signed) return;
    setOn(true);
    const close = window.setTimeout(finish, 650);
    return () => window.clearTimeout(close);
  }, [signed, finish]);

  return (
    // once the curtain is fully up, the page's signature writes itself again, now in view
    <AnimatePresence
      onExitComplete={() => {
        if (!played.current) return; // skipped: the page's signature is already writing
        document.documentElement.removeAttribute("data-intro");
        window.dispatchEvent(new Event("km:intro-done"));
      }}
    >
      {!done && (
        <motion.div
          key="loader"
          data-intro-curtain
          className={`${metal} fixed inset-0 z-[100] flex flex-col items-center justify-center bg-bg`}
          initial={{ opacity: 1 }}
          exit={reduced ? { opacity: 0 } : { y: "-100%" }}
          transition={{ duration: 0.7, ease: [0.76, 0, 0.24, 1] }}
        >
          <div className="bg-grid pointer-events-none absolute inset-0 opacity-40" />

          <div className="relative flex flex-col items-center">
            <motion.div
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.5 }}
              className="h-12 w-12 overflow-hidden rounded-[5px] border border-line-strong"
            >
              <Image src="/avatar-face.webp" alt="" width={48} height={48} priority className="h-full w-full" />
            </motion.div>

            <div className="mt-6 overflow-hidden">
              <motion.p
                initial={{ y: "110%" }}
                animate={{ y: 0 }}
                transition={{ duration: 0.6, ease: [0.22, 1, 0.36, 1], delay: 0.1 }}
              >
                <Signature className="text-6xl" onWritten={() => setSigned(true)} />
              </motion.p>
            </div>

            <div className="mt-5 flex items-center gap-2 font-mono text-[11px] uppercase tracking-widest2 text-fg-faint">
              {WORDS.map((w, i) => (
                <span key={w}>
                  {w}
                  {i < WORDS.length - 1 && <span className="ml-2 text-line-strong">·</span>}
                </span>
              ))}
            </div>

            {/* toggle — flips on, then the curtain lifts */}
            <div className="mt-8 flex items-center gap-3">
              <span
                className="font-mono text-[10px] uppercase tracking-widest2 transition-colors duration-300"
                style={{ color: on ? "var(--fg-faint)" : "var(--fg-mute)" }}
              >
                off
              </span>

              <div
                className="relative flex h-8 w-16 items-center rounded-full border border-line-strong p-1"
                style={{
                  background: on ? "var(--fg)" : "transparent",
                  transition: "background 0.45s ease",
                }}
              >
                <span
                  className="block h-6 w-6 rounded-full"
                  style={{
                    background: on ? "var(--bg)" : "var(--fg-mute)",
                    transform: on ? `translateX(${TRAVEL}px)` : "translateX(0)",
                    transition: reduced
                      ? "none"
                      : "transform 0.55s cubic-bezier(0.34, 1.56, 0.64, 1), background 0.45s ease",
                  }}
                />
              </div>

              <span
                className="font-mono text-[10px] uppercase tracking-widest2 transition-colors duration-300"
                style={{ color: on ? "var(--fg)" : "var(--fg-faint)" }}
              >
                on
              </span>
            </div>
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
