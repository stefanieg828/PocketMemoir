import { useEffect, useMemo, useRef, useState } from "react";
import { Link, useNavigate } from "@tanstack/react-router";
import { toast } from "sonner";
import { create } from "zustand";
import { X } from "lucide-react";
import { MemoriesJar } from "@/components/memories-jar";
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

export const useDropsUi = create<{ open: boolean; day: number | null; show: (day?: number | null) => void; close: () => void }>((set) => ({
  open: false,
  day: null,
  show: (day = null) => set({ open: true, day }),
  close: () => set({ open: false, day: null }),
}));

const tagFor = (d: Drop, st: string) =>
  st === "wip" ? "in the works" : st === "soon" ? "opens " + fmtDropDate(dropDate(d)) : st === "paid" ? "\u{1F512} big scraps" : d.free ? "free for everyone" : "big scraps";

/** Shelf card during the 12 days (and jan 1 to 7). */
export function DropsCard() {
  const hasHydrated = useMemoir((s) => s.hasHydrated);
  const unlocked = useMemoir((s) => s.unlocked);
  const show = useDropsUi((s) => s.show);
  const peeking = useIsPeeking();
  if (!hasHydrated || peeking || !dropsWindowOpen()) return null;
  const cur = latestDrop();
  const today = dropToday();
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
