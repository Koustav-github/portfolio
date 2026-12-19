import { useSyncExternalStore } from "react";

/** Whether the enhanced (3D) site is on. Nothing of it is downloaded until someone asks. */
export type Enhance = { state: "off" | "loading" | "on" | "leaving" | "failed"; progress: number };

const OFF: Enhance = { state: "off", progress: 0 };
let current = OFF;
const listeners = new Set<() => void>();

export const setEnhance = (next: Partial<Enhance>) => {
  current = { ...current, ...next };
  listeners.forEach((l) => l());
};
const subscribe = (l: () => void) => {
  listeners.add(l);
  return () => void listeners.delete(l);
};
export const useEnhance = () => useSyncExternalStore(subscribe, () => current, () => OFF);

/** Pressing and holding plays with the dust, except where it starts on one of these. */
export const BUSY = "a,button,input,textarea,select,label,p,h1,h2,h3,h4,li,dl,pre,table,[data-plate],.card,.stack,header,footer,[role=dialog]";

const KEY = "km_enhanced";

/** The choice lasts for the tab, so a reload comes back the way it was left. */
export function remember(on: boolean) {
  try {
    if (on) sessionStorage.setItem(KEY, "1");
    else sessionStorage.removeItem(KEY);
  } catch {
    /* storage may be blocked */
  }
}
export function remembered() {
  try {
    return !!sessionStorage.getItem(KEY);
  } catch {
    return false;
  }
}

export function toggleEnhance() {
  const { state } = current;
  if (state === "leaving") return;
  const on = state === "off" || state === "failed";
  remember(on);
  setEnhance(on ? { state: "loading", progress: 0 } : state === "on" ? { state: "leaving" } : OFF);
}
