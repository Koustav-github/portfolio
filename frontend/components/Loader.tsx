"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import Image from "next/image";
import { usePathname } from "next/navigation";
import { AnimatePresence, motion } from "framer-motion";
import Signature from "./Signature";

// the signature takes the colour of the page it opens on (Others stays gold)
const METAL: Record<string, string> = {
  "/": "metal-silver",
  "/webdev": "metal-blue",
  "/ai-ml": "metal-purple",
};

export default function Loader() {
  const [done, setDone] = useState(false);
  const [reduced, setReduced] = useState(false);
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

  // signature written: lift the curtain
  useEffect(() => {
    if (!signed) return;
    const close = window.setTimeout(finish, 200);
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
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
