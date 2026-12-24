import assert from "node:assert/strict";
import { describe, it } from "node:test";
import {
  dismissalIdsForToday,
  entryDayKey,
  findOnThisDay,
  onThisDayLine,
  readOnThisDayDismissal,
  writeOnThisDayDismissal,
} from "./on-this-day.ts";
import type { MemoirEntry } from "./types.ts";

function scrap(partial: Partial<MemoirEntry> & Pick<MemoirEntry, "id" | "title">): MemoirEntry {
  return {
    kind: "moment",
    status: "fresh",
    how: "",
    facts: "",
    note: "",
    createdAt: Date.parse("2026-06-01T12:00:00Z"),
    updatedAt: Date.parse("2026-06-01T12:00:00Z"),
    ...partial,
  };
}

describe("on this day", () => {
  it("prefers a scrap from a year ago over one from a month ago", () => {
    const yearAgo = scrap({
      id: "year",
      title: "the first snow",
      happenedOn: "2025-12-04",
      createdAt: Date.parse("2025-12-04T18:00:00Z"),
    });
    const monthAgo = scrap({
      id: "month",
      title: "pie night",
      happenedOn: "2026-11-04",
    });
    const hit = findOnThisDay([monthAgo, yearAgo], "2026-12-04");
    assert.equal(hit?.entry.id, "year");
    assert.equal(hit?.kind, "year");
    assert.equal(hit?.years, 1);
    assert.equal(onThisDayLine(hit!), "a year ago today");
  });

  it("falls back to a month ago, and skips starter seeds and dismissed ids", () => {
    const seed = scrap({ id: "seed-snow", title: "sample", happenedOn: "2025-12-04" });
    const monthAgo = scrap({ id: "soup", title: "soup", happenedOn: "2026-11-04" });
    assert.equal(findOnThisDay([seed], "2026-12-04"), undefined);
    const hit = findOnThisDay([seed, monthAgo], "2026-12-04");
    assert.equal(hit?.entry.id, "soup");
    assert.equal(hit?.kind, "month");
    assert.equal(onThisDayLine(hit!), "a month ago today");
    assert.equal(findOnThisDay([seed, monthAgo], "2026-12-04", ["soup"]), undefined);
  });

  it("uses createdAt when happenedOn is missing, and skips impossible month-ago days", () => {
    const created = scrap({
      id: "walk",
      title: "walk",
      createdAt: new Date(2025, 2, 15, 9, 0, 0).getTime(), // local Mar 15, 2025
    });
    const hit = findOnThisDay([created], "2026-03-15");
    assert.equal(hit?.entry.id, "walk");
    assert.equal(entryDayKey(created), "2025-03-15");
    // Jan 31 has no Nov 31; month-ago from Mar 31 may be skipped if needed — Feb 31 never matches.
    const late = scrap({ id: "late", title: "late", happenedOn: "2026-01-31" });
    assert.equal(findOnThisDay([late], "2026-03-31"), undefined);
  });

  it("stores dismissals only for the current day so they do not nag later", () => {
    const raw = writeOnThisDayDismissal("2026-12-04", ["soup"]);
    const stored = readOnThisDayDismissal(raw);
    assert.deepEqual(dismissalIdsForToday(stored, "2026-12-04"), ["soup"]);
    assert.deepEqual(dismissalIdsForToday(stored, "2026-12-05"), []);
  });
});
