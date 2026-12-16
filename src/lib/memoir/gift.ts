/**
 * 12 days of gifts: a daily code (or ?gift=CODE link) unlocks big scraps forever.
 * The gift service signs a normal big scraps token, so the unlock works offline like a purchase.
 */
import { toast } from "sonner";
import { useMemoir } from "@/lib/memoir/store";
import { verifyUnlockToken } from "@/lib/memoir/unlock-token";

export const GIFT_API = "https://api.pocketmemoir.fun/gift";

type GiftReply = { ok?: boolean; token?: string; pmToken?: string; error?: string; already?: boolean };

async function grant(j: GiftReply, email: string, restored: boolean): Promise<void> {
  if (!j.pmToken || !(await verifyUnlockToken(j.pmToken))) {
    toast.error("that gift didn't check out. try again in a moment.");
    return;
  }
  const s = useMemoir.getState();
  s.setUnlockToken(j.pmToken);
  s.setUnlockEmail(email);
  toast.success(restored ? "welcome back! big scraps restored" : "your gift is here! big scraps are yours forever");
}

let started = false;
/** Loads the shared claim sheet once. Safe to call many times. */
export function startGifts(): void {
  if (started || typeof window === "undefined") return;
  started = true;
  const w = window as unknown as Record<string, unknown>;
  w.GIFT_APP = {
    app: "pm",
    api: GIFT_API,
    paper: "#fbf5ea",
    ink: "#2f2a26",
    line: "#dccdb4",
    accent: "#b4553f",
    display: '"Patrick Hand", "Comic Neue", cursive',
    body: "inherit",
    copy: {
      title: "\u{1F381} a gift for you",
      body: "you found a 12 days of gifts code! add your email and big scraps are yours forever, free.",
      restoreTitle: "restore your gift",
      restoreBody: "type the email you used when you claimed your gift and we'll bring big scraps right back.",
      codeLabel: "your code",
      codePh: "today's code",
      emailLabel: "your email",
      emailPh: "you@email.com",
      go: "claim my gift",
      restoreGo: "restore my gift",
      haveCode: "i have a code",
      restoreLink: "claimed one before? restore it",
      needCode: "type your code first.",
      needEmail: "add your email so you can restore your gift later.",
      checking: "checking…",
      won: "it's yours! big scraps are unlocked.",
      already: "welcome back! your gift is right here.",
      haveIt: "big scraps are already yours. enjoy!",
      offline: "couldn't reach the gift desk. check your connection and try again.",
      fine: "we only use your email so you can restore your gift on a new phone. one gift per person.",
    },
    hasGift: () => useMemoir.getState().unlocked,
    toast: (m: string) => toast(m),
    grant,
  };
  const s = document.createElement("script");
  s.src = `${import.meta.env.BASE_URL || "/"}gift-core.js?v=1`;
  s.defer = true;
  document.head.appendChild(s);
}

/** Opens the claim sheet (code box). */
export function openGiftSheet(code = ""): void {
  startGifts();
  const w = window as unknown as { GIFT_OPEN?: (c: string) => void };
  if (w.GIFT_OPEN) w.GIFT_OPEN(code);
  else window.setTimeout(() => w.GIFT_OPEN?.(code), 600);
}

/** Restore a gift by email. Returns a big scraps token or null. */
export async function restoreGiftByEmail(email: string): Promise<{ token: string } | null> {
  try {
    const r = await fetch(`${GIFT_API}/restore`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ app: "pm", email }),
      cache: "no-store",
    });
    const j = (await r.json().catch(() => null)) as GiftReply | null;
    if (r.ok && j?.pmToken && (await verifyUnlockToken(j.pmToken))) return { token: j.pmToken };
  } catch {
    /* offline */
  }
  return null;
}
