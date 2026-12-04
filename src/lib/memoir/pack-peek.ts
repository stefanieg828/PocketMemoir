/**
 * In-app "coming Monday" peek at the next sticker pack.
 * Teases a few stickers; they cannot be placed until the pack's drop
 * (and, for paid packs, until big scraps is unlocked).
 */
import {
  isPackReleased,
  packDropTime,
  STICKER_PACKS,
  type StickerMark,
  type StickerPack,
} from "./stickers.ts";

const WEEKDAY_LONG = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"] as const;
const PEEK_COUNT = 3;

/** Next pack that has not dropped yet, in schedule order. */
export function upcomingStickerPack(now: number = Date.now()): StickerPack | undefined {
  for (const pack of STICKER_PACKS) {
    if (pack.free) continue;
    if (!pack.dropDate) continue;
    if (!isPackReleased(pack, now)) return pack;
  }
  return undefined;
}

/**
 * A few stickers to tease, picked from the start, middle, and end of the pack
 * so the peek shows a spread of the set without handing over the whole tray.
 */
export function peekStickers(pack: StickerPack, count: number = PEEK_COUNT): StickerMark[] {
  const all = pack.stickers;
  if (all.length <= count) return [...all];
  const picks: StickerMark[] = [];
  const used = new Set<number>();
  for (let i = 0; i < count; i++) {
    const idx = Math.round((i * (all.length - 1)) / (count - 1));
    let j = idx;
    while (used.has(j) && j < all.length) j += 1;
    if (j >= all.length) break;
    used.add(j);
    picks.push(all[j]);
  }
  return picks;
}

function chicagoWeekday(ms: number): number {
  const parts = new Intl.DateTimeFormat("en-US", {
    timeZone: "America/Chicago",
    weekday: "short",
  }).formatToParts(new Date(ms));
  const wd = parts.find((p) => p.type === "weekday")?.value;
  const map: Record<string, number> = {
    Sun: 0,
    Mon: 1,
    Tue: 2,
    Wed: 3,
    Thu: 4,
    Fri: 5,
    Sat: 6,
  };
  return wd && wd in map ? map[wd] : new Date(ms).getUTCDay();
}

/** Days from `now` until the drop, floored; 0 if dropping now or already out. */
export function daysUntilPackDrop(pack: Pick<StickerPack, "dropDate">, now: number = Date.now()): number | null {
  const drop = packDropTime(pack);
  if (drop == null) return null;
  const ms = drop - now;
  if (ms <= 0) return 0;
  return Math.ceil(ms / 86_400_000);
}

/**
 * Soft heading for the peek card. Weekly packs drop Monday 8 AM CT, so
 * "coming Monday" is the usual line when the drop is within the next week.
 */
export function packPeekHeading(pack: StickerPack, now: number = Date.now()): string {
  const drop = packDropTime(pack);
  if (drop == null) return `coming soon · ${pack.name}`;
  const days = daysUntilPackDrop(pack, now) ?? 0;
  const weekday = WEEKDAY_LONG[chicagoWeekday(drop)];
  if (days > 0 && days <= 8 && weekday === "Monday") {
    return `coming Monday · ${pack.name}`;
  }
  if (days > 0 && days <= 8) {
    return `coming ${weekday} · ${pack.name}`;
  }
  const date = new Intl.DateTimeFormat("en-US", {
    timeZone: "America/Chicago",
    month: "long",
    day: "numeric",
  }).format(new Date(drop));
  return `coming ${date} · ${pack.name}`;
}

export type PackPeek = {
  pack: StickerPack;
  heading: string;
  stickers: StickerMark[];
};

export function packPeek(now: number = Date.now()): PackPeek | undefined {
  const pack = upcomingStickerPack(now);
  if (!pack) return undefined;
  return {
    pack,
    heading: packPeekHeading(pack, now),
    stickers: peekStickers(pack),
  };
}

/**
 * Peeked stickers are never usable early. Same gate as the tray:
 * the pack must be released, and paid packs need big scraps.
 */
export function canUsePeekedSticker(
  stickerId: string,
  now: number = Date.now(),
  unlocked: boolean = false,
): boolean {
  const pack = STICKER_PACKS.find((p) => p.stickers.some((s) => s.id === stickerId));
  if (!pack) return false;
  if (!isPackReleased(pack, now)) return false;
  if (!pack.free && !unlocked) return false;
  return true;
}
