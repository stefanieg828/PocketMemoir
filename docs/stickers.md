# Stickers

Private, local decorative overlays for the scrapbook page and cork wall — not
a social feed, and not a replacement for scrap kinds / category chips.

## Pack model

| Field | Notes |
|-------|--------|
| `id` | Stable slug, e.g. `free-starter`, `drop-2026-10` |
| `name` | Soft lowercase display name |
| `free` | `true` for the always-on starter; unlock packs later |
| `dropDate` | ISO date when a weekly/monthly pack lands (optional for free) |
| `stickers[]` | Marks in the pack (`id`, `name`, `mark`) |

Unlock can open a bigger library later. Do not invent App Store / Play Billing
here — same 99¢ site unlock as Comic / Riso (see `docs/unlock.md`).

## Placement

Stickers sit as decorative overlays on:

- the scrapbook album page (flip spreads + empty page)
- the cork wall (overview + zoomed board)

They do **not** replace entry kinds, shelf boards, or the Keep form “sticker”
chips (those are category labels).

### Place mode (primary)

1. Tap a mark in the tray → place-mode arms (“tap the page to stick it”).
2. Tap the scrapbook page or cork where you want it → sticker lands at that
   percent point (of the sticker-layer box), with a light random tilt/scale.
3. Cancel via the tray, or tap the same chip again.
4. Fallback: **stick randomly** still scatters if you prefer.

### Drag + peel

- Drag a placed sticker to move it (pointer + touch; `touch-action: none`).
- Short tap (no drag) selects it: a small control with a size slider (50–200%, live) plus "peel off" and "done". Size is saved per sticker as `size` (omitted = 100%) and travels in backup / peek files.
- Peek mode: stickers from the peek file show read-only; tray / place / drag /
  remove stay off.

Cap: `PAGE_STICKER_CAP = 24`.

## Free starter pack (~12–16 marks)

Soft scrapbook / washi look — layered fills, soft highlights, slight imperfect
strokes, paper grain. Still cute, not photoreal. Fits Soft Storybook / Comic /
Riso.

Hearts, stars, washi bits, smile wax, flower, leaf, bow, pin, cloud, plus
postage stamp, foil star, tiny ticket, pressed flower. See
`src/lib/memoir/stickers.ts` → `FREE_STARTER_PACK` and
`src/components/sticker-mark.tsx`.

## Cadence

- **Weekly or monthly drops** of small themed packs (seasonal, food, pets,
  travel, tiny jokes).
- Keep packs small (6–12 marks) so the tray stays cozy.
- Free starter always stays free; new drops can be unlock-gated later.

## Suggestions inbox

People can email sticker and scrap ideas to the creator. Same inbox as “Got an
idea?” — no in-app social feed.

## Persistence

Placed stickers live in the local memoir store (`pageStickers`) and travel in
backup / peek files when present (optional field; older files omit them safely).

## Painted packs (raster)

Marks can set `src` (public path) to render a painted image instead of SVG.
Assets: `public/stickers/<pack>/<name>.webp` (256px, transparent, white die-cut
border) plus `<name>.png` 512px masters. Sticker ids are prefixed per pack
(`gulf-pelican`). Lookup/validation (`isStickerMarkId`, `stickerById`) spans
all `STICKER_PACKS`, so backups / peeks keep every pack's stickers.

Non-free packs show in the tray as a locked preview (tab with 🔒 + unlock CTA);
`placeSticker` refuses locked marks until `unlocked`.

- `gulf-coast` — gulf coast beach, 20 painted marks, drop 2026-10-12.
- `first-frost` — first frost, 20 painted marks, drop 2026-11-30T14:00:00Z (Mon 8 AM CT).
- `fireside-nest` — fireside nest, 20 painted marks, drop 2026-12-07T14:00:00Z (Mon 8 AM CT).
- `snow-day` — snow day, 20 painted marks, drop 2026-12-14T14:00:00Z (Mon 8 AM CT).
- `christmas` — christmas, 20 painted marks, drop 2026-12-21T14:00:00Z (Mon 8 AM CT).
- `new-year` — new year, 20 painted marks, drop 2026-12-28T14:00:00Z (Mon 8 AM CT).
