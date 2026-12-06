/* pocket memoir service worker (pm-push-v1-gira). Push only: it caches nothing and never touches page loads. */
self.addEventListener("install", () => self.skipWaiting());
self.addEventListener("activate", (e) => e.waitUntil(self.clients.claim()));

/* ---- nudge push (opt-in reminders). Added with the 7 day inactivity nudge. ---- */
self.addEventListener("push", (e) => {
  let d = {};
  try { d = e.data ? e.data.json() : {}; } catch (x) {}
  e.waitUntil(self.registration.showNotification(d.title || "pocket memoir", {
    body: d.body || "got a little moment to save? your scrapbook is waiting",
    icon: d.icon || "/icons/icon-192.png",
    tag: d.tag || "pm-nudge",
    data: { url: d.url || "/" },
  }));
});
self.addEventListener("notificationclick", (e) => {
  e.notification.close();
  const url = new URL((e.notification.data && e.notification.data.url) || "/", self.location.origin).href;
  e.waitUntil(self.clients.matchAll({ type: "window", includeUncontrolled: true }).then((list) => {
    for (const c of list) {
      if (c.url.indexOf(self.location.origin) === 0 && "focus" in c) {
        return c.focus().then((w) => { try { if (w && w.navigate) return w.navigate(url); } catch (x) {} return w; });
      }
    }
    return self.clients.openWindow(url);
  }));
});
self.addEventListener("pushsubscriptionchange", (e) => {
  const API = "https://api.pocketmemoir.fun/push";
  const b64 = (u) => { const p = "=".repeat((4 - (u.length % 4)) % 4), r = atob((u + p).replace(/-/g, "+").replace(/_/g, "/")), o = new Uint8Array(r.length); for (let i = 0; i < r.length; i++) o[i] = r.charCodeAt(i); return o; };
  e.waitUntil(fetch(API + "/key").then((r) => r.json()).then((k) => self.registration.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: b64(k.key) }))
    .then((sub) => fetch(API + "/subscribe", { method: "POST", headers: { "content-type": "text/plain" }, body: JSON.stringify({ subscription: sub.toJSON() }) })).catch(() => {}));
});
