"use client";

import { useCallback, useEffect, useRef, useState, type FormEvent } from "react";
import { AnimatePresence, motion } from "framer-motion";
import Signature, { Flourish, FLOURISH } from "./Signature";
import { PEN_LINES } from "./signature-strokes";
import { GUEST_LIMITS } from "@/lib/guest";

/**
 * Easter egg. Tap any signature on the site three times (or type "sign") and
 * the visitor gets the pen: a dark sheet with the name written on it and room
 * to sign next to it in the same metallic ink. Their autograph gets an
 * underline and a word back, and can be saved as a picture. It stays in the
 * browser unless they write their name and send it (app/api/sign).
 */

const TAPS = 3;
const TAP_GAP = 600; // ms allowed between two taps
const WORD = "sign";
const REST = 900; // ms with the pen up before the autograph is underlined
const NOTE = "Absolute genius, nice to meet you buddy";

type Point = { x: number; y: number; p: number }; // p: pen pressure, 1 for mouse and touch
// the underline, and where the note goes: below it, or above the ink if there is no room
type Line = { x: number; y: number; w: number; note: { top: number } | { bottom: number } };
type Vars = Record<string, string>;

const INHERITED = ["--metal", "--metal-1", "--metal-2", "--metal-3", "--metal-4", "--metal-5", "--accent"];

/** The colours in use where the signature sits, so the sheet matches its page. */
function coloursAt(el: Element): Vars {
  const style = getComputedStyle(el);
  return Object.fromEntries(INHERITED.map((v) => [v, style.getPropertyValue(v).trim()]));
}

export default function GuestPen({ keepsNames }: { keepsNames: boolean }) {
  const [vars, setVars] = useState<Vars | null>(null);
  const close = useCallback(() => setVars(null), []);

  useEffect(() => {
    console.log("%cPsst. Tap my signature three times.", "font: italic 16px Georgia, serif; color: #c8901f");

    const open = (el: Element) => {
      if (document.documentElement.hasAttribute("data-intro")) return; // the intro is still playing
      setVars((v) => v ?? coloursAt(el));
    };

    let taps = 0;
    let last = 0;
    const onClick = (e: MouseEvent) => {
      const el = (e.target as Element).closest?.("[data-signature]");
      if (!el || el.closest("[data-guest-pen]")) {
        taps = 0;
        return;
      }
      taps = e.timeStamp - last < TAP_GAP ? taps + 1 : 1;
      last = e.timeStamp;
      if (taps < TAPS) return;
      taps = 0;
      open(el);
    };

    let typed = "";
    const onKey = (e: KeyboardEvent) => {
      const t = e.target as HTMLElement;
      if (e.ctrlKey || e.metaKey || e.altKey || t.closest?.("input, textarea, select, [contenteditable]")) {
        typed = "";
        return;
      }
      if (e.key.length !== 1) return;
      typed = (typed + e.key.toLowerCase()).slice(-WORD.length);
      if (typed !== WORD) return;
      typed = "";
      open(document.querySelector("main [data-signature]") ?? document.documentElement);
    };

    document.addEventListener("click", onClick);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("click", onClick);
      document.removeEventListener("keydown", onKey);
    };
  }, []);

  return <AnimatePresence>{vars && <Sheet key="sheet" vars={vars} keepsNames={keepsNames} onClose={close} />}</AnimatePresence>;
}

/** A pointed pen: thin going up, thick coming down, like the signature's own. */
class Nib {
  private last?: Point;
  private mid?: Point;
  private w: number;
  private dot = true;

  constructor(private ctx: CanvasRenderingContext2D, private thin: number, private thick: number) {
    this.w = thin;
  }

  to(p: Point) {
    if (!this.last || !this.mid) {
      this.last = this.mid = p;
      return;
    }
    const dx = p.x - this.last.x;
    const dy = p.y - this.last.y;
    const len = Math.hypot(dx, dy);
    if (len < 2) return;
    this.dot = false;
    const down = Math.max(0, 0.25 + 0.75 * (dy / len));
    const target = (this.thin + (this.thick - this.thin) * down) * p.p;
    const w = this.w + (target - this.w) * (1 - Math.exp(-len / 14)); // no sudden jumps in width
    const mid = { x: this.last.x + dx / 2, y: this.last.y + dy / 2, p: p.p };
    this.curve(this.mid, this.last, mid, w);
    this.last = p;
    this.mid = mid;
  }

  lift() {
    if (!this.last || !this.mid) return;
    if (!this.dot) return this.curve(this.mid, this.last, this.last, this.thin * 0.6);
    this.ctx.beginPath();
    this.ctx.arc(this.last.x, this.last.y, this.thick * 0.55, 0, Math.PI * 2);
    this.ctx.fill();
  }

  private curve(a: Point, c: Point, b: Point, w: number) {
    const { ctx } = this;
    const n = Math.max(1, Math.ceil((Math.hypot(c.x - a.x, c.y - a.y) + Math.hypot(b.x - c.x, b.y - c.y)) / 1.5));
    let { x, y } = a;
    for (let i = 1; i <= n; i++) {
      const t = i / n;
      const u = 1 - t;
      ctx.beginPath();
      ctx.moveTo(x, y);
      x = u * u * a.x + 2 * u * t * c.x + t * t * b.x;
      y = u * u * a.y + 2 * u * t * c.y + t * t * b.y;
      ctx.lineTo(x, y);
      ctx.lineWidth = this.w + (w - this.w) * t;
      ctx.stroke();
    }
    this.w = w;
  }
}

function Sheet({ vars, keepsNames, onClose }: { vars: Vars; keepsNames: boolean; onClose: () => void }) {
  const sheet = useRef<HTMLDivElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const slot = useRef<HTMLDivElement>(null);
  // ink is kept relative to the slot, so it stays put when the window changes
  const strokes = useRef<Point[][]>([]);
  const nib = useRef<Nib | null>(null);
  const rest = useRef(0);
  const [signed, setSigned] = useState(false);
  const [line, setLine] = useState<Line | null>(null);
  const [met, setMet] = useState(false); // they have finished signing at least once

  /** Readies a context whose origin is the slot's corner. */
  const ink = useCallback(
    (ctx: CanvasRenderingContext2D) => {
      const { width, height } = slot.current!.getBoundingClientRect();
      const metal = ctx.createLinearGradient(0, 0, width, height * 0.27);
      [0, 0.28, 0.58, 0.8, 1].forEach((o, i) => metal.addColorStop(o, vars[`--metal-${i + 1}`]));
      ctx.strokeStyle = ctx.fillStyle = metal;
      ctx.lineCap = "round";
      const size = Math.min(1, 0.6 + width / 1000);
      return () => new Nib(ctx, 1.5 * size, 6 * size);
    },
    [vars],
  );

  const replay = useCallback(
    (ctx: CanvasRenderingContext2D) => {
      const pen = ink(ctx);
      for (const s of strokes.current) {
        const n = pen();
        s.forEach((p) => n.to(p));
        n.lift();
      }
      return pen;
    },
    [ink],
  );

  const newPen = useRef<() => Nib>();

  useEffect(() => {
    const fit = () => {
      const c = canvas.current!;
      const s = slot.current!.getBoundingClientRect();
      const ratio = Math.min(window.devicePixelRatio || 1, 3);
      c.width = c.clientWidth * ratio;
      c.height = c.clientHeight * ratio;
      const ctx = c.getContext("2d")!;
      ctx.setTransform(ratio, 0, 0, ratio, s.left * ratio, s.top * ratio);
      nib.current = null; // a resize mid-stroke ends the stroke
      newPen.current = replay(ctx);
    };
    fit();
    const ro = new ResizeObserver(fit);
    ro.observe(canvas.current!);
    ro.observe(slot.current!);
    return () => ro.disconnect();
  }, [replay]);

  // the page behind waits: no scrolling, no focus, no clicks
  useEffect(() => {
    const site = document.querySelector<HTMLElement>("[data-site]");
    const before = document.activeElement as HTMLElement | null;
    if (site) site.inert = true;
    document.body.style.overflow = "hidden";
    sheet.current?.focus({ preventScroll: true });
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", onKey);
    return () => {
      window.removeEventListener("keydown", onKey);
      window.clearTimeout(rest.current);
      if (site) site.inert = false;
      document.body.style.overflow = "";
      before?.focus?.({ preventScroll: true });
    };
  }, [onClose]);

  const at = (e: { clientX: number; clientY: number; pressure: number; pointerType: string }): Point => {
    const s = slot.current!.getBoundingClientRect();
    return {
      x: e.clientX - s.left,
      y: e.clientY - s.top,
      p: e.pointerType === "pen" ? 0.5 + e.pressure : 1,
    };
  };

  const down = (e: React.PointerEvent) => {
    if (!e.isPrimary || e.button !== 0 || !newPen.current) return;
    canvas.current!.setPointerCapture(e.pointerId);
    window.clearTimeout(rest.current);
    setLine(null);
    setSigned(true);
    const p = at(e);
    strokes.current.push([p]);
    nib.current = newPen.current();
    nib.current.to(p);
  };

  const move = (e: React.PointerEvent) => {
    if (!nib.current || !e.isPrimary) return;
    // every point the pointer passed through, not just one per frame
    const all = e.nativeEvent.getCoalescedEvents?.() ?? [];
    for (const ev of all.length ? all : [e.nativeEvent]) {
      const p = at(ev);
      strokes.current[strokes.current.length - 1].push(p);
      nib.current.to(p);
    }
  };

  const up = (e: React.PointerEvent) => {
    if (!nib.current || !e.isPrimary) return;
    nib.current.lift();
    nib.current = null;
    rest.current = window.setTimeout(() => {
      const b = bounds(strokes.current);
      if (b.r - b.l < 40) return; // a stray dot, not a signature
      const s = slot.current!.getBoundingClientRect();
      const under = b.b + b.drop + 16;
      const fits = s.top + under + 90 < window.innerHeight - 150; // the buttons' share
      setLine({
        x: b.l,
        y: b.b + 4,
        w: b.r - b.l,
        note: fits ? { top: under } : { bottom: s.height - b.t + 16 },
      });
      setMet(true);
    }, REST);
  };

  const clear = () => {
    window.clearTimeout(rest.current);
    strokes.current = [];
    setLine(null);
    setSigned(false);
    setMet(false);
    const c = canvas.current!;
    const ctx = c.getContext("2d")!;
    ctx.save();
    ctx.resetTransform();
    ctx.clearRect(0, 0, c.width, c.height);
    ctx.restore();
  };

  const save = () => {
    const s = slot.current!.getBoundingClientRect();
    const name = sheet.current!.querySelector(".signature-pen")!.getBoundingClientRect();
    const under = sheet.current!.querySelector(".signature-stroke")!.getBoundingClientRect();
    const b = bounds(strokes.current);
    const pad = 56;
    const left = Math.min(name.left, s.left + b.l) - pad;
    const top = Math.min(name.top, s.top + b.t) - pad;
    const width = Math.max(name.right, under.right, s.left + b.r) + pad - left;
    const height = Math.max(name.bottom, under.bottom, s.top + b.b + b.drop) + pad + 28 - top;

    const out = document.createElement("canvas");
    out.width = width * 2;
    out.height = height * 2;
    const ctx = out.getContext("2d")!;
    ctx.scale(2, 2);
    ctx.fillStyle = "#0a0a0b";
    ctx.fillRect(0, 0, width, height);

    const metal = (x0: number, y0: number, x1: number, y1: number, stops: number[]) => {
      const g = ctx.createLinearGradient(x0, y0, x1, y1);
      stops.forEach((o, i) => g.addColorStop(o, vars[`--metal-${i + 1}`]));
      return g;
    };
    const flourish = (x: number, y: number, w: number) => {
      ctx.save();
      ctx.translate(x, y);
      ctx.scale(w / 600, w / 600);
      ctx.fillStyle = metal(0, 0, 600, 0, [0, 0.3, 0.65, 1]);
      ctx.fill(new Path2D(FLOURISH));
      ctx.restore();
    };

    ctx.translate(-left, -top); // from here on, in screen coordinates
    const pen = PEN_LINES["K. Manna"]!;
    const [x, y, w, h] = pen.box;
    ctx.save();
    ctx.translate(name.left, name.top);
    ctx.scale(name.width / w, name.height / h);
    ctx.translate(-x, -y);
    ctx.fillStyle = metal(x, y, x + w, y + h * 0.27, [0, 0.28, 0.58, 0.8, 1]);
    ctx.fill(new Path2D(pen.ink));
    ctx.restore();
    flourish(under.left, under.top, under.width);

    ctx.save();
    ctx.translate(s.left, s.top);
    replay(ctx);
    ctx.restore();
    if (line) flourish(s.left + line.x, s.top + line.y, line.w);

    ctx.fillStyle = "#9a9a93";
    ctx.font = "15px Arapey, Georgia, serif";
    ctx.textAlign = "center";
    ctx.fillText(window.location.host, left + width / 2, top + height - 26);

    out.toBlob((blob) => {
      if (!blob) return;
      const a = document.createElement("a");
      a.href = URL.createObjectURL(blob);
      a.download = "signed-with-koustav-manna.png";
      a.click();
      window.setTimeout(() => URL.revokeObjectURL(a.href), 10_000);
    });
  };

  return (
    <motion.div
      ref={sheet}
      role="dialog"
      aria-modal="true"
      aria-label="Sign next to Koustav Manna"
      tabIndex={-1}
      data-guest-pen
      data-lenis-prevent
      className="fixed inset-0 z-[80] select-none bg-bg outline-none"
      style={vars as React.CSSProperties}
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      transition={{ duration: 0.35 }}
    >
      <div className="flex h-full flex-col items-center justify-center gap-10 px-6 pb-28 pt-20 md:flex-row md:gap-16">
        <Signature className="text-[clamp(4.5rem,11vw,9rem)]" />
        <div ref={slot} className="relative h-40 w-full max-w-sm md:h-56 md:max-w-md">
          <div
            className="absolute inset-x-0 bottom-6 flex items-end gap-3 border-b border-line-strong pb-2 text-fg-mute transition-opacity duration-300"
            style={{ opacity: signed ? 0 : 1 }}
          >
            <span aria-hidden>×</span> Sign here
          </div>
          {line && (
            <div key={`${line.x}-${line.y}-${line.w}`}>
              <Flourish className="guest-stroke" style={{ left: line.x, top: line.y, width: line.w }} />
              <motion.div
                role="status"
                className="absolute inset-x-0 flex justify-center"
                style={line.note}
                initial={{ opacity: 0, y: 28 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.9, delay: 0.6, ease: [0.22, 1, 0.36, 1] }}
              >
                <p className="guest-note text-balance text-center text-xl text-fg sm:text-2xl">{NOTE}</p>
              </motion.div>
            </div>
          )}
        </div>
      </div>

      <canvas
        ref={canvas}
        data-pen
        className="absolute inset-0 h-full w-full cursor-crosshair touch-none"
        onPointerDown={down}
        onPointerMove={move}
        onPointerUp={up}
        onPointerCancel={up}
      />

      <p className="pointer-events-none absolute inset-x-0 top-8 px-6 text-center text-lg text-fg">
        You found my pen. Sign next to me.
      </p>
      <div className="pointer-events-none absolute inset-x-0 bottom-8 flex flex-wrap items-center justify-center gap-3 px-6 [&>*]:pointer-events-auto">
        {met && keepsNames && <NameForm strokes={strokes} />}
        {signed && (
          <>
            <button type="button" onClick={save} className="btn btn-solid">Save picture</button>
            <button type="button" onClick={clear} className="btn btn-ghost">Start over</button>
          </>
        )}
        <button type="button" onClick={onClose} className="btn btn-ghost">Close</button>
      </div>
    </motion.div>
  );
}

/** Asks who signed, and sends the name with the signature. */
function NameForm({ strokes }: { strokes: React.MutableRefObject<Point[][]> }) {
  const [status, setStatus] = useState<"idle" | "sending" | "sent">("idle");
  const [error, setError] = useState("");
  const [name, setName] = useState("");

  async function onSubmit(e: FormEvent) {
    e.preventDefault();
    if (status === "sending") return;
    setStatus("sending");
    setError("");
    try {
      const res = await fetch("/api/sign", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name, strokes: compact(strokes.current) }),
      });
      if (res.ok) return setStatus("sent");
      const body = await res.json().catch(() => null);
      setError(body?.error ?? "Your signature couldn't be saved.");
    } catch {
      setError("Your signature couldn't be saved. Check your connection and try again.");
    }
    setStatus("idle");
  }

  if (status === "sent") {
    return (
      <p role="status" className="w-full text-center text-lg text-fg sm:w-auto sm:pr-4">
        Got it, {name.trim()}. Thanks for signing.
      </p>
    );
  }
  return (
    <form onSubmit={onSubmit} className="flex w-full max-w-sm flex-wrap justify-center gap-3 sm:w-auto sm:max-w-none">
      {error && <p role="alert" className="w-full text-center text-sm text-fg">{error}</p>}
      <input
        aria-label="Your name"
        placeholder="Who signed? Your name"
        value={name}
        onChange={(e) => setName(e.target.value)}
        required
        maxLength={GUEST_LIMITS.name}
        autoComplete="name"
        className="h-[2.9rem] min-w-0 flex-1 select-text rounded-[2px] border border-line-strong bg-bg px-3.5 text-base text-fg placeholder:text-fg-mute focus:border-fg sm:w-60 sm:flex-none"
      />
      <button type="submit" disabled={status === "sending"} className="btn btn-solid disabled:opacity-60">
        {status === "sending" ? "Sending…" : "Send it to me"}
      </button>
    </form>
  );
}

/** The strokes as whole numbers, thinned out until they fit the limit. */
function compact(strokes: Point[][]) {
  for (let gap = 3; ; gap *= 1.4) {
    const out = strokes.slice(0, GUEST_LIMITS.strokes).map((s) => {
      let last = s[0];
      const flat = [Math.round(last.x), Math.round(last.y)];
      for (const p of s) {
        if (Math.hypot(p.x - last.x, p.y - last.y) < gap) continue;
        flat.push(Math.round(p.x), Math.round(p.y));
        last = p;
      }
      return flat;
    });
    if (out.reduce((n, s) => n + s.length / 2, 0) <= GUEST_LIMITS.points) return out;
  }
}

/** The box around the ink, and how far below it the underline reaches. */
function bounds(strokes: Point[][]) {
  const all = strokes.flat();
  let [l, t, r, b] = [Infinity, Infinity, -Infinity, -Infinity];
  for (const p of all) {
    l = Math.min(l, p.x);
    t = Math.min(t, p.y);
    r = Math.max(r, p.x);
    b = Math.max(b, p.y);
  }
  return { l, t, r, b, drop: 4 + ((r - l) * 40) / 600 };
}
