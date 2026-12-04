import assert from "node:assert/strict";
import { describe, it } from "node:test";
import {
  isWhatsNewSeen,
  shouldShowWhatsNew,
  WHATS_NEW_ITEMS,
  WHATS_NEW_KEY,
  WHATS_NEW_TITLE,
  WHATS_NEW_VERSION,
  writeWhatsNewSeen,
} from "./whats-new.ts";

describe("what's new pop up", () => {
  it("lists the five shelf gifts in plain words, with a lowercase pocket memoir title", () => {
    assert.equal(WHATS_NEW_TITLE, "new in pocket memoir");
    assert.equal(WHATS_NEW_TITLE, WHATS_NEW_TITLE.toLowerCase());
    assert.ok(WHATS_NEW_TITLE.includes("pocket memoir"));
    assert.ok(!WHATS_NEW_TITLE.includes("Pocket Memoir"));
    assert.equal(WHATS_NEW_ITEMS.length, 5);
    for (const item of WHATS_NEW_ITEMS) {
      assert.ok(!item.includes("—") && !item.includes("–") && !item.includes("-"), item);
      assert.ok(!item.toLowerCase().includes("pocket memoir") || item.includes("pocket memoir"), item);
    }
    assert.equal(WHATS_NEW_KEY, "pocketmemoir.whatsNewSeen.2026-12-shelf");
    assert.ok(!WHATS_NEW_KEY.startsWith("pocketmemoir.v1"));
  });

  it("shows once to existing and new users after the tour, never during a peek", () => {
    assert.equal(shouldShowWhatsNew({ seen: false, tourSeen: true }), true);
    assert.equal(shouldShowWhatsNew({ seen: false, tourSeen: false }), false);
    assert.equal(shouldShowWhatsNew({ seen: true, tourSeen: true }), false);
    assert.equal(shouldShowWhatsNew({ seen: false, tourSeen: true, peeking: true }), false);
  });

  it("stores the seen flag on its own key and leaves other keys alone", () => {
    const store = new Map<string, string>([
      ["pocketmemoir.v1", "do-not-touch"],
      ["pocketmemoir.unlock", "do-not-touch"],
    ]);
    const storage = {
      getItem: (k: string) => store.get(k) ?? null,
      setItem: (k: string, v: string) => {
        store.set(k, v);
      },
    };
    assert.equal(isWhatsNewSeen(storage), false);
    writeWhatsNewSeen(storage);
    assert.equal(isWhatsNewSeen(storage), true);
    assert.equal(store.get(WHATS_NEW_KEY), WHATS_NEW_VERSION);
    assert.equal(store.get("pocketmemoir.v1"), "do-not-touch");
    assert.equal(store.get("pocketmemoir.unlock"), "do-not-touch");
    assert.equal(store.size, 3);
  });
});
