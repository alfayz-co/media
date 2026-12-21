/* المشاريع: قائمة، إضافة وتعديل، دفعات، خطاب مطالبة / رسالة نصية، مصروفات. كل النصوص المتغيرة تُكتب بـ textContent. */
(function () {
  "use strict";
  var $app = document.getElementById("app"), $print = document.getElementById("printArea");
  var S = { projects: [], settings: {}, filter: "all", kind: "all", q: "" };
  var CUR = null, TAB = "pay";
  var ORD = ["الأولى", "الثانية", "الثالثة", "الرابعة", "الخامسة", "السادسة", "السابعة", "الثامنة", "التاسعة", "العاشرة"];
  var TITLES = ["عند التعاقد", "بعد التصميم", "عند التنفيذ", "عند التسليم"];
  var DEF_TYPES = [{ k: "fuel", ic: "⛽", l: "بنزين" }, { k: "fines", ic: "🚫", l: "مخالفات مرورية" }, { k: "acc", ic: "🔌", l: "إكسسوارات" }, { k: "print", ic: "🖨", l: "طباعة ورقية" }, { k: "other", ic: "📦", l: "أخرى" }];
  var DEF_MSG = "السلام عليكم ورحمة الله وبركاته 🌿\n{المخاطب}، أهلاً بك وشكراً لثقتك.\nنذكّرك بسداد {الدفعة} من مشروع «{المشروع}».\nالمبلغ المطلوب: {المبلغ}\nآخر موعد للسداد: {الموعد}\nالمتبقي بعد السداد: {المتبقي}\n{بيانات التحويل}\nنرجو إرسال إشعار التحويل بعد السداد. شاكرين تعاونكم.";
  var DEF_INTRO = "السلام عليكم ورحمة الله وبركاته،\nنشكر لكم ثقتكم، ويسعدنا إبلاغكم بسير العمل في مشروع «{المشروع}». وبناءً على جدول الدفعات المتفق عليه، نأمل التكرم بسداد {الدفعة} وفق البيان التالي:";
  var DEF_OUTRO = "نرجو إرسال إشعار التحويل بعد السداد. ونؤكد حرصنا على إنجاز المشروع بأعلى جودة وفي الموعد المحدد.\nوتفضلوا بقبول فائق الاحترام والتقدير،";

  // ---------- أدوات ----------
  function h(tag, p) {
    var e = document.createElement(tag); p = p || {};
    Object.keys(p).forEach(function (k) {
      var v = p[k];
      if (k === "class") e.className = v; else if (k === "text") e.textContent = v;
      else if (k.slice(0, 2) === "on") e.addEventListener(k.slice(2), v);
      else if (k === "value") e.value = v; else if (v !== false && v != null) e.setAttribute(k, v === true ? "" : v);
    });
    for (var i = 2; i < arguments.length; i++) add(e, arguments[i]);
    return e;
  }
  function add(e, c) { if (c == null || c === false) return; if (Array.isArray(c)) c.forEach(function (x) { add(e, x); }); else e.appendChild(typeof c === "object" ? c : document.createTextNode(String(c))); }
  function clear(e) { while (e.firstChild) e.removeChild(e.firstChild); }
  function money(n) { return Number(n || 0).toLocaleString("en-US", { maximumFractionDigits: 2 }) + " ر.س"; }
  function today() { var d = new Date(); return d.getFullYear() + "-" + String(d.getMonth() + 1).padStart(2, "0") + "-" + String(d.getDate()).padStart(2, "0"); }
  function fdate(s) { if (!s) return "غير محدد"; try { return new Date(s + "T00:00:00").toLocaleDateString("ar-SA-u-ca-gregory-nu-latn", { day: "numeric", month: "long", year: "numeric" }); } catch (e) { return s; } }
  function num(v) { var n = parseFloat(String(v).replace(/[^\d.]/g, "")); return isFinite(n) ? n : 0; }
  function waPhone(p) { var d = String(p || "").replace(/\D/g, ""); if (d.indexOf("00") === 0) d = d.slice(2); if (d.charAt(0) === "0") d = "966" + d.slice(1); else if (d.length === 9 && d.charAt(0) === "5") d = "966" + d; return d; }
  function httpsUrl(u) { try { var x = new URL(String(u)); return x.protocol === "https:" ? x.href : ""; } catch (e) { return ""; } }
  function gateBtn() { return h("a", { class: "ib", href: "gate.html", text: "🏠", "aria-label": "البوابة", title: "البوابة" }); }
  function navRow(backLabel) {
    return h("div", { class: "navrow" }, backLabel ? h("button", { class: "backb", type: "button", text: backLabel, onclick: function () { location.hash = ""; } }) : null,
      h("a", { class: "backb", href: "gate.html", text: "🏠 البوابة" }), h("a", { class: "backb", href: "index.html", text: "🌐 الموقع" }));
  }
  function toast(t) { var x = h("div", { class: "toast", text: t }); document.body.appendChild(x); setTimeout(function () { x.remove(); }, 2400); }
  function uid() { return (crypto.randomUUID ? crypto.randomUUID() : "x" + Date.now() + Math.random().toString(16).slice(2)); }
  function debounce(f, ms) { var t; return function () { var a = arguments; clearTimeout(t); t = setTimeout(function () { f.apply(null, a); }, ms); }; }

  // المبلغ بالحروف
  var ONES = ["", "واحد", "اثنان", "ثلاثة", "أربعة", "خمسة", "ستة", "سبعة", "ثمانية", "تسعة", "عشرة", "أحد عشر", "اثنا عشر", "ثلاثة عشر", "أربعة عشر", "خمسة عشر", "ستة عشر", "سبعة عشر", "ثمانية عشر", "تسعة عشر"];
  var TENS = ["", "", "عشرون", "ثلاثون", "أربعون", "خمسون", "ستون", "سبعون", "ثمانون", "تسعون"];
  var HUND = ["", "مائة", "مائتان", "ثلاثمائة", "أربعمائة", "خمسمائة", "ستمائة", "سبعمائة", "ثمانمائة", "تسعمائة"];
  function w999(n) {
    var p = [], hu = Math.floor(n / 100), r = n % 100;
    if (hu) p.push(HUND[hu]);
    if (r) { if (r < 20) p.push(ONES[r]); else { var o = r % 10, t = Math.floor(r / 10); p.push(o ? ONES[o] + " و" + TENS[t] : TENS[t]); } }
    return p.join(" و");
  }
  function words(n) {
    n = Math.round(n); if (n <= 0) return "صفر";
    var parts = [], m = Math.floor(n / 1e6), t = Math.floor((n % 1e6) / 1e3), r = n % 1e3;
    if (m) parts.push(m === 1 ? "مليون" : m === 2 ? "مليونان" : m <= 10 ? w999(m) + " ملايين" : w999(m) + " مليوناً");
    if (t) parts.push(t === 1 ? "ألف" : t === 2 ? "ألفان" : t <= 10 ? w999(t) + " آلاف" : t < 100 ? w999(t) + " ألفاً" : w999(t) + " ألف");
    if (r) parts.push(w999(r));
    return parts.join(" و");
  }

  // ---------- الحسابات ----------
  function paidSum(p) { return (p.installments || []).reduce(function (a, i) { return a + (i.paid ? Number(i.amount) || 0 : 0); }, 0); }
  function expSum(p) { return (p.expenses || []).reduce(function (a, e) { return a + (Number(e.amount) || 0); }, 0); }
  function kindOf(p) { return p.status === "old" ? "old" : "new"; }
  function isLate(i) { return !i.paid && i.due && i.due < today(); }
  function status(p) {
    var ins = p.installments || []; if (ins.length && ins.every(function (i) { return i.paid; })) return "done";
    if (ins.some(isLate)) return "late"; return "active";
  }
  var STL = { done: ["مكتمل", "ok"], late: ["متأخرة", "late"], active: ["جاري", "up"] };

  // ---------- الإعدادات الخاصة ----------
  function saveSettings() { return AUTH.api("/rest/v1/app_private?on_conflict=id", { method: "POST", json: { id: "main", data: S.settings, updated_at: new Date().toISOString() }, prefer: "resolution=merge-duplicates,return=minimal" }); }
  var saveSettingsSoon = debounce(function (cb) { saveSettings().then(function () { if (cb) cb(); }).catch(function () { toast("تعذر الحفظ"); }); }, 700);
  function tpl(k, d) { return (S.settings[k] != null && S.settings[k] !== "") ? S.settings[k] : d; }
  function types() { return (S.settings.expTypes && S.settings.expTypes.length) ? S.settings.expTypes : DEF_TYPES; }

  // ---------- تحميل ----------
  function loadAll() {
    return Promise.all([
      AUTH.api("/rest/v1/projects?select=*&order=created_at.desc"),
      AUTH.api("/rest/v1/app_private?select=data&id=eq.main")
    ]).then(function (r) { S.projects = r[0]; S.settings = (r[1][0] && r[1][0].data) || {}; });
  }
  var BASE_FIELDS = ["name", "owner", "company", "phone", "city", "district", "location", "lat", "lng", "image", "price", "installments", "expenses", "notes", "status"];
  // حقول بوابة العميل والنشر تُرسل فقط إن كانت أعمدتها موجودة (بعد تشغيل ملفات SQL) أو استُخدمت
  function pickFields(p) {
    var o = {}; BASE_FIELDS.forEach(function (k) { o[k] = p[k]; });
    if ("progress" in p || (+p.progress || 0) > 0 || p.stage || p.drive_url || p.client_code) { o.progress = +p.progress || 0; o.stage = p.stage || ""; o.drive_url = p.drive_url || ""; o.client_code = p.client_code || ""; }
    if ("published" in p || p.published || p.work_id) { o.published = !!p.published; o.work_id = p.work_id || ""; o.pub_title = p.pub_title || ""; o.pub_cat = p.pub_cat || ""; }
    return o;
  }
  function saveProject(p, fields) {
    var all = pickFields(p), body = {}; (fields || Object.keys(all)).forEach(function (k) { body[k] = all[k] !== undefined ? all[k] : p[k]; });
    body.updated_at = new Date().toISOString();
    return AUTH.api("/rest/v1/projects?id=eq." + encodeURIComponent(p.id), { method: "PATCH", json: body, prefer: "return=minimal" });
  }
  // ---- النشر في أعمال الموقع (جدول works العام: العنوان والصورة فقط، بدون أي بيانات للعميل) ----
  function CATS() {
    return AUTH.api("/rest/v1/site_settings?select=data&id=eq.main").then(function (r) { var sv = r[0] && r[0].data && r[0].data.services; return (Array.isArray(sv) && sv.length ? sv : (window.CONFIG || {}).services || []).map(function (x) { return x.title; }).filter(Boolean); }).catch(function () { return ((window.CONFIG || {}).services || []).map(function (x) { return x.title; }); });
  }
  var PUBURL = ((window.CONFIG || {}).supabaseUrl || "").replace(/\/+$/, "") + "/storage/v1/object/public/media/";
  function pubPath(u) { return u && u.indexOf(PUBURL) === 0 ? u.slice(PUBURL.length) : ""; }
  // ---- عملاؤنا: قائمة أسماء عامة في site_settings.data.clients (الاسم فقط، بدون أي بيانات أخرى) ----
  function clientKey(p) { return p.id.slice(0, 8); }
  function readSite() { return AUTH.api("/rest/v1/site_settings?select=data&id=eq.main").then(function (r) { return (r[0] && r[0].data) || null; }); }
  function writeSite(d) {
    return AUTH.api("/rest/v1/site_settings?id=eq.main", { method: "PATCH", json: { data: d, updated_at: new Date().toISOString() }, prefer: "return=representation" }).then(function (rows) {
      if (Array.isArray(rows) && rows.length) return;
      return AUTH.api("/rest/v1/site_settings", { method: "POST", json: { id: "main", data: d }, prefer: "return=minimal" });
    });
  }
  function syncClient(p, on, name) {
    return readSite().then(function (d) {
      d = d || {}; var list = Array.isArray(d.clients) ? d.clients.slice() : [], k = clientKey(p), i = -1;
      list.forEach(function (c, j) { if (c && c.pid === k) i = j; });
      name = (name || "").trim().slice(0, 60);
      if (!on || !name) { if (i < 0) return; list.splice(i, 1); }
      else if (i >= 0) { if (list[i].name === name) return; list[i].name = name; }
      else list.push({ pid: k, name: name });
      d.clients = list; return writeSite(d);
    });
  }
  // تظبيط الصورة على مقاس بطاقة الشريط 16:10: قريبة من النسبة تُقصّ من المنتصف، والطويلة/العريضة تُعرض كاملة فوق خلفية مموّهة منها
  function fit16x10(blob) {
    return createImageBitmap(blob).then(function (b) {
      var W = 1280, H = 800, c = document.createElement("canvas"); c.width = W; c.height = H; var x = c.getContext("2d"), r = b.width / b.height, T = W / H;
      if (Math.abs(r / T - 1) <= 0.18) {
        var sw = r > T ? b.height * T : b.width, sh = r > T ? b.height : b.width / T;
        x.drawImage(b, (b.width - sw) / 2, (b.height - sh) / 2, sw, sh, 0, 0, W, H);
      } else {
        var bw = r > T ? b.height * T : b.width, bh = r > T ? b.height : b.width / T;
        x.filter = "blur(28px) brightness(.55)"; x.drawImage(b, (b.width - bw) / 2, (b.height - bh) / 2, bw, bh, -40, -40, W + 80, H + 80); x.filter = "none";
        var s = Math.min(W / b.width, H / b.height), dw = b.width * s, dh = b.height * s; x.drawImage(b, (W - dw) / 2, (H - dh) / 2, dw, dh);
      }
      return new Promise(function (res) { c.toBlob(res, "image/jpeg", 0.85); });
    });
  }
  function syncPublic(p, newBlob) {
    function rmFile(url) { var pp = pubPath(url); return pp ? AUTH.api("/storage/v1/object/media/" + pp, { method: "DELETE" }).catch(function () {}) : Promise.resolve(); }
    if (!p.published) {
      if (!p.work_id) return Promise.resolve();
      return AUTH.api("/rest/v1/works?select=src&id=eq." + encodeURIComponent(p.work_id)).then(function (r) {
        return AUTH.api("/rest/v1/works?id=eq." + encodeURIComponent(p.work_id), { method: "DELETE", prefer: "return=minimal" }).then(function () { return r[0] && rmFile(r[0].src); });
      }).then(function () { p.work_id = ""; return saveProject(p, ["work_id", "published"]); });
    }
    var title = (p.pub_title || p.name).trim().slice(0, 80), cat = p.pub_cat;
    function blob() { return newBlob ? Promise.resolve(newBlob) : AUTH.signed(p.image).then(function (u) { return fetch(u); }).then(function (r) { if (!r.ok) throw new Error("تعذر قراءة صورة المشروع"); return r.blob(); }); }
    function putImage() { var path = "works/pj-" + p.id.slice(0, 8) + "-" + Date.now() + ".jpg"; return blob().then(fit16x10).then(function (b) { return AUTH.api("/storage/v1/object/media/" + path, { method: "POST", body: b, type: "image/jpeg" }); }).then(function () { return PUBURL + path; }); }
    if (!p.work_id) {
      return putImage().then(function (src) { return AUTH.api("/rest/v1/works", { method: "POST", json: { title: title, cat: cat, type: "image", src: src, thumb: "" } }); })
        .then(function (rows) { p.work_id = rows[0].id; return saveProject(p, ["work_id", "published"]); });
    }
    return AUTH.api("/rest/v1/works?select=src&id=eq." + encodeURIComponent(p.work_id)).then(function (r) {
      if (!r.length) { p.work_id = ""; return syncPublic(p, newBlob); }
      var patch = { title: title, cat: cat }, old = r[0].src;
      var step = newBlob ? putImage().then(function (src) { patch.src = src; }) : Promise.resolve();
      return step.then(function () { return AUTH.api("/rest/v1/works?id=eq." + encodeURIComponent(p.work_id), { method: "PATCH", json: patch, prefer: "return=minimal" }); }).then(function () { if (patch.src) return rmFile(old); });
    });
  }
  function shrink(file, max) {
    return createImageBitmap(file).then(function (b) {
      var s = Math.min(1, max / Math.max(b.width, b.height)), c = document.createElement("canvas"); c.width = Math.round(b.width * s); c.height = Math.round(b.height * s);
      c.getContext("2d").drawImage(b, 0, 0, c.width, c.height);
      return new Promise(function (res) { c.toBlob(res, "image/jpeg", 0.82); });
    });
  }
  function imgInto(box, path, fallback) {
    clear(box); box.textContent = fallback || "🏗";
    if (!path) return;
    AUTH.signed(path).then(function (u) { if (!u) return; var im = new Image(); im.alt = ""; im.onload = function () { clear(box); box.appendChild(im); }; im.src = u; });
  }

  // عرض الصورة كاملة عند الضغط على المصغّرة
  function openImg(path, title) {
    var ov = h("div", { class: "lbx", role: "dialog", "aria-label": title || "صورة المشروع" }), im = new Image(), x = h("button", { class: "lbx-x", type: "button", "aria-label": "إغلاق", text: "×" });
    im.alt = title || ""; ov.appendChild(im); ov.appendChild(x); document.body.appendChild(ov);
    function close() { ov.remove(); document.removeEventListener("keydown", esc); } function esc(e) { if (e.key === "Escape") close(); }
    ov.addEventListener("click", close); document.addEventListener("keydown", esc);
    AUTH.signed(path).then(function (u) { if (u) im.src = u; else close(); });
  }

  // ---------- نافذة سفلية ----------
  function sheet(title, body) {
    var ov = h("div", { class: "ov" }), sh = h("div", { class: "sheet" });
    sh.appendChild(h("button", { class: "x", type: "button", "aria-label": "إغلاق", text: "✕", onclick: function () { close(); } })); sh.appendChild(h("h2", { text: title })); add(sh, body); ov.appendChild(sh);
    ov.addEventListener("click", function (e) { if (e.target === ov) close(); });
    function close() { ov.remove(); }
    document.body.appendChild(ov); return { close: close, el: sh };
  }

  // ======================= نوتة التذكير =======================
  // جدول reminders منفصل؛ لو مش موجود الصفحة تشتغل عادي والنوتة تقول تعمل إيه.
  var NOTES = { list: [], missing: false, err: "", f: "open" };
  function loadNotes() {
    return AUTH.api("/rest/v1/reminders?select=*&order=created_at.desc").then(function (r) { NOTES.list = Array.isArray(r) ? r : []; NOTES.missing = false; NOTES.err = ""; })
      .catch(function (e) { NOTES.list = []; NOTES.missing = e.status === 404 || e.status === 400; NOTES.err = NOTES.missing ? "" : e.message; });
  }
  function noteDueState(n) { if (n.done || !n.due) return ""; var t = today(); return n.due < t ? "late" : n.due === t ? "today" : "soon"; }
  function dueNotes() { return NOTES.list.filter(function (n) { var s = noteDueState(n); return s === "late" || s === "today"; }); }
  function openCount() { return NOTES.list.filter(function (n) { return !n.done; }).length; }
  function sortNotes(a) {
    return a.slice().sort(function (x, y) {
      if (x.done !== y.done) return x.done ? 1 : -1;
      if (x.done) return String(y.done_at || "").localeCompare(String(x.done_at || ""));
      if (!!x.due !== !!y.due) return x.due ? -1 : 1;
      if (x.due && y.due && x.due !== y.due) return x.due.localeCompare(y.due);
      return String(y.created_at || "").localeCompare(String(x.created_at || ""));
    });
  }
  function projName(id) { var p = S.projects.filter(function (x) { return x.id === id; })[0]; return p ? p.name : ""; }
  function openNotes() {
    var box = h("div"), sh = sheet("📝 النوتة", box), edit = null;
    function draw() {
      clear(box);
      if (NOTES.missing) {
        box.appendChild(h("div", { class: "cd nmiss" },
          h("p", { text: "النوتة محتاجة خطوة واحدة في Supabase قبل ما تشتغل:" }),
          h("p", { class: "mut", text: "افتح Supabase ← SQL Editor ← New query، والصق ملف supabase-notes.sql كله، واضغط Run." }),
          h("button", { class: "btn block", type: "button", text: "عملتها، جرّب تاني", onclick: function () { this.disabled = true; loadNotes().then(function () { draw(); refreshList(); }); } })));
        return;
      }
      if (NOTES.err) box.appendChild(h("p", { class: "saved bad", text: NOTES.err }));
      box.appendChild(form());
      var all = NOTES.list, cn = { open: all.length, project: 0, new: 0, done: 0 };
      all.forEach(function (n) { if (n.done) cn.done++; else cn[n.kind === "project" ? "project" : "new"]++; });
      var chips = h("div", { class: "chips" });
      [["open", "الكل"], ["project", "📁 مشاريع"], ["new", "🆕 شغل جديد"], ["done", "✓ اتعمل"]].forEach(function (c) {
        chips.appendChild(h("button", { class: "chip" + (NOTES.f === c[0] ? " on" : ""), type: "button", text: c[1] + " " + cn[c[0]], onclick: function () { NOTES.f = c[0]; draw(); } }));
      });
      box.appendChild(chips);
      var rows = sortNotes(all).filter(function (n) {
        if (NOTES.f === "done") return n.done;
        if (NOTES.f === "open") return true;
        return (n.kind === "project" ? "project" : "new") === NOTES.f;
      });
      var list = h("div", { class: "nlist" });
      if (!rows.length) list.appendChild(h("div", { class: "emp", text: all.length ? "مفيش حاجة هنا." : "النوتة فاضية. اكتب أول تذكير فوق." }));
      var doneHead = false;
      rows.forEach(function (n) {
        if (n.done && !doneHead && NOTES.f !== "done") { doneHead = true; list.appendChild(h("div", { class: "sec2", text: "✓ اتعمل" })); }
        list.appendChild(row(n));
      });
      box.appendChild(list);
    }
    function form() {
      var d = edit ? { body: edit.body, kind: edit.kind, project_id: edit.project_id, due: edit.due || "" } : { body: "", kind: "new", project_id: "", due: "" };
      var ta = h("textarea", { maxlength: 600, placeholder: "عايز تفتكر إيه؟", class: "nta" }); ta.value = d.body;
      ta.addEventListener("input", function () { d.body = ta.value; });
      var seg = h("div", { class: "chips" }), sel = h("select"), selWrap = h("label", { class: "lbl" }, "المشروع", sel);
      sel.appendChild(h("option", { value: "", text: "اختار المشروع" }));
      S.projects.forEach(function (p) { sel.appendChild(h("option", { value: p.id, text: p.name, selected: p.id === d.project_id })); });
      sel.addEventListener("change", function () { d.project_id = sel.value; });
      function drawSeg() {
        clear(seg);
        [["project", "📁 مشروع"], ["new", "🆕 شغل جديد"]].forEach(function (c) { seg.appendChild(h("button", { class: "chip" + (d.kind === c[0] ? " on" : ""), type: "button", text: c[1], onclick: function () { d.kind = c[0]; drawSeg(); } })); });
        selWrap.hidden = d.kind !== "project";
      }
      drawSeg();
      var du = h("input", { type: "date", value: d.due }); du.addEventListener("change", function () { d.due = du.value; });
      var clr = h("button", { class: "mini", type: "button", text: "بدون تاريخ", onclick: function () { du.value = ""; d.due = ""; } });
      var msg = h("div", { class: "saved" });
      var go = h("button", { class: "btn block", type: "button", text: edit ? "حفظ التعديل" : "＋ أضف التذكير", onclick: function () {
        var body = d.body.trim();
        if (!body) { msg.className = "saved bad"; msg.textContent = "اكتب التذكير الأول."; ta.focus(); return; }
        if (d.kind === "project" && !d.project_id) { msg.className = "saved bad"; msg.textContent = "اختار المشروع، أو خليه «شغل جديد»."; return; }
        var rec = { body: body, kind: d.kind, project_id: d.kind === "project" ? d.project_id : null, due: d.due || null, updated_at: new Date().toISOString() };
        go.disabled = true;
        var req = edit
          ? AUTH.api("/rest/v1/reminders?id=eq." + encodeURIComponent(edit.id), { method: "PATCH", json: rec, prefer: "return=representation" })
          : AUTH.api("/rest/v1/reminders", { method: "POST", json: rec, prefer: "return=representation" });
        req.then(function (r) {
          var saved = r && r[0]; if (!saved) throw new Error("تعذر الحفظ");
          if (edit) NOTES.list = NOTES.list.map(function (x) { return x.id === saved.id ? saved : x; }); else NOTES.list.unshift(saved);
          toast(edit ? "اتعدّل ✓" : "اتضاف ✓"); edit = null; if (NOTES.f === "done") NOTES.f = "open"; draw(); refreshList();
        }).catch(function (e) {
          go.disabled = false;
          if (e.status === 404) { NOTES.missing = true; draw(); return; }
          msg.className = "saved bad"; msg.textContent = e.message;
        });
      } });
      var wrap = h("div", { class: "cd nform" }, ta, seg, selWrap,
        h("label", { class: "lbl" }, "تاريخ التذكير (اختياري)", h("div", { class: "ndate" }, du, clr)), msg, go,
        edit ? h("button", { class: "btn ghost block", type: "button", text: "إلغاء التعديل", onclick: function () { edit = null; draw(); } }) : null);
      if (edit) setTimeout(function () { ta.focus(); }, 50);
      return wrap;
    }
    function row(n) {
      var st = noteDueState(n), meta = h("div", { class: "nmeta" });
      if (n.kind === "project") {
        var nm = projName(n.project_id);
        meta.appendChild(nm ? h("button", { class: "ntag pj", type: "button", text: "📁 " + nm, onclick: function () { sh.close(); location.hash = "#p/" + n.project_id; } }) : h("span", { class: "ntag", text: "📁 مشروع اتمسح" }));
      } else meta.appendChild(h("span", { class: "ntag nw", text: "🆕 شغل جديد" }));
      if (n.due) meta.appendChild(h("span", { class: "ndue " + st, text: st === "late" ? "⏰ فات ميعاده: " + fdate(n.due) : st === "today" ? "🔔 النهارده" : "🔔 " + fdate(n.due) }));
      var tick = h("button", { class: "ntick" + (n.done ? " on" : ""), type: "button", "aria-label": n.done ? "رجّعه مفتوح" : "اتعمل", text: n.done ? "✓" : "" });
      tick.addEventListener("click", function () {
        tick.disabled = true; var want = !n.done;
        AUTH.api("/rest/v1/reminders?id=eq." + encodeURIComponent(n.id), { method: "PATCH", json: { done: want, done_at: want ? new Date().toISOString() : null, updated_at: new Date().toISOString() }, prefer: "return=minimal" })
          .then(function () { n.done = want; n.done_at = want ? new Date().toISOString() : null; toast(want ? "اتعمل ✓" : "رجع مفتوح"); draw(); refreshList(); })
          .catch(function (e) { tick.disabled = false; toast(e.message); });
      });
      var del = h("button", { class: "mini", type: "button", text: "🗑", "aria-label": "مسح" });
      del.addEventListener("click", function () {
        if (!del.classList.contains("sure")) { del.classList.add("sure"); del.textContent = "متأكد؟"; setTimeout(function () { if (del.isConnected) { del.classList.remove("sure"); del.textContent = "🗑"; } }, 3000); return; }
        del.disabled = true;
        AUTH.api("/rest/v1/reminders?id=eq." + encodeURIComponent(n.id), { method: "DELETE", prefer: "return=minimal" })
          .then(function () { NOTES.list = NOTES.list.filter(function (x) { return x.id !== n.id; }); if (edit && edit.id === n.id) edit = null; toast("اتمسح"); draw(); refreshList(); })
          .catch(function (e) { del.disabled = false; toast(e.message); });
      });
      var acts = h("div", { class: "nact" }, n.done ? null : h("button", { class: "mini", type: "button", text: "✎", "aria-label": "تعديل", onclick: function () { edit = n; draw(); sh.el.scrollTop = 0; } }), del);
      return h("div", { class: "cd nrow" + (n.done ? " done" : "") + (st ? " " + st : "") }, tick, h("div", { class: "t" }, h("div", { class: "nb", text: n.body }), meta), acts);
    }
    draw();
  }
  // يحدّث الزرار وشريط التنبيه في القائمة من غير ما يعيد رسم الصفحة كلها
  function refreshList() {
    var b = document.getElementById("nBadge"); if (b) { var c = openCount(); b.textContent = c; b.hidden = !c; }
    var bn = document.getElementById("nBanner"); if (bn) bn.replaceWith(noteBanner());
  }
  function noteBanner() {
    var dn = dueNotes(), off = false;
    try { off = sessionStorage.getItem("alfNoteBan") === today(); } catch (e) {}
    if (!dn.length || off) return h("div", { id: "nBanner", hidden: true });
    var late = dn.filter(function (n) { return noteDueState(n) === "late"; }).length;
    var txt = dn.length === 1 ? "عندك تذكير " + (late ? "فات ميعاده" : "ميعاده النهارده") + ": «" + dn[0].body.slice(0, 60) + (dn[0].body.length > 60 ? "…" : "") + "»"
      : "عندك " + dn.length + " تذكيرات ميعادها النهارده" + (late ? " أو فات" : "");
    var x = h("button", { class: "x", type: "button", "aria-label": "إخفاء", text: "✕", onclick: function (e) { e.stopPropagation(); try { sessionStorage.setItem("alfNoteBan", today()); } catch (er) {} refreshList(); } });
    return h("div", { id: "nBanner", class: "nban" + (late ? " late" : ""), role: "button", tabindex: "0", onclick: openNotes }, h("span", { class: "ic", text: "🔔" }), h("span", { class: "tx", text: txt }), h("span", { class: "go", text: "افتح النوتة" }), x);
  }

  // ======================= القائمة =======================
  function viewList() {
    CUR = null; clear($app);
    var ps = S.projects, col = 0, rem = 0, exp = 0;
    ps.forEach(function (p) { var c = paidSum(p); col += c; rem += Math.max(0, (Number(p.price) || 0) - c); exp += expSum(p); });
    var nb = h("span", { id: "nBadge", class: "nbdg", text: openCount() }); nb.hidden = !openCount();
    $app.appendChild(h("div", { class: "tb" }, gateBtn(), h("h1", { text: "مشاريعي" }), h("div", { class: "tbr" }, h("button", { class: "nbtn", type: "button", "aria-label": "النوتة", onclick: openNotes }, h("span", { text: "📝 النوتة" }), nb), h("button", { class: "ib", type: "button", text: "⚙", "aria-label": "الإعدادات", onclick: openSettings }))));
    $app.appendChild(navRow(null));
    $app.appendChild(noteBanner());
    $app.appendChild(h("div", { class: "sum" },
      h("div", { class: "cd" }, h("small", { text: "المحصّل" }), h("b", { class: "ok", text: money(col) })),
      h("div", { class: "cd" }, h("small", { text: "المتبقي عند العملاء" }), h("b", { class: "warn", text: money(rem) })),
      h("div", { class: "cd" }, h("small", { text: "المصروفات" }), h("b", { class: "bad", text: money(exp) })),
      h("div", { class: "cd" }, h("small", { text: "صافي الربح" }), h("b", { class: "acc", text: money(col - exp) }))));
    var cnt = { all: ps.length, active: 0, late: 0, done: 0 }; ps.forEach(function (p) { cnt[status(p)]++; });
    var chips = h("div", { class: "chips" });
    [["all", "الكل"], ["active", "جارية"], ["late", "متأخرة"], ["done", "مكتملة"]].forEach(function (c) {
      chips.appendChild(h("button", { class: "chip" + (S.filter === c[0] ? " on" : ""), type: "button", text: c[1] + " " + cnt[c[0]], onclick: function () { S.filter = c[0]; viewList(); } }));
    });
    $app.appendChild(chips);
    var kc = h("div", { class: "chips" }), kn = { all: ps.length, new: 0, old: 0 }; ps.forEach(function (p) { kn[kindOf(p)]++; });
    [["all", "كل التصنيفات"], ["new", "🆕 جديد"], ["old", "📁 قديم"]].forEach(function (c) { kc.appendChild(h("button", { class: "chip" + (S.kind === c[0] ? " on" : ""), type: "button", text: c[1] + " " + kn[c[0]], onclick: function () { S.kind = c[0]; viewList(); } })); });
    $app.appendChild(kc);
    var search = h("input", { type: "search", placeholder: "بحث بالاسم أو الشركة أو الحي", value: S.q });
    search.addEventListener("input", function () { S.q = search.value; drawCards(); });
    $app.appendChild(search);
    var SITE = { clients: null };
    readSite().then(function (d) { SITE.clients = d && Array.isArray(d.clients) ? d.clients : []; drawCards(); }).catch(function () { SITE.clients = []; });
    // مفتاح سريع: إظهار المشروع في الأعمال واسم العميل في «عملاؤنا» من القائمة مباشرة
    function webToggle(p) {
      var inCl = (SITE.clients || []).some(function (c) { return c && c.pid === clientKey(p); }), on = !!p.published || inCl;
      var cb = h("input", { type: "checkbox", checked: on }), lb = h("label", { class: "rad web", title: "يظهر في الشريط والأعمال وعملاؤنا" }, cb, h("span", { text: "🌐 يظهر في الموقع" }));
      lb.addEventListener("click", function (e) { e.stopPropagation(); });
      cb.addEventListener("change", function () {
        var want = cb.checked; cb.disabled = true;
        var prev = { published: p.published, pub_cat: p.pub_cat };
        var step;
        if (want) {
          if (!p.image) { cb.checked = false; cb.disabled = false; toast("أضف صورة للمشروع أولاً عشان يظهر في الأعمال."); return; }
          step = (p.pub_cat ? Promise.resolve([p.pub_cat]) : CATS()).then(function (cs) { p.pub_cat = p.pub_cat || cs[0] || ""; if (!p.pub_cat) throw new Error("لا توجد أقسام خدمات"); p.published = true; return syncPublic(p, null); });
        } else { p.published = false; step = syncPublic(p, null); }
        step.then(function () { return saveProject(p, ["published", "pub_cat", "pub_title", "work_id"]); })
          .then(function () { return syncClient(p, want, p.company || p.owner); })
          .then(function () { var k = clientKey(p); SITE.clients = (SITE.clients || []).filter(function (c) { return c && c.pid !== k; }); if (want && (p.company || p.owner)) SITE.clients.push({ pid: k, name: p.company || p.owner }); cb.disabled = false; toast(want ? "ظهر في الموقع ✓" : "اتشال من الموقع"); })
          .catch(function (e) { p.published = prev.published; p.pub_cat = prev.pub_cat; cb.checked = !want; cb.disabled = false; toast(/\(400\)/.test(e.message) ? "شغّل supabase-publish.sql في Supabase أولاً." : e.message); });
      });
      return lb;
    }
    var list = h("div", { class: "list" }); list.style.marginTop = "12px"; $app.appendChild(list);
    function drawCards() {
      clear(list); var q = S.q.trim().toLowerCase();
      var rows = ps.filter(function (p) { return (S.filter === "all" || status(p) === S.filter) && (S.kind === "all" || kindOf(p) === S.kind) && (!q || [p.name, p.owner, p.company, p.district, p.city].join(" ").toLowerCase().indexOf(q) >= 0); });
      if (!rows.length) { list.appendChild(h("div", { class: "emp", text: ps.length ? "لا نتائج مطابقة." : "لا توجد مشاريع بعد. اضغط \"مشروع جديد\"." })); return; }
      rows.forEach(function (p, i) {
        var paid = paidSum(p), price = Number(p.price) || 0, st = STL[status(p)], ph = h("div", { class: "pth" }), bar = h("i");
        bar.style.width = (price ? Math.min(100, paid * 100 / price) : 0) + "%";
        var c = h("div", { class: "cd pc", role: "button", tabindex: "0", onclick: function () { location.hash = "#p/" + p.id; } }, ph,
          h("div", { class: "in" }, h("div", { class: "r1" }, h("b", { text: p.name }), h("span", { class: "st " + st[1], text: st[0] })), h("span", { class: "kd " + kindOf(p), text: kindOf(p) === "old" ? "قديم" : "جديد" }),
            h("div", { class: "mut", text: [p.owner, p.company].filter(Boolean).join(" · ") }),
            h("div", { class: "mut", text: "📍 " + [p.city, p.district].filter(Boolean).join("، ") }),
            h("div", { class: "prog" }, bar),
            h("div", { class: "r1 mut" }, h("span", { text: money(paid) }), h("span", { text: "من " + money(price) })), webToggle(p)));
        c.style.animationDelay = Math.min(i, 8) * 0.05 + "s"; list.appendChild(c); imgInto(ph, p.image);
      });
    }
    drawCards();
    $app.appendChild(h("button", { class: "fab", type: "button", text: "＋ مشروع جديد", onclick: function () { location.hash = "#new"; } }));
  }

  // ======================= النموذج =======================
  function viewForm(p) {
    var isNew = !p; clear($app);
    p = p ? JSON.parse(JSON.stringify(p)) : { id: uid(), name: "", owner: "", company: "", phone: "", city: "", district: "", location: "", lat: null, lng: null, image: "", price: 0, installments: [], expenses: [], notes: "", status: "new", progress: 0, stage: "", drive_url: "", client_code: "", published: true, work_id: "", pub_title: "", pub_cat: "" };
    var newFile = null, rows = (p.installments || []).map(function (i) { return { title: i.title, amount: i.amount, due: i.due || "", paid: !!i.paid, paidAt: i.paidAt || "" }; });
    $app.appendChild(h("div", { class: "tb" }, h("button", { class: "ib", type: "button", text: "›", onclick: function () { history.back(); } }), h("h1", { text: isNew ? "مشروع جديد" : "تعديل المشروع" }), gateBtn()));
    var backTop = navRow("→ رجوع لمشاريعي");
    $app.appendChild(backTop);
    var ph = h("div", { class: "pimg form" }); imgInto(ph, p.image, "📷");
    var file = h("input", { type: "file", accept: "image/*" });
    file.addEventListener("change", function () { if (file.files[0]) { newFile = file.files[0]; var u = URL.createObjectURL(newFile); clear(ph); var im = new Image(); im.src = u; ph.appendChild(im); } });
    $app.appendChild(ph); $app.appendChild(h("label", { class: "lbl" }, "صورة المشروع", file));
    function fld(label, key, attrs) { var i = h("input", Object.assign({ value: p[key] == null ? "" : p[key], maxlength: 120 }, attrs || {})); i.addEventListener("input", function () { p[key] = i.value; }); return h("label", { class: "lbl" }, label, i); }
    var kseg = h("div", { class: "chips" });
    function drawKind() { clear(kseg); [["new", "🆕 مشروع جديد"], ["old", "📁 مشروع قديم"]].forEach(function (c) { kseg.appendChild(h("button", { class: "chip" + ((p.status === "old" ? "old" : "new") === c[0] ? " on" : ""), type: "button", text: c[1], onclick: function () { p.status = c[0]; drawKind(); } })); }); }
    drawKind(); $app.appendChild(h("div", { class: "lbl", text: "تصنيف المشروع" })); $app.appendChild(kseg);
    $app.appendChild(fld("اسم المشروع *", "name"));
    $app.appendChild(h("div", { class: "two" }, fld("اسم المالك / العميل", "owner"), fld("اسم الشركة", "company")));
    $app.appendChild(h("div", { class: "two" }, fld("رقم العميل", "phone", { type: "tel", dir: "ltr", inputmode: "tel" }), fld("المدينة", "city")));
    $app.appendChild(fld("الحي", "district"));
    // الموقع
    var loc = h("input", { dir: "ltr", placeholder: "الصق رابط خرائط جوجل", value: p.location || "", maxlength: 500 });
    var lmsg = h("div", { class: "saved" });
    function parseCoords(u) { var m = u.match(/@(-?\d+\.\d+),(-?\d+\.\d+)/) || u.match(/[?&](?:q|ll|query)=(-?\d+\.\d+)(?:,|%2C)(-?\d+\.\d+)/) || u.match(/!3d(-?\d+\.\d+)!4d(-?\d+\.\d+)/); return m ? [parseFloat(m[1]), parseFloat(m[2])] : null; }
    loc.addEventListener("input", function () { p.location = loc.value.trim(); var c = parseCoords(p.location); if (c) { p.lat = c[0]; p.lng = c[1]; lmsg.textContent = "تم التقاط الإحداثيات ✓"; } else lmsg.textContent = ""; });
    var here = h("button", { class: "chip on", type: "button", text: "📍 موقعي الحالي", onclick: function () {
      if (!navigator.geolocation) { toast("المتصفح لا يدعم تحديد الموقع"); return; }
      lmsg.textContent = "جارٍ تحديد الموقع...";
      navigator.geolocation.getCurrentPosition(function (g) { p.lat = +g.coords.latitude.toFixed(6); p.lng = +g.coords.longitude.toFixed(6); p.location = "https://www.google.com/maps?q=" + p.lat + "," + p.lng; loc.value = p.location; lmsg.textContent = "تم تحديد الموقع ✓"; }, function () { lmsg.textContent = "تعذر تحديد الموقع. اسمح للموقع بالوصول أو الصق الرابط."; }, { enableHighAccuracy: true, timeout: 12000 });
    } });
    var pick = h("a", { class: "chip", href: "https://www.google.com/maps", target: "_blank", rel: "noopener", text: "🗺 افتح الخريطة لاختيار الموقع" });
    $app.appendChild(h("label", { class: "lbl" }, "موقع المشروع (رابط خرائط جوجل)", loc)); $app.appendChild(h("div", { class: "chips" }, here, pick)); $app.appendChild(lmsg);
    // السعر والدفعات
    $app.appendChild(h("h2", { class: "acc", text: "المبلغ والدفعات" }));
    var price = h("input", { type: "number", inputmode: "decimal", min: "0", value: p.price || "" });
    var cntSel = h("select"); for (var k = 1; k <= 12; k++) cntSel.appendChild(h("option", { value: k, text: k + (k === 1 ? " دفعة" : " دفعات"), selected: k === (rows.length || 4) }));
    $app.appendChild(h("div", { class: "two" }, h("label", { class: "lbl" }, "سعر المشروع (ر.س)", price), h("label", { class: "lbl" }, "عدد الدفعات", cntSel)));
    var box = h("div", { class: "cd" }); box.style.padding = "10px"; box.style.marginTop = "10px"; var chk = h("div", { class: "saved" });
    function total() { return num(price.value); }
    function equal() { if (rows.some(function (r) { return r.paid; })) { toast("لا يمكن إعادة توزيع الدفعات بعد تسجيل دفعة مدفوعة"); cntSel.value = rows.length; return; } var n = +cntSel.value, t = total(), base = Math.floor(t / n); rows = []; for (var i = 0; i < n; i++) rows.push({ title: TITLES[i] || ("الدفعة " + (i + 1)), amount: i === n - 1 ? t - base * (n - 1) : base, due: "", paid: false, paidAt: "" }); drawRows(); }
    function drawRows() {
      clear(box);
      box.appendChild(h("div", { class: "ins mut" }, h("span", { text: "البيان" }), h("span", { text: "%" }), h("span", { text: "المبلغ" }), h("span", { text: "الاستحقاق" })));
      rows.forEach(function (r, i) {
        var t = h("input", { value: r.title, maxlength: 40 }), pc = h("input", { type: "number", inputmode: "decimal", min: "0", max: "100" }), am = h("input", { type: "number", inputmode: "decimal", min: "0", value: r.amount || "" }), du = h("input", { type: "date", value: r.due || "" });
        function syncPc() { pc.value = total() ? (Math.round(r.amount * 1000 / total()) / 10) : ""; } syncPc();
        t.addEventListener("input", function () { r.title = t.value; });
        am.addEventListener("input", function () { r.amount = num(am.value); syncPc(); sum(); });
        pc.addEventListener("input", function () { r.amount = Math.round(total() * num(pc.value) / 100); am.value = r.amount; sum(); });
        du.addEventListener("change", function () { r.due = du.value; });
        box.appendChild(h("div", { class: "ins" }, t, pc, am, du));
      }); sum();
    }
    function sum() { var s = rows.reduce(function (a, r) { return a + (Number(r.amount) || 0); }, 0), d = total() - s; chk.className = "saved"; chk.textContent = !rows.length ? "" : d === 0 ? "✓ المجموع = " + money(total()) : "المجموع " + money(s) + " ، الفرق " + money(d); if (d !== 0) chk.className = "saved bad"; }
    price.addEventListener("input", function () { var t = total(); if (!rows.length || rows.every(function (r) { return !r.paid; })) equal(); });
    cntSel.addEventListener("change", equal);
    $app.appendChild(box); $app.appendChild(chk);
    $app.appendChild(h("button", { class: "chip", type: "button", text: "توزيع متساوٍ", onclick: equal }));
    if (rows.length) drawRows(); else if (!isNew) drawRows();
    var notes = h("textarea", { maxlength: 2000 }); notes.value = p.notes || ""; notes.addEventListener("input", function () { p.notes = notes.value; });
    $app.appendChild(h("label", { class: "lbl" }, "ملاحظات", notes));
    // ---- ظهور المشروع في أعمال الموقع (الشريط المتحرك) ----
    $app.appendChild(h("div", { class: "sec2", text: "الظهور في الموقع" }));
    var pubBox = h("div", { class: "cd box2" }), pubOn = h("input", { type: "checkbox", checked: !!p.published });
    var pt = h("input", { value: p.pub_title || "", placeholder: p.name || "عنوان العمل", maxlength: 80 }), pc = h("select");
    pt.addEventListener("input", function () { p.pub_title = pt.value; }); pc.addEventListener("change", function () { p.pub_cat = pc.value; });
    var pubFields = h("div", {}, h("label", { class: "lbl" }, "العنوان الذي يراه الزوار (لا تكتب اسم العميل)", pt), h("label", { class: "lbl" }, "القسم", pc), h("div", { class: "mut", text: "تُنشر صورة المشروع فقط مع العنوان، وتُضبط تلقائيًا على مقاس الشريط (الصور الطويلة تظهر كاملة). لا يظهر أي اسم أو رقم أو سعر." }));
    pubFields.hidden = !p.published;
    pubOn.addEventListener("change", function () { p.published = pubOn.checked; pubFields.hidden = !pubOn.checked; });
    pubBox.appendChild(h("label", { class: "rad" }, pubOn, h("span", { text: "إظهار هذا المشروع في أعمال الموقع (الشريط المتحرك)" }))); pubBox.appendChild(pubFields); $app.appendChild(pubBox);
    // ---- ظهور اسم العميل في قسم «عملاؤنا» ----
    var clBox = h("div", { class: "cd box2" }), clOn = h("input", { type: "checkbox", checked: isNew }), clName = h("input", { value: p.company || p.owner || "", placeholder: "الاسم الذي يظهر للزوار (شركة أو اسم)", maxlength: 60 });
    var clFields = h("div", {}, h("label", { class: "lbl" }, "الاسم الظاهر في «عملاؤنا»", clName), h("div", { class: "mut", text: "يظهر الاسم فقط، بدون هاتف أو سعر أو أي بيانات أخرى." }));
    clFields.hidden = !isNew; clOn.addEventListener("change", function () { clFields.hidden = !clOn.checked; });
    clBox.appendChild(h("label", { class: "rad" }, clOn, h("span", { text: "إظهار اسم العميل في قسم «عملاؤنا» بالموقع" }))); clBox.appendChild(clFields); $app.appendChild(clBox);
    if (!isNew) readSite().then(function (d) { var k = clientKey(p), c = d && Array.isArray(d.clients) ? d.clients.filter(function (x) { return x && x.pid === k; })[0] : null; if (c) { clOn.checked = true; clFields.hidden = false; clName.value = c.name; } }).catch(function () {});
    CATS().then(function (cs) { cs.forEach(function (c) { pc.appendChild(h("option", { value: c, text: c, selected: c === p.pub_cat })); }); if (!p.pub_cat && cs.length) p.pub_cat = cs[0]; });
    // ---- بوابة العميل: نسبة الإنجاز والمرحلة ورابط درايف وكود الدخول ----
    $app.appendChild(h("div", { class: "sec2", text: "بوابة العميل" }));
    var pr = h("input", { type: "range", min: 0, max: 100, step: 5, value: +p.progress || 0 }), pro = h("b", { text: (+p.progress || 0) + "%" });
    pr.addEventListener("input", function () { p.progress = +pr.value; pro.textContent = pr.value + "%"; });
    $app.appendChild(h("label", { class: "lbl" }, "نسبة إنجاز المشروع الظاهرة للعميل", h("div", { class: "rw" }, pr, pro)));
    $app.appendChild(fld("المرحلة الحالية (مثال: التصوير، المونتاج، التسليم)", "stage"));
    var dv = h("input", { value: p.drive_url || "", placeholder: "https://drive.google.com/...", dir: "ltr", maxlength: 400 }); dv.addEventListener("input", function () { p.drive_url = dv.value.trim(); });
    $app.appendChild(h("label", { class: "lbl" }, "رابط مجلد صور وفيديوهات المشروع على جوجل درايف (اجعل المشاركة «أي شخص لديه الرابط»)", dv));
    var cc = h("input", { value: p.client_code || "", readonly: "readonly", dir: "ltr", placeholder: "اضغط توليد" });
    $app.appendChild(h("label", { class: "lbl" }, "كود ربط حساب العميل بالمشروع", h("div", { class: "rw" }, cc, h("button", { class: "btn2", type: "button", text: "توليد كود", onclick: function () { p.client_code = genCode(); cc.value = p.client_code; } }))));
    var msg = h("div", { class: "saved" });
    var save = h("button", { class: "btn block", type: "button", text: "حفظ المشروع", onclick: function () {
      if (!p.name.trim()) { msg.className = "saved bad"; msg.textContent = "اكتب اسم المشروع."; return; }
      var t = total(), s = rows.reduce(function (a, r) { return a + (Number(r.amount) || 0); }, 0);
      if (rows.length && Math.round(s) !== Math.round(t)) { msg.className = "saved bad"; msg.textContent = "مجموع الدفعات لا يساوي سعر المشروع."; return; }
      p.price = t; p.installments = rows.map(function (r) { return { title: r.title || "دفعة", amount: Number(r.amount) || 0, due: r.due || "", paid: !!r.paid, paidAt: r.paidAt || "" }; });
      if (p.phone && !/^[\d+\s-]{7,20}$/.test(p.phone)) { msg.className = "saved bad"; msg.textContent = "رقم العميل غير صحيح."; return; }
      if (p.drive_url && !/^https:\/\/(drive|docs)\.google\.com\//i.test(p.drive_url)) { msg.className = "saved bad"; msg.textContent = "رابط درايف يجب أن يبدأ بـ https://drive.google.com/"; return; }
      if (p.location && !httpsUrl(p.location)) { msg.className = "saved bad"; msg.textContent = "رابط الموقع يجب أن يبدأ بـ https://"; return; }
      var noImg = p.published && !p.image && !newFile; if (noImg) p.published = false;
      if (p.published && !p.pub_cat) { msg.className = "saved bad"; msg.textContent = "اختر قسم المشروع في الموقع."; return; }
      save.disabled = true; msg.className = "saved"; msg.textContent = "جارٍ الحفظ...";
      var pubBlob = null;
      var up = newFile ? shrink(newFile, 1200).then(function (b) { pubBlob = b; var path = "p/" + p.id + "-" + Date.now() + ".jpg"; return AUTH.upload(path, b).then(function () { var old = p.image; p.image = path; return old; }); }) : Promise.resolve(null);
      up.then(function (old) {
        var req = isNew ? AUTH.api("/rest/v1/projects", { method: "POST", json: Object.assign({ id: p.id }, pickFields(p)), prefer: "return=minimal" }) : saveProject(p);
        return req.then(function () { if (old) AUTH.removeFile(old); }).then(function () { return syncPublic(p, pubBlob); }).then(function () { return syncClient(p, clOn.checked, clName.value.trim() || p.company || p.owner).catch(function (e) { toast("تعذر تحديث «عملاؤنا»: " + e.message); }); });
      }).then(function () { if (noImg) toast("اتحفظ. النشر في الأعمال محتاج صورة للمشروع."); }).then(loadAll).then(function () { location.hash = "#p/" + p.id; }).catch(function (e) { save.disabled = false; msg.className = "saved bad"; msg.textContent = /\(400\)/.test(e.message) ? "تعذر الحفظ. شغّل ملفي supabase-live.sql و supabase-publish.sql في Supabase أولاً." : e.message; });
    } });
    $app.appendChild(msg); $app.appendChild(save);
    $app.appendChild(h("button", { class: "btn ghost block", type: "button", text: "→ رجوع لمشاريعي", onclick: function () { location.hash = ""; } }));
  }
  function genCode() { var a = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789", o = "", r = new Uint8Array(10); crypto.getRandomValues(r); for (var i = 0; i < 10; i++) o += a[r[i] % a.length]; return o; }
  // ======================= التفاصيل =======================
  function viewDetail(p) {
    CUR = p; clear($app);
    $app.appendChild(h("div", { class: "tb" }, h("a", { class: "ib", href: "#", text: "›", onclick: function (e) { e.preventDefault(); location.hash = ""; } }), gateBtn(), h("h1", { text: p.name }), h("button", { class: "ib", type: "button", text: "✎", "aria-label": "تعديل", onclick: function () { location.hash = "#edit/" + p.id; } })));
    $app.appendChild(navRow("→ رجوع لمشاريعي"));
    var th = null;
    if (p.image) { th = h("button", { class: "pimg th", type: "button", "aria-label": "عرض صورة المشروع" }); imgInto(th, p.image); th.addEventListener("click", function () { openImg(p.image, p.name); }); }
    var paid = paidSum(p), price = Number(p.price) || 0, exp = expSum(p);
    $app.appendChild(h("div", { class: "cd" }, h("div", { class: "rw" }, th, h("div", { class: "t" }, h("b", { text: p.owner || "—" }), h("div", { class: "mut", text: [p.company, [p.city, p.district].filter(Boolean).join("، ")].filter(Boolean).join(" · ") })), h("span", { class: "kd " + kindOf(p), text: kindOf(p) === "old" ? "قديم" : "جديد" }), h("span", { class: "st " + STL[status(p)][1], text: STL[status(p)][0] })),
      h("div", { class: "rw" }, h("div", { class: "t mut", text: "المتبقي من " + money(price) }), h("b", { class: "warn", text: money(Math.max(0, price - paid)) }))));
    var acts = h("div", { class: "act" });
    if (p.phone) { acts.appendChild(h("a", { class: "wa", href: "https://wa.me/" + waPhone(p.phone), target: "_blank", rel: "noopener", text: "واتساب" })); acts.appendChild(h("a", { href: "tel:" + String(p.phone).replace(/[^\d+]/g, ""), text: "📞 اتصال" })); }
    var mapUrl = httpsUrl(p.location) || (p.lat != null && p.lng != null ? "https://www.google.com/maps?q=" + p.lat + "," + p.lng : "") || ((p.district || p.city) ? "https://www.google.com/maps/search/?api=1&query=" + encodeURIComponent([p.name, p.district, p.city].filter(Boolean).join(" ")) : "");
    if (mapUrl) acts.appendChild(h("a", { href: mapUrl, target: "_blank", rel: "noopener", text: "🗺 الخريطة" }));
    $app.appendChild(acts);
    if (p.lat != null && p.lng != null && isFinite(p.lat) && isFinite(p.lng)) {
      $app.appendChild(h("iframe", { class: "map", loading: "lazy", referrerpolicy: "no-referrer", title: "موقع المشروع", src: "https://maps.google.com/maps?q=" + (+p.lat) + "," + (+p.lng) + "&z=16&output=embed" }));
    }
    // بوابة العميل: الكود وإرسال بيانات الدخول
    if (p.client_code) {
      var cl = location.href.replace(/projects\.html.*$/, "client.html");
      var cm = "أهلاً " + (p.owner || "") + "،\nتقدر تتابع مشروعك «" + p.name + "» ودفعاتك وصور المشروع من بوابة العملاء:\n" + cl + "\nسجّل حساب (بريد أو اسم مستخدم) ثم أدخل كود المشروع: " + p.client_code;
      $app.appendChild(h("div", { class: "cd" }, h("div", { class: "rw" }, h("div", { class: "t" }, h("b", { text: "بوابة العميل" }), h("div", { class: "mut", text: "الكود: " + p.client_code + (p.client_uid ? " · العميل ربط حسابه ✓" : " · لم يُربط بعد") + (p.progress ? " · الإنجاز " + p.progress + "%" : "") }))),
        h("div", { class: "act" }, p.phone ? h("a", { class: "wa", href: "https://wa.me/" + waPhone(p.phone) + "?text=" + encodeURIComponent(cm), target: "_blank", rel: "noopener", text: "إرسال بيانات الدخول" }) : null, h("button", { type: "button", text: "نسخ الرسالة", onclick: function () { if (navigator.clipboard) navigator.clipboard.writeText(cm).then(function () { toast("تم النسخ"); }); } }))));
    }
    var tabs = h("div", { class: "tabs" }), body = h("div");
    [["pay", "الدفعات"], ["exp", "المصروفات"], ["note", "ملاحظات"]].forEach(function (t) { tabs.appendChild(h("button", { type: "button", class: TAB === t[0] ? "on" : "", text: t[1], onclick: function () { TAB = t[0]; viewDetail(p); } })); });
    $app.appendChild(tabs); $app.appendChild(body);
    if (TAB === "pay") tabPay(p, body); else if (TAB === "exp") tabExp(p, body); else { body.appendChild(h("div", { class: "cd" }, h("div", { class: "rw" }, h("div", { class: "t", text: p.notes || "لا توجد ملاحظات." })))); }
  }
  function tabPay(p, body) {
    var card = h("div", { class: "cd" }); body.appendChild(card);
    if (!(p.installments || []).length) card.appendChild(h("div", { class: "rw mut", text: "لا توجد دفعات. عدّل المشروع لإضافتها." }));
    (p.installments || []).forEach(function (i, idx) {
      var st = i.paid ? ["مدفوعة", "ok"] : isLate(i) ? ["متأخرة", "late"] : ["قادمة", "up"];
      var r = h("div", { class: "rw" }, h("span", { class: "n", text: idx + 1 }),
        h("div", { class: "t" }, h("div", { text: i.title }), h("div", { class: "mut", text: fdate(i.due) + " · " + money(i.amount) })), h("span", { class: "st " + st[1], text: st[0] }));
      if (!i.paid) r.appendChild(h("button", { class: "mini pri", type: "button", text: "✉ مطالبة", onclick: function () { openClaim(p, idx); } }));
      r.appendChild(h("button", { class: "mini", type: "button", text: i.paid ? "إلغاء" : "تم الدفع", onclick: function () { i.paid = !i.paid; i.paidAt = i.paid ? today() : ""; saveProject(p, ["installments"]).then(function () { viewDetail(p); }).catch(function (e) { toast(e.message); }); } }));
      card.appendChild(r);
    });
  }

  // ---------- المصروفات ----------
  function tabExp(p, body) {
    var paid = paidSum(p), exp = expSum(p), by = {};
    (p.expenses || []).forEach(function (e) { by[e.type] = (by[e.type] || 0) + (Number(e.amount) || 0); });
    body.appendChild(h("div", { class: "sum s3" }, h("div", { class: "cd" }, h("small", { text: "المحصّل" }), h("b", { class: "ok", text: money(paid) })), h("div", { class: "cd" }, h("small", { text: "المصروفات" }), h("b", { class: "bad", text: money(exp) })), h("div", { class: "cd" }, h("small", { text: "صافي الربح" }), h("b", { class: "acc", text: money(paid - exp) }))));
    var tl = {}; types().forEach(function (t) { tl[t.k] = t; });
    var cb = h("div", { class: "cd" }); cb.style.padding = "12px";
    Object.keys(by).forEach(function (k) { var t = tl[k] || { ic: "📦", l: k }, b = h("i"); b.style.width = (exp ? by[k] * 100 / exp : 0) + "%"; cb.appendChild(h("div", { class: "bar" }, h("div", { class: "r" }, h("span", { text: t.ic + " " + t.l }), h("b", { text: money(by[k]) })), h("div", { class: "prog" }, b))); });
    if (Object.keys(by).length) body.appendChild(cb);
    var list = h("div", { class: "cd" }); list.style.marginTop = "10px"; body.appendChild(list);
    var ex = (p.expenses || []).slice().sort(function (a, b) { return (b.date || "").localeCompare(a.date || ""); });
    if (!ex.length) list.appendChild(h("div", { class: "rw mut", text: "لا توجد مصروفات بعد." }));
    ex.forEach(function (e) {
      var t = tl[e.type] || { ic: "📦", l: "أخرى" }, del = h("button", { class: "mini", type: "button", text: "حذف" });
      del.addEventListener("click", function () { if (del.dataset.sure !== "1") { del.dataset.sure = "1"; del.textContent = "تأكيد؟"; return; } p.expenses = p.expenses.filter(function (x) { return x.id !== e.id; }); if (e.receipt) AUTH.removeFile(e.receipt); saveProject(p, ["expenses"]).then(function () { viewDetail(p); }).catch(function (er) { toast(er.message); }); });
      var r = h("div", { class: "rw" }, h("span", { class: "pth", text: t.ic }), h("div", { class: "t" }, h("b", { text: e.desc || t.l }), h("div", { class: "mut", text: t.l + " · " + fdate(e.date) })), h("b", { text: money(e.amount) }));
      r.firstChild.style.width = "40px"; r.firstChild.style.height = "40px"; r.firstChild.style.fontSize = "20px";
      if (e.receipt) r.appendChild(h("button", { class: "mini", type: "button", text: "🧾", "aria-label": "الإيصال", onclick: function () { AUTH.signed(e.receipt).then(function (u) { if (u) window.open(u, "_blank", "noopener"); }); } }));
      r.appendChild(del); list.appendChild(r);
    });
    body.appendChild(h("button", { class: "btn block", type: "button", text: "＋ إضافة مصروف", onclick: function () { openExpense(p); } }));
  }
  function openExpense(p) {
    var sel = types()[0].k, wrap = h("div"), cats = h("div", { class: "cats" });
    function drawCats() { clear(cats); types().forEach(function (t) { cats.appendChild(h("button", { class: "cat" + (sel === t.k ? " on" : ""), type: "button", onclick: function () { sel = t.k; drawCats(); } }, h("span", { text: t.ic }), h("small", { text: t.l }))); }); cats.appendChild(h("button", { class: "cat", type: "button", onclick: function () { newType(); } }, h("span", { text: "＋" }), h("small", { text: "نوع جديد" }))); }
    function newType() { var n = h("input", { placeholder: "اسم النوع الجديد", maxlength: 30 }), go = h("button", { class: "btn block", type: "button", text: "إضافة النوع" });
      var s2 = sheet("نوع مصروف جديد", [n, go]); go.addEventListener("click", function () { var v = n.value.trim(); if (!v) return; var list = types().slice(); var k = "c" + Date.now(); list.push({ k: k, ic: "🏷", l: v }); S.settings.expTypes = list; saveSettings().catch(function () {}); sel = k; s2.close(); drawCats(); }); }
    var desc = h("input", { placeholder: "مثال: طباعة بروفايل 20 نسخة", maxlength: 80 }), amt = h("input", { type: "number", inputmode: "decimal", min: "0", placeholder: "0" }), dt = h("input", { type: "date", value: today() }), file = h("input", { type: "file", accept: "image/*" }), msg = h("div", { class: "saved" });
    var save = h("button", { class: "btn block", type: "button", text: "حفظ المصروف" });
    var s = sheet("إضافة مصروف", [h("div", { class: "lbl", text: "النوع" }), cats, h("label", { class: "lbl" }, "الوصف", desc), h("div", { class: "two" }, h("label", { class: "lbl" }, "المبلغ (ر.س)", amt), h("label", { class: "lbl" }, "التاريخ", dt)), h("label", { class: "lbl" }, "إيصال أو صورة (اختياري)", file), msg, save]); drawCats();
    save.addEventListener("click", function () {
      var a = num(amt.value); if (!(a > 0)) { msg.className = "saved bad"; msg.textContent = "اكتب المبلغ."; return; }
      save.disabled = true; msg.className = "saved"; msg.textContent = "جارٍ الحفظ...";
      var e = { id: uid(), type: sel, desc: desc.value.trim(), amount: a, date: dt.value || today(), receipt: "" };
      var up = file.files[0] ? shrink(file.files[0], 1400).then(function (b) { var path = "r/" + p.id + "-" + Date.now() + ".jpg"; return AUTH.upload(path, b).then(function () { e.receipt = path; }); }) : Promise.resolve();
      up.then(function () { p.expenses = (p.expenses || []).concat([e]); return saveProject(p, ["expenses"]); }).then(function () { s.close(); viewDetail(p); }).catch(function (er) { save.disabled = false; msg.className = "saved bad"; msg.textContent = er.message; });
    });
  }

  // ======================= المطالبة: رسالة نصية / PDF =======================
  // آيبان سعودي: 24 خانة (SA + رقمان + 22) والتحقق بخوارزمية mod-97 لمنع أي خطأ في النسخ
  function ibanClean(v) { return String(v || "").replace(/\s+/g, "").toUpperCase(); }
  function ibanOk(v) {
    v = ibanClean(v); if (!/^SA\d{22}$/.test(v)) return false;
    var r = v.slice(4) + v.slice(0, 4), rem = 0; for (var i = 0; i < r.length; i++) { var c = r.charCodeAt(i), d = c >= 65 ? String(c - 55) : r[i]; for (var k = 0; k < d.length; k++) rem = (rem * 10 + (+d[k])) % 97; }
    return rem === 1;
  }
  function ibanFmt(v) { return ibanClean(v).replace(/(.{4})/g, "$1 ").trim(); }
  function bankText() {
    var b = S.settings.bank || {}, l = [];
    if (b.bank) l.push("البنك: " + b.bank); if (b.holder) l.push("اسم المستفيد: " + b.holder);
    if (b.account) l.push("رقم الحساب: " + b.account);
    if (b.iban) l.push("الآيبان: " + ibanClean(b.iban));
    return l.join("\n");
  }
  function fill(t, v) { t = String(t).replace(/(?:الأستاذ المكرم|الاستاذ المكرم|أستاذ|استاذ)\s*\/\s*\{الاسم\}/g, "{المخاطب}"); return t.replace(/\{([^}]+)\}/g, function (m, k) { return v[k] != null ? v[k] : m; }); }
  // gs = [{ p: مشروع, idxs: [أرقام الدفعات المطلوبة] }] ويمكن أن تشمل أكثر من مشروع لنفس العميل
  function vars(gs, due) {
    var amt = 0, price = 0, paid = 0, names = [], nm = [];
    gs.forEach(function (g) {
      var ins = g.p.installments; price += Number(g.p.price) || 0; paid += paidSum(g.p); if (nm.indexOf(g.p.name) < 0) nm.push(g.p.name);
      g.idxs.forEach(function (i) { amt += Number(ins[i].amount) || 0; names.push("الدفعة " + (ORD[i] || (i + 1)) + (ins[i].title ? " (" + ins[i].title + ")" : "") + (gs.length > 1 ? " من مشروع " + g.p.name : "")); });
    });
    var p = gs[0].p;
    return { "المخاطب": p.company ? "السادة / " + p.company : (p.owner ? "الأستاذ المكرم / " + p.owner : "عميلنا العزيز"), "الاسم": p.company || p.owner || "العميل", "المشروع": nm.join(" و"), "الدفعة": names.join(" و"), "المبلغ": money(amt), "الموعد": fdate(due), "المتبقي": money(Math.max(0, price - paid - amt)), "الإجمالي": money(price), "بيانات التحويل": bankText(), _amt: amt, _price: price, _paid: paid };
  }
  // مشاريع أخرى لنفس العميل: نفس رقم الجوال، أو نفس الاسم عند غياب الرقم
  function sameClient(a, b) {
    var pa = String(a.phone || "").replace(/\D/g, "").slice(-9), pb = String(b.phone || "").replace(/\D/g, "").slice(-9);
    if (pa && pb) return pa === pb;
    return !!(a.owner && b.owner && a.owner.trim() === b.owner.trim());
  }
  function openClaim(p, first) {
    var ins = p.installments, due = h("input", { type: "date", value: ins[first].due || today() }), mode = "msg";
    var others = S.projects.filter(function (x) { return x.id !== p.id && sameClient(p, x) && (x.installments || []).some(function (i) { return !i.paid; }); });
    var checks = {}, list = h("div");
    function block(pr, open) {
      checks[pr.id] = {};
      var inner = h("div");
      (pr.installments || []).forEach(function (i, idx) {
        if (i.paid) return;
        var c = h("input", { type: "checkbox", checked: pr.id === p.id && idx === first }); c.addEventListener("change", render); checks[pr.id][idx] = c;
        inner.appendChild(h("label", { class: "rad" }, c, h("span", { text: "الدفعة " + (ORD[idx] || idx + 1) + " · " + money(i.amount) + " · " + fdate(i.due) })));
      });
      if (!open) return h("details", { class: "pj-more" }, h("summary", { text: "مشروع آخر لنفس العميل: " + pr.name }), inner);
      return h("div", {}, others.length ? h("div", { class: "mut", text: "مشروع: " + pr.name }) : null, inner);
    }
    list.appendChild(block(p, true));
    if (others.length) { list.appendChild(h("div", { class: "lbl", text: "مشاريع أخرى لنفس العميل (اختر منها ما تريد المطالبة به في نفس الرسالة)" })); others.forEach(function (o) { list.appendChild(block(o, false)); }); }
    due.addEventListener("change", render);
    // المجموعات المختارة حالياً
    function gsel() {
      var out = [];
      [p].concat(others).forEach(function (pr) { var ix = Object.keys(checks[pr.id] || {}).map(Number).filter(function (k) { return checks[pr.id][k].checked; }); if (ix.length) out.push({ p: pr, idxs: ix }); });
      return out;
    }
    var tabs = h("div", { class: "tabs" }), area = h("div"), saved = h("div", { class: "saved" });
    [["msg", "💬 رسالة نصية"], ["pdf", "📄 خطاب PDF"]].forEach(function (t) { tabs.appendChild(h("button", { type: "button", class: mode === t[0] ? "on" : "", text: t[1], onclick: function () { mode = t[0]; Array.prototype.forEach.call(tabs.children, function (b, k) { b.className = (k === (t[0] === "msg" ? 0 : 1)) ? "on" : ""; }); render(); } })); });
    function varChips(ta) { var w = h("div", { class: "vars" }); ["المخاطب", "الاسم", "المشروع", "الدفعة", "المبلغ", "الموعد", "المتبقي", "الإجمالي", "بيانات التحويل"].forEach(function (k) { w.appendChild(h("button", { class: "mini", type: "button", text: "{" + k + "}", onclick: function () { var s = ta.selectionStart, e = ta.selectionEnd; ta.setRangeText("{" + k + "}", s, e, "end"); ta.dispatchEvent(new Event("input")); ta.focus(); } })); }); return w; }
    function editor(key, def, label) {
      var ta = h("textarea"); ta.value = tpl(key, def);
      var prev = h("div", { class: "bub" });
      function upd() { var g = gsel(); prev.textContent = fill(ta.value, vars(g.length ? g : [{ p: p, idxs: [first] }], due.value.trim() ? due.value : "")).split("\n").filter(function (l, i, a) { return l.trim() || (a[i - 1] || "").trim(); }).join("\n"); }
      ta.addEventListener("input", function () { S.settings[key] = ta.value; saved.textContent = "يُحفظ تلقائياً..."; saveSettingsSoon(function () { saved.textContent = "تم الحفظ ✓"; }); upd(); });
      upd(); return { ta: ta, prev: prev, upd: upd, node: [h("div", { class: "lbl", text: label }), varChips(ta), ta, h("div", { class: "lbl", text: "المعاينة" }), prev, h("button", { class: "mini", type: "button", text: "إعادة الصيغة الأصلية", onclick: function () { ta.value = def; S.settings[key] = ""; ta.dispatchEvent(new Event("input")); } })] };
    }
    function render() {
      clear(area); var gs = gsel(); if (!gs.length) { area.appendChild(h("div", { class: "emp", text: "اختر دفعة واحدة على الأقل." })); return; }
      if (mode === "msg") {
        var e = editor("msgTpl", DEF_MSG, "نص الرسالة (المتغيرات بين أقواس تتبدّل تلقائياً)"); add(area, e.node);
        var text = function () { return e.prev.textContent; };
        add(area, h("div", { class: "act" }, h("button", { class: "wa", type: "button", text: "واتساب", onclick: function () { if (!p.phone) { toast("لا يوجد رقم للعميل"); return; } window.open("https://wa.me/" + waPhone(p.phone) + "?text=" + encodeURIComponent(text()), "_blank", "noopener"); } }),
          h("button", { type: "button", text: "SMS", onclick: function () { if (!p.phone) { toast("لا يوجد رقم للعميل"); return; } location.href = "sms:" + String(p.phone).replace(/[^\d+]/g, "") + "?&body=" + encodeURIComponent(text()); } }),
          h("button", { type: "button", text: "نسخ", onclick: function () { (navigator.clipboard ? navigator.clipboard.writeText(text()) : Promise.reject()).then(function () { toast("تم النسخ"); }).catch(function () { toast("تعذر النسخ"); }); } })));
      } else {
        var a = editor("letterIntro", DEF_INTRO, "مقدمة الخطاب"), b = editor("letterOutro", DEF_OUTRO, "خاتمة الخطاب"); add(area, a.node); add(area, b.node);
        var IOS = /iPad|iPhone|iPod/.test(navigator.userAgent) || (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1);
        var fname = IOS ? "Alfayz-Claim-" + today().replace(/[^\d]/g, "") + ".pdf" : "مطالبة - " + (p.company || p.owner || p.name).replace(/[\\/:*?"<>|]/g, "") + ".pdf";
        var ready = {};
        function mk(btn, label, after) {
          if (ready[label]) { var rf = ready[label]; ready[label] = null; btn.classList.remove("rdy"); btn.textContent = btn.dataset.t0; try { var rr = after(rf); if (rr && rr.catch) rr.catch(function (e) { if (!e || e.name !== "AbortError") toast(e && e.message ? e.message : "تعذر الإرسال"); }); } catch (e) { toast(e.message); } return; }
          btn.disabled = true; var t0 = btn.textContent; btn.textContent = "جارٍ تجهيز الـ PDF...";
          btn.dataset.t0 = t0;
          letterPdf(gsel(), due.value).then(function (bl) { var f = new File([bl], fname, { type: "application/pdf" }); if (IOS && !window.Capacitor) { ready[label] = f; btn.disabled = false; btn.classList.add("rdy"); btn.textContent = "✅ الملف جاهز، دوس هنا " + (label === "dl" ? "للحفظ" : "للإرسال"); return "keep"; } return after(f); })
            .catch(function (e) { if (e && e.name === "AbortError") return; toast(e && e.message ? e.message : "تعذر إنشاء الـ PDF"); })
            .then(function (k) { if (k === "keep") return; btn.disabled = false; btn.textContent = t0; });
        }
        function dl(f) { var u = URL.createObjectURL(f), a = document.createElement("a"); a.href = u; a.download = f.name; document.body.appendChild(a); a.click(); a.remove(); setTimeout(function () { URL.revokeObjectURL(u); }, 4000); }
        var sendBtn = h("button", { class: "btn block", type: "button", text: "📤 إرسال PDF للعميل" });
        sendBtn.addEventListener("click", function () { mk(sendBtn, "send", function (f) {
          var ns = nativeShare(f, "مطالبة مالية"); if (ns) return ns;
          if (navigator.canShare && navigator.canShare({ files: [f] })) return navigator.share({ files: [f], title: "مطالبة مالية" });
          dl(f); toast("تم تنزيل الملف. أرسله للعميل من واتساب أو من التنزيلات.");
          if (p.phone) setTimeout(function () { window.open("https://wa.me/" + waPhone(p.phone), "_blank", "noopener"); }, 700);
        }); });
        var dlBtn = h("button", { class: "btn ghost block", type: "button", text: "⬇ تنزيل PDF" });
        dlBtn.addEventListener("click", function () { mk(dlBtn, "dl", function (f) { var ns = nativeShare(f, "حفظ الملف"); if (ns) return ns; if (IOS && navigator.canShare && navigator.canShare({ files: [f] })) return navigator.share({ files: [f], title: "حفظ الملف" }); dl(f); toast("تم تنزيل الملف"); }); });
        add(area, sendBtn); add(area, dlBtn);
        add(area, h("button", { class: "btn ghost block", type: "button", text: "🖨 طباعة (للكمبيوتر)", onclick: function () { buildLetter(gsel(), due.value); setTimeout(function () { window.print(); }, 150); } }));
        add(area, h("div", { class: "mut", text: "زر الإرسال يفتح قائمة المشاركة (واتساب وغيره) بملف PDF جاهز. لو جهازك لا يدعم المشاركة ينزّل الملف ويفتح محادثة العميل." }));
      }
    }
    var bk = S.settings.bank || {}, bankCard = null;
    if (bk.iban || bk.qr) {
      var bad = bk.iban && !ibanOk(bk.iban), copyBtn = bk.iban ? h("button", { type: "button", text: "نسخ الآيبان", onclick: function () { (navigator.clipboard ? navigator.clipboard.writeText(ibanClean(bk.iban)) : Promise.reject()).then(function () { toast("تم نسخ الآيبان"); }).catch(function () { toast("تعذر النسخ"); }); } }) : null;
      var shareBtn = bk.qr ? h("button", { type: "button", text: "إرسال صورة الباركود", onclick: function () {
        fetch(bk.qr).then(function (r) { return r.blob(); }).then(function (bl) {
          var f = new File([bl], "alfayz-bank-qr.png", { type: "image/png" });
          var ns = nativeShare(f, "بيانات الحساب"); if (ns) return ns;
          if (navigator.canShare && navigator.canShare({ files: [f] })) return navigator.share({ files: [f], title: "بيانات الحساب" });
          var a = document.createElement("a"); a.href = bk.qr; a.download = "alfayz-bank-qr.png"; document.body.appendChild(a); a.click(); a.remove(); toast("تم تنزيل الصورة، أرسلها للعميل");
        }).catch(function () {});
      } }) : null;
      bankCard = h("div", { class: "cd bnk" }, bk.qr ? h("img", { src: bk.qr, alt: "باركود الحساب", width: 96, height: 96 }) : null,
        h("div", { class: "t" }, h("b", { text: "بيانات التحويل المرفقة" }), bk.holder ? h("div", { text: bk.holder }) : null, bk.account ? h("div", { class: "mut", dir: "ltr", text: bk.account }) : null, bk.iban ? h("div", { class: bad ? "warn" : "ok", dir: "ltr", text: ibanFmt(bk.iban) + (bad ? "  ⚠ غير صحيح" : "  ✓") }) : null),
        h("div", { class: "act" }, copyBtn, shareBtn));
    } else bankCard = h("div", { class: "cd mut", text: "لم تُضف بيانات الحساب بعد. أضفها من ⚙ الإعدادات لتظهر في الرسالة والخطاب." });
    var s = sheet("مطالبة بالدفع", [h("div", { class: "lbl", text: "الدفعات المطلوبة" }), list, h("label", { class: "lbl" }, "آخر موعد للسداد", due), bankCard, tabs, area, saved]); render();
  }
  // بلوك بيانات السداد في الخطاب: نص الحساب + الباركود
  function bankBlock(b) {
    if (!(b.bank || b.holder || b.account || b.iban || b.qr)) return null;
    var rows = h("div", { class: "bk-rows" }, h("b", { text: "بيانات السداد" }));
    if (b.holder) rows.appendChild(h("div", { text: "اسم المستفيد: " + b.holder }));
    if (b.bank) rows.appendChild(h("div", { text: "البنك: " + b.bank }));
    if (b.account) rows.appendChild(h("div", {}, "رقم الحساب: ", h("span", { class: "num", dir: "ltr", text: b.account })));
    if (b.iban) rows.appendChild(h("div", {}, "الآيبان: ", h("span", { class: "num", dir: "ltr", text: ibanFmt(b.iban) })));
    var box = h("div", { class: "bank bk" }, rows);
    if (b.qr && /^data:image\/png;base64,/.test(b.qr)) box.appendChild(h("div", { class: "bk-qr" }, h("img", { src: b.qr, alt: "باركود الحساب", width: 110, height: 110 }), h("div", { text: "امسح الباركود من تطبيق بنكك لإضافة المستفيد" })));
    return box;
  }
  // داخل تطبيق أندرويد (Capacitor) مشاركة الملفات الأصلية: نكتب الملف مؤقتًا ثم نفتح قائمة المشاركة
  function nativeShare(file, title) {
    var C = window.Capacitor, P = C && C.Plugins;
    if (!(C && C.isNativePlatform && C.isNativePlatform() && P && P.Filesystem && P.Share)) return null;
    return new Promise(function (res, rej) { var r = new FileReader(); r.onload = function () { res(String(r.result).split(",")[1]); }; r.onerror = rej; r.readAsDataURL(file); })
      .then(function (b64) { return P.Filesystem.writeFile({ path: file.name.replace(/[^\w.\u0600-\u06FF -]/g, "_"), data: b64, directory: "CACHE" }); })
      .then(function (w) { return P.Share.share({ title: title, url: w.uri, dialogTitle: title }); });
  }
  // ---- توليد ملف PDF حقيقي (الخطاب يُرسم كصورة عالية الدقة داخل صفحات A4) ----
  function makePdf(pages) {
    var enc = new TextEncoder(), chunks = [], off = 0, xref = [];
    function put(x) { var b = typeof x === "string" ? enc.encode(x) : x; chunks.push(b); off += b.length; }
    function obj(n, body, stream) { xref[n] = off; put(n + " 0 obj\n" + body); if (stream) { put("\nstream\n"); put(stream); put("\nendstream"); } put("\nendobj\n"); }
    var n = pages.length, kids = []; for (var i = 0; i < n; i++) kids.push((3 + i * 3) + " 0 R");
    put("%PDF-1.4\n"); obj(1, "<< /Type /Catalog /Pages 2 0 R >>"); obj(2, "<< /Type /Pages /Kids [" + kids.join(" ") + "] /Count " + n + " >>");
    pages.forEach(function (pg, i) {
      var base = 3 + i * 3, content = "q 595.28 0 0 841.89 0 0 cm /Im0 Do Q";
      obj(base, "<< /Type /Page /Parent 2 0 R /MediaBox [0 0 595.28 841.89] /Resources << /XObject << /Im0 " + (base + 2) + " 0 R >> >> /Contents " + (base + 1) + " 0 R >>");
      obj(base + 1, "<< /Length " + content.length + " >>", content);
      obj(base + 2, "<< /Type /XObject /Subtype /Image /Width " + pg.w + " /Height " + pg.h + " /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode /Length " + pg.data.length + " >>", pg.data);
    });
    var xs = off, total = 3 + n * 3; put("xref\n0 " + total + "\n0000000000 65535 f \n");
    for (var k = 1; k < total; k++) put(("0000000000" + xref[k]).slice(-10) + " 00000 n \n");
    put("trailer\n<< /Size " + total + " /Root 1 0 R >>\nstartxref\n" + xs + "\n%%EOF");
    return new Blob(chunks, { type: "application/pdf" });
  }
  function letterPdf(gs, due) {
    var box = document.getElementById("pdfBox");
    if (typeof html2canvas !== "function") return Promise.reject(new Error("مكتبة PDF لم تُحمّل. حدّث الصفحة."));
    buildLetter(gs, due, box);
    var fp = document.fonts && document.fonts.ready ? document.fonts.ready : Promise.resolve();
    return fp.then(function () { return new Promise(function (r) { setTimeout(r, 150); }); }).then(function () {
      return html2canvas(box, { scale: 2, backgroundColor: "#ffffff", logging: false, windowWidth: 794, onclone: function (d) { var e = d.getElementById("pdfBox"); if (e) { e.style.left = "0"; e.style.position = "absolute"; } } });
    }).then(function (cv) {
      var W = 794 * 2, H = 1123 * 2, M = 48 * 2, usable = H - 2 * M, pages = [], y = 0, jobs = [];
      // نقاط القطع المسموحة: نهايات العناصر وصفوف الجدول، حتى لا يُقطع صندوق أو صف بين صفحتين
      var top0 = box.getBoundingClientRect().top, cuts = [];
      box.querySelectorAll(".lt > *, .lt tr").forEach(function (e) { cuts.push(Math.round((e.getBoundingClientRect().bottom - top0) * 2)); });
      cuts.sort(function (a, b) { return a - b; });
      while (y < cv.height - 4) {
        var lim = y + usable, best = 0;
        if (lim >= cv.height) { jobs.push([y, cv.height - y]); break; }
        cuts.forEach(function (b) { if (b > y + usable * 0.45 && b <= lim && b > best) best = b; });
        var end = best || lim; jobs.push([y, end - y]); y = end;
      }
      return jobs.reduce(function (pr, jb) {
        var y0 = jb[0];
        return pr.then(function () {
          var pc = document.createElement("canvas"); pc.width = W; pc.height = H; var x = pc.getContext("2d"); x.fillStyle = "#fff"; x.fillRect(0, 0, W, H);
          var sh = jb[1]; x.drawImage(cv, 0, y0, cv.width, sh, 0, M, W, sh);
          return new Promise(function (res) { pc.toBlob(res, "image/jpeg", 0.92); }).then(function (b) { return b.arrayBuffer(); }).then(function (ab) { pages.push({ data: new Uint8Array(ab), w: W, h: H }); });
        });
      }, Promise.resolve()).then(function () { clear(box); return makePdf(pages); });
    });
  }
  function buildLetter(gs, due, target) {
    var $out = target || $print;
    var v = vars(gs, due), multi = gs.length > 1, p = gs[0].p, price = v._price, paid = v._paid;
    var d = new Date(), ref = d.getFullYear() + "-" + p.id.slice(0, 4).toUpperCase() + "-" + gs.map(function (g) { return g.idxs.map(function (i) { return i + 1; }).join(""); }).join("_");
    var t = h("table"), thead = h("tr"); ["الدفعة", "الاستحقاق", "التاريخ", "المبلغ (ر.س)", "الحالة"].forEach(function (x) { thead.appendChild(h("th", { text: x })); }); t.appendChild(thead);
    gs.forEach(function (g) {
      if (multi) { var hr = h("tr", { class: "ptr" }), th = h("td", { text: "مشروع: " + g.p.name }); th.setAttribute("colspan", "5"); hr.appendChild(th); t.appendChild(hr); }
      g.p.installments.forEach(function (i, k) { var on = g.idxs.indexOf(k) >= 0, tr = h("tr", { class: on ? "due" : "" }); [ORD[k] || k + 1, i.title, i.due ? fdate(i.due) : "—", Number(i.amount).toLocaleString("en-US"), i.paid ? "مدفوعة" : on ? "مطلوبة" : "قادمة"].forEach(function (x) { tr.appendChild(h("td", { text: x })); }); t.appendChild(tr); });
    });
    var recip = [];
    if (p.company) recip.push({ t: "السادة / " + p.company, c: "rn" });
    if (p.owner) recip.push({ t: (p.company ? "عناية الأستاذ المكرم / " : "الأستاذ المكرم / ") + p.owner, c: p.company ? "" : "rn" });
    var loc = [p.city, p.district].filter(Boolean).join("، "); if (loc) recip.push({ t: loc, c: "rs" }); if (p.phone) recip.push({ t: "جوال: " + p.phone, c: "rs" });
    var bank = S.settings.bank || {};
    clear($out);
    $out.appendChild(h("div", { class: "lt" }, h("div", { class: "bar2" }), h("h1", { text: "خطاب مطالبة مالية" }),
      h("div", { class: "m" }, h("span", { text: "التاريخ: " + fdate(today()) }), h("span", { text: "الرقم المرجعي: " + ref })),
      h("div", { class: "rc" }, recip.map(function (r) { return h("div", { class: r.c, text: r.t }); })), h("p", { text: fill(tpl("letterIntro", DEF_INTRO), v) }), t,
      h("div", { class: "box" }, h("div", {}, h("div", { text: "المبلغ المطلوب سداده" }), h("b", { text: money(v._amt) }), h("div", { text: "فقط " + words(v._amt) + " ريال سعودي لا غير" })), h("div", {}, h("div", { text: "إجمالي " + (multi ? "المشاريع" : "المشروع") + ": " + money(price) }), h("div", { text: "المدفوع: " + money(paid) }), h("div", { text: "المتبقي: " + money(Math.max(0, price - paid)) }))),
      bankBlock(bank),
      h("p", { text: fill(tpl("letterOutro", DEF_OUTRO), v) })));
  }

  // ======================= الإعدادات =======================
  function qrFromFile(file) {
    return createImageBitmap(file).then(function (b) {
      var side = Math.min(b.width, b.height), c = document.createElement("canvas"); c.width = c.height = 400;
      c.getContext("2d").drawImage(b, (b.width - side) / 2, (b.height - side) / 2, side, side, 0, 0, 400, 400); return c.toDataURL("image/png");
    });
  }
  function openSettings() {
    var b = S.settings.bank || {}; S.settings.bank = b; var saved = h("div", { class: "saved" });
    function touch() { saved.textContent = "يُحفظ تلقائياً..."; saveSettingsSoon(function () { saved.textContent = "تم الحفظ ✓"; }); }
    function f(label, get, set, dir, max) { var i = h("input", { value: get() || "", maxlength: max || 60, dir: dir || null }); i.addEventListener("input", function () { set(i.value); touch(); }); return h("label", { class: "lbl" }, label, i); }
    var chk = h("div", { class: "saved" });
    function ck() { var v = ibanClean(b.iban); chk.className = "saved" + (v && !ibanOk(v) ? " bad" : ""); chk.textContent = !v ? "" : ibanOk(v) ? "✓ الآيبان صحيح (24 خانة ويجتاز فحص التحقق)" : "⚠ الآيبان غير صحيح. راجع الأرقام (يجب SA ثم 22 رقماً)"; }
    var ib = f("رقم الآيبان", function () { return b.iban; }, function (v) { b.iban = ibanClean(v); ck(); }, "ltr", 40); ck();
    var qrBox = h("div", { class: "qrset" }), file = h("input", { type: "file", accept: "image/*" });
    function drawQr() { clear(qrBox); if (b.qr && /^data:image\/png;base64,/.test(b.qr)) { var im = h("img", { src: b.qr, alt: "باركود الحساب", width: 120, height: 120 }); qrBox.appendChild(im); qrBox.appendChild(h("button", { class: "mini", type: "button", text: "حذف الباركود", onclick: function () { delete b.qr; drawQr(); touch(); } })); } else qrBox.appendChild(h("div", { class: "mut", text: "لا يوجد باركود." })); }
    file.addEventListener("change", function () { if (!file.files[0]) return; qrFromFile(file.files[0]).then(function (u) { b.qr = u; drawQr(); touch(); }).catch(function () { toast("تعذر قراءة الصورة"); }); }); drawQr();
    sheet("إعدادات الخطابات", [
      h("p", { class: "mut", text: "تظهر هذه البيانات في الخطاب والرسالة. لا يُكتب اسم أي شركة تلقائياً." }),
      f("اسم البنك (اختياري)", function () { return b.bank; }, function (v) { b.bank = v; }), f("اسم المستفيد (صاحب الحساب)", function () { return b.holder; }, function (v) { b.holder = v; }),
      f("رقم الحساب", function () { return b.account; }, function (v) { b.account = v.replace(/[^\d]/g, ""); }, "ltr", 30), ib, chk,
      h("div", { class: "lbl", text: "باركود الحساب (صورة QR من تطبيق البنك)" }), qrBox, file,
      saved,
      h("button", { class: "btn ghost block", type: "button", text: "إعادة كل القوالب للصيغة الأصلية", onclick: function () { ["msgTpl", "letterIntro", "letterOutro"].forEach(function (k) { delete S.settings[k]; }); saveSettings().then(function () { toast("تمت الإعادة"); }); } })]);
  }

  // ======================= التوجيه =======================
  function route() {
    var hh = location.hash.replace(/^#/, ""), m;
    document.querySelectorAll(".ov").forEach(function (o) { o.remove(); });
    window.scrollTo(0, 0);
    if (hh === "new") return viewForm(null);
    if ((m = hh.match(/^edit\/(.+)$/))) { var e = S.projects.filter(function (x) { return x.id === m[1]; })[0]; return e ? viewForm(e) : viewList(); }
    if ((m = hh.match(/^p\/(.+)$/))) { var p = S.projects.filter(function (x) { return x.id === m[1]; })[0]; if (p) { if (!CUR || CUR.id !== p.id) TAB = "pay"; return viewDetail(p); } }
    viewList();
  }
  window.addEventListener("hashchange", route);
  clear($app); $app.appendChild(h("div", { class: "emp", text: "جارٍ التحميل..." }));
  AUTH.restore().then(function (ok) {
    if (!ok) { location.replace("gate.html"); return; }
    return loadAll().then(loadNotes).then(route).catch(function (e) { clear($app); $app.appendChild(h("div", { class: "emp" }, h("p", { text: e.message }), h("a", { class: "btn", href: "gate.html", text: "العودة للبوابة" }))); });
  });
  if ("serviceWorker" in navigator) addEventListener("load", function () { navigator.serviceWorker.register("sw.js").catch(function () {}); });
})();
