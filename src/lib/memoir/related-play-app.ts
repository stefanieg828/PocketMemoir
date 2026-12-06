import { isRunningAsInstalledApp } from "@/lib/memoir/installed-display";

/** Play package id declared in related_applications and the shipped TWA. */
export const PLAY_APP_ID = "fun.pocketmemoir.app";

type RelatedApp = { id?: string; platform?: string; url?: string };

export type RelatedPlaySnap = {
  /** True only after a successful check found the Play package. */
  installed: boolean;
  /** True while getInstalledRelatedApps() is in flight (Android + API present). */
  pending: boolean;
  /** Check has settled, or was skipped because the API / UA does not apply. */
  ready: boolean;
};

const listeners = new Set<() => void>();
let snap: RelatedPlaySnap = { installed: false, pending: false, ready: false };
let started = false;

function emit() {
  for (const l of listeners) l();
}

function applyHtmlClasses() {
  if (typeof document === "undefined") return;
  const h = document.documentElement;
  h.classList.toggle("pm-play-pending", snap.pending);
  h.classList.toggle("pm-has-play-app", snap.installed);
}

function setSnap(patch: Partial<RelatedPlaySnap>) {
  snap = { ...snap, ...patch };
  applyHtmlClasses();
  emit();
}

function isIos(): boolean {
  if (typeof navigator === "undefined") return false;
  const ua = navigator.userAgent;
  if (/iPhone|iPad|iPod/i.test(ua)) return true;
  return navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1;
}

function isAndroid(): boolean {
  if (typeof navigator === "undefined") return false;
  if (isIos()) return false;
  return /Android/i.test(navigator.userAgent);
}

function hasGira(): boolean {
  return (
    typeof navigator !== "undefined" &&
    typeof (navigator as Navigator & { getInstalledRelatedApps?: unknown }).getInstalledRelatedApps ===
      "function"
  );
}

/**
 * Feature-detect getInstalledRelatedApps(), fail open (treat as not installed
 * if the API is missing, throws, or times out). Starts on first import.
 */
export function startRelatedPlayCheck(): void {
  if (started || typeof window === "undefined") return;
  started = true;
  if (!isAndroid() || isRunningAsInstalledApp() || !hasGira()) {
    setSnap({ installed: false, pending: false, ready: true });
    return;
  }
  setSnap({ installed: false, pending: true, ready: false });
  let done = false;
  const finish = (installed: boolean) => {
    if (done) return;
    done = true;
    setSnap({ installed, pending: false, ready: true });
  };
  const tid = window.setTimeout(() => finish(false), 2000);
  try {
    const nav = navigator as Navigator & {
      getInstalledRelatedApps: () => Promise<RelatedApp[]>;
    };
    void nav
      .getInstalledRelatedApps()
      .then((apps) => {
        window.clearTimeout(tid);
        const found = (apps ?? []).some((a) => {
          if (!a) return false;
          if (a.platform && a.platform !== "play") return false;
          return a.id === PLAY_APP_ID;
        });
        finish(found);
      })
      .catch(() => {
        window.clearTimeout(tid);
        finish(false);
      });
  } catch {
    window.clearTimeout(tid);
    finish(false);
  }
}

if (typeof window !== "undefined") startRelatedPlayCheck();

export function subscribeRelatedPlay(cb: () => void): () => void {
  startRelatedPlayCheck();
  listeners.add(cb);
  return () => {
    listeners.delete(cb);
  };
}

export function getRelatedPlaySnap(): RelatedPlaySnap {
  startRelatedPlayCheck();
  return snap;
}

export function getRelatedPlayServerSnap(): RelatedPlaySnap {
  return { installed: false, pending: false, ready: true };
}
