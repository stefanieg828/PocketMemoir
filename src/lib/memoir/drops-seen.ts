/** 12 days of gifts: which drops the user has opened or seen (for the daily pop up's "you might have missed" list). */
const SEEN_KEY = "pocketmemoir.dropsSeen";

export function readSeenDrops(): number[] {
  try {
    const v = JSON.parse(window.localStorage.getItem(SEEN_KEY) || "[]");
    return Array.isArray(v) ? v.filter((n) => Number.isInteger(n) && n >= 1 && n <= 12) : [];
  } catch {
    return [];
  }
}

export function markDropSeen(day: number): void {
  try {
    const s = readSeenDrops();
    if (!s.includes(day)) window.localStorage.setItem(SEEN_KEY, JSON.stringify([...s, day].sort((a, b) => a - b)));
  } catch {
    /* private mode */
  }
}
