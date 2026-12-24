/* 12 days of gifts: claim sheet shared by recipe roller and pocket memoir. Needs window.GIFT_APP set first. */
(function () {
  var A = window.GIFT_APP; if (!A || window.__giftLoaded) return; window.__giftLoaded = 1;
  var API = A.api || "https://api.pocketmemoir.fun/gift";
  function dev() { try { var d = localStorage.getItem("gift-device"); if (!d) { d = (crypto.randomUUID ? crypto.randomUUID() : String(Math.random()).slice(2) + Date.now()).replace(/[^A-Za-z0-9-]/g, ""); localStorage.setItem("gift-device", d); } return d; } catch (e) { return ""; } }
  function post(p, body) {
    var c = new AbortController(), t = setTimeout(function () { c.abort(); }, 12000);
    return fetch(API + p, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body), signal: c.signal, cache: "no-store" })
      .then(function (r) { return r.json().catch(function () { return {}; }).then(function (j) { j.status = r.status; return j; }); })
      .finally(function () { clearTimeout(t); });
  }
  var css = ".gift-ov{position:fixed;inset:0;z-index:2147483000;background:rgba(30,24,16,.45);display:flex;align-items:flex-end;justify-content:center;padding:0;box-sizing:border-box}" +
    "@media (min-width:640px){.gift-ov{align-items:center;padding:16px}}" +
    ".gift-sh{width:100%;max-width:420px;max-height:92dvh;overflow:auto;background:" + A.paper + ";color:" + A.ink + ";border-radius:22px 22px 0 0;padding:22px 18px calc(18px + env(safe-area-inset-bottom));box-sizing:border-box;box-shadow:0 -6px 30px rgba(0,0,0,.18);font-family:" + A.body + ";position:relative}" +
    "@media (min-width:640px){.gift-sh{border-radius:22px}}" +
    ".gift-sh h3{font-family:" + A.display + ";font-size:24px;line-height:1.2;margin:0 34px 8px 0;font-weight:600}" +
    ".gift-sh p{margin:0 0 12px;font-size:15px;line-height:1.45;opacity:.9}" +
    ".gift-sh label{display:block;font-size:13px;font-weight:600;margin:10px 0 4px}" +
    ".gift-sh input{width:100%;box-sizing:border-box;height:46px;font-size:16px;padding:0 12px;border-radius:12px;border:1.5px solid " + A.line + ";background:#fffdf8;color:" + A.ink + "}" +
    ".gift-sh input.code{text-transform:uppercase;letter-spacing:.08em;font-weight:600}" +
    ".gift-go{display:block;width:100%;height:50px;margin-top:16px;border:0;border-radius:999px;background:" + A.accent + ";color:#fff;font-size:16px;font-weight:600;cursor:pointer;font-family:inherit}" +
    ".gift-go[disabled]{opacity:.6}" +
    ".gift-x{position:absolute;top:12px;right:12px;width:36px;height:36px;border-radius:50%;border:0;background:transparent;font-size:20px;color:inherit;cursor:pointer}" +
    ".gift-msg{min-height:20px;margin:10px 0 0;font-size:14px;line-height:1.4}.gift-msg.bad{color:#9a3b2a}" +
    ".gift-alt{display:block;margin:12px auto 0;background:none;border:0;color:inherit;opacity:.75;font-size:14px;text-decoration:underline;cursor:pointer;font-family:inherit}" +
    ".gift-fine{font-size:12px!important;opacity:.7!important;margin-top:12px!important}";
  function el(t, a, kids) { var e = document.createElement(t); for (var k in a || {}) { if (k === "text") e.textContent = a[k]; else e.setAttribute(k, a[k]); } (kids || []).forEach(function (c) { e.appendChild(c); }); return e; }
  var ov = null;
  function close() { if (ov) { ov.remove(); ov = null; document.removeEventListener("keydown", onKey); } }
  function onKey(e) { if (e.key === "Escape") close(); }
  function open(code, mode) {
    close();
    if (!document.getElementById("gift-css")) { var s = el("style", { id: "gift-css" }); s.textContent = css; document.head.appendChild(s); }
    var restore = mode === "restore";
    var x = el("button", { type: "button", "class": "gift-x", "aria-label": "close", text: "\u2715" });
    var h = el("h3", { id: "gift-h", text: restore ? A.copy.restoreTitle : A.copy.title });
    var p = el("p", { text: restore ? A.copy.restoreBody : A.copy.body });
    var codeIn = el("input", { "class": "code", id: "gift-code", autocomplete: "off", autocapitalize: "characters", spellcheck: "false", placeholder: A.copy.codePh, maxlength: "40" });
    codeIn.value = code || "";
    var mailIn = el("input", { id: "gift-mail", type: "email", inputmode: "email", autocomplete: "email", placeholder: A.copy.emailPh, maxlength: "200" });
    try { mailIn.value = localStorage.getItem("gift-email") || ""; } catch (e) {}
    var go = el("button", { type: "submit", "class": "gift-go", text: restore ? A.copy.restoreGo : A.copy.go });
    var msg = el("p", { "class": "gift-msg", role: "status", "aria-live": "polite" });
    var alt = el("button", { type: "button", "class": "gift-alt", text: restore ? A.copy.haveCode : A.copy.restoreLink });
    var kids = [x, h, p];
    if (!restore) kids.push(el("label", { "for": "gift-code", text: A.copy.codeLabel }), codeIn);
    kids.push(el("label", { "for": "gift-mail", text: A.copy.emailLabel }), mailIn, go, msg, alt, el("p", { "class": "gift-fine", text: A.copy.fine }));
    var form = el("form", { "class": "gift-sh", role: "dialog", "aria-modal": "true", "aria-labelledby": "gift-h", novalidate: "" }, kids);
    ov = el("div", { "class": "gift-ov" }, [form]);
    ov.addEventListener("click", function (e) { if (e.target === ov) close(); });
    x.onclick = close;
    alt.onclick = function () { open(codeIn.value, restore ? "claim" : "restore"); };
    form.onsubmit = function (e) {
      e.preventDefault();
      var em = mailIn.value.trim(), cd = codeIn.value.trim();
      if (!restore && !cd) { msg.className = "gift-msg bad"; msg.textContent = A.copy.needCode; codeIn.focus(); return; }
      if (!/^[^@\s]+@[^@\s]+\.[^@\s]{2,}$/.test(em)) { msg.className = "gift-msg bad"; msg.textContent = A.copy.needEmail; mailIn.focus(); return; }
      go.disabled = true; msg.className = "gift-msg"; msg.textContent = A.copy.checking;
      var req = restore ? post("/restore", { app: A.app, email: em }) : post("/claim", { app: A.app, code: cd, email: em, device: dev(), ref: location.hostname });
      req.then(function (j) {
        go.disabled = false;
        if (j && j.ok && j.token) {
          try { localStorage.setItem("gift-email", em); } catch (e) {}
          msg.textContent = j.already ? A.copy.already : A.copy.won;
          Promise.resolve(A.grant(j, em, restore || j.already)).then(function () { setTimeout(close, 900); });
        } else { msg.className = "gift-msg bad"; msg.textContent = (j && j.error) || A.copy.offline; }
      }).catch(function () { go.disabled = false; msg.className = "gift-msg bad"; msg.textContent = A.copy.offline; });
    };
    document.body.appendChild(ov);
    document.addEventListener("keydown", onKey);
    setTimeout(function () { (restore || code ? mailIn : codeIn).focus(); }, 60);
  }
  window.GIFT_OPEN = open;
  window.GIFT_RESTORE = function (email) {
    return post("/restore", { app: A.app, email: email }).then(function (j) {
      if (j && j.ok && j.token) { return Promise.resolve(A.grant(j, email, true)).then(function () { return true; }); }
      return false;
    }).catch(function () { return false; });
  };
  function boot() {
    try {
      var u = new URL(location.href), g = u.searchParams.get("gift");
      if (g) {
        u.searchParams.delete("gift"); history.replaceState(history.state, "", u.pathname + u.search + u.hash);
        if (A.hasGift && A.hasGift()) { if (A.toast) A.toast(A.copy.haveIt); }
        else setTimeout(function () { open(g.replace(/[^A-Za-z0-9-]/g, "").slice(0, 40)); }, 700);
      }
    } catch (e) {}
    if (A.recheck) A.recheck(API);
  }
  if (document.readyState === "complete") boot(); else window.addEventListener("load", boot);
})();
