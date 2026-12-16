import { useEffect, useState, type ReactNode } from "react";

if (typeof window !== "undefined" && (import.meta.env.VITE_PREVIEW === "1" || import.meta.env.DEV)) {
  try {
    // ?a2hs=1 brings the iPhone add to home screen tip back for a preview check.
    if (new URLSearchParams(window.location.search).get("a2hs") === "1") window.localStorage.setItem("pocketmemoir.a2hsTipDismissed", "0");
    const seen = window.localStorage.getItem("pocketmemoir.tourSeen");
    if (seen !== "0") {
      if (seen !== "1") window.localStorage.setItem("pocketmemoir.tourSeen", "1");
      if (!window.localStorage.getItem("pocketmemoir.shelfLedeDismissed")) {
        window.localStorage.setItem("pocketmemoir.shelfLedeDismissed", "1");
      }
      if (!window.localStorage.getItem("pocketmemoir.a2hsTipDismissed")) {
        window.localStorage.setItem("pocketmemoir.a2hsTipDismissed", "1");
      }
    }
  } catch {
    /* private mode */
  }
}

/**
 * Loads preview-only tools (sample scraps, clock jumps) in DEV or when
 * VITE_PREVIEW=1. The live GitHub Pages build does not set that flag, so
 * this stays an empty stub there.
 */
export function PreviewHost() {
  const [tools, setTools] = useState<ReactNode>(null);
  useEffect(() => {
    if (import.meta.env.VITE_PREVIEW === "1" || import.meta.env.DEV) {
      void import("./preview-tools").then((m) => setTools(<m.PreviewTools />));
    }
  }, []);
  return <>{tools}</>;
}
