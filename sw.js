/* خدمة التخزين المؤقت: تجعل التطبيق يفتح بسرعة وبدون إنترنت للملفات الثابتة فقط.
   طلبات قاعدة البيانات (Supabase) لا تُخزَّن أبداً حتى لا تبقى بيانات العملاء على الجهاز. */
var V = "alf-v4";
var CORE = ["gate.html", "gate.css", "gate.js", "auth.js", "logo.js", "track.js", "live.js", "inbox.html", "inbox.js", "inbox.css", "visitors.html", "visitors.js", "visitors.css", "client.html", "client.js", "client.css", "scenes.js", "logofx.css", "lib.js", "config.js", "style.css", "projects.html", "projects.css", "projects.js", "vendor/html2canvas.min.js", "islamic.html", "islamic.js", "icons/icon-192.png", "assets/logo-mark.png"];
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
