import assert from "node:assert/strict";
import { describe, it } from "node:test";
import {
  canUsePeekedSticker,
  daysUntilPackDrop,
  packPeek,
  packPeekHeading,
  peekStickers,
  upcomingStickerPack,
} from "./pack-peek.ts";
import {
  FIRESIDE_NEST_IDS,
  FIRESIDE_NEST_PACK,
  isPackReleased,
  releasedStickerPacks,
  CHRISTMAS_IDS,
  CHRISTMAS_PACK,
  NEW_YEAR_IDS,
  NEW_YEAR_PACK,
  SNOW_DAY_IDS,
  SNOW_DAY_PACK,
} from "./stickers.ts";

const FIRESIDE_DROP = Date.parse("2026-12-07T14:00:00Z");
const SNOW_DROP = Date.parse("2026-12-14T14:00:00Z");
const CHRISTMAS_DROP = Date.parse("2026-12-21T14:00:00Z");
const NEW_YEAR_DROP = Date.parse("2026-12-28T14:00:00Z");
const DEC_4 = Date.parse("2026-12-04T20:35:00Z"); // Fri 2:35 PM CST

describe("coming Monday pack peek", () => {
  it("teases fireside nest before Mon Dec 7 2026 8:00 AM CST, without releasing it", () => {
    const upcoming = upcomingStickerPack(DEC_4);
    assert.equal(upcoming?.id, "fireside-nest");
    assert.equal(isPackReleased(FIRESIDE_NEST_PACK, DEC_4), false);
    assert.ok(!releasedStickerPacks(DEC_4).some((p) => p.id === "fireside-nest"));
    const peek = packPeek(DEC_4);
    assert.ok(peek);
    assert.equal(peek.pack.id, "fireside-nest");
    assert.equal(peek.heading, "coming Monday · fireside nest");
    assert.equal(peek.stickers.length, 3);
    assert.ok(peek.stickers.every((s) => FIRESIDE_NEST_IDS.includes(s.id as (typeof FIRESIDE_NEST_IDS)[number])));
    assert.equal(new Set(peek.stickers.map((s) => s.id)).size, 3);
    for (const s of peek.stickers) {
      assert.equal(canUsePeekedSticker(s.id, DEC_4, true), false);
      assert.equal(canUsePeekedSticker(s.id, DEC_4, false), false);
    }
  });

  it("does not let peeked stickers be used until the drop, even if unlocked", () => {
    const teased = peekStickers(FIRESIDE_NEST_PACK);
    assert.equal(teased.length, 3);
    for (const s of teased) {
      assert.equal(canUsePeekedSticker(s.id, FIRESIDE_DROP - 1, true), false);
      assert.equal(canUsePeekedSticker(s.id, FIRESIDE_DROP, false), false);
      assert.equal(canUsePeekedSticker(s.id, FIRESIDE_DROP, true), true);
    }
  });

  it("switches the peek to snow day once fireside nest drops, still unusable until Dec 14", () => {
    const peek = packPeek(FIRESIDE_DROP);
    assert.equal(peek?.pack.id, "snow-day");
    assert.equal(peek?.heading, "coming Monday · snow day");
    assert.equal(isPackReleased(SNOW_DAY_PACK, FIRESIDE_DROP), false);
    assert.ok(isPackReleased(FIRESIDE_NEST_PACK, FIRESIDE_DROP));
    for (const s of peekStickers(SNOW_DAY_PACK)) {
      assert.ok(SNOW_DAY_IDS.includes(s.id as (typeof SNOW_DAY_IDS)[number]));
      assert.equal(canUsePeekedSticker(s.id, FIRESIDE_DROP, true), false);
      assert.equal(canUsePeekedSticker(s.id, SNOW_DROP, true), true);
    }
  });

  it("switches the peek to christmas once snow day drops, still unusable until Dec 21", () => {
    const peek = packPeek(SNOW_DROP);
    assert.equal(peek?.pack.id, "christmas");
    assert.equal(peek?.heading, "coming Monday · christmas");
    assert.equal(isPackReleased(CHRISTMAS_PACK, SNOW_DROP), false);
    assert.ok(isPackReleased(SNOW_DAY_PACK, SNOW_DROP));
    assert.equal(peek?.stickers.length, 3);
    for (const s of peekStickers(CHRISTMAS_PACK)) {
      assert.ok(CHRISTMAS_IDS.includes(s.id as (typeof CHRISTMAS_IDS)[number]));
      assert.equal(canUsePeekedSticker(s.id, SNOW_DROP, true), false);
      assert.equal(canUsePeekedSticker(s.id, CHRISTMAS_DROP, true), true);
    }
  });

  it("switches the peek to new year once christmas drops, still unusable until Dec 28", () => {
    const peek = packPeek(CHRISTMAS_DROP);
    assert.equal(peek?.pack.id, "new-year");
    assert.equal(peek?.heading, "coming Monday · new year");
    assert.equal(isPackReleased(NEW_YEAR_PACK, CHRISTMAS_DROP), false);
    assert.ok(isPackReleased(CHRISTMAS_PACK, CHRISTMAS_DROP));
    assert.equal(peek?.stickers.length, 3);
    for (const s of peekStickers(NEW_YEAR_PACK)) {
      assert.ok(NEW_YEAR_IDS.includes(s.id as (typeof NEW_YEAR_IDS)[number]));
      assert.equal(canUsePeekedSticker(s.id, CHRISTMAS_DROP, true), false);
      assert.equal(canUsePeekedSticker(s.id, NEW_YEAR_DROP, true), true);
    }
  });

  it("hides the peek after the last scheduled pack drops", () => {
    assert.equal(upcomingStickerPack(NEW_YEAR_DROP), undefined);
    assert.equal(packPeek(NEW_YEAR_DROP), undefined);
  });

  it("names a later drop by date when it is more than a week away", () => {
    // On Dec 4, snow day is 10 days out (fireside nest is the next peek).
    assert.ok((daysUntilPackDrop(SNOW_DAY_PACK, DEC_4) ?? 0) > 8);
    assert.equal(packPeekHeading(SNOW_DAY_PACK, DEC_4), "coming December 14 · snow day");
  });
});
