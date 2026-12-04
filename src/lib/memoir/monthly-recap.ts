/**
 * A gentle look back at the previous month. Positive, no streak language,
 * no guilt if the month was quiet (we simply don't show a recap for zero).
 */
import { isSeedEntryId, localDayKey } from "./on-this-day.ts";
import type { MemoirEntry } from "./types.ts";

export const MONTHLY_RECAP_KEY = "pocketmemoir.monthlyRecapSeen";
export const RECAP_WINDOW_DAYS = 10;

const MONTH_NAMES = [
  "January",
  "February",
  "March",
  "April",
  "May",
  "June",
  "July",
  "August",
  "September",
  "October",
  "November",
  "December",
] as const;

export type MonthKey = `${number}-${string}`;

export function monthKeyFromDay(day: string): MonthKey | undefined {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(day);
  if (!m) return undefined;
  return `${m[1]}-${m[2]}` as MonthKey;
}

export function previousMonthKey(today: string): { key: MonthKey; year: number; month: number; name: string } | undefined {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(today);
  if (!m) return undefined;
  const year = Number(m[1]);
  const month = Number(m[2]);
  const prev = month === 1 ? { year: year - 1, month: 12 } : { year, month: month - 1 };
  const key = `${prev.year}-${String(prev.month).padStart(2, "0")}` as MonthKey;
  return { key, year: prev.year, month: prev.month, name: MONTH_NAMES[prev.month - 1] };
}

export function dayOfMonth(today: string): number | undefined {
  const m = /^(\d{4})-\d{2}-(\d{2})$/.exec(today);
  return m ? Number(m[2]) : undefined;
}

/** Offer the recap in the first `windowDays` of the new month. */
export function shouldOfferMonthlyRecap(
  today: string,
  seenMonthKey: string | null,
  windowDays: number = RECAP_WINDOW_DAYS,
): boolean {
  const prev = previousMonthKey(today);
  const day = dayOfMonth(today);
  if (!prev || day == null) return false;
  if (day > windowDays) return false;
  if (seenMonthKey === prev.key) return false;
  return true;
}

export type MonthlyRecap = {
  monthKey: MonthKey;
  name: string;
  year: number;
  count: number;
  /** A photo scrap from that month, if any, for the cover. */
  cover: MemoirEntry | undefined;
};

function createdMonthKey(entry: MemoirEntry): MonthKey | undefined {
  if (typeof entry.createdAt !== "number" || !Number.isFinite(entry.createdAt)) return undefined;
  const day = localDayKey(entry.createdAt);
  return monthKeyFromDay(day);
}

export function previousMonthRecap(
  entries: readonly MemoirEntry[],
  today: string,
): MonthlyRecap | undefined {
  const prev = previousMonthKey(today);
  if (!prev) return undefined;
  const monthEntries = entries.filter((e) => !isSeedEntryId(e.id) && createdMonthKey(e) === prev.key);
  if (monthEntries.length === 0) return undefined;
  monthEntries.sort((a, b) => a.createdAt - b.createdAt);
  const withPhoto = [...monthEntries].reverse().find((e) => Boolean(e.photo));
  return {
    monthKey: prev.key,
    name: prev.name,
    year: prev.year,
    count: monthEntries.length,
    cover: withPhoto ?? monthEntries[monthEntries.length - 1],
  };
}

/** Warm, positive, no pressure. */
export function monthlyRecapLine(recap: MonthlyRecap): string {
  if (recap.count === 1) return `you saved a memory in ${recap.name}`;
  return `you saved ${recap.count} memories in ${recap.name}`;
}

export function readSeenMonthKey(raw: string | null): string | null {
  if (!raw) return null;
  const trimmed = raw.trim();
  return /^\d{4}-\d{2}$/.test(trimmed) ? trimmed : null;
}
