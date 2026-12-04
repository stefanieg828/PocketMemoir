/**
 * Pack-matched photo filters. One optional filter id is stored on a scrap;
 * the original photo data URL is never rewritten.
 *
 * Visibility and use follow the same drop dates and free/paid gate as
 * sticker packs: hidden before the drop, locked preview after the drop
 * until big scraps is unlocked, always on for free packs.
 */
import {
  isPackReleased,
  packForSticker,
  STICKER_PACKS,
  type StickerPack,
} from "./stickers.ts";

export type PhotoFilterOverlay = {
  color: string;
  opacity: number;
  blend?: GlobalCompositeOperation;
};

export type PhotoFilter = {
  id: string;
  name: string;
  packId: string;
  /** CSS `filter` value applied to the photo. */
  css: string;
  overlay?: PhotoFilterOverlay;
  /** 0–1, darkens the edges. */
  vignette?: number;
};

export const PHOTO_FILTERS: readonly PhotoFilter[] = [
  // free starter — always available
  {
    id: "fs-soft-light",
    name: "soft light",
    packId: "free-starter",
    css: "brightness(1.06) contrast(0.96) saturate(1.05)",
  },
  {
    id: "fs-sunny-day",
    name: "sunny day",
    packId: "free-starter",
    css: "brightness(1.08) contrast(1.06) saturate(1.18) sepia(0.08)",
  },
  {
    id: "fs-gentle-fade",
    name: "gentle fade",
    packId: "free-starter",
    css: "brightness(1.04) contrast(0.9) saturate(0.78)",
  },

  // gulf coast
  {
    id: "gc-sunwashed",
    name: "sunwashed",
    packId: "gulf-coast",
    css: "brightness(1.1) contrast(1.04) saturate(1.15) sepia(0.18)",
    overlay: { color: "#f3d3b4", opacity: 0.18, blend: "soft-light" },
  },
  {
    id: "gc-salty-air",
    name: "salty air",
    packId: "gulf-coast",
    css: "brightness(1.06) contrast(0.98) saturate(0.9) hue-rotate(8deg)",
    overlay: { color: "#c0d8d4", opacity: 0.2, blend: "soft-light" },
  },
  {
    id: "gc-tide-pool",
    name: "tide pool",
    packId: "gulf-coast",
    css: "brightness(1.02) contrast(1.08) saturate(1.2) hue-rotate(-8deg)",
    overlay: { color: "#6f8b6c", opacity: 0.12, blend: "soft-light" },
  },

  // cozy fall
  {
    id: "cf-amber-leaves",
    name: "amber leaves",
    packId: "cozy-fall",
    css: "sepia(0.28) saturate(1.25) brightness(1.05) contrast(1.06)",
    overlay: { color: "#eeb49c", opacity: 0.16, blend: "soft-light" },
  },
  {
    id: "cf-orchard-light",
    name: "orchard light",
    packId: "cozy-fall",
    css: "sepia(0.18) saturate(1.12) brightness(1.08) contrast(1.02)",
    overlay: { color: "#f3d3b4", opacity: 0.22, blend: "soft-light" },
  },
  {
    id: "cf-cinnamon-dusk",
    name: "cinnamon dusk",
    packId: "cozy-fall",
    css: "sepia(0.4) saturate(1.15) brightness(0.96) contrast(1.1)",
    overlay: { color: "#c8826d", opacity: 0.18, blend: "multiply" },
    vignette: 0.28,
  },

  // halloween
  {
    id: "hw-pumpkin-glow",
    name: "pumpkin glow",
    packId: "halloween",
    css: "sepia(0.35) saturate(1.35) brightness(1.02) contrast(1.12) hue-rotate(-8deg)",
    overlay: { color: "#e9a891", opacity: 0.2, blend: "soft-light" },
    vignette: 0.3,
  },
  {
    id: "hw-moonlight",
    name: "moonlight",
    packId: "halloween",
    css: "brightness(0.95) contrast(1.12) saturate(0.55) hue-rotate(200deg)",
    overlay: { color: "#23305e", opacity: 0.22, blend: "soft-light" },
    vignette: 0.35,
  },
  {
    id: "hw-candy-night",
    name: "candy night",
    packId: "halloween",
    css: "brightness(1.0) contrast(1.14) saturate(1.25) hue-rotate(-18deg)",
    overlay: { color: "#8aa585", opacity: 0.1, blend: "soft-light" },
    vignette: 0.22,
  },

  // birds
  {
    id: "bd-morning-song",
    name: "morning song",
    packId: "birds",
    css: "brightness(1.1) contrast(0.98) saturate(1.15) sepia(0.08)",
    overlay: { color: "#f7f0e2", opacity: 0.16, blend: "soft-light" },
  },
  {
    id: "bd-backyard-light",
    name: "backyard light",
    packId: "birds",
    css: "brightness(1.06) contrast(1.05) saturate(1.2)",
    overlay: { color: "#bdd0b5", opacity: 0.16, blend: "soft-light" },
  },
  {
    id: "bd-soft-feather",
    name: "soft feather",
    packId: "birds",
    css: "brightness(1.05) contrast(0.92) saturate(0.85)",
  },

  // late autumn
  {
    id: "la-golden-woods",
    name: "golden woods",
    packId: "late-autumn",
    css: "sepia(0.22) saturate(1.18) brightness(1.06) contrast(1.04)",
    overlay: { color: "#e2c08f", opacity: 0.2, blend: "soft-light" },
  },
  {
    id: "la-misty-path",
    name: "misty path",
    packId: "late-autumn",
    css: "brightness(1.08) contrast(0.88) saturate(0.7)",
    overlay: { color: "#c0d8d4", opacity: 0.18, blend: "soft-light" },
  },
  {
    id: "la-last-light",
    name: "last light",
    packId: "late-autumn",
    css: "sepia(0.32) saturate(1.2) brightness(0.98) contrast(1.08)",
    overlay: { color: "#c8826d", opacity: 0.16, blend: "soft-light" },
    vignette: 0.24,
  },

  // thanksgiving
  {
    id: "tg-pie-warm",
    name: "pie warm",
    packId: "thanksgiving",
    css: "sepia(0.3) saturate(1.2) brightness(1.05) contrast(1.05)",
    overlay: { color: "#f3c8b0", opacity: 0.2, blend: "soft-light" },
  },
  {
    id: "tg-candle-table",
    name: "candle table",
    packId: "thanksgiving",
    css: "sepia(0.38) saturate(1.15) brightness(0.97) contrast(1.12)",
    overlay: { color: "#e2c08f", opacity: 0.18, blend: "multiply" },
    vignette: 0.32,
  },
  {
    id: "tg-harvest-gold",
    name: "harvest gold",
    packId: "thanksgiving",
    css: "sepia(0.25) saturate(1.28) brightness(1.08) contrast(1.06)",
    overlay: { color: "#e2c08f", opacity: 0.22, blend: "soft-light" },
  },

  // game day feast
  {
    id: "gd-stadium-bright",
    name: "stadium bright",
    packId: "thanksgiving-2",
    css: "brightness(1.12) contrast(1.12) saturate(1.2)",
  },
  {
    id: "gd-tv-glow",
    name: "tv glow",
    packId: "thanksgiving-2",
    css: "brightness(1.04) contrast(1.15) saturate(1.1) hue-rotate(-6deg)",
    overlay: { color: "#c0d8d4", opacity: 0.12, blend: "soft-light" },
    vignette: 0.2,
  },
  {
    id: "gd-kickoff-gold",
    name: "kickoff gold",
    packId: "thanksgiving-2",
    css: "sepia(0.2) saturate(1.25) brightness(1.06) contrast(1.08)",
    overlay: { color: "#f3d3b4", opacity: 0.2, blend: "soft-light" },
  },

  // first frost
  {
    id: "ff-icy-morning",
    name: "icy morning",
    packId: "first-frost",
    css: "brightness(1.08) contrast(1.05) saturate(0.75) hue-rotate(190deg)",
    overlay: { color: "#c0d8d4", opacity: 0.22, blend: "soft-light" },
  },
  {
    id: "ff-silver-frost",
    name: "silver frost",
    packId: "first-frost",
    css: "brightness(1.1) contrast(0.95) saturate(0.55)",
    overlay: { color: "#dfe7ea", opacity: 0.22, blend: "soft-light" },
  },
  {
    id: "ff-pale-dawn",
    name: "pale dawn",
    packId: "first-frost",
    css: "brightness(1.12) contrast(0.9) saturate(0.7) sepia(0.08)",
    overlay: { color: "#f5efe3", opacity: 0.18, blend: "soft-light" },
  },

  // fireside nest — Mon Dec 7, 2026 8:00 AM CST
  {
    id: "fn-warm-glow",
    name: "warm glow",
    packId: "fireside-nest",
    css: "sepia(0.28) saturate(1.22) brightness(1.08) contrast(1.05)",
    overlay: { color: "#f3d3b4", opacity: 0.24, blend: "soft-light" },
  },
  {
    id: "fn-candlelit",
    name: "candlelit",
    packId: "fireside-nest",
    css: "sepia(0.42) saturate(1.25) brightness(0.94) contrast(1.14)",
    overlay: { color: "#c8826d", opacity: 0.16, blend: "multiply" },
    vignette: 0.4,
  },
  {
    id: "fn-soft-cozy-fade",
    name: "soft cozy fade",
    packId: "fireside-nest",
    css: "brightness(1.06) contrast(0.9) saturate(0.82) sepia(0.16)",
    overlay: { color: "#f7f0e2", opacity: 0.16, blend: "soft-light" },
  },

  // snow day — Mon Dec 14, 2026 8:00 AM CST
  {
    id: "sd-frosty-blue",
    name: "frosty blue",
    packId: "snow-day",
    css: "brightness(1.06) contrast(1.06) saturate(0.8) hue-rotate(195deg)",
    overlay: { color: "#9bb8c9", opacity: 0.22, blend: "soft-light" },
  },
  {
    id: "sd-bright-snow",
    name: "bright snow",
    packId: "snow-day",
    css: "brightness(1.18) contrast(1.08) saturate(0.7)",
    overlay: { color: "#f7fafc", opacity: 0.16, blend: "soft-light" },
  },
  {
    id: "sd-pale-winter",
    name: "pale winter",
    packId: "snow-day",
    css: "brightness(1.1) contrast(0.88) saturate(0.55)",
    overlay: { color: "#e8eef2", opacity: 0.2, blend: "soft-light" },
  },
];

const FILTER_BY_ID = new Map(PHOTO_FILTERS.map((f) => [f.id, f]));

export function photoFilterById(id: string | undefined | null): PhotoFilter | undefined {
  if (!id) return undefined;
  return FILTER_BY_ID.get(id);
}

/** Keep a stored id only if it is a real filter. Unknown values are dropped. */
export function normalizePhotoFilterId(raw: unknown): string | undefined {
  if (typeof raw !== "string") return undefined;
  const id = raw.trim();
  return FILTER_BY_ID.has(id) ? id : undefined;
}

export function packForFilter(filter: Pick<PhotoFilter, "packId">): StickerPack | undefined {
  return STICKER_PACKS.find((p) => p.id === filter.packId);
}

/** Hidden before the pack drop; visible (maybe locked) after. */
export function isPhotoFilterReleased(
  filter: Pick<PhotoFilter, "packId">,
  now: number = Date.now(),
): boolean {
  const pack = packForFilter(filter);
  if (!pack) return false;
  return isPackReleased(pack, now);
}

/**
 * Can actually be applied. Released, and either a free pack or big scraps
 * is unlocked. Unreleased filters stay unusable even if unlocked.
 */
export function isPhotoFilterUsable(
  filter: Pick<PhotoFilter, "packId">,
  now: number = Date.now(),
  unlocked: boolean = false,
): boolean {
  const pack = packForFilter(filter);
  if (!pack) return false;
  if (!isPackReleased(pack, now)) return false;
  if (!pack.free && !unlocked) return false;
  return true;
}

export function isPhotoFilterIdUsable(
  id: string | undefined,
  now: number = Date.now(),
  unlocked: boolean = false,
): boolean {
  const filter = photoFilterById(id);
  if (!filter) return false;
  return isPhotoFilterUsable(filter, now, unlocked);
}

/** Apply only if the filter is currently usable; otherwise show the original. */
export function effectivePhotoFilterId(
  id: string | undefined,
  now: number = Date.now(),
  unlocked: boolean = false,
): string | undefined {
  return isPhotoFilterIdUsable(id, now, unlocked) ? id : undefined;
}

export function releasedPhotoFilters(now: number = Date.now()): PhotoFilter[] {
  return PHOTO_FILTERS.filter((f) => isPhotoFilterReleased(f, now));
}

export function usablePhotoFilters(now: number = Date.now(), unlocked: boolean = false): PhotoFilter[] {
  return PHOTO_FILTERS.filter((f) => isPhotoFilterUsable(f, now, unlocked));
}

export function photoFiltersForPack(packId: string): PhotoFilter[] {
  return PHOTO_FILTERS.filter((f) => f.packId === packId);
}

/** Released packs that have filters, in sticker-tray order. */
export function releasedFilterPacks(now: number = Date.now()): StickerPack[] {
  const ids = new Set(PHOTO_FILTERS.map((f) => f.packId));
  return STICKER_PACKS.filter((p) => ids.has(p.id) && isPackReleased(p, now));
}

/** Isolated helper so tests do not have to go through placeSticker. */
export function canUsePackContent(
  packId: string,
  now: number = Date.now(),
  unlocked: boolean = false,
): boolean {
  const pack = STICKER_PACKS.find((p) => p.id === packId) ?? packForSticker(packId);
  if (!pack) return false;
  if (!isPackReleased(pack, now)) return false;
  if (!pack.free && !unlocked) return false;
  return true;
}
