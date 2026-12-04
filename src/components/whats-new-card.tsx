import { useCallback, useEffect, useRef, useState } from "react";
import { useIsPeeking } from "@/lib/memoir/peek-session";
import { useMemoir } from "@/lib/memoir/store";
import {
  isWhatsNewSeen,
  shouldShowWhatsNew,
  WHATS_NEW_ITEMS,
  WHATS_NEW_TITLE,
  writeWhatsNewSeen,
} from "@/lib/memoir/whats-new";

/**
 * One-time "what's new" pop up after the shelf gifts update. Shows once
 * to existing and new users (after the first-visit tour, so the two do
 * not stack). Seen flag lives on its own localStorage key.
 */
export function WhatsNewCard() {
  const hasHydrated = useMemoir((s) => s.hasHydrated);
  const tourSeen = useMemoir((s) => s.tourSeen);
  const peeking = useIsPeeking();
  const [show, setShow] = useState(false);
  const [checked, setChecked] = useState(false);
  const closeRef = useRef<HTMLButtonElement>(null);

  const close = useCallback(() => {
    writeWhatsNewSeen();
    setShow(false);
  }, []);

  useEffect(() => {
    if (!hasHydrated || checked) return;
    setChecked(true);
    if (
      shouldShowWhatsNew({
        seen: isWhatsNewSeen(),
        tourSeen,
        peeking,
      })
    ) {
      setShow(true);
    }
  }, [hasHydrated, tourSeen, peeking, checked]);

  // Tour finished after the first check: show the pop up then.
  useEffect(() => {
    if (!hasHydrated || !checked || show) return;
    if (
      shouldShowWhatsNew({
        seen: isWhatsNewSeen(),
        tourSeen,
        peeking,
      })
    ) {
      setShow(true);
    }
  }, [hasHydrated, checked, show, tourSeen, peeking]);

  useEffect(() => {
    if (!show) return;
    closeRef.current?.focus();
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") close();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [show, close]);

  if (!show || peeking || !tourSeen) return null;

  return (
    <div className="whats-new-overlay">
      <div
        className="whats-new-dialog"
        role="dialog"
        aria-modal="true"
        aria-labelledby="whats-new-title"
      >
        <h2 className="whats-new-title" id="whats-new-title">
          {WHATS_NEW_TITLE}
        </h2>
        <ul className="whats-new-list">
          {WHATS_NEW_ITEMS.map((t) => (
            <li key={t}>{t}</li>
          ))}
        </ul>
        <button type="button" className="whats-new-got-it" ref={closeRef} onClick={close}>
          got it
        </button>
      </div>
    </div>
  );
}
