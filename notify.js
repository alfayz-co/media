/* إشعارات المحادثة المباشرة لصاحب الموقع (البوابة، المشاريع، المحادثات، الزوار، لوحة الإدارة):
   1) والصفحة مفتوحة: شريط فوق فيه اسم الزائر ورسالته + صوت + اهتزاز، والضغط عليه يفتح المحادثة.
   2) والتطبيق مقفول: Web Push عن طريق دالة chat-push في Supabase (لو المتصفح بيدعمها وانت سمحت بالإشعارات). */
(function () {
  "use strict";
  if (!window.AUTH || !window.CONFIG) return;
  var C = window.CONFIG, FN = (C.supabaseUrl || "").replace(/\/+$/, "") + "/functions/v1/chat-push";
  var ON_INBOX = /inbox\.html$/.test(location.pathname);
  var KEY_SEEN = "alf_ntf_seen", KEY_ASK = "alf_ntf_ask";
  function el(t, c, x) { var e = document.createElement(t); if (c) e.className = c; if (x != null) e.textContent = x; return e; }
  function seen() { try { return JSON.parse(localStorage.getItem(KEY_SEEN) || "{}"); } catch (e) { return {}; } }
  function setSeen(o) { try { localStorage.setItem(KEY_SEEN, JSON.stringify(o)); } catch (e) {} }

  // ---- الصوت: نغمتين واضحتين (يحتاج لمسة واحدة على الصفحة بعد فتحها، قاعدة في كل المتصفحات) ----
  var actx = null;
  function unlock() { try { if (!actx) actx = new (window.AudioContext || window.webkitAudioContext)(); if (actx.state === "suspended") actx.resume(); } catch (e) {} }
  ["pointerdown", "keydown", "touchstart"].forEach(function (ev) { document.addEventListener(ev, unlock, { passive: true }); });
  function chime() {
    try {
      unlock(); if (!actx) return;
      [[880, 0], [1320, .16], [1760, .32]].forEach(function (n) {
        var o = actx.createOscillator(), g = actx.createGain(), t = actx.currentTime + n[1];
        o.type = "sine"; o.frequency.value = n[0]; o.connect(g); g.connect(actx.destination);
        g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(0.18, t + 0.02); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.35);
        o.start(t); o.stop(t + 0.4);
      });
    } catch (e) {}
    try { if (navigator.vibrate) navigator.vibrate([120, 60, 120]); } catch (e) {}
  }

  // ---- الشريط اللي بيظهر فوق ----
  var box = null;
  function toast(t) {
    if (!box) { box = el("div", "ntf-box"); box.setAttribute("aria-live", "polite"); document.body.appendChild(box); }
    var a = el("a", "ntf" + (t.order ? " ntf-o" : "")); a.href = t.order ? "inbox.html?o=" + encodeURIComponent(t.order) : "inbox.html?t=" + encodeURIComponent(t.id);
    a.appendChild(el("span", "ntf-av", t.order ? "📥" : (t.name || "؟").charAt(0)));
    var tx = el("span", "ntf-tx"); tx.appendChild(el("b", "", (t.order ? "📥 طلب جديد من " : "💬 رسالة جديدة من ") + (t.name || "زائر"))); tx.appendChild(el("small", "", t.last_msg || "")); a.appendChild(tx);
    var x = el("button", "ntf-x", "✕"); x.type = "button"; x.setAttribute("aria-label", "إغلاق");
    x.addEventListener("click", function (e) { e.preventDefault(); e.stopPropagation(); a.remove(); });
    a.appendChild(x);
    if (ON_INBOX && !t.order && window.ALF_INBOX_OPEN) a.addEventListener("click", function (e) { e.preventDefault(); a.remove(); window.ALF_INBOX_OPEN(t); });
    if (ON_INBOX && t.order && window.ALF_INBOX_ORDER) a.addEventListener("click", function (e) { e.preventDefault(); a.remove(); window.ALF_INBOX_ORDER(t.order); });
    var key = t.order ? "o" + t.order : t.id;
    [].forEach.call(box.querySelectorAll('[data-t="' + key + '"]'), function (n) { n.remove(); });
    a.dataset.t = key; box.insertBefore(a, box.firstChild);
    while (box.children.length > 3) box.lastChild.remove();
    setTimeout(function () { a.classList.add("out"); setTimeout(function () { a.remove(); }, 400); }, 15000);
  }
  // إشعار النظام والصفحة مفتوحة في الخلفية (لو مسموح)
  function sysNote(t) {
    if (!("Notification" in window) || Notification.permission !== "granted" || !document.hidden || !navigator.serviceWorker) return;
    navigator.serviceWorker.ready.then(function (r) {
      r.showNotification((t.order ? "📥 طلب جديد من " : "💬 رسالة جديدة من ") + (t.name || "زائر"), { body: t.last_msg || "", tag: "chat-" + t.id, renotify: true, icon: "icons/icon-192.png", badge: "icons/icon-192.png", data: { url: t.order ? "inbox.html?o=" + encodeURIComponent(t.order) : "inbox.html?t=" + encodeURIComponent(t.id) } });
    }).catch(function () {});
  }

  // ---- متابعة الرسائل الجديدة كل 8 ثواني ----
  var first = true;
  function poll() {
    AUTH.api("/rest/v1/chat_threads?select=id,name,last_msg,last_at,unread&unread=gt.0&order=last_at.desc&limit=20").then(function (rows) {
      var s = seen(), now = {}, fresh = [];
      (Array.isArray(rows) ? rows : []).forEach(function (t) {
        var sig = t.last_at + "|" + t.unread; now[t.id] = sig;
        if (!first && s[t.id] !== sig && !(ON_INBOX && window.ALF_INBOX_CUR === t.id)) fresh.push(t);
      });
      if (first) { Object.keys(s).forEach(function (k) { if (!now[k]) delete s[k]; }); }
      Object.keys(now).forEach(function (k) { s[k] = now[k]; }); setSeen(s);
      if (fresh.length) { fresh.reverse().forEach(function (t) { toast(t); sysNote(t); }); chime(); }
      first = false;
    }).catch(function () {});
  }

  // ---- الطلبات الجديدة (باقة أو خدمة من الموقع) ----
  var KEY_OS = "alf_ord_seen", ofirst = true, CURS = { SAR: "ر.س", EGP: "ج.م", USD: "$" };
  function pollOrders() {
    AUTH.api("/rest/v1/orders?select=id,name,title,total,price,currency&seen=is.false&order=id.desc&limit=10").then(function (rows) {
      var s = {}; try { s = JSON.parse(localStorage.getItem(KEY_OS) || "{}"); } catch (e) {}
      var fresh = (Array.isArray(rows) ? rows : []).filter(function (o) { return !s[o.id]; });
      fresh.forEach(function (o) { s[o.id] = 1; });
      try { localStorage.setItem(KEY_OS, JSON.stringify(s)); } catch (e) {}
      if (ofirst) { ofirst = false; return; }
      if (!fresh.length) return;
      fresh.reverse().forEach(function (o) {
        var v = o.total != null ? o.total : o.price, t = { id: "o" + o.id, order: o.id, name: o.name, last_msg: (o.title || "") + (v != null ? " · " + Number(v).toLocaleString("en-US") + " " + (CURS[o.currency] || o.currency) : "") };
        toast(t); sysNote(t);
      });
      chime();
    }).catch(function () {});
  }

  // ---- Web Push (التطبيق مقفول) ----
  function b64u(s) { var p = "=".repeat((4 - s.length % 4) % 4), b = atob((s + p).replace(/-/g, "+").replace(/_/g, "/")), a = new Uint8Array(b.length); for (var i = 0; i < b.length; i++) a[i] = b.charCodeAt(i); return a; }
  function sameKey(a, b) { a = new Uint8Array(a); if (a.length !== b.length) return false; for (var i = 0; i < a.length; i++) if (a[i] !== b[i]) return false; return true; }
  function pushOK() { return "serviceWorker" in navigator && "PushManager" in window && "Notification" in window; }
  function saveSub(sub) {
    var j = sub.toJSON();
    return AUTH.api("/rest/v1/push_subs?on_conflict=endpoint", { method: "POST", json: { endpoint: j.endpoint, p256dh: j.keys.p256dh, auth: j.keys.auth, ua: navigator.userAgent.slice(0, 160) }, prefer: "resolution=merge-duplicates,return=minimal" });
  }
  function subscribe() {
    return navigator.serviceWorker.register("sw.js").then(function () { return navigator.serviceWorker.ready; }).then(function (reg) {
      return fetch(FN + "?key=1").then(function (r) { if (!r.ok) throw new Error("fn"); return r.json(); }).then(function (j) {
        if (!j.key) throw new Error("fn");
        var key = b64u(j.key);
        return reg.pushManager.getSubscription().then(function (old) {
          // لو المفتاح اتغير (أول تشغيل للإشعارات)، نلغي الاشتراك القديم ونشترك من جديد
          if (old && old.options && old.options.applicationServerKey && !sameKey(old.options.applicationServerKey, key)) return old.unsubscribe().then(function () { return null; });
          return old;
        }).then(function (old) { return old || reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: key }); });
      });
    }).then(saveSub);
  }
  // تطبيق الأندرويد (APK) والآيفون من غير «إضافة للشاشة الرئيسية» مايقدروش يستقبلوا إشعار والتطبيق مقفول،
  // فبنوضح مرة كل أسبوع الطريقة اللي تشتغل على الجهاز ده
  var UA = navigator.userAgent || "", isApk = !!window.Capacitor || /; wv\)/.test(UA), isIOS = /iPhone|iPad|iPod/.test(UA) || (/Macintosh/.test(UA) && navigator.maxTouchPoints > 1);
  var standalone = (window.matchMedia && matchMedia("(display-mode: standalone)").matches) || navigator.standalone === true;
  function noPushHere() { return isApk || (isIOS && !standalone) || !pushOK(); }
  function hintCard() {
    var msg = "";
    if (isApk) msg = "التطبيق ده بيوصلك الإشعار وهو مفتوح بس. عشان يوصلك والتطبيق مقفول: انسخ الرابط وافتحه في Chrome على الجوال، وادخل بحسابك، واضغط «سماح» لما يسألك عن الإشعارات.";
    else if (isIOS && !standalone) msg = "على الآيفون: من Safari اضغط زرار المشاركة ⬆️ ثم «إضافة إلى الشاشة الرئيسية»، وافتح الموقع من الأيقونة الجديدة وادخل بحسابك، واضغط «سماح» للإشعارات.";
    if (!msg) return;
    var st = ""; try { st = localStorage.getItem("alf_ntf_hint") || ""; } catch (e) {}
    if (st && Date.now() - +st < 7 * 864e5) return;
    var c = el("div", "ntf-ask ntf-hint"), t = el("div", "ntf-tx");
    t.appendChild(el("b", "", "🔔 إشعارات الجوال والتطبيق مقفول")); t.appendChild(el("small", "", msg));
    var no = el("button", "ntf-no", "تمام"); no.type = "button";
    var b = el("div", "ntf-b");
    if (isApk) {
      var link = new URL("gate.html", location.href).href, cp = el("button", "btn small", "نسخ الرابط"); cp.type = "button";
      cp.addEventListener("click", function () {
        var done = function () { cp.textContent = "اتنسخ ✓"; };
        try { navigator.clipboard.writeText(link).then(done, function () { prompt("انسخ الرابط:", link); }); } catch (e) { prompt("انسخ الرابط:", link); }
      });
      b.appendChild(cp);
    }
    b.appendChild(no); c.appendChild(t); c.appendChild(b);
    no.addEventListener("click", function () { try { localStorage.setItem("alf_ntf_hint", String(Date.now())); } catch (e) {} c.remove(); });
    document.body.appendChild(c);
  }
  function askCard() {
    if (noPushHere()) { hintCard(); return; }
    if (Notification.permission === "denied") return;
    if (Notification.permission === "granted") { subscribe().catch(function () {}); return; } // تجديد الاشتراك بهدوء
    var st = ""; try { st = localStorage.getItem(KEY_ASK) || ""; } catch (e) {}
    if (st && Date.now() - +st < 3 * 864e5) return; // "مش دلوقتي" تفضل 3 أيام
    var c = el("div", "ntf-ask"), t = el("div", "ntf-tx");
    t.appendChild(el("b", "", "🔔 تسمح بالإشعارات؟")); t.appendChild(el("small", "", "عشان توصلك رسائل المحادثة والطلبات الجديدة على الجوال حتى والتطبيق مقفول."));
    var ok = el("button", "btn small", "سماح"), no = el("button", "ntf-no", "مش دلوقتي"); ok.type = no.type = "button";
    var m = el("small", "ntf-m");
    c.appendChild(t); var b = el("div", "ntf-b"); b.appendChild(ok); b.appendChild(no); c.appendChild(b); c.appendChild(m);
    no.addEventListener("click", function () { try { localStorage.setItem(KEY_ASK, String(Date.now())); } catch (e) {} c.remove(); });
    ok.addEventListener("click", function () {
      unlock(); ok.disabled = true; m.textContent = "لحظة...";
      Notification.requestPermission().then(function (p) {
        if (p !== "granted") { m.textContent = "الإشعارات اتقفلت. تقدر تشغلها من إعدادات المتصفح للموقع."; ok.disabled = false; return; }
        return subscribe().then(function () { m.textContent = "تمام، الإشعارات اشتغلت ✓"; setTimeout(function () { c.remove(); }, 1800); })
          .catch(function () { m.textContent = "الإشعارات اتسمحت، وهتشتغل والتطبيق مقفول أول ما خطوة Supabase تخلص. والتطبيق مفتوح شغالة دلوقتي."; setTimeout(function () { c.remove(); }, 6000); });
      });
    });
    document.body.appendChild(c);
  }

  var started = false;
  function start() {
    if (started) return;
    AUTH.ready().then(function (ok) {
      if (!ok || started) return; started = true;
      poll(); setInterval(poll, 8000); pollOrders(); setInterval(pollOrders, 10000);
      document.addEventListener("visibilitychange", function () { if (!document.hidden) { poll(); pollOrders(); } });
      setTimeout(askCard, 2500);
    });
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", function () { setTimeout(start, 1200); });
  else setTimeout(start, 1200);
  document.addEventListener("alf-login", function () { setTimeout(start, 300); }, { once: true });
})();
