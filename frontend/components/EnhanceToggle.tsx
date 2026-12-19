"use client";

import { toggleEnhance, useEnhance } from "@/lib/enhance";

/** The switch in the navbar that turns the enhanced site on and off. */
export default function EnhanceToggle() {
  const { state, progress } = useEnhance();
  const loading = state === "loading";
  const on = state === "on" || loading;
  return (
    <button type="button" role="switch" aria-checked={on} aria-busy={loading} onClick={toggleEnhance} className="enhance-toggle">
      <span>{state === "failed" ? "Can't run here" : "Enhance"}</span>
      <span
        aria-hidden
        className="enhance-toggle__track"
        style={{ ["--p" as string]: loading ? Math.max(0.08, progress) : on ? 1 : 0 }}
      >
        <span className="enhance-toggle__knob" />
      </span>
    </button>
  );
}
