export const ENTRY_KINDS = [
  "note",
  "moment",
  "person",
  "place",
  "thing",
  "event",
  "idea",
  "list",
  "trip",
  "work",
  "food",
  "recipe",
  "pet",
  "health",
  "money",
  "quote",
  "dream",
  "year-1",
  "year-5",
  "ticket",
  "song",
  "win",
  "lesson",
] as const;

export type EntryKind = (typeof ENTRY_KINDS)[number];

export const CALENDAR_KINDS: readonly EntryKind[] = ["event", "moment", "trip", "health"];

export const ENTRY_BUCKETS = [
  "scraps",
  "people",
  "out",
  "everyday",
  "proud",
  "dreams",
] as const;

export type EntryBucket = (typeof ENTRY_BUCKETS)[number];

export const BUCKET_KINDS: Record<EntryBucket, readonly EntryKind[]> = {
  scraps: ["note", "idea", "list", "quote", "song"],
  people: ["person", "pet"],
  out: ["place", "trip", "ticket", "event", "moment"],
  everyday: ["thing", "food", "recipe", "work", "money", "health"],
  proud: ["win", "lesson"],
  dreams: ["dream", "year-1", "year-5"],
};

const KIND_TO_BUCKET = Object.fromEntries(
  (Object.entries(BUCKET_KINDS) as Array<[EntryBucket, readonly EntryKind[]]>).flatMap(
    ([bucket, kinds]) => kinds.map((kind) => [kind, bucket]),
  ),
) as Record<EntryKind, EntryBucket>;

export function bucketForKind(kind: EntryKind): EntryBucket {
  return KIND_TO_BUCKET[kind] ?? "scraps";
}

export const ENTRY_STATUSES = ["fresh", "soft", "keepsake", "tucked"] as const;

export type EntryStatus = (typeof ENTRY_STATUSES)[number];

/** Mode = layout engine (flip album vs wall of boards). Historically "jacket". */
export const MODES = ["scrapbook", "corkboard"] as const;

export type ModeId = (typeof MODES)[number];
/** @deprecated use ModeId */
export type JacketId = ModeId;

/** Look = skin applied on top of either mode. */
export const LOOK_IDS = ["storybook", "comic", "riso"] as const;

export type LookId = (typeof LOOK_IDS)[number];

/** Risograph customization (only used when look === "riso"). */
export type RisoPrefs = {
  /** Curated ink pair id, or "custom" to use inkA/inkB. */
  pair: string;
  inkA: string;
  inkB: string;
  titleFont: string;
  bodyFont: string;
};

/** One check-off line on a scrap's to-do list (free for everyone). */
export type TodoItem = {
  id: string;
  text: string;
  done: boolean;
};

export const TODO_CAP = 50;
export const TODO_TEXT_MAX = 120;

/** Scrap form caps. Title and the “one more thing” note stay short. */
export const TITLE_MAX = 80;
/** Main Details field (`how`). */
export const HOW_MAX = 500;
/** “A scrap of a line” / one more thing. */
export const NOTE_MAX = 140;

/** Keep a details string inside HOW_MAX. Does not trim — callers trim on save. */
export function clipHow(value: string): string {
  return value.length <= HOW_MAX ? value : value.slice(0, HOW_MAX);
}

/** Validate + coerce a to-do list from storage / a backup / a peek file. */
export function normalizeTodos(raw: unknown): TodoItem[] | undefined {
  if (!Array.isArray(raw)) return undefined;
  const out: TodoItem[] = [];
  const seen = new Set<string>();
  for (const row of raw) {
    if (!row || typeof row !== "object") continue;
    const r = row as Partial<TodoItem>;
    const text = typeof r.text === "string" ? r.text.trim().replace(/\s+/g, " ").slice(0, TODO_TEXT_MAX) : "";
    if (!text) continue;
    let id = typeof r.id === "string" && r.id.trim() ? r.id.trim() : `todo-${out.length}-${text.length}`;
    while (seen.has(id)) id = `${id}-x`;
    seen.add(id);
    out.push({ id, text, done: r.done === true });
    if (out.length >= TODO_CAP) break;
  }
  return out.length ? out : undefined;
}

export type MemoirEntry = {
  id: string;
  kind: EntryKind;
  status: EntryStatus;
  title: string;
  how: string;
  facts: string;
  note: string;
  wouldBuyAgain?: boolean;
  photo?: string;
  /** Pack photo filter id. The photo itself stays the original, unfiltered. */
  photoFilter?: string;
  happenedOn?: string;
  /** Shelf category id (starter / preset / custom). Falls back to kind→bucket. */
  category?: string;
  /**
   * Sticker chip id when it differs from `kind` (custom-kind-*) or when a
   * renamed builtin chip was selected. Custom stickers keep a builtin `kind`
   * for storage/compat and point here for display + chip selection.
   */
  stickerId?: string;
  /** Optional check-off list. Omitted when empty (older saves never have it). */
  todos?: TodoItem[];
  createdAt: number;
  updatedAt: number;
};

export type MemoirDraft = {
  kind: EntryKind;
  title: string;
  how: string;
  facts: string;
  note: string;
  wouldBuyAgain?: boolean;
  photo?: string;
  /** Pack photo filter id. The photo itself stays the original, unfiltered. */
  photoFilter?: string;
  happenedOn?: string;
  status?: EntryStatus;
  category?: string;
  stickerId?: string;
  todos?: TodoItem[];
};

const KIND_SET = new Set<string>(ENTRY_KINDS);
const STATUS_SET = new Set<string>(ENTRY_STATUSES);

export function isEntryKind(value: unknown): value is EntryKind {
  return typeof value === "string" && KIND_SET.has(value);
}

export function normalizeKind(value: unknown): EntryKind {
  return isEntryKind(value) ? value : "note";
}

export function isEntryStatus(value: unknown): value is EntryStatus {
  return typeof value === "string" && STATUS_SET.has(value);
}

export function normalizeStatus(value: unknown): EntryStatus {
  return isEntryStatus(value) ? value : "fresh";
}

export function normalizeMode(value: unknown): ModeId {
  if (value === "corkboard" || value === "ash") return "corkboard";
  return "scrapbook";
}

/** @deprecated use normalizeMode */
export const normalizeJacket = normalizeMode;

export function normalizeLook(value: unknown): LookId {
  return typeof value === "string" && (LOOK_IDS as readonly string[]).includes(value)
    ? (value as LookId)
    : "storybook";
}

export function isCalendarKind(kind: EntryKind): boolean {
  return CALENDAR_KINDS.includes(kind);
}
