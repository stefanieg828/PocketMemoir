/**
 * Sample scraps for the phone preview only. Never imported by the live build
 * (dynamic import, VITE_PREVIEW=1). Writes to this origin's localStorage only.
 *
 * Photos live in ./preview-photos and are demo-only cozy stills, not stickers.
 */
import cocoaLamp from "./preview-photos/cocoa-lamp.webp";
import snowyWindow from "./preview-photos/snowy-window.webp";
import thanksgivingPie from "./preview-photos/thanksgiving-pie.webp";
import soupStove from "./preview-photos/soup-stove.webp";
import porchLight from "./preview-photos/porch-light.webp";
import { writeTourSeenFlag } from "./tour-seen.ts";
import { useMemoir } from "./store.ts";
import type { MemoirEntry } from "./types.ts";

export const PREVIEW_DEMO_FLAG = "pocketmemoir.previewDemo";
/** Bump when sample photos or scraps change so a stale preview origin refreshes. */
export const PREVIEW_DEMO_VERSION = "photos-v2";

const WARM = cocoaLamp;
const SNOW = snowyWindow;
const FALL = thanksgivingPie;
const SOUP = soupStove;
const PORCH = porchLight;

function ms(y: number, m: number, d: number, hh = 15): number {
  return new Date(y, m - 1, d, hh, 0, 0).getTime();
}

function scrap(
  partial: Pick<MemoirEntry, "id" | "title" | "kind"> & Partial<MemoirEntry>,
): MemoirEntry {
  const createdAt = partial.createdAt ?? Date.now();
  return {
    status: "fresh",
    how: "",
    facts: "",
    note: "",
    updatedAt: createdAt,
    ...partial,
    createdAt,
  };
}

export const PREVIEW_DEMO_ENTRIES: MemoirEntry[] = [
  scrap({
    id: "preview-cocoa",
    kind: "moment",
    status: "keepsake",
    title: "cocoa by the lamp",
    how: "the quiet after dinner, just the lamp and a mug.",
    photo: WARM,
    photoFilter: "fn-warm-glow",
    happenedOn: "2026-12-04",
    createdAt: ms(2026, 12, 4),
  }),
  scrap({
    id: "preview-year-ago",
    kind: "moment",
    status: "soft",
    title: "first snow on oak last year",
    how: "we watched it settle on the sill.",
    photo: SNOW,
    photoFilter: "ff-icy-morning",
    happenedOn: "2025-12-04",
    createdAt: ms(2025, 12, 4),
  }),
  scrap({
    id: "preview-year-monday",
    kind: "moment",
    status: "soft",
    title: "the porch light last december",
    how: "a warm window on a cold walk.",
    photo: PORCH,
    happenedOn: "2025-12-07",
    createdAt: ms(2025, 12, 7),
  }),
  scrap({
    id: "preview-month-ago",
    kind: "food",
    status: "soft",
    title: "pie for a Thursday",
    how: "still a little warm in the middle.",
    photo: FALL,
    photoFilter: "tg-pie-warm",
    happenedOn: "2026-11-04",
    createdAt: ms(2026, 11, 4),
  }),
  scrap({
    id: "preview-nov-1",
    kind: "note",
    title: "library books came in",
    how: "three at once, a good week.",
    createdAt: ms(2026, 11, 8),
  }),
  scrap({
    id: "preview-nov-2",
    kind: "win",
    title: "fixed the sticky drawer",
    how: "it closes. that is the whole win.",
    createdAt: ms(2026, 11, 14),
  }),
  scrap({
    id: "preview-nov-3",
    kind: "moment",
    title: "soup on the back burner",
    how: "the house smelled like onions and thyme.",
    photo: SOUP,
    createdAt: ms(2026, 11, 19),
  }),
  scrap({
    id: "preview-nov-4",
    kind: "person",
    title: "Sam dropped by",
    how: "brought almonds we cannot eat, and laughed.",
    createdAt: ms(2026, 11, 22),
  }),
];

export function isPreviewDemoId(id: string): boolean {
  return id.startsWith("preview-");
}

function seedPreviewDemo(existing: MemoirEntry[]): void {
  writeTourSeenFlag(true);
  useMemoir.setState({
    entries: [...PREVIEW_DEMO_ENTRIES, ...existing.filter((e) => !isPreviewDemoId(e.id))],
    tourSeen: true,
    shelfLedeDismissed: true,
    a2hsTipDismissed: true,
  });
  useMemoir.getState().setTourSeen(true);
  try {
    window.localStorage.setItem(PREVIEW_DEMO_FLAG, PREVIEW_DEMO_VERSION);
  } catch {
    /* ignore */
  }
}

/** Load sample scraps so the preview has something to show on a new origin. */
export function ensurePreviewDemo(): void {
  if (typeof window === "undefined") return;
  let flag: string | null = null;
  try {
    flag = window.localStorage.getItem(PREVIEW_DEMO_FLAG);
  } catch {
    /* private mode */
  }
  if (flag === "off") return;
  const state = useMemoir.getState();
  if (!state.hasHydrated) return;
  const already = state.entries.some((e) => isPreviewDemoId(e.id));
  if (already && flag === PREVIEW_DEMO_VERSION) return;
  seedPreviewDemo(state.entries);
}

export function clearPreviewDemo(): void {
  useMemoir.setState((s) => ({
    entries: s.entries.filter((e) => !isPreviewDemoId(e.id)),
  }));
  try {
    window.localStorage.setItem(PREVIEW_DEMO_FLAG, "off");
  } catch {
    /* ignore */
  }
}
