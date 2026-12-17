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
    css: "brightness(1.08) contrast(0.97) saturate(1.06)",
  },
  {
    id: "fs-sunny-day",
    name: "sunny day",
    packId: "free-starter",
    css: "brightness(1.18) contrast(1.12) saturate(1.35) sepia(0.16)",
    overlay: { color: "#ffd789", opacity: 0.18, blend: "soft-light" },
  },
  {
    id: "fs-gentle-fade",
    name: "gentle fade",
    packId: "free-starter",
    css: "brightness(1.1) contrast(0.78) saturate(0.5) sepia(0.08)",
    overlay: { color: "#efe8dc", opacity: 0.16, blend: "soft-light" },
  },

  // gulf coast
  {
    id: "gc-sunwashed",
    name: "sunwashed",
    packId: "gulf-coast",
    css: "brightness(1.16) contrast(1.06) saturate(1.22) sepia(0.28)",
    overlay: { color: "#f6c89a", opacity: 0.24, blend: "soft-light" },
  },
  {
    id: "gc-salty-air",
    name: "salty air",
    packId: "gulf-coast",
    css: "brightness(1.08) contrast(0.96) saturate(0.78) hue-rotate(14deg)",
    overlay: { color: "#9fd0d0", opacity: 0.26, blend: "soft-light" },
  },
  {
    id: "gc-tide-pool",
    name: "tide pool",
    packId: "gulf-coast",
    css: "brightness(0.98) contrast(1.14) saturate(1.28) hue-rotate(-16deg)",
    overlay: { color: "#4f6e4c", opacity: 0.16, blend: "soft-light" },
    vignette: 0.18,
  },

  // cozy fall
  {
    id: "cf-amber-leaves",
    name: "amber leaves",
    packId: "cozy-fall",
    css: "sepia(0.38) saturate(1.4) brightness(1.08) contrast(1.1) hue-rotate(-8deg)",
    overlay: { color: "#f0a06a", opacity: 0.22, blend: "soft-light" },
  },
  {
    id: "cf-orchard-light",
    name: "orchard light",
    packId: "cozy-fall",
    css: "sepia(0.16) saturate(1.18) brightness(1.14) contrast(1.02)",
    overlay: { color: "#f7e0a8", opacity: 0.26, blend: "soft-light" },
  },
  {
    id: "cf-cinnamon-dusk",
    name: "cinnamon dusk",
    packId: "cozy-fall",
    css: "sepia(0.5) saturate(1.2) brightness(0.86) contrast(1.16) hue-rotate(-6deg)",
    overlay: { color: "#8a3e1f", opacity: 0.2, blend: "multiply" },
    vignette: 0.34,
  },

  // halloween
  {
    id: "hw-pumpkin-glow",
    name: "pumpkin glow",
    packId: "halloween",
    css: "sepia(0.42) saturate(1.45) brightness(1.04) contrast(1.16) hue-rotate(-14deg)",
    overlay: { color: "#f08a3a", opacity: 0.24, blend: "soft-light" },
    vignette: 0.28,
  },
  {
    id: "hw-moonlight",
    name: "moonlight",
    packId: "halloween",
    css: "brightness(0.88) contrast(1.18) saturate(0.4) hue-rotate(200deg)",
    overlay: { color: "#1c2754", opacity: 0.3, blend: "soft-light" },
    vignette: 0.4,
  },
  {
    id: "hw-candy-night",
    name: "candy night",
    packId: "halloween",
    css: "brightness(1.02) contrast(1.18) saturate(1.35) hue-rotate(-28deg)",
    overlay: { color: "#c45a8c", opacity: 0.16, blend: "soft-light" },
    vignette: 0.22,
  },

  // birds
  {
    id: "bd-morning-song",
    name: "morning song",
    packId: "birds",
    css: "brightness(1.16) contrast(1.02) saturate(1.22) sepia(0.12)",
    overlay: { color: "#f8ecc8", opacity: 0.2, blend: "soft-light" },
  },
  {
    id: "bd-backyard-light",
    name: "backyard light",
    packId: "birds",
    css: "brightness(1.08) contrast(1.08) saturate(1.3) hue-rotate(-8deg)",
    overlay: { color: "#9cbf7a", opacity: 0.2, blend: "soft-light" },
  },
  {
    id: "bd-soft-feather",
    name: "soft feather",
    packId: "birds",
    css: "brightness(1.08) contrast(0.86) saturate(0.68) sepia(0.1)",
    overlay: { color: "#f3efe6", opacity: 0.18, blend: "soft-light" },
  },

  // late autumn
  {
    id: "la-golden-woods",
    name: "golden woods",
    packId: "late-autumn",
    css: "sepia(0.3) saturate(1.28) brightness(1.1) contrast(1.08)",
    overlay: { color: "#e8bc5a", opacity: 0.24, blend: "soft-light" },
  },
  {
    id: "la-misty-path",
    name: "misty path",
    packId: "late-autumn",
    css: "brightness(1.12) contrast(0.82) saturate(0.52)",
    overlay: { color: "#c5d4d6", opacity: 0.26, blend: "soft-light" },
  },
  {
    id: "la-last-light",
    name: "last light",
    packId: "late-autumn",
    css: "sepia(0.4) saturate(1.28) brightness(0.9) contrast(1.14) hue-rotate(-8deg)",
    overlay: { color: "#c26a3a", opacity: 0.18, blend: "soft-light" },
    vignette: 0.3,
  },

  // thanksgiving
  {
    id: "tg-pie-warm",
    name: "pie warm",
    packId: "thanksgiving",
    css: "sepia(0.34) saturate(1.28) brightness(1.1) contrast(1.06)",
    overlay: { color: "#f3b894", opacity: 0.24, blend: "soft-light" },
  },
  {
    id: "tg-candle-table",
    name: "candle table",
    packId: "thanksgiving",
    css: "sepia(0.48) saturate(1.22) brightness(0.86) contrast(1.18)",
    overlay: { color: "#7a3f1c", opacity: 0.18, blend: "multiply" },
    vignette: 0.36,
  },
  {
    id: "tg-harvest-gold",
    name: "harvest gold",
    packId: "thanksgiving",
    css: "sepia(0.28) saturate(1.4) brightness(1.14) contrast(1.1)",
    overlay: { color: "#f0d060", opacity: 0.26, blend: "soft-light" },
  },

  // game day feast
  {
    id: "gd-stadium-bright",
    name: "stadium bright",
    packId: "thanksgiving-2",
    css: "brightness(1.2) contrast(1.18) saturate(1.28)",
  },
  {
    id: "gd-tv-glow",
    name: "tv glow",
    packId: "thanksgiving-2",
    css: "brightness(1.02) contrast(1.22) saturate(1.08) hue-rotate(-10deg)",
    overlay: { color: "#8eb8c8", opacity: 0.16, blend: "soft-light" },
    vignette: 0.26,
  },
  {
    id: "gd-kickoff-gold",
    name: "kickoff gold",
    packId: "thanksgiving-2",
    css: "sepia(0.28) saturate(1.32) brightness(1.1) contrast(1.1)",
    overlay: { color: "#f3c56a", opacity: 0.24, blend: "soft-light" },
  },

  // first frost
  {
    id: "ff-icy-morning",
    name: "icy morning",
    packId: "first-frost",
    css: "brightness(1.1) contrast(1.12) saturate(0.62) hue-rotate(185deg)",
    overlay: { color: "#8ec8d6", opacity: 0.3, blend: "soft-light" },
  },
  {
    id: "ff-silver-frost",
    name: "silver frost",
    packId: "first-frost",
    css: "brightness(1.14) contrast(1.1) saturate(0.22)",
    overlay: { color: "#c5ced4", opacity: 0.3, blend: "soft-light" },
  },
  {
    id: "ff-pale-dawn",
    name: "pale dawn",
    packId: "first-frost",
    css: "brightness(1.18) contrast(0.86) saturate(0.78) sepia(0.18)",
    overlay: { color: "#f3e0c8", opacity: 0.26, blend: "soft-light" },
  },

  // fireside nest — Mon Dec 7, 2026 8:00 AM CST
  {
    id: "fn-warm-glow",
    name: "warm glow",
    packId: "fireside-nest",
    css: "sepia(0.36) saturate(1.38) brightness(1.14) contrast(1.1) hue-rotate(-8deg)",
    overlay: { color: "#f4c58a", opacity: 0.3, blend: "soft-light" },
  },
  {
    id: "fn-candlelit",
    name: "candlelit",
    packId: "fireside-nest",
    css: "sepia(0.55) saturate(1.42) brightness(0.8) contrast(1.24) hue-rotate(-14deg)",
    overlay: { color: "#7a3214", opacity: 0.22, blend: "multiply" },
    vignette: 0.5,
  },
  {
    id: "fn-soft-cozy-fade",
    name: "soft cozy fade",
    packId: "fireside-nest",
    css: "brightness(1.12) contrast(0.8) saturate(0.7) sepia(0.24)",
    overlay: { color: "#f6ead6", opacity: 0.3, blend: "soft-light" },
  },

  // snow day — Mon Dec 14, 2026 8:00 AM CST
  {
    id: "sd-frosty-blue",
    name: "frosty blue",
    packId: "snow-day",
    css: "brightness(1.04) contrast(1.14) saturate(0.68) hue-rotate(190deg)",
    overlay: { color: "#6ea0c4", opacity: 0.34, blend: "soft-light" },
  },
  {
    id: "sd-bright-snow",
    name: "bright snow",
    packId: "snow-day",
    css: "brightness(1.48) contrast(1.32) saturate(0.65)",
    overlay: { color: "#eef5fb", opacity: 0.32, blend: "soft-light" },
  },
  {
    id: "sd-pale-winter",
    name: "pale winter",
    packId: "snow-day",
    css: "brightness(1.16) contrast(0.76) saturate(0.36)",
    overlay: { color: "#d5dde4", opacity: 0.3, blend: "soft-light" },
  },

  // christmas — Mon Dec 21, 2026 8:00 AM CST
  {
    id: "xm-holly-berry",
    name: "holly berry",
    packId: "christmas",
    css: "saturate(1.3) contrast(1.1) brightness(1.05) hue-rotate(-6deg)",
    overlay: { color: "#b8323a", opacity: 0.16, blend: "soft-light" },
  },
  {
    id: "xm-gingerbread-warm",
    name: "gingerbread warm",
    packId: "christmas",
    css: "sepia(0.38) saturate(1.25) brightness(1.08) contrast(1.05)",
    overlay: { color: "#c98a4b", opacity: 0.24, blend: "soft-light" },
  },
  {
    id: "xm-candlelit-evergreen",
    name: "candlelit evergreen",
    packId: "christmas",
    css: "sepia(0.25) saturate(1.15) brightness(0.86) contrast(1.18)",
    overlay: { color: "#1f4d33", opacity: 0.22, blend: "multiply" },
    vignette: 0.4,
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
