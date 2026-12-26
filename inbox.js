/* «المحادثات والطلبات»: المحادثات المباشرة مع زوار الموقع + الطلبات (باقات وخدمات) وتأكيد التعاقد على واتساب */
(function () {
  "use strict";
  var $app = document.getElementById("app"), timer = null, lastMax = 0, first = true, TAB = "c", WIDE = matchMedia("(min-width: 980px)");
  var C = window.CONFIG || {}, ORD = [], THR = [], selOrder = null, selThread = null;
  function h(t, a) { var e = document.createElement(t); a = a || {}; Object.keys(a).forEach(function (k) { if (k === "text") e.textContent = a[k]; else if (k === "onclick") e.addEventListener("click", a[k]); else if (a[k] != null) e.setAttribute(k, a[k]); }); for (var i = 2; i < arguments.length; i++) { var c = arguments[i]; if (c) e.appendChild(typeof c === "string" ? document.createTextNode(c) : c); } return e; }
  function clear(n) { while (n.firstChild) n.removeChild(n.firstChild); }
  function ago(d) { var s = (Date.now() - new Date(d)) / 1000; if (s < 60) return "الآن"; if (s < 3600) return Math.floor(s / 60) + " د"; if (s < 86400) return Math.floor(s / 3600) + " س"; return Math.floor(s / 86400) + " يوم"; }
  function day(d) { try { return new Date(d).toLocaleDateString("ar-SA-u-ca-gregory-nu-latn", { day: "numeric", month: "long" }); } catch (e) { return ""; } }
  function tm(d) { try { return new Date(d).toLocaleTimeString("ar-SA-u-nu-latn", { hour: "numeric", minute: "2-digit" }); } catch (e) { return ""; } }
  function beep() { try { var a = new (window.AudioContext || window.webkitAudioContext)(), o = a.createOscillator(), g = a.createGain(); o.connect(g); g.connect(a.destination); o.frequency.value = 880; g.gain.value = .08; o.start(); setTimeout(function () { o.stop(); a.close(); }, 180); } catch (e) {} }
  var CUR = { SAR: "ر.س", EGP: "ج.م", AED: "د.إ", KWD: "د.ك", QAR: "ر.ق", BHD: "د.ب", OMR: "ر.ع", JOD: "د.أ", USD: "$" };
  function money(v, c) { if (v == null || v === "") return "يتحدد في المحادثة"; var n = Number(v); return n.toLocaleString("en-US", { maximumFractionDigits: 2 }) + " " + (CUR[c] || c || "ر.س"); }
  function tot(o) { var t = o.total != null ? Number(o.total) : (o.price != null ? Number(o.price) : null); return t; }
  function intl(ph) { var d = String(ph || "").replace(/[^\d]/g, ""); if (/^0\d{9}$/.test(d)) d = "966" + d.slice(1); else if (/^01\d{9}$/.test(d)) d = "20" + d.slice(1); else if (/^00/.test(d)) d = d.slice(2); return d; }
  function months(m) { m = +m || 1; return m === 1 ? "شهر واحد" : m === 2 ? "شهرين" : m <= 10 ? m + " شهور" : m + " شهر"; }
  var ST = { "new": ["n", "🟠 جديد"], contracted: ["c", "✅ تم التعاقد"], rejected: ["x", "⛔ مرفوض"] };
  function top(title, back) {
    return h("div", { class: "tb" }, back ? h("button", { class: "ib", type: "button", text: "›", onclick: back, "aria-label": "رجوع" }) : h("a", { class: "ib", href: "gate.html", text: "›", "aria-label": "البوابة" }), h("h1", { text: title }), h("a", { class: "ib", href: "gate.html", text: "🏠", "aria-label": "البوابة" }));
  }
  function api(p, o) { return AUTH.api(p, o); }
  function patchOrder(o, j) { return api("/rest/v1/orders?id=eq." + o.id, { method: "PATCH", json: j, prefer: "return=representation" }).then(function (r) { if (r && r[0]) Object.assign(o, r[0]); return o; }); }
  function stopTimer() { clearInterval(timer); timer = null; }
  function sheet(title, sub, body, acts) {
    var bg = h("div", { class: "ish-bg" }), s = h("div", { class: "ish", role: "dialog", "aria-modal": "true" });
    function close() { bg.remove(); s.remove(); }
    bg.addEventListener("click", close);
    s.appendChild(h("div", { class: "ish-grip" })); s.appendChild(h("h3", { text: title })); if (sub) s.appendChild(h("p", { class: "ish-sub", text: sub }));
    s.appendChild(body); acts.forEach(function (a) { s.appendChild(a); }); s.appendChild(h("button", { class: "btn ghost block", type: "button", text: "إلغاء", onclick: close }));
    document.body.appendChild(bg); document.body.appendChild(s);
    return close;
  }

  // ---------- رسالة واتساب ----------
  function waText(o, updated) {
    var nm = String(o.name || "").split(/\s+/)[0] || "";
    var L = ["أهلاً " + nm + " 👋", updated ? "تم تحديث تعاقدك معنا:" : "تم تأكيد تعاقدك معنا على:"];
    L.push("📦 " + o.title + (o.kind === "package" ? " (" + months(o.months) + ")" : "") + (o.price != null ? ": " + money(o.price, o.currency) : ""));
    if (o.lines && !updated) L.push("📝 " + o.lines);
    (o.items || []).forEach(function (it) { L.push("➕ " + it.title + (it.price != null ? ": " + money(it.price, o.currency) : "")); });
    var t = tot(o); if (t != null) L.push("💰 " + (updated ? "الإجمالي الجديد: " : "الإجمالي: ") + money(t, o.currency));
    L.push("هنتواصل معاك لترتيب البداية. شكراً لثقتك 🌟"); L.push("الفايز");
    return L.join("\n");
  }
  function waSheet(o, updated, done) {
    var ta = h("textarea", { class: "ish-ta" }); ta.value = waText(o, updated);
    var ph = intl(o.phone);
    var go = h("button", { class: "btn block wa-go", type: "button", text: updated ? "📲 ابعت التعاقد المحدّث على واتساب" : "📲 أكّد وافتح واتساب" });
    var body = h("div", {}, ta, h("p", { class: "ish-sub", text: ph ? "واتساب هيفتح على محادثة العميل والرسالة مكتوبة جاهزة، وإنت تضغط إرسال." : "رقم العميل مش واضح، فمش هينفع يفتح واتساب على محادثته." }));
    var close = sheet(updated ? "📲 ابعت التعاقد المحدّث لـ " + o.name : "✅ تأكيد التعاقد مع " + o.name, "الرسالة دي هتتبعت على واتساب لرقم " + (o.phone || "—") + "، وتقدر تعدّل فيها قبل ما تبعت.", body, [go]);
    go.addEventListener("click", function () {
      var txt = ta.value.trim(); go.disabled = true;
      var j = { wa_sent_at: new Date().toISOString(), seen: true };
      if (!updated) { j.status = "contracted"; j.confirmed_at = new Date().toISOString(); }
      // نفتح واتساب الأول (لازم يكون جوه الضغطة نفسها عشان المتصفح مايمنعهوش)
      if (ph) window.open("https://wa.me/" + ph + "?text=" + encodeURIComponent(txt), "_blank", "noopener");
      patchOrder(o, j).then(function () { close(); done && done(); }).catch(function (e) { go.disabled = false; alert(e.message); });
    });
  }
  function addSheet(o, done) {
    var P = C.pkgs || {}, vid = +P.vid || 100, post = +P.post || 50;
    var sel = h("select", {}); (C.services || []).forEach(function (s) { if (s && s.title) sel.appendChild(h("option", { value: s.title, text: (s.icon ? s.icon + " " : "") + s.title })); });
    sel.appendChild(h("option", { value: "", text: "✏️ حاجة تانية (اكتبها)" }));
    var other = h("input", { placeholder: "اكتب الخدمة", maxlength: 120 }); other.hidden = true;
    sel.addEventListener("change", function () { other.hidden = sel.value !== ""; redraw(); });
    var none = h("label", { class: "chk ish-chk" }, h("input", { type: "checkbox" }), " من غير خدمة جديدة (فيديوهات أو بوستات بس)");
    var S = { v: 0, po: 0 };
    function step(lbl, k) {
      var out = h("b", { text: "0" }), mi = h("button", { type: "button", text: "−" }), pl = h("button", { type: "button", text: "+" });
      mi.addEventListener("click", function () { if (S[k] > 0) { S[k]--; out.textContent = S[k]; redraw(); } });
      pl.addEventListener("click", function () { S[k]++; out.textContent = S[k]; redraw(); });
      return h("div", { class: "ish-step" }, h("small", { text: lbl }), h("div", {}, mi, out, pl));
    }
    var pr = h("input", { type: "number", inputmode: "decimal", min: "0", placeholder: "السعر (" + (CUR[o.currency] || o.currency) + ")" });
    pr.addEventListener("input", redraw);
    var box = h("div", { class: "pin ish-sum" });
    function lines() {
      var L = [], svc = none.firstChild.checked ? "" : (sel.value || other.value.trim());
      if (svc) L.push({ title: svc, price: pr.value === "" ? null : +pr.value });
      if (S.v) L.push({ title: S.v + " فيديو زيادة", price: S.v * vid });
      if (S.po) L.push({ title: S.po + " بوست زيادة", price: S.po * post });
      return L;
    }
    function redraw() {
      clear(box); var t = tot(o) || 0, add = 0;
      box.appendChild(h("div", { class: "r1" }, h("span", { text: "التعاقد الحالي" }), h("b", { text: money(t, o.currency) })));
      lines().forEach(function (l) { add += l.price || 0; box.appendChild(h("div", { class: "r1" }, h("span", { text: "+ " + l.title }), h("b", { text: l.price == null ? "—" : money(l.price, o.currency) }))); });
      box.appendChild(h("div", { class: "r1 ish-tot" }, h("b", { text: "الإجمالي الجديد" }), h("b", { text: money(t + add, o.currency) })));
    }
    none.firstChild.addEventListener("change", function () { sel.disabled = other.disabled = pr.disabled = none.firstChild.checked; redraw(); });
    var save = h("button", { class: "btn block", type: "button", text: "💾 حفظ الإضافة" });
    var body = h("div", { class: "ish-f" }, h("label", {}, "الخدمة", sel), other, none,
      h("div", { class: "ish-steps" }, step("فيديوهات زيادة (" + money(vid, o.currency) + " للفيديو)", "v"), step("بوستات زيادة (" + money(post, o.currency) + " للبوست)", "po")),
      h("label", {}, "سعر الخدمة الجديدة (تكتبه إنت)", pr), box);
    var close = sheet("➕ إضافة لتعاقد " + o.name, "التعاقد الحالي: " + o.title + " · " + money(tot(o), o.currency), body, [save]);
    redraw();
    save.addEventListener("click", function () {
      var L = lines(); if (!L.length) { alert("اختار خدمة أو زوّد فيديوهات أو بوستات."); return; }
      var now = new Date().toISOString(), items = (o.items || []).slice(), add = 0;
      L.forEach(function (l) { items.push({ at: now, title: l.title, price: l.price }); add += l.price || 0; });
      save.disabled = true;
      patchOrder(o, { items: items, total: (tot(o) || 0) + add }).then(function () { close(); done && done(); }).catch(function (e) { save.disabled = false; alert(e.message); });
    });
  }

  // ---------- كارت الطلب ----------
  function orderCard(o, opts) {
    opts = opts || {};
    var st = ST[o.status] || ST["new"], c = h("div", { class: "od" + (o.status === "new" ? " nw" : "") + (opts.pin ? " od-pin" : "") + (selOrder === o.id && WIDE.matches && !opts.pin ? " sel" : "") });
    c.appendChild(h("div", { class: "r1" }, h("span", { class: "st " + st[0], text: st[1] + (o.status === "contracted" && o.confirmed_at ? " · " + day(o.confirmed_at) : "") }), (o.items && o.items.length) ? h("span", { class: "st n", text: "✏️ اتعدل " + (o.items.length === 1 ? "مرة" : o.items.length + " مرات") }) : null, h("span", { class: "tm", text: ago(o.created_at) })));
    if (!opts.pin) c.appendChild(h("div", { class: "who" }, h("div", { class: "av", text: (o.name || "؟").charAt(0) }), h("div", {}, h("b", { text: o.name || "زائر" }), h("small", { text: o.phone || "" }))));
    c.appendChild(h("p", { class: "pk", text: (o.kind === "package" ? "📦 " : "🛠 ") + (o.title || "طلب") }));
    if (o.lines) c.appendChild(h("p", { class: "ln", text: o.lines }));
    if (o.items && o.items.length) {
      var lg = h("div", { class: "olog" }, h("b", { text: "سجل التعاقد" }));
      lg.appendChild(h("p", { text: "• " + day(o.confirmed_at || o.created_at) + ": " + o.title + (o.price != null ? " · " + money(o.price, o.currency) : "") }));
      o.items.forEach(function (it) { lg.appendChild(h("p", { class: "add", text: "• " + day(it.at) + ": + " + it.title + (it.price != null ? " · " + money(it.price, o.currency) : "") })); });
      c.appendChild(lg);
    }
    c.appendChild(h("div", { class: "pr" }, h("small", { text: o.kind === "package" ? "الإجمالي لـ " + months(o.months) : (o.items && o.items.length ? "الإجمالي" : "خدمة") }), h("b", { text: money(tot(o), o.currency) })));
    if (o.wa_sent_at) c.appendChild(h("p", { class: "wa-sent", text: "📲 اتبعت التأكيد على واتساب · " + day(o.wa_sent_at) + " " + tm(o.wa_sent_at) }));
    var b = h("div", { class: "ob" });
    if (!opts.pin) b.appendChild(h("button", { class: "g", type: "button", text: o.thread_id ? "💬 افتح المحادثة" : "📄 افتح الطلب", onclick: function () { openOrder(o); } }));
    if (o.status === "new") {
      b.appendChild(h("button", { class: "ok", type: "button", text: "✅ تأكيد التعاقد", onclick: function () { waSheet(o, false, refresh); } }));
      b.appendChild(h("button", { class: "no", type: "button", text: "✖ رفض", onclick: function () { if (confirm("رفض طلب " + (o.name || "") + "؟")) patchOrder(o, { status: "rejected", seen: true }).then(refresh); } }));
    } else if (o.status === "contracted") {
      b.appendChild(h("button", { type: "button", text: "➕ إضافة خدمة", onclick: function () { addSheet(o, refresh); } }));
      if (o.items && o.items.length) b.appendChild(h("button", { class: "wa-b", type: "button", text: "📲 ابعت التعاقد المحدّث", onclick: function () { waSheet(o, true, refresh); } }));
      else b.appendChild(h("button", { type: "button", text: "📲 ابعت التأكيد تاني", onclick: function () { waSheet(o, false, refresh); } }));
    } else {
      b.appendChild(h("button", { type: "button", text: "↩ رجّعه جديد", onclick: function () { patchOrder(o, { status: "new" }).then(refresh); } }));
    }
    b.style.gridTemplateColumns = "repeat(" + b.children.length + ",minmax(0,1fr))";
    c.appendChild(b);
    return c;
  }
  var refresh = function () {};

  // ---------- القائمة الرئيسية بتبويبين ----------
  var FILTER = "all";
  function seg() {
    var unr = THR.reduce(function (s, t) { return s + (t.unread || 0); }, 0), nw = ORD.filter(function (o) { return o.status === "new"; }).length;
    function b(k, txt, n) { return h("button", { type: "button", class: k === TAB ? "on" : "", onclick: function () { TAB = k; selOrder = null; selThread = null; try { history.replaceState(null, "", k === "o" ? "inbox.html?tab=orders" : "inbox.html"); } catch (e) {} render(); if (k === "o") markSeen(); } }, txt, n ? h("span", { class: "cnt", text: n }) : null); }
    return h("div", { class: "seg" }, b("c", "💬 المحادثات ", unr), b("o", "📥 الطلبات ", nw));
  }
  function ordersBlock() {
    var w = h("div", {}), mon = new Date(); mon.setDate(1); mon.setHours(0, 0, 0, 0);
    var nw = ORD.filter(function (o) { return o.status === "new"; }), cm = ORD.filter(function (o) { return o.status === "contracted" && new Date(o.confirmed_at || o.created_at) >= mon; });
    var sums = {}; cm.forEach(function (o) { var t = tot(o); if (t != null) sums[o.currency] = (sums[o.currency] || 0) + t; });
    var sk = Object.keys(sums), main = sk.length ? sk.map(function (k) { return Number(sums[k]).toLocaleString("en-US") + " " + (CUR[k] || k); }).join(" + ") : "0";
    w.appendChild(h("div", { class: "sum" }, h("div", {}, h("b", { text: nw.length }), h("small", { text: "طلب جديد" })), h("div", {}, h("b", { text: cm.length }), h("small", { text: "تعاقدات الشهر" })), h("div", {}, h("b", { class: "sm", text: main }), h("small", { text: "قيمة تعاقدات الشهر" }))));
    var cnt = function (s) { return ORD.filter(function (o) { return s === "all" || o.status === s; }).length; };
    var chips = h("div", { class: "chips" });
    [["all", "الكل"], ["new", "🟠 جديد"], ["contracted", "✅ تم التعاقد"], ["rejected", "⛔ مرفوض"]].forEach(function (f) {
      chips.appendChild(h("button", { type: "button", class: FILTER === f[0] ? "on" : "", text: f[1] + " (" + cnt(f[0]) + ")", onclick: function () { FILTER = f[0]; render(); } }));
    });
    w.appendChild(chips);
    var list = ORD.filter(function (o) { return FILTER === "all" || o.status === FILTER; });
    if (!list.length) w.appendChild(h("div", { class: "emp", text: ORD.length ? "مفيش طلبات هنا." : "لسه مفيش طلبات. أي باقة أو خدمة يطلبها زائر من الموقع هتظهر هنا." }));
    list.forEach(function (o) { w.appendChild(orderCard(o)); });
    return w;
  }
  function threadsBlock() {
    var w = h("div", {});
    if (!THR.length) { w.appendChild(h("div", { class: "emp", text: "لا توجد محادثات بعد. تظهر هنا عندما يكتب لك زائر من زر «تحدث مع موظف» في الموقع." })); return w; }
    THR.forEach(function (t, i) {
      var oc = ORD.filter(function (o) { return o.thread_id === t.id; }).length;
      var c = h("div", { class: "cd th" + (selThread === t.id && WIDE.matches ? " sel" : ""), role: "button", tabindex: "0", onclick: function () { openThread(t); } }, h("div", { class: "av", text: (t.name || "؟").charAt(0) }),
        h("div", { class: "tx" }, h("b", { text: (t.name || "زائر") + (oc ? "  📥" : "") }), h("small", { text: t.last_msg || "" })), h("div", {}, h("div", { class: "tm", text: ago(t.last_at) }), t.unread ? h("div", { class: "bd", text: t.unread }) : null));
      c.style.animationDelay = Math.min(i, 8) * 0.04 + "s"; w.appendChild(c);
    });
    return w;
  }
  var paneR = null;
  function render() {
    var keep = paneR && paneR.parentNode ? paneR : null;
    clear($app); $app.appendChild(top("المحادثات والطلبات"));
    var body = TAB === "o" ? ordersBlock() : threadsBlock();
    if (WIDE.matches) {
      var L = h("div", { class: "colL" }, seg(), body);
      if (!keep) { keep = h("div", { class: "colR" }, h("div", { class: "emp", text: TAB === "o" ? "اختار طلب عشان تشوفه مع محادثته." : "اختار محادثة." })); }
      paneR = keep; $app.appendChild(h("div", { class: "split" }, L, keep));
    } else { paneR = null; $app.appendChild(seg()); $app.appendChild(body); }
    var unr = THR.reduce(function (s, t) { return s + (t.unread || 0); }, 0), nw = ORD.filter(function (o) { return !o.seen; }).length;
    document.title = (unr + nw ? "(" + (unr + nw) + ") " : "") + "المحادثات والطلبات";
  }
  function load() {
    return Promise.all([
      api("/rest/v1/chat_threads?select=*&order=last_at.desc&limit=100").catch(function (e) { if (e.status === 404) return null; throw e; }),
      api("/rest/v1/orders?select=*&order=created_at.desc&limit=300").catch(function () { return null; })
    ]).then(function (r) {
      var tot0 = THR.reduce(function (s, t) { return s + (t.unread || 0); }, 0);
      THR = r[0] || []; var before = ORD.length; ORD = r[1] || [];
      var unr = THR.reduce(function (s, t) { return s + (t.unread || 0); }, 0);
      if (!first && (unr > lastMax || ORD.length > before)) beep(); lastMax = unr; first = false;
      if (TAB === "o") markSeen();
      return tot0;
    });
  }
  function markSeen() { if (ORD.some(function (o) { return !o.seen; })) { ORD.forEach(function (o) { o.seen = true; }); api("/rest/v1/orders?seen=is.false", { method: "PATCH", json: { seen: true }, prefer: "return=minimal" }).catch(function () {}); } }
  function listView() {
    stopTimer(); window.ALF_INBOX_CUR = null; selThread = null;
    refresh = function () { load().then(render).catch(function () {}); };
    load().then(render).catch(function (e) { clear($app); $app.appendChild(top("المحادثات والطلبات")); $app.appendChild(h("div", { class: "emp", text: e.message })); });
    timer = setInterval(function () { if (!document.querySelector(".ish")) load().then(function () { if (!document.querySelector(".ish") && !(paneR && paneR.contains(document.activeElement))) render(); }).catch(function () {}); }, 6000);
  }

  // ---------- فتح طلب أو محادثة ----------
  function openOrder(o) {
    selOrder = o.id;
    if (o.thread_id) {
      var t = THR.filter(function (x) { return x.id === o.thread_id; })[0];
      if (t) return openThread(t, o.id);
      return api("/rest/v1/chat_threads?select=*&id=eq." + encodeURIComponent(o.thread_id)).then(function (r) { if (r && r[0]) openThread(r[0], o.id); else orderOnly(o); }).catch(function () { orderOnly(o); });
    }
    orderOnly(o);
  }
  function host(title) {
    if (WIDE.matches && paneR) { render(); clear(paneR); paneR.appendChild(h("div", { class: "tb pane-tb" }, h("span", {}), h("h1", { text: title }), h("span", {}))); return paneR; }
    stopTimer(); clear($app); $app.appendChild(top(title, function () { listView(); })); return $app;
  }
  function actsFor(name, phone, tid) {
    var acts = h("div", { class: "act" });
    if (phone) { acts.appendChild(h("a", { class: "wa", href: "https://wa.me/" + intl(phone), target: "_blank", rel: "noopener", text: "واتساب " + phone })); acts.appendChild(h("a", { href: "tel:" + String(phone).replace(/[^\d+]/g, ""), text: "📞 اتصال" })); }
    if (tid) acts.appendChild(h("button", { type: "button", text: "🗑 حذف", onclick: function () { if (confirm("حذف المحادثة؟")) api("/rest/v1/chat_threads?id=eq." + encodeURIComponent(tid), { method: "DELETE" }).then(listView); } }));
    return acts;
  }
  function orderOnly(o) {
    var H = host(o.name || "طلب"); H.appendChild(actsFor(o.name, o.phone, null));
    var box = h("div", {}); H.appendChild(box);
    refresh = function () { clear(box); box.appendChild(orderCard(o, { pin: true })); };
    refresh();
    H.appendChild(h("p", { class: "hint emp", text: o.data && o.data.from === "form" ? "الطلب ده جاي من نموذج «اطلب الخدمة» في الموقع، فمالوش محادثة مباشرة. كلّم العميل على واتساب أو اتصال." : "الطلب ده مالوش محادثة مباشرة." }));
  }
  function openThread(t, focusId) {
    selThread = t.id; window.ALF_INBOX_CUR = t.id; var after = 0;
    var H = host(t.name || "زائر"); H.appendChild(actsFor(t.name, t.phone, t.id));
    var pins = h("div", {}); H.appendChild(pins);
    function drawPins() {
      clear(pins);
      ORD.filter(function (o) { return o.thread_id === t.id; }).forEach(function (o) { pins.appendChild(orderCard(o, { pin: true })); });
    }
    drawPins();
    var conv = h("div", { class: "conv" }), inp = h("input", { placeholder: "اكتب ردك...", maxlength: 1000, autocomplete: "off" });
    var f = h("form", { class: "rep" }, inp, h("button", { class: "btn small", type: "submit", text: "إرسال" }));
    H.appendChild(conv); H.appendChild(f);
    function add(m) {
      if (m.id <= after) return; after = m.id;
      var isOrd = m.sender === "v" && /^\(من المساعد\) (أبغى باقة|I'd like the)/.test(m.body);
      var body = isOrd ? m.body.replace(/^\(من المساعد\) /, "") : m.body;
      conv.appendChild(h("div", { class: "bub " + m.sender }, isOrd ? h("span", { class: "ordtag", text: "📥 طلب من الموقع" }) : null, body, h("small", { text: tm(m.created_at) })));
      if (!WIDE.matches) window.scrollTo(0, document.body.scrollHeight); else conv.scrollTop = conv.scrollHeight;
    }
    function pull() {
      api("/rest/v1/chat_msgs?select=*&thread_id=eq." + encodeURIComponent(t.id) + "&id=gt." + after + "&order=id.asc").then(function (rows) {
        var gotV = rows.some(function (m) { return m.sender === "v" && m.id > after; }); rows.forEach(add);
        if (rows.length) { if (gotV && after > 0 && conv.children.length > 1) beep(); api("/rest/v1/chat_threads?id=eq." + encodeURIComponent(t.id), { method: "PATCH", json: { unread: 0 }, prefer: "return=minimal" }).catch(function () {}); t.unread = 0; }
      }).catch(function () {});
    }
    refresh = function () { load().then(function () { if (WIDE.matches) { render(); openThread(t, focusId); } else drawPins(); }).catch(function () {}); };
    pull();
    var tick = 0; stopTimer();
    timer = setInterval(function () { pull(); if (WIDE.matches && ++tick % 3 === 0 && !document.querySelector(".ish") && !paneR.contains(document.activeElement)) load().then(function () { var L = $app.querySelector(".colL"); if (L) { var nl = h("div", { class: "colL" }, seg(), TAB === "o" ? ordersBlock() : threadsBlock()); L.replaceWith(nl); } drawPins(); }).catch(function () {}); }, 4000);
    f.addEventListener("submit", function (e) {
      e.preventDefault(); var v = inp.value.trim(); if (!v) return; inp.value = "";
      api("/rest/v1/chat_msgs", { method: "POST", json: { thread_id: t.id, sender: "o", body: v }, prefer: "return=minimal" }).then(function () {
        api("/rest/v1/chat_threads?id=eq." + encodeURIComponent(t.id), { method: "PATCH", json: { last_at: new Date().toISOString(), last_msg: v.slice(0, 120), unread: 0 }, prefer: "return=minimal" }).catch(function () {}); pull();
      }).catch(function (er) { alert(er.message); });
    });
  }
  window.ALF_INBOX_OPEN = function (t) { load().then(function () { openThread(t); }); };
  window.ALF_INBOX_ORDER = function (id) { TAB = "o"; load().then(function () { var o = ORD.filter(function (x) { return String(x.id) === String(id); })[0]; render(); if (o) openOrder(o); }); };

  // inbox.html?t=رقم_المحادثة  أو  ?tab=orders  أو  ?o=رقم_الطلب
  function openFromLink() {
    var q = new URLSearchParams(location.search), id = q.get("t"), oid = q.get("o");
    if (q.get("tab") === "orders" || oid) TAB = "o";
    if (oid && /^\d{1,12}$/.test(oid)) { try { history.replaceState(null, "", "inbox.html?tab=orders"); } catch (e) {} listView(); return load().then(function () { var o = ORD.filter(function (x) { return String(x.id) === oid; })[0]; if (o) openOrder(o); }); }
    if (!id || !/^[\w-]{8,60}$/.test(id)) return listView();
    try { history.replaceState(null, "", "inbox.html"); } catch (e) {}
    listView();
    api("/rest/v1/chat_threads?select=*&id=eq." + encodeURIComponent(id)).then(function (r) { if (r && r[0]) load().then(function () { openThread(r[0]); }); }).catch(function () {});
  }
  WIDE.addEventListener && WIDE.addEventListener("change", function () { listView(); });
  AUTH.restore().then(function (ok) { if (!ok) { location.href = "gate.html"; return; } openFromLink(); });
})();
