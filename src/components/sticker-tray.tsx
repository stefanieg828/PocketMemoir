import { useState } from "react";
import { RestoreLink } from "@/components/restore-link";
import { StickerMark } from "@/components/sticker-mark";
import { releasedStickerPacks, type StickerMarkId } from "@/lib/memoir/stickers";
import { previewNowMs } from "@/lib/memoir/preview-clock";
import { PLAN_PAID_NAME, UNLOCK_PRICE_LABEL } from "@/lib/memoir/unlock";
import { useUnlockUi } from "@/lib/memoir/unlock-ui";
import { useIsPeeking } from "@/lib/memoir/peek-session";
import { useStickerUi } from "@/lib/memoir/sticker-ui";
import { usePhotoStickers } from "@/lib/memoir/photo-stickers";
import { isDropOpen } from "@/lib/memoir/drops";
import { usePhotoMakerUi } from "@/components/photo-sticker-maker";
import { useMemoir } from "@/lib/memoir/store";
import { cn } from "@/lib/utils";

type StickerTrayProps = {
  /** Compact peek on empty shelf / keep form. */
  compact?: boolean;
  /** Start expanded (default: open unless compact). */
  defaultOpen?: boolean;
  className?: string;
  /** Called after a sticker is stuck (optional toast hook). */
  onStuck?: (id: StickerMarkId) => void;
};

/**
 * Soft “stickers” tray — free starter marks.
 * Tap a mark to arm place-mode, then tap the page/cork where you want it.
 */
export function StickerTray({ compact = false, defaultOpen, className, onStuck }: StickerTrayProps) {
  const placeSticker = useMemoir((s) => s.placeSticker);
  const clearPageStickers = useMemoir((s) => s.clearPageStickers);
  const count = useMemoir((s) => s.pageStickers.length);
  const unlocked = useMemoir((s) => s.unlocked);
  const peeking = useIsPeeking();
  const armed = useStickerUi((s) => s.armed);
  const toggleArm = useStickerUi((s) => s.toggleArm);
  const disarm = useStickerUi((s) => s.disarm);
  const openUnlock = useUnlockUi((s) => s.setOpen);
  const [open, setOpen] = useState(defaultOpen ?? !compact);
  const packs = releasedStickerPacks(previewNowMs());
  const [packId, setPackId] = useState(packs[0].id);
  const pack = packs.find((p) => p.id === packId) ?? packs[0];
  const locked = !pack.free && !unlocked;
  const photoRows = usePhotoStickers((s) => s.rows);
  const showMaker = usePhotoMakerUi((s) => s.show);
  const photoOpen = isDropOpen("stickers", unlocked);

  if (peeking) return null;

  function stickRandom(id: StickerMarkId) {
    placeSticker(id, "scatter");
    disarm();
    onStuck?.(id);
  }

  return (
    <div className={cn("sticker-tray", compact && "sticker-tray-compact", className)}>
      <button
        type="button"
        className="sticker-tray-toggle"
        aria-expanded={open}
        onClick={() => setOpen((v) => !v)}
      >
        <span className="sticker-tray-label">stickers</span>
        <span className="sticker-tray-meta">{open ? "hide" : "peek"}</span>
      </button>
      {open ? (
        <div className="sticker-tray-body">
          <p className="sticker-tray-lede">
            {armed
              ? "tap the page to stick it · or stick randomly"
              : locked
                ? `${pack.name} · unlock to stick these`
                : `${pack.name} · pick one, then tap the page`}
            {count > 0 ? ` · ${count} stuck` : ""}
          </p>
          {armed ? (
            <div className="sticker-tray-armed-bar">
              <button
                type="button"
                className="sticker-tray-armed-action"
                onClick={() => stickRandom(armed)}
              >
                stick randomly
              </button>
              <button type="button" className="sticker-tray-armed-action" onClick={() => disarm()}>
                cancel
              </button>
            </div>
          ) : null}
          {packs.length > 1 ? (
            <div className="sticker-tray-tabs" role="tablist" aria-label="sticker packs">
              {packs.map((p) => (
                <button
                  key={p.id}
                  type="button"
                  role="tab"
                  aria-selected={p.id === pack.id}
                  className={cn("sticker-tray-tab", p.id === pack.id && "is-active")}
                  onClick={() => {
                    setPackId(p.id);
                    disarm();
                  }}
                >
                  {p.name}
                  {p.bonus ? <span className="sticker-tray-bonus"> bonus</span> : !p.free && !unlocked ? <span aria-hidden="true"> 🔒</span> : null}
                </button>
              ))}
            </div>
          ) : null}
          {locked ? (
            <div className="sticker-tray-locked">
              <button type="button" className="sticker-cta" onClick={() => openUnlock(true)}>
                unlock {PLAN_PAID_NAME} · {UNLOCK_PRICE_LABEL}
              </button>
              <p className="sticker-tray-hint">new packs drop weekly with the same one-time unlock.</p>
              <RestoreLink />
            </div>
          ) : null}
          {pack.placeholder ? (
            <div className="sticker-tray-placeholder" role="note">
              <b>{"\u2728"} bonus pack of the month</b>
              <span>placeholder slot. the stickers arrive once the theme is picked.</span>
            </div>
          ) : null}
          <ul className={cn("sticker-tray-grid", locked && "sticker-tray-grid-locked")} role="list">
            {pack.stickers.map((s) => (
              <li key={s.id}>
                <button
                  type="button"
                  className={cn("sticker-tray-chip", armed === s.id && "sticker-tray-chip-armed")}
                  aria-label={
                    locked
                      ? `${s.name} (locked preview), unlock to use`
                      : armed === s.id
                        ? `Cancel placing ${s.name}`
                        : `Choose ${s.name}, then tap the page`
                  }
                  aria-pressed={armed === s.id}
                  onClick={() => (locked ? openUnlock(true) : toggleArm(s.id))}
                >
                  <StickerMark mark={s.mark} />
                </button>
              </li>
            ))}
          </ul>
          {photoOpen ? (
            <div className="sticker-tray-photos">
              <p className="sticker-tray-lede">my photo stickers</p>
              <ul className="sticker-tray-grid" role="list">
                {photoRows.map((r) => (
                  <li key={r.id}>
                    <button
                      type="button"
                      className={cn("sticker-tray-chip", armed === r.id && "sticker-tray-chip-armed")}
                      aria-label={armed === r.id ? "Cancel placing photo sticker" : "Choose photo sticker, then tap the page"}
                      aria-pressed={armed === r.id}
                      onClick={() => toggleArm(r.id as StickerMarkId)}
                    >
                      <StickerMark mark={r.id as StickerMarkId} />
                    </button>
                  </li>
                ))}
                <li>
                  <button type="button" className="sticker-tray-chip sticker-tray-chip-add" aria-label="make a photo sticker" onClick={() => showMaker()}>
                    +
                  </button>
                </li>
              </ul>
            </div>
          ) : null}
          {count > 0 ? (
            <button type="button" className="sticker-tray-clear footer-link" onClick={() => clearPageStickers()}>
              clear stuck stickers
            </button>
          ) : null}
          <p className="sticker-tray-hint">
            drag to move · tap to resize or peel · {unlocked ? (
              <>ideas → <a href="mailto:scraps@pocketmemoir.fun">scraps@pocketmemoir.fun</a></>
            ) : (
              "more packs later"
            )}
          </p>
        </div>
      ) : null}
    </div>
  );
}
