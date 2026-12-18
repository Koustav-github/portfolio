"use client";

import { useCallback, useEffect, useId, useRef, useState, type RefObject } from "react";
import { animate, motion, useMotionValue, useReducedMotion, useTransform } from "framer-motion";

// the edge in front moves first and the one behind catches up, so the pill
// stretches as it travels, like ink being pulled along. Each move starts from
// rest: the speed measured after a dropped frame can be wild, and would throw
// the pill past its target and out of the navbar
const LEAD = { type: "spring", stiffness: 520, damping: 42, velocity: 0 } as const;
const TRAIL = { type: "spring", stiffness: 190, damping: 27, velocity: 0 } as const;

/**
 * The marker behind the desktop menu. It rests on the current page, follows
 * the pointer (or keyboard focus) to any other item, and goes back when the
 * pointer leaves. Under the label is a pen stroke in that page's metal, the
 * same stroke that underlines the signature, written again on each new page.
 * Items are the list's children with a `data-metal` attribute ("" is gold).
 */
export default function NavSlider({
  list,
  current,
}: {
  list: RefObject<HTMLUListElement>;
  /** href of the current page's item */
  current?: string;
}) {
  const id = useId();
  const still = useReducedMotion();
  const left = useMotionValue(0);
  const right = useMotionValue(0);
  const width = useTransform([left, right], ([a, b]: number[]) => Math.max(0, b - a));
  const [metal, setMetal] = useState<string | null>(null); // null = nothing to mark
  const at = useRef<HTMLElement | null>(null); // the item it is on, or on its way to

  const moveTo = useCallback(
    (item: HTMLElement | null | undefined, jump = false) => {
      if (!item) {
        at.current = null;
        setMetal(null);
        return;
      }
      // moving across the letters of one label isn't a new move
      if (item === at.current && !jump) return;
      const l = item.offsetLeft;
      const r = l + item.offsetWidth;
      if (jump || still || !at.current) {
        left.jump(l);
        right.jump(r);
      } else {
        const forward = l > left.get();
        animate(left, l, forward ? TRAIL : LEAD);
        animate(right, r, forward ? LEAD : TRAIL);
      }
      at.current = item;
      setMetal(item.dataset.metal ?? "");
    },
    [left, right, still],
  );

  useEffect(() => {
    const ul = list.current;
    if (!ul) return;
    const home = () =>
      current ? ul.querySelector<HTMLElement>(`[data-metal]:has(> a[href="${current}"])`) : null;
    const over = (e: Event) => {
      const item = (e.target as Element).closest<HTMLElement>("[data-metal]");
      if (item) moveTo(item);
    };
    const back = () => moveTo(home());
    const blur = (e: FocusEvent) => !ul.contains(e.relatedTarget as Node | null) && back();

    back();
    // label widths change when the font arrives or the window crosses a breakpoint
    const ro = new ResizeObserver(() => moveTo(home(), true));
    ro.observe(ul);
    ul.addEventListener("pointerover", over);
    ul.addEventListener("pointerleave", back);
    ul.addEventListener("focusin", over);
    ul.addEventListener("focusout", blur);
    return () => {
      ro.disconnect();
      ul.removeEventListener("pointerover", over);
      ul.removeEventListener("pointerleave", back);
      ul.removeEventListener("focusin", over);
      ul.removeEventListener("focusout", blur);
    };
  }, [list, current, moveTo]);

  return (
    <motion.li
      aria-hidden
      className={`nav-slider ${metal ?? ""}`}
      style={{ x: left, width, opacity: metal === null ? 0 : 1 }}
    >
      <svg key={current} viewBox="0 0 600 40" preserveAspectRatio="none" className="nav-slider__stroke">
        <defs>
          <linearGradient id={id} x1="0" x2="1">
            {[0, 0.3, 0.65, 1].map((o, i) => (
              <stop key={o} offset={o} style={{ stopColor: `var(--metal-${i + 1})` }} />
            ))}
          </linearGradient>
        </defs>
        <path fill={`url(#${id})`} d="M2 30 C 150 14, 380 4, 598 6 C 400 9, 170 20, 6 34 Q 0 33, 2 30 Z" />
      </svg>
    </motion.li>
  );
}
