/**
 * 12 days of gifts (dec 21 to jan 1, central time). Each drop has its own free flag.
 * Preview builds take ?drop_day=N (1 to 12, 0 clears) to pretend it's that day.
 */
import { useEffect, useState } from "react";
import { isPreviewBuild, previewNowMs } from "@/lib/memoir/preview-clock";
import type { EntryKind } from "@/lib/memoir/types";

export const DROP_DATES = [
  "2026-12-21", "2026-12-22", "2026-12-23", "2026-12-24", "2026-12-25", "2026-12-26",
  "2026-12-27", "2026-12-28", "2026-12-29", "2026-12-30", "2026-12-31", "2027-01-01",
] as const;

export type DropKind = "free-pack" | "stickers" | "cards" | "capsule" | "on-this-day" | "print" | "prompts" | "board-card" | "jar" | "checklist" | "winter" | "pin" | "holidays" | "recap";

/** built: false means it is on the calendar but not built yet (never opens). */
export type Drop = { day: number; kind: DropKind; title: string; what: string; free: boolean; star?: boolean; built?: boolean; bonus?: Drop };

/** Final calendar from stefanie (2026-12-16 2:53 am): paid on odd days, free on even days. built: false is on the calendar but not built yet. */
export const DROPS: readonly Drop[] = [
  { day: 1, kind: "print", title: "printable scrapbook", what: "print your whole shelf as keepsake pages, or save it as a pdf.", free: false, star: true },
  { day: 2, kind: "prompts", title: "holiday memory prompts", what: "little prompts to catch this season before it slips by. tap one to start a scrap.", free: true },
  { day: 3, kind: "cards", title: "holiday cards", what: "make your own holiday card from your scraps and send it by text.", free: false, star: true },
  { day: 4, kind: "board-card", title: "share a board", what: "turn a whole board into one pretty scrap card to share or save.", free: true },
  { day: 5, kind: "jar", title: "memories jar", what: "a jar that fills up as you keep scraps. lift the lid and a memory tumbles out.", free: false, star: true,
    bonus: { day: 5, kind: "winter", title: "winter look", what: "a free christmas bonus for everyone: frosty blues, pine green, cranberry, and a snowy paper texture for your boards.", free: true } },
  { day: 6, kind: "checklist", title: "cozy nights in", what: "a winter checklist scrap for slow nights at home. check things off all season.", free: true },
  { day: 7, kind: "stickers", title: "photo sticker maker", what: "turn a photo of a person, a pet, or anything you love into a sticker. tap it to cut it out, or trace and erase by hand, then stick it on your pages.", free: false, star: true },
  { day: 8, kind: "pin", title: "pin a favorite", what: "pin one favorite scrap so it greets you at the top of your shelf.", free: true },
  { day: 9, kind: "capsule", title: "time capsule", what: "seal a note and a photo for future you. it stays tucked away until the day you pick.", free: false, star: true },
  { day: 10, kind: "free-pack", title: "bonus sticker pack of the month", what: "bonus sticker pack of the month, free for everyone. an extra sticker pack each month for free and big scraps alike.", free: true },
  { day: 11, kind: "recap", title: "year in scraps 2026", what: "your 2026 in scraps: your busiest month, favorite board, firsts, and lasts, ready to share.", free: false, star: true },
  { day: 12, kind: "holidays", title: "your holidays", what: "pick the holidays you celebrate and get memory prompts for each one, all year.", free: true },
];

export function dropDate(d: Drop): string {
  return DROP_DATES[d.day - 1]!;
}

export function centralToday(now = Date.now()): string {
  try {
    return new Intl.DateTimeFormat("en-CA", { timeZone: "America/Chicago", year: "numeric", month: "2-digit", day: "2-digit" }).format(new Date(now));
  } catch {
    return new Date(now - 6 * 3600e3).toISOString().slice(0, 10);
  }
}

const OVERRIDE_KEY = "pm.dropDay";
let overrideRead = false;
let override = 0;

/** Preview only. Live builds always use the real central date. */
export function dropOverride(): number {
  if (typeof window === "undefined" || !isPreviewBuild()) return 0;
  if (!overrideRead) {
    overrideRead = true;
    try {
      const q = new URLSearchParams(window.location.search).get("drop_day");
      if (q != null) {
        const n = parseInt(q, 10);
        if (n >= 1 && n <= 12) sessionStorage.setItem(OVERRIDE_KEY, String(n));
        else sessionStorage.removeItem(OVERRIDE_KEY);
      }
      override = parseInt(sessionStorage.getItem(OVERRIDE_KEY) || "0", 10) || 0;
    } catch {
      override = 0;
    }
  }
  return override;
}

export function dropToday(): string {
  const o = dropOverride();
  if (o) return DROP_DATES[o - 1]!;
  return isPreviewBuild() ? centralToday(previewNowMs()) : centralToday();
}

export type DropState = "wip" | "soon" | "open" | "paid";

export function dropState(d: Drop, unlocked: boolean, today = dropToday()): DropState {
  if (d.built === false) return "wip";
  if (today < dropDate(d)) return "soon";
  return unlocked || d.free ? "open" : "paid";
}

export function dropFor(kind: DropKind): Drop {
  for (const d of DROPS) {
    if (d.kind === kind) return d;
    if (d.bonus?.kind === kind) return d.bonus;
  }
  return DROPS[0]!;
}

export function isDropOpen(kind: DropKind, unlocked: boolean): boolean {
  return dropState(dropFor(kind), unlocked) === "open";
}

/** Show the shelf card from day 1 through jan 7. */
export function dropsWindowOpen(today = dropToday()): boolean {
  return today >= DROP_DATES[0] && today <= "2027-01-07";
}

export function latestDrop(today = dropToday()): Drop | null {
  let cur: Drop | null = null;
  for (const d of DROPS) if (dropDate(d) <= today) cur = d;
  return cur;
}

export function fmtDropDate(iso: string): string {
  const m = ["jan", "feb", "mar", "apr", "may", "jun", "jul", "aug", "sep", "oct", "nov", "dec"];
  const [, mo, da] = iso.split("-");
  return m[Number(mo) - 1] + " " + Number(da);
}

/* tiny shared local settings (pin, winter, holidays) with a change event */
const EVT = "pm-drops";
function readLs(key: string): string | null {
  try {
    return window.localStorage.getItem(key);
  } catch {
    return null;
  }
}
function writeLs(key: string, v: string | null) {
  try {
    if (v == null) window.localStorage.removeItem(key);
    else window.localStorage.setItem(key, v);
  } catch {
    /* private mode */
  }
  window.dispatchEvent(new Event(EVT));
}

export const PIN_KEY = "pocketmemoir.pinnedScrap";
export const WINTER_KEY = "pocketmemoir.winterLook";
export const HOLIDAYS_KEY = "pocketmemoir.myHolidays";

export function getPinned(): string | null {
  return readLs(PIN_KEY);
}
export function setPinned(id: string | null) {
  writeLs(PIN_KEY, id);
}
export function getWinter(): boolean {
  return readLs(WINTER_KEY) === "1";
}
export function setWinter(on: boolean) {
  writeLs(WINTER_KEY, on ? "1" : null);
}
export function getMyHolidays(): string[] {
  try {
    const v = JSON.parse(readLs(HOLIDAYS_KEY) || "[]");
    return Array.isArray(v) ? v.filter((x) => typeof x === "string") : [];
  } catch {
    return [];
  }
}
export function setMyHolidays(ids: string[]) {
  writeLs(HOLIDAYS_KEY, JSON.stringify(ids));
}

/** Re-render when pin, winter, or holidays change (any tab). */
export function useDropSettings(): number {
  const [n, setN] = useState(0);
  useEffect(() => {
    const bump = () => setN((x) => x + 1);
    window.addEventListener(EVT, bump);
    window.addEventListener("storage", bump);
    return () => {
      window.removeEventListener(EVT, bump);
      window.removeEventListener("storage", bump);
    };
  }, []);
  return n;
}

/** Winter look rides on top of any look via <html data-winter>. */
export function applyWinter(unlocked: boolean) {
  if (typeof document === "undefined") return;
  const on = getWinter() && isDropOpen("winter", unlocked);
  if (on) document.documentElement.dataset.winter = "1";
  else delete document.documentElement.dataset.winter;
}

export type Prompt = { text: string; kind: EntryKind };

export const HOLIDAY_MEMORY_PROMPTS: readonly Prompt[] = [
  { text: "a dish that always shows up this time of year", kind: "food" },
  { text: "who makes it best, and how they do it", kind: "person" },
  { text: "the best thing you ate this season", kind: "food" },
  { text: "a song that means the holidays to you", kind: "song" },
  { text: "a tradition you would never skip", kind: "moment" },
  { text: "the funniest thing someone said this week", kind: "quote" },
  { text: "a gift you gave that you are proud of", kind: "thing" },
  { text: "a holiday memory from when you were little", kind: "moment" },
  { text: "the coziest spot you sat this season", kind: "place" },
];

export const COZY_CHECKLIST: readonly string[] = [
  "make hot cocoa from scratch",
  "build a blanket fort or a pillow nest",
  "rewatch a favorite movie",
  "bake something just because",
  "read a book by lamplight",
  "do a puzzle all the way to the last piece",
  "write a letter to someone far away",
  "try a new soup recipe",
  "have a board game night",
  "light a candle and call an old friend",
  "start a sketch, a craft, or a little project",
  "sleep in on a snowy or rainy morning",
];

export type Holiday = { id: string; name: string; emoji: string; prompts: readonly Prompt[] };

export const HOLIDAYS: readonly Holiday[] = [
  { id: "christmas", name: "Christmas", emoji: "\u{1F384}", prompts: [
    { text: "the ornament with the best story", kind: "thing" },
    { text: "what christmas morning looked like this year", kind: "moment" },
    { text: "a christmas you will never forget", kind: "moment" } ] },
  { id: "hanukkah", name: "Hanukkah", emoji: "\u{1F54E}", prompts: [
    { text: "who lit the candles with you this year", kind: "person" },
    { text: "the best latke or sufganiyah you had", kind: "food" },
    { text: "a hanukkah memory from growing up", kind: "moment" } ] },
  { id: "kwanzaa", name: "Kwanzaa", emoji: "\u{1F56F}\uFE0F", prompts: [
    { text: "the principle that meant the most to you this year", kind: "lesson" },
    { text: "who gathered for the karamu feast", kind: "person" },
    { text: "a dish from the feast worth remembering", kind: "food" } ] },
  { id: "newyear", name: "New Year", emoji: "\u{1F386}", prompts: [
    { text: "where you rang in the new year", kind: "place" },
    { text: "one word for the year ahead", kind: "year-1" },
    { text: "something you are leaving behind", kind: "lesson" } ] },
  { id: "lunar", name: "Lunar New Year", emoji: "\u{1F9E7}", prompts: [
    { text: "the dumplings, noodles, or treats on the table", kind: "food" },
    { text: "a wish you made for the new year", kind: "dream" },
    { text: "who you celebrated with", kind: "person" } ] },
  { id: "valentines", name: "Valentine\u2019s Day", emoji: "\u{1F496}", prompts: [
    { text: "someone you love, and one reason why", kind: "person" },
    { text: "the sweetest note or card you got", kind: "quote" },
    { text: "how you spent the day", kind: "moment" } ] },
  { id: "easter", name: "Easter", emoji: "\u{1F423}", prompts: [
    { text: "the egg hunt, the basket, or the brunch", kind: "moment" },
    { text: "what was on the table", kind: "food" },
    { text: "an easter memory from when you were small", kind: "moment" } ] },
  { id: "passover", name: "Passover", emoji: "\u{1F377}", prompts: [
    { text: "who sat around the seder table", kind: "person" },
    { text: "a question or story from the seder", kind: "quote" },
    { text: "the dish everyone waits for", kind: "food" } ] },
  { id: "ramadan", name: "Ramadan and Eid", emoji: "\u{1F319}", prompts: [
    { text: "a favorite iftar this month", kind: "food" },
    { text: "how you celebrated eid", kind: "moment" },
    { text: "something this month taught you", kind: "lesson" } ] },
  { id: "diwali", name: "Diwali", emoji: "\u{1FA94}", prompts: [
    { text: "the lights, the rangoli, or the diyas", kind: "moment" },
    { text: "the sweets you shared", kind: "food" },
    { text: "who you celebrated with", kind: "person" } ] },
  { id: "mothers", name: "Mother\u2019s Day", emoji: "\u{1F490}", prompts: [
    { text: "something a mom figure taught you", kind: "lesson" },
    { text: "how you spent the day", kind: "moment" },
    { text: "a saying she always says", kind: "quote" } ] },
  { id: "fathers", name: "Father\u2019s Day", emoji: "\u{1F454}", prompts: [
    { text: "something a dad figure taught you", kind: "lesson" },
    { text: "his best (or worst) joke", kind: "quote" },
    { text: "how you spent the day", kind: "moment" } ] },
  { id: "juneteenth", name: "Juneteenth", emoji: "\u270A", prompts: [
    { text: "how you marked the day", kind: "moment" },
    { text: "a story or person you honored", kind: "person" },
    { text: "the food at the cookout", kind: "food" } ] },
  { id: "july4", name: "Fourth of July", emoji: "\u{1F387}", prompts: [
    { text: "where you watched the fireworks", kind: "place" },
    { text: "the cookout, rated", kind: "food" },
    { text: "who was there", kind: "person" } ] },
  { id: "halloween", name: "Halloween", emoji: "\u{1F383}", prompts: [
    { text: "your costume this year", kind: "thing" },
    { text: "the best candy haul or treat", kind: "food" },
    { text: "a spooky story worth keeping", kind: "moment" } ] },
  { id: "muertos", name: "D\u00EDa de los Muertos", emoji: "\u{1F33C}", prompts: [
    { text: "someone you remembered on your ofrenda", kind: "person" },
    { text: "a favorite food of theirs", kind: "food" },
    { text: "a story about them worth keeping", kind: "moment" } ] },
  { id: "thanksgiving", name: "Thanksgiving", emoji: "\u{1F983}", prompts: [
    { text: "the side dish that stole the show", kind: "food" },
    { text: "something you are thankful for this year", kind: "win" },
    { text: "who was at the table", kind: "person" } ] },
  { id: "birthday", name: "Your birthday", emoji: "\u{1F382}", prompts: [
    { text: "how you spent your birthday", kind: "moment" },
    { text: "the best gift or wish you got", kind: "thing" },
    { text: "one thing you want this year of you to hold", kind: "year-1" } ] },
];
