/** Day 9 (paid): time capsules. Sealed notes for future you, kept on this device. */
import { useEffect, useState } from "react";

export type Capsule = { id: string; title: string; note: string; photo?: string; sealedAt: number; openOn: string; opened?: boolean };
const KEY = "pocketmemoir.capsules";
const EVT = "pm-capsules";

export function getCapsules(): Capsule[] {
  try {
    const v = JSON.parse(localStorage.getItem(KEY) || "[]");
    return Array.isArray(v) ? v.filter((c) => c && typeof c.id === "string" && typeof c.openOn === "string") : [];
  } catch {
    return [];
  }
}
function put(list: Capsule[]) {
  try {
    localStorage.setItem(KEY, JSON.stringify(list));
  } catch {
    throw new Error("full");
  }
  window.dispatchEvent(new Event(EVT));
}
export function sealCapsule(c: Omit<Capsule, "id" | "sealedAt">): Capsule {
  const row: Capsule = { ...c, id: "cap-" + Date.now().toString(36) + Math.random().toString(36).slice(2, 6), sealedAt: Date.now() };
  put([...getCapsules(), row]);
  return row;
}
export function openCapsule(id: string) {
  put(getCapsules().map((c) => (c.id === id ? { ...c, opened: true } : c)));
}
export function deleteCapsule(id: string) {
  put(getCapsules().filter((c) => c.id !== id));
}
export function localToday(): string {
  const d = new Date();
  return d.getFullYear() + "-" + String(d.getMonth() + 1).padStart(2, "0") + "-" + String(d.getDate()).padStart(2, "0");
}
export function addDays(iso: string, n: number): string {
  const d = new Date(iso + "T12:00:00");
  d.setDate(d.getDate() + n);
  return d.getFullYear() + "-" + String(d.getMonth() + 1).padStart(2, "0") + "-" + String(d.getDate()).padStart(2, "0");
}
export function useCapsules(): Capsule[] {
  const [list, setList] = useState<Capsule[]>([]);
  useEffect(() => {
    const f = () => setList(getCapsules());
    f();
    window.addEventListener(EVT, f);
    window.addEventListener("storage", f);
    return () => {
      window.removeEventListener(EVT, f);
      window.removeEventListener("storage", f);
    };
  }, []);
  return list;
}
