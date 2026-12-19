"use client";

import { useEffect, useRef, useState } from "react";
import { usePathname } from "next/navigation";
import type { World } from "@/enhanced/world";
import { BUSY, remember, remembered, setEnhance, useEnhance } from "@/lib/enhance";

/** Black over everything but the navbar, while one site is swapped for the other. */
const veil = (down: boolean) => {
  document.documentElement.toggleAttribute("data-veil", down);
  return new Promise<void>((r) => setTimeout(r, down ? 420 : 0));
};

/**
 * Draws the enhanced site behind the page while it is switched on. The 3D
 * code is a separate download that starts only then. html[data-enhanced]
 * restyles the page for it (app/enhanced.css).
 */
export default function EnhancedLayer() {
  const { state } = useEnhance();
  const wanted = state === "loading" || state === "on" || state === "leaving";
  const canvas = useRef<HTMLCanvasElement>(null);
  const world = useRef<World | null>(null);
  const path = usePathname();
  const pathNow = useRef(path);

  useEffect(() => {
    if (remembered()) setEnhance({ state: "loading", progress: 0 });
  }, []);

  useEffect(() => {
    if (!wanted) return;
    const root = document.documentElement;
    let live = true;
    (async () => {
      try {
        const { createWorld } = await import("@/enhanced/world");
        if (!live) return;
        setEnhance({ progress: 0.12 });
        const from = pathNow.current;
        const made = await createWorld(canvas.current!, from, (progress) => live && setEnhance({ progress }));
        if (!live) return made.dispose();
        world.current = made;
        await veil(true);
        if (!live) return;
        root.setAttribute("data-enhanced", "");
        window.scrollTo({ top: 0, behavior: "instant" }); // the show starts at the title
        if (pathNow.current !== from) made.route(pathNow.current);
        made.begin();
        veil(false);
        setEnhance({ state: "on", progress: 1 });
      } catch (err) {
        console.error("enhance:", err);
        if (!live) return;
        remember(false);
        setEnhance({ state: "failed", progress: 0 });
      }
    })();
    return () => {
      live = false;
      veil(false);
      if (!world.current) return;
      // keep the reader at the section they were on
      const here = Array.from(document.querySelectorAll<HTMLElement>("main [data-scene]"))
        .filter((el) => el.getBoundingClientRect().top < window.innerHeight / 2)
        .pop();
      const top = window.scrollY < window.innerHeight / 2;
      root.removeAttribute("data-enhanced");
      world.current.dispose();
      world.current = null;
      if (!top) here?.scrollIntoView({ behavior: "instant" });
    };
  }, [wanted]);

  // switched off: to black first, then back to the flat page
  useEffect(() => {
    if (state !== "leaving") return;
    let here = true;
    veil(true).then(() => here && setEnhance({ state: "off", progress: 0 }));
    return () => void (here = false);
  }, [state]);

  // the first time there is dust to play with, say so, until it's been held once
  const [hint, setHint] = useState(false);
  const note = useRef<HTMLParagraphElement>(null);
  useEffect(() => {
    const c = canvas.current;
    if (state !== "on" || !c || !matchMedia("(hover: hover) and (pointer: fine)").matches) return;
    let timer = 0;
    const hide = () => setHint(false);
    const show = () => { setHint(true); timer = window.setTimeout(hide, 7000); };
    const follow = (e: PointerEvent) => {
      if (!note.current) return;
      note.current.style.transform = `translate(${e.clientX + 26}px, ${e.clientY - 11}px)`;
      note.current.style.visibility = (e.target as Element).closest?.(BUSY) ? "hidden" : "";
    };
    window.addEventListener("pointermove", follow, { passive: true });
    c.addEventListener("dust", show);
    c.addEventListener("held", hide);
    return () => {
      clearTimeout(timer);
      hide();
      window.removeEventListener("pointermove", follow);
      c.removeEventListener("dust", show);
      c.removeEventListener("held", hide);
    };
  }, [state]);

  useEffect(() => {
    if (pathNow.current === path) return;
    pathNow.current = path;
    world.current?.route(path);
  }, [path]);

  // cards lean towards the pointer, and catch its light
  useEffect(() => {
    if (state !== "on" || !matchMedia("(hover: hover) and (prefers-reduced-motion: no-preference)").matches) return;
    let card: HTMLElement | null = null;
    const move = (e: PointerEvent) => {
      const over = (e.target as Element).closest?.<HTMLElement>(".card, .stack") ?? null;
      if (card !== over) ["--rx", "--ry"].forEach((v) => card?.style.removeProperty(v));
      card = over;
      if (!card) return;
      const r = card.getBoundingClientRect();
      const x = (e.clientX - r.left) / r.width, y = (e.clientY - r.top) / r.height;
      card.style.setProperty("--rx", `${((0.5 - y) * 6).toFixed(2)}deg`);
      card.style.setProperty("--ry", `${((x - 0.5) * 6).toFixed(2)}deg`);
      card.style.setProperty("--gx", `${(x * 100).toFixed(1)}%`);
      card.style.setProperty("--gy", `${(y * 100).toFixed(1)}%`);
    };
    window.addEventListener("pointermove", move, { passive: true });
    return () => window.removeEventListener("pointermove", move);
  }, [state]);

  return (
    <>
      {wanted && <canvas ref={canvas} aria-hidden className="enhanced-canvas" />}
      <div aria-hidden className="enhanced-veil" />
      <p ref={note} aria-hidden className="enhanced-hint" data-show={hint || undefined}>press and hold</p>
    </>
  );
}
