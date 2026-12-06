/* nudge.js: gentle opt-in reminders + one-time review ask. Generated for pm. Safe to fail: everything is try/catch. */
(function () {
  "use strict";
  if (window.__nudgeLoaded) return;
  window.__nudgeLoaded = 1;
  if (/^\/(privacy|terms|delete-data)/.test(location.pathname)) return; /* never on legal pages */
  var C = {"app":"pm","pkg":"fun.pocketmemoir.app","twaKey":"pm.twaSession","api":"https://api.pocketmemoir.fun/push","sw":"/sw.js","legacyRateKey":null,"dialogSel":"[role=dialog],[role=alertdialog],[data-state=open][role=dialog]","delayMs":10000,"bg":"#fff3df","ink":"#3b2a2a","accent":"#9b2d4a","font":"'Patrick Hand',system-ui,-apple-system,sans-serif","play":"https://play.google.com/store/apps/details?id=fun.pocketmemoir.app","market":"market://details?id=fun.pocketmemoir.app","push":{"title":"want a gentle reminder? ✿","body":"if it has been a week, we can send one little nudge to save a moment. just one, never spam.","yes":"yes please","no":"not now"},"review":{"title":"enjoying pocket memoir?","body":"if your scrapbook is making you smile, a quick rating on google play helps so much. thank you!","yes":"rate on google play","later":"later","no":"no thanks"}};
  var DAY = 86400000;
  var LS = null, SS = null;
  try { LS = window.localStorage; SS = window.sessionStorage; } catch (e) { return; }
  function g(k) { try { return LS.getItem(k); } catch (e) { return null; } }
  function s(k, v) { try { LS.setItem(k, v); } catch (e) {} }
  function sg(k) { try { return SS.getItem(k); } catch (e) { return null; } }
  function ss(k, v) { try { SS.setItem(k, v); } catch (e) {} }

  /* ---------- state ---------- */
  var SK = "nudge.v1." + C.app;
  var now = Date.now();
  var st;
  try { st = JSON.parse(g(SK) || "null"); } catch (e) { st = null; }
  if (!st || typeof st !== "object") st = {};
  st.opens = st.opens || 0; st.last = st.last || 0;
  st.push = st.push || { shown: 0, n: 0, at: 0 };
  st.rev = st.rev || { s: "none", at: 0, opensAt: 0, n: 0 };
  /* an "open" is a visit that starts 30+ minutes after the last one */
  if (now - st.last > 30 * 60000) st.opens++;
  st.last = now;

  /* ---------- Play app (TWA) detection ---------- */
  function isTwa() {
    try {
      if (sg("nudge.twa") === "1" || sg(C.twaKey) === "1") return true;
      var r = document.referrer || "", q = new URLSearchParams(location.search).get("src");
      if (r.indexOf("android-app://" + C.pkg) === 0 || q === "twa") { ss("nudge.twa", "1"); return true; }
    } catch (e) {}
    return false;
  }
  var twa = isTwa();

  /* ---------- legacy in-app rate prompt (recipe roller only): hand its job to the 3rd open rule ---------- */
  if (C.legacyRateKey) {
    var lk = g(C.legacyRateKey);
    if (lk === "rated" && st.rev.s !== "rated") st.rev.s = "rated";
    if (lk === "dismissed" && st.rev.s === "none" && !st.rev.legacy) st.rev = { s: "later", at: now, opensAt: st.opens, n: 1, legacy: 1 };
    if (!lk) s(C.legacyRateKey, "nudge-managed"); /* any value stops the old after-first-roll popup */
    else if (lk === "dismissed") s(C.legacyRateKey, "nudge-managed");
  }
  function save() { s(SK, JSON.stringify(st)); }
  save();

  /* ---------- push plumbing ---------- */
  var supported = "serviceWorker" in navigator && "PushManager" in window && "Notification" in window;
  function b64(u) {
    var p = "=".repeat((4 - (u.length % 4)) % 4), b = (u + p).replace(/-/g, "+").replace(/_/g, "/"), r = atob(b), o = new Uint8Array(r.length);
    for (var i = 0; i < r.length; i++) o[i] = r.charCodeAt(i);
    return o;
  }
  function api(path, body) {
    return fetch(C.api + path, body ? { method: "POST", body: JSON.stringify(body), keepalive: true, headers: { "content-type": "text/plain" } } : { cache: "no-store" });
  }
  function getReg() {
    var ready = navigator.serviceWorker.register(C.sw, { scope: "/" }).then(function () { return navigator.serviceWorker.ready; });
    var to = new Promise(function (_, rej) { setTimeout(function () { rej(new Error("sw timeout")); }, 10000); });
    return Promise.race([ready, to]);
  }
  function subscribe(reg) {
    return reg.pushManager.getSubscription().then(function (sub) {
      if (sub) return sub;
      return api("/key").then(function (r) { return r.json(); }).then(function (k) {
        return reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: b64(k.key) });
      });
    });
  }
  function sendSub(sub) { return api("/subscribe", { subscription: sub.toJSON() }); }
  /* tell the server we are here (resets the 7 day clock); re-register if it forgot us */
  function ping(force) {
    if (!supported || Notification.permission !== "granted") return;
    var lp = Number(g("nudge.ping." + C.app) || 0);
    if (!force && now - lp < 20 * 60000 && Date.now() - lp < 20 * 60000) return;
    s("nudge.ping." + C.app, String(Date.now()));
    getReg().then(subscribe).then(function (sub) {
      return api("/seen", { endpoint: sub.endpoint }).then(function (r) { if (r.status === 404) return sendSub(sub); });
    }).catch(function () {});
  }
  ping(false);
  document.addEventListener("visibilitychange", function () { if (document.visibilityState === "visible") { now = Date.now(); st.last = now; save(); ping(false); } });

  /* ---------- tiny UI ---------- */
  var cardUp = false;
  function css() {
    if (document.getElementById("nudge-css")) return;
    var el = document.createElement("style"); el.id = "nudge-css";
    el.textContent =
      "#nudge-card{position:fixed;left:12px;right:12px;bottom:calc(12px + env(safe-area-inset-bottom,0px));z-index:2147483000;max-width:420px;margin:0 auto;box-sizing:border-box;padding:14px 16px;border-radius:18px;background:" + C.bg + ";color:" + C.ink + ";border:2px solid " + C.accent + ";box-shadow:0 8px 28px rgba(0,0,0,.22);font:15px/1.4 " + C.font + ";animation:nudgeUp .3s ease-out}" +
      "#nudge-card h2{margin:0 0 4px;font:600 17px/1.25 " + C.font + "}#nudge-card p{margin:0 0 12px}" +
      "#nudge-card .nrow{display:flex;gap:8px;flex-wrap:wrap}" +
      "#nudge-card button{font:600 14px/1 " + C.font + ";padding:11px 16px;border-radius:999px;border:2px solid " + C.accent + ";background:transparent;color:" + C.accent + ";cursor:pointer;min-height:40px}" +
      "#nudge-card button.go{background:" + C.accent + ";color:#fff}" +
      "@keyframes nudgeUp{from{transform:translateY(24px);opacity:0}to{transform:none;opacity:1}}" +
      "@media (prefers-reduced-motion:reduce){#nudge-card{animation:none}}";
    document.head.appendChild(el);
  }
  function card(title, body, buttons) {
    css();
    var d = document.createElement("div"); d.id = "nudge-card"; d.setAttribute("role", "region"); d.setAttribute("aria-label", title);
    var h = document.createElement("h2"); h.textContent = title;
    var p = document.createElement("p"); p.textContent = body;
    var row = document.createElement("div"); row.className = "nrow";
    buttons.forEach(function (b) {
      var x = document.createElement("button"); x.type = "button"; x.textContent = b.t; if (b.go) x.className = "go";
      x.addEventListener("click", function () { close(); b.fn(); }); row.appendChild(x);
    });
    d.appendChild(h); d.appendChild(p); d.appendChild(row); document.body.appendChild(d); cardUp = true;
  }
  function close() { var d = document.getElementById("nudge-card"); if (d) d.remove(); cardUp = false; }

  /* ---------- push soft prompt ---------- */
  function pushEligible() {
    var p = st.push;
    if (!supported || Notification.permission !== "default") return false;
    if (st.opens < 2) return false;                      /* only after they have used the app once already */
    if (p.n >= 2 || p.shown >= 4) return false;          /* two "not now" taps, or ignored 4 times: never again */
    if (p.at && now - p.at < 14 * DAY) return false;     /* quiet for 2 weeks after each showing */
    return true;
  }
  function askPush() {
    st.push.shown++; st.push.at = Date.now(); save();
    card(C.push.title, C.push.body, [
      { t: C.push.yes, go: 1, fn: function () {
          Notification.requestPermission().then(function (perm) {
            if (perm === "granted") { return getReg().then(subscribe).then(sendSub).then(function () { s("nudge.ping." + C.app, String(Date.now())); }); }
            st.push.n = 2; save(); /* browser said no: never ask again */
          }).catch(function () {});
        } },
      { t: C.push.no, fn: function () { st.push.n++; save(); } }
    ]);
  }

  /* ---------- review ask (Play app only, 3rd open) ---------- */
  function reviewEligible() {
    var r = st.rev;
    if (!twa || st.opens < 3) return false;
    if (r.s === "none") return true;
    if (r.s === "later") return r.n < 2 && now - r.at >= 45 * DAY && st.opens - r.opensAt >= 3;
    return false; /* rated or no thanks: never */
  }
  function openPlay() {
    try {
      location.href = C.market;
      setTimeout(function () { if (document.visibilityState === "visible" && document.hasFocus()) location.href = C.play; }, 1600);
    } catch (e) { location.href = C.play; }
  }
  function askReview() {
    card(C.review.title, C.review.body, [
      { t: C.review.yes, go: 1, fn: function () { st.rev.s = "rated"; if (C.legacyRateKey) s(C.legacyRateKey, "rated"); save(); openPlay(); } },
      { t: C.review.later, fn: function () { st.rev = { s: "later", at: Date.now(), opensAt: st.opens, n: (st.rev.n || 0) + 1 }; if (st.rev.n >= 2) st.rev.s = "no"; save(); } },
      { t: C.review.no, fn: function () { st.rev.s = "no"; save(); } }
    ]);
  }

  /* ---------- scheduler: at most ONE prompt per visit, only when it is quiet ---------- */
  var interacted = false;
  ["pointerdown", "keydown", "touchstart"].forEach(function (ev) { window.addEventListener(ev, function () { interacted = true; }, { passive: true, once: true }); });
  function dialogOpen() { try { return !!document.querySelector(C.dialogSel); } catch (e) { return false; } }
  var tries = 0;
  function tick() {
    if (sg("nudge.shown") === "1" || cardUp) return;
    if (document.visibilityState !== "visible") { setTimeout(tick, 5000); return; }
    var want = pushEligible() ? "push" : (reviewEligible() ? "review" : null);
    if (!want) return;
    if (!interacted || dialogOpen()) { if (++tries < 30) setTimeout(tick, 4000); return; }
    ss("nudge.shown", "1");
    if (want === "push") askPush(); else askReview();
  }
  setTimeout(tick, C.delayMs);
})();
