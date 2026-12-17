/** Day 3 (paid): holiday cards drawn on canvas from a scrap, shared by text. CSS style art only, no images. */
import type { MemoirEntry } from "@/lib/memoir/types";

const W = 1080;
const H = 1350;

export type CardDesign = "snowy" | "pine" | "cranberry" | "candles" | "confetti";
export const CARD_DESIGNS: { id: CardDesign; name: string }[] = [
  { id: "snowy", name: "snowy night" },
  { id: "pine", name: "pine and gold" },
  { id: "cranberry", name: "cranberry stripe" },
  { id: "candles", name: "candlelight" },
  { id: "confetti", name: "new year confetti" },
];
export const GREETINGS = ["happy holidays", "merry christmas", "happy hanukkah", "happy kwanzaa", "happy new year", "season\u2019s greetings", "thinking of you"];

type Pal = { bg: string; bg2: string; ink: string; accent: string; card: string; cardInk: string };
const PAL: Record<CardDesign, Pal> = {
  snowy: { bg: "#1f3a5f", bg2: "#2f5680", ink: "#ffffff", accent: "#cfe3f5", card: "#f7fbff", cardInk: "#24364d" },
  pine: { bg: "#1f4a3a", bg2: "#2b5e4a", ink: "#f6e7b4", accent: "#d9b45a", card: "#fffaf0", cardInk: "#24382f" },
  cranberry: { bg: "#f7efe3", bg2: "#b23a48", ink: "#8e2a37", accent: "#b23a48", card: "#ffffff", cardInk: "#4a2a2e" },
  candles: { bg: "#1d2550", bg2: "#2b356e", ink: "#f8e3a3", accent: "#f2c75c", card: "#fbf7ee", cardInk: "#262c4f" },
  confetti: { bg: "#fbf3e6", bg2: "#f3e2c8", ink: "#2b2620", accent: "#e2575e", card: "#ffffff", cardInk: "#2b2620" },
};

function rnd(seed: number) {
  let s = seed >>> 0 || 1;
  return () => ((s = (s * 1664525 + 1013904223) >>> 0) / 4294967296);
}

function rr(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: number) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function wrap(ctx: CanvasRenderingContext2D, text: string, max: number, maxLines: number): string[] {
  const words = text.replace(/\s+/g, " ").trim().split(" ");
  const out: string[] = [];
  let line = "";
  for (const w of words) {
    const t = line ? line + " " + w : w;
    if (ctx.measureText(t).width > max && line) {
      out.push(line);
      line = w;
      if (out.length === maxLines) break;
    } else line = t;
  }
  if (out.length < maxLines && line) out.push(line);
  if (out.length === maxLines && words.join(" ").length > out.join(" ").length) out[maxLines - 1] = out[maxLines - 1]!.replace(/\s*\S*$/, "") + "\u2026";
  return out;
}

function decorate(ctx: CanvasRenderingContext2D, d: CardDesign, p: Pal) {
  const r = rnd(d.length * 97 + 11);
  const g = ctx.createLinearGradient(0, 0, 0, H);
  g.addColorStop(0, p.bg);
  g.addColorStop(1, d === "cranberry" || d === "confetti" ? p.bg : p.bg2);
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, W, H);
  if (d === "snowy") {
    for (let i = 0; i < 160; i++) {
      ctx.globalAlpha = 0.35 + r() * 0.6;
      ctx.fillStyle = "#fff";
      ctx.beginPath();
      ctx.arc(r() * W, r() * H, 2 + r() * 7, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;
    ctx.fillStyle = "#eef5fc";
    ctx.beginPath();
    ctx.moveTo(0, H - 120);
    ctx.quadraticCurveTo(W * 0.3, H - 200, W * 0.6, H - 130);
    ctx.quadraticCurveTo(W * 0.85, H - 80, W, H - 150);
    ctx.lineTo(W, H);
    ctx.lineTo(0, H);
    ctx.fill();
  } else if (d === "pine") {
    for (let i = 0; i < 9; i++) {
      const x = 40 + i * 125 + r() * 30, h = 120 + r() * 90, y = H - 30;
      ctx.fillStyle = i % 2 ? "#163a2d" : "#24543f";
      for (let k = 0; k < 3; k++) {
        ctx.beginPath();
        ctx.moveTo(x, y - h + k * h * 0.22);
        ctx.lineTo(x - 55 + k * 6, y - h * 0.45 + k * h * 0.22);
        ctx.lineTo(x + 55 - k * 6, y - h * 0.45 + k * h * 0.22);
        ctx.fill();
      }
    }
    ctx.fillStyle = p.accent;
    for (let i = 0; i < 40; i++) {
      const x = r() * W, y = r() * H * 0.7, s = 3 + r() * 6;
      ctx.globalAlpha = 0.5 + r() * 0.5;
      ctx.beginPath();
      for (let k = 0; k < 8; k++) {
        const a = (k * Math.PI) / 4, rad = k % 2 ? s * 0.4 : s * 1.6;
        ctx.lineTo(x + Math.cos(a) * rad, y + Math.sin(a) * rad);
      }
      ctx.fill();
    }
    ctx.globalAlpha = 1;
  } else if (d === "cranberry") {
    ctx.fillStyle = p.bg2;
    for (let x = -H; x < W; x += 70) {
      ctx.beginPath();
      ctx.moveTo(x, 0);
      ctx.lineTo(x + 26, 0);
      ctx.lineTo(x + 26 + 120, 120);
      ctx.lineTo(x + 120, 120);
      ctx.fill();
      ctx.beginPath();
      ctx.moveTo(x, H - 120);
      ctx.lineTo(x + 26, H - 120);
      ctx.lineTo(x + 26 + 120, H);
      ctx.lineTo(x + 120, H);
      ctx.fill();
    }
  } else if (d === "candles") {
    for (let i = 0; i < 90; i++) {
      ctx.globalAlpha = 0.3 + r() * 0.6;
      ctx.fillStyle = p.accent;
      ctx.fillRect(r() * W, r() * H * 0.75, 3, 3);
    }
    ctx.globalAlpha = 1;
    for (let i = 0; i < 9; i++) {
      const x = 140 + i * 100, top = i === 4 ? H - 300 : H - 250;
      ctx.fillStyle = "#e9edf7";
      ctx.fillRect(x - 12, top, 24, H - 90 - top);
      const fg = ctx.createRadialGradient(x, top - 26, 2, x, top - 26, 40);
      fg.addColorStop(0, "rgba(255,226,140,.95)");
      fg.addColorStop(1, "rgba(255,226,140,0)");
      ctx.fillStyle = fg;
      ctx.beginPath();
      ctx.arc(x, top - 26, 40, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = "#ffcf5a";
      ctx.beginPath();
      ctx.ellipse(x, top - 22, 9, 18, 0, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.fillStyle = p.accent;
    ctx.fillRect(90, H - 92, W - 180, 14);
  } else {
    const cols = ["#e2575e", "#e9b949", "#3e6b4f", "#8cc3d6", "#b07cc6"];
    for (let i = 0; i < 170; i++) {
      ctx.save();
      ctx.translate(r() * W, r() * H);
      ctx.rotate(r() * Math.PI);
      ctx.fillStyle = cols[i % cols.length]!;
      if (i % 3) ctx.fillRect(-7, -3, 14 + r() * 8, 6);
      else {
        ctx.beginPath();
        ctx.arc(0, 0, 5 + r() * 4, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    }
  }
}

function loadImg(src: string): Promise<HTMLImageElement | null> {
  return new Promise((res) => {
    const i = new Image();
    i.onload = () => res(i);
    i.onerror = () => res(null);
    i.src = src;
  });
}

export type HolidayCardInput = { design: CardDesign; greeting: string; to: string; message: string; from: string; entry?: MemoirEntry | null };

export async function renderHolidayCard(o: HolidayCardInput): Promise<Blob> {
  try {
    await Promise.all([document.fonts.load('600 92px "Fraunces"'), document.fonts.load('44px "Patrick Hand"')]);
  } catch {
    /* system fonts */
  }
  const c = document.createElement("canvas");
  c.width = W;
  c.height = H;
  const ctx = c.getContext("2d");
  if (!ctx) throw new Error("no canvas");
  const p = PAL[o.design];
  decorate(ctx, o.design, p);
  ctx.textAlign = "center";
  ctx.fillStyle = p.ink;
  ctx.font = '600 92px "Fraunces", Georgia, serif';
  const g = wrap(ctx, o.greeting || "happy holidays", W - 180, 2);
  g.forEach((l, i) => ctx.fillText(l, W / 2, 200 + i * 100));
  const top = 200 + g.length * 100 - 20;
  const photo = o.entry?.photo ? await loadImg(o.entry.photo) : null;
  const cardX = 120, cardW = W - 240;
  let y = top;
  if (photo) {
    const ph = 480, pw = Math.min(cardW - 120, (photo.width / photo.height) * ph);
    const px = (W - pw) / 2;
    ctx.save();
    ctx.translate(W / 2, y + ph / 2 + 30);
    ctx.rotate(-0.025);
    ctx.shadowColor = "rgba(0,0,0,.25)";
    ctx.shadowBlur = 24;
    ctx.fillStyle = "#fff";
    ctx.fillRect(-pw / 2 - 22, -ph / 2 - 22, pw + 44, ph + 84);
    ctx.shadowColor = "transparent";
    const s = Math.max(pw / photo.width, ph / photo.height);
    const sw = pw / s, sh = ph / s;
    ctx.drawImage(photo, (photo.width - sw) / 2, (photo.height - sh) / 2, sw, sh, -pw / 2, -ph / 2, pw, ph);
    ctx.fillStyle = "#4a3f37";
    ctx.font = '38px "Patrick Hand", cursive';
    ctx.fillText((o.entry?.title || "").slice(0, 40), 0, ph / 2 + 44);
    ctx.restore();
    void px;
    y += ph + 120;
  } else if (o.entry) {
    ctx.fillStyle = p.accent;
    ctx.font = 'italic 46px "Fraunces", Georgia, serif';
    wrap(ctx, "\u201C" + o.entry.title + "\u201D", cardW, 2).forEach((l, i) => ctx.fillText(l, W / 2, y + 60 + i * 56));
    y += 180;
  }
  const msg = [o.to ? "dear " + o.to + "," : "", o.message, o.from ? "love, " + o.from : ""].filter(Boolean);
  if (msg.length) {
    ctx.font = '44px "Patrick Hand", cursive';
    const lines: string[] = [];
    msg.forEach((m) => lines.push(...wrap(ctx, m, cardW - 80, 5)));
    const boxH = Math.min(H - y - 140, lines.length * 54 + 60);
    ctx.save();
    ctx.shadowColor = "rgba(0,0,0,.18)";
    ctx.shadowBlur = 18;
    ctx.fillStyle = p.card;
    rr(ctx, cardX, y, cardW, boxH, 24);
    ctx.fill();
    ctx.restore();
    ctx.fillStyle = p.cardInk;
    const fit = Math.floor((boxH - 40) / 54);
    lines.slice(0, fit).forEach((l, i) => ctx.fillText(l, W / 2, y + 66 + i * 54));
  }
  ctx.font = '30px "Patrick Hand", cursive';
  ctx.fillStyle = o.design === "cranberry" || o.design === "confetti" ? "#6b6155" : "rgba(255,255,255,.8)";
  ctx.fillText("made in pocket memoir \u00B7 pocketmemoir.fun", W / 2, H - 40);
  return new Promise((res, rej) => c.toBlob((b) => (b ? res(b) : rej(new Error("no blob"))), "image/png"));
}
