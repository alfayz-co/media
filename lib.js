/* مكتبة مشتركة بين الموقع ولوحة الإدارة: دمج الإعدادات المحفوظة مع الافتراضية */
(function () {
  "use strict";
  function isObj(x) { return x && typeof x === "object" && !Array.isArray(x); }
  function merge(b, o) {
    var r = {}, k;
    for (k in b) r[k] = b[k];
    for (k in (o || {})) {
      if (k === "__proto__" || k === "constructor" || k === "prototype") continue;
      var v = o[k];
      if (isObj(v) && isObj(b[k])) r[k] = merge(b[k], v);
      else if (Array.isArray(v)) { if (v.length || k === "social") r[k] = v; }
      else if (typeof v === "string") { if (v !== "") r[k] = v; }
      else if (typeof v === "number" || typeof v === "boolean") r[k] = v;
    }
    return r;
  }
  function getPath(o, p) { return String(p).split(".").reduce(function (a, k) { return a == null ? a : a[k]; }, o); }
  function setPath(o, p, v) { var ks = String(p).split("."), t = o; ks.slice(0, -1).forEach(function (k) { if (!isObj(t[k])) t[k] = {}; t = t[k]; }); t[ks[ks.length - 1]] = v; }
  function delPath(o, p) { var ks = String(p).split("."), t = o; for (var i = 0; i < ks.length - 1; i++) { t = t[ks[i]]; if (!isObj(t)) return; } delete t[ks[ks.length - 1]]; }
  function ytId(u) { var m = String(u || "").match(/^[\w-]{11}$/) || String(u).match(/(?:youtu\.be\/|v=|embed\/|shorts\/|live\/)([\w-]{11})/); return m ? (m[1] || m[0]) : null; }
  // رابط واحد لأي منصة: يكتشف النوع تلقائياً. يرجع {type, src} أو يرمي خطأ بالعربية.
  function detect(u) {
    u = String(u || "").trim();
    if (!u) throw new Error("الصق الرابط أولاً.");
    if (/^[\w-]{11}$/.test(u)) return { type: "youtube", src: u };
    if (u.length > 500 || !/^https:\/\//i.test(u)) throw new Error("الرابط يجب أن يبدأ بـ https:// وألا يتجاوز 500 حرف.");
    var host; try { host = new URL(u).hostname.toLowerCase(); } catch (e) { throw new Error("الرابط غير صحيح."); }
    function h(re) { return re.test(host); }
    if (h(/(^|\.)(youtube\.com|youtu\.be|youtube-nocookie\.com)$/)) { var id = ytId(u); if (!id) throw new Error("هذا رابط قناة أو قائمة وليس فيديو يوتيوب."); return { type: "youtube", src: id }; }
    if (h(/(^|\.)tiktok\.com$/)) return { type: "tiktok", src: u };
    if (h(/(^|\.)instagram\.com$/)) return { type: "instagram", src: u };
    if (h(/(^|\.)vimeo\.com$/)) return { type: "vimeo", src: u };
    if (h(/(^|\.)(facebook\.com|fb\.watch|fb\.com)$/)) return { type: "facebook", src: u };
    return { type: "link", src: u };
  }
  // الإعدادات المحفوظة من لوحة الإدارة (قراءة عامة). تنتظر 2.5 ثانية كحد أقصى ثم تكمل بالافتراضي.
  function loadSettings(C) {
    var u = (C.supabaseUrl || "").replace(/\/+$/, ""), k = C.supabaseKey || "";
    if (!u || !k) return Promise.resolve({});
    var timeout = new Promise(function (res) { setTimeout(function () { res({}); }, 2500); });
    var f = fetch(u + "/rest/v1/site_settings?select=data&id=eq.main", { headers: { apikey: k, Authorization: "Bearer " + k } })
      .then(function (r) { return r.ok ? r.json() : []; })
      .then(function (rows) { return (rows[0] && rows[0].data) || {}; })
      .catch(function () { return {}; });
    return Promise.race([f, timeout]);
  }

  // ---- خدمتا تصميم المواقع والتطبيقات + العملاء بدون تكرار ----
  var APP_SVCS = [
    { icon: "🌐", title: "تصميم المواقع الإلكترونية", text: "مواقع سريعة وأنيقة تعمل على الجوال والكمبيوتر، مع لوحة تحكم سهلة لإدارة المحتوى." },
    { icon: "📱", title: "تصميم التطبيقات", text: "تطبيقات جوال وتطبيقات ويب بتصميم عصري وتجربة استخدام سهلة، جاهزة للنشر والتحميل." }
  ];
  // نوع الخدمة من اسمها: web = مواقع، app = تطبيقات، وإلا ""
  function appKind(t) {
    t = String(t || "");
    if (/تطبيق|ابلكيشن|أبلكيشن|application|\bapps?\b/i.test(t)) return "app";
    if (/مواقع|موقع إلكتروني|موقع الكتروني|website|web/i.test(t)) return "web";
    return "";
  }
  // لو الخدمات محفوظة من لوحة الإدارة قبل التحديث، تُضاف الخدمتان مرة واحدة (بعد أول حفظ للخدمات يُحترم اختياره)
  // بنود التسويق الجاهزة من الأول (لحد أول حفظ للخدمات من لوحة الإدارة)
  var DEF_ITEMS = [["google", "حملات إعلانية على جوجل"], ["snapchat", "حملات إعلانية على سناب شات"], ["tiktok", "حملات إعلانية على تيك توك"], ["facebook", "حملات إعلانية على فيسبوك"], ["youtube", "حملات إعلانية على يوتيوب"]];
  function withAppSvcs(M, raw) {
    raw = raw || {};
    if (!Array.isArray(M.services)) return M;
    if (!raw.appsSvc) {
      var have = {}; M.services.forEach(function (s) { var k = appKind(s && s.title); if (k) have[k] = 1; });
      var add = APP_SVCS.filter(function (s) { return !have[appKind(s.title)]; });
      if (add.length) M.services = M.services.concat(add);
    }
    // خانة «بروفايل لمشروعك» تتضاف مرة واحدة لو الخدمات محفوظة قبل التحديث
    if (!raw.profSvc && !M.services.some(function (s) { return s && /بروفايل|بروفيل/.test(s.title || ""); })) M.services = M.services.concat([PROF_SVC]);
    if (!raw.itemsInit) M.services = M.services.map(function (s) {
      if (!s || !/التسويق/.test(s.title || "") || (Array.isArray(s.items) && s.items.length)) return s;
      var c = {}; Object.keys(s).forEach(function (k) { c[k] = s[k]; });
      c.items = DEF_ITEMS.map(function (x) { return { id: x[0], k: x[0], t: x[1] }; }); return c;
    });
    return M;
  }
  var PROF_SVC = { icon: "📘", title: "بروفايل لمشروعك", text: "نصمم بروفايل احترافي لشركتك أو مشروعك يعرض خدماتك وأعمالك بشكل يليق بيك. تصفح نماذج من البروفايلات اللي صممناها.", titleEn: "Company Profiles", textEn: "We design a professional profile for your company or project that presents your services and work. Flip through profiles we designed." };
  function normName(n) {
    return String(n || "").trim().replace(/\s+/g, " ").replace(/ـ/g, "").replace(/[أإآ]/g, "ا").replace(/ة/g, "ه").replace(/ى/g, "ي").toLowerCase();
  }
  // عميل واحد لكل اسم: الأول بالترتيب، وإن لم يكن له شعار يؤخذ شعار أي نسخة مكررة
  function uniqClients(list) {
    var out = [], at = {};
    (list || []).forEach(function (c) {
      if (!c || typeof c.name !== "string" || !c.name.trim()) return;
      var k = normName(c.name);
      var bg = /^#[0-9a-f]{6}$/i.test(c.bg || "") ? c.bg : "";
      if (at[k] == null) { at[k] = out.length; out.push({ id: c.id || "", name: c.name.trim(), logo: c.logo || "", bg: bg }); }
      else { if (!out[at[k]].logo && c.logo) out[at[k]].logo = c.logo; if (!out[at[k]].bg && bg) out[at[k]].bg = bg; }
    });
    return out;
  }
  window.ALF = { APP_SVCS: APP_SVCS, appKind: appKind, withAppSvcs: withAppSvcs, normName: normName, uniqClients: uniqClients, merge: merge, getPath: getPath, setPath: setPath, delPath: delPath, loadSettings: loadSettings, isObj: isObj, detect: detect, ytId: ytId };
})();
