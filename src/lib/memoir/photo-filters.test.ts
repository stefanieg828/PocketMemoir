import assert from "node:assert/strict";
import { describe, it } from "node:test";
import {
  canUsePackContent,
  effectivePhotoFilterId,
  isPhotoFilterReleased,
  isPhotoFilterUsable,
  normalizePhotoFilterId,
  PHOTO_FILTERS,
  photoFilterById,
  photoFiltersForPack,
  releasedFilterPacks,
  releasedPhotoFilters,
  usablePhotoFilters,
} from "./photo-filters.ts";
import { CHRISTMAS_PACK, FIRESIDE_NEST_PACK, SNOW_DAY_PACK } from "./stickers.ts";

const FIRESIDE_DROP = Date.parse("2026-12-07T14:00:00Z");
const SNOW_DROP = Date.parse("2026-12-14T14:00:00Z");
const CHRISTMAS_DROP = Date.parse("2026-12-21T14:00:00Z");
const FIRST_FROST_DROP = Date.parse("2026-11-30T14:00:00Z");
const DEC_4 = Date.parse("2026-12-04T20:00:00Z"); // Fri Dec 4, 2026 2 PM CST

describe("photo filter gating", () => {
  it("defines three filters for fireside nest, snow day, first frost, and older packs", () => {
    const needed = [
      "free-starter",
      "gulf-coast",
      "cozy-fall",
      "halloween",
      "birds",
      "late-autumn",
      "thanksgiving",
      "thanksgiving-2",
      "first-frost",
      "fireside-nest",
      "snow-day",
      "christmas",
    ];
    for (const id of needed) {
      const filters = photoFiltersForPack(id);
      assert.equal(filters.length, 3, id);
      assert.equal(new Set(filters.map((f) => f.id)).size, 3);
      for (const f of filters) {
        assert.ok(f.name.length > 0);
        assert.ok(!f.name.includes("-"), f.name);
        assert.ok(f.css.length > 0);
      }
    }
    assert.deepEqual(
      photoFiltersForPack("fireside-nest").map((f) => f.name),
      ["warm glow", "candlelit", "soft cozy fade"],
    );
    assert.deepEqual(
      photoFiltersForPack("snow-day").map((f) => f.name),
      ["frosty blue", "bright snow", "pale winter"],
    );
    assert.deepEqual(
      photoFiltersForPack("christmas").map((f) => f.name),
      ["holly berry", "gingerbread warm", "candlelit evergreen"],
    );
  });

  it("hides fireside nest filters before Mon Dec 7 2026 8:00 AM CST", () => {
    for (const f of photoFiltersForPack("fireside-nest")) {
      assert.equal(isPhotoFilterReleased(f, FIRESIDE_DROP - 1), false);
      assert.equal(isPhotoFilterUsable(f, FIRESIDE_DROP - 1, true), false);
      assert.equal(isPhotoFilterUsable(f, FIRESIDE_DROP - 1, false), false);
    }
    const visible = releasedPhotoFilters(DEC_4).map((f) => f.packId);
    assert.ok(!visible.includes("fireside-nest"));
    assert.ok(!visible.includes("snow-day"));
    assert.ok(visible.includes("first-frost"));
    assert.ok(visible.includes("gulf-coast"));
    assert.ok(visible.includes("free-starter"));
  });

  it("releases fireside nest filters at the same instant as the sticker pack, still paid", () => {
    assert.equal(FIRESIDE_NEST_PACK.free, false);
    for (const f of photoFiltersForPack("fireside-nest")) {
      assert.equal(isPhotoFilterReleased(f, FIRESIDE_DROP), true);
      assert.equal(isPhotoFilterUsable(f, FIRESIDE_DROP, false), false);
      assert.equal(isPhotoFilterUsable(f, FIRESIDE_DROP, true), true);
    }
    assert.ok(releasedFilterPacks(FIRESIDE_DROP).some((p) => p.id === "fireside-nest"));
    assert.ok(!releasedFilterPacks(FIRESIDE_DROP).some((p) => p.id === "snow-day"));
  });

  it("keeps snow day filters locked until Mon Dec 14 2026 8:00 AM CST", () => {
    for (const f of photoFiltersForPack("snow-day")) {
      assert.equal(isPhotoFilterReleased(f, SNOW_DROP - 1), false);
      assert.equal(isPhotoFilterUsable(f, SNOW_DROP - 1, true), false);
      assert.equal(isPhotoFilterReleased(f, SNOW_DROP), true);
      assert.equal(isPhotoFilterUsable(f, SNOW_DROP, false), false);
      assert.equal(isPhotoFilterUsable(f, SNOW_DROP, true), true);
    }
    assert.equal(SNOW_DAY_PACK.dropDate, "2026-12-14T14:00:00Z");
  });

  it("hides christmas filters before Mon Dec 21 2026 8:00 AM CST", () => {
    for (const f of photoFiltersForPack("christmas")) {
      assert.equal(isPhotoFilterReleased(f, SNOW_DROP), false);
      assert.equal(isPhotoFilterReleased(f, CHRISTMAS_DROP - 1), false);
      assert.equal(isPhotoFilterUsable(f, CHRISTMAS_DROP - 1, true), false);
    }
    assert.ok(!releasedFilterPacks(SNOW_DROP).some((p) => p.id === "christmas"));
  });

  it("releases christmas filters at the same instant as the sticker pack, still paid", () => {
    assert.equal(CHRISTMAS_PACK.free, false);
    assert.equal(CHRISTMAS_PACK.dropDate, "2026-12-21T14:00:00Z");
    for (const f of photoFiltersForPack("christmas")) {
      assert.equal(isPhotoFilterReleased(f, CHRISTMAS_DROP), true);
      assert.equal(isPhotoFilterUsable(f, CHRISTMAS_DROP, false), false);
      assert.equal(isPhotoFilterUsable(f, CHRISTMAS_DROP, true), true);
    }
    assert.ok(releasedFilterPacks(CHRISTMAS_DROP).some((p) => p.id === "christmas"));
    assert.equal(photoFilterById("xm-candlelit-evergreen")?.vignette, 0.4);
    assert.equal(photoFilterById("xm-holly-berry")?.packId, "christmas");
  });

  it("matches first frost and older paid packs to their existing drop dates", () => {
    assert.equal(isPhotoFilterReleased(photoFiltersForPack("first-frost")[0], FIRST_FROST_DROP - 1), false);
    assert.equal(isPhotoFilterReleased(photoFiltersForPack("first-frost")[0], FIRST_FROST_DROP), true);
    assert.equal(isPhotoFilterUsable(photoFiltersForPack("first-frost")[0], FIRST_FROST_DROP, false), false);
    // date-only gulf coast flipped at 00:00 UTC on 2026-10-12
    const gulf = photoFiltersForPack("gulf-coast")[0];
    assert.equal(isPhotoFilterReleased(gulf, Date.parse("2026-10-11T23:59:59Z")), false);
    assert.equal(isPhotoFilterReleased(gulf, Date.parse("2026-10-12T00:00:00Z")), true);
    for (const id of ["cozy-fall", "halloween", "birds", "late-autumn", "thanksgiving", "thanksgiving-2"]) {
      const f = photoFiltersForPack(id)[0];
      assert.equal(isPhotoFilterReleased(f, DEC_4), true);
      assert.equal(isPhotoFilterUsable(f, DEC_4, false), false);
      assert.equal(isPhotoFilterUsable(f, DEC_4, true), true);
    }
  });

  it("keeps free starter filters usable for little scraps, even before winter drops", () => {
    for (const f of photoFiltersForPack("free-starter")) {
      assert.equal(isPhotoFilterReleased(f, Date.parse("2020-01-01T00:00:00Z")), true);
      assert.equal(isPhotoFilterUsable(f, DEC_4, false), true);
    }
    const usable = usablePhotoFilters(DEC_4, false).map((f) => f.packId);
    assert.deepEqual([...new Set(usable)], ["free-starter"]);
  });

  it("does not apply a stored unreleased or locked filter id", () => {
    assert.equal(effectivePhotoFilterId("fn-warm-glow", DEC_4, true), undefined);
    assert.equal(effectivePhotoFilterId("fn-warm-glow", FIRESIDE_DROP, false), undefined);
    assert.equal(effectivePhotoFilterId("fn-warm-glow", FIRESIDE_DROP, true), "fn-warm-glow");
    assert.equal(effectivePhotoFilterId("fs-soft-light", DEC_4, false), "fs-soft-light");
    assert.equal(effectivePhotoFilterId("nope", DEC_4, true), undefined);
    assert.equal(normalizePhotoFilterId("fn-candlelit"), "fn-candlelit");
    assert.equal(normalizePhotoFilterId("fn-reading-lamp"), undefined);
    assert.equal(normalizePhotoFilterId(""), undefined);
    assert.equal(photoFilterById("sd-pale-winter")?.packId, "snow-day");
  });

  it("every filter id is unique and points at a real pack", () => {
    const ids = PHOTO_FILTERS.map((f) => f.id);
    assert.equal(new Set(ids).size, ids.length);
    for (const f of PHOTO_FILTERS) {
      assert.equal(canUsePackContent(f.packId, CHRISTMAS_DROP, true), true);
    }
  });
});
