import { useEffect } from "react";
import { X } from "lucide-react";
import { GA_EVENTS, trackEvent } from "@/lib/memoir/analytics";
import { usePwaInstall } from "@/lib/memoir/use-pwa-install";
import { useIsPeeking } from "@/lib/memoir/peek-session";
import { useMemoir } from "@/lib/memoir/store";

const PLAY_STORE_URL = "https://play.google.com/store/apps/details?id=fun.pocketmemoir.app";

function PlayBadge({ className }: { className?: string }) {
  return (
    <a
      className={className ?? "play-badge-link"}
      href={PLAY_STORE_URL}
      target="_blank"
      rel="noopener noreferrer"
    >
      <img
        className="play-badge-img"
        src="/google-play-badge.png"
        alt="Get it on Google Play"
        width={646}
        height={250}
      />
    </a>
  );
}

/**
 * Soft first-visit Add to Home Screen / install slip.
 * Waits until the tour is done (or was skipped) so it never stacks on top.
 * Dismiss (X) calls dismissA2hsTip → dual-writes pocketmemoir.v1 +
 * pocketmemoir.a2hsTipDismissed (TWA-safe).
 * Never shown when already installed: display-mode standalone/fullscreen/minimal-ui,
 * iOS navigator.standalone, or Android TWA (document.referrer android-app://).
 */
export function A2hsTip() {
  const hasHydrated = useMemoir((s) => s.hasHydrated);
  const tourSeen = useMemoir((s) => s.tourSeen);
  const dismissed = useMemoir((s) => s.a2hsTipDismissed);
  const dismiss = useMemoir((s) => s.dismissA2hsTip);
  const peeking = useIsPeeking();
  const { standalone, ios, android, playAppInstalled, playCheckPending, canPrompt, choice, promptInstall } = usePwaInstall();

  // Once they install (or accept the prompt), tuck the tip away for good.
  useEffect(() => {
    if (standalone || choice === "accepted") dismiss();
  }, [standalone, choice, dismiss]);

  if (!hasHydrated || !tourSeen || dismissed || standalone || peeking) return null;
  // Hide the Play first-visit card while the install check is in flight, and
  // when the Play app is already on the device. Fail-open otherwise (show it).
  if (android && (playCheckPending || playAppInstalled)) return null;

  // iOS always gets Share steps. Android gets the official Play badge (not A2HS).
  // Other Chromium gets Install when BIP is ready.
  // Soft menu hint only on touch-ish phones — skip quiet desktop nags.
  const touchy =
    typeof window !== "undefined" &&
    (window.matchMedia("(hover: none) and (pointer: coarse)").matches ||
      Math.min(window.innerWidth, window.innerHeight) < 520);
  // iPhone only (dec 2026): the small, dismissible share then add to home screen tip shows on iPhone.
  // Android keeps its Google Play badge card, and the other install nudges stay as they were.
  const iphone = ios && typeof navigator !== "undefined" && /iPhone|iPod/i.test(navigator.userAgent);
  const mode: "ios" | "play" | "prompt" | "menu" | null = ios
    ? (iphone ? "ios" : null)
    : android
      ? "play"
      : canPrompt
        ? "prompt"
        : touchy
          ? "menu"
          : null;

  if (!mode) return null;

  return (
    <div className="a2hs-tip backup-nudge" role="status">
      <div className="a2hs-tip-copy">
        <p className="a2hs-tip-kicker">pocket it</p>
        {mode === "ios" ? (
          <p className="backup-nudge-text a2hs-tip-body">
            tap <strong>share</strong>, then <strong>add to home screen</strong> for a tiny scrapbook
            right on your phone.
          </p>
        ) : mode === "play" ? (
          <p className="backup-nudge-text a2hs-tip-body">
            get pocket memoir on google play — a tiny scrapbook right on your phone.
          </p>
        ) : mode === "prompt" ? (
          <p className="backup-nudge-text a2hs-tip-body">
            add pocket memoir to your home screen — one tap, and it’s right there.
          </p>
        ) : (
          <p className="backup-nudge-text a2hs-tip-body">
            add pocket memoir to your home screen from the browser menu — it’ll sit there like a
            little scrapbook.
          </p>
        )}
      </div>
      <div className="backup-nudge-actions a2hs-tip-actions">
        {mode === "play" ? (
          <PlayBadge className="play-badge-link a2hs-tip-play" />
        ) : mode === "prompt" ? (
          <button
            type="button"
            className="kind-chip a2hs-tip-install"
            onClick={() => {
              void promptInstall();
            }}
          >
            add to home screen
          </button>
        ) : null}
        <button
          type="button"
          className="backup-nudge-x"
          aria-label="Not now"
          onClick={() => {
            trackEvent(GA_EVENTS.a2hsDismiss);
            dismiss();
          }}
        >
          <X className="size-4" strokeWidth={2.4} aria-hidden="true" />
        </button>
      </div>
    </div>
  );
}

/** Quiet install line for Keep them safe — only when not already installed. */
export function A2hsSettingsHint() {
  const { standalone, ios, android, playAppInstalled, playCheckPending, canPrompt, promptInstall } = usePwaInstall();
  if (standalone) return null;
  if (android && (playCheckPending || playAppInstalled)) return null;

  return (
    <div className="a2hs-settings">
      <p className="a2hs-settings-lede">
        {android ? "want it on your phone?" : "want it on your home screen?"}
      </p>
      {ios ? (
        <p className="a2hs-settings-steps">
          tap share → add to home screen. soft little icon, yours alone.
        </p>
      ) : android ? (
        <>
          <p className="a2hs-settings-steps">get pocket memoir on google play.</p>
          <PlayBadge className="play-badge-link a2hs-settings-play" />
        </>
      ) : canPrompt ? (
        <button
          type="button"
          className="kind-chip a2hs-settings-install"
          onClick={() => {
            void promptInstall();
          }}
        >
          add to home screen
        </button>
      ) : (
        <p className="a2hs-settings-steps">
          look for install / add to home screen in the browser menu.
        </p>
      )}
    </div>
  );
}
