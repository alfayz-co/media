/* خدمة التخزين المؤقت: تجعل التطبيق يفتح بسرعة وبدون إنترنت للملفات الثابتة فقط.
   طلبات قاعدة البيانات (Supabase) لا تُخزَّن أبداً حتى لا تبقى بيانات العملاء على الجهاز. */
var V = "alf-v22";
var CORE = ["gate.html", "gate.css", "gate.js", "auth.js", "logo.js", "track.js", "live.js", "mini.js", "sound.js", "inbox.html", "inbox.js", "inbox.css", "visitors.html", "visitors.js", "visitors.css", "client.html", "client.js", "client.css", "scenes.js", "logofx.css", "lib.js", "notify.js", "config.js", "i18n.js", "style.css", "projects.html", "projects.css", "projects.js", "vendor/html2canvas.min.js", "islamic.html", "islamic.js", "icons/icon-192.png", "assets/logo-mark.png"];
self.addEventListener("install", function (e) { e.waitUntil(caches.open(V).then(function (c) { return Promise.all(CORE.map(function (u) { return c.add(u).catch(function () {}); })); }).then(function () { return self.skipWaiting(); })); });
self.addEventListener("activate", function (e) { e.waitUntil(caches.keys().then(function (ks) { return Promise.all(ks.filter(function (k) { return k !== V; }).map(function (k) { return caches.delete(k); })); }).then(function () { return self.clients.claim(); })); });
self.addEventListener("fetch", function (e) {
  var r = e.request;
  if (r.method !== "GET") return;
  var u = new URL(r.url);
  if (u.origin !== location.origin) return;               // كل الطلبات الخارجية (Supabase وغيرها) تمر مباشرة
  e.respondWith(fetch(r).then(function (res) {            // الشبكة أولاً ليظهر آخر تحديث، والكاش عند انقطاع النت
    if (res && res.ok) { var cp = res.clone(); caches.open(V).then(function (c) { c.put(r, cp); }); }
    return res;
  }).catch(function () { return caches.match(r).then(function (m) { return m || caches.match("gate.html"); }); }));
});

// ===== إشعارات المحادثة والتطبيق مقفول (Web Push من دالة chat-push في Supabase) =====
self.addEventListener("push", function (e) {
  var d = {}; try { d = e.data ? e.data.json() : {}; } catch (x) { d = { body: e.data ? e.data.text() : "" }; }
  var title = d.title || "💬 رسالة جديدة", tid = String(d.thread || ""), oid = String(d.order || "");
  var url = /^\d{1,12}$/.test(oid) ? "inbox.html?o=" + oid : "inbox.html" + (/^[\w-]{8,60}$/.test(tid) ? "?t=" + encodeURIComponent(tid) : "");
  e.waitUntil(self.registration.showNotification(title, {
    body: String(d.body || "").slice(0, 200), tag: oid ? "order-" + oid : "chat-" + (tid || "x"), renotify: true, icon: "icons/icon-192.png", badge: "icons/icon-192.png",
    vibrate: [120, 60, 120], data: { url: url }
  }));
});
self.addEventListener("notificationclick", function (e) {
  e.notification.close();
  var u = (e.notification.data && e.notification.data.url) || "inbox.html";
  if (!/^inbox\.html(\?(t=[\w%-]+|o=\d{1,12}))?$/.test(u)) u = "inbox.html";
  var target = new URL(u, self.registration.scope).href;
  e.waitUntil(self.clients.matchAll({ type: "window", includeUncontrolled: true }).then(function (cs) {
    for (var i = 0; i < cs.length; i++) { if (cs[i].url.indexOf(self.registration.scope) === 0 && "navigate" in cs[i]) return cs[i].navigate(target).then(function (c) { return c && c.focus(); }); }
    return self.clients.openWindow(target);
  }));
});
