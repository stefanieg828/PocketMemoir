import { useEffect, useState } from "react";

/**
 * Memory pop-up features (on this day, monthly recap) are opt in and off by
 * default (Stefanie, 2026-12-16). Toggles live in settings.
 */
export type MemoryPref = "onThisDay" | "monthlyRecap";
const KEYS: Record<MemoryPref, string> = {
  onThisDay: "pocketmemoir.onThisDay.on",
  monthlyRecap: "pocketmemoir.monthlyRecap.on",
};
const EVT = "pm-memory-prefs";

export function memoryPrefOn(k: MemoryPref): boolean {
  try {
    return typeof window !== "undefined" && window.localStorage.getItem(KEYS[k]) === "1";
  } catch {
    return false;
  }
}

export function setMemoryPref(k: MemoryPref, on: boolean) {
  try {
    window.localStorage.setItem(KEYS[k], on ? "1" : "0");
  } catch {
    /* private mode */
  }
  window.dispatchEvent(new Event(EVT));
}

/** Starts false on the server and first paint, then reads the saved choice. */
export function useMemoryPref(k: MemoryPref): boolean {
  const [on, setOn] = useState(false);
  useEffect(() => {
    const f = () => setOn(memoryPrefOn(k));
    f();
    window.addEventListener(EVT, f);
    window.addEventListener("storage", f);
    return () => {
      window.removeEventListener(EVT, f);
      window.removeEventListener("storage", f);
    };
  }, [k]);
  return on;
}
