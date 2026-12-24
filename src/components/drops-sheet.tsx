import { useEffect, useMemo, useRef, useState } from "react";
import { Link, useNavigate } from "@tanstack/react-router";
import { toast } from "sonner";
import { create } from "zustand";
import { X } from "lucide-react";
import { MemoriesJar } from "@/components/memories-jar";
import { StickerMark } from "@/components/sticker-mark";
import { usePhotoMakerUi } from "@/components/photo-sticker-maker";
import { deletePhotoSticker, PHOTO_STICKER_CAP, usePhotoStickers } from "@/lib/memoir/photo-stickers";
import { useStickerUi } from "@/lib/memoir/sticker-ui";
import type { StickerMarkId } from "@/lib/memoir/stickers";
import { useMemoir } from "@/lib/memoir/store";
import { useUnlockUi } from "@/lib/memoir/unlock-ui";
import { useIsPeeking } from "@/lib/memoir/peek-session";
import { categoryForEntry, categoryLabel, countByCategory, resolveShelf } from "@/lib/memoir/categories";
import { shareOrDownloadCard } from "@/lib/memoir/share-card";
import { printScrapbook, renderBoardCard, renderRecapCard, yearRecap, MONTH_NAMES } from "@/lib/memoir/drop-cards";
import {
  COZY_CHECKLIST,
  DROPS,
  HOLIDAYS,
  HOLIDAY_MEMORY_PROMPTS,
  dropDate,
  dropOverride,
  dropState,
  dropToday,
  dropsWindowOpen,
  fmtDropDate,
  getMyHolidays,
  getPinned,
  getWinter,
  latestDrop,
  setMyHolidays,
  setPinned,
  setWinter,
  applyWinter,
  useDropSettings,
  isDropOpen,
  type Drop,
  type Prompt,
} from "@/lib/memoir/drops";
import { TITLE_MAX } from "@/lib/memoir/types";
import { GIFT_API, openGiftSheet } from "@/lib/memoir/gift";
import { CARD_DESIGNS, GREETINGS, renderHolidayCard, type CardDesign } from "@/lib/memoir/holiday-card";
import { addDays, deleteCapsule, localToday, openCapsule, sealCapsule, useCapsules } from "@/lib/memoir/capsules";
import { compressPhoto } from "@/lib/memoir/photos";
import { bonusMonthName, currentBonusPack, markBonusSeen, useBonusSeen } from "@/lib/memoir/bonus-pack";
import { previewNowMs } from "@/lib/memoir/preview-clock";
import { markDropSeen } from "@/lib/memoir/drops-seen";

export const useDropsUi = create<{ open: boolean; day: number | null; show: (day?: number | null) => void; close: () => void }>((set) => ({
  open: false,
  day: null,
  show: (day = null) => set({ open: true, day }),
  close: () => set({ open: false, day: null }),
}));

const tagFor = (d: Drop, st: string) =>
  st === "wip" ? "in the works" : st === "soon" ? "opens " + fmtDropDate(dropDate(d)) : st === "paid" ? "\u{1F512} big scraps" : d.free ? "free for everyone" : "big scraps";

/** Shelf card during the 12 days (and jan 1 to 7). */
type GiftLive = { ok: boolean; state: "soon" | "open" | "soldout" | "over"; code?: string; left?: number; cap?: number; extended?: boolean };

/** Today's gift code and live count (no manual posting). Refreshes every minute while visible. */
function useGiftLive(enabled: boolean): GiftLive | null {
  const [live, setLive] = useState<GiftLive | null>(null);
  useEffect(() => {
    if (!enabled) return;
    let dead = false;
    const go = () => {
      if (document.hidden) return;
      const o = dropOverride();
      let q = "?app=pm";
      if (o) {
        q += "&preview_day=" + o;
        try {
          if (/[?&]gift_full=1/.test(window.location.search)) sessionStorage.setItem("pm.giftFull", "1");
          if (/[?&]gift_full=0/.test(window.location.search)) sessionStorage.removeItem("pm.giftFull");
          if (sessionStorage.getItem("pm.giftFull") === "1") q += "&preview_full=1";
        } catch {
          /* ignore */
        }
      }
      fetch(GIFT_API + "/live" + q, { cache: "no-store" })
        .then((r) => r.json())
        .then((j: GiftLive) => {
          if (!dead && j && j.ok) setLive(j);
        })
        .catch(() => {});
    };
    go();
    const t = window.setInterval(go, 60000);
    const vis = () => !document.hidden && go();
    document.addEventListener("visibilitychange", vis);
    return () => {
      dead = true;
      window.clearInterval(t);
      document.removeEventListener("visibilitychange", vis);
    };
  }, [enabled]);
  return live;
}

export function DropsCard() {
  const hasHydrated = useMemoir((s) => s.hasHydrated);
  const unlocked = useMemoir((s) => s.unlocked);
  const show = useDropsUi((s) => s.show);
  const peeking = useIsPeeking();
  const windowOpen = dropsWindowOpen();
  const live = useGiftLive(hasHydrated && !peeking && !unlocked && windowOpen);
  if (!hasHydrated || peeking || !windowOpen) return null;
  const cur = latestDrop();
  const today = dropToday();
  if (!unlocked && live && today <= "2027-01-01" && (live.state === "open" || live.state === "soldout")) {
    const open = live.state === "open" && live.code;
    return (
      <div className={"drops-card on-cork drops-card-split" + (open ? " drops-card-gift" : "")}>
        <button
          type="button"
          className="drops-card-main"
          onClick={() => (open ? openGiftSheet(live.code) : show(cur && dropDate(cur) === today ? cur.day : null))}
        >
          <span className="drops-card-g" aria-hidden="true">{"\u{1F381}"}</span>
          <span className="drops-card-t">
            <b>{open ? "free big scraps forever \u00B7 code " + live.code : "today\u2019s gifts are all claimed"}</b>
            <small>
              {open
                ? live.left + " of " + live.cap + " left " + (live.extended ? "from day 1" : "today") + " \u00B7 tap to claim yours"
                : "come back tomorrow for a new code. tap to see today\u2019s drop."}
            </small>
          </span>
        </button>
        <button type="button" className="drops-card-all" onClick={() => show(null)}>
          see all 12 days
        </button>
      </div>
    );
  }
  const fresh = cur && dropDate(cur) === today;
  const st = cur ? dropState(cur, unlocked) : "soon";
  return (
    <button type="button" className="drops-card on-cork" onClick={() => show(fresh && cur ? cur.day : null)}>
      <span className="drops-card-g" aria-hidden="true">{"\u{1F381}"}</span>
      <span className="drops-card-t">
        <b>12 days of gifts{fresh && cur ? " \u00B7 day " + cur.day : ""}</b>
        <small>
          {fresh && cur
            ? (cur.star ? "\u2605 " : "") + cur.title + (st === "paid" ? " \u00B7 big scraps" : cur.free ? " \u00B7 free for everyone" : "")
            : today > "2027-01-01"
              ? "all the drops are here. tap to see them."
              : "a little something new is waiting. tap to see."}
        </small>
      </span>
    </button>
  );
}

/** Pinned favorite at the top of the shelf. */
export function PinnedCard() {
  useDropSettings();
  const entries = useMemoir((s) => s.entries);
  const unlocked = useMemoir((s) => s.unlocked);
  const hasHydrated = useMemoir((s) => s.hasHydrated);
  const peeking = useIsPeeking();
  if (!hasHydrated || peeking || !isDropOpen("pin", unlocked)) return null;
  const id = getPinned();
  const e = id ? entries.find((x) => x.id === id) : undefined;
  if (!e) return null;
  return (
    <div className="pinned-slip on-cork">
      <span className="pinned-slip-pin" aria-hidden="true">{"\u{1F4CC}"}</span>
      <Link to="/kept/$id" params={{ id: e.id }} className="pinned-slip-link">
        {e.photo ? <img src={e.photo} alt="" className="pinned-slip-photo" /> : null}
        <span>
          <small>pinned favorite</small>
          <b>{e.title}</b>
        </span>
      </Link>
      <button type="button" className="backup-nudge-x" aria-label="unpin" onClick={() => setPinned(null)}>
        <X className="size-4" strokeWidth={2.4} aria-hidden="true" />
      </button>
    </div>
  );
}

/** Pin button for the scrap page (day 10, free). */
export function PinScrapButton({ id }: { id: string }) {
  useDropSettings();
  const unlocked = useMemoir((s) => s.unlocked);
  if (!isDropOpen("pin", unlocked)) return null;
  const on = getPinned() === id;
  return (
    <button
      type="button"
      className="drop-btn drop-btn-alt"
      aria-pressed={on}
      onClick={() => {
        setPinned(on ? null : id);
        toast(on ? "unpinned." : "pinned to the top of your shelf.");
      }}
    >
      {on ? "\u{1F4CC} pinned" : "\u{1F4CC} pin to top"}
    </button>
  );
}

/** Keeps the winter look in sync with the drop and the user's toggle. */
export function WinterSync() {
  const n = useDropSettings();
  const unlocked = useMemoir((s) => s.unlocked);
  const look = useMemoir((s) => s.look);
  const mode = useMemoir((s) => s.mode);
  useEffect(() => {
    applyWinter(unlocked);
  }, [n, unlocked, look, mode]);
  return null;
}

function PromptList({ prompts, onGo }: { prompts: readonly Prompt[]; onGo: () => void }) {
  const navigate = useNavigate();
  return (
    <ul className="drop-prompts">
      {prompts.map((p) => (
        <li key={p.text}>
          <button
            type="button"
            onClick={() => {
              onGo();
              void navigate({ to: "/keep", search: { kind: p.kind, title: p.text.slice(0, TITLE_MAX) } });
            }}
          >
            <span>{p.text}</span>
            <span className="drop-prompt-go" aria-hidden="true">{"\u270E"}</span>
          </button>
        </li>
      ))}
    </ul>
  );
}

function ChecklistPanel({ onGo }: { onGo: () => void }) {
  const addEntry = useMemoir((s) => s.addEntry);
  const navigate = useNavigate();
  return (
    <>
      <ul className="drop-check">
        {COZY_CHECKLIST.map((t) => (
          <li key={t}>{"\u2610 "}{t}</li>
        ))}
      </ul>
      <button
        type="button"
        className="drop-btn"
        onClick={() => {
          const e = addEntry({
            kind: "list",
            title: "cozy nights in",
            how: "my winter list for slow nights at home.",
            facts: "",
            note: "",
            todos: COZY_CHECKLIST.map((text, i) => ({ id: "cozy-" + i, text, done: false })),
          });
          onGo();
          toast("cozy nights in is on your shelf.");
          void navigate({ to: "/kept/$id", params: { id: e.id } });
        }}
      >
        add it to my shelf
      </button>
    </>
  );
}

function HolidaysPanel({ onGo }: { onGo: () => void }) {
  useDropSettings();
  const mine = getMyHolidays();
  const picked = HOLIDAYS.filter((h) => mine.includes(h.id));
  return (
    <>
      <p className="drop-sub">tap the ones you celebrate. you can change them anytime.</p>
      <div className="drop-chips">
        {HOLIDAYS.map((h) => {
          const on = mine.includes(h.id);
          return (
            <button key={h.id} type="button" aria-pressed={on} className={"drop-chip" + (on ? " on" : "")} onClick={() => setMyHolidays(on ? mine.filter((x) => x !== h.id) : [...mine, h.id])}>
              {h.emoji} {h.name}
            </button>
          );
        })}
      </div>
      {picked.map((h) => (
        <div key={h.id} className="drop-holiday">
          <p className="drop-holiday-h">{h.emoji} {h.name}</p>
          <PromptList prompts={h.prompts} onGo={onGo} />
        </div>
      ))}
    </>
  );
}

function useBoards() {
  const entries = useMemoir((s) => s.entries);
  const config = useMemoir((s) => s.categories);
  const mode = useMemoir((s) => s.mode);
  const unlocked = useMemoir((s) => s.unlocked);
  return useMemo(() => {
    const counts = countByCategory(entries);
    const shelf = resolveShelf(config, { unlocked, mode, counts }).filter((b) => (counts[b.id] ?? 0) > 0);
    const name = (id: string) => categoryLabel(config, id, mode);
    return { shelf, counts, name, entries };
  }, [entries, config, mode, unlocked]);
}

function BoardCardPanel() {
  const { shelf, counts, name, entries } = useBoards();
  const [id, setId] = useState(shelf[0]?.id ?? "");
  const [busy, setBusy] = useState(false);
  if (!shelf.length) return <p className="drop-sub">keep a few scraps first, then come back to share a board.</p>;
  return (
    <>
      <div className="drop-chips">
        {shelf.map((b) => (
          <button key={b.id} type="button" aria-pressed={id === b.id} className={"drop-chip" + (id === b.id ? " on" : "")} onClick={() => setId(b.id)}>
            {b.name.toLowerCase()} ({counts[b.id]})
          </button>
        ))}
      </div>
      <button
        type="button"
        className="drop-btn"
        disabled={busy || !id}
        onClick={async () => {
          setBusy(true);
          try {
            const list = entries.filter((e) => categoryForEntry(e) === id);
            const blob = await renderBoardCard(name(id), list);
            const how = await shareOrDownloadCard(blob, "pocket-memoir-" + name(id).toLowerCase().replace(/[^a-z0-9]+/g, "-") + ".png", name(id));
            if (how === "downloaded") toast("saved your board card.");
          } catch {
            toast.error("couldn't make that card. try again.");
          } finally {
            setBusy(false);
          }
        }}
      >
        {busy ? "making your card\u2026" : "share this board"}
      </button>
    </>
  );
}

function PrintPanel() {
  const { name, entries } = useBoards();
  return (
    <>
      <p className="drop-sub">{entries.length} scraps, newest first, with photos. on your phone, pick save as pdf in the print sheet.</p>
      <button type="button" className="drop-btn" disabled={!entries.length} onClick={() => printScrapbook(entries, (e) => name(categoryForEntry(e)))}>
        print or save pdf
      </button>
    </>
  );
}

function WinterPanel() {
  useDropSettings();
  const on = getWinter();
  return (
    <button type="button" className="drop-btn" aria-pressed={on} onClick={() => setWinter(!on)}>
      {on ? "turn the winter look off" : "turn on the winter look"}
    </button>
  );
}

function PinPanel() {
  useDropSettings();
  const entries = useMemoir((s) => s.entries);
  const id = getPinned();
  const e = id ? entries.find((x) => x.id === id) : undefined;
  return <p className="drop-sub">{e ? "pinned right now: " + e.title + ". open any scrap and tap pin to top to swap it." : "open any scrap and tap \u{1F4CC} pin to top. it will sit at the top of your shelf."}</p>;
}

function RecapPanel() {
  const { name, entries } = useBoards();
  const r = useMemo(() => yearRecap(entries, 2026, (e) => categoryForEntry(e)), [entries]);
  const [busy, setBusy] = useState(false);
  const max = Math.max(1, ...r.byMonth);
  if (!r.total) return <p className="drop-sub">no 2026 scraps yet. keep one and your recap will start to grow.</p>;
  return (
    <div className="drop-recap">
      <p className="drop-recap-big">{r.total} {r.total === 1 ? "scrap" : "scraps"} kept in 2026{r.photos ? " \u00B7 " + r.photos + " photos" : ""}</p>
      <div className="drop-recap-bars" aria-hidden="true">
        {r.byMonth.map((n, i) => (
          <span key={i} className={i === r.busiestMonth ? "hot" : ""} style={{ height: Math.max(4, Math.round((n / max) * 64)) + "px" }} title={MONTH_NAMES[i] + ": " + n} />
        ))}
      </div>
      <ul className="drop-recap-list">
        <li>busiest month: {MONTH_NAMES[r.busiestMonth]}</li>
        {r.topBoard ? <li>favorite board: {name(r.topBoard.id).toLowerCase()} ({r.topBoard.count})</li> : null}
        {r.first ? <li>first scrap: {r.first.title}</li> : null}
        {r.last && r.last !== r.first ? <li>last scrap: {r.last.title}</li> : null}
      </ul>
      <button
        type="button"
        className="drop-btn"
        disabled={busy}
        onClick={async () => {
          setBusy(true);
          try {
            const blob = await renderRecapCard(r, r.topBoard ? name(r.topBoard.id) : "");
            const how = await shareOrDownloadCard(blob, "my-year-in-scraps-2026.png", "my year in scraps 2026");
            if (how === "downloaded") toast("saved your recap card.");
          } catch {
            toast.error("couldn't make that card. try again.");
          } finally {
            setBusy(false);
          }
        }}
      >
        {busy ? "making your card\u2026" : "share my year"}
      </button>
    </div>
  );
}

function StickersPanel({ close }: { close: () => void }) {
  const rows = usePhotoStickers((s) => s.rows);
  const showMaker = usePhotoMakerUi((s) => s.show);
  const arm = useStickerUi((s) => s.arm);
  const placed = useMemoir((s) => s.pageStickers);
  const removePlaced = useMemoir((s) => s.removePageSticker);
  return (
    <div className="psm-panel">
      <button
        type="button"
        className="drop-btn"
        onClick={() => {
          close();
          showMaker();
        }}
      >
        {"\u2702\uFE0F"} make a photo sticker
      </button>
      {rows.length ? (
        <>
          <p className="drop-sub">your photo stickers ({rows.length} of {PHOTO_STICKER_CAP}). tap one, then tap your page to stick it.</p>
          <ul className="psm-mine">
            {rows.map((r) => (
              <li key={r.id}>
                <button
                  type="button"
                  className="psm-mine-btn"
                  aria-label="stick this photo sticker"
                  onClick={() => {
                    arm(r.id as StickerMarkId);
                    close();
                    window.setTimeout(() => document.querySelector(".sticker-layer-armed")?.scrollIntoView({ block: "center", behavior: "smooth" }), 200);
                    toast("tap your page to stick it.");
                  }}
                >
                  <StickerMark mark={r.id as StickerMarkId} />
                </button>
                <button
                  type="button"
                  className="psm-mine-x"
                  aria-label="delete this photo sticker"
                  onClick={() => {
                    if (!window.confirm("delete this photo sticker? it peels off your pages too.")) return;
                    placed.filter((p) => p.stickerId === r.id).forEach((p) => removePlaced(p.id));
                    void deletePhotoSticker(r.id);
                  }}
                >
                  <X className="size-3" strokeWidth={2.6} aria-hidden="true" />
                </button>
              </li>
            ))}
          </ul>
        </>
      ) : (
        <p className="drop-sub">your photo stickers also show up in the stickers tray on your pages.</p>
      )}
    </div>
  );
}


function CardsPanel() {
  const entries = useMemoir((s) => s.entries);
  const list = useMemo(() => [...entries].sort((a, b) => b.createdAt - a.createdAt).slice(0, 40), [entries]);
  const [design, setDesign] = useState<CardDesign>("snowy");
  const [greeting, setGreeting] = useState(GREETINGS[0]!);
  const [scrap, setScrap] = useState<string>(list.find((e) => e.photo)?.id ?? list[0]?.id ?? "");
  const [to, setTo] = useState("");
  const [message, setMessage] = useState("");
  const [from, setFrom] = useState("");
  const [busy, setBusy] = useState(false);
  const [url, setUrl] = useState<string | null>(null);
  const entry = list.find((e) => e.id === scrap) || null;
  useEffect(() => () => { if (url) URL.revokeObjectURL(url); }, [url]);
  async function make(share: boolean) {
    setBusy(true);
    try {
      const blob = await renderHolidayCard({ design, greeting, to: to.trim(), message: message.trim(), from: from.trim(), entry });
      setUrl((old) => { if (old) URL.revokeObjectURL(old); return URL.createObjectURL(blob); });
      if (share) {
        const how = await shareOrDownloadCard(blob, "holiday-card.png", greeting);
        if (how === "downloaded") toast("saved your card. send it from your photos.");
      }
    } catch {
      toast.error("couldn't make that card. try again.");
    } finally {
      setBusy(false);
    }
  }
  return (
    <div className="hc-panel">
      <p className="drops-kicker">design</p>
      <div className="drop-chips">
        {CARD_DESIGNS.map((d) => (
          <button key={d.id} type="button" aria-pressed={design === d.id} className={"drop-chip hc-sw hc-" + d.id + (design === d.id ? " on" : "")} onClick={() => setDesign(d.id)}>{d.name}</button>
        ))}
      </div>
      <p className="drops-kicker">greeting</p>
      <div className="drop-chips">
        {GREETINGS.map((g) => (
          <button key={g} type="button" aria-pressed={greeting === g} className={"drop-chip" + (greeting === g ? " on" : "")} onClick={() => setGreeting(g)}>{g}</button>
        ))}
      </div>
      {list.length ? (
        <>
          <p className="drops-kicker">add a scrap</p>
          <select className="hc-in" value={scrap} onChange={(e) => setScrap(e.target.value)} aria-label="pick a scrap">
            <option value="">no scrap, just words</option>
            {list.map((e) => (<option key={e.id} value={e.id}>{(e.photo ? "\u{1F4F7} " : "") + e.title.slice(0, 50)}</option>))}
          </select>
        </>
      ) : null}
      <input className="hc-in" placeholder="to (like grandma)" maxLength={40} value={to} onChange={(e) => setTo(e.target.value)} aria-label="to" />
      <textarea className="hc-in" rows={3} placeholder="your message" maxLength={240} value={message} onChange={(e) => setMessage(e.target.value)} aria-label="message" />
      <input className="hc-in" placeholder="from (your name)" maxLength={40} value={from} onChange={(e) => setFrom(e.target.value)} aria-label="from" />
      <div className="psm-actions">
        <button type="button" className="drop-btn drop-btn-alt" disabled={busy} onClick={() => void make(false)}>{busy ? "drawing\u2026" : "preview"}</button>
        <button type="button" className="drop-btn" disabled={busy} onClick={() => void make(true)}>{"\u{1F4AC}"} send by text</button>
      </div>
      {url ? <img className="hc-preview" src={url} alt="your holiday card" /> : null}
      <p className="drop-sub psm-tip">on your phone, send by text opens your share sheet. pick messages and choose who gets it.</p>
    </div>
  );
}

function CapsulePanel() {
  const caps = useCapsules();
  const today = localToday();
  const [title, setTitle] = useState("");
  const [note, setNote] = useState("");
  const [photo, setPhoto] = useState<string | undefined>();
  const [when, setWhen] = useState(addDays(today, 365));
  const presets: [string, string][] = [["in a month", addDays(today, 30)], ["in 6 months", addDays(today, 182)], ["in a year", addDays(today, 365)], ["next christmas", (Number(today.slice(0, 4)) + (today.slice(5) >= "12-25" ? 1 : 0)) + "-12-25"]];
  const fmt = (iso: string) => new Date(iso + "T12:00:00").toLocaleDateString("en-US", { month: "long", day: "numeric", year: "numeric" }).toLowerCase();
  return (
    <div className="tc-panel">
      <input className="hc-in" placeholder="name it (like dear future me)" maxLength={60} value={title} onChange={(e) => setTitle(e.target.value)} aria-label="capsule name" />
      <textarea className="hc-in" rows={4} placeholder="what do you want future you to remember?" maxLength={1200} value={note} onChange={(e) => setNote(e.target.value)} aria-label="note to future you" />
      <label className="drop-btn drop-btn-alt tc-photo">
        {photo ? "\u2713 photo tucked in" : "\u{1F4F7} tuck in a photo"}
        <input type="file" accept="image/*" hidden onChange={async (e) => { const f = e.target.files?.[0]; if (f) { try { setPhoto(await compressPhoto(f)); } catch { toast("couldn't add that photo."); } } }} />
      </label>
      <p className="drops-kicker">open it</p>
      <div className="drop-chips">
        {presets.map(([l, d]) => (<button key={l} type="button" aria-pressed={when === d} className={"drop-chip" + (when === d ? " on" : "")} onClick={() => setWhen(d)}>{l}</button>))}
      </div>
      <input className="hc-in" type="date" min={addDays(today, 1)} value={when} onChange={(e) => e.target.value && setWhen(e.target.value)} aria-label="open date" />
      <button
        type="button"
        className="drop-btn"
        disabled={!note.trim() && !photo}
        onClick={() => {
          try {
            sealCapsule({ title: title.trim() || "dear future me", note: note.trim(), photo, openOn: when <= today ? addDays(today, 1) : when });
            setTitle(""); setNote(""); setPhoto(undefined);
            toast("sealed! it opens " + fmt(when) + ".");
          } catch {
            toast.error("couldn't seal it. try a smaller photo.");
          }
        }}
      >
        {"\u{1F512}"} seal it until {fmt(when)}
      </button>
      {caps.length ? (
        <ul className="tc-list">
          {caps.map((c) => {
            const ready = c.openOn <= today;
            return (
              <li key={c.id} className={"tc-cap" + (ready ? " ready" : "")}>
                <span className="tc-ic" aria-hidden="true">{c.opened ? "\u{1F4DC}" : ready ? "\u2728" : "\u{1F512}"}</span>
                <span className="tc-t"><b>{c.title}</b><small>{c.opened ? "opened" : ready ? "ready to open!" : "opens " + fmt(c.openOn)}</small></span>
                {ready ? (
                  <button type="button" className="drop-chip" onClick={() => openCapsule(c.id)}>{c.opened ? "read" : "open"}</button>
                ) : (
                  <button type="button" className="drop-chip" onClick={() => { if (window.confirm("unseal and delete this capsule? you won't see what's inside.")) deleteCapsule(c.id); }}>remove</button>
                )}
                {ready && c.opened ? (
                  <div className="tc-open">
                    {c.photo ? <img src={c.photo} alt="" /> : null}
                    <p>{c.note}</p>
                    <small>sealed {new Date(c.sealedAt).toLocaleDateString("en-US", { month: "long", day: "numeric", year: "numeric" }).toLowerCase()}</small>
                  </div>
                ) : null}
              </li>
            );
          })}
        </ul>
      ) : null}
      <p className="drop-sub psm-tip">capsules stay on this phone. what&apos;s inside stays hidden until the day you pick.</p>
    </div>
  );
}


/** Shelf card for the bonus pack of the month (day 10 launch), shown to everyone until dismissed. */
export function FreePackCard() {
  const hasHydrated = useMemoir((s) => s.hasHydrated);
  const unlocked = useMemoir((s) => s.unlocked);
  const peeking = useIsPeeking();
  const show = useDropsUi((s) => s.show);
  const pack = currentBonusPack(previewNowMs());
  const seen = useBonusSeen(pack?.id);
  if (!hasHydrated || peeking || !pack || seen || !isDropOpen("free-pack", unlocked)) return null;
  return (
    <div className="drops-card on-cork fp-card bonus-card">
      <button type="button" className="drops-card-main" onClick={() => { markBonusSeen(pack.id); show(10); }}>
        <span className="drops-card-g" aria-hidden="true">{"\u2728"}</span>
        <span className="drops-card-t">
          <b>bonus sticker pack of the month</b>
          <small>free for everyone {"\u00B7"} a new bonus pack each month {"\u00B7"} tap to see it</small>
        </span>
      </button>
      <button type="button" className="backup-nudge-x" aria-label="hide this card" onClick={() => markBonusSeen(pack.id)}>
        <X className="size-4" strokeWidth={2.4} aria-hidden="true" />
      </button>
    </div>
  );
}

/** Shelf nudge when a time capsule is ready. */
export function CapsuleCard() {
  const caps = useCapsules();
  const show = useDropsUi((s) => s.show);
  const peeking = useIsPeeking();
  const today = localToday();
  const ready = caps.filter((c) => !c.opened && c.openOn <= today);
  if (peeking || !ready.length) return null;
  return (
    <button type="button" className="drops-card on-cork" onClick={() => show(9)}>
      <span className="drops-card-g" aria-hidden="true">{"\u2728"}</span>
      <span className="drops-card-t"><b>a time capsule is ready</b><small>{ready[0]!.title} is ready to open. tap to see it.</small></span>
    </button>
  );
}

function SuggestSticker() {
  const unlocked = useMemoir((s) => s.unlocked);
  const [text, setText] = useState("");
  const [msg, setMsg] = useState("");
  const [busy, setBusy] = useState(false);
  const [sent, setSent] = useState(false);
  if (!unlocked) {
    return <p className="suggest-free">got a sticker idea? suggesting stickers comes with big scraps.</p>;
  }
  const sentCount = () => {
    try { const log: number[] = JSON.parse(localStorage.getItem("pocketmemoir.suggestLog") || "[]"); return log.filter((x) => x > Date.now() - 864e5).length; } catch { return 0; }
  };
  const send = async () => {
    const t = text.trim().slice(0, 140);
    if (t.length < 2) { setMsg("type your sticker idea first."); return; }
    if (sentCount() >= 3) { setMsg("thank you! that's a few ideas for today. send more tomorrow."); return; }
    setBusy(true);
    try {
      const r = await fetch(GIFT_API + "/sticker-suggestions", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ text: t }) });
      const j = await r.json().catch(() => ({}));
      if (r.ok && j.ok) {
        try {
          let log: number[] = JSON.parse(localStorage.getItem("pocketmemoir.suggestLog") || "[]");
          log = (Array.isArray(log) ? log : []).filter((x) => x > Date.now() - 864e5);
          localStorage.setItem("pocketmemoir.suggestLog", JSON.stringify([...log, Date.now()]));
        } catch { /* ignore */ }
        setSent(true); setText("");
      } else setMsg(j.error || "that didn't go through. try again in a bit.");
    } catch { setMsg("that didn't go through. check your connection and try again."); }
    setBusy(false);
  };
  return (
    <div className="suggest-box">
      <p className="drops-kicker">{"\u{1F4A1}"} suggest a sticker</p>
      {sent ? (
        <>
          <p className="suggest-thanks">thank you! your idea is tucked away. we read every one when we pick next month's bonus pack. {"\u2764\uFE0F"}</p>
          {sentCount() < 3 ? <button type="button" className="drop-btn" onClick={() => { setSent(false); setMsg(""); }}>suggest another</button> : null}
        </>
      ) : (
        <>
          <label className="drop-sub" htmlFor="suggest-sticker">what sticker would you love to see in a bonus pack?</label>
          <textarea id="suggest-sticker" maxLength={140} rows={2} value={text} onChange={(e) => { setText(e.target.value.slice(0, 140)); setMsg(""); }} placeholder="a sleepy cat in a mitten" />
          <div className="suggest-row">
            <span className="suggest-count">{text.length}/140</span>
            <button type="button" className="drop-btn" disabled={busy} onClick={send}>{busy ? "sending\u2026" : "send my idea"}</button>
          </div>
          {msg ? <p className="drop-sub" role="status">{msg}</p> : null}
        </>
      )}
    </div>
  );
}

function FreePackPanel() {
  const pack = currentBonusPack(previewNowMs());
  if (!pack) return <p className="drop-sub">the first bonus pack arrives soon.</p>;
  return (
    <div className="fp-panel">
      <div className="bonus-slot">
        <p className="drops-kicker">{"\u2728"} bonus pack of the month {"\u00B7"} {bonusMonthName(pack)} {"\u00B7"} free for everyone</p>
        <p className="fp-name">{pack.name}</p>
        {pack.placeholder ? (
          <p className="drop-sub">placeholder slot. the stickers arrive once the theme is picked.</p>
        ) : (
          <div className="fp-marks">{pack.stickers.slice(0, pack.bonus ? 12 : 6).map((st) => (<StickerMark key={st.id} mark={st.mark} />))}</div>
        )}
      </div>
      <p className="drop-sub">find it in your stickers tray, on the bonus tab. a new bonus pack comes each month.</p>
      <SuggestSticker />
    </div>
  );
}

function DropBody({ d, close }: { d: Drop; close: () => void }) {
  switch (d.kind) {
    case "prompts":
      return <PromptList prompts={HOLIDAY_MEMORY_PROMPTS} onGo={close} />;
    case "checklist":
      return <ChecklistPanel onGo={close} />;
    case "holidays":
      return <HolidaysPanel onGo={close} />;
    case "print":
      return <PrintPanel />;
    case "board-card":
      return <BoardCardPanel />;
    case "jar":
      return <MemoriesJar onClose={close} />;
    case "winter":
      return <WinterPanel />;
    case "stickers":
      return <StickersPanel close={close} />;
    case "cards":
      return <CardsPanel />;
    case "capsule":
      return <CapsulePanel />;
    case "free-pack":
      return <FreePackPanel />;
    case "pin":
      return <PinPanel />;
    case "recap":
      return <RecapPanel />;
    default:
      return null;
  }
}

export function DropsSheet() {
  const open = useDropsUi((s) => s.open);
  const day = useDropsUi((s) => s.day);
  const show = useDropsUi((s) => s.show);
  const close = useDropsUi((s) => s.close);
  const unlocked = useMemoir((s) => s.unlocked);
  const openUnlock = useUnlockUi((s) => s.setOpen);
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (open && day != null) markDropSeen(day);
  }, [open, day]);

  useEffect(() => {
    if (!open) return;
    ref.current?.focus();
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") close();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open, close, day]);

  if (!open) return null;
  const today = dropToday();
  const o = dropOverride();
  const d = day != null ? DROPS.find((x) => x.day === day) : undefined;

  return (
    <div className="whats-new-overlay drops-overlay" onClick={(e) => e.target === e.currentTarget && close()}>
      <div className="whats-new-dialog drops-dialog" role="dialog" aria-modal="true" aria-labelledby="drops-title" tabIndex={-1} ref={ref}>
        <button type="button" className="drops-x" aria-label="close" onClick={close}>
          <X className="size-5" strokeWidth={2.4} aria-hidden="true" />
        </button>
        {d ? (
          (() => {
            const st = dropState(d, unlocked, today);
            return (
              <>
                <p className="drops-kicker">day {d.day} {"\u00B7"} {fmtDropDate(dropDate(d))} {"\u00B7"} {d.free ? "free for everyone" : "big scraps"}</p>
                <h2 className="whats-new-title" id="drops-title">{d.star ? "\u2605 " : ""}{d.title}</h2>
                <p className="drop-sub">{d.what}</p>
                {st === "open" ? (
                  <DropBody d={d} close={close} />
                ) : st === "paid" ? (
                  <button type="button" className="drop-btn" onClick={() => { close(); openUnlock(true); }}>
                    {"\u{1F512}"} get big scraps
                  </button>
                ) : st === "wip" ? (
                  <p className="drop-sub drops-preview">preview note: this drop is on the calendar but not built yet.</p>
                ) : (
                  <p className="drop-sub">this one opens {fmtDropDate(dropDate(d))}. check back then!</p>
                )}
                {d.bonus ? (
                  <div className="drop-bonus">
                    <p className="drops-kicker">{"\u{1F381}"} bonus {"\u00B7"} {d.bonus.free ? "free for everyone" : "big scraps"}</p>
                    <h3 className="drop-bonus-title">{d.bonus.title}</h3>
                    <p className="drop-sub">{d.bonus.what}</p>
                    {(() => {
                      const bs = dropState(d.bonus, unlocked, today);
                      return bs === "open" ? (
                        <DropBody d={d.bonus} close={close} />
                      ) : bs === "paid" ? (
                        <button type="button" className="drop-btn" onClick={() => { close(); openUnlock(true); }}>
                          {"\u{1F512}"} get big scraps
                        </button>
                      ) : (
                        <p className="drop-sub">this one opens {fmtDropDate(dropDate(d.bonus))}. check back then!</p>
                      );
                    })()}
                  </div>
                ) : null}
                <button type="button" className="drop-btn drop-btn-alt drops-all" onClick={() => show(null)}>
                  see all the drops
                </button>
              </>
            );
          })()
        ) : (
          <>
            <h2 className="whats-new-title" id="drops-title">{"\u{1F381}"} 12 days of gifts</h2>
            <p className="drop-sub">
              {unlocked
                ? "something new from dec 21 to jan 1. you have big scraps, so every drop is yours."
                : "something new from dec 21 to jan 1. lots of drops are free for everyone, and big scraps gets them all."}
            </p>
            {o ? <p className="drop-sub drops-preview">preview: pretending today is day {o} ({fmtDropDate(today)}). add ?drop_day=0 to clear.</p> : null}
            <div className="drops-grid">
              {DROPS.map((x) => {
                const st = dropState(x, unlocked, today);
                return (
                  <button key={x.day} type="button" className={"drops-tile " + st + (dropDate(x) === today ? " today" : "")} onClick={() => show(x.day)}>
                    <span className="drops-n">day {x.day} {"\u00B7"} {fmtDropDate(dropDate(x))}</span>
                    <b>{x.star ? "\u2605 " : ""}{x.title}</b>
                    <small>{tagFor(x, st)}</small>
                    {x.bonus ? <small className="drops-bonus-tag">+ {x.bonus.title}{x.bonus.free && !x.free ? ", free for everyone" : ""}</small> : null}
                  </button>
                );
              })}
            </div>
          </>
        )}
      </div>
    </div>
  );
}
