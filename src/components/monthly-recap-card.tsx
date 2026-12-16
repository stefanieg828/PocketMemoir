import { useEffect, useState } from "react";
import { Link } from "@tanstack/react-router";
import { X } from "lucide-react";
import { FilteredPhoto } from "@/components/filtered-photo";
import { KindMark } from "@/components/kind-mark";
import { stickerLabelForEntry } from "@/lib/memoir/categories";
import { localDayKey } from "@/lib/memoir/on-this-day";
import {
  MONTHLY_RECAP_KEY,
  monthlyRecapLine,
  previousMonthRecap,
  readSeenMonthKey,
  shouldOfferMonthlyRecap,
} from "@/lib/memoir/monthly-recap";
import { useIsPeeking } from "@/lib/memoir/peek-session";
import { previewNowMs } from "@/lib/memoir/preview-clock";
import { useMemoryPref } from "@/lib/memoir/memory-prefs";
import { useMemoir } from "@/lib/memoir/store";
import { useViewCategories } from "@/lib/memoir/use-view";

export function MonthlyRecapCard() {
  const hasHydrated = useMemoir((s) => s.hasHydrated);
  const tourSeen = useMemoir((s) => s.tourSeen);
  const entries = useMemoir((s) => s.entries);
  const unlocked = useMemoir((s) => s.unlocked);
  const peeking = useIsPeeking();
  const categories = useViewCategories();
  const now = previewNowMs();
  const today = localDayKey(new Date(now));
  const [seen, setSeen] = useState<string | null | undefined>(undefined);

  useEffect(() => {
    if (!hasHydrated) return;
    try {
      setSeen(readSeenMonthKey(window.localStorage.getItem(MONTHLY_RECAP_KEY)));
    } catch {
      setSeen(null);
    }
  }, [hasHydrated]);

  const optedIn = useMemoryPref("monthlyRecap");
  if (!optedIn) return null;
  if (peeking || !hasHydrated || !tourSeen || seen === undefined) return null;
  if (!shouldOfferMonthlyRecap(today, seen)) return null;
  const recap = previousMonthRecap(entries, today);
  if (!recap) return null;

  const close = () => {
    setSeen(recap.monthKey);
    try {
      window.localStorage.setItem(MONTHLY_RECAP_KEY, recap.monthKey);
    } catch {
      /* private mode */
    }
  };

  const cover = recap.cover;
  const label = cover ? stickerLabelForEntry(cover, categories) : "";

  return (
    <div className="recap-slip on-cork" role="status" aria-labelledby="monthly-recap-title">
      <div className="recap-slip-cover" aria-hidden={cover ? undefined : true}>
        {cover?.photo ? (
          <FilteredPhoto
            src={cover.photo}
            filterId={cover.photoFilter}
            unlocked={unlocked}
            now={now}
            className="recap-slip-photo"
            imgClassName="recap-slip-photo-img"
          />
        ) : cover ? (
          <KindMark kind={cover.kind} label={label} className="recap-slip-mark" />
        ) : (
          <span className="recap-slip-blank">a quiet, pretty cover</span>
        )}
      </div>
      <div className="recap-slip-copy">
        <p className="a2hs-tip-kicker" id="monthly-recap-title">
          a look back
        </p>
        <p className="recap-slip-line">{monthlyRecapLine(recap)}</p>
        {cover ? (
          <Link to="/kept/$id" params={{ id: cover.id }} className="recap-slip-action">
            open one
          </Link>
        ) : null}
      </div>
      <button type="button" className="backup-nudge-x" aria-label="dismiss this look back" onClick={close}>
        <X className="size-4" strokeWidth={2.4} aria-hidden="true" />
      </button>
    </div>
  );
}
