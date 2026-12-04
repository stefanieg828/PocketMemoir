# Shelf gifts (preview)

Five small features on a preview branch only. Not merged, not on pocketmemoir.fun.

1. **Pack-matched photo filters** — about three looks per sticker pack. They share each pack's drop date and free/paid gate. The original photo stays on the scrap; only a filter id is stored (`photoFilter` on the entry).
2. **On this day** — if a scrap falls on this day a year ago (or a month ago), a dismissible slip appears on the shelf. Dismissals use `pocketmemoir.onThisDayDismissed` and last only for that day.
3. **Coming Monday peek** — a few teaser stickers from the next pack. They cannot be placed until the drop (and, for paid packs, until big scraps is unlocked).
4. **Share this scrap** — one tap draws a card with small "pocket memoir" branding, then uses the Web Share API or a download.
5. **A look back** — in the first ten days of a month, a gentle recap of how many memories were saved last month. No streak language. Skipped when the month was empty. Seen key: `pocketmemoir.monthlyRecapSeen`.
6. **What's new pop up** — a one-time dialog after this update, for existing and new users (after the first-visit tour). Seen key: `pocketmemoir.whatsNewSeen.2026-12-shelf`. It does not touch `pocketmemoir.v1` or billing unlock.

Preview sample photos are cozy stills in `src/lib/memoir/preview-photos/` and are only loaded when `VITE_PREVIEW=1`. Existing keys (`pocketmemoir.v1` and Play billing unlock) are unchanged. Unknown `photoFilter` values are ignored.
