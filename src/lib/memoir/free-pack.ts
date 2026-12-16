import { useEffect, useState } from "react";
import { isPackReleased, packDropTime, STICKER_PACKS, type StickerPack } from "./stickers.ts";

/**
 * Day 10 drop (free): once each calendar month, everyone can pick ONE free
 * sticker pack from that month's new packs. Picked packs stay yours.
 */
const KEY = "pocketmemoir.freePackPicks";
const EVT = "pm-free-pack";
type Picks = Record<string, string>; // "2026-12" -> pack id

export function monthKey(now = Date.now()): string {
  const d = new Date(now);
  return d.getFullYear() + "-" + String(d.getMonth() + 1).padStart(2, "0");
}
export function nextMonthName(now = Date.now()): string {
  const d = new Date(now);
  return new Date(d.getFullYear(), d.getMonth() + 1, 1).toLocaleDateString("en-US", { month: "long" }).toLowerCase();
}
export function thisMonthName(now = Date.now()): string {
  return new Date(now).toLocaleDateString("en-US", { month: "long" }).toLowerCase();
}

export function getPicks(): Picks {
  try {
    const v = JSON.parse(localStorage.getItem(KEY) || "{}");
    return v && typeof v === "object" ? v : {};
  } catch {
    return {};
  }
}
export function pickFreePack(packId: string, now = Date.now()): boolean {
  const p = getPicks();
  const m = monthKey(now);
  if (p[m]) return false;
  p[m] = packId;
  try {
    localStorage.setItem(KEY, JSON.stringify(p));
  } catch {
    /* private mode */
  }
  window.dispatchEvent(new Event(EVT));
  return true;
}
export function isFreePackPick(packId: string): boolean {
  return Object.values(getPicks()).includes(packId);
}

/** Released packs that dropped during this calendar month. */
export function packsOfMonth(now = Date.now()): StickerPack[] {
  const m = monthKey(now);
  return STICKER_PACKS.filter((p) => {
    if (p.free || !p.dropDate) return false;
    const t = packDropTime(p);
    return t != null && Number.isFinite(t) && isPackReleased(p, now) && monthKey(t) === m;
  });
}

export function useFreePackPicks(): Picks {
  const [p, setP] = useState<Picks>({});
  useEffect(() => {
    const f = () => setP(getPicks());
    f();
    window.addEventListener(EVT, f);
    window.addEventListener("storage", f);
    return () => {
      window.removeEventListener(EVT, f);
      window.removeEventListener("storage", f);
    };
  }, []);
  return p;
}
