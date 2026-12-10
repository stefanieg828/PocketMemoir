import assert from "node:assert/strict";
import { describe, it } from "node:test";
import {
  monthlyRecapLine,
  previousMonthRecap,
  shouldOfferMonthlyRecap,
} from "./monthly-recap.ts";
import type { MemoirEntry } from "./types.ts";

function scrap(id: string, createdAt: number, photo?: string): MemoirEntry {
  return {
    id,
    kind: "note",
    status: "fresh",
    title: id,
    how: "",
    facts: "",
    note: "",
    photo,
    createdAt,
    updatedAt: createdAt,
  };
}

describe("monthly recap", () => {
  it("counts November scraps on Dec 4 and writes a positive line, skipping seeds", () => {
    const nov = new Date(2026, 10, 12, 15, 0, 0).getTime();
    const novPhoto = new Date(2026, 10, 20, 15, 0, 0).getTime();
    const dec = new Date(2026, 11, 2, 15, 0, 0).getTime();
    const recap = previousMonthRecap(
      [
        scrap("a", nov),
        scrap("b", novPhoto, "data:image/jpeg;base64,xx"),
        scrap("c", nov),
        scrap("seed-win", nov),
        scrap("later", dec),
      ],
      "2026-12-04",
    );
    assert.equal(recap?.count, 3);
    assert.equal(recap?.name, "November");
    assert.equal(recap?.cover?.id, "b");
    assert.equal(monthlyRecapLine(recap!), "you saved 3 memories in November");
    assert.equal(
      monthlyRecapLine({ ...recap!, count: 1 }),
      "you saved a memory in November",
    );
  });

  it("does not offer a recap when the month was empty, after the window, or already seen", () => {
    assert.equal(previousMonthRecap([], "2026-12-04"), undefined);
    assert.equal(shouldOfferMonthlyRecap("2026-12-04", null), true);
    assert.equal(shouldOfferMonthlyRecap("2026-12-04", "2026-11"), false);
    assert.equal(shouldOfferMonthlyRecap("2026-12-11", null), false);
    assert.equal(shouldOfferMonthlyRecap("2026-12-01", null), true);
  });
});
