/** Canvas cards, the 2026 recap math, and the printable scrapbook for the 12 days drops. */
import type { MemoirEntry } from "@/lib/memoir/types";
import { formatHappenedOn } from "@/lib/memoir/dates";

const W = 1080;
const H = 1350;
const PAPER = "#f5efe3";
const CARD = "#fffaf1";
const INK = "#4a3f37";
const MUTED = "#75665a";
const SAGE = "#6f8b6c";
const WASHI = "#eeb49c";
const LINE = "#6a5646";
const TITLE = '600 64px "Fraunces", Georgia, serif';
const HAND = '"Patrick Hand", "Comic Neue", cursive';

function rr(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: number) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function clip(ctx: CanvasRenderingContext2D, text: string, max: number): string {
  if (ctx.measureText(text).width <= max) return text;
  let t = text;
  while (t.length > 1 && ctx.measureText(t + "\u2026").width > max) t = t.slice(0, -1);
  return t + "\u2026";
}

async function fontsReady() {
  try {
    await Promise.all([
      document.fonts.load('600 64px "Fraunces"'),
      document.fonts.load('40px "Patrick Hand"'),
    ]);
  } catch {
    /* fall back to system fonts */
  }
}

function base(): { c: HTMLCanvasElement; ctx: CanvasRenderingContext2D } {
  const c = document.createElement("canvas");
  c.width = W;
  c.height = H;
  const ctx = c.getContext("2d");
  if (!ctx) throw new Error("could not draw that card.");
  ctx.fillStyle = PAPER;
  ctx.fillRect(0, 0, W, H);
  ctx.globalAlpha = 0.85;
  ctx.fillStyle = WASHI;
  ctx.fillRect(80, 36, 280, 36);
  ctx.globalAlpha = 1;
  ctx.save();
  ctx.shadowColor = "rgba(74, 63, 55, 0.22)";
  ctx.shadowBlur = 28;
  ctx.shadowOffsetY = 10;
  ctx.fillStyle = CARD;
  rr(ctx, 72, 80, W - 144, H - 200, 28);
  ctx.fill();
  ctx.restore();
  ctx.strokeStyle = LINE;
  ctx.lineWidth = 3;
  rr(ctx, 72, 80, W - 144, H - 200, 28);
  ctx.stroke();
  return { c, ctx };
}

function footer(ctx: CanvasRenderingContext2D) {
  ctx.fillStyle = MUTED;
  ctx.font = "36px " + HAND;
  ctx.textAlign = "center";
  ctx.fillText("kept in pocket memoir \u00B7 pocketmemoir.fun", W / 2, H - 50);
  ctx.textAlign = "left";
}

function toBlob(c: HTMLCanvasElement): Promise<Blob> {
  return new Promise((res, rej) => c.toBlob((b) => (b ? res(b) : rej(new Error("could not save that card."))), "image/png"));
}

/** One card for a whole board: name, count, and up to 14 scrap titles. */
export async function renderBoardCard(name: string, entries: readonly MemoirEntry[]): Promise<Blob> {
  await fontsReady();
  const { c, ctx } = base();
  ctx.fillStyle = SAGE;
  ctx.font = "34px " + HAND;
  ctx.fillText("a board from my pocket memoir", 130, 170);
  ctx.fillStyle = INK;
  ctx.font = TITLE;
  ctx.fillText(clip(ctx, name.toLowerCase(), W - 260), 130, 250);
  ctx.fillStyle = MUTED;
  ctx.font = "36px " + HAND;
  ctx.fillText(entries.length + (entries.length === 1 ? " scrap" : " scraps"), 130, 305);
  ctx.strokeStyle = WASHI;
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.moveTo(130, 335);
  ctx.lineTo(W - 130, 335);
  ctx.stroke();
  const shown = entries.slice(0, 14);
  ctx.font = "44px " + HAND;
  shown.forEach((e, i) => {
    const y = 400 + i * 54;
    ctx.fillStyle = [WASHI, "#bdd0b5", "#c3dbd7", "#f3d3b4"][i % 4]!;
    ctx.beginPath();
    ctx.arc(146, y - 14, 10, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = INK;
    ctx.fillText(clip(ctx, e.title, W - 320), 176, y);
  });
  if (entries.length > shown.length) {
    ctx.fillStyle = MUTED;
    ctx.font = "36px " + HAND;
    ctx.fillText("and " + (entries.length - shown.length) + " more", 176, 400 + shown.length * 54);
  }
  footer(ctx);
  return toBlob(c);
}

export type YearRecap = {
  year: number;
  total: number;
  photos: number;
  byMonth: number[];
  busiestMonth: number;
  topBoard: { id: string; count: number } | null;
  first: MemoirEntry | null;
  last: MemoirEntry | null;
};

const MONTHS = ["jan", "feb", "mar", "apr", "may", "jun", "jul", "aug", "sep", "oct", "nov", "dec"];
export const MONTH_NAMES = ["january", "february", "march", "april", "may", "june", "july", "august", "september", "october", "november", "december"];

function dayOf(e: MemoirEntry): string {
  if (e.happenedOn && /^\d{4}-\d{2}-\d{2}/.test(e.happenedOn)) return e.happenedOn.slice(0, 10);
  const d = new Date(e.createdAt);
  return d.getFullYear() + "-" + String(d.getMonth() + 1).padStart(2, "0") + "-" + String(d.getDate()).padStart(2, "0");
}

export function yearRecap(entries: readonly MemoirEntry[], year: number, boardOf: (e: MemoirEntry) => string): YearRecap {
  const mine = entries.filter((e) => dayOf(e).startsWith(String(year))).sort((a, b) => dayOf(a).localeCompare(dayOf(b)) || a.createdAt - b.createdAt);
  const byMonth = Array.from({ length: 12 }, () => 0);
  const boards: Record<string, number> = {};
  let photos = 0;
  for (const e of mine) {
    byMonth[Number(dayOf(e).slice(5, 7)) - 1]! += 1;
    const b = boardOf(e);
    boards[b] = (boards[b] ?? 0) + 1;
    if (e.photo) photos += 1;
  }
  const busiestMonth = byMonth.indexOf(Math.max(...byMonth));
  const top = Object.entries(boards).sort((a, b) => b[1] - a[1])[0];
  return {
    year,
    total: mine.length,
    photos,
    byMonth,
    busiestMonth,
    topBoard: top ? { id: top[0], count: top[1] } : null,
    first: mine[0] ?? null,
    last: mine[mine.length - 1] ?? null,
  };
}

export async function renderRecapCard(r: YearRecap, topBoardName: string): Promise<Blob> {
  await fontsReady();
  const { c, ctx } = base();
  ctx.fillStyle = SAGE;
  ctx.font = "36px " + HAND;
  ctx.fillText("my year in scraps", 130, 170);
  ctx.fillStyle = INK;
  ctx.font = '600 120px "Fraunces", Georgia, serif';
  ctx.fillText(String(r.year), 130, 290);
  ctx.font = "48px " + HAND;
  ctx.fillText(r.total + (r.total === 1 ? " scrap kept" : " scraps kept") + (r.photos ? " \u00B7 " + r.photos + " photos" : ""), 130, 360);
  const max = Math.max(1, ...r.byMonth);
  const bx = 130, by = 640, bw = (W - 260) / 12;
  r.byMonth.forEach((n, i) => {
    const h = Math.round((n / max) * 220);
    ctx.fillStyle = i === r.busiestMonth && n ? WASHI : "#bdd0b5";
    rr(ctx, bx + i * bw + 8, by - h, bw - 16, Math.max(h, 4), 8);
    ctx.fill();
    ctx.fillStyle = MUTED;
    ctx.font = "26px " + HAND;
    ctx.textAlign = "center";
    ctx.fillText(MONTHS[i]!, bx + i * bw + bw / 2, by + 36);
    ctx.textAlign = "left";
  });
  ctx.fillStyle = INK;
  ctx.font = "44px " + HAND;
  const lines: string[] = [];
  if (r.total) lines.push("busiest month: " + MONTH_NAMES[r.busiestMonth]);
  if (r.topBoard) lines.push("favorite board: " + topBoardName.toLowerCase());
  if (r.first) lines.push("first scrap: " + r.first.title);
  if (r.last && r.last !== r.first) lines.push("last scrap: " + r.last.title);
  lines.forEach((l, i) => ctx.fillText(clip(ctx, l, W - 260), 130, 790 + i * 70));
  footer(ctx);
  return toBlob(c);
}

/** Printable keepsake pages, one scrap per block, through the browser print sheet (save as pdf works there). */
export function printScrapbook(entries: readonly MemoirEntry[], boardName: (e: MemoirEntry) => string) {
  if (typeof document === "undefined") return;
  document.querySelector(".pm-print")?.remove();
  const root = document.createElement("div");
  root.className = "pm-print";
  const h = document.createElement("h1");
  h.textContent = "my pocket memoir";
  root.appendChild(h);
  const sub = document.createElement("p");
  sub.className = "pm-print-sub";
  sub.textContent = entries.length + " scraps \u00B7 printed " + new Date().toLocaleDateString(undefined, { month: "long", day: "numeric", year: "numeric" });
  root.appendChild(sub);
  const sorted = [...entries].sort((a, b) => dayOf(b).localeCompare(dayOf(a)));
  for (const e of sorted) {
    const card = document.createElement("section");
    card.className = "pm-print-scrap";
    if (e.photo) {
      const img = document.createElement("img");
      img.src = e.photo;
      img.alt = "";
      card.appendChild(img);
    }
    const t = document.createElement("h2");
    t.textContent = e.title;
    card.appendChild(t);
    const meta = document.createElement("p");
    meta.className = "pm-print-meta";
    meta.textContent = [boardName(e).toLowerCase(), formatHappenedOn(e.happenedOn) || new Date(e.createdAt).toLocaleDateString()].filter(Boolean).join(" \u00B7 ");
    card.appendChild(meta);
    for (const v of [e.how, e.facts, e.note]) {
      if (!v || !v.trim()) continue;
      const p = document.createElement("p");
      p.textContent = v;
      card.appendChild(p);
    }
    if (e.todos?.length) {
      const ul = document.createElement("ul");
      for (const td of e.todos) {
        const li = document.createElement("li");
        li.textContent = (td.done ? "\u2611 " : "\u2610 ") + td.text;
        ul.appendChild(li);
      }
      card.appendChild(ul);
    }
    root.appendChild(card);
  }
  document.body.appendChild(root);
  document.body.classList.add("pm-printing");
  const done = () => {
    document.body.classList.remove("pm-printing");
    root.remove();
    window.removeEventListener("afterprint", done);
  };
  window.addEventListener("afterprint", done);
  const imgs = Array.from(root.querySelectorAll("img"));
  Promise.all(imgs.map((i) => (i.complete ? null : new Promise((r) => { i.onload = i.onerror = r; })))).then(() => {
    window.setTimeout(() => {
      window.print();
      window.setTimeout(() => { if (document.body.classList.contains("pm-printing")) done(); }, 60_000);
    }, 50);
  });
}
