import { useEffect, useMemo, useRef, useState } from "react";
import { X } from "lucide-react";
import { useMemoir } from "@/lib/memoir/store";
import { useIsPeeking } from "@/lib/memoir/peek-session";
import { isPreviewBuild } from "@/lib/memoir/preview-clock";
import { DROPS, DROP_DATES, dropDate, dropOverride, dropState, dropToday, fmtDropDate, type Drop } from "@/lib/memoir/drops";
import { GIFT_API, openGiftSheet } from "@/lib/memoir/gift";
import { useDropsUi } from "@/components/drops-sheet";

/**
 * Daily "12 days of gifts" pop up (dec 21 to jan 1). Opens once a day on the first visit,
 * shows today's drop, today's gift code and count, and earlier drops not opened yet.
 * Preview only: &popup=1 forces it to show again for testing.
 */
import { markDropSeen, readSeenDrops } from "@/lib/memoir/drops-seen";

const SHOWN_KEY = "pocketmemoir.dropsPopupShown";

function popupWindowOpen(today = dropToday()): boolean {
  return today >= "2026-12-21" && today <= "2027-01-01";
}

function shownOn(): string | null {
  try {
    return window.localStorage.getItem(SHOWN_KEY);
  } catch {
    return null;
  }
}

function markShown(today: string): void {
  try {
    window.localStorage.setItem(SHOWN_KEY, today);
  } catch {
    /* private mode */
  }
}

function forced(): boolean {
  if (!isPreviewBuild() || typeof window === "undefined") return false;
  try {
    return new URLSearchParams(window.location.search).get("popup") === "1";
  } catch {
    return false;
  }
}

/** Something else is on screen (tour, what's new, gift sheet, drops sheet, unlock sheet). */
function blockedByOther(): boolean {
  if (typeof document === "undefined") return true;
  if (document.querySelector(".tour-layer, .gift-ov, .drops-overlay:not(.dpop-overlay), .unlock-sheet, [role=dialog]:not(.dpop-dialog)")) return true;
  return false;
}

type GiftLive = { ok: boolean; state: "soon" | "open" | "soldout" | "over"; code?: string; left?: number; cap?: number; extended?: boolean };

function useGiftLivePopup(enabled: boolean): { live: GiftLive | null; done: boolean } {
  const [live, setLive] = useState<GiftLive | null>(null);
  const [done, setDone] = useState(false);
  useEffect(() => {
    if (!enabled) return;
    let dead = false;
    const dt = dropToday();
    const di = (DROP_DATES as readonly string[]).indexOf(dt);
    const o = dropOverride() || (isPreviewBuild() && di >= 0 ? di + 1 : 0);
    let q = "?app=pm";
    if (o) {
      q += "&preview_day=" + o;
      try {
        if (/[?&]gift_full=1/.test(window.location.search)) sessionStorage.setItem("pm.giftFull", "1");
        if (/[?&]gift_full=0/.test(window.location.search)) sessionStorage.removeItem("pm.giftFull");
        if (sessionStorage.getItem("pm.giftFull") === "1") q += "&preview_full=1";
      } catch {
        /* ignore */
      }
    }
    const t = window.setTimeout(() => !dead && setDone(true), 4000);
    fetch(GIFT_API + "/live" + q, { cache: "no-store" })
      .then((r) => r.json())
      .then((j: GiftLive) => {
        if (!dead && j && j.ok) setLive(j);
      })
      .catch(() => {})
      .finally(() => !dead && setDone(true));
    return () => {
      dead = true;
      window.clearTimeout(t);
    };
  }, [enabled]);
  return { live, done };
}

export function DropsPopup() {
  const hasHydrated = useMemoir((s) => s.hasHydrated);
  const tourSeen = useMemoir((s) => s.tourSeen);
  const unlocked = useMemoir((s) => s.unlocked);
  const peeking = useIsPeeking();
  const dropsOpen = useDropsUi((s) => s.open);
  const showDrop = useDropsUi((s) => s.show);
  const [open, setOpen] = useState(false);
  const [missed, setMissed] = useState<Drop[]>([]);
  const decided = useRef(false);
  const pushed = useRef(false);
  const ref = useRef<HTMLDivElement>(null);
  const today = dropToday();
  const inWindow = popupWindowOpen(today);
  const { live, done } = useGiftLivePopup(hasHydrated && !peeking && inWindow && !unlocked);
  const cur = useMemo(() => DROPS.find((d) => dropDate(d) === today) ?? null, [today]);

  // Decide whether to show, waiting while the tour or another sheet is up.
  useEffect(() => {
    if (!hasHydrated || peeking || decided.current) return;
    if (!inWindow || !cur) {
      decided.current = true;
      return;
    }
    const want = forced() || shownOn() !== today;
    if (!want) {
      decided.current = true;
      return;
    }
    if (!unlocked && !done) return;
    let timer = 0;
    const check = () => {
      if (decided.current) return;
      if (!tourSeen || dropsOpen || blockedByOther()) {
        timer = window.setTimeout(check, 500);
        return;
      }
      decided.current = true;
      const seen = readSeenDrops();
      setMissed(DROPS.filter((d) => d.day < cur.day && !seen.includes(d.day)));
      markShown(today);
      markDropSeen(cur.day);
      setOpen(true);
    };
    timer = window.setTimeout(check, 700);
    return () => window.clearTimeout(timer);
  }, [hasHydrated, peeking, inWindow, cur, today, tourSeen, dropsOpen, unlocked, done]);

  const close = (fromPop = false) => {
    setOpen(false);
    if (pushed.current && !fromPop) {
      pushed.current = false;
      try {
        if (window.history.state && (window.history.state as { pmDropsPopup?: number }).pmDropsPopup) window.history.back();
      } catch {
        /* ignore */
      }
    }
    pushed.current = false;
  };

  useEffect(() => {
    if (!open) return;
    ref.current?.focus();
    try {
      window.history.pushState({ ...(window.history.state || {}), pmDropsPopup: 1 }, "");
      pushed.current = true;
    } catch {
      /* ignore */
    }
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") close();
    };
    const onPop = () => close(true);
    window.addEventListener("keydown", onKey);
    window.addEventListener("popstate", onPop);
    return () => {
      window.removeEventListener("keydown", onKey);
      window.removeEventListener("popstate", onPop);
    };
  }, [open]);

  if (!open || !cur) return null;
  const st = dropState(cur, unlocked);
  const goDay = (day: number) => {
    markDropSeen(day);
    close();
    window.setTimeout(() => showDrop(day), 0);
  };
  const giftOpen = !unlocked && live && live.state === "open" && live.code;
  const giftGone = !unlocked && live && live.state === "soldout";

  return (
    <div className="whats-new-overlay drops-overlay dpop-overlay" onClick={(e) => e.target === e.currentTarget && close()}>
      <div className="whats-new-dialog drops-dialog dpop-dialog" role="dialog" aria-modal="true" aria-labelledby="dpop-title" tabIndex={-1} ref={ref}>
        <button type="button" className="drops-x" aria-label="close" onClick={() => close()}>
          <X className="size-5" strokeWidth={2.4} aria-hidden="true" />
        </button>
        <p className="drops-kicker">{"\u{1F381}"} 12 days of gifts {"\u00B7"} day {cur.day} {"\u00B7"} {fmtDropDate(today)}</p>
        <h2 className="whats-new-title dpop-title" id="dpop-title">{cur.star ? "\u2605 " : ""}{cur.title}</h2>
        <p className="drop-sub">{cur.what}</p>
        <p className="dpop-tag">{st === "paid" ? "\u{1F512} big scraps" : cur.free ? "free for everyone" : "big scraps"}</p>
        <button type="button" className="drop-btn dpop-open" onClick={() => goDay(cur.day)}>
          {st === "paid" ? "\u{1F512} see today\u2019s drop" : "open today\u2019s drop"}
        </button>

        {giftOpen ? (
          <div className="dpop-gift">
            <p className="dpop-gift-code">free big scraps forever {"\u00B7"} code <b>{live!.code}</b></p>
            <p className="dpop-gift-left">{live!.left} of {live!.cap} left {live!.extended ? "from day 1" : "today"}</p>
            <button type="button" className="drop-btn dpop-claim" onClick={() => { close(); openGiftSheet(live!.code); }}>
              claim my gift
            </button>
          </div>
        ) : giftGone ? (
          <p className="dpop-gift dpop-gift-done">today’s gifts are all claimed, come back tomorrow for a new code.</p>
        ) : null}

        {missed.length ? (
          <div className="dpop-missed">
            <p className="drops-kicker">you might have missed</p>
            <ul className="dpop-list">
              {missed.map((m) => {
                const ms = dropState(m, unlocked);
                return (
                  <li key={m.day}>
                    <button type="button" className="dpop-item" onClick={() => goDay(m.day)}>
                      <span className="dpop-item-t">
                        <small>day {m.day} {"\u00B7"} {fmtDropDate(dropDate(m))}</small>
                        <b>{m.star ? "\u2605 " : ""}{m.title}</b>
                      </span>
                      <span className="dpop-item-tag">{ms === "paid" ? "\u{1F512} big scraps" : m.free ? "free" : "big scraps"}</span>
                    </button>
                  </li>
                );
              })}
            </ul>
          </div>
        ) : null}
        <button type="button" className="drop-btn drop-btn-alt dpop-all" onClick={() => { close(); window.setTimeout(() => showDrop(null), 0); }}>
          see all 12 days
        </button>
      </div>
    </div>
  );
}
