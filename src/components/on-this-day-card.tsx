import { useEffect, useState } from "react";
import { Link } from "@tanstack/react-router";
import { X } from "lucide-react";
import { FilteredPhoto } from "@/components/filtered-photo";
import { KindMark } from "@/components/kind-mark";
import {
  dismissalIdsForToday,
  findOnThisDay,
  localDayKey,
  ON_THIS_DAY_KEY,
  onThisDayLine,
  readOnThisDayDismissal,
  writeOnThisDayDismissal,
} from "@/lib/memoir/on-this-day";
import { useIsPeeking } from "@/lib/memoir/peek-session";
import { previewNowMs } from "@/lib/memoir/preview-clock";
import { useMemoir } from "@/lib/memoir/store";
import { stickerLabelForEntry } from "@/lib/memoir/categories";
import { useViewCategories } from "@/lib/memoir/use-view";
import { useMemoryPref } from "@/lib/memoir/memory-prefs";

function todayKey(now: number): string {
  return localDayKey(new Date(now));
}

/**
 * Gentle, once-a-day, dismissible memory on the shelf. Closing it only
 * hides that scrap for today, so it can come back next year.
 */
export function OnThisDayCard() {
  const hasHydrated = useMemoir((s) => s.hasHydrated);
  const tourSeen = useMemoir((s) => s.tourSeen);
  const entries = useMemoir((s) => s.entries);
  const unlocked = useMemoir((s) => s.unlocked);
  const peeking = useIsPeeking();
  const categories = useViewCategories();
  const now = previewNowMs();
  const today = todayKey(now);
  const [dismissed, setDismissed] = useState<string[] | null>(null);
  const optedIn = useMemoryPref("onThisDay");

  useEffect(() => {
    if (!hasHydrated) return;
    try {
      const stored = readOnThisDayDismissal(window.localStorage.getItem(ON_THIS_DAY_KEY));
      setDismissed(dismissalIdsForToday(stored, today));
    } catch {
      setDismissed([]);
    }
  }, [hasHydrated, today]);

  if (peeking || !hasHydrated || !tourSeen || dismissed == null) return null;
  if (!optedIn) return null;
  const memory = findOnThisDay(entries, today, dismissed);
  if (!memory) return null;

  const close = () => {
    const ids = [...dismissed, memory.entry.id];
    setDismissed(ids);
    try {
      window.localStorage.setItem(ON_THIS_DAY_KEY, writeOnThisDayDismissal(today, ids));
    } catch {
      /* private mode */
    }
  };

  const entry = memory.entry;
  const label = stickerLabelForEntry(entry, categories);

  return (
    <div className="memory-slip on-cork" role="status" aria-labelledby="on-this-day-title">
      <div className="memory-slip-copy">
        <p className="a2hs-tip-kicker" id="on-this-day-title">
          {onThisDayLine(memory)}
        </p>
        <Link
          to="/kept/$id"
          params={{ id: entry.id }}
          className="memory-slip-link"
        >
          {entry.photo ? (
            <FilteredPhoto
              src={entry.photo}
              filterId={entry.photoFilter}
              unlocked={unlocked}
              now={now}
              className="memory-slip-photo"
              imgClassName="memory-slip-photo-img"
            />
          ) : (
            <KindMark kind={entry.kind} label={label} className="memory-slip-mark" />
          )}
          <span className="memory-slip-text">
            <span className="memory-slip-title">{entry.title}</span>
            <span className="memory-slip-action">open this scrap</span>
          </span>
        </Link>
      </div>
      <button type="button" className="backup-nudge-x" aria-label="dismiss for today" onClick={close}>
        <X className="size-4" strokeWidth={2.4} aria-hidden="true" />
      </button>
    </div>
  );
}
