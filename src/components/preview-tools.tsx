import { useEffect } from "react";
import { isPreviewBuild, previewNowMs, setPreviewNow } from "@/lib/memoir/preview-clock";
import { clearPreviewDemo, ensurePreviewDemo } from "@/lib/memoir/preview-demo";
import { useMemoir } from "@/lib/memoir/store";

const JUMPS = [
  { label: "today", iso: null },
  { label: "Monday Dec 7", iso: "2026-12-07T15:00:00Z" },
  { label: "Monday Dec 14", iso: "2026-12-14T15:00:00Z" },
] as const;

function applyClock(iso: string | null) {
  setPreviewNow(iso);
  const url = new URL(window.location.href);
  if (iso) url.searchParams.set("previewNow", iso);
  else url.searchParams.delete("previewNow");
  window.location.assign(`${url.pathname}${url.search}${url.hash}`);
}

/** Phone-preview chrome. Not mounted on the live production build. */
export function PreviewTools() {
  const hasHydrated = useMemoir((s) => s.hasHydrated);
  const unlocked = useMemoir((s) => s.unlocked);
  const setUnlocked = useMemoir((s) => s.setUnlocked);

  useEffect(() => {
    if (hasHydrated) ensurePreviewDemo();
  }, [hasHydrated]);

  if (!isPreviewBuild()) return null;

  const now = previewNowMs();
  const when = new Intl.DateTimeFormat("en-US", {
    timeZone: "America/Chicago",
    weekday: "short",
    month: "short",
    day: "numeric",
    hour: "numeric",
    minute: "2-digit",
  }).format(new Date(now));

  return (
    <div className="preview-banner on-cork" role="note">
      <p>
        preview only, not the live app · clock {when} CT
      </p>
      <div className="preview-banner-actions">
        {JUMPS.map((j) => (
          <button type="button" key={j.label} onClick={() => applyClock(j.iso)}>
            {j.label}
          </button>
        ))}
        <button type="button" onClick={() => setUnlocked(!unlocked)}>
          {unlocked ? "little scraps" : "try unlocked"}
        </button>
        <button
          type="button"
          onClick={() => {
            clearPreviewDemo();
            window.location.reload();
          }}
        >
          clear samples
        </button>
      </div>
    </div>
  );
}
