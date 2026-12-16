import { create } from "zustand";

/**
 * Photo stickers (12 days of gifts, day 7, paid). The cut out images live in
 * IndexedDB (too big for localStorage); placed stickers only keep the id.
 */
export const PHOTO_STICKER_CAP = 12;
const ID_RE = /^ph-[A-Za-z0-9_-]{4,24}$/;
const DB = "pocketmemoir-photo-stickers";
const STORE = "s";

export type PhotoSticker = { id: string; src: string; at: number };

export function isPhotoStickerId(v: unknown): v is string {
  return typeof v === "string" && ID_RE.test(v);
}

export const usePhotoStickers = create<{ rows: PhotoSticker[]; ready: boolean }>(() => ({ rows: [], ready: false }));

export function photoStickerSrc(id: string): string | undefined {
  return usePhotoStickers.getState().rows.find((r) => r.id === id)?.src;
}

function open(): Promise<IDBDatabase> {
  return new Promise((res, rej) => {
    try {
      const req = indexedDB.open(DB, 1);
      req.onupgradeneeded = () => {
        if (!req.result.objectStoreNames.contains(STORE)) req.result.createObjectStore(STORE, { keyPath: "id" });
      };
      req.onsuccess = () => res(req.result);
      req.onerror = () => rej(req.error);
    } catch (e) {
      rej(e);
    }
  });
}

function tx<T>(mode: IDBTransactionMode, fn: (s: IDBObjectStore) => IDBRequest<T> | void): Promise<T | undefined> {
  return open().then(
    (db) =>
      new Promise<T | undefined>((res, rej) => {
        const t = db.transaction(STORE, mode);
        const r = fn(t.objectStore(STORE));
        t.oncomplete = () => {
          res(r ? (r.result as T) : undefined);
          db.close();
        };
        t.onerror = () => rej(t.error);
        t.onabort = () => rej(t.error);
      }),
  );
}

let loading: Promise<void> | null = null;
export function loadPhotoStickers(): Promise<void> {
  if (typeof window === "undefined" || typeof indexedDB === "undefined") return Promise.resolve();
  if (!loading) {
    loading = tx<PhotoSticker[]>("readonly", (s) => s.getAll() as IDBRequest<PhotoSticker[]>)
      .then((rows) => {
        const ok = (rows || []).filter((r) => r && isPhotoStickerId(r.id) && typeof r.src === "string");
        ok.sort((a, b) => b.at - a.at);
        usePhotoStickers.setState({ rows: ok, ready: true });
      })
      .catch(() => usePhotoStickers.setState({ ready: true }));
  }
  return loading;
}

function newId(): string {
  const a = new Uint8Array(8);
  crypto.getRandomValues(a);
  return "ph-" + Array.from(a, (b) => (b % 36).toString(36)).join("");
}

export async function addPhotoSticker(src: string): Promise<string> {
  await loadPhotoStickers();
  const rows = usePhotoStickers.getState().rows;
  if (rows.length >= PHOTO_STICKER_CAP) throw new Error("full");
  const row: PhotoSticker = { id: newId(), src, at: Date.now() };
  usePhotoStickers.setState({ rows: [row, ...rows] });
  try {
    await tx("readwrite", (s) => {
      s.put(row);
    });
  } catch {
    // private mode or storage blocked: keep it for this visit only
  }
  return row.id;
}

export async function deletePhotoSticker(id: string): Promise<void> {
  usePhotoStickers.setState({ rows: usePhotoStickers.getState().rows.filter((r) => r.id !== id) });
  try {
    await tx("readwrite", (s) => {
      s.delete(id);
    });
  } catch {
    /* ignore */
  }
}

if (typeof window !== "undefined") void loadPhotoStickers();
