import { chromium } from "playwright";
import { mkdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";

const out = process.env.SHOT_DIR || "/workspace/pm-winter-gifts-screenshots";
mkdirSync(out, { recursive: true });

const BASE = process.env.PREVIEW_URL || "http://127.0.0.1:8088";
const sizes = [
  { name: "414", width: 414, height: 736 },
  { name: "360", width: 360, height: 740 },
];

const browser = await chromium.launch({
  channel: "chrome",
  args: ["--disable-dev-shm-usage", "--no-sandbox"],
});

async function addFlags(context, { dismissWhatsNew = true } = {}) {
  await context.addInitScript((dismiss) => {
    localStorage.setItem("pocketmemoir.tourSeen", "1");
    localStorage.setItem("pocketmemoir.shelfLedeDismissed", "1");
    localStorage.setItem("pocketmemoir.a2hsTipDismissed", "1");
    if (dismiss) localStorage.setItem("pocketmemoir.whatsNewSeen.2026-12-shelf", "1");
    else localStorage.removeItem("pocketmemoir.whatsNewSeen.2026-12-shelf");
  }, dismissWhatsNew);
}

async function shot(page, file, opts = {}) {
  const path = join(out, file);
  await page.screenshot({ path, fullPage: Boolean(opts.fullPage), animations: "disabled" });
  console.log("wrote", path);
}

async function waitForShelf(page) {
  await page.waitForSelector("text=coming Monday", { timeout: 20_000 });
  await page.waitForSelector("text=a year ago today", { timeout: 20_000 });
  await page.waitForSelector("text=you saved", { timeout: 20_000 });
}

async function newPhone(size, opts = {}) {
  const context = await browser.newContext({
    viewport: { width: size.width, height: size.height },
    deviceScaleFactor: 2,
    userAgent:
      "Mozilla/5.0 (iPhone; CPU iPhone OS 16_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/16.0 Mobile/15E148 Safari/604.1",
  });
  await addFlags(context, opts);
  const page = await context.newPage();
  page.on("pageerror", (err) => console.error("pageerror", err));
  return { context, page };
}

// What's new pop up (414 only), before dismissing it for the rest of the shots
{
  const { context, page } = await newPhone({ width: 414, height: 736 }, { dismissWhatsNew: false });
  await page.goto(BASE + "/", { waitUntil: "networkidle" });
  await page.waitForSelector(".whats-new-dialog", { timeout: 20_000 });
  await page.waitForTimeout(300);
  await shot(page, "whats-new-popup-414.png");
  await page.locator(".whats-new-dialog").screenshot({ path: join(out, "whats-new-dialog-414.png") });
  console.log("wrote", join(out, "whats-new-dialog-414.png"));
  await context.close();
}

for (const size of sizes) {
  const { context, page } = await newPhone(size);
  await page.goto(BASE + "/", { waitUntil: "networkidle" });
  await waitForShelf(page);
  await page.waitForTimeout(400);
  await shot(page, `shelf-today-${size.name}.png`);

  await page.locator(".pack-peek").screenshot({ path: join(out, `coming-monday-peek-${size.name}.png`) });
  console.log("wrote peek", size.name);
  await page.locator(".recap-slip").screenshot({ path: join(out, `monthly-recap-${size.name}.png`) });
  console.log("wrote recap", size.name);
  await page.locator(".memory-slip").screenshot({ path: join(out, `on-this-day-${size.name}.png`) });
  console.log("wrote on-this-day", size.name);

  await page.goto(BASE + "/kept/preview-cocoa", { waitUntil: "networkidle" });
  await page.waitForSelector("text=share this scrap", { timeout: 15_000 });
  await page.waitForTimeout(300);
  await shot(page, `scrap-share-and-filters-${size.name}.png`, { fullPage: true });

  await context.close();
}

// Fireside filters after the Dec 7 drop, unlocked
{
  const { context, page } = await newPhone({ width: 414, height: 736 });
  await page.goto(BASE + "/?previewNow=2026-12-07T15:00:00Z", { waitUntil: "networkidle" });
  await page.waitForSelector("text=coming Monday · snow day", { timeout: 20_000 });
  await page.waitForTimeout(300);
  await shot(page, "shelf-monday-dec7-414.png");

  const unlock = page.getByRole("button", { name: "try unlocked" });
  if (await unlock.count()) await unlock.click();
  await page.waitForTimeout(200);
  await page.goto(BASE + "/kept/preview-cocoa?previewNow=2026-12-07T15:00:00Z", {
    waitUntil: "networkidle",
  });
  await page.waitForSelector("text=photo look", { timeout: 15_000 });
  const firesideTab = page.getByRole("tab", { name: /fireside nest/ });
  if (await firesideTab.count()) await firesideTab.click();
  const warm = page.getByRole("option", { name: "warm glow" });
  await warm.click();
  await page.waitForTimeout(300);
  await shot(page, "filters-fireside-unlocked-414.png", { fullPage: true });

  const b64 = await page
    .evaluate(async () => {
      const { PREVIEW_DEMO_ENTRIES } = await import("/src/lib/memoir/preview-demo.ts");
      const { renderScrapCard } = await import("/src/lib/memoir/share-card.ts");
      const entry = PREVIEW_DEMO_ENTRIES.find((e) => e.id === "preview-cocoa");
      if (!entry) throw new Error("preview-cocoa missing from demo entries");
      const blob = await renderScrapCard(entry, {
        now: Date.parse("2026-12-07T15:00:00Z"),
        unlocked: true,
      });
      const buf = await blob.arrayBuffer();
      const bytes = new Uint8Array(buf);
      let s = "";
      for (const b of bytes) s += String.fromCharCode(b);
      return btoa(s);
    })
    .catch((err) => {
      console.error("share card eval failed", err);
      return null;
    });
  if (b64) {
    writeFileSync(join(out, "share-card-cocoa.png"), Buffer.from(b64, "base64"));
    console.log("wrote share-card-cocoa.png");
  }
  await context.close();
}

// snow day filters
{
  const { context, page } = await newPhone({ width: 414, height: 736 });
  await page.goto(BASE + "/kept/preview-cocoa?previewNow=2026-12-14T15:00:00Z", {
    waitUntil: "networkidle",
  });
  const unlock = page.getByRole("button", { name: "try unlocked" });
  if (await unlock.count()) await unlock.click();
  await page.waitForTimeout(200);
  const snowTab = page.getByRole("tab", { name: /snow day/ });
  if (await snowTab.count()) await snowTab.click();
  const frosty = page.getByRole("option", { name: "frosty blue" });
  if (await frosty.count()) await frosty.click();
  await page.waitForTimeout(300);
  await shot(page, "filters-snow-day-unlocked-414.png", { fullPage: true });
  await context.close();
}

// Labeled side-by-side of one photo in every fireside nest and snow day look
{
  const { context, page } = await newPhone({ width: 1200, height: 820 });
  await page.goto(BASE + "/kept/preview-cocoa?previewNow=2026-12-14T15:00:00Z", {
    waitUntil: "networkidle",
  });
  const ready = await page.evaluate(async () => {
    const { photoFiltersForPack } = await import("/src/lib/memoir/photo-filters.ts");
    const { PREVIEW_DEMO_ENTRIES } = await import("/src/lib/memoir/preview-demo.ts");
    const photo = PREVIEW_DEMO_ENTRIES.find((e) => e.id === "preview-cocoa")?.photo;
    const packs = [
      { title: "fireside nest", filters: photoFiltersForPack("fireside-nest") },
      { title: "snow day", filters: photoFiltersForPack("snow-day") },
    ];
    const swatch = (label, filter) => {
      const overlay = filter?.overlay
        ? `<span class="filtered-photo-overlay" style="background:${filter.overlay.color};opacity:${filter.overlay.opacity};mix-blend-mode:${filter.overlay.blend || "soft-light"}"></span>`
        : "";
      const vignette = filter?.vignette
        ? `<span class="filtered-photo-vignette" style="opacity:${filter.vignette}"></span>`
        : "";
      const css = filter?.css ? ` style="filter:${filter.css}"` : "";
      return `<figure class="cmp-swatch">
        <span class="filtered-photo">
          <img class="filtered-photo-img" src="${photo}" alt=""${css} />
          ${overlay}${vignette}
        </span>
        <figcaption>${label}</figcaption>
      </figure>`;
    };
    const rows = packs
      .map((pack) => {
        const cells = [swatch("original", null), ...pack.filters.map((f) => swatch(f.name, f))].join("");
        return `<section class="cmp-row"><h2>${pack.title}</h2><div class="cmp-grid">${cells}</div></section>`;
      })
      .join("");
    document.body.innerHTML = `<main class="cmp-sheet">
      <p class="cmp-kicker">pocket memoir photo looks</p>
      ${rows}
    </main>`;
    const style = document.createElement("style");
    style.textContent = `
      html, body { margin: 0; background: #f3ebe0; }
      .cmp-sheet { padding: 28px 32px 36px; font-family: "Nunito", "Trebuchet MS", sans-serif; color: #2c241c; }
      .cmp-kicker { margin: 0 0 8px; font-size: 13px; letter-spacing: 0.08em; text-transform: lowercase; color: #7a6a58; }
      .cmp-row h2 { margin: 16px 0 10px; font-size: 22px; font-weight: 700; text-transform: lowercase; }
      .cmp-grid { display: grid; grid-template-columns: repeat(4, 1fr); gap: 14px; }
      .cmp-swatch { margin: 0; }
      .cmp-swatch .filtered-photo { border-radius: 12px; aspect-ratio: 4 / 3; box-shadow: 0 6px 16px -10px rgb(40 24 16 / 0.45); background: #ddd; }
      .cmp-swatch img { width: 100%; height: 100%; object-fit: cover; display: block; }
      .cmp-swatch figcaption { margin-top: 8px; text-align: center; font-size: 14px; font-weight: 700; }
    `;
    document.head.appendChild(style);
    return Boolean(photo);
  });
  if (!ready) console.error("comparison photo missing");
  await page.waitForTimeout(400);
  await page.locator(".cmp-sheet").screenshot({ path: join(out, "filters-fireside-snow-comparison.png") });
  console.log("wrote", join(out, "filters-fireside-snow-comparison.png"));
  await context.close();
}

await browser.close();
console.log("done");
