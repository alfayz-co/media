(function () {
  "use strict";
  var C0 = window.CONFIG, A = window.ALF;
  var $ = function (s, r) { return (r || document).querySelector(s); };
  function el(tag, cls, text) { var n = document.createElement(tag); if (cls) n.className = cls; if (text != null) n.textContent = text; return n; }
  function btn(text, cls, fn) { var b = el("button", cls, text); b.type = "button"; if (fn) b.addEventListener("click", fn); return b; }
  document.querySelectorAll("[data-cfg]").forEach(function (n) { n.textContent = C0[n.dataset.cfg] || ""; });

  var URL_ = (C0.supabaseUrl || "").replace(/\/+$/, ""), KEY = C0.supabaseKey || "";
  var PUB = URL_ + "/storage/v1/object/public/media/";
  var MAX_VIDEO = 50 * 1024 * 1024;
  var sess = null; // {access, refresh}
  var RAW = {};    // الإعدادات المحفوظة فقط
  var M = C0;      // الإعدادات الفعلية = الافتراضية + المحفوظة
  if (!URL_ || !KEY) $("#cfgWarn").hidden = false;

  // ---------- الجلسة ----------
  function saveSess(remember) { try { var v = JSON.stringify(sess); sessionStorage.setItem("alf_s", v); if (remember) localStorage.setItem("alf_s", v); else localStorage.removeItem("alf_s"); } catch (e) {} }
  function loadSess() { try { var v = localStorage.getItem("alf_s") || sessionStorage.getItem("alf_s"); return v ? JSON.parse(v) : null; } catch (e) { return null; } }
  function clearSess() { sess = null; try { sessionStorage.removeItem("alf_s"); localStorage.removeItem("alf_s"); } catch (e) {} }

  function auth(grant, body) {
    return fetch(URL_ + "/auth/v1/token?grant_type=" + grant, { method: "POST", headers: { apikey: KEY, "Content-Type": "application/json" }, body: JSON.stringify(body) })
      .then(function (r) { return r.json().then(function (j) { if (!r.ok || !j.access_token) throw new Error(r.status === 400 ? "اسم المستخدم أو كلمة المرور غير صحيحة." : "تعذر تسجيل الدخول."); return j; }); });
  }
  // طلب موثّق مع تجديد تلقائي للجلسة عند انتهائها
  function api(path, opt, retry) {
    opt = opt || {};
    var h = { apikey: KEY, Authorization: "Bearer " + sess.access };
    if (opt.json) { h["Content-Type"] = "application/json"; h.Prefer = "return=representation"; }
    if (opt.type) h["Content-Type"] = opt.type;
    if (opt.prefer) h.Prefer = opt.prefer;
    return fetch(URL_ + path, { method: opt.method || "GET", headers: h, body: opt.json ? JSON.stringify(opt.json) : opt.body }).then(function (r) {
      if ((r.status === 401 || (r.status === 400 && path.indexOf("/storage/") === 0)) && !retry && sess.refresh) {
        return auth("refresh_token", { refresh_token: sess.refresh }).then(function (j) { sess = { access: j.access_token, refresh: j.refresh_token }; saveSess(!!localStorage.getItem("alf_s")); return api(path, opt, true); });
      }
      if (r.status === 401 || r.status === 403) throw new Error("لا تملك صلاحية التعديل. سجّل الدخول من جديد.");
      if (r.status === 404 && path.indexOf("site_settings") >= 0) throw new Error("شغّل ملف supabase-update.sql في Supabase أولاً.");
      if (!r.ok) throw new Error(path.indexOf("/rest/v1/works") === 0 && r.status === 400 ? "تعذر الحفظ. شغّل ملف supabase-update.sql أولاً." : "حدث خطأ (" + r.status + "). حاول مرة أخرى.");
      return r.status === 204 ? [] : r.text().then(function (t) { try { return JSON.parse(t); } catch (e) { return t; } });
    });
  }
  function readRows(t) { return fetch(URL_ + "/rest/v1/" + t + "?select=*&order=created_at.desc", { headers: { apikey: KEY, Authorization: "Bearer " + sess.access } }).then(function (r) { if (!r.ok) throw new Error("تعذر قراءة البيانات. تأكد من تشغيل ملف SQL."); return r.json(); }); }

  // ---------- ملفات ----------
  function safeName(name, ext) { return Date.now() + "-" + String(name || "file").replace(/\.[^.]+$/, "").replace(/[^\w]+/g, "-").replace(/^-+|-+$/g, "").slice(0, 24) + "." + ext; }
  // الصور العادية JPEG، والشعارات PNG للحفاظ على الشفافية
  function shrinkImage(file, max, mime) {
    max = max || 1600; mime = mime || "image/jpeg";
    return createImageBitmap(file).then(function (bmp) {
      var k = Math.min(1, max / Math.max(bmp.width, bmp.height));
      var c = document.createElement("canvas"); c.width = Math.round(bmp.width * k); c.height = Math.round(bmp.height * k);
      c.getContext("2d").drawImage(bmp, 0, 0, c.width, c.height);
      return new Promise(function (res, rej) { c.toBlob(function (b) { b ? res(b) : rej(new Error("تعذر قراءة الصورة.")); }, mime, 0.82); });
    });
  }
  function upload(path, blob, type) { return api("/storage/v1/object/media/" + path, { method: "POST", body: blob, type: type }).then(function () { return PUB + path; }); }
  function uploadImage(file, folder, max, mime) {
    var png = mime === "image/png";
    return shrinkImage(file, max, mime).then(function (b) { return upload(folder + "/" + safeName(file.name, png ? "png" : "jpg"), b, png ? "image/png" : "image/jpeg"); });
  }
  function removeObj(url) {
    if (!url || String(url).indexOf(PUB) !== 0) return Promise.resolve();
    return api("/storage/v1/object/media/" + url.slice(PUB.length), { method: "DELETE" }).catch(function () {});
  }
  function ytId(u) { var m = String(u || "").match(/^[\w-]{11}$/) || String(u).match(/(?:youtu\.be\/|v=|embed\/|shorts\/)([\w-]{11})/); return m ? (m[1] || m[0]) : null; }
  var LINK_NAME = { youtube: "يوتيوب", tiktok: "تيك توك", instagram: "إنستجرام", vimeo: "فيمو", facebook: "فيسبوك", link: "رابط" };
  function typeName(t) { return t === "image" ? "صورة" : t === "video" ? "فيديو" : (LINK_NAME[t] || t); }

  // ---------- واجهة ----------
  var busy = false;
  function msg(t, err) { var m = $("#msg"); m.textContent = t; m.className = "msg" + (err ? " err" : ""); if (t) m.scrollIntoView({ block: "nearest" }); }
  function lock(b, on) { busy = on; if (b) b.disabled = on; }
  function confirmBtn(b, fn) {
    b.addEventListener("click", function () {
      if (busy) return;
      if (b.dataset.sure !== "1") { b.dataset.sure = "1"; b.textContent = "تأكيد الحذف؟"; setTimeout(function () { b.dataset.sure = ""; b.textContent = "حذف"; }, 4000); return; }
      fn(b);
    });
  }
  function catSelect(sel, cur) {
    sel.textContent = ""; if (sel.id === "wCat") setTimeout(syncWPlat, 0);
    var seen = false;
    M.services.forEach(function (s) { var o = el("option", "", s.title); o.value = s.title; if (s.title === cur) { o.selected = true; seen = true; } sel.appendChild(o); });
    if (cur && !seen) { var o2 = el("option", "", cur); o2.value = cur; o2.selected = true; sel.appendChild(o2); }
  }
  // منصة العمل (لخدمة ليها بنود): بتتحفظ في site_settings.data.workPlat = { رقم العمل: رقم البند }
  function svcItems(cat) { var sv = M.services.filter(function (s) { return s.title === cat; })[0]; return sv && Array.isArray(sv.items) ? sv.items.filter(function (x) { return x && x.id && x.t; }) : []; }
  function platSelect(sel, cat, cur) {
    var its = svcItems(cat); sel.textContent = "";
    var o0 = el("option", "", "من غير منصة"); o0.value = ""; sel.appendChild(o0);
    its.forEach(function (x) { var o = el("option", "", x.t); o.value = x.id; if (x.id === cur) o.selected = true; sel.appendChild(o); });
    return its.length > 0;
  }
  function wpOf(id) { return RAW && A.isObj(RAW.workPlat) ? RAW.workPlat[id] || "" : ""; }
  function setWorkPlat(id, v) {
    if (!id || (wpOf(id) || "") === (v || "")) return Promise.resolve();
    return siteUpdate(function (d) { var m = A.isObj(d.workPlat) ? d.workPlat : {}; if (v) m[id] = v; else delete m[id]; d.workPlat = m; });
  }
  // الأسماء بالإنجليزي (اختياري): خريطة «النص العربي ← الإنجليزي» في site_settings.data.en، والموقع بيستخدمها في النسخة الإنجليزية
  function enOf(ar) { var m = RAW && A.isObj(RAW.en) ? RAW.en : {}, k = String(ar || "").trim(); return k && typeof m[k] === "string" ? m[k] : ""; }
  function enPut(d, pairs) {
    var m = A.isObj(d.en) ? d.en : {};
    pairs.forEach(function (p) { var k = String(p[0] || "").trim(), v = String(p[1] || "").trim().slice(0, 400); if (!k || k.length > 600 || k === "__proto__" || k === "constructor" || k === "prototype") return; if (v) m[k] = v; else delete m[k]; });
    d.en = m;
  }
  function setEn(pairs) { var need = pairs.some(function (p) { return enOf(p[0]) !== String(p[1] || "").trim(); }); return need ? siteUpdate(function (d) { enPut(d, pairs); }) : Promise.resolve(); }
  function enIn(v, area) { var i = el(area ? "textarea" : "input"); if (area) i.rows = 2; i.dir = "ltr"; i.maxLength = area ? 400 : 100; i.value = v || ""; i.placeholder = "English (optional)"; return i; }
  function syncWPlat() { var has = platSelect($("#wPlat"), $("#wCat").value, $("#wPlat").value); $("#wPlatL").hidden = !has; }
  function field(label, input) { var l = el("label", "", label); l.appendChild(input); return l; }

  // ----- الأعمال -----
  var WORKS = [], ADS = [];
  function drawWorks(list) {
    WORKS = list;
    var box = $("#wList"); box.textContent = "";
    if (!list.length) { box.appendChild(el("p", "hint", "لا توجد أعمال بعد.")); return; }
    list.forEach(function (w) {
      var r = el("div", "row"), d = el("div");
      var wpl = wpOf(w.id), wpn = wpl ? (svcItems(w.cat).filter(function (x) { return x.id === wpl; })[0] || {}).t : "";
      d.appendChild(el("b", "", w.title)); d.appendChild(el("small", "", w.cat + (wpn ? " · " + wpn : "") + " · " + typeName(w.type)));
      var acts = el("div", "acts");
      acts.appendChild(btn("تعديل", "edit", function () { if (!busy) editWork(w, r); }));
      var b = el("button", "del", "حذف"); b.type = "button"; confirmBtn(b, function () { removeWork(w, b); }); acts.appendChild(b);
      r.appendChild(d); r.appendChild(acts); box.appendChild(r);
    });
  }
  // روابط تيك توك المختصرة (vm / vt / t): نجيب الرابط الكامل من تيك توك عشان الفيديو يشتغل جوه الموقع
  function resolveLink(d) {
    if (d.type !== "tiktok" || /\/video\/\d{8,25}/.test(d.src)) return Promise.resolve(d);
    return fetch("https://www.tiktok.com/oembed?url=" + encodeURIComponent(d.src)).then(function (r) { return r.ok ? r.json() : null; }).then(function (j) {
      var id = j && String(j.embed_product_id || ""), au = j && String(j.author_unique_id || "");
      if (/^\d{8,25}$/.test(id)) d.src = "https://www.tiktok.com/@" + (/^[\w.]{1,40}$/.test(au) ? au : "_") + "/video/" + id;
      else d.warn = 1;
      return d;
    }).catch(function () { d.warn = 1; return d; });
  }
  function editWork(w, row) {
    row.textContent = ""; row.className = "row editing";
    var ef = el("div", "ef");
    var t = el("input"); t.maxLength = 80; t.value = w.title;
    var c = el("select"); catSelect(c, w.cat);
    var te = enIn(enOf(w.title));
    ef.appendChild(field("العنوان", t)); ef.appendChild(field("العنوان بالإنجليزي (اختياري)", te)); ef.appendChild(field("الخدمة", c));
    var ps = el("select"), pl = field("المنصة", ps); ef.appendChild(pl);
    function syncP() { pl.hidden = !platSelect(ps, c.value, ps.value || wpOf(w.id)); }
    syncP(); c.addEventListener("change", syncP);
    var u = null, th = null, isLink = !(w.type === "image" || w.type === "video");
    if (isLink) { u = el("input"); u.dir = "ltr"; u.maxLength = 500; u.value = w.type === "youtube" ? "https://youtu.be/" + w.src : w.src; ef.appendChild(field("الرابط (أي منصة)", u)); }
    if (isLink) { th = el("input"); th.type = "file"; th.accept = "image/*"; ef.appendChild(field("تغيير صورة الغلاف (اختياري)", th)); }
    var acts = el("div", "acts");
    var save = btn("حفظ", "btn small", function () {
      if (busy) return;
      var title = t.value.trim(); if (title.length < 2) return msg("العنوان قصير.", true);
      var patch = { title: title, cat: c.value }, oldThumb = null;
      var dd = null; try { if (u) dd = A.detect(u.value); } catch (e) { return msg(e.message, true); }
      lock(save, true); msg("جارٍ الحفظ...");
      var prep = (dd ? resolveLink(dd).then(function (r) { patch.src = r.src; patch.type = r.type; }) : Promise.resolve())
        .then(function () { return th && th.files[0] ? uploadImage(th.files[0], "works", 1200).then(function (p) { patch.thumb = p; oldThumb = w.thumb; }) : null; });
      prep.then(function () { return api("/rest/v1/works?id=eq." + encodeURIComponent(w.id), { method: "PATCH", json: patch }); })
        .then(function () { return setWorkPlat(w.id, pl.hidden ? "" : ps.value); })
        .then(function () { return setEn([[title, te.value]]); })
        .then(function () { return oldThumb ? removeObj(oldThumb) : null; })
        .then(function () { return readRows("works"); })
        .then(function (rows) { drawWorks(rows); msg("تم حفظ التعديل."); })
        .catch(function (e) { msg(e.message || "فشل الحفظ.", true); }).then(function () { lock(save, false); });
    });
    acts.appendChild(save); acts.appendChild(btn("إلغاء", "edit", function () { drawWorks(WORKS); }));
    ef.appendChild(acts); row.appendChild(ef);
  }
  function addWork() {
    if (busy) return;
    var title = $("#wTitle").value.trim(), cat = $("#wCat").value, type = $("#wType").value, file = $("#wFile").files[0], link = $("#wYt").value.trim(), thumb = $("#wThumb").files[0];
    var isFile = type === "image" || type === "video", src = "";
    if (title.length < 2) return msg("اكتب عنوان العمل.", true);
    if (isFile && !file) return msg("اختر الملف أولاً.", true);
    if (!isFile) { try { var det = A.detect(link); type = det.type; src = det.src; } catch (e) { return msg(e.message, true); } }
    if (type === "video" && file.size > MAX_VIDEO) return msg("حجم الفيديو أكبر من 50 ميجا. ارفعه على يوتيوب والصق الرابط.", true);
    var b = $("#wAdd"); lock(b, true); msg("جارٍ الرفع، انتظر...");
    var row = { title: title, cat: cat, type: type, src: src, thumb: "" };
    var prep, warn = 0;
    if (type === "image") prep = uploadImage(file, "works", 1600).then(function (p) { row.src = p; });
    else if (type === "video") { var ext = (file.name.split(".").pop() || "mp4").toLowerCase().replace(/[^a-z0-9]/g, "").slice(0, 4) || "mp4"; prep = upload("works/" + safeName(file.name, ext), file, file.type || "video/mp4").then(function (p) { row.src = p; }); }
    else prep = resolveLink({ type: type, src: src }).then(function (r) { row.src = r.src; warn = r.warn; return thumb ? uploadImage(thumb, "works", 1200).then(function (p) { row.thumb = p; }) : null; });
    var plv = $("#wPlatL").hidden ? "" : $("#wPlat").value;
    prep.then(function () { return api("/rest/v1/works", { method: "POST", json: row }); })
      .then(function (rows) { var nid = Array.isArray(rows) && rows[0] && rows[0].id; return plv && nid ? setWorkPlat(nid, plv) : null; })
      .then(function () { var we = $("#wTitleEn") ? $("#wTitleEn").value.trim() : ""; return we ? setEn([[title, we]]) : null; })
      .then(function () { return readRows("works"); })
      .then(function (rows) { drawWorks(rows); ["#wTitle", "#wTitleEn", "#wFile", "#wYt", "#wThumb"].forEach(function (s) { if ($(s)) $(s).value = ""; }); msg(warn ? "تمت الإضافة. تيك توك مرجعش الرابط الكامل للرابط المختصر ده، فهيظهر زرار فتح في تيك توك. لو عايزه يشتغل جوه الموقع افتح الفيديو وانسخ الرابط الكامل." : "تمت الإضافة وتظهر في الموقع فوراً."); })
      .catch(function (e) { msg(e.message || "فشل الرفع.", true); }).then(function () { lock(b, false); });
  }
  function removeWork(w, b) {
    lock(b, true); msg("جارٍ الحذف...");
    api("/rest/v1/works?id=eq." + encodeURIComponent(w.id), { method: "DELETE" })
      .then(function () { return w.type === "image" || w.type === "video" ? removeObj(w.src) : null; })
      .then(function () { return removeObj(w.thumb); })
      .then(function () { return wpOf(w.id) ? setWorkPlat(w.id, "").catch(function () {}) : null; })
      .then(function () { return readRows("works"); })
      .then(function (rows) { drawWorks(rows); msg("تم الحذف."); })
      .catch(function (e) { msg(e.message || "فشل الحذف.", true); }).then(function () { busy = false; });
  }

  // ----- العروض -----
  function drawAds(list) {
    ADS = list;
    var box = $("#aList"); box.textContent = "";
    if (!list.length) { box.appendChild(el("p", "hint", "لا توجد عروض بعد.")); return; }
    list.forEach(function (a) {
      var r = el("div", "row"), d = el("div");
      d.appendChild(el("b", "", a.title)); d.appendChild(el("small", "", (a.start_date || "من الآن") + " ← " + (a.end_date || "بدون نهاية")));
      var acts = el("div", "acts");
      acts.appendChild(btn("تعديل", "edit", function () { if (!busy) editAd(a, r); }));
      var b = el("button", "del", "حذف"); b.type = "button"; confirmBtn(b, function () { removeAd(a, b); }); acts.appendChild(b);
      r.appendChild(d); r.appendChild(acts); box.appendChild(r);
    });
  }
  function editAd(a, row) {
    row.textContent = ""; row.className = "row editing";
    var ef = el("div", "ef");
    var t = el("input"); t.maxLength = 80; t.value = a.title;
    var x = el("textarea"); x.rows = 3; x.maxLength = 240; x.value = a.text;
    var s = el("input"); s.type = "date"; s.value = a.start_date || "";
    var e = el("input"); e.type = "date"; e.value = a.end_date || "";
    var bt = el("input"); bt.maxLength = 30; bt.value = a.btn_text || "";
    var im = el("input"); im.type = "file"; im.accept = "image/*";
    var pop = el("input"); pop.type = "checkbox"; pop.checked = !!a.popup;
    var pl = el("label", "chk"); pl.appendChild(pop); pl.appendChild(document.createTextNode(" يظهر كنافذة منبثقة"));
    var tE = enIn(enOf(a.title)), xE = enIn(enOf(a.text), 1);
    ef.appendChild(field("العنوان", t)); ef.appendChild(field("العنوان بالإنجليزي (اختياري)", tE)); ef.appendChild(field("النص", x)); ef.appendChild(field("النص بالإنجليزي (اختياري)", xE)); ef.appendChild(field("يبدأ في", s)); ef.appendChild(field("ينتهي في", e));
    ef.appendChild(field("نص الزر", bt)); ef.appendChild(field("تغيير الصورة (اختياري)", im)); ef.appendChild(pl);
    var acts = el("div", "acts");
    var save = btn("حفظ", "btn small", function () {
      if (busy) return;
      if (t.value.trim().length < 2 || x.value.trim().length < 2) return msg("اكتب العنوان والنص.", true);
      if (s.value && e.value && e.value < s.value) return msg("تاريخ الانتهاء قبل تاريخ البداية.", true);
      var patch = { title: t.value.trim(), text: x.value.trim(), start_date: s.value || null, end_date: e.value || null, btn_text: bt.value.trim() || "تواصل معنا", popup: pop.checked }, old = null;
      lock(save, true); msg("جارٍ الحفظ...");
      var prep = im.files[0] ? uploadImage(im.files[0], "ads", 1600).then(function (p) { patch.image = p; old = a.image; }) : Promise.resolve();
      prep.then(function () { return api("/rest/v1/ads?id=eq." + encodeURIComponent(a.id), { method: "PATCH", json: patch }); })
        .then(function () { return old ? removeObj(old) : null; })
        .then(function () { return setEn([[patch.title, tE.value], [patch.text, xE.value]]); })
        .then(function () { return readRows("ads"); })
        .then(function (rows) { drawAds(rows); msg("تم حفظ التعديل."); })
        .catch(function (er) { msg(er.message || "فشل الحفظ.", true); }).then(function () { lock(save, false); });
    });
    acts.appendChild(save); acts.appendChild(btn("إلغاء", "edit", function () { drawAds(ADS); }));
    ef.appendChild(acts); row.appendChild(ef);
  }
  function refresh() { return Promise.all([readRows("works"), readRows("ads")]).then(function (r) { drawWorks(r[0]); drawAds(r[1]); }); }
  function addAd() {
    if (busy) return;
    var title = $("#aTitle").value.trim(), text = $("#aText").value.trim(), start = $("#aStart").value, end = $("#aEnd").value, img = $("#aImg").files[0];
    if (title.length < 2 || text.length < 2) return msg("اكتب العنوان والنص.", true);
    if (start && end && end < start) return msg("تاريخ الانتهاء قبل تاريخ البداية.", true);
    var b = $("#aAdd"); lock(b, true); msg("جارٍ النشر...");
    var prep = img ? uploadImage(img, "ads", 1600) : Promise.resolve("");
    prep.then(function (p) {
      return api("/rest/v1/ads", { method: "POST", json: { title: title, text: text, image: p, btn_text: $("#aBtn").value.trim() || "تواصل معنا", btn_url: $("#aUrl").value, start_date: start || null, end_date: end || null, popup: $("#aPop").checked } });
    }).then(function () { var p = [[title, $("#aTitleEn") ? $("#aTitleEn").value : ""], [text, $("#aTextEn") ? $("#aTextEn").value : ""]].filter(function (x) { return String(x[1]).trim(); }); return p.length ? setEn(p) : null; })
      .then(function () { return readRows("ads"); })
      .then(function (rows) { drawAds(rows); ["#aTitleEn", "#aTextEn"].forEach(function (s) { if ($(s)) $(s).value = ""; }); ["#aTitle", "#aText", "#aStart", "#aEnd", "#aImg"].forEach(function (s) { $(s).value = ""; }); msg("تم نشر العرض وهو يظهر في الموقع فوراً."); })
      .catch(function (e) { msg(e.message || "فشل النشر.", true); }).then(function () { lock(b, false); });
  }
  function removeAd(a, b) {
    lock(b, true); msg("جارٍ الحذف...");
    api("/rest/v1/ads?id=eq." + encodeURIComponent(a.id), { method: "DELETE" })
      .then(function () { return removeObj(a.image); })
      .then(function () { return readRows("ads"); })
      .then(function (rows) { drawAds(rows); msg("تم الحذف."); })
      .catch(function (e) { msg(e.message || "فشل الحذف.", true); }).then(function () { busy = false; });
  }

  // ======================= العملاء + المواقع والتطبيقات =======================
  // الشعار والاسم في site_settings.data.clients (قراءة عامة)، والبيانات الخاصة في جدول client_info المقفول على المالك فقط
  function readFresh() { return api("/rest/v1/site_settings?select=data&id=eq.main").then(function (r) { return (r[0] && r[0].data) || {}; }); }
  function siteUpdate(fn) {
    return readFresh().then(function (d) {
      return Promise.resolve(fn(d)).then(function () { return persist(d); }).then(function () { RAW = d; M = A.withAppSvcs(A.merge(C0, RAW), RAW); return d; });
    });
  }
  function newId() { try { if (crypto.randomUUID) return crypto.randomUUID(); } catch (e) {} return Date.now().toString(36) + "-" + Math.random().toString(36).slice(2, 12); }
  function logoBox(url, name) {
    var b = el("div", "lg");
    if (url && String(url).indexOf(PUB) === 0) { var im = el("img"); im.src = url; im.alt = ""; b.appendChild(im); }
    else b.textContent = String(name || "?").trim().charAt(0);
    return b;
  }
  function logoUsed(d, url) {
    return [].concat(Array.isArray(d.clients) ? d.clients : [], Array.isArray(d.apps) ? d.apps : []).some(function (x) { return x && x.logo === url; });
  }
  // ---- العملاء ----
  var PRIV = {}, PRIV_OK = true;
  function privWarn(on) {
    var w = $("#cPrivWarn"); w.hidden = !on;
    if (on) w.textContent = "البيانات الخاصة (الجوال والإيميل والمدينة والملاحظات) لسه مش متفعلة، محتاجة جدول client_info في Supabase. لو حطيت مفتاح SUPABASE_DB_URL في GitHub هيتعمل لوحده، أو شغّل ملف supabase-clients.sql في SQL Editor. الشعار والاسم شغالين عادي.";
  }
  function loadPriv() {
    return api("/rest/v1/client_info?select=*").then(function (rows) {
      PRIV = {}; (Array.isArray(rows) ? rows : []).forEach(function (r) { PRIV[r.id] = r; }); PRIV_OK = true; privWarn(false);
    }).catch(function (e) { PRIV = {}; PRIV_OK = !/\((404|400)\)/.test(e.message || ""); privWarn(!PRIV_OK); if (PRIV_OK) msg(e.message, true); }).then(drawClients);
  }
  function privOf(id) { return (id && PRIV[id]) || {}; }
  function savePriv(id, name, p) {
    var any = p.phone || p.email || p.city || p.notes, had = !!PRIV[id];
    if (!any && !had) return Promise.resolve(true);
    if (!PRIV_OK) return Promise.resolve(false);
    var row = { id: id, name: name, phone: p.phone, email: p.email, city: p.city, notes: p.notes, updated_at: new Date().toISOString() };
    return api("/rest/v1/client_info?on_conflict=id", { method: "POST", json: row, prefer: "resolution=merge-duplicates,return=minimal" })
      .then(function () { PRIV[id] = row; return true; })
      .catch(function (e) { if (/\((404|400)\)/.test(e.message || "")) { PRIV_OK = false; privWarn(true); return false; } throw e; });
  }
  function delPriv(ids) {
    ids = ids.filter(function (i) { return i && PRIV[i]; });
    if (!ids.length || !PRIV_OK) return Promise.resolve();
    return api("/rest/v1/client_info?id=in.(" + ids.map(function (i) { return '"' + String(i).replace(/[^\w-]/g, "") + '"'; }).join(",") + ")", { method: "DELETE" })
      .then(function () { ids.forEach(function (i) { delete PRIV[i]; }); }).catch(function () {});
  }
  // كل اسم = عميل واحد (المكرر من «مشاريعي» يتجمّع تحت نفس الاسم)
  function clientGroups(list) {
    var out = [], at = {};
    (Array.isArray(list) ? list : []).forEach(function (c, i) {
      if (!c || typeof c.name !== "string" || !c.name.trim()) return;
      var k = A.normName(c.name);
      if (at[k] == null) { at[k] = out.length; out.push({ key: k, idx: [], main: c }); }
      var g = out[at[k]]; g.idx.push(i);
      if (!g.main.logo && c.logo) g.logoFrom = c;
    });
    out.forEach(function (g) { g.logo = g.main.logo || (g.logoFrom && g.logoFrom.logo) || ""; g.id = g.main.id || ""; g.bg = cleanBg(g.main.bg) || ((Array.isArray(list) ? list : []).filter(function (c) { return c && A.normName(c.name || "") === g.key && cleanBg(c.bg); })[0] || {}).bg || ""; });
    return out;
  }
  function privInputs(p) {
    var f = { phone: el("input"), email: el("input"), city: el("input"), notes: el("textarea") };
    f.phone.maxLength = 30; f.phone.dir = "ltr"; f.phone.inputMode = "tel"; f.email.maxLength = 120; f.email.dir = "ltr"; f.email.type = "email"; f.city.maxLength = 60; f.notes.rows = 3; f.notes.maxLength = 1000;
    Object.keys(f).forEach(function (k) { f[k].value = p[k] || ""; });
    return f;
  }
  function privVals(f) { var o = {}; Object.keys(f).forEach(function (k) { o[k] = f[k].value.trim(); }); return o; }
  function checkPriv(p) { if (p.email && !/.+@.+\..+/.test(p.email)) throw new Error("الإيميل غير صحيح."); }
  function drawClients() {
    var box = $("#cList"); box.textContent = "";
    var gs = clientGroups(RAW.clients);
    if (!gs.length) { box.appendChild(el("p", "hint", "لا يوجد عملاء بعد.")); return; }
    gs.forEach(function (g, gi) {
      var r = el("div", "row"), who = el("div", "who"), d = el("div"), p = privOf(g.id);
      var lbx = logoBox(g.logo, g.main.name); if (g.bg) lbx.style.background = g.bg; who.appendChild(lbx);
      var nm = el("b", "", g.main.name.trim());
      if (g.main.pid) nm.appendChild(el("span", "badge", "من مشاريعي"));
      if (g.idx.length > 1) nm.appendChild(el("span", "badge", "مكرر ×" + g.idx.length + " ويظهر مرة واحدة"));
      d.appendChild(nm);
      var pv = [p.phone, p.email, p.city].filter(Boolean).join(" · ");
      d.appendChild(el("small", "pv", pv ? "🔒 " + pv : (g.logo ? "" : "بدون شعار")));
      who.appendChild(d);
      var acts = el("div", "acts");
      acts.appendChild(btn("↑", "mini", function () { if (!busy && gi > 0) moveClient(gi, -1); }));
      acts.appendChild(btn("↓", "mini", function () { if (!busy && gi < gs.length - 1) moveClient(gi, 1); }));
      acts.appendChild(btn("تعديل", "edit", function () { if (!busy) editClient(g, r); }));
      var b = el("button", "del", "حذف"); b.type = "button"; confirmBtn(b, function () { removeClient(g, b); }); acts.appendChild(b);
      r.appendChild(who); r.appendChild(acts); box.appendChild(r);
    });
  }
  function dupName(d, name, exceptKey) {
    var k = A.normName(name);
    return clientGroups(d.clients).some(function (g) { return g.key === k && g.key !== exceptKey; });
  }

  // ---- لون خلفية اللوجو: شفاف / أبيض / أسود / دهبي / أي لون، مع اقتراح تلقائي من أطراف الصورة ومعاينة للكارت ----
  var HEX = /^#[0-9a-f]{6}$/i;
  function cleanBg(v) { return HEX.test(v || "") ? String(v).toLowerCase() : ""; }
  function bgPicker(init, name, logoUrl) {
    var cur = cleanBg(init), wrap = el("div", "bgp"), chips = el("div", "bgp-ch"), col = el("input"), pv = el("div", "bgp-pv"), card = el("div", "bgp-card"), box = el("div", "bgp-lg"), nm = el("span", "bgp-nm");
    col.type = "color"; col.value = cur || "#ffffff"; col.title = "لون تاني";
    var CH = [["", "شفاف"], ["#ffffff", "أبيض"], ["#000000", "أسود"], ["#d4a64a", "دهبي"]], btns = [];
    CH.forEach(function (c) {
      var b = btn(c[1], "bgp-b", function () { set(c[0]); }); b.dataset.v = c[0];
      var dot = el("i", "bgp-dot"); if (c[0]) dot.style.background = c[0]; else dot.className += " tr"; b.insertBefore(dot, b.firstChild);
      chips.appendChild(b); btns.push(b);
    });
    var cl = el("label", "bgp-col"); cl.appendChild(col); cl.appendChild(document.createTextNode(" لون تاني")); chips.appendChild(cl);
    col.addEventListener("input", function () { set(col.value); });
    var img = null;
    function setLogo(u) { box.textContent = ""; if (u) { img = el("img"); img.src = u; img.alt = ""; box.appendChild(img); } else { img = null; box.appendChild(el("span", "", String(nm.textContent || "?").charAt(0))); } }
    function set(v) {
      cur = cleanBg(v); box.style.background = cur || "transparent"; box.classList.toggle("solid", !!cur);
      btns.forEach(function (b) { b.classList.toggle("on", b.dataset.v === cur); });
      cl.classList.toggle("on", !!cur && !CH.some(function (c) { return c[0] === cur; })); if (cur) col.value = cur;
    }
    // اقتراح من أطراف الصورة: لو الأطراف شفافة → شفاف، ولو لون واحد → نفس اللون
    function suggest(file) {
      if (!file || !window.createImageBitmap) return;
      var u = URL.createObjectURL(file); setLogo(u);
      createImageBitmap(file).then(function (bm) {
        var w = 48, h = Math.max(1, Math.round(48 * bm.height / (bm.width || 1))), c = document.createElement("canvas"); c.width = w; c.height = h;
        var g = c.getContext("2d"); g.drawImage(bm, 0, 0, w, h);
        var pts = [[0, 0], [w - 1, 0], [0, h - 1], [w - 1, h - 1], [w >> 1, 0], [0, h >> 1], [w - 1, h >> 1], [w >> 1, h - 1]].map(function (q) { return g.getImageData(q[0], q[1], 1, 1).data; });
        if (pts.some(function (d) { return d[3] < 200; })) { set(""); return; }
        var a = pts[0], same = pts.every(function (d) { return Math.abs(d[0] - a[0]) + Math.abs(d[1] - a[1]) + Math.abs(d[2] - a[2]) < 60; });
        if (!same) { set(""); return; }
        var r = 0, gg = 0, bb = 0; pts.forEach(function (d) { r += d[0]; gg += d[1]; bb += d[2]; });
        var hx = function (n) { return ("0" + Math.round(n / pts.length).toString(16)).slice(-2); };
        set("#" + hx(r) + hx(gg) + hx(bb));
      }).catch(function () {});
    }
    nm.textContent = name || "اسم العميل"; card.appendChild(box); card.appendChild(nm); pv.appendChild(card);
    wrap.appendChild(el("b", "", "لون خلفية اللوجو")); wrap.appendChild(chips);
    var ph = el("small", "hint", "معاينة زي ما هيظهر في «عملاؤنا»:"); wrap.appendChild(ph); wrap.appendChild(pv);
    setLogo(logoUrl || ""); set(cur);
    return { node: wrap, get: function () { return cur; }, suggest: suggest, setName: function (n) { nm.textContent = n || "اسم العميل"; if (!img) setLogo(""); }, setLogo: setLogo };
  }
  var addBg = null;
  function initAddBg() {
    if (addBg) return; var host = $("#cBgHost"); if (!host) return;
    addBg = bgPicker("", "", ""); host.appendChild(addBg.node);
    $("#cLogo").addEventListener("change", function () { addBg.suggest(this.files[0]); });
    $("#cName").addEventListener("input", function () { addBg.setName(this.value.trim()); });
  }
  // اسم العميل: Enter ينزل سطر جديد (3 سطور بالكتير)، والمسافات الزايدة تتشال
  function cleanName(v) { return String(v || "").split(/\r?\n/).map(function (x) { return x.trim().replace(/\s+/g, " "); }).filter(Boolean).slice(0, 3).join("\n"); }
  function addClient() {
    if (busy) return;
    var name = cleanName($("#cName").value), file = $("#cLogo").files[0], pf = { phone: $("#cPhone").value.trim(), email: $("#cEmail").value.trim(), city: $("#cCity").value.trim(), notes: $("#cNotes").value.trim() };
    if (name.length < 2) return msg("اكتب اسم العميل.", true);
    try { checkPriv(pf); } catch (e) { return msg(e.message, true); }
    if (dupName(RAW, name)) return msg("الاسم ده موجود قبل كده: " + name + ". عدّله من القايمة بدل ما تضيفه تاني.", true);
    var b = $("#cAdd"), id = newId(), logo = ""; lock(b, true); msg("جارٍ الحفظ...");
    (file ? uploadImage(file, "clients", 600, "image/png").then(function (p) { logo = p; }) : Promise.resolve())
      .then(function () { return siteUpdate(function (d) { if (dupName(d, name)) throw new Error("الاسم ده موجود قبل كده: " + name); var row = { id: id, name: name, logo: logo }; var bgv = addBg ? addBg.get() : ""; if (bgv) row.bg = bgv; d.clients = (Array.isArray(d.clients) ? d.clients : []).concat([row]); var ce = $("#cNameEn") ? $("#cNameEn").value.trim() : ""; if (ce) enPut(d, [[name, ce]]); }); })
      .then(function () { return savePriv(id, name, pf); })
      .then(function (ok) {
        drawClients();
        ["#cName", "#cNameEn", "#cLogo"].forEach(function (s) { if ($(s)) $(s).value = ""; }); if (addBg) { addBg.setLogo(""); addBg.setName(""); }
        if (ok) { ["#cPhone", "#cEmail", "#cCity", "#cNotes"].forEach(function (s) { $(s).value = ""; }); msg("تمت إضافة العميل ويظهر في الموقع (الشعار والاسم بس)."); }
        else msg("الشعار والاسم اتحفظوا، لكن البيانات الخاصة ماتحفظتش لأن جدول client_info لسه مش موجود. سيبتها مكتوبة في الخانات.", true);
      })
      .catch(function (e) { if (logo) removeObj(logo); msg(e.message || "فشل الحفظ.", true); }).then(function () { lock(b, false); });
  }
  function editClient(g, row) {
    row.textContent = ""; row.className = "row editing";
    var ef = el("div", "ef"), t = el("textarea"), lf = el("input"), pf = privInputs(privOf(g.id)), rmLogo = false;
    t.maxLength = 60; t.rows = 2; t.className = "cname"; t.value = g.main.name.trim(); lf.type = "file"; lf.accept = "image/*";
    var iw = el("div", "imgf"), lb = logoBox(g.logo, g.main.name); iw.appendChild(lb); iw.appendChild(lf);
    if (g.logo) iw.appendChild(btn("إزالة الشعار", "mini", function () { rmLogo = true; lf.value = ""; lb.textContent = t.value.trim().charAt(0); }));
    var tEn = enIn(enOf(g.main.name));
    ef.appendChild(field("اسم العميل", t)); ef.appendChild(field("الاسم بالإنجليزي (اختياري)", tEn)); var lw = el("div"); lw.appendChild(el("b", "", "الشعار")); lw.appendChild(iw); ef.appendChild(lw);
    var bgp = bgPicker(g.bg, g.main.name.trim(), g.logo && String(g.logo).indexOf(PUB) === 0 ? g.logo : ""); ef.appendChild(bgp.node);
    lf.addEventListener("change", function () { bgp.suggest(lf.files[0]); });
    t.addEventListener("input", function () { bgp.setName(t.value.trim()); });
    ef.appendChild(field("الجوال (خاص)", pf.phone)); ef.appendChild(field("الإيميل (خاص)", pf.email)); ef.appendChild(field("المدينة (خاص)", pf.city)); ef.appendChild(field("ملاحظات (خاص)", pf.notes));
    var acts = el("div", "acts");
    var save = btn("حفظ", "btn small", function () {
      if (busy) return;
      var name = cleanName(t.value), pv = privVals(pf), file = lf.files[0], newLogo = null, oldLogo = g.logo, id = g.id || newId();
      if (name.length < 2) return msg("اكتب اسم العميل.", true);
      try { checkPriv(pv); } catch (e) { return msg(e.message, true); }
      if (dupName(RAW, name, g.key)) return msg("الاسم ده موجود قبل كده: " + name, true);
      lock(save, true); msg("جارٍ الحفظ...");
      (file ? uploadImage(file, "clients", 600, "image/png").then(function (p) { newLogo = p; }) : Promise.resolve())
        .then(function () {
          return siteUpdate(function (d) {
            if (dupName(d, name, g.key)) throw new Error("الاسم ده موجود قبل كده: " + name);
            var list = Array.isArray(d.clients) ? d.clients : [], first = true;
            list.forEach(function (c) {
              if (!c || A.normName(c.name) !== g.key) return;
              c.name = name;
              var bgv = bgp.get(); if (bgv) c.bg = bgv; else delete c.bg;
              if (newLogo) c.logo = newLogo; else if (rmLogo) delete c.logo; else if (!c.logo && oldLogo) c.logo = oldLogo;
              if (first) { if (!c.id) c.id = id; else id = c.id; first = false; }
            });
            d.clients = list; enPut(d, [[name, tEn.value]]);
          });
        })
        .then(function () { return savePriv(id, name, pv); })
        .then(function (ok) {
          if ((newLogo || rmLogo) && oldLogo && !logoUsed(RAW, oldLogo)) removeObj(oldLogo);
          drawClients(); msg(ok ? "تم حفظ التعديل." : "الاسم والشعار اتحفظوا، لكن البيانات الخاصة ماتحفظتش لأن جدول client_info لسه مش موجود.", !ok);
        })
        .catch(function (e) { if (newLogo) removeObj(newLogo); msg(e.message || "فشل الحفظ.", true); }).then(function () { lock(save, false); });
    });
    acts.appendChild(save); acts.appendChild(btn("إلغاء", "edit", drawClients));
    ef.appendChild(acts); row.appendChild(ef);
  }
  function removeClient(g, b) {
    lock(b, true); msg("جارٍ الحذف...");
    var ids = [], logos = [];
    siteUpdate(function (d) {
      var list = Array.isArray(d.clients) ? d.clients : [];
      d.clients = list.filter(function (c) {
        if (c && typeof c.name === "string" && A.normName(c.name) === g.key) { if (c.id) ids.push(c.id); if (c.logo && logos.indexOf(c.logo) < 0) logos.push(c.logo); return false; }
        return true;
      });
    }).then(function () { return delPriv(ids); })
      .then(function () { logos.forEach(function (u) { if (!logoUsed(RAW, u)) removeObj(u); }); drawClients(); msg("تم حذف العميل من الموقع."); })
      .catch(function (e) { msg(e.message || "فشل الحذف.", true); }).then(function () { busy = false; });
  }
  function moveClient(gi, dir) {
    busy = true; msg("جارٍ الترتيب...");
    siteUpdate(function (d) {
      var list = Array.isArray(d.clients) ? d.clients : [], gs = clientGroups(list), j = gi + dir;
      if (j < 0 || j >= gs.length) return;
      var tmp = gs[gi]; gs[gi] = gs[j]; gs[j] = tmp;
      var used = {}, out = [];
      gs.forEach(function (g) { g.idx.forEach(function (i) { used[i] = 1; out.push(list[i]); }); });
      list.forEach(function (c, i) { if (!used[i]) out.push(c); });
      d.clients = out;
    }).then(function () { drawClients(); msg(""); })
      .catch(function (e) { msg(e.message || "فشل الترتيب.", true); }).then(function () { busy = false; });
  }

  // ---- المواقع والتطبيقات ----
  function checkUrl(u) {
    if (!/^https:\/\/\S+$/i.test(u) || u.length > 500) throw new Error("الرابط لازم يبدأ بـ https:// ومن غير مسافات.");
    try { new URL(u); } catch (e) { throw new Error("الرابط غير صحيح."); }
  }
  function kindName(k) { return k === "app" ? "تطبيق" : "موقع إلكتروني"; }
  function urlLabel(k) { return k === "app" ? "رابط التحميل (Google Play أو App Store أو رابط التطبيق، يبدأ بـ https://)" : "رابط الموقع (يبدأ بـ https://)"; }
  function drawApps() {
    var box = $("#pList"); box.textContent = "";
    var list = Array.isArray(RAW.apps) ? RAW.apps : [];
    if (!list.length) { box.appendChild(el("p", "hint", "لا توجد مواقع أو تطبيقات بعد.")); return; }
    list.forEach(function (a, i) {
      var r = el("div", "row"), who = el("div", "who"), d = el("div");
      who.appendChild(logoBox(a.logo, a.name));
      var nm = el("b", "", a.name); nm.appendChild(el("span", "badge", kindName(a.kind))); d.appendChild(nm);
      d.appendChild(el("small", "pv", a.url)); who.appendChild(d);
      var acts = el("div", "acts");
      acts.appendChild(btn("↑", "mini", function () { if (!busy && i > 0) moveApp(a.id, -1); }));
      acts.appendChild(btn("↓", "mini", function () { if (!busy && i < list.length - 1) moveApp(a.id, 1); }));
      acts.appendChild(btn("تعديل", "edit", function () { if (!busy) editApp(a, r); }));
      var b = el("button", "del", "حذف"); b.type = "button"; confirmBtn(b, function () { removeApp(a, b); }); acts.appendChild(b);
      r.appendChild(who); r.appendChild(acts); box.appendChild(r);
    });
  }
  function addApp() {
    if (busy) return;
    var kind = $("#pKind").value === "app" ? "app" : "web", name = $("#pName").value.trim(), text = $("#pText").value.trim(), url = $("#pUrl").value.trim(), file = $("#pLogo").files[0];
    if (name.length < 2) return msg("اكتب الاسم.", true);
    try { checkUrl(url); } catch (e) { return msg(e.message, true); }
    var b = $("#pAdd"), logo = ""; lock(b, true); msg("جارٍ الحفظ...");
    (file ? uploadImage(file, "apps", 600, "image/png").then(function (p) { logo = p; }) : Promise.resolve())
      .then(function () { return siteUpdate(function (d) { d.apps = (Array.isArray(d.apps) ? d.apps : []).concat([{ id: newId(), kind: kind, name: name, text: text, url: url, logo: logo }]); enPut(d, [[name, $("#pNameEn") ? $("#pNameEn").value : ""], [text, $("#pTextEn") ? $("#pTextEn").value : ""]].filter(function (x) { return String(x[1]).trim(); })); }); })
      .then(function () { drawApps(); ["#pName", "#pText", "#pNameEn", "#pTextEn", "#pUrl", "#pLogo"].forEach(function (s) { if ($(s)) $(s).value = ""; }); msg("تمت الإضافة وتظهر في الموقع."); })
      .catch(function (e) { if (logo) removeObj(logo); msg(e.message || "فشل الحفظ.", true); }).then(function () { lock(b, false); });
  }
  function editApp(a, row) {
    row.textContent = ""; row.className = "row editing";
    var ef = el("div", "ef"), k = el("select"), t = el("input"), x = el("textarea"), u = el("input"), lf = el("input");
    [["web", "موقع إلكتروني"], ["app", "تطبيق"]].forEach(function (o) { var op = el("option", "", o[1]); op.value = o[0]; if ((a.kind === "app" ? "app" : "web") === o[0]) op.selected = true; k.appendChild(op); });
    t.maxLength = 60; t.value = a.name; x.rows = 2; x.maxLength = 160; x.value = a.text || ""; u.dir = "ltr"; u.maxLength = 500; u.value = a.url; lf.type = "file"; lf.accept = "image/*";
    var ul = field(urlLabel(k.value), u); k.addEventListener("change", function () { ul.firstChild.textContent = urlLabel(k.value); });
    var iw = el("div", "imgf"); iw.appendChild(logoBox(a.logo, a.name)); iw.appendChild(lf);
    var tEn = enIn(enOf(a.name)), xEn = enIn(enOf(a.text), 1);
    ef.appendChild(field("النوع", k)); ef.appendChild(field("الاسم", t)); ef.appendChild(field("الاسم بالإنجليزي (اختياري)", tEn)); ef.appendChild(field("الوصف", x)); ef.appendChild(field("الوصف بالإنجليزي (اختياري)", xEn)); ef.appendChild(ul);
    var lw = el("div"); lw.appendChild(el("b", "", "تغيير اللوجو (اختياري)")); lw.appendChild(iw); ef.appendChild(lw);
    var acts = el("div", "acts");
    var save = btn("حفظ", "btn small", function () {
      if (busy) return;
      var name = t.value.trim(), url = u.value.trim(), file = lf.files[0], newLogo = null;
      if (name.length < 2) return msg("اكتب الاسم.", true);
      try { checkUrl(url); } catch (e) { return msg(e.message, true); }
      lock(save, true); msg("جارٍ الحفظ...");
      (file ? uploadImage(file, "apps", 600, "image/png").then(function (p) { newLogo = p; }) : Promise.resolve())
        .then(function () { return siteUpdate(function (d) { (Array.isArray(d.apps) ? d.apps : []).forEach(function (o) { if (o && o.id === a.id) { o.kind = k.value === "app" ? "app" : "web"; o.name = name; o.text = x.value.trim(); o.url = url; if (newLogo) o.logo = newLogo; } }); enPut(d, [[name, tEn.value], [x.value.trim(), xEn.value]]); }); })
        .then(function () { if (newLogo && a.logo && !logoUsed(RAW, a.logo)) removeObj(a.logo); drawApps(); msg("تم حفظ التعديل."); })
        .catch(function (e) { if (newLogo) removeObj(newLogo); msg(e.message || "فشل الحفظ.", true); }).then(function () { lock(save, false); });
    });
    acts.appendChild(save); acts.appendChild(btn("إلغاء", "edit", drawApps));
    ef.appendChild(acts); row.appendChild(ef);
  }
  function removeApp(a, b) {
    lock(b, true); msg("جارٍ الحذف...");
    siteUpdate(function (d) { d.apps = (Array.isArray(d.apps) ? d.apps : []).filter(function (o) { return !(o && o.id === a.id); }); })
      .then(function () { if (a.logo && !logoUsed(RAW, a.logo)) removeObj(a.logo); drawApps(); msg("تم الحذف."); })
      .catch(function (e) { msg(e.message || "فشل الحذف.", true); }).then(function () { busy = false; });
  }
  function moveApp(id, dir) {
    busy = true; msg("جارٍ الترتيب...");
    siteUpdate(function (d) {
      var list = Array.isArray(d.apps) ? d.apps : [], i = -1;
      list.forEach(function (o, j) { if (o && o.id === id) i = j; });
      var j = i + dir; if (i < 0 || j < 0 || j >= list.length) return;
      var tmp = list[i]; list[i] = list[j]; list[j] = tmp; d.apps = list;
    }).then(function () { drawApps(); msg(""); })
      .catch(function (e) { msg(e.message || "فشل الترتيب.", true); }).then(function () { busy = false; });
  }

  // ======================= باقات التسويق =======================
  function pkgsData() {
    var d = A.isObj(RAW.pkgs) ? A.merge(C0.pkgs || {}, RAW.pkgs) : JSON.parse(JSON.stringify(C0.pkgs || {}));
    if (!Array.isArray(d.list)) d.list = []; if (!Array.isArray(d.disc)) d.disc = [];
    return d;
  }
  function numIn(v, min, max) { var i = el("input"); i.type = "number"; i.min = min; i.max = max; i.step = 1; i.inputMode = "numeric"; i.dir = "ltr"; i.value = v == null ? "" : v; return i; }
  function txtIn(v, m, ltr) { var i = el("input"); i.maxLength = m || 60; i.value = v || ""; if (ltr) { i.dir = "ltr"; i.placeholder = "English (optional)"; } return i; }
  function linesIn(arr, ltr) { var t = el("textarea"); t.rows = 4; t.maxLength = 1600; t.value = (Array.isArray(arr) ? arr : []).join("\n"); if (ltr) { t.dir = "ltr"; t.placeholder = "One item per line (optional)"; } return t; }
  var PK = null;
  function drawPkgs(over) {
    var box = $("#pkEdit"); if (!box) return; box.textContent = "";
    var d = over || pkgsData(), F = { pk: [] };
    var g = el("div", "fields");
    g.appendChild(el("h3", "", "العنوان"));
    F.title = txtIn(d.title, 80); F.titleEn = txtIn(d.titleEn, 100, 1); F.sub = txtIn(d.sub, 200); F.subEn = txtIn(d.subEn, 300, 1);
    g.appendChild(field("عنوان القسم", F.title)); g.appendChild(field("العنوان بالإنجليزي", F.titleEn));
    g.appendChild(field("السطر تحت العنوان", F.sub)); g.appendChild(field("السطر بالإنجليزي", F.subEn));
    g.appendChild(el("h3", "", "أسعار الزيادة (بالريال)"));
    var tw = el("div", "two three");
    F.vid = numIn(d.vid, 0, 100000); F.vidP = numIn(d.vidP, 0, 100000); F.post = numIn(d.post, 0, 100000); F.plat = numIn(d.plat == null ? 300 : d.plat, 0, 100000);
    tw.appendChild(field("فيديو زيادة بدون تصوير أشخاص", F.vid)); tw.appendChild(field("فيديو UGC", F.vidP)); tw.appendChild(field("بوست زيادة", F.post));
    g.appendChild(tw);
    var tw2 = el("div", "two three");
    F.platMax = numIn(d.platMax == null ? 7 : d.platMax, 2, 20); F.platAll = numIn(d.platAll == null ? 5 : d.platAll, 2, 20);
    tw2.appendChild(field("منصة زيادة في الشهر", F.plat)); tw2.appendChild(field("أقصى عدد منصات", F.platMax)); tw2.appendChild(field("من كام منصة نقترح باقة كل المنصات", F.platAll));
    g.appendChild(tw2);
    F.ugcTip = el("textarea"); F.ugcTip.rows = 2; F.ugcTip.maxLength = 300; F.ugcTip.value = d.ugcTip || "";
    F.ugcTipEn = el("textarea"); F.ugcTipEn.rows = 2; F.ugcTipEn.maxLength = 400; F.ugcTipEn.dir = "ltr"; F.ugcTipEn.value = d.ugcTipEn || "";
    g.appendChild(field("شرح UGC اللي بيظهر على علامة ⓘ", F.ugcTip)); g.appendChild(field("شرح UGC بالإنجليزي", F.ugcTipEn));
    g.appendChild(el("h3", "", "خصم المدة"));
    g.appendChild(el("p", "hint", "مثال: من 2 شهور خصم 10%. خلي النسبة 0 عشان تلغي الخصم ده."));
    F.disc = [];
    var dl = d.disc.slice(0, 3); while (dl.length < 3) dl.push({ m: [2, 3, 6][dl.length], p: 0 });
    dl.forEach(function (x) { var r = el("div", "two"), m = numIn(x.m, 2, 60), p = numIn(x.p, 0, 90); r.appendChild(field("من عدد شهور", m)); r.appendChild(field("نسبة الخصم %", p)); g.appendChild(r); F.disc.push([m, p]); });
    box.appendChild(g);
    d.list.forEach(function (p, i) {
      var c = el("div", "pk-ed");
      var hd = el("div", "pk-edh"); hd.appendChild(el("b", "", "الباقة " + (i + 1) + ": " + (p.name || "")));
      var ac = el("div", "acts");
      ac.appendChild(btn("↑", "mini", function () { collectPkgs(); if (i > 0) { var t = PK.list[i]; PK.list[i] = PK.list[i - 1]; PK.list[i - 1] = t; RAWPK(); } }));
      ac.appendChild(btn("↓", "mini", function () { collectPkgs(); if (i < PK.list.length - 1) { var t = PK.list[i]; PK.list[i] = PK.list[i + 1]; PK.list[i + 1] = t; RAWPK(); } }));
      var del = el("button", "del", "حذف"); del.type = "button"; confirmBtn(del, function () { collectPkgs(); PK.list.splice(i, 1); RAWPK(); busy = false; }); ac.appendChild(del);
      hd.appendChild(ac); c.appendChild(hd);
      var f = { id: p.id || newId() };
      f.name = txtIn(p.name, 40); f.nameEn = txtIn(p.nameEn, 40, 1); f.price = numIn(p.price, 0, 10000000);
      f.plats = numIn(p.plats >= 99 ? "" : p.plats, 0, 98); f.plats.placeholder = "فاضي = جميع المنصات";
      f.posts = numIn(p.posts, 0, 999); f.stories = numIn(p.stories, 0, 999); f.videos = numIn(p.videos, 0, 999);
      f.badge = txtIn(p.badge, 30); f.badgeEn = txtIn(p.badgeEn, 30, 1); f.items = linesIn(p.items); f.itemsEn = linesIn(p.itemsEn, 1);
      var r1 = el("div", "two"); r1.appendChild(field("اسم الباقة", f.name)); r1.appendChild(field("الاسم بالإنجليزي", f.nameEn)); c.appendChild(r1);
      var r2 = el("div", "two"); r2.appendChild(field("السعر الشهري (ريال)", f.price)); r2.appendChild(field("عدد المنصات", f.plats)); c.appendChild(r2);
      var r3 = el("div", "two three"); r3.appendChild(field("بوستات", f.posts)); r3.appendChild(field("ستوري", f.stories)); r3.appendChild(field("فيديوهات", f.videos)); c.appendChild(r3);
      var r4 = el("div", "two"); r4.appendChild(field("شارة (مثل الأكثر طلبًا، اختياري)", f.badge)); r4.appendChild(field("الشارة بالإنجليزي", f.badgeEn)); c.appendChild(r4);
      c.appendChild(field("باقي المميزات (كل ميزة في سطر)", f.items)); c.appendChild(field("المميزات بالإنجليزي (نفس الترتيب)", f.itemsEn));
      F.pk.push(f); box.appendChild(c);
    });
    if (d.list.length < 8) box.appendChild(btn("+ إضافة باقة", "btn ghost small", function () { collectPkgs(); PK.list.push({ id: newId(), name: "باقة جديدة", price: 0, plats: 99, posts: 0, stories: 0, videos: 0, items: [], itemsEn: [] }); RAWPK(); }));
    PK = { F: F, list: d.list.slice() };
  }
  function n0(i, def) { var v = parseInt(i.value, 10); return isFinite(v) ? v : def; }
  function lines(t) { return t.value.split("\n").map(function (x) { return x.trim(); }).filter(Boolean).slice(0, 14); }
  function collectPkgs() {
    var F = PK.F, out = {
      title: F.title.value.trim(), titleEn: F.titleEn.value.trim(), sub: F.sub.value.trim(), subEn: F.subEn.value.trim(),
      vid: Math.max(0, n0(F.vid, 100)), vidP: Math.max(0, n0(F.vidP, 350)), post: Math.max(0, n0(F.post, 50)),
      plat: Math.max(0, n0(F.plat, 300)), platMax: Math.min(20, Math.max(2, n0(F.platMax, 7))), platAll: Math.min(20, Math.max(2, n0(F.platAll, 5))),
      ugcTip: F.ugcTip.value.trim(), ugcTipEn: F.ugcTipEn.value.trim(),
      disc: F.disc.map(function (x) { return { m: Math.max(2, n0(x[0], 2)), p: Math.min(90, Math.max(0, n0(x[1], 0))) }; }),
      list: F.pk.map(function (f) {
        var pl = n0(f.plats, 99);
        return { id: f.id, name: f.name.value.trim(), nameEn: f.nameEn.value.trim(), price: Math.max(0, n0(f.price, 0)), plats: pl <= 0 ? 99 : pl,
          posts: Math.max(0, n0(f.posts, 0)), stories: Math.max(0, n0(f.stories, 0)), videos: Math.max(0, n0(f.videos, 0)),
          badge: f.badge.value.trim(), badgeEn: f.badgeEn.value.trim(), items: lines(f.items), itemsEn: lines(f.itemsEn) };
      })
    };
    PK.list = out.list; PK.out = out; return out;
  }
  // يرسم الخانات تاني بعد الترتيب أو الإضافة أو الحذف (من غير حفظ)
  function RAWPK() { var o = PK.out; o.list = PK.list; drawPkgs(o); msg("اضغط «حفظ الباقات» عشان التغيير يظهر في الموقع."); }
  function savePkgs() {
    if (busy) return;
    var o = collectPkgs();
    if (o.list.some(function (p) { return p.name.length < 2; })) return msg("اكتب اسم كل باقة.", true);
    if (!o.list.length) return msg("لازم باقة واحدة على الأقل.", true);
    var b = $("#pkSave"); lock(b, true); msg("جارٍ الحفظ...");
    siteUpdate(function (d) { d.pkgs = o; }).then(function () { drawPkgs(); msg("تم حفظ الباقات. حدّث صفحة الموقع لتشاهد التغيير."); })
      .catch(function (e) { msg(e.message || "فشل الحفظ.", true); }).then(function () { lock(b, false); });
  }

  // ======================= البروفايلات =======================
  var pdfjs = null;
  function pdfLib() {
    if (!pdfjs) { pdfjs = import("./vendor/pdfjs/pdf.min.mjs").then(function (m) { m.GlobalWorkerOptions.workerSrc = "vendor/pdfjs/pdf.worker.min.mjs"; return m; }); pdfjs.catch(function () { pdfjs = null; }); }
    return pdfjs;
  }
  // غلاف من أول صفحة في الـ PDF
  function coverFromPdf(file) {
    return Promise.all([pdfLib(), file.arrayBuffer()]).then(function (r) {
      return r[0].getDocument({ data: new Uint8Array(r[1]), isEvalSupported: false, cMapUrl: "vendor/pdfjs/cmaps/", cMapPacked: true, standardFontDataUrl: "vendor/pdfjs/standard_fonts/" }).promise;
    }).then(function (doc) { return doc.getPage(1); }).then(function (pg) {
      var v1 = pg.getViewport({ scale: 1 }), sc = 1000 / Math.max(v1.width, v1.height), vp = pg.getViewport({ scale: sc });
      var c = document.createElement("canvas"); c.width = Math.round(vp.width); c.height = Math.round(vp.height);
      var x = c.getContext("2d"); x.fillStyle = "#fff"; x.fillRect(0, 0, c.width, c.height);
      return pg.render({ canvasContext: x, viewport: vp }).promise.then(function () { return new Promise(function (res, rej) { c.toBlob(function (b) { b ? res(b) : rej(new Error("تعذر عمل الغلاف.")); }, "image/jpeg", 0.85); }); });
    });
  }
  function profList() { return Array.isArray(RAW.profiles) ? RAW.profiles : []; }
  function drawProfiles() {
    var box = $("#fList"); if (!box) return; box.textContent = "";
    var list = profList();
    if (!list.length) { box.appendChild(el("p", "hint", "لا توجد بروفايلات بعد.")); return; }
    list.forEach(function (p, i) {
      var r = el("div", "row"), who = el("div", "who"), d = el("div");
      who.appendChild(logoBox(p.cover, p.name));
      d.appendChild(el("b", "", p.name)); var a = el("a", "pv", "فتح الـ PDF ↗"); a.href = p.pdf; a.target = "_blank"; a.rel = "noopener"; d.appendChild(a); who.appendChild(d);
      var acts = el("div", "acts");
      acts.appendChild(btn("↑", "mini", function () { if (!busy && i > 0) moveProf(p.id, -1); }));
      acts.appendChild(btn("↓", "mini", function () { if (!busy && i < list.length - 1) moveProf(p.id, 1); }));
      acts.appendChild(btn("تعديل", "edit", function () { if (!busy) editProf(p, r); }));
      var b = el("button", "del", "حذف"); b.type = "button"; confirmBtn(b, function () { removeProf(p, b); }); acts.appendChild(b);
      r.appendChild(who); r.appendChild(acts); box.appendChild(r);
    });
  }
  function cleanPName(v) { return String(v || "").split("\n").map(function (x) { return x.trim(); }).filter(Boolean).slice(0, 3).join("\n"); }
  function upPdf(file) {
    if (!/pdf$/i.test(file.type || "") && !/\.pdf$/i.test(file.name || "")) return Promise.reject(new Error("الملف لازم يكون PDF."));
    if (file.size > 50 * 1024 * 1024) return Promise.reject(new Error("الملف أكبر من 50 ميجا. صغّره وارفعه تاني."));
    return upload("profiles/" + safeName(file.name, "pdf"), file, "application/pdf");
  }
  function upCover(img, pdfFile) {
    if (img) return uploadImage(img, "profiles", 1200);
    if (!pdfFile) return Promise.resolve("");
    return coverFromPdf(pdfFile).then(function (b) { return upload("profiles/" + safeName("cover-" + pdfFile.name, "jpg"), b, "image/jpeg"); }).catch(function () { return ""; });
  }
  function addProf() {
    if (busy) return;
    var name = cleanPName($("#fName").value), pf = $("#fPdf").files[0], cf = $("#fCover").files[0], made = [];
    if (name.length < 2) return msg("اكتب اسم الشركة.", true);
    if (!pf) return msg("اختار ملف البروفايل PDF.", true);
    var b = $("#fAdd"), row = { id: newId(), name: name, cover: "", pdf: "" }; lock(b, true); msg("جارٍ رفع البروفايل...");
    upPdf(pf).then(function (u) { row.pdf = u; made.push(u); msg("جارٍ تجهيز الغلاف..."); return upCover(cf, pf); })
      .then(function (c) { row.cover = c; if (c) made.push(c); return siteUpdate(function (d) { d.profiles = (Array.isArray(d.profiles) ? d.profiles : []).concat([row]); var en = $("#fNameEn").value.trim(); if (en) enPut(d, [[name, en]]); }); })
      .then(function () { drawProfiles(); ["#fName", "#fNameEn", "#fPdf", "#fCover"].forEach(function (s) { $(s).value = ""; }); msg("تمت الإضافة ويظهر في الموقع."); })
      .catch(function (e) { made.forEach(removeObj); msg(e.message || "فشل الرفع.", true); }).then(function () { lock(b, false); });
  }
  function editProf(p, row) {
    row.textContent = ""; row.className = "row editing";
    var ef = el("div", "ef"), t = el("textarea"), tEn = enIn(enOf(p.name)), pf = el("input"), cf = el("input");
    t.className = "cname"; t.rows = 2; t.maxLength = 60; t.value = p.name; pf.type = "file"; pf.accept = "application/pdf,.pdf"; cf.type = "file"; cf.accept = "image/*";
    ef.appendChild(field("اسم الشركة", t)); ef.appendChild(field("الاسم بالإنجليزي (اختياري)", tEn));
    ef.appendChild(field("تغيير ملف الـ PDF (اختياري)", pf)); ef.appendChild(field("تغيير الغلاف (اختياري)", cf));
    var acts = el("div", "acts");
    var save = btn("حفظ", "btn small", function () {
      if (busy) return;
      var name = cleanPName(t.value), nPdf = pf.files[0], nCv = cf.files[0], made = [], patch = {};
      if (name.length < 2) return msg("اكتب اسم الشركة.", true);
      lock(save, true); msg("جارٍ الحفظ...");
      (nPdf ? upPdf(nPdf).then(function (u) { patch.pdf = u; made.push(u); }) : Promise.resolve())
        .then(function () { return nCv || (nPdf && !p.cover) ? upCover(nCv, nPdf).then(function (c) { if (c) { patch.cover = c; made.push(c); } }) : null; })
        .then(function () { return siteUpdate(function (d) { (Array.isArray(d.profiles) ? d.profiles : []).forEach(function (o) { if (o && o.id === p.id) { o.name = name; if (patch.pdf) o.pdf = patch.pdf; if (patch.cover) o.cover = patch.cover; } }); enPut(d, [[name, tEn.value]]); }); })
        .then(function () { if (patch.pdf && p.pdf) removeObj(p.pdf); if (patch.cover && p.cover) removeObj(p.cover); drawProfiles(); msg("تم حفظ التعديل."); })
        .catch(function (e) { made.forEach(removeObj); msg(e.message || "فشل الحفظ.", true); }).then(function () { lock(save, false); });
    });
    acts.appendChild(save); acts.appendChild(btn("إلغاء", "edit", drawProfiles));
    ef.appendChild(acts); row.appendChild(ef);
  }
  function removeProf(p, b) {
    lock(b, true); msg("جارٍ الحذف...");
    siteUpdate(function (d) { d.profiles = (Array.isArray(d.profiles) ? d.profiles : []).filter(function (o) { return !(o && o.id === p.id); }); })
      .then(function () { removeObj(p.pdf); removeObj(p.cover); drawProfiles(); msg("تم الحذف."); })
      .catch(function (e) { msg(e.message || "فشل الحذف.", true); }).then(function () { busy = false; });
  }
  function moveProf(id, dir) {
    busy = true; msg("جارٍ الترتيب...");
    siteUpdate(function (d) {
      var list = Array.isArray(d.profiles) ? d.profiles : [], i = -1;
      list.forEach(function (o, j) { if (o && o.id === id) i = j; });
      var j = i + dir; if (i < 0 || j < 0 || j >= list.length) return;
      var tmp = list[i]; list[i] = list[j]; list[j] = tmp; d.profiles = list;
    }).then(function () { drawProfiles(); msg(""); })
      .catch(function (e) { msg(e.message || "فشل الترتيب.", true); }).then(function () { busy = false; });
  }

  // ======================= نماذج الإعدادات (مبنية من وصف) =======================
  var FORMS = {
    home: [
      { h: "الواجهة" },
      { k: "hero.title1", l: "العنوان: السطر الأول", m: 60 }, { k: "hero.title2", l: "العنوان: السطر الثاني (ملوّن)", m: 60 },
      { k: "hero.lead", l: "النص تحت العنوان", area: 1, m: 300 },
      { k: "hero.lead2", l: "سطر تصميم المواقع والتطبيقات (يظهر تحت النص)", m: 120 },
      { k: "hero.btn1", l: "نص الزر الأول", m: 30 }, { k: "hero.btn2", l: "نص الزر الثاني", m: 30 },
      { k: "hero.stripTitle", l: "عنوان الشريط المتحرك", m: 40 },
      { k: "hero.bg", l: "صورة خلفية الواجهة (اختياري)", img: 1, max: 1920 },
      { k: "hero.videoUrl", l: "فيديو الواجهة: رابط من أي منصة (يوتيوب وتيك توك وفيسبوك وإنستجرام وفيمو تشتغل في الواجهة مباشرة)", dir: 1, m: 500, v: function (x) { if (!x) return ""; try { A.detect(x); return ""; } catch (e) { return e.message; } } },
      { k: "hero.videoFile", l: "أو ارفع فيديو للواجهة (حتى 50 ميجا، يعمل تلقائياً بدون صوت ومتكرر). الملف المرفوع له الأولوية.", video: 1 },
      { h: "الأرقام" },
      { k: "stats", l: "الأرقام التي تعدّ من 0", list: 1, cols: [{ k: "n", l: "الرقم", num: 1 }, { k: "label", l: "الوصف" }], max: 6 },
      { h: "من نحن" },
      { k: "about.title", l: "العنوان", m: 40 }, { k: "about.p1", l: "الفقرة الأولى", area: 1, m: 600 }, { k: "about.p2", l: "الفقرة الثانية", area: 1, m: 600 },
      { k: "about.ticks", l: "النقاط", list: 1, scalar: 1, max: 8 },
      { h: "عناوين الأقسام" },
      { k: "texts.servicesTitle", l: "عنوان الخدمات", m: 40 }, { k: "texts.servicesSub", l: "نص تحت عنوان الخدمات", m: 120 },
      { k: "texts.offersHomeTitle", l: "عنوان قسم العروض", m: 40 }, { k: "texts.offersHomeSub", l: "نص تحت عنوان العروض", m: 120 },
      { k: "texts.contactTitle", l: "عنوان التواصل", m: 40 }, { k: "texts.contactSub", l: "نص تحت عنوان التواصل", m: 160 }
    ],
    pages: [
      { h: "صفحة الأعمال" },
      { k: "texts.worksEyebrow", l: "العنوان الصغير", m: 40 }, { k: "texts.worksTitle", l: "العنوان", m: 40 }, { k: "texts.worksLead", l: "النص", area: 1, m: 300 },
      { h: "صفحة العروض" },
      { k: "texts.offersEyebrow", l: "العنوان الصغير", m: 40 }, { k: "texts.offersTitle", l: "العنوان", m: 40 }, { k: "texts.offersLead", l: "النص", area: 1, m: 300 },
      { k: "texts.offersEmpty", l: "نص عند عدم وجود عروض", area: 1, m: 300 }
    ],
    services: [
      { k: "services", l: "الخدمات", list: 1, track: "title", min: 1, max: 20, cols: [{ k: "icon", l: "أيقونة", m: 4 }, { k: "title", l: "اسم الخدمة", m: 40 }, { k: "text", l: "الوصف", m: 200 }, { k: "titleEn", l: "اسم الخدمة بالإنجليزي (اختياري)", m: 60, dir: 1 }, { k: "textEn", l: "الوصف بالإنجليزي (اختياري)", m: 300, dir: 1 }, { k: "desc", l: "شرح الخدمة المنوّر في صفحة أعمالنا (2-3 سطور)", m: 500, area: 1 }, { k: "descEn", l: "الشرح بالإنجليزي (اختياري)", m: 700, area: 1, dir: 1 }, { k: "media", l: "صورة/فيديو للبطاقة (رابط، اختياري)", m: 400, dir: 1 }] }
    ],
    brand: [
      { k: "name", l: "اسم الشركة", m: 40 }, { k: "tagline", l: "الشعار النصي (يظهر فوق العنوان)", m: 80 },
      { k: "logoMark", l: "شعار الهيدر والواجهة (يفضّل PNG شفاف)", img: 1, max: 800, png: 1 },
      { k: "logo", l: "شعار صفحة من نحن", img: 1, max: 800, png: 1 },
      { k: "accent", l: "اللون الرئيسي للموقع", color: 1 },
      { h: "الأحجام والتأثيرات" },
      { k: "ui.fs", l: "حجم الكتابة في الموقع كله", range: [80, 130, 5], def: 100 },
      { k: "ui.is", l: "حجم الأيقونات (الخدمات، السوشيال، أزرار واتساب والاتصال)", range: [60, 180, 5], def: 100 },
      { k: "ui.ss", l: "حجم الشعار والأزرار والأشكال", range: [70, 150, 5], def: 100 },
      { k: "ui.logoFx", l: "حركة الشعار (تظهر في الموقع والبوابة والتطبيقات). اختر وشاهد المعاينة:", fx: 1 },
      { k: "ui.glow", l: "ضوء خفيف يتبع مؤشر الماوس (الكمبيوتر فقط)", check: 1 }
    ],
    contact: [
      { k: "whatsapp", l: "رقم الواتساب بصيغة دولية بدون + (مثل 966507588176)", dir: 1, m: 20, v: function (x) { return /^\d{9,15}$/.test(x) ? "" : "رقم الواتساب أرقام فقط (9 إلى 15 رقماً)."; } },
      { k: "phoneShow", l: "الرقم الظاهر للزوار", dir: 1, m: 20 },
      { k: "email", l: "البريد (اتركه فارغاً لإخفائه)", dir: 1, m: 80, v: function (x) { return !x || /.+@.+\..+/.test(x) ? "" : "البريد غير صحيح."; } },
      { k: "address", l: "العنوان", m: 120 }, { k: "hours", l: "أوقات العمل", m: 120 },
      { k: "web3formsKey", l: "مفتاح نموذج التواصل web3forms (اختياري)", dir: 1, m: 60 },
      { k: "social", l: "حسابات السوشيال", list: 1, cols: [{ k: "name", l: "الاسم", m: 30 }, { k: "url", l: "الرابط (https://)", m: 300, dir: 1, https: 1 }], max: 10 },
      { k: "bot.greeting", l: "رسالة ترحيب المساعد الآلي", area: 1, m: 200 },
      { k: "bot.fallback", l: "ردّ المساعد عند عدم الفهم", area: 1, m: 200 }
    ],
    chat: [
      { k: "bot.greeting", l: "رسالة الترحيب", area: 1, m: 200 },
      { k: "bot.fallback", l: "الرد عندما لا يفهم المساعد السؤال", area: 1, m: 200 },
      { k: "bot.quick", l: "أزرار الأسئلة السريعة (تظهر للزائر)", list: 1, scalar: 1, max: 8 },
      { k: "bot.faq", l: "الكلمات المفتاحية والردود", list: 1, faq: 1, stack: 1, max: 80, cols: [{ k: "kw", l: "الكلمات المفتاحية (افصل بينها بفاصلة)، مثل: سعر، تكلفة، كم", m: 200 }, { k: "a", l: "الرد الآلي", m: 500, area: 1 }] }
    ]
  };
  var FIELDS = {}; // tab -> [{spec, collect}]

  // ---- بنود الخدمة: أيقونة منصة جاهزة أو لوجو مرفوع + الكلام ----
  var PLATS = [["google", "G", "#fff", "#4285F4", "جوجل"], ["snapchat", "👻", "#FFFC00", "#000", "سناب شات"], ["tiktok", "♪", "#010101", "#fff", "تيك توك"], ["facebook", "f", "#1877F2", "#fff", "فيسبوك"], ["youtube", "▶", "#FF0000", "#fff", "يوتيوب"], ["instagram", "◎", "#d6249f", "#fff", "إنستجرام"], ["x", "𝕏", "#000", "#fff", "إكس"], ["whatsapp", "✆", "#25D366", "#fff", "واتساب"]];
  function platChip(it) {
    var c = el("span", "pchip");
    if (it.logo && String(it.logo).indexOf(PUB) === 0) { var im = el("img"); im.src = it.logo; im.alt = ""; c.appendChild(im); c.style.background = "#fff"; return c; }
    var p = PLATS.filter(function (x) { return x[0] === it.k; })[0] || PLATS[0]; c.textContent = p[1]; c.style.background = p[2]; c.style.color = p[3]; c.title = p[4]; return c;
  }
  function itemsEditor(items) {
    var box = el("div", "sitems"), list = el("div", "silist"), act = null;
    box.appendChild(el("b", "", "البنود (اختياري)"));
    box.appendChild(el("small", "hint", "كل بند بلوجو صغير وكلام. دوس على لوجو البند وبعدين اختار لوجو تاني من تحت لو عايز تغيّره."));
    box.appendChild(list);
    function setAct(r) { act = r; [].forEach.call(list.children, function (x) { x.classList.toggle("on", x === r); }); }
    function paint(r) { var old = r.querySelector(".pchip"); var n = platChip(r._it); n.addEventListener("click", function () { setAct(r); }); r.replaceChild(n, old); }
    function addRow(it) {
      var r = el("div", "sirow"); r._it = { id: it.id || ("i" + Date.now().toString(36) + Math.random().toString(36).slice(2, 6)), k: it.k || "", logo: it.logo || "" };
      r.appendChild(el("span", "pchip")); var t = el("input"); t.maxLength = 80; t.value = it.t || ""; t.placeholder = "مثلاً: حملات إعلانية على سناب شات"; r.appendChild(t); r._t = t;
      var c = el("div", "ctl");
      c.appendChild(btn("↑", "mini", function () { if (r.previousSibling) list.insertBefore(r, r.previousSibling); }));
      c.appendChild(btn("↓", "mini", function () { if (r.nextSibling) list.insertBefore(r.nextSibling, r); }));
      c.appendChild(btn("✕", "mini", function () { if (act === r) act = null; r.remove(); }));
      r.appendChild(c); list.appendChild(r); paint(r); return r;
    }
    items.forEach(function (it) { if (it && typeof it.t === "string") addRow(it); });
    var pick = el("div", "ppick"); pick.appendChild(el("small", "hint", "اللوجو:"));
    PLATS.forEach(function (p) {
      var ch = platChip({ k: p[0] }); ch.classList.add("pk"); ch.setAttribute("role", "button"); ch.tabIndex = 0;
      ch.addEventListener("click", function () { var r = act || addRow({ k: p[0] }); r._it.k = p[0]; r._it.logo = ""; paint(r); setAct(r); if (!r._t.value) r._t.focus(); });
      pick.appendChild(ch);
    });
    var up = el("input"); up.type = "file"; up.accept = "image/*"; up.hidden = true;
    up.addEventListener("change", function () {
      var f = up.files[0]; if (!f) return; var r = act || addRow({ k: "" }); msg("جارٍ رفع اللوجو...");
      uploadImage(f, "site", 160, "image/png").then(function (pth) { r._it.logo = pth; r._it.k = ""; paint(r); setAct(r); msg("اترفع اللوجو. متنساش تدوس حفظ."); }).catch(function (e) { msg(e.message || "فشل رفع اللوجو.", true); }).then(function () { up.value = ""; });
    });
    pick.appendChild(btn("⬆ رفع لوجو", "mini", function () { up.click(); })); pick.appendChild(up);
    box.appendChild(pick);
    box.appendChild(btn("+ بند", "mini", function () { if (list.children.length < 12) { var r = addRow({ k: "google" }); setAct(r); r._t.focus(); } }));
    return { node: box, get: function () {
      var out = [];
      [].forEach.call(list.children, function (r) { var t = r._t.value.trim(); if (!t) return; var o = { id: r._it.id, t: t }; if (r._it.logo) o.logo = r._it.logo; else o.k = r._it.k || "google"; out.push(o); });
      return out;
    } };
  }
  function mkList(spec, items) {
    var wrap = el("div", "lst"), rows = el("div", "lst"); wrap.appendChild(rows);
    function addRow(it) {
      var r = el("div", "lrow"), cells = el("div", "cells" + (spec.scalar ? "" : spec.stack ? " stack" : spec.cols.length === 3 ? " c3" : spec.cols.length === 2 ? " c2" : ""));
      var inputs = [];
      if (spec.scalar) { var i0 = el("input"); i0.maxLength = 120; i0.value = it || ""; cells.appendChild(i0); inputs.push({ c: null, i: i0 }); }
      else spec.cols.forEach(function (c) {
        var i = el(c.area ? "textarea" : "input"); if (c.area) i.rows = 3; i.maxLength = c.m || 100; i.placeholder = c.l; if (c.num) { i.type = "number"; i.min = "0"; i.max = "99999999"; i.inputMode = "numeric"; } if (c.dir) i.dir = "ltr";
        i.value = it && it[c.k] != null ? it[c.k] : ""; i.title = c.l; cells.appendChild(i); inputs.push({ c: c, i: i });
      });
      if (spec.track && it) r.dataset.orig = it[spec.track] || "";
      if (it && it._dyn) { r.dataset.dyn = it._dyn; r.dataset.gen = it._gen || ""; }
      var ctl = el("div", "ctl");
      ctl.appendChild(btn("↑", "mini", function () { if (r.previousSibling) rows.insertBefore(r, r.previousSibling); }));
      ctl.appendChild(btn("↓", "mini", function () { if (r.nextSibling) rows.insertBefore(r.nextSibling, r); }));
      if (spec.k === "services") ctl.appendChild(btn("👁", "mini eye", function () { r.classList.toggle("hid"); this.title = r.classList.contains("hid") ? "إظهار الخدمة" : "إخفاء الخدمة"; }));
      ctl.appendChild(btn("✕", "mini", function () { r.remove(); }));
      r.appendChild(cells); r.appendChild(ctl); r._in = inputs; rows.appendChild(r);
      if (spec.k === "services") {
        if (it && it.hidden) r.classList.add("hid");
        r.insertBefore(el("span", "hid-tag", "مخفية"), cells);
        var ie = itemsEditor(it && Array.isArray(it.items) ? it.items : []); r.appendChild(ie.node); r._items = ie.get;
      }
    }
    (items || []).forEach(addRow);
    wrap.appendChild(btn("+ إضافة", "mini", function () { if (!spec.max || rows.children.length < spec.max) addRow(spec.scalar ? "" : {}); }));
    wrap._get = function () {
      var out = [];
      Array.prototype.forEach.call(rows.children, function (r) {
        if (spec.scalar) { var v = r._in[0].i.value.trim(); if (v) out.push(v); return; }
        var o = {}, any = false;
        r._in.forEach(function (x) { var v = x.i.value.trim(); if (v) any = true; o[x.c.k] = x.c.num ? (v === "" ? "" : Math.max(0, Math.round(+v))) : v; });
        if (any && r._items) { var its = r._items(); if (its.length) o.items = its; if (r.classList.contains("hid")) o.hidden = 1; }
        if (any) { if (spec.track) o._o = r.dataset.orig || ""; if (r.dataset.dyn) { o._dyn = r.dataset.dyn; o._gen = r.dataset.gen; } out.push(o); }
      });
      return out;
    };
    return wrap;
  }

  function buildForm(tab) {
    var box = $("#f-" + tab); box.textContent = ""; FIELDS[tab] = [];
    FORMS[tab].forEach(function (spec) {
      if (spec.h) { box.appendChild(el("h3", "", spec.h)); return; }
      var cur = A.getPath(M, spec.k), f = { spec: spec }, node;
      if (spec.list) {
        var items = Array.isArray(cur) ? cur : [];
        if (spec.faq) items = items.map(function (q) { var g = q.a == null ? dynText(q.dyn) : ""; return { kw: (q.k || []).join("، "), a: q.a == null ? g : q.a, _dyn: q.a == null ? (q.dyn || "") : "", _gen: g }; });
        var lw = mkList(spec, items); node = el("div"); node.appendChild(el("b", "", spec.l)); node.appendChild(lw);
        f.collect = function (next, ctx) {
          var arr = lw._get();
          if (spec.min && arr.length < spec.min) throw new Error("أضف عنصراً واحداً على الأقل في: " + spec.l);
          if (spec.k === "services") {
            var seen = {};
            arr.forEach(function (s) {
              if (s.title.length < 2) throw new Error("اسم الخدمة قصير.");
              if (seen[s.title]) throw new Error("اسم الخدمة مكرر: " + s.title);
              seen[s.title] = 1; if (!s.icon) s.icon = "⭐";
              if (s._o && s._o !== s.title) ctx.renames.push([s._o, s.title]);
            });
            next.appsSvc = 1; next.itemsInit = 1; next.profSvc = 1; // بعد أول حفظ للخدمات يُحترم اختيارك (لو حذفت خدمة المواقع أو التطبيقات ماترجعش لوحدها)
          }
          if (spec.k === "stats") arr.forEach(function (s) { if (s.n === "" || !s.label) throw new Error("أكمل الرقم والوصف في كل سطر من الأرقام."); });
          if (spec.k === "social") arr.forEach(function (s) { if (!s.name || !/^https:\/\//i.test(s.url || "")) throw new Error("رابط السوشيال يجب أن يبدأ بـ https:// ومعه اسم."); });
          if (spec.faq) arr = arr.map(function (r) {
            var kws = String(r.kw || "").split(/[,،\n]/).map(function (x) { return x.trim(); }).filter(Boolean);
            if (!kws.length || !r.a) throw new Error("أكمل الكلمات المفتاحية والرد في كل سطر.");
            return r._dyn && r.a === r._gen ? { k: kws, a: null, dyn: r._dyn } : { k: kws, a: r.a };
          });
          arr.forEach(function (s) { delete s._o; });
          if (arr.length || spec.k === "social") A.setPath(next, spec.k, arr); else A.delPath(next, spec.k);
        };
      } else if (spec.img || spec.video) {
        var input = el("input"); input.type = "file"; input.accept = spec.video ? "video/mp4,video/webm" : "image/*"; f.cur = cur || ""; f.removed = false;
        var prev = el("img"); prev.alt = ""; if (spec.img && f.cur && f.cur.indexOf(PUB) === 0) prev.src = f.cur; else prev.hidden = true;
        var rm = btn("إزالة", "mini", function () { f.removed = true; input.value = ""; prev.hidden = true; });
        var iw = el("div", "imgf"); iw.appendChild(prev); if (spec.video && f.cur) iw.appendChild(el("small", "hint", "يوجد فيديو مرفوع حالياً")); iw.appendChild(input); iw.appendChild(rm);
        node = el("div"); node.appendChild(el("b", "", spec.l)); node.appendChild(iw);
        f.collect = function (next, ctx) {
          var file = input.files[0];
          if (file && spec.video) {
            if (file.size > MAX_VIDEO) throw new Error("حجم الفيديو أكبر من 50 ميجا.");
            var vext = (file.name.split(".").pop() || "mp4").toLowerCase().replace(/[^a-z0-9]/g, "").slice(0, 4) || "mp4";
            return upload("site/" + safeName(file.name, vext), file, file.type || "video/mp4").then(function (p) { if (f.cur) ctx.olds.push(f.cur); f.cur = p; A.setPath(next, spec.k, p); });
          }
          if (file) return uploadImage(file, "site", spec.max || 1200, spec.png ? "image/png" : "image/jpeg").then(function (p) { if (f.cur) ctx.olds.push(f.cur); f.cur = p; A.setPath(next, spec.k, p); });
          if (f.removed) { if (f.cur) ctx.olds.push(f.cur); f.cur = ""; A.delPath(next, spec.k); }
        };
      } else if (spec.fx) {
        var FXL = [["float", "عائم (الافتراضي)"], ["pulse", "نبض"], ["glow", "توهج"], ["flip", "دوران 3D"], ["swing", "تأرجح"], ["bounce", "قفز"], ["shine", "لمعان"], ["rec", "وميض REC"], ["zoom", "تنفّس"], ["none", "ثابت"]];
        var fxv = typeof cur === "string" && FXL.some(function (x) { return x[0] === cur; }) ? cur : "float";
        var fg = el("div", "fxgrid");
        FXL.forEach(function (x) {
          var b = el("button", "fxp" + (x[0] === fxv ? " on" : "")); b.type = "button"; b.dataset.p = x[0];
          var im = el("img"); im.src = "assets/logo-mark.png"; im.alt = ""; im.width = 56; im.height = 41; b.appendChild(im); b.appendChild(el("span", "", x[1]));
          b.addEventListener("click", function () { fxv = x[0]; [].forEach.call(fg.children, function (c) { c.classList.toggle("on", c === b); }); });
          fg.appendChild(b);
        });
        node = el("div"); node.appendChild(el("b", "", spec.l)); node.appendChild(fg);
        f.collect = function (next) {
          if (fxv === "float") { A.delPath(next, spec.k); try { localStorage.removeItem("alf_fx"); delete document.documentElement.dataset.fx; } catch (e) {} }
          else { A.setPath(next, spec.k, fxv); try { localStorage.setItem("alf_fx", fxv); document.documentElement.dataset.fx = fxv; } catch (e) {} }
        };
      } else if (spec.range) {
        var rg = el("input"); rg.type = "range"; rg.min = spec.range[0]; rg.max = spec.range[1]; rg.step = spec.range[2]; rg.value = typeof cur === "number" ? cur : spec.def;
        var ro = el("output", "", rg.value + "%"); rg.addEventListener("input", function () { ro.textContent = rg.value + "%"; });
        var rw = el("div", "rng"); rw.appendChild(rg); rw.appendChild(ro); rw.appendChild(btn("افتراضي", "mini", function () { rg.value = spec.def; ro.textContent = spec.def + "%"; }));
        node = el("div"); node.appendChild(el("b", "", spec.l)); node.appendChild(rw);
        f.collect = function (next) { if (+rg.value === spec.def) A.delPath(next, spec.k); else A.setPath(next, spec.k, +rg.value); };
      } else if (spec.check) {
        var ck = el("input"); ck.type = "checkbox"; ck.checked = cur !== 0;
        node = el("label", "chk"); node.appendChild(ck); node.appendChild(document.createTextNode(" " + spec.l));
        f.collect = function (next) { if (ck.checked) A.delPath(next, spec.k); else A.setPath(next, spec.k, 0); };
      } else if (spec.color) {
        var ci = el("input"); ci.type = "color"; ci.value = /^#[0-9a-f]{6}$/i.test(cur || "") ? cur : "#d98e45";
        var reset = btn("اللون الافتراضي", "mini", function () { ci.value = "#d98e45"; ci.dataset.reset = "1"; });
        ci.addEventListener("input", function () { ci.dataset.reset = ""; ci.dataset.set = "1"; });
        ci.dataset.set = /^#[0-9a-f]{6}$/i.test(cur || "") ? "1" : "";
        var cw = el("div", "imgf"); cw.appendChild(ci); cw.appendChild(reset);
        node = el("div"); node.appendChild(el("b", "", spec.l)); node.appendChild(cw);
        f.collect = function (next) { if (ci.dataset.reset === "1" || ci.dataset.set !== "1") A.delPath(next, spec.k); else A.setPath(next, spec.k, ci.value); };
      } else {
        var inp = spec.area ? el("textarea") : el("input"); if (spec.area) inp.rows = 3; inp.maxLength = spec.m || 200; if (spec.dir) inp.dir = "ltr";
        inp.value = typeof cur === "string" ? cur : "";
        node = field(spec.l, inp);
        f.collect = function (next) {
          var v = inp.value.trim();
          if (spec.v) { var er = spec.v(v); if (er) throw new Error(er); }
          if (v) A.setPath(next, spec.k, v); else A.delPath(next, spec.k);
        };
      }
      box.appendChild(node); FIELDS[tab].push(f);
    });
  }

  function persist(data) {
    return api("/rest/v1/site_settings?id=eq.main", { method: "PATCH", json: { data: data, updated_at: new Date().toISOString() } }).then(function (rows) {
      if (Array.isArray(rows) && rows.length) return;
      return api("/rest/v1/site_settings", { method: "POST", json: { id: "main", data: data } });
    });
  }
  function saveTab(tab, b) {
    if (busy) return;
    lock(b, true); msg("جارٍ الحفظ...");
    var next = JSON.parse(JSON.stringify(RAW)), ctx = { olds: [], renames: [] }, chain = Promise.resolve();
    FIELDS[tab].forEach(function (f) { chain = chain.then(function () { return f.collect(next, ctx); }); });
    chain.then(function () { return readFresh(); })
      .then(function (fresh) { ["clients", "apps", "workPlat", "en", "pkgs", "profiles"].forEach(function (k) { if (k in fresh) next[k] = fresh[k]; else delete next[k]; }); return persist(next); })
      .then(function () {
        return ctx.renames.reduce(function (p, rn) { return p.then(function () { return api("/rest/v1/works?cat=eq." + encodeURIComponent(rn[0]), { method: "PATCH", json: { cat: rn[1] } }); }); }, Promise.resolve());
      })
      .then(function () {
        RAW = next; M = A.withAppSvcs(A.merge(C0, RAW), RAW);
        ctx.olds.forEach(removeObj);
        catSelect($("#wCat"), $("#wCat").value);
        return ctx.renames.length ? readRows("works").then(drawWorks) : null;
      })
      .then(function () { buildForm(tab); msg("تم الحفظ. حدّث صفحة الموقع لتشاهد التغيير."); })
      .catch(function (e) { msg(e.message || "فشل الحفظ.", true); }).then(function () { lock(b, false); });
  }

  function dynText(d) {
    if (d === "hours") return "أوقات العمل: " + M.hours;
    if (d === "address") return "عنواننا: " + M.address;
    if (d === "contact") return "واتساب واتصال: " + M.phoneShow + (M.email ? " – البريد: " + M.email : "");
    return "";
  }

  // ======================= النسخ الاحتياطي =======================
  function download(name, text) {
    var b = new Blob([text], { type: "application/json" }), a = document.createElement("a");
    a.href = URL.createObjectURL(b); a.download = name; document.body.appendChild(a); a.click(); a.remove();
    setTimeout(function () { URL.revokeObjectURL(a.href); }, 3000);
  }
  function makeBackup(b) {
    if (busy) return;
    lock(b, true); msg("جارٍ تجهيز النسخة...");
    Promise.all([readRows("works"), readRows("ads"), api("/rest/v1/site_settings?select=data&id=eq.main")]).then(function (r) {
      var data = { app: "alfayz-site", version: 2, created: new Date().toISOString(), settings: (r[2][0] && r[2][0].data) || {}, works: r[0], ads: r[1] };
      download("alfayz-backup-" + new Date().toISOString().slice(0, 10) + ".json", JSON.stringify(data, null, 1));
      msg("تم تنزيل النسخة الاحتياطية (" + r[0].length + " عمل، " + r[1].length + " عرض). احفظها في مكان آمن.");
    }).catch(function (e) { msg(e.message || "فشل تجهيز النسخة.", true); }).then(function () { lock(b, false); });
  }
  var UUID = /^[0-9a-f-]{36}$/i, DATE = /^\d{4}-\d{2}-\d{2}$/;
  function okUrl(u) { return typeof u === "string" && u.length <= 600 && (u === "" || u.indexOf(PUB) === 0 || (/^assets\/[\w\-./]+$/.test(u) && u.indexOf("..") < 0) || /^https:\/\//i.test(u)); }
  function cleanKeys(o) { if (Array.isArray(o)) return o.map(cleanKeys); if (A.isObj(o)) { var r = {}; Object.keys(o).forEach(function (k) { if (k !== "__proto__" && k !== "constructor" && k !== "prototype") r[k] = cleanKeys(o[k]); }); return r; } return o; }
  function sanitizeBackup(d) {
    if (!A.isObj(d) || d.app !== "alfayz-site") throw new Error("هذا ليس ملف نسخة احتياطية من موقع الفايز.");
    var TYPES = ["image", "video", "youtube", "tiktok", "instagram", "vimeo", "facebook", "link"], works = [], ads = [];
    (Array.isArray(d.works) ? d.works : []).forEach(function (w) {
      if (!A.isObj(w) || !UUID.test(w.id || "") || typeof w.title !== "string" || w.title.length < 2 || w.title.length > 80 || typeof w.cat !== "string" || !w.cat || w.cat.length > 60 || TYPES.indexOf(w.type) < 0) return;
      var src = String(w.src || ""), okSrc = w.type === "youtube" ? /^[\w-]{11}$/.test(src) : (w.type === "image" || w.type === "video") ? (src && okUrl(src)) : /^https:\/\//i.test(src) && src.length <= 600;
      if (!okSrc || !okUrl(String(w.thumb || ""))) return;
      works.push({ id: w.id, title: w.title, cat: w.cat, type: w.type, src: src, thumb: String(w.thumb || ""), created_at: isNaN(Date.parse(w.created_at)) ? new Date().toISOString() : w.created_at });
    });
    (Array.isArray(d.ads) ? d.ads : []).forEach(function (x) {
      if (!A.isObj(x) || !UUID.test(x.id || "") || typeof x.title !== "string" || x.title.length < 2 || x.title.length > 80 || typeof x.text !== "string" || x.text.length < 2 || x.text.length > 240 || !okUrl(String(x.image || ""))) return;
      var bu = String(x.btn_url || "#contact"); if (!(bu === "#contact" || bu === "wa" || /^https:\/\//i.test(bu))) bu = "#contact";
      ads.push({ id: x.id, title: x.title, text: x.text, image: String(x.image || ""), btn_text: String(x.btn_text || "تواصل معنا").slice(0, 30), btn_url: bu,
        start_date: DATE.test(x.start_date || "") ? x.start_date : null, end_date: DATE.test(x.end_date || "") ? x.end_date : null, popup: !!x.popup,
        created_at: isNaN(Date.parse(x.created_at)) ? new Date().toISOString() : x.created_at });
    });
    var settings = A.isObj(d.settings) ? cleanKeys(d.settings) : {};
    if (JSON.stringify(settings).length > 200000) throw new Error("إعدادات النسخة كبيرة جداً.");
    return { settings: settings, works: works, ads: ads };
  }
  function restoreBackup(b) {
    if (busy) return;
    var file = $("#bkFile").files[0];
    if (!file) return msg("اختر ملف النسخة الاحتياطية أولاً.", true);
    if (file.size > 5 * 1024 * 1024) return msg("الملف كبير جداً.", true);
    if (b.dataset.sure !== "1") { b.dataset.sure = "1"; b.textContent = "اضغط مرة أخرى لتأكيد الاسترجاع"; setTimeout(function () { b.dataset.sure = ""; b.textContent = "استرجاع النسخة"; }, 6000); return; }
    b.dataset.sure = ""; b.textContent = "استرجاع النسخة";
    lock(b, true); msg("جارٍ الاسترجاع...");
    file.text().then(function (txt) {
      var d; try { d = sanitizeBackup(JSON.parse(txt)); } catch (e) { throw new Error(e.message && e.message.indexOf("ليس") >= 0 ? e.message : "الملف تالف أو ليس نسخة صحيحة."); }
      var up = function (table, rows) { return rows.length ? api("/rest/v1/" + table + "?on_conflict=id", { method: "POST", json: rows, prefer: "resolution=merge-duplicates,return=minimal" }) : null; };
      return persist(d.settings).then(function () { return up("works", d.works); }).then(function () { return up("ads", d.ads); }).then(function () {
        RAW = d.settings; M = A.withAppSvcs(A.merge(C0, RAW), RAW); catSelect($("#wCat")); Object.keys(FORMS).forEach(buildForm); drawClients(); drawApps(); drawPkgs(); drawProfiles();
        return refresh();
      }).then(function () { msg("تم الاسترجاع: " + d.works.length + " عمل، " + d.ads.length + " عرض، مع كل الإعدادات."); });
    }).catch(function (e) { msg(e.message || "فشل الاسترجاع.", true); }).then(function () { lock(b, false); });
  }

  // ---------- أحداث ----------
  $("#bkMake").addEventListener("click", function () { makeBackup(this); });
  $("#bkRestore").addEventListener("click", function () { restoreBackup(this); });
  $("#wType").addEventListener("change", function () {
    var t = this.value, isFile = t === "image" || t === "video";
    $("#wFileBox").hidden = !isFile; $("#wYtBox").hidden = isFile; $("#wThumbBox").hidden = isFile;
    $("#wFile").accept = t === "video" ? "video/mp4,video/webm" : "image/*";
  });
  document.querySelectorAll(".t[data-tab]").forEach(function (b) {
    b.addEventListener("click", function () {
      document.querySelectorAll(".t[data-tab]").forEach(function (x) { x.classList.toggle("on", x === b); });
      document.querySelectorAll('[id^="tab-"]').forEach(function (p) { p.hidden = p.id !== "tab-" + b.dataset.tab; });
      msg("");
    });
  });
  document.querySelectorAll("[data-save]").forEach(function (b) { b.addEventListener("click", function () { saveTab(b.dataset.save, b); }); });
  $("#wAdd").addEventListener("click", addWork);
  $("#wCat").addEventListener("change", syncWPlat);
  $("#aAdd").addEventListener("click", addAd);
  $("#cAdd").addEventListener("click", addClient);
  $("#pAdd").addEventListener("click", addApp);
  $("#pkSave").addEventListener("click", savePkgs);
  $("#fAdd").addEventListener("click", addProf);
  $("#pKind").addEventListener("change", function () { $("#pUrlL").firstChild.textContent = urlLabel(this.value); });
  function enter() {
    $("#loginBox").hidden = true; $("#app").hidden = false;
    return A.loadSettings(C0).then(function (raw) { RAW = raw || {}; M = A.withAppSvcs(A.merge(C0, RAW), RAW); catSelect($("#wCat")); Object.keys(FORMS).forEach(buildForm); drawClients(); drawApps(); drawPkgs(); drawProfiles(); initAddBg(); return loadPriv(); });
  }
  $("#logout").addEventListener("click", function () { clearSess(); $("#pass").value = ""; $("#app").hidden = true; $("#loginBox").hidden = false; });
  function login() {
    var lm = $("#loginMsg"), em = $("#email").value.trim(), pw = $("#pass").value;
    if (!URL_ || !KEY) { lm.textContent = "أكمل إعداد Supabase في config.js أولاً."; lm.className = "msg err"; return; }
    if (!/.+@.+\..+/.test(em) || !pw) { lm.textContent = "اكتب البريد وكلمة المرور."; lm.className = "msg err"; return; }
    lm.className = "msg"; lm.textContent = "جارٍ التحقق...";
    $("#loginBtn").disabled = true;
    auth("password", { email: em, password: pw })
      .then(function (j) { sess = { access: j.access_token, refresh: j.refresh_token }; return refresh(); })
      .then(function () { saveSess($("#remember").checked); $("#pass").value = ""; lm.textContent = ""; return enter(); })
      .catch(function (e) { sess = null; lm.textContent = e.message || "تعذر الدخول."; lm.className = "msg err"; })
      .then(function () { $("#loginBtn").disabled = false; });
  }
  $("#loginBtn").addEventListener("click", login);
  $("#pass").addEventListener("keydown", function (e) { if (e.key === "Enter") login(); });
  // استعادة جلسة محفوظة
  var old = URL_ && KEY ? loadSess() : null;
  if (old) { sess = old; refresh().then(enter).catch(function () { return auth("refresh_token", { refresh_token: old.refresh }).then(function (j) { sess = { access: j.access_token, refresh: j.refresh_token }; saveSess(!!localStorage.getItem("alf_s")); return refresh(); }).then(enter); }).catch(function () { clearSess(); }); }
})();
