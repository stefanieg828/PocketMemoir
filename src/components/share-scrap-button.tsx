import { useState } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { previewNowMs } from "@/lib/memoir/preview-clock";
import { renderScrapCard, scrapCardFilename, shareOrDownloadCard } from "@/lib/memoir/share-card";
import type { MemoirEntry } from "@/lib/memoir/types";

type ShareScrapButtonProps = {
  entry: MemoirEntry;
  unlocked: boolean;
};

/** One tap: a pretty picture of the scrap, shared or saved. */
export function ShareScrapButton({ entry, unlocked }: ShareScrapButtonProps) {
  const [busy, setBusy] = useState(false);

  async function onShare() {
    if (busy) return;
    setBusy(true);
    try {
      const blob = await renderScrapCard(entry, { now: previewNowMs(), unlocked });
      const filename = scrapCardFilename(entry.title);
      const result = await shareOrDownloadCard(blob, filename, entry.title);
      toast(result === "shared" ? "shared that scrap." : "saved a picture of that scrap.");
    } catch (err) {
      const name = err instanceof Error ? err.name : "";
      if (name === "AbortError") return;
      toast("couldn't make that picture just now.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <Button type="button" variant="ink" onClick={() => void onShare()} disabled={busy}>
      {busy ? "one moment" : "share this scrap"}
    </Button>
  );
}
