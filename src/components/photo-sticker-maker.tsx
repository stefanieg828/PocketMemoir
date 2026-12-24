import { useCallback, useEffect, useRef, useState, type PointerEvent as RPointerEvent } from "react";
import { toast } from "sonner";
import { create } from "zustand";
import { X } from "lucide-react";
import { addPhotoSticker, PHOTO_STICKER_CAP, usePhotoStickers } from "@/lib/memoir/photo-stickers";
import { useStickerUi } from "@/lib/memoir/sticker-ui";
import type { StickerMarkId } from "@/lib/memoir/stickers";

/**
 * Photo sticker maker (12 days of gifts, day 7, paid).
 * 1) pick or paste a photo (iPhone "lift subject" cutouts keep their see through edges)
 * 2) tap the subject for a magic cut (MediaPipe interactive segmenter, loaded only when used),
 *    or trace around it, or erase and restore by hand
 * 3) save: trims, adds a white sticker edge, and stores it in IndexedDB.
 */
export const usePhotoMakerUi = create<{ open: boolean; show: () => void; close: () => void }>((set) => ({
  open: false,
  show: () => set({ open: true }),
  close: () => set({ open: false }),
}));

const MAX_SIDE = 900;
const OUT_SIDE = 420;
const MP_VER = "0.10.14";
const MP_URL = "https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@" + MP_VER;
const MODEL = "https://storage.googleapis.com/mediapipe-models/interactive_segmenter/magic_touch/float32/1/magic_touch.tflite";

type Tool = "magic" | "lasso" | "erase" | "restore";

/* eslint-disable @typescript-eslint/no-explicit-any */
let segPromise: Promise<any> | null = null;
function loadSegmenter(): Promise<any> {
  if (!segPromise) {
    const url = MP_URL + "/vision_bundle.mjs";
    segPromise = import(/* @vite-ignore */ url)
      .then(async (mp: any) => {
        const files = await mp.FilesetResolver.forVisionTasks(MP_URL + "/wasm");
        return mp.InteractiveSegmenter.createFromOptions(files, {
          baseOptions: { modelAssetPath: MODEL, delegate: "CPU" },
          outputCategoryMask: true,
          outputConfidenceMasks: false,
        });
      })
      .catch((e: unknown) => {
        segPromise = null;
        throw e;
      });
  }
  return segPromise;
}

function fileToImage(blob: Blob): Promise<HTMLImageElement> {
  return new Promise((res, rej) => {
    const url = URL.createObjectURL(blob);
    const img = new Image();
    img.onload = () => res(img);
    img.onerror = () => {
      URL.revokeObjectURL(url);
      rej(new Error("bad image"));
    };
    img.src = url;
  });
}

function canvas(w: number, h: number) {
  const c = document.createElement("canvas");
  c.width = w;
  c.height = h;
  return c;
}

/** True when the photo already has see through areas (an iPhone lifted subject, a png cutout). */
function hasCutout(c: HTMLCanvasElement): boolean {
  const ctx = c.getContext("2d")!;
  const d = ctx.getImageData(0, 0, c.width, c.height).data;
  let clear = 0;
  let n = 0;
  const step = Math.max(1, Math.floor((c.width * c.height) / 40000)) * 4;
  for (let i = 3; i < d.length; i += step) {
    n++;
    if (d[i]! < 200) clear++;
  }
  return clear / Math.max(1, n) > 0.03;
}

function alphaBounds(c: HTMLCanvasElement) {
  const d = c.getContext("2d")!.getImageData(0, 0, c.width, c.height).data;
  let x0 = c.width, y0 = c.height, x1 = -1, y1 = -1;
  for (let y = 0; y < c.height; y++)
    for (let x = 0; x < c.width; x++)
      if (d[(y * c.width + x) * 4 + 3]! > 24) {
        if (x < x0) x0 = x;
        if (x > x1) x1 = x;
        if (y < y0) y0 = y;
        if (y > y1) y1 = y;
      }
  return x1 < 0 ? null : { x: x0, y: y0, w: x1 - x0 + 1, h: y1 - y0 + 1 };
}

/** Trim, scale, and add a white die cut edge. */
function finishSticker(img: HTMLCanvasElement, mask: HTMLCanvasElement): string | null {
  const cut = canvas(img.width, img.height);
  const cx = cut.getContext("2d")!;
  cx.drawImage(img, 0, 0);
  cx.globalCompositeOperation = "destination-in";
  cx.drawImage(mask, 0, 0);
  const b = alphaBounds(cut);
  if (!b || b.w < 8 || b.h < 8) return null;
  const k = Math.min(1, OUT_SIDE / Math.max(b.w, b.h));
  const w = Math.max(1, Math.round(b.w * k));
  const h = Math.max(1, Math.round(b.h * k));
  const edge = Math.max(4, Math.round(Math.max(w, h) * 0.025));
  const small = canvas(w, h);
  small.getContext("2d")!.drawImage(cut, b.x, b.y, b.w, b.h, 0, 0, w, h);
  const white = canvas(w, h);
  const wx = white.getContext("2d")!;
  wx.drawImage(small, 0, 0);
  wx.globalCompositeOperation = "source-in";
  wx.fillStyle = "#fff";
  wx.fillRect(0, 0, w, h);
  const out = canvas(w + edge * 2 + 4, h + edge * 2 + 4);
  const o = out.getContext("2d")!;
  for (let a = 0; a < 360; a += 20) {
    const r = (a * Math.PI) / 180;
    o.drawImage(white, edge + 2 + Math.cos(r) * edge, edge + 2 + Math.sin(r) * edge);
  }
  o.drawImage(small, edge + 2, edge + 2);
  return out.toDataURL("image/png");
}

export function PhotoStickerMaker() {
  const open = usePhotoMakerUi((s) => s.open);
  const close = usePhotoMakerUi((s) => s.close);
  if (!open) return null;
  return <Maker close={close} />;
}

function Maker({ close }: { close: () => void }) {
  const count = usePhotoStickers((s) => s.rows.length);
  const arm = useStickerUi((s) => s.arm);
  const [step, setStep] = useState<"pick" | "cut">("pick");
  const [tool, setTool] = useState<Tool>("magic");
  const [busy, setBusy] = useState<string | null>(null);
  const [hasMask, setHasMask] = useState(false);
  const [brush, setBrush] = useState(28);
  const imgRef = useRef<HTMLCanvasElement | null>(null);
  const maskRef = useRef<HTMLCanvasElement | null>(null);
  const viewRef = useRef<HTMLCanvasElement>(null);
  const undo = useRef<ImageData[]>([]);
  const drag = useRef<{ pts: { x: number; y: number }[]; last?: { x: number; y: number } } | null>(null);
  const fileRef = useRef<HTMLInputElement>(null);
  const [, force] = useState(0);

  const draw = useCallback(
    (lasso?: { x: number; y: number }[]) => {
      const v = viewRef.current, img = imgRef.current, mask = maskRef.current;
      if (!v || !img || !mask) return;
      const ctx = v.getContext("2d")!;
      ctx.clearRect(0, 0, v.width, v.height);
      ctx.globalAlpha = 0.28;
      ctx.drawImage(img, 0, 0);
      ctx.globalAlpha = 1;
      const tmp = canvas(img.width, img.height);
      const t = tmp.getContext("2d")!;
      t.drawImage(img, 0, 0);
      t.globalCompositeOperation = "destination-in";
      t.drawImage(mask, 0, 0);
      ctx.drawImage(tmp, 0, 0);
      if (lasso && lasso.length > 1) {
        ctx.strokeStyle = "#e2575e";
        ctx.lineWidth = Math.max(2, img.width / 220);
        ctx.setLineDash([10, 7]);
        ctx.beginPath();
        ctx.moveTo(lasso[0]!.x, lasso[0]!.y);
        for (const p of lasso) ctx.lineTo(p.x, p.y);
        ctx.stroke();
        ctx.setLineDash([]);
      }
    },
    [],
  );

  const pushUndo = () => {
    const m = maskRef.current;
    if (!m) return;
    undo.current.push(m.getContext("2d")!.getImageData(0, 0, m.width, m.height));
    if (undo.current.length > 12) undo.current.shift();
    force((n) => n + 1);
  };

  const loadBlob = useCallback(
    async (blob: Blob | null | undefined) => {
      if (!blob || !/^image\//.test(blob.type || "image/")) {
        toast("that didn't look like a photo. try another one.");
        return;
      }
      setBusy("opening your photo");
      try {
        const im = await fileToImage(blob);
        const k = Math.min(1, MAX_SIDE / Math.max(im.naturalWidth, im.naturalHeight));
        const w = Math.max(1, Math.round(im.naturalWidth * k));
        const h = Math.max(1, Math.round(im.naturalHeight * k));
        const c = canvas(w, h);
        c.getContext("2d")!.drawImage(im, 0, 0, w, h);
        URL.revokeObjectURL(im.src);
        imgRef.current = c;
        const m = canvas(w, h);
        const mc = m.getContext("2d")!;
        const cutout = hasCutout(c);
        if (cutout) {
          mc.drawImage(c, 0, 0);
        } else {
          mc.fillStyle = "#000";
          mc.fillRect(0, 0, w, h);
        }
        maskRef.current = m;
        undo.current = [];
        setHasMask(cutout);
        setTool(cutout ? "erase" : "magic");
        setStep("cut");
        if (cutout) toast("already cut out. nice! tidy it up or save it.");
      } catch {
        toast("couldn't open that photo. try a jpg or png.");
      } finally {
        setBusy(null);
      }
    },
    [],
  );

  useEffect(() => {
    if (step !== "cut") return;
    const v = viewRef.current, img = imgRef.current;
    if (v && img) {
      v.width = img.width;
      v.height = img.height;
      draw();
    }
  }, [step, draw]);

  // paste anywhere while the maker is open (desktop, android keyboards, iPhone paste menu)
  useEffect(() => {
    const onPaste = (e: ClipboardEvent) => {
      const items = Array.from(e.clipboardData?.items || []);
      const it = items.find((x) => x.kind === "file" && x.type.startsWith("image/"));
      const f = it?.getAsFile() || Array.from(e.clipboardData?.files || []).find((x) => x.type.startsWith("image/"));
      if (f) {
        e.preventDefault();
        void loadBlob(f);
      }
    };
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && close();
    window.addEventListener("paste", onPaste);
    window.addEventListener("keydown", onKey);
    return () => {
      window.removeEventListener("paste", onPaste);
      window.removeEventListener("keydown", onKey);
    };
  }, [loadBlob, close]);

  async function pasteButton() {
    try {
      const nav = navigator as Navigator & { clipboard?: { read?: () => Promise<ClipboardItem[]> } };
      if (!nav.clipboard?.read) throw new Error("no read");
      const items = await nav.clipboard.read();
      for (const it of items) {
        const type = it.types.find((t) => t.startsWith("image/"));
        if (type) return void loadBlob(await it.getType(type));
      }
      toast("no photo on your clipboard yet. copy one, then paste.");
    } catch {
      toast("tap the paste box below and choose paste.");
    }
  }

  function toImg(e: RPointerEvent<HTMLCanvasElement>) {
    const v = viewRef.current!;
    const r = v.getBoundingClientRect();
    return { x: ((e.clientX - r.left) / r.width) * v.width, y: ((e.clientY - r.top) / r.height) * v.height };
  }

  function dab(p: { x: number; y: number }, from?: { x: number; y: number }) {
    const m = maskRef.current!;
    const c = m.getContext("2d")!;
    const rad = (brush / 400) * Math.max(m.width, m.height);
    c.globalCompositeOperation = tool === "erase" ? "destination-out" : "source-over";
    c.strokeStyle = "#000";
    c.fillStyle = "#000";
    c.lineCap = "round";
    c.lineWidth = rad * 2;
    c.beginPath();
    if (from) {
      c.moveTo(from.x, from.y);
      c.lineTo(p.x, p.y);
      c.stroke();
    } else {
      c.arc(p.x, p.y, rad, 0, Math.PI * 2);
      c.fill();
    }
    c.globalCompositeOperation = "source-over";
  }

  async function magic(p: { x: number; y: number }) {
    const img = imgRef.current!, m = maskRef.current!;
    setBusy("finding your subject");
    try {
      const seg = await loadSegmenter();
      const res: any = await new Promise((resolve) => {
        seg.segment(img, { keypoint: { x: p.x / img.width, y: p.y / img.height } }, (r: any) => {
          const cm = r.categoryMask;
          const out = cm ? { w: cm.width, h: cm.height, data: cm.getAsUint8Array().slice() } : null;
          try {
            cm?.close();
          } catch {
            /* ignore */
          }
          resolve(out);
        });
      });
      if (!res) throw new Error("no mask");
      const tx = Math.min(res.w - 1, Math.floor((p.x / img.width) * res.w));
      const ty = Math.min(res.h - 1, Math.floor((p.y / img.height) * res.h));
      const fg = res.data[ty * res.w + tx];
      const small = canvas(res.w, res.h);
      const sc = small.getContext("2d")!;
      const id = sc.createImageData(res.w, res.h);
      let on = 0;
      for (let i = 0; i < res.data.length; i++) {
        const yes = res.data[i] === fg;
        if (yes) on++;
        id.data[i * 4 + 3] = yes ? 255 : 0;
      }
      if (on < res.data.length * 0.004) throw new Error("tiny");
      sc.putImageData(id, 0, 0);
      pushUndo();
      const c = m.getContext("2d")!;
      if (!hasMask) c.clearRect(0, 0, m.width, m.height);
      c.imageSmoothingEnabled = true;
      c.drawImage(small, 0, 0, m.width, m.height);
      setHasMask(true);
      draw();
    } catch (e) {
      const offline = e instanceof Error && /fetch|import|network|load/i.test(e.message);
      toast(offline ? "magic cut needs a connection. try trace or erase instead." : "couldn't find that one. tap right on it again, or trace around it.");
    } finally {
      setBusy(null);
    }
  }

  function onDown(e: RPointerEvent<HTMLCanvasElement>) {
    if (busy) return;
    e.preventDefault();
    (e.target as Element).setPointerCapture?.(e.pointerId);
    const p = toImg(e);
    if (tool === "magic") return void magic(p);
    pushUndo();
    if (tool === "lasso") drag.current = { pts: [p] };
    else {
      if (!hasMask && tool === "restore") {
        maskRef.current!.getContext("2d")!.clearRect(0, 0, maskRef.current!.width, maskRef.current!.height);
        setHasMask(true);
      }
      drag.current = { pts: [], last: p };
      dab(p);
      draw();
    }
  }
  function onMove(e: RPointerEvent<HTMLCanvasElement>) {
    const d = drag.current;
    if (!d) return;
    const p = toImg(e);
    if (tool === "lasso") {
      d.pts.push(p);
      draw(d.pts);
    } else {
      dab(p, d.last);
      d.last = p;
      draw();
    }
  }
  function onUp() {
    const d = drag.current;
    drag.current = null;
    if (!d) return;
    if (tool === "lasso") {
      if (d.pts.length < 6) {
        undo.current.pop();
        draw();
        return;
      }
      const m = maskRef.current!, c = m.getContext("2d")!;
      const keep = canvas(m.width, m.height);
      const k = keep.getContext("2d")!;
      k.fillStyle = "#000";
      k.beginPath();
      k.moveTo(d.pts[0]!.x, d.pts[0]!.y);
      for (const p of d.pts) k.lineTo(p.x, p.y);
      k.closePath();
      k.fill();
      if (hasMask) {
        c.globalCompositeOperation = "destination-in";
        c.drawImage(keep, 0, 0);
        c.globalCompositeOperation = "source-over";
      } else {
        c.clearRect(0, 0, m.width, m.height);
        c.drawImage(keep, 0, 0);
      }
      setHasMask(true);
    }
    draw();
  }

  function doUndo() {
    const s = undo.current.pop();
    if (!s) return;
    maskRef.current!.getContext("2d")!.putImageData(s, 0, 0);
    force((n) => n + 1);
    draw();
  }
  function reset() {
    const m = maskRef.current!, c = m.getContext("2d")!;
    pushUndo();
    c.globalCompositeOperation = "source-over";
    c.fillStyle = "#000";
    c.fillRect(0, 0, m.width, m.height);
    setHasMask(false);
    draw();
  }

  async function save(stickNow: boolean) {
    if (count >= PHOTO_STICKER_CAP) {
      toast("you have " + PHOTO_STICKER_CAP + " photo stickers. peel one off in the drop to make room.");
      return;
    }
    const url = finishSticker(imgRef.current!, maskRef.current!);
    if (!url) {
      toast("nothing left to stick. undo, or start over.");
      return;
    }
    setBusy("saving your sticker");
    try {
      const id = await addPhotoSticker(url);
      toast("sticker saved! it lives in your stickers tray.");
      if (stickNow) {
        arm(id as StickerMarkId);
        window.setTimeout(() => document.querySelector(".sticker-layer-armed")?.scrollIntoView({ block: "center", behavior: "smooth" }), 200);
        toast("now tap your page to stick it.");
      }
      close();
    } catch {
      toast("couldn't save it. try again.");
    } finally {
      setBusy(null);
    }
  }

  const TOOLS: [Tool, string, string][] = [
    ["magic", "\u2728 tap to cut", "tap the person, pet, or thing. tap more spots to add to it."],
    ["lasso", "\u270F\uFE0F trace", "draw around what you want to keep."],
    ["erase", "\u{1F9FD} erase", "rub away anything extra."],
    ["restore", "\u{1F58C}\uFE0F bring back", "paint back anything you erased."],
  ];

  return (
    <div className="whats-new-overlay drops-overlay psm-overlay" onClick={(e) => e.target === e.currentTarget && close()}>
      <div className="whats-new-dialog drops-dialog psm-dialog" role="dialog" aria-modal="true" aria-labelledby="psm-title">
        <button type="button" className="drops-x" aria-label="close" onClick={close}>
          <X className="size-5" strokeWidth={2.4} aria-hidden="true" />
        </button>
        <p className="drops-kicker">photo sticker maker</p>
        <h2 className="whats-new-title" id="psm-title">{step === "pick" ? "pick a photo" : "cut it out"}</h2>
        {step === "pick" ? (
          <>
            <p className="drop-sub">a person, a pet, a mug, a cookie, anything you love. it becomes a sticker for your pages.</p>
            <input
              ref={fileRef}
              type="file"
              accept="image/*"
              hidden
              onChange={(e) => {
                void loadBlob(e.target.files?.[0]);
                e.target.value = "";
              }}
            />
            <div className="psm-actions">
              <button type="button" className="drop-btn" onClick={() => fileRef.current?.click()}>
                {"\u{1F4F7}"} choose a photo
              </button>
              <button type="button" className="drop-btn drop-btn-alt" onClick={() => void pasteButton()}>
                {"\u{1F4CB}"} paste a cutout
              </button>
            </div>
            <div
              className="psm-paste"
              contentEditable
              suppressContentEditableWarning
              role="textbox"
              aria-label="paste box. long press here and choose paste."
              inputMode="none"
              onInput={(e) => {
                (e.target as HTMLElement).textContent = "";
              }}
            >
              long press here and choose paste
            </div>
            <p className="drop-sub psm-tip">
              iPhone trick: in Photos, press and hold your pet or person until it lifts, tap copy, then paste it here. it comes in already cut out.
            </p>
            <p className="drop-sub psm-tip">{count} of {PHOTO_STICKER_CAP} photo stickers made</p>
          </>
        ) : (
          <>
            <div className="psm-tools" role="radiogroup" aria-label="cut tools">
              {TOOLS.map(([id, label]) => (
                <button key={id} type="button" role="radio" aria-checked={tool === id} className={"drop-chip" + (tool === id ? " on" : "")} onClick={() => setTool(id)}>
                  {label}
                </button>
              ))}
            </div>
            <p className="drop-sub psm-help">{TOOLS.find((t) => t[0] === tool)![2]}</p>
            {tool === "erase" || tool === "restore" ? (
              <label className="psm-brush">
                brush
                <input type="range" min={8} max={60} value={brush} onChange={(e) => setBrush(Number(e.target.value))} />
              </label>
            ) : null}
            <div className="psm-stage">
              <canvas
                ref={viewRef}
                className="psm-canvas"
                onPointerDown={onDown}
                onPointerMove={onMove}
                onPointerUp={onUp}
                onPointerCancel={onUp}
                aria-label="your photo. use the tools above to cut it out."
              />
              {busy ? <div className="psm-busy" role="status">{busy}{"\u2026"}</div> : null}
            </div>
            <div className="psm-actions">
              <button type="button" className="drop-btn drop-btn-alt" onClick={doUndo} disabled={!undo.current.length}>undo</button>
              <button type="button" className="drop-btn drop-btn-alt" onClick={reset}>start over</button>
              <button type="button" className="drop-btn drop-btn-alt" onClick={() => setStep("pick")}>new photo</button>
            </div>
            <div className="psm-actions">
              <button type="button" className="drop-btn" disabled={!!busy} onClick={() => void save(true)}>save and stick it</button>
              <button type="button" className="drop-btn drop-btn-alt" disabled={!!busy} onClick={() => void save(false)}>just save it</button>
            </div>
          </>
        )}
        {busy && step === "pick" ? <p className="drop-sub" role="status">{busy}{"\u2026"}</p> : null}
      </div>
    </div>
  );
}
