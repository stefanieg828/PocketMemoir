/**
 * Preview / DEV-only clock. Live pocketmemoir.fun production builds ignore
 * ?previewNow and always use the real time, so drop dates cannot be skipped.
 */
export function isPreviewBuild(): boolean {
  try {
    return Boolean(
      typeof import.meta !== "undefined" &&
        (import.meta.env?.VITE_PREVIEW === "1" || import.meta.env?.DEV),
    );
  } catch {
    return false;
  }
}

function parseClock(raw: string | null | undefined): number | undefined {
  if (!raw) return undefined;
  const trimmed = raw.trim();
  if (!trimmed) return undefined;
  const ms = Date.parse(trimmed);
  return Number.isFinite(ms) ? ms : undefined;
}

/**
 * Read an override only in preview or dev. Production always returns
 * `fallback` (Date.now() by default).
 */
export function previewNowMs(fallback: number = Date.now()): number {
  if (!isPreviewBuild() || typeof window === "undefined") return fallback;
  try {
    const url = new URL(window.location.href);
    const fromQuery = parseClock(url.searchParams.get("previewNow"));
    if (fromQuery != null) return fromQuery;
  } catch {
    /* ignore */
  }
  try {
    const fromSession = parseClock(sessionStorage.getItem("pm.previewNow"));
    if (fromSession != null) return fromSession;
  } catch {
    /* ignore */
  }
  return fallback;
}

export function setPreviewNow(iso: string | null) {
  if (!isPreviewBuild() || typeof window === "undefined") return;
  try {
    if (iso) sessionStorage.setItem("pm.previewNow", iso);
    else sessionStorage.removeItem("pm.previewNow");
  } catch {
    /* ignore */
  }
}
