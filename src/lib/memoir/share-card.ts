/**
 * Draw a shareable scrap card (canvas) and hand it to the Web Share API,
 * with a file download fallback.
 */
import {
  effectivePhotoFilterId,
  photoFilterById,
  type PhotoFilter,
} from "./photo-filters.ts";
import { APP_NAME } from "./copy.ts";
import { formatHappenedOn } from "./dates.ts";
import type { MemoirEntry } from "./types.ts";

const W = 1080;
const H = 1350;
const PAPER = "#f5efe3";
const CARD = "#fffaf1";
const INK = "#4a3f37";
const MUTED = "#75665a";
const FAINT = "#a2927f";
const WASHi = "#eeb49c";
const LINE = "#6a5646";

function loadImage(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.crossOrigin = "anonymous";
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error("Could not read that photo."));
    img.src = src;
  });
}

function drawCover(ctx: CanvasRenderingContext2D, img: HTMLImageElement, x: number, y: number, w: number, h: number) {
  const scale = Math.max(w / img.width, h / img.height);
  const dw = img.width * scale;
  const dh = img.height * scale;
  const dx = x + (w - dw) / 2;
  const dy = y + (h - dh) / 2;
  ctx.save();
  ctx.beginPath();
  ctx.rect(x, y, w, h);
  ctx.clip();
  ctx.drawImage(img, dx, dy, dw, dh);
  ctx.restore();
}

function applyFilterToCurrent(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, filter: PhotoFilter) {
  if (filter.overlay) {
    ctx.save();
    ctx.globalAlpha = filter.overlay.opacity;
    ctx.globalCompositeOperation = filter.overlay.blend ?? "soft-light";
    ctx.fillStyle = filter.overlay.color;
    ctx.fillRect(x, y, w, h);
    ctx.restore();
  }
  if (filter.vignette) {
    const g = ctx.createRadialGradient(x + w / 2, y + h / 2, Math.min(w, h) * 0.25, x + w / 2, y + h / 2, Math.max(w, h) * 0.72);
    g.addColorStop(0, "rgba(40, 24, 16, 0)");
    g.addColorStop(1, `rgba(40, 24, 16, ${Math.min(0.85, filter.vignette + 0.15)})`);
    ctx.save();
    ctx.globalCompositeOperation = "multiply";
    ctx.fillStyle = g;
    ctx.fillRect(x, y, w, h);
    ctx.restore();
  }
}

export type ShareCardOptions = {
  now?: number;
  unlocked?: boolean;
  label?: string;
};

export async function renderScrapCard(entry: MemoirEntry, options: ShareCardOptions = {}): Promise<Blob> {
  const canvas = document.createElement("canvas");
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("Could not draw that scrap.");

  ctx.fillStyle = PAPER;
  ctx.fillRect(0, 0, W, H);

  // washi strip at the top
  ctx.fillStyle = WASHi;
  ctx.globalAlpha = 0.85;
  ctx.fillRect(80, 36, 280, 36);
  ctx.globalAlpha = 1;

  // cream card
  const cardX = 72;
  const cardY = 80;
  const cardW = W - 144;
  const cardH = H - 200;
  ctx.save();
  ctx.shadowColor = "rgba(74, 63, 55, 0.22)";
  ctx.shadowBlur = 28;
  ctx.shadowOffsetY = 10;
  ctx.fillStyle = CARD;
  roundRect(ctx, cardX, cardY, cardW, cardH, 28);
  ctx.fill();
  ctx.restore();
  ctx.strokeStyle = LINE;
  ctx.lineWidth = 3;
  roundRect(ctx, cardX, cardY, cardW, cardH, 28);
  ctx.stroke();

  let cursorY = cardY + 48;
  if (entry.photo) {
    const img = await loadImage(entry.photo);
    const usable = effectivePhotoFilterId(entry.photoFilter, options.now ?? Date.now(), options.unlocked ?? false);
    const filter = photoFilterById(usable);
    const fw = cardW - 80;
    const fh = Math.round(fw * 0.75);
    const fx = cardX + 40;
    const fy = cursorY;
    ctx.save();
    if (filter?.css) ctx.filter = filter.css;
    drawCover(ctx, img, fx, fy, fw, fh);
    ctx.filter = "none";
    if (filter) applyFilterToCurrent(ctx, fx, fy, fw, fh, filter);
    ctx.restore();
    ctx.strokeStyle = LINE;
    ctx.lineWidth = 2.5;
    ctx.strokeRect(fx, fy, fw, fh);
    cursorY = fy + fh + 48;
  }

  ctx.fillStyle = INK;
  ctx.font = '600 64px "Patrick Hand", "Nunito", sans-serif';
  const title = (entry.title || "a scrap").trim();
  wrapText(ctx, title, cardX + 48, cursorY + 20, cardW - 96, 72, 3);

  const when = formatHappenedOn(entry.happenedOn);
  const caption = (entry.how || entry.note || "").trim();
  ctx.fillStyle = MUTED;
  ctx.font = '400 36px "Patrick Hand", "Nunito", sans-serif';
  let textY = cursorY + 20 + 72 * Math.min(3, Math.ceil(title.length / 22)) + 24;
  if (entry.photo) textY = cursorY + 20 + 80;
  if (caption) {
    wrapText(ctx, caption, cardX + 48, textY, cardW - 96, 48, entry.photo ? 3 : 6);
  }
  if (when) {
    ctx.fillStyle = FAINT;
    ctx.font = '400 30px "Patrick Hand", "Nunito", sans-serif';
    ctx.fillText(when, cardX + 48, cardY + cardH - 40);
  }

  // branding
  ctx.fillStyle = MUTED;
  ctx.font = '400 32px "Patrick Hand", "Nunito", sans-serif';
  ctx.textAlign = "center";
  ctx.fillText(options.label ?? APP_NAME, W / 2, H - 48);
  ctx.textAlign = "left";

  const blob = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, "image/png"));
  if (!blob) throw new Error("Could not make that picture.");
  return blob;
}

function roundRect(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: number) {
  const radius = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + radius, y);
  ctx.arcTo(x + w, y, x + w, y + h, radius);
  ctx.arcTo(x + w, y + h, x, y + h, radius);
  ctx.arcTo(x, y + h, x, y, radius);
  ctx.arcTo(x, y, x + w, y, radius);
  ctx.closePath();
}

function wrapText(
  ctx: CanvasRenderingContext2D,
  text: string,
  x: number,
  y: number,
  maxWidth: number,
  lineHeight: number,
  maxLines: number,
) {
  const words = text.split(/\s+/);
  const lines: string[] = [];
  let line = "";
  for (const word of words) {
    const trial = line ? `${line} ${word}` : word;
    if (ctx.measureText(trial).width > maxWidth && line) {
      lines.push(line);
      line = word;
    } else {
      line = trial;
    }
  }
  if (line) lines.push(line);
  const shown = lines.slice(0, maxLines);
  if (lines.length > maxLines) {
    let last = shown[shown.length - 1];
    while (ctx.measureText(`${last}…`).width > maxWidth && last.length > 1) {
      last = last.slice(0, -1);
    }
    shown[shown.length - 1] = `${last}…`;
  }
  shown.forEach((l, i) => ctx.fillText(l, x, y + i * lineHeight));
}

export async function shareOrDownloadCard(blob: Blob, filename: string, title: string): Promise<"shared" | "downloaded"> {
  const file = new File([blob], filename, { type: "image/png" });
  const nav = navigator as Navigator & {
    canShare?: (data: ShareData) => boolean;
  };
  try {
    if (typeof navigator.share === "function") {
      const data: ShareData & { files?: File[] } = { title, files: [file], text: title };
      if (!nav.canShare || nav.canShare(data)) {
        await navigator.share(data);
        return "shared";
      }
    }
  } catch (err) {
    const name = err instanceof Error ? err.name : "";
    if (name === "AbortError") return "shared";
    // fall through to download
  }
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  a.rel = "noopener";
  document.body.appendChild(a);
  a.click();
  a.remove();
  window.setTimeout(() => URL.revokeObjectURL(url), 2_000);
  return "downloaded";
}

export function scrapCardFilename(title: string): string {
  const slug = title
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, " ")
    .trim()
    .replace(/\s+/g, "-")
    .slice(0, 40);
  return `${slug || "scrap"}.png`;
}
