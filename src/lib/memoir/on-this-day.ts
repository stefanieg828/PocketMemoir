/**
 * A gentle "on this day" memory: one scrap from a year ago, or a month ago,
 * if one exists. Callers handle dismiss (no nagging).
 */
import type { MemoirEntry } from "./types.ts";

export type OnThisDayKind = "year" | "month";

export type OnThisDayMemory = {
  entry: MemoirEntry;
  kind: OnThisDayKind;
  /** 1 for last year, 2 for two years ago, etc. Only set when kind is "year". */
  years: number;
};

export function isSeedEntryId(id: string): boolean {
  return id.startsWith("seed-");
}

const DAY = /^\d{4}-\d{2}-\d{2}$/;

/** Local calendar day as YYYY-MM-DD. */
export function localDayKey(at: Date | number = new Date()): string {
  const d = typeof at === "number" ? new Date(at) : at;
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${y}-${m}-${day}`;
}

/** Prefer happenedOn when it is a full day; otherwise the local created day. */
export function entryDayKey(entry: MemoirEntry): string | undefined {
  if (entry.happenedOn && DAY.test(entry.happenedOn)) return entry.happenedOn;
  if (typeof entry.createdAt === "number" && Number.isFinite(entry.createdAt)) {
    return localDayKey(entry.createdAt);
  }
  return undefined;
}

function shiftMonth(year: number, month: number, day: number): string | undefined {
  // month is 1-12. Go back one month; skip impossible days (Jan 31 → undefined).
  const date = new Date(year, month - 1, 1);
  date.setMonth(date.getMonth() - 1);
  const y = date.getFullYear();
  const m = date.getMonth();
  const last = new Date(y, m + 1, 0).getDate();
  if (day > last) return undefined;
  return `${y}-${String(m + 1).padStart(2, "0")}-${String(day).padStart(2, "0")}`;
}

function parseDay(key: string): { y: number; m: number; d: number } | undefined {
  if (!DAY.test(key)) return undefined;
  const [y, m, d] = key.split("-").map(Number);
  return { y, m, d };
}

/**
 * Pick one memory. Prefers a scrap from a past year on the same month and day,
 * then a scrap from a month ago on the same day. Skips starter seeds and
 * ids the caller already dismissed for today.
 *
 * `today` is a YYYY-MM-DD local day so tests stay timezone-safe.
 */
export function findOnThisDay(
  entries: readonly MemoirEntry[],
  today: string,
  dismissedIds: readonly string[] = [],
): OnThisDayMemory | undefined {
  const parsed = parseDay(today);
  if (!parsed) return undefined;
  const dismissed = new Set(dismissedIds);
  const candidates = entries.filter((e) => !isSeedEntryId(e.id) && !dismissed.has(e.id));

  const yearHits: Array<{ entry: MemoirEntry; years: number }> = [];
  for (const entry of candidates) {
    const key = entryDayKey(entry);
    if (!key) continue;
    const day = parseDay(key);
    if (!day) continue;
    if (day.m === parsed.m && day.d === parsed.d && day.y < parsed.y) {
      yearHits.push({ entry, years: parsed.y - day.y });
    }
  }
  if (yearHits.length) {
    yearHits.sort((a, b) => {
      if (a.years !== b.years) return a.years - b.years; // closer year first
      return b.entry.createdAt - a.entry.createdAt;
    });
    const hit = yearHits[0];
    return { entry: hit.entry, kind: "year", years: hit.years };
  }

  const monthKey = shiftMonth(parsed.y, parsed.m, parsed.d);
  if (!monthKey) return undefined;
  const monthHits = candidates.filter((entry) => entryDayKey(entry) === monthKey);
  if (!monthHits.length) return undefined;
  monthHits.sort((a, b) => b.createdAt - a.createdAt);
  return { entry: monthHits[0], kind: "month", years: 0 };
}

export function onThisDayLine(memory: OnThisDayMemory): string {
  if (memory.kind === "month") return "a month ago today";
  if (memory.years === 1) return "a year ago today";
  const words = ["", "one", "two", "three", "four", "five", "six", "seven", "eight", "nine", "ten"];
  const n = memory.years;
  const how = n < words.length ? `${words[n]} years` : `${n} years`;
  return `${how} ago today`;
}

export const ON_THIS_DAY_KEY = "pocketmemoir.onThisDayDismissed";

export type OnThisDayDismissal = {
  day: string;
  ids: string[];
};

export function readOnThisDayDismissal(raw: string | null): OnThisDayDismissal | undefined {
  if (!raw) return undefined;
  try {
    const parsed = JSON.parse(raw) as Partial<OnThisDayDismissal>;
    if (typeof parsed.day !== "string" || !Array.isArray(parsed.ids)) return undefined;
    return { day: parsed.day, ids: parsed.ids.filter((id) => typeof id === "string") };
  } catch {
    return undefined;
  }
}

export function dismissalIdsForToday(stored: OnThisDayDismissal | undefined, today: string): string[] {
  if (!stored || stored.day !== today) return [];
  return stored.ids;
}

export function writeOnThisDayDismissal(today: string, ids: readonly string[]): string {
  return JSON.stringify({ day: today, ids: [...ids] } satisfies OnThisDayDismissal);
}
