/**
 * One-time "what's new" pop up for the shelf gifts update.
 * Uses a dedicated localStorage key. Never reads or writes pocketmemoir.v1
 * or the Play billing unlock flag.
 */

export const WHATS_NEW_KEY = "pocketmemoir.whatsNewSeen.2026-12-shelf";
export const WHATS_NEW_VERSION = "1";
export const WHATS_NEW_TITLE = "new in pocket memoir";
export const WHATS_NEW_ITEMS = [
  "photo looks that match each sticker pack",
  "memories from this day a year or a month ago",
  "a peek at the pack coming Monday",
  "a pretty scrap card you can share",
  "a gentle look back at last month",
] as const;

export function isWhatsNewSeen(storage: Pick<Storage, "getItem"> | null = defaultStorage()): boolean {
  if (!storage) return false;
  try {
    return storage.getItem(WHATS_NEW_KEY) === WHATS_NEW_VERSION;
  } catch {
    return false;
  }
}

export function writeWhatsNewSeen(storage: Pick<Storage, "setItem"> | null = defaultStorage()): void {
  if (!storage) return;
  try {
    storage.setItem(WHATS_NEW_KEY, WHATS_NEW_VERSION);
  } catch {
    /* private mode */
  }
}

/**
 * Show once to existing and new users after the tour (so the two do not
 * stack). Peek sessions stay quiet.
 */
export function shouldShowWhatsNew(opts: {
  seen: boolean;
  tourSeen: boolean;
  peeking?: boolean;
}): boolean {
  if (opts.peeking) return false;
  if (opts.seen) return false;
  if (!opts.tourSeen) return false;
  return true;
}

function defaultStorage(): Storage | null {
  if (typeof window === "undefined") return null;
  try {
    return window.localStorage;
  } catch {
    return null;
  }
}
