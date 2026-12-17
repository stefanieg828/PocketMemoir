import { useEffect, useState } from "react";
import { isPackReleased, STICKER_PACKS, type StickerPack } from "./stickers.ts";

/** Bonus packs are free for everyone once released. Newest released bonus pack first. */
export function releasedBonusPacks(now = Date.now()): StickerPack[] {
  return STICKER_PACKS.filter((p) => p.bonus && isPackReleased(p, now)).reverse();
}
export function currentBonusPack(now = Date.now()): StickerPack | undefined {
  return releasedBonusPacks(now)[0];
}
export function bonusMonthName(pack: StickerPack): string {
  if (!pack.dropDate) return "";
  const iso = /^\d{4}-\d{2}-\d{2}$/.test(pack.dropDate) ? pack.dropDate + "T12:00:00" : pack.dropDate;
  return new Date(iso).toLocaleDateString("en-US", { month: "long" }).toLowerCase();
}

const EVT = "pm-bonus-seen";
const key = (id: string) => "pocketmemoir.bonusSeen." + id;
export function bonusSeen(id: string): boolean {
  try {
    return localStorage.getItem(key(id)) === "1";
  } catch {
    return false;
  }
}
export function markBonusSeen(id: string) {
  try {
    localStorage.setItem(key(id), "1");
  } catch {
    /* private mode */
  }
  window.dispatchEvent(new Event(EVT));
}
export function useBonusSeen(id: string | undefined): boolean {
  const [seen, setSeen] = useState(true);
  useEffect(() => {
    const f = () => setSeen(id ? bonusSeen(id) : true);
    f();
    window.addEventListener(EVT, f);
    return () => window.removeEventListener(EVT, f);
  }, [id]);
  return seen;
}
