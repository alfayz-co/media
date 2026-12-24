(function () {
  "use strict";
  var C = window.CONFIG;
  var $ = function (s, r) { return (r || document).querySelector(s); };
  function el(tag, cls, text) {
    var n = document.createElement(tag);
    if (cls) n.className = cls;
    if (text != null) n.textContent = text; // textContent فقط: لا HTML من أي مصدر
    return n;
  }
  var PAGE = document.body.dataset.page || "home";
  var reduced = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  function safeUrl(u) { return /^https:\/\//i.test(u) ? u : "#"; }
  var SB = (C.supabaseUrl || "").replace(/\/+$/, ""), SBK = C.supabaseKey || "";
  var SB_PUB = SB ? SB + "/storage/v1/object/public/media/" : "";
  function safePath(p) {
    p = String(p || "");
    if (SB_PUB && p.indexOf(SB_PUB) === 0 && /^[\w\-./%:]+$/.test(p)) return true;
    return /^assets\/[\w\-./]+$/.test(p) && p.indexOf("..") < 0;
  }
  function ytId(u) { var m = String(u || "").match(/^[\w-]{11}$/) || String(u).match(/(?:youtu\.be\/|v=|embed\/|shorts\/)([\w-]{11})/); return m ? (m[1] || m[0]) : null; }
  function getJson(p) { return fetch(p, { cache: "no-cache" }).then(function (r) { return r.ok ? r.json() : {}; }).catch(function () { return {}; }); }
  var ICONS = {
    instagram: '<rect x="2" y="2" width="20" height="20" rx="5" ry="5"/><path d="M16 11.37A4 4 0 1 1 12.63 8 4 4 0 0 1 16 11.37z"/><line x1="17.5" y1="6.5" x2="17.51" y2="6.5"/>',
    facebook: '<path d="M18 2h-3a5 5 0 0 0-5 5v3H7v4h3v8h4v-8h3l1-4h-4V7a1 1 0 0 1 1-1h3z"/>',
    youtube: '<path d="M22.54 6.42a2.78 2.78 0 0 0-1.94-2C18.88 4 12 4 12 4s-6.88 0-8.6.46a2.78 2.78 0 0 0-1.94 2A29 29 0 0 0 1 11.75a29 29 0 0 0 .46 5.33A2.78 2.78 0 0 0 3.4 19c1.72.46 8.6.46 8.6.46s6.88 0 8.6-.46a2.78 2.78 0 0 0 1.94-2 29 29 0 0 0 .46-5.25 29 29 0 0 0-.46-5.33z"/><polygon points="9.75 15.02 15.5 11.75 9.75 8.48 9.75 15.02"/>',
    tiktok: '<path d="M14 3v11.5a3.5 3.5 0 1 1-3.5-3.5"/><path d="M14 3c.3 2.5 2 4.2 5 4.5"/>',
    twitter: '<path d="M23 3a10.9 10.9 0 0 1-3.14 1.53 4.48 4.48 0 0 0-7.86 3v1A10.66 10.66 0 0 1 3 4s-4 9 5 13a11.64 11.64 0 0 1-7 2c9 5 20 0 20-11.5a4.5 4.5 0 0 0-.08-.83A7.72 7.72 0 0 0 23 3z"/>',
    linkedin: '<path d="M16 8a6 6 0 0 1 6 6v7h-4v-7a2 2 0 0 0-2-2 2 2 0 0 0-2 2v7h-4v-7a6 6 0 0 1 6-6z"/><rect x="2" y="9" width="4" height="12"/><circle cx="4" cy="4" r="2"/>',
    telegram: '<line x1="22" y1="2" x2="11" y2="13"/><polygon points="22 2 15 22 11 13 2 9 22 2"/>',
    whatsapp: '<path d="M21 11.5a8.38 8.38 0 0 1-.9 3.8 8.5 8.5 0 0 1-7.6 4.7 8.38 8.38 0 0 1-3.8-.9L3 21l1.9-5.7a8.38 8.38 0 0 1-.9-3.8 8.5 8.5 0 0 1 4.7-7.6 8.38 8.38 0 0 1 3.8-.9h.5a8.48 8.48 0 0 1 8 8v.5z"/>',
    phone: '<path d="M22 16.92v3a2 2 0 0 1-2.18 2 19.79 19.79 0 0 1-8.63-3.07 19.5 19.5 0 0 1-6-6 19.79 19.79 0 0 1-3.07-8.67A2 2 0 0 1 4.11 2h3a2 2 0 0 1 2 1.72 12.84 12.84 0 0 0 .7 2.81 2 2 0 0 1-.45 2.11L8.09 9.91a16 16 0 0 0 6 6l1.27-1.27a2 2 0 0 1 2.11-.45 12.84 12.84 0 0 0 2.81.7A2 2 0 0 1 22 16.92z"/>',
    mail: '<path d="M4 4h16c1.1 0 2 .9 2 2v12c0 1.1-.9 2-2 2H4c-1.1 0-2-.9-2-2V6c0-1.1.9-2 2-2z"/><polyline points="22,6 12,13 2,6"/>',
    pin: '<path d="M21 10c0 7-9 13-9 13s-9-6-9-13a9 9 0 0 1 18 0z"/><circle cx="12" cy="10" r="3"/>',
    clock: '<circle cx="12" cy="12" r="10"/><polyline points="12 6 12 12 16 14"/>',
    link: '<path d="M15 7h3a5 5 0 0 1 0 10h-3m-6 0H6A5 5 0 0 1 6 7h3"/><line x1="8" y1="12" x2="16" y2="12"/>'
  };
  function icon(name) {
    var s = document.createElementNS("http://www.w3.org/2000/svg", "svg");
    s.setAttribute("viewBox", "0 0 24 24"); s.setAttribute("class", "ico"); s.setAttribute("aria-hidden", "true");
    s.setAttribute("fill", "none"); s.setAttribute("stroke", "currentColor"); s.setAttribute("stroke-width", "2"); s.setAttribute("stroke-linecap", "round"); s.setAttribute("stroke-linejoin", "round");
    s.innerHTML = ICONS[name] || ICONS.link; // نصوص ثابتة داخل الكود فقط
    return s;
  }
  function socialKind(s) {
    var t = (String(s.url) + " " + String(s.name)).toLowerCase();
    if (/instagram|انستجرام|إنستجرام|انستا/.test(t)) return "instagram";
    if (/facebook|fb\.|فيسبوك|فيس/.test(t)) return "facebook";
    if (/tiktok|تيك/.test(t)) return "tiktok";
    if (/youtube|youtu\.be|يوتيوب/.test(t)) return "youtube";
    if (/twitter|x\.com|تويتر|إكس/.test(t)) return "twitter";
    if (/linkedin|لينكد/.test(t)) return "linkedin";
    if (/t\.me|telegram|تيليجرام|تلجرام/.test(t)) return "telegram";
    if (/wa\.me|whatsapp|واتساب/.test(t)) return "whatsapp";
    return "link";
  }
  // لوجوهات المنصات لبنود الخدمات
  var BRANDS = { google: "G", snapchat: "👻", tiktok: "tiktok", facebook: "facebook", youtube: "youtube", instagram: "instagram", x: "𝕏", whatsapp: "whatsapp" };
  function brandBadge(it) {
    var d = el("span", "bb");
    if (it && it.logo && safePath(it.logo)) { d.classList.add("bb-img"); var im = new Image(); im.src = it.logo; im.alt = ""; im.loading = "lazy"; d.appendChild(im); return d; }
    var k = it && BRANDS[it.k] ? it.k : "google"; d.classList.add("bb-" + k);
    if (ICONS[BRANDS[k]]) d.appendChild(icon(BRANDS[k])); else d.appendChild(el("b", "", BRANDS[k]));
    return d;
  }
  var PLAT = { tiktok: "TikTok", instagram: "Instagram", vimeo: "Vimeo", facebook: "Facebook", link: "رابط" };

  function main() {
  // الخدمات المخفية من لوحة الإدارة: تختفي من الموقع كله، وأعمالها تفضل محفوظة ومش بتظهر
  var HID = {}, HIDK = {};
  C.services = (C.services || []).filter(function (s) { if (s && s.hidden) { HID[s.title] = 1; var k = ALF.appKind(s.title); if (k) HIDK[k] = 1; return false; } return true; });
  var digits = C.whatsapp.replace(/\D/g, "");
  var wa = "https://wa.me/" + digits;

  // ---------- النصوص من الإعدادات ----------
  document.querySelectorAll("[data-cfg]").forEach(function (n) { n.textContent = C[n.dataset.cfg] || ""; });
  // نصوص قابلة للتعديل من لوحة الإدارة
  document.querySelectorAll("[data-t]").forEach(function (n) {
    var v = ALF.getPath(C, n.dataset.t); if (typeof v === "string" && v) n.textContent = v;
  });
  document.querySelectorAll("[data-logo]").forEach(function (n) { var v = C[n.dataset.logo]; if (v && safePath(v)) n.src = v; });
  if (C.logoMark && safePath(C.logoMark)) { var fav = $('link[rel="icon"]'); if (fav) fav.href = C.logoMark; }
  if (/^#[0-9a-f]{6}$/i.test(C.accent || "")) {
    var h = C.accent, r = parseInt(h.slice(1, 3), 16), g = parseInt(h.slice(3, 5), 16), b = parseInt(h.slice(5, 7), 16);
    function mixw(x) { return Math.round(x + (255 - x) * 0.35); }
    var lum = (0.299 * r + 0.587 * g + 0.114 * b) / 255, rs = document.documentElement.style;
    rs.setProperty("--ac", h);
    rs.setProperty("--ac2", "rgb(" + mixw(r) + "," + mixw(g) + "," + mixw(b) + ")");
    rs.setProperty("--on-ac", lum > 0.55 ? "#150d06" : "#ffffff");
  }
  // مقاسات النصوص والأيقونات والأشكال من لوحة الإدارة
  (function () {
    var ui = C.ui || {}, rs2 = document.documentElement.style;
    try { var fxv = ui.logoFx || ""; if (fxv) { document.documentElement.dataset.fx = fxv; localStorage.setItem("alf_fx", fxv); } else { delete document.documentElement.dataset.fx; localStorage.removeItem("alf_fx"); } } catch (e) {}
    function pct(v, d) { v = +v; return (v >= 50 && v <= 200 ? v : d) / 100; }
    rs2.setProperty("--fs", pct(ui.fs, 100)); rs2.setProperty("--is", pct(ui.is, 100)); rs2.setProperty("--ss", pct(ui.ss, 100));
  })();
  // ضوء خفيف يتبع مؤشر الماوس (للأجهزة التي فيها ماوس فقط)
  (function () {
    var g = $("#glow"), ui = C.ui || {};
    if (!g || +ui.glow === 0 || reduced || !window.matchMedia("(pointer: fine)").matches) return;
    var tx = 0, ty = 0, cx = 0, cy = 0, on = false;
    window.addEventListener("mousemove", function (e) { tx = e.clientX; ty = e.clientY; if (!on) { on = true; cx = tx; cy = ty; g.classList.add("on"); } }, { passive: true });
    document.addEventListener("mouseleave", function () { on = false; g.classList.remove("on"); });
    (function loop() { cx += (tx - cx) * 0.16; cy += (ty - cy) * 0.16; g.style.transform = "translate3d(" + cx.toFixed(1) + "px," + cy.toFixed(1) + "px,0)"; requestAnimationFrame(loop); })();
  })();
  // الهيدر عند التمرير + ظهور الأقسام تدريجياً
  (function () {
    var top = $(".top"); function onS() { top.classList.toggle("scrolled", window.scrollY > 30); }
    window.addEventListener("scroll", onS, { passive: true }); onS();
    if (reduced || !("IntersectionObserver" in window)) return;
    var els = document.querySelectorAll(".sec > div, .sec > h2, .sec > p, .head-row, .stats > div, .about > div, .contact > *, .cta-band > *, .social-bar > *, .foot-grid > div, .page-hero > *");
    var io2 = new IntersectionObserver(function (es) { es.forEach(function (e) { if (e.isIntersecting) { e.target.classList.add("in"); io2.unobserve(e.target); } }); }, { threshold: 0.08 });
    els.forEach(function (n) { n.classList.add("rv"); io2.observe(n); });
    setTimeout(function () { els.forEach(function (n) { n.classList.add("in"); }); }, 3500);
  })();
  if ($(".hero") && C.hero && C.hero.bg && safePath(C.hero.bg)) {
    $(".hero").style.background = 'linear-gradient(rgba(13,12,11,.78),rgba(13,12,11,.9)), url("' + C.hero.bg + '") center/cover no-repeat';
  }
  if ($("#ticks") && C.about.ticks && C.about.ticks.length) {
    $("#ticks").textContent = ""; C.about.ticks.forEach(function (t) { $("#ticks").appendChild(el("li", "", t)); });
  }
  var T = { home: C.name + " | " + (C.tagline || "تصوير وإنتاج إعلامي"), works: C.texts.worksTitle + " | " + C.name, offers: C.texts.offersTitle + " | " + C.name };
  document.title = T[PAGE] || document.title;
  $("#yr").textContent = new Date().getFullYear();
  var wf = $("#waFloat"); if (wf) wf.remove(); // زرار الواتساب العائم اتشال بطلب كريم
  $("#callFloat").href = "tel:+" + digits; $("#callFloat").appendChild(icon("phone"));
  if ($("#ctaWa")) { $("#ctaWa").href = wa; $("#ctaTel").href = "tel:+" + digits; }
  document.querySelectorAll("[data-ico]").forEach(function (n) { n.insertBefore(icon(n.dataset.ico), n.firstChild); });
  if ($("#waLink")) { $("#waLink").href = wa; $("#telLink").href = "tel:+" + digits; }
  if ($("#mailLink") && C.email) { $("#mailLink").hidden = false; $("#mailLink").href = "mailto:" + C.email; }
  function drawSocial(box) {
    C.social.forEach(function (x) {
      var a = el("a", "soc-i s-" + socialKind(x)); a.href = safeUrl(x.url); a.target = "_blank"; a.rel = "noopener noreferrer"; a.title = x.name; a.setAttribute("aria-label", x.name);
      a.appendChild(icon(socialKind(x))); box.appendChild(a);
    });
  }
  drawSocial($("#soc"));
  if ($("#socialBar")) { if (C.social.length) { $("#socialBar").hidden = false; drawSocial($("#socialIcons")); } }

  // ---------- القائمة ☰: كل صفحات وأقسام الموقع ----------
  var burger = $("#burger"), nav = $("#nav");
  var menu = el("nav", "menu"); menu.id = "menu"; menu.hidden = true; menu.setAttribute("aria-label", "كل الصفحات");
  var hp = PAGE === "home" ? "" : "index.html";
  [["🏠", "الرئيسية", "index.html"], ["🎬", "أعمالنا", "works.html"], ["📢", "العروض", "offers.html"], ["🛠", "خدماتنا", hp + "#services"],
   ["👥", "عملاؤنا", hp + "#clients"], ["🌐", "المواقع والتطبيقات", "works.html?cat=" + encodeURIComponent((C.services.filter(function (x) { return ALF.appKind(x.title) === "web"; })[0] || {}).title || "")], ["☎", "تواصل معنا", hp + "#contact"], ["🔐", "بوابة العملاء", "client.html"]].forEach(function (m) {
    var a = el("a", ""); a.href = m[2]; a.appendChild(el("span", "mi", m[0])); a.appendChild(el("span", "", m[1]));
    if ((PAGE === "works" && m[2] === "works.html") || (PAGE === "offers" && m[2] === "offers.html") || (PAGE === "home" && m[2] === "index.html")) a.className = "on";
    if (PAGE === "home" && m[2] === "index.html") a.addEventListener("click", function (e) { e.preventDefault(); closeMenu(); window.scrollTo({ top: 0, behavior: "smooth" }); });
    menu.appendChild(a);
  });
  document.body.appendChild(menu);
  burger.setAttribute("aria-controls", "menu");
  function closeMenu() { menu.hidden = true; burger.classList.remove("x"); burger.setAttribute("aria-expanded", "false"); }
  burger.addEventListener("click", function (e) { e.stopPropagation(); var o = menu.hidden; menu.hidden = !o; burger.classList.toggle("x", o); burger.setAttribute("aria-expanded", String(o)); });
  menu.addEventListener("click", function (e) { if (e.target.closest("a")) closeMenu(); });
  document.addEventListener("click", function (e) { if (!menu.hidden && !menu.contains(e.target) && !burger.contains(e.target)) closeMenu(); });
  document.addEventListener("keydown", function (e) { if (e.key === "Escape") closeMenu(); });
  // لو الضغط على قسم مخفي (مثلاً مفيش عملاء لسه) ينزل لأقرب قسم ظاهر
  menu.addEventListener("click", function (e) {
    var a = e.target.closest("a"); if (!a || PAGE !== "home") return;
    var h = a.getAttribute("href"); if (h.charAt(0) !== "#") return;
    var t = document.querySelector(h); if (t && t.hidden) { e.preventDefault(); var c = document.querySelector("#contact"); if (c) c.scrollIntoView({ behavior: "smooth" }); }
  });
  nav.addEventListener("click", function (e) { if (e.target.tagName === "A") closeMenu(); });

  // ---------- اختصار لوحة التحكم: Ctrl + Shift + Z ----------
  function goAdmin() { location.href = "gate.html"; }
  document.addEventListener("keydown", function (e) {
    var isZ = e.code === "KeyZ" || String(e.key).toLowerCase() === "z";
    if (!(e.ctrlKey || e.metaKey) || !e.shiftKey || !isZ) return;
    var t = e.target, tag = t && t.tagName;
    if (tag === "INPUT" || tag === "TEXTAREA" || tag === "SELECT" || (t && t.isContentEditable)) return;
    e.preventDefault(); goAdmin();
  });
  if ("serviceWorker" in navigator) addEventListener("load", function () { navigator.serviceWorker.register("sw.js").catch(function () {}); });
  // الشعار: ضغطة مطوّلة (أو 5 ضغطات سريعة) تفتح البوابة (ضغطة واحدة تعمل كالمعتاد)
  (function () {
    var n = 0, timer = null, home = /(^|\/)(index\.html)?$/.test(location.pathname);
    [].forEach.call(document.querySelectorAll(".brand, .mark"), function (b) {
      b.addEventListener("click", function (e) {
        n++; clearTimeout(timer); timer = setTimeout(function () { n = 0; }, 2000);
        if (n >= 5) { e.preventDefault(); n = 0; goAdmin(); }
        else if (home && b.tagName === "A") { e.preventDefault(); window.scrollTo({ top: 0, behavior: "smooth" }); }
      });
    });
  })();
  // بديل للجوال: اضغط على علامة © في أسفل الصفحة 5 مرات بسرعة
  (function () {
    var n = 0, timer = null;
    $("#secret").addEventListener("click", function () {
      n++; clearTimeout(timer); timer = setTimeout(function () { n = 0; }, 2500);
      if (n >= 5) goAdmin();
    });
  })();

  // ---------- عرض عنصر وسائط (صورة / فيديو / يوتيوب) ----------
  function media(w, i, eager) {
    var d = el("div", "ph");
    var id = w.type === "youtube" ? ytId(w.src) : null;
    if (w.type === "youtube" && id) {
      var im = new Image(); im.src = "https://i.ytimg.com/vi/" + id + "/hqdefault.jpg"; im.alt = w.title; im.draggable = false; if (!eager) im.loading = "lazy"; d.appendChild(im); d.appendChild(el("span", "play", "▶"));
    } else if (w.type === "video" && safePath(w.src)) {
      var v = document.createElement("video"); v.src = w.src + "#t=0.5"; v.muted = true; v.preload = "metadata"; v.playsInline = true; d.appendChild(v); d.appendChild(el("span", "play", "▶"));
    } else if (w.type === "image" && safePath(w.src)) {
      var im2 = new Image(); im2.src = w.src; im2.alt = w.title; im2.draggable = false; if (!eager) im2.loading = "lazy"; d.appendChild(im2);
    } else if (PLAT[w.type]) {
      if (safePath(w.thumb)) { var im3 = new Image(); im3.src = w.thumb; im3.alt = w.title; im3.draggable = false; if (!eager) im3.loading = "lazy"; d.appendChild(im3); d.appendChild(el("span", "play", "▶")); }
      else {
        d.classList.add("pfc", "pf-" + w.type); d.appendChild(el("span", "pf-name", PLAT[w.type])); d.appendChild(el("span", "play", "▶"));
        if (w.type === "tiktok" || w.type === "vimeo") oembed(w).then(function (o) {
          if (!o || !o.thumb) return; var t = new Image(); t.alt = w.title; t.draggable = false; t.referrerPolicy = "no-referrer";
          t.onload = function () { d.classList.add("has-th"); }; t.src = o.thumb; d.insertBefore(t, d.firstChild);
        });
      }
    } else {
      d.style.setProperty("--h", (i * 37 + 20) % 22 + 14); d.appendChild(el("span", "ghost", "▶"));
    }
    return d;
  }
  // ---------- المواقع والتطبيقات كعناصر في الشريط وجوه الخدمات ----------
  function appItems() {
    return (Array.isArray(C.apps) ? C.apps : []).filter(function (a) { return a && typeof a.name === "string" && a.name.trim() && /^https:\/\//i.test(a.url || ""); })
      .filter(function (a) { return !HIDK[a.kind === "app" ? "app" : "web"]; })
      .map(function (a) { var k = a.kind === "app" ? "app" : "web"; return { _app: true, kind: k, title: a.name.trim(), cat: k === "app" ? "📱 تطبيق" : "🌐 موقع", url: a.url, logo: a.logo || "", text: a.text || "" }; });
  }
  var APP_ITEMS = appItems();
  function appsOfService(title) { var k = ALF.appKind(title); return k ? APP_ITEMS.filter(function (a) { return a.kind === k; }) : []; }
  function hostOf(u) { try { return new URL(u).hostname.replace(/^www\./, ""); } catch (e) { return ""; } }
  // كارت الموقع: إطار متصفح دهبي واللوجو جواه كأنه صفحة الموقع. كارت التطبيق: إطار موبايل وأيقونة التطبيق على شاشته
  function appCard(w, opt) {
    var a = el("a", "item appi"); a.href = w.url; a.target = "_blank"; a.rel = "noopener noreferrer"; a.draggable = false;
    a.setAttribute("aria-label", (w.kind === "app" ? "تحميل تطبيق " : "فتح موقع ") + w.title);
    if (opt.clone) { a.tabIndex = -1; a.setAttribute("aria-hidden", "true"); }
    var d = el("div", "ph aph " + w.kind), logo;
    if (w.logo && safePath(w.logo)) { logo = new Image(); logo.src = w.logo; logo.alt = w.title; logo.draggable = false; if (!opt.eager) logo.loading = "lazy"; }
    else logo = el("span", "aini", w.title.charAt(0));
    if (w.kind === "app") {
      var ph = el("div", "mk-phone"), scr = el("div", "mk-scr");
      ph.appendChild(el("i", "mk-notch"));
      var ic = el("div", "mk-ico"); ic.appendChild(logo); scr.appendChild(ic); scr.appendChild(el("b", "mk-nm", w.title));
      scr.appendChild(el("span", "mk-get", "تحميل"));
      ph.appendChild(scr); d.appendChild(ph);
    } else {
      var br = el("div", "mk-browser"), bar = el("div", "mk-bar");
      bar.appendChild(el("i", "mk-dots")); bar.appendChild(el("span", "mk-url", hostOf(w.url) || w.title));
      var pg = el("div", "mk-page"), hero = el("div", "mk-hero"); hero.appendChild(logo); pg.appendChild(hero);
      var ln = el("div", "mk-lines"); ln.appendChild(el("i")); ln.appendChild(el("i")); ln.appendChild(el("i")); pg.appendChild(ln);
      br.appendChild(bar); br.appendChild(pg); d.appendChild(br);
    }
    d.appendChild(el("i", "abadge", w.kind === "app" ? "📱 تطبيق" : "🌐 موقع"));
    a.appendChild(d);
    var cap = el("div", "cap"); cap.appendChild(el("b", "", w.title)); cap.appendChild(el("small", "", w.kind === "app" ? "اضغط هنا للتحميل ↗" : "اضغط هنا لفتح الموقع ↗")); a.appendChild(cap);
    return a;
  }
  // تطبيق أو موقع بعد كل 3 أعمال في الشريط
  function mixApps(works, apps) {
    if (!apps.length) return works; if (!works.length) return apps.slice();
    var out = [], j = 0;
    works.forEach(function (w, i) { out.push(w); if ((i + 1) % 3 === 0 && j < apps.length) out.push(apps[j++]); });
    while (j < apps.length) out.push(apps[j++]);
    return out;
  }
  // كارت صفحة أعمالنا: اللوجو في مربع، سهم ↑ «اضغط على اللوجو…»، الاسم ونوعه
  function appBox(w) {
    var c = el("article", "app-c wapp"), lg = el("a", "app-lg"); lg.href = w.url; lg.target = "_blank"; lg.rel = "noopener noreferrer";
    lg.setAttribute("aria-label", (w.kind === "app" ? "تحميل تطبيق " : "فتح موقع ") + w.title);
    if (w.logo && safePath(w.logo)) { var im = new Image(); im.src = w.logo; im.alt = w.title; im.loading = "lazy"; im.draggable = false; lg.appendChild(im); }
    else lg.appendChild(el("span", "cl-ini", w.title.charAt(0)));
    c.appendChild(lg);
    var h = el("div", "app-hint"); h.appendChild(el("i", "", "↑")); h.appendChild(el("span", "", w.kind === "app" ? "اضغط على اللوجو لتحميل التطبيق" : "اضغط على اللوجو لفتح الموقع"));
    c.appendChild(h); c.appendChild(el("h3", "", w.title));
    if (w.text) c.appendChild(el("p", "", w.text));
    c.appendChild(el("span", "tg", w.kind === "app" ? "تطبيق" : "موقع إلكتروني"));
    return c;
  }
  function card(w, idx, opt) {
    opt = opt || {};
    if (w._app) return opt.box ? appBox(w) : appCard(w, opt);
    var b = el("button", "item"); b.type = "button";
    if (opt.clone) { b.tabIndex = -1; b.setAttribute("aria-hidden", "true"); }
    b.appendChild(media(w, idx, opt.eager));
    var cap = el("div", "cap"); cap.appendChild(el("b", "", w.title)); cap.appendChild(el("small", "", w.cat)); b.appendChild(cap);
    b.addEventListener("click", function () { openLightbox(w, idx); });
    return b;
  }
  // رقم فيديو تيك توك من أي شكل للرابط الكامل
  function ttId(u) { var m = String(u || "").match(/\/(?:video|v|embed(?:\/v2)?|player\/v1)\/(\d{8,25})/) || String(u || "").match(/[?&](?:item_id|share_item_id)=(\d{8,25})/); return m ? m[1] : ""; }
  // روابط فيسبوك بكل أشكالها (reel / watch / videos / fb.watch / m. / fb.com / share)
  function fbHref(u) {
    var x; try { x = new URL(u); } catch (e) { return ""; }
    var h = x.hostname.toLowerCase(), p = x.pathname;
    if (!/(^|\.)(facebook\.com|fb\.watch|fb\.com)$/.test(h)) return "";
    var m = p.match(/\/reels?\/(\d{6,25})/); if (m) return "https://www.facebook.com/reel/" + m[1] + "/";
    if (/^\/watch\/?$/.test(p) && /^\d{6,25}$/.test(x.searchParams.get("v") || "")) return "https://www.facebook.com/watch/?v=" + x.searchParams.get("v");
    if (/fb\.watch$/.test(h)) return "https://fb.watch" + p;
    return "https://www.facebook.com" + p + (/^\/(story|permalink|video)\.php/.test(p) ? x.search : "");
  }
  function isPortrait(w) { var u = String(w.src || ""); return w.type === "tiktok" || w.type === "instagram" || (w.type === "facebook" && /\/(reels?|share\/r)\//i.test(u)); }
  // hero: تشغيل تلقائي بدون صوت حيث تسمح المنصة
  function embedOf(w, hero) {
    var u = String(w.src || ""), m;
    if (w.type === "youtube") { var id = ytId(u); return id ? { src: "https://www.youtube-nocookie.com/embed/" + id + "?autoplay=1&rel=0" } : null; }
    if (!/^https:\/\//i.test(u)) return null;
    if (w.type === "tiktok") { var t = ttId(u); return t ? { src: "https://www.tiktok.com/player/v1/" + t + "?autoplay=1&rel=0&description=1&music_info=1" + (hero ? "&muted=1&loop=1" : ""), portrait: true } : null; }
    if (w.type === "instagram") { m = u.match(/instagram\.com\/(?:[\w.]+\/)?(p|reels?|tv)\/([\w-]+)/); return m ? { src: "https://www.instagram.com/" + (m[1] === "reels" ? "reel" : m[1]) + "/" + m[2] + "/embed", portrait: true } : null; }
    if (w.type === "vimeo") { m = u.match(/vimeo\.com\/(?:.*\/)?(\d{6,12})/); return m ? { src: "https://player.vimeo.com/video/" + m[1] + "?autoplay=1" + (hero ? "&muted=1&loop=1" : "") } : null; }
    if (w.type === "facebook") { var f = fbHref(u); return f ? { src: "https://www.facebook.com/plugins/video.php?show_text=false&autoplay=" + (hero ? "false" : "true") + "&href=" + encodeURIComponent(f), portrait: isPortrait(w) } : null; }
    return null;
  }
  // oEmbed عام (تيك توك وفيمو) لمعرفة رقم الفيديو من الروابط المختصرة وصورة الغلاف. يتخزن في الجلسة
  function oembed(w) {
    var u = String(w.src || ""), api = w.type === "tiktok" ? "https://www.tiktok.com/oembed?url=" : w.type === "vimeo" ? "https://vimeo.com/api/oembed.json?url=" : "";
    if (!api || !/^https:\/\//i.test(u)) return Promise.resolve(null);
    var key = "oe:" + u, c; try { c = JSON.parse(sessionStorage.getItem(key) || "null"); } catch (e) { c = null; }
    if (c && Date.now() - (c.t || 0) < 3 * 3600e3) return Promise.resolve(c);
    return fetch(api + encodeURIComponent(u)).then(function (r) { return r.ok ? r.json() : null; }).then(function (j) {
      if (!j) return null;
      var o = { t: Date.now(), id: String(j.embed_product_id || j.video_id || ""), thumb: /^https:\/\//.test(j.thumbnail_url || "") ? j.thumbnail_url : "" };
      try { sessionStorage.setItem(key, JSON.stringify(o)); } catch (e) {}
      return o;
    }).catch(function () { return null; });
  }
  function platLink(w) {
    var a = el("a", "lb-ext", "فتح في " + PLAT[w.type] + " ↗"); a.href = safeUrl(w.src); a.target = "_blank"; a.rel = "noopener noreferrer"; return a;
  }
  function frame(em, title) {
    var f = document.createElement("iframe");
    f.src = em.src; f.allow = "autoplay; encrypted-media; picture-in-picture; fullscreen; clipboard-write; web-share"; f.allowFullscreen = true; f.title = title; f.className = "lb-media" + (em.portrait ? " portrait" : "");
    f.setAttribute("referrerpolicy", "strict-origin-when-cross-origin");
    return f;
  }
  function openLightbox(w, i) {
    var lb = $("#lbBody"); lb.textContent = "";
    var em = embedOf(w);
    if (em) {
      lb.appendChild(frame(em, w.title));
      if (PLAT[w.type]) lb.appendChild(platLink(w)); // لو المنصة منعت التضمين (مثلاً ريلز فيها موسيقى محمية) يفضل زرار الفتح
    } else if (w.type === "tiktok") {
      // رابط مختصر (vm / vt / t): نجيب رقم الفيديو من تيك توك ونشغله هنا
      var wait = el("div", "lb-open"); wait.appendChild(el("p", "", "جارٍ تحميل الفيديو...")); lb.appendChild(wait);
      oembed(w).then(function (o) {
        if ($("#lbBody") !== lb || !lb.contains(wait)) return;
        wait.remove();
        var id = o && /^\d{8,25}$/.test(o.id) ? o.id : "";
        if (id) lb.insertBefore(frame({ src: "https://www.tiktok.com/player/v1/" + id + "?autoplay=1&rel=0&description=1&music_info=1", portrait: true }, w.title), lb.firstChild);
        else lb.insertBefore(el("p", "lb-note", "تيك توك مسمحش بتشغيل الفيديو ده هنا، افتحه من الزرار تحت."), lb.firstChild);
        lb.insertBefore(platLink(w), lb.children[1] || null);
      });
    } else if (PLAT[w.type]) {
      var ob = el("div", "lb-open"); if (safePath(w.thumb)) { var ti = new Image(); ti.src = w.thumb; ti.alt = w.title; ti.className = "lb-media img"; ob.appendChild(ti); }
      var ol = el("a", "btn", "فتح الرابط في " + PLAT[w.type]); ol.href = safeUrl(w.src); ol.target = "_blank"; ol.rel = "noopener noreferrer"; ob.appendChild(ol); lb.appendChild(ob);
    } else if (w.type === "video" && safePath(w.src)) {
      var v = document.createElement("video"); v.src = w.src; v.controls = true; v.autoplay = true; v.playsInline = true; v.className = "lb-media"; lb.appendChild(v);
    } else if (w.type === "image" && safePath(w.src)) {
      var im = new Image(); im.src = w.src; im.alt = w.title; im.className = "lb-media img"; lb.appendChild(im);
    } else lb.appendChild(media(w, i, true));
    lb.appendChild(el("p", "", w.title + " · " + w.cat));
    $("#lb").hidden = false;
  }
  function closeLightbox() { $("#lb").hidden = true; $("#lbBody").textContent = ""; }
  $("#lbClose").addEventListener("click", closeLightbox);
  $("#lb").addEventListener("click", function (e) { if (e.target.id === "lb") closeLightbox(); });
  document.addEventListener("keydown", function (e) { if (e.key === "Escape") { closeLightbox(); $("#chat").hidden = true; $("#chatFab").hidden = false; closePopup(); } });

  // ---------- العروض والإعلانات ----------
  function todayStr() { var d = new Date(); return d.getFullYear() + "-" + ("0" + (d.getMonth() + 1)).slice(-2) + "-" + ("0" + d.getDate()).slice(-2); }
  function activeAds(list) {
    var t = todayStr();
    return (list || []).filter(function (a) { return (!a.start || a.start <= t) && (!a.end || a.end >= t); });
  }
  function adLink(a, btn) {
    var u = String(a.btnUrl || "");
    if (u.charAt(0) === "#") { var h = /^#[\w-]+$/.test(u) ? u : "#contact"; btn.href = (PAGE === "home" ? "" : "index.html") + h; }
    else if (/^https:\/\//i.test(u)) { btn.href = u; btn.target = "_blank"; btn.rel = "noopener noreferrer"; }
    else { btn.href = wa + "?text=" + encodeURIComponent(a.title); btn.target = "_blank"; btn.rel = "noopener noreferrer"; }
  }
  function adCard(a) {
    var c = el("article", "ad");
    if (safePath(a.image)) { var im = new Image(); im.src = a.image; im.alt = ""; im.loading = "lazy"; c.appendChild(im); }
    c.appendChild(el("span", "tag", "عرض")); c.appendChild(el("h3", "", a.title)); c.appendChild(el("p", "", a.text));
    if (a.btnText) { var b = el("a", "btn small", a.btnText); adLink(a, b); c.appendChild(b); }
    return c;
  }
  function closePopup() { $("#popup").hidden = true; }
  function showPopup(a) {
    if (!a) return;
    try { if (sessionStorage.getItem("pop_" + a.id)) return; sessionStorage.setItem("pop_" + a.id, "1"); } catch (e) {}
    $("#popTitle").textContent = a.title; $("#popText").textContent = a.text;
    var pi = $("#popImg"); pi.textContent = "";
    if (safePath(a.image)) { var im = new Image(); im.src = a.image; im.alt = ""; pi.appendChild(im); }
    var b = $("#popBtn"); b.textContent = a.btnText || "تواصل معنا"; adLink(a, b);
    b.onclick = closePopup; $("#popup").hidden = false;
  }
  $("#popClose").addEventListener("click", closePopup);
  $("#popup").addEventListener("click", function (e) { if (e.target.id === "popup") closePopup(); });

  // ---------- جلب البيانات (Supabase ثم ملفات data/ كاحتياطي) ----------
  function sbGet(table, order) {
    return fetch(SB + "/rest/v1/" + table + "?select=*&order=" + order, { headers: { apikey: SBK, Authorization: "Bearer " + SBK } })
      .then(function (r) { if (!r.ok) throw 0; return r.json(); });
  }
  function loadWorks() {
    var p = SB && SBK ? sbGet("works", "created_at.desc").then(function (rows) { return { works: rows }; }).catch(function () { return getJson("data/works.json"); }) : getJson("data/works.json");
    return p.then(function (j) { return (j.works || []).filter(function (w) { return w && w.title && w.cat && !HID[w.cat]; }); });
  }
  function loadAds() {
    var p = SB && SBK ? sbGet("ads", "created_at.desc").then(function (rows) {
      return { ads: rows.map(function (r) { return { id: r.id, title: r.title, text: r.text, image: r.image, btnText: r.btn_text, btnUrl: r.btn_url, start: r.start_date || "", end: r.end_date || "", popup: r.popup }; }) };
    }).catch(function () { return getJson("data/ads.json"); }) : getJson("data/ads.json");
    return p.then(function (j) { return activeAds(j.ads); });
  }

  // ======================= الصفحة الرئيسية =======================
  // وسائط بطاقة الخدمة: صورة/فيديو مرفوع إن وُجد، وإلا مشهد متحرك يعبّر عن الخدمة
  function svcMedia(s) {
    var box = el("div", "sc"), m = s.media;
    if (m && safePath(m)) {
      if (/\.(mp4|webm)(\?.*)?$/i.test(m)) { var v = document.createElement("video"); v.src = m; v.muted = true; v.loop = true; v.autoplay = true; v.playsInline = true; v.setAttribute("playsinline", ""); v.preload = "metadata"; box.appendChild(v); v.play && v.play().catch(function () {}); }
      else { var im = new Image(); im.src = m; im.alt = s.title; im.loading = "lazy"; box.appendChild(im); }
    } else if (window.SVC_SCENE) { box.innerHTML = window.SVC_SCENE(s.title); }
    return box;
  }
  function initHome() {
    // معرض المواقع والتطبيقات (site_settings.data.apps): الضغط على الشعار يفتح الرابط
    var APPS = (Array.isArray(C.apps) ? C.apps : []).filter(function (a) { return a && typeof a.name === "string" && a.name.trim() && /^https:\/\//i.test(a.url || ""); });
    var appsBy = { web: APPS.filter(function (a) { return a.kind !== "app"; }).length, app: APPS.filter(function (a) { return a.kind === "app"; }).length };
    var setAppFilter = function () {};
    (function () {
      var sec = $("#apps"), grid = $("#appGrid"), flt = $("#appFlt");
      if (!sec || !grid || !APPS.length) return;
      var cards = [];
      APPS.forEach(function (a) {
        var kind = a.kind === "app" ? "app" : "web", c = el("article", "app-c"); c.dataset.kind = kind;
        var lg = el("a", "app-lg"); lg.href = a.url; lg.target = "_blank"; lg.rel = "noopener noreferrer";
        lg.setAttribute("aria-label", (kind === "app" ? "تحميل تطبيق " : "فتح موقع ") + a.name.trim());
        if (a.logo && safePath(a.logo)) { var im = new Image(); im.src = a.logo; im.alt = a.name.trim(); im.loading = "lazy"; im.draggable = false; lg.appendChild(im); }
        else lg.appendChild(el("span", "cl-ini", a.name.trim().charAt(0)));
        c.appendChild(lg);
        var h = el("div", "app-hint"); h.appendChild(el("i", "", "↑")); h.appendChild(el("span", "", kind === "app" ? "اضغط على اللوجو لتحميل التطبيق" : "اضغط على اللوجو لفتح الموقع"));
        c.appendChild(h);
        c.appendChild(el("h3", "", a.name.trim()));
        if (a.text) c.appendChild(el("p", "", a.text));
        c.appendChild(el("span", "tg", kind === "app" ? "تطبيق" : "موقع إلكتروني"));
        grid.appendChild(c); cards.push(c);
      });
      var btns = [];
      setAppFilter = function (k) {
        cards.forEach(function (c) { c.hidden = !!k && c.dataset.kind !== k; });
        btns.forEach(function (b) { b.classList.toggle("on", b.dataset.k === (k || "")); });
      };
      if (appsBy.web && appsBy.app) {
        [["", "الكل"], ["web", "المواقع"], ["app", "التطبيقات"]].forEach(function (x) {
          var b = el("button", x[0] ? "" : "on", x[1]); b.type = "button"; b.dataset.k = x[0];
          b.addEventListener("click", function () { setAppFilter(x[0]); }); flt.appendChild(b); btns.push(b);
        });
        flt.hidden = false;
      }
      sec.hidden = false;
    })();

    // بطاقات الخدمات (كل بطاقة تفتح صفحة الأعمال على هذه الخدمة، وخدمتا المواقع والتطبيقات تفتحان معرضهما)
    var sel = $("#svcSelect");
    C.services.forEach(function (s) {
      var o = el("option", "", s.title); o.value = s.title; sel.appendChild(o);
      var ak = ALF.appKind(s.title), a = el("a", "svc"), more = "شاهد الأعمال ←";
      if (ak && appsBy[ak]) a.href = "works.html?cat=" + encodeURIComponent(s.title); // جوه الخدمة: المواقع بس أو التطبيقات بس
      else if (ak) { a.href = "#contact"; more = "اطلب الخدمة ←"; a.addEventListener("click", function () { sel.value = s.title; }); }
      else a.href = "works.html?cat=" + encodeURIComponent(s.title);
      a.appendChild(svcMedia(s));
      a.appendChild(el("div", "ic", s.icon)); a.appendChild(el("h3", "", s.title)); a.appendChild(el("p", "", s.text));
      if (Array.isArray(s.items) && s.items.length && !ak) { more = "شاهد المنصات والأعمال ←"; a.classList.add("has-items"); }
      a.appendChild(el("span", "more", more));
      $("#svcGrid").appendChild(a);
    });
    var oo = el("option", "", "أخرى"); oo.value = "أخرى"; sel.appendChild(oo);

    // عملاؤنا: شعار واسم فقط، كل عميل مرة واحدة، والضغط عليه لا يفتح شيئاً
    (function () {
      var list = ALF.uniqClients(C.clients);
      var sec = $("#clients"), tr = $("#clTrack"), vp = tr && tr.parentNode;
      if (!sec || !tr || !list.length) return;
      tr.textContent = "";
      list.forEach(function (c, i) {
        var it = el("div", "cl-i"); it.style.setProperty("--i", i);
        var lg = el("div", "cl-lg"); if (c.bg) { lg.style.background = c.bg; lg.classList.add("solid"); }
        if (c.logo && safePath(c.logo)) { var im = new Image(); im.src = c.logo; im.alt = ""; im.loading = "lazy"; im.draggable = false; lg.appendChild(im); }
        else lg.appendChild(el("span", "cl-ini", c.name.charAt(0)));
        it.appendChild(lg); it.appendChild(el("span", "cl-nm", c.name));
        tr.appendChild(it);
      });
      sec.hidden = false;
      // حركة مستمرة من اليمين للشمال من غير رجوع: نسخة تانية مخفية عن قارئ الشاشة عشان اللفة تتقفل من غير وقفة.
      // لو العملاء مش مالين الشاشة يفضلوا ثابتين في النص، وعلى الموبايل بيفضلوا الشبكة الصغيرة
      var looped = false;
      function setLoop() {
        if (looped) { Array.prototype.slice.call(tr.querySelectorAll("[data-clone]")).forEach(function (n) { n.remove(); }); tr.classList.remove("loop"); vp.classList.remove("ov"); looped = false; }
        if (reduced || tr.scrollWidth <= vp.clientWidth + 4) return;
        Array.prototype.slice.call(tr.children).forEach(function (n) { var c = n.cloneNode(true); c.setAttribute("aria-hidden", "true"); c.dataset.clone = "1"; tr.appendChild(c); });
        tr.classList.add("loop"); vp.classList.add("ov"); looped = true;
        tr.style.setProperty("--dur", Math.max(12, Math.round(tr.scrollWidth / 2 / 40)) + "s"); // 40 بكسل في الثانية
      }
      setLoop(); var lrt; window.addEventListener("resize", function () { clearTimeout(lrt); lrt = setTimeout(setLoop, 250); });
      window.addEventListener("load", setLoop);
    })();

    // الأرقام: من config.js إن وُجدت، وتعدّ من 0
    var stats = $("#stats");
    if (C.stats && C.stats.length) {
      stats.textContent = "";
      C.stats.forEach(function (s) {
        var d = el("div"), n = el("strong", "", "0"); n.dataset.count = String(+s.n || 0);
        d.appendChild(n); d.appendChild(el("span", "", s.label)); stats.appendChild(d);
      });
    }
    var nums = stats.querySelectorAll("[data-count]");
    function countUp(n) {
      if (n.dataset.done) return; n.dataset.done = "1";
      var t = +n.dataset.count, s = null, dur = 2200;
      if (reduced) { n.textContent = t + "+"; return; }
      requestAnimationFrame(function step(ts) {
        s = s || ts; var p = Math.min((ts - s) / dur, 1), e = 1 - Math.pow(1 - p, 3);
        n.textContent = Math.round(t * e) + (p === 1 ? "+" : "");
        if (p < 1) requestAnimationFrame(step);
      });
    }
    // العدّ يبدأ لما الزائر يشوف الأرقام فعلاً: بعد ما الصفحة تستقر (شريط الأعمال يحمّل ويزق الأرقام لتحت)، والرقم ظاهر كله في الشاشة
    if ("IntersectionObserver" in window) {
      var io = new IntersectionObserver(function (es) {
        es.forEach(function (e) { if (e.isIntersecting) { io.unobserve(e.target); countUp(e.target); } });
      }, { threshold: 1 });
      var armed = false, arm = function () { if (armed) return; armed = true; nums.forEach(function (n) { io.observe(n); }); };
      if (document.readyState === "complete") setTimeout(arm, 900); else window.addEventListener("load", function () { setTimeout(arm, 900); });
      setTimeout(arm, 4000);
    } else nums.forEach(function (n) { n.textContent = n.dataset.count + "+"; });

    // العروض (3 كحد أقصى) + النافذة المنبثقة
    loadAds().then(function (ads) {
      if (ads.length) {
        $("#offers").hidden = false;
        ads.slice(0, 3).forEach(function (a) { $("#adsGrid").appendChild(adCard(a)); });
        setTimeout(function () { showPopup(ads.filter(function (a) { return a.popup; })[0]); }, 1800);
      }
    });

    loadWorks().then(function (ws) { initStrip(mixApps(ws, APP_ITEMS)); });
    initHeroVideo();
    setTimeout(aiTraces, 60);
    initForm();
  }

  // خطوط شريحة AI زي البوردة: كل خط طالع من رجل من رجول الشريحة (الجنب اللي ناحية اللوجو)،
  // ماشي مستقيم وبعدين بزاوية 45° وكل الخطوط متوازية بمسافة ثابتة، وآخره واصل بالظبط على حافة دايرة اللوجو بنقطة لحام.
  // ثابتة من غير توهج ولا نور ماشي
  var PINF = [0.2, 0.4, 0.6, 0.8];
  function aiTraces() {
    var chip = $(".ai-chip .chip"), orbit = $(".hero .orbit"), host = $(".hero-main");
    if (!chip || !orbit || !host) return;
    var NS = "http://www.w3.org/2000/svg", svg = document.createElementNS(NS, "svg"); svg.setAttribute("class", "ai-tr"); svg.setAttribute("aria-hidden", "true"); svg.setAttribute("focusable", "false");
    host.insertBefore(svg, host.firstChild);
    function E(n, a) { var x = document.createElementNS(NS, n); for (var k in a) x.setAttribute(k, a[k]); return x; }
    function draw() {
      while (svg.firstChild) svg.removeChild(svg.firstChild);
      if (orbit.hidden || !orbit.offsetWidth) { svg.style.display = "none"; return; }
      svg.style.display = "";
      var hb = host.getBoundingClientRect(), cb = chip.getBoundingClientRect(), ob = orbit.getBoundingClientRect(), rg = orbit.querySelector(".ring.r2");
      svg.setAttribute("width", hb.width); svg.setAttribute("height", hb.height); svg.setAttribute("viewBox", "0 0 " + hb.width + " " + hb.height);
      var C = [ob.left + ob.width / 2 - hb.left, ob.top + ob.height / 2 - hb.top], R = rg && rg.offsetWidth ? rg.offsetWidth / 2 * (ob.width / (orbit.offsetWidth || ob.width)) : ob.width * 0.39; // الحلقة بتلف، فمقاسها من offsetWidth مش من الـ rect
      var L = cb.left - hb.left, T = cb.top - hb.top, S = cb.width, PIN = 10;
      // الجنب اللي اللوجو قدامه أكتر: u اتجاه خروج الرجول، v الاتجاه الجانبي
      var sides = [
        { u: [0, -1], v: [1, 0], o: [L, T - PIN], ax: 0 }, { u: [0, 1], v: [1, 0], o: [L, T + S + PIN], ax: 0 },
        { u: [-1, 0], v: [0, 1], o: [L - PIN, T], ax: 1 }, { u: [1, 0], v: [0, 1], o: [L + S + PIN, T], ax: 1 }
      ];
      var TAN = Math.tan(Math.PI / 8), stub = 12, gap = 26, pins = PINF.map(function (f) { return (f - 0.5) * S; });
      // لكل جنب: مسار بلفّتين 45° (لقدام ← مايل ← جانبي) ويدخل الدايرة عمودي على حافتها، والخط اللي في النص في مركزها بالظبط.
      // بنتجنب إن الخطوط تدخل من تحت اللوجو (مكان كلمة ALFAYZ)
      var best = null;
      sides.forEach(function (sd) {
        var pc = [sd.o[0] + sd.v[0] * S / 2, sd.o[1] + sd.v[1] * S / 2], dx = C[0] - pc[0], dy = C[1] - pc[1];
        var fw = dx * sd.u[0] + dy * sd.u[1], lat = dx * sd.v[0] + dy * sd.v[1], sg = lat >= 0 ? 1 : -1, room = Math.abs(lat) - R - gap;
        var T0 = Math.max(fw - room, stub + S * TAN), three = room > 0 && fw - T0 >= 4 + 0.3 * S * (1 - TAN);
        var entry = three ? [sg * sd.v[0], sg * sd.v[1]] : [(sd.u[0] + sg * sd.v[0]) * Math.SQRT1_2, (sd.u[1] + sg * sd.v[1]) * Math.SQRT1_2];
        var sc = (three ? 10000 : 0) + fw - Math.abs(lat) - (entry[1] < -0.3 ? 20000 : 0) - (fw < stub + S ? 40000 : 0);
        if (!best || sc > best.sc) best = { sd: sd, sc: sc, fw: fw, lat: lat, pc: pc, sg: sg, three: three, T0: three ? T0 : fw - sg * lat };
      });
      var sd = best.sd, sg = best.sg, aC = best.fw, bC = best.lat, T0 = Math.max(best.T0, stub + S * TAN);
      function P(a, b) { return [best.pc[0] + sd.u[0] * a + sd.v[0] * b, best.pc[1] + sd.u[1] * a + sd.v[1] * b]; }
      function f1(p) { return p[0].toFixed(1) + "," + p[1].toFixed(1); }
      var routes = pins.map(function (b) {
        var t = T0 - sg * b * TAN, St = P(-PIN, b), Q = P(t, b), pts, End;
        if (best.three) {
          var A = aC - sg * b, B2 = b + sg * (A - t), dA = A - aC, half = Math.sqrt(Math.max(0, R * R - dA * dA));
          End = P(A, bC - sg * half); pts = [St, Q, P(A, B2), End];
        } else {
          var d = [(sd.u[0] + sg * sd.v[0]) * Math.SQRT1_2, (sd.u[1] + sg * sd.v[1]) * Math.SQRT1_2], fx = Q[0] - C[0], fy = Q[1] - C[1];
          var Bq = fx * d[0] + fy * d[1], disc = Bq * Bq - (fx * fx + fy * fy - R * R), ss = disc > 0 ? -Bq - Math.sqrt(disc) : Math.max(0, -Bq);
          End = [Q[0] + d[0] * ss, Q[1] + d[1] * ss]; pts = [St, Q, End];
        }
        return { d: "M" + pts.map(f1).join(" L"), end: End };
      });
      // دايرة دهبي ثابتة ورا اللوجو، والخطوط لازقة فيها
      svg.appendChild(E("circle", { cx: C[0].toFixed(1), cy: C[1].toFixed(1), r: R.toFixed(1), "class": "tr-ring" }));
      // الخيط بيطلع من الشريحة لحد اللوجو، ووهو ماشي ديله بيختفي واحدة واحدة لحد ما يختفي خالص، وبعدين يعيد من الأول
      routes.forEach(function (rt0, i) {
        var probe = E("path", { d: rt0.d }); svg.appendChild(probe); var L = probe.getTotalLength(); svg.removeChild(probe);
        var S = L * 0.85; // الخيط بيفضل كامل من الشريحة، ويبدأ يتمسح من عند الشريحة لما راسه يبقى قرب اللوجو
        [["tb", S], ["tl", 34]].forEach(function (ly) {
          var pth = E("path", { d: rt0.d, "class": ly[0] }), seg = ly[1];
          pth.style.setProperty("--L", L.toFixed(1) + "px"); pth.style.setProperty("--g", seg.toFixed(1) + "px");
          pth.style.setProperty("--o0", seg.toFixed(1) + "px"); pth.style.setProperty("--o1", (seg - L - S).toFixed(1) + "px");
          pth.style.setProperty("--d", (i * 0.05).toFixed(2) + "s"); svg.appendChild(pth);
        });
      });
    }
    // الخطوط بتترسم مرة واحدة من الشريحة لحد اللوجو، وأول ما توصل اللوجو ينوّر كأنه أخد طاقة، وبعدين نبضة طاقة خفيفة كل 7 ثواني
    // الدورة كل 7 ثواني: الشريحة تنوّر (0 - 0.9 ث)، النور يمشي في الخطوط (0.9 - 2.1 ث)، يوصل اللوجو فينوّر كأنه أخد طاقة
    function charge() { orbit.classList.add("charged"); setTimeout(function () { orbit.classList.remove("charged"); }, 1100); }
    orbit.classList.add("ai-on");
    if (!reduced) { $(".ai-chip").classList.add("ai-cyc"); host.classList.add("ai-cyc"); setTimeout(function () { charge(); setInterval(charge, 7000); }, 2300); }
    draw(); var rt; window.addEventListener("resize", function () { clearTimeout(rt); rt = setTimeout(draw, 200); });
    window.addEventListener("load", draw); if (document.fonts && document.fonts.ready) document.fonts.ready.then(draw);
    if (window.ResizeObserver) new ResizeObserver(function () { clearTimeout(rt); rt = setTimeout(draw, 120); }).observe(host);
  }
  // ---------- فيديو الواجهة (رابط من أي منصة أو ملف مرفوع) ----------
  function initHeroVideo() {
    var hv = $("#heroVideo"), f = C.hero && C.hero.videoFile, u = C.hero && C.hero.videoUrl, node = null;
    if (!hv) return;
    if (f && safePath(f)) {
      var v = document.createElement("video"); v.src = f; v.muted = true; v.loop = true; v.autoplay = true; v.playsInline = true; v.controls = true; v.preload = "metadata"; node = v;
    } else if (u) {
      var d; try { d = ALF.detect(u); } catch (e) { return; }
      if (d.type === "youtube") {
        var fr = document.createElement("iframe");
        fr.src = "https://www.youtube-nocookie.com/embed/" + d.src + "?autoplay=1&mute=1&loop=1&playlist=" + d.src + "&rel=0&playsinline=1";
        fr.allow = "autoplay; encrypted-media; picture-in-picture; fullscreen"; fr.allowFullscreen = true; fr.title = "فيديو"; node = fr;
      } else if (embedOf(d, true)) {
        var he = embedOf(d, true), hf = frame(he, "فيديو"); hf.className = ""; node = hf;
        if (he.portrait) hv.classList.add("portrait");
      } else {
        var w = { type: d.type, src: d.src, title: C.name, cat: "", thumb: "" };
        var b = el("button", "hv-card"); b.type = "button"; b.setAttribute("aria-label", "تشغيل الفيديو");
        b.appendChild(media(w, 3, true)); b.appendChild(el("span", "hv-play", "▶"));
        b.addEventListener("click", function () { openLightbox(w, 0); }); node = b;
      }
    }
    if (node) { hv.appendChild(node); hv.hidden = false; var ob = $(".orbit"); if (ob) ob.hidden = true; }
  }

  // ---------- الشريط المتحرك (إيقاف / تشغيل / سابق / تالي) ----------
  function initStrip(list) {
    var box = $("#strip"), vp = $("#stVp"), track = $("#stTrack");
    if (!list.length) { box.hidden = true; return; }
    box.hidden = false;
    var SPEED = 36; // بكسل في الثانية: بطيء
    var ST = { pos: 0, last: 0, lt: 0, userPaused: reduced, hold: 0, drag: false, hover: false, touch: false, off: false, smoothUntil: 0, setW: 0, step: 280 };
    var pauseBtn = $("#stPause");
    function label() { pauseBtn.textContent = ST.userPaused ? "تشغيل" : "إيقاف"; pauseBtn.setAttribute("aria-pressed", String(ST.userPaused)); }
    label();

    function fill(reps, copies) {
      track.textContent = "";
      for (var c = 0; c < copies; c++) {
        for (var r = 0; r < reps; r++) list.forEach(function (w, i) { track.appendChild(card(w, i, { clone: c > 0 || r > 0, eager: true })); });
      }
      // عرض الشريط بالبكسل: سفاري على الآيفون بيحسب width:max-content غلط مع الاتجاه من اليمين للشمال، فالكروت كانت بتطلع برا ومش بتبان
      track.style.width = "";
      var tw = 0;
      Array.prototype.forEach.call(track.children, function (k) { var cs = getComputedStyle(k); tw += k.getBoundingClientRect().width + (parseFloat(cs.marginLeft) || 0) + (parseFloat(cs.marginRight) || 0); });
      if (tw > 0) track.style.width = Math.ceil(tw) + "px";
    }
    function build(ratio) {
      fill(1, 1);
      var one = track.scrollWidth || 1;
      var reps = Math.max(1, Math.ceil(vp.clientWidth * 1.6 / one));
      fill(reps, 3);
      ST.setW = track.scrollWidth / 3;
      var k = track.children;
      ST.step = k.length > 1 ? Math.abs(k[1].offsetLeft - k[0].offsetLeft) || 280 : 280;
      ST.pos = ST.setW * (ratio == null ? 1 : ratio); vp.scrollLeft = ST.pos; ST.last = vp.scrollLeft;
    }
    build();
    // بعد ما الصفحة والخطوط تخلص تحميل نعيد الحساب مرة (سفاري أحياناً بيحسب المقاسات قبلها)
    if (document.readyState !== "complete") addEventListener("load", function () { build(ST.setW ? ST.pos / ST.setW : 1); }, { once: true });

    function frame(t) {
      var dt = ST.lt ? Math.min(64, t - ST.lt) : 16; ST.lt = t;
      var sl = vp.scrollLeft, smoothing = t < ST.smoothUntil;
      if (!smoothing && Math.abs(sl - ST.last) > 2) ST.hold = t + 2500; // المستخدم حرّك الشريط بنفسه
      var auto = !ST.userPaused && !ST.drag && !ST.hover && !ST.touch && !ST.off && !smoothing && t >= ST.hold;
      var wrote = false;
      if (auto) ST.pos += SPEED * dt / 1000; else ST.pos = sl;
      if (!smoothing && !ST.drag && (auto || t >= ST.hold)) {
        if (ST.pos >= 2 * ST.setW) { ST.pos -= ST.setW; wrote = true; }
        else if (ST.pos < 0.5 * ST.setW) { ST.pos += ST.setW; wrote = true; }
      }
      if (auto || wrote) vp.scrollLeft = ST.pos;
      ST.last = vp.scrollLeft;
      requestAnimationFrame(frame);
    }
    requestAnimationFrame(frame);

    function nudge(dir) {
      var now = performance.now();
      ST.smoothUntil = now + 600; ST.hold = now + 3500;
      // إعادة التموضع بدون أن يلاحظها أحد (النسخ متطابقة) حتى لا نصل لحافة الشريط
      var cur = vp.scrollLeft;
      if (cur < 0.9 * ST.setW) vp.scrollLeft = cur + ST.setW;
      else if (cur > 1.9 * ST.setW) vp.scrollLeft = cur - ST.setW;
      vp.scrollTo({ left: vp.scrollLeft + dir * ST.step, behavior: "smooth" });
    }
    $("#stPrev").addEventListener("click", function () { nudge(-1); });
    $("#stNext").addEventListener("click", function () { nudge(1); });
    pauseBtn.addEventListener("click", function () { ST.userPaused = !ST.userPaused; label(); });
    vp.addEventListener("keydown", function (e) {
      if (e.key === "ArrowLeft") { e.preventDefault(); nudge(-1); }
      else if (e.key === "ArrowRight") { e.preventDefault(); nudge(1); }
      else if (e.key === " " && e.target === vp) { e.preventDefault(); ST.userPaused = !ST.userPaused; label(); }
    });
    // توقف مؤقت عند مرور الماوس
    vp.addEventListener("mouseenter", function () { ST.hover = true; });
    vp.addEventListener("mouseleave", function () { ST.hover = false; });
    // سحب بالماوس (اللمس يتحرك بالسحب الطبيعي)
    var dx0 = 0, sl0 = 0, moved = false;
    vp.addEventListener("pointerdown", function (e) {
      if (e.pointerType !== "mouse" || e.button !== 0) return;
      ST.drag = true; moved = false; dx0 = e.clientX; sl0 = vp.scrollLeft; vp.classList.add("grab"); e.preventDefault();
    });
    window.addEventListener("pointermove", function (e) {
      if (!ST.drag) return;
      var d = e.clientX - dx0; if (Math.abs(d) > 6) moved = true;
      vp.scrollLeft = sl0 - d;
    });
    window.addEventListener("pointerup", function () {
      if (!ST.drag) return;
      ST.drag = false; vp.classList.remove("grab"); ST.hold = performance.now() + 2500;
    });
    vp.addEventListener("click", function (e) { if (moved) { e.stopPropagation(); e.preventDefault(); moved = false; } }, true);
    // اللمس: يتوقف أثناء وضع الإصبع ثم يكمل بعد 4 ثوانٍ من الرفع
    vp.addEventListener("touchstart", function () { ST.touch = true; }, { passive: true });
    function tEnd() { ST.touch = false; ST.hold = performance.now() + 4000; }
    vp.addEventListener("touchend", tEnd, { passive: true }); vp.addEventListener("touchcancel", tEnd, { passive: true });
    // لا يتحرك الشريط وهو خارج الشاشة، فيكمل من مكانه عند الرجوع إليه
    if ("IntersectionObserver" in window) new IntersectionObserver(function (es) { ST.off = !es[0].isIntersecting; }, { threshold: 0 }).observe(box);
    // إعادة البناء فقط عند تغيّر العرض فعلاً (شريط عنوان الجوال يغيّر الارتفاع فقط) وبنفس الموضع
    var lastW = vp.clientWidth, rt = null;
    window.addEventListener("resize", function () {
      clearTimeout(rt);
      rt = setTimeout(function () { var w = vp.clientWidth; if (Math.abs(w - lastW) < 8) return; lastW = w; build(ST.pos / ST.setW); }, 250);
    });
  }

  // ======================= صفحة الأعمال =======================
  function isProfSvc(t) { return !!(window.ALF_PKGS && window.ALF_PKGS.isProf(t)); }
  function initWorks() {
    var all = [], cur = "الكل";
    var PROFS = window.ALF_PKGS ? window.ALF_PKGS.profiles(C).map(function (p) { var o = {}; Object.keys(p).forEach(function (k) { o[k] = p[k]; }); o._prof = 1; return o; }) : [];
    var q = new URLSearchParams(location.search).get("cat");
    if (q && C.services.some(function (s) { return s.title === q; })) cur = q;
    var tabs = $("#svcTabs");
    function drawTabs() {
      tabs.textContent = "";
      [{ title: "الكل", icon: "✨" }].concat(C.services.filter(function (x) { return !ALF.appKind(x.title) || appsOfService(x.title).length; })).forEach(function (s) {
        var n = s.title === "الكل" ? all.length + APP_ITEMS.length + PROFS.length : ALF.appKind(s.title) ? appsOfService(s.title).length : isProfSvc(s.title) ? PROFS.length : all.filter(function (w) { return w.cat === s.title; }).length;
        var b = el("button", "tab" + (cur === s.title ? " on" : "")); b.type = "button"; b.setAttribute("role", "tab"); b.setAttribute("aria-selected", cur === s.title);
        b.appendChild(el("span", "ic", s.icon)); b.appendChild(el("span", "", s.title)); b.appendChild(el("small", "", String(n)));
        b.addEventListener("click", function () {
          cur = s.title; plat = ""; drawTabs(); drawGrid();
          try { history.replaceState(null, "", cur === "الكل" ? "works.html" : "works.html?cat=" + encodeURIComponent(cur)); } catch (e) {}
        });
        tabs.appendChild(b);
      });
      var s = C.services.filter(function (x) { return x.title === cur; })[0];
      // شرح الخدمة في كارت منوّر (ما عدا التسويق والإسبونسر: الباقات بتشرحه)
      var dEl = $("#svcDesc"), mkt = s && window.ALF_PKGS && window.ALF_PKGS.isMkt(s.title);
      dEl.textContent = s ? (!mkt && s.desc ? s.desc : s.text) : "كل ما تحتاجه من التصوير حتى التسويق، في مكان واحد.";
      dEl.classList.toggle("hl", !mkt);
      var on = $(".tab.on", tabs);
      if (on && tabs.scrollWidth > tabs.clientWidth) tabs.scrollLeft += on.getBoundingClientRect().left + on.offsetWidth / 2 - (tabs.getBoundingClientRect().left + tabs.clientWidth / 2);
    }
    var plat = "", WP = ALF.isObj(C.workPlat) ? C.workPlat : {};
    function drawGrid() {
      var list = cur === "الكل" ? all.concat(APP_ITEMS, PROFS) : ALF.appKind(cur) ? appsOfService(cur) : isProfSvc(cur) ? PROFS : all.filter(function (w) { return w.cat === cur; });
      // باقات التسويق الشهرية فوق كروت المنصات في خدمة التسويق والإسبونسر
      var ph = $("#pkHost");
      if (!ph) { ph = el("section", "pk-wrap"); ph.id = "pkHost"; $("#wGrid").parentNode.insertBefore(ph, $("#wGrid")); }
      if (window.ALF_PKGS && window.ALF_PKGS.isMkt(cur)) { if (ph.dataset.on !== "1") { window.ALF_PKGS.renderPkgs(ph, C); ph.dataset.on = "1"; } }
      else { ph.hidden = true; ph.dataset.on = ""; ph.textContent = ""; }
      // خدمة ليها بنود (منصات): كروت المنصات فوق بعدد أعمال كل منصة، والضغط على منصة يعرض أعمالها بس
      var sv = C.services.filter(function (x) { return x.title === cur; })[0], pb = $("#platBar");
      var its = sv && Array.isArray(sv.items) ? sv.items.filter(function (x) { return x && typeof x.t === "string" && x.t; }) : [];
      if (!pb) { pb = el("div", "plat-bar"); pb.id = "platBar"; $("#wGrid").parentNode.insertBefore(pb, $("#wGrid")); }
      var mkt = !!(window.ALF_PKGS && window.ALF_PKGS.isMkt(cur));
      pb.textContent = ""; pb.hidden = !its.length || !!ALF.appKind(cur) || mkt; // كروت الحملات اتشالت من التسويق بطلب كريم (الباقات بتشرحه)
      if (!pb.hidden) {
        var base = list;
        if (plat && !its.some(function (x) { return x.id === plat; })) plat = "";
        [{ id: "", t: "كل المنصات" }].concat(its).forEach(function (it) {
          var n = it.id ? base.filter(function (w) { return WP[w.id] === it.id; }).length : base.length;
          var b = el("button", "plat" + (plat === it.id ? " on" : "")); b.type = "button"; b.setAttribute("aria-pressed", String(plat === it.id));
          b.appendChild(it.id ? brandBadge(it) : el("span", "bb bb-all", "✦"));
          b.appendChild(el("span", "pt", it.t)); b.appendChild(el("small", "", n + " عمل"));
          b.addEventListener("click", function () { plat = it.id; drawGrid(); });
          pb.appendChild(b);
        });
        if (plat) list = base.filter(function (w) { return WP[w.id] === plat; });
      }
      var g = $("#wGrid"); g.textContent = "";
      $("#empty").hidden = list.length > 0 || mkt;
      list.forEach(function (w, i) { g.appendChild(w._prof ? window.ALF_PKGS.profCard(w, safePath) : card(w, i, { box: true })); });
    }
    drawTabs();
    loadWorks().then(function (rows) { all = rows; drawTabs(); drawGrid(); });
  }

  // ======================= صفحة العروض =======================
  function initOffers() {
    loadAds().then(function (ads) {
      var g = $("#adsGrid"); g.textContent = "";
      $("#adsEmpty").hidden = ads.length > 0;
      ads.forEach(function (a) { g.appendChild(adCard(a)); });
    });
  }

  // ---------- نموذج التواصل ----------
  function initForm() {
    var form = $("#form"), note = $("#formNote"), lastSend = 0;
    form.addEventListener("submit", function (e) {
      e.preventDefault();
      var d = new FormData(form);
      if (d.get("botcheck")) return;
      var name = String(d.get("name") || "").trim(), phone = String(d.get("phone") || "").trim();
      if (name.length < 2 || !/^[\d+\s-]{8,20}$/.test(phone)) { note.textContent = "تأكد من الاسم ورقم الجوال."; note.className = "note err"; return; }
      if (Date.now() - lastSend < 15000) { note.textContent = "انتظر قليلاً قبل إرسال طلب آخر."; note.className = "note err"; return; }
      var msg = "الاسم: " + name + "\nالجوال: " + phone + "\nالخدمة: " + d.get("service") + "\nالتفاصيل: " + (d.get("message") || "-");
      // الطلب بيتسجل كمان في «المحادثات والطلبات» عند صاحب الموقع
      try {
        var U = (C.supabaseUrl || "").replace(/\/+$/, ""), K = C.supabaseKey || "";
        if (U && K) fetch(U + "/rest/v1/rpc/order_submit", { method: "POST", keepalive: true, headers: { apikey: K, Authorization: "Bearer " + K, "Content-Type": "application/json" },
          body: JSON.stringify({ p_tid: null, p_secret: null, p_name: name, p_phone: phone, p_kind: "service", p_title: String(d.get("service") || "طلب خدمة").slice(0, 160), p_lines: String(d.get("message") || "").slice(0, 1500), p_price: null, p_currency: "SAR", p_months: 1, p_data: { from: "form" } }) }).catch(function () {});
      } catch (x) {}
      if (!C.web3formsKey) { window.open(wa + "?text=" + encodeURIComponent(msg), "_blank", "noopener"); return; }
      lastSend = Date.now(); note.className = "note"; note.textContent = "جارٍ الإرسال...";
      fetch("https://api.web3forms.com/submit", {
        method: "POST", headers: { "Content-Type": "application/json", Accept: "application/json" },
        body: JSON.stringify({ access_key: C.web3formsKey, subject: "طلب جديد من الموقع", from_name: name, name: name, phone: phone, service: d.get("service"), message: d.get("message") })
      }).then(function (r) { return r.json(); }).then(function (j) {
        if (j.success) { note.textContent = "تم الإرسال. سنتواصل معك قريباً."; form.reset(); } else throw 0;
      }).catch(function () { note.className = "note err"; note.textContent = "تعذر الإرسال. تواصل معنا عبر واتساب."; });
    });
  }

  // ---------- المساعد الآلي (مجاني، من غير ذكاء اصطناعي مدفوع) ----------
  // بيفهم العامية والكتابة الغلط والكلمات القريبة، ويرد على قد السؤال بزرار يوديك للمكان الصح.
  // ولو مفهمش أو الزائر طلب خدمة العملاء، بيحوّله للمحادثة المباشرة مع صاحب الموقع.
  function norm(s) {
    return " " + String(s || "").toLowerCase().replace(/[ً-ٟـ]/g, "").replace(/[أإآٱ]/g, "ا").replace(/ى/g, "ي").replace(/ة/g, "ه").replace(/ؤ/g, "و").replace(/ئ/g, "ي").replace(/ء/g, "")
      .replace(/[^؀-ۿa-z0-9\s]/g, " ").replace(/(.)\1{2,}/g, "$1$1").replace(/\s+/g, " ").trim() + " ";
  }
  // نشيل البادئات الشائعة (و، ال، بال، لل، ف، ب) عشان «والمونتاج» = «مونتاج»
  function stem(w) { var x = w.replace(/^(وبال|وال|بال|فال|كال|لل|ال|و|ف|ب|ل)(?=..)/, ""); return x.length >= 2 ? x : w; }
  function lev(a, b) {
    if (Math.abs(a.length - b.length) > 2) return 9;
    var p = [], i, j; for (j = 0; j <= b.length; j++) p[j] = j;
    for (i = 1; i <= a.length; i++) { var q = [i]; for (j = 1; j <= b.length; j++) q[j] = Math.min(p[j] + 1, q[j - 1] + 1, p[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1)); p = q; }
    return p[b.length];
  }
  function wordHit(tok, k) {
    if (tok === k || stem(tok) === k) return 1;
    if (k.length >= 4 && (tok.indexOf(k) === 0 || stem(tok).indexOf(k) === 0)) return 0.9;
    var t2 = stem(tok), tol = k.length >= 7 ? 2 : k.length >= 4 ? 1 : 0;
    if (tol && (lev(t2, k) <= tol || lev(tok, k) <= tol)) return 0.75;
    return 0;
  }
  // درجة تطابق الجملة مع قائمة كلمات (الكلمة المركبة تتطابق كعبارة)
  function hit(t, toks, keys) {
    var s = 0;
    keys.forEach(function (k0) {
      var k = norm(k0).trim(); if (!k) return;
      if (k.indexOf(" ") > 0) { if (t.indexOf(" " + k + " ") >= 0 || t.indexOf(k) >= 0) s += 3; return; }
      var best = 0; toks.forEach(function (w) { var h = wordHit(w, k); if (h > best) best = h; });
      s += best * (k.length >= 4 ? 2 : 1.4);
    });
    return s;
  }
  var KW = {
    support: ["خدمه العملا", "خدمه عملا", "خدمة العملاء", "الدعم الفني", "دعم فني", "دعم", "موظف", "حد يرد", "حد يكلمني", "اكلم حد", "اكلمكم", "كلمني", "كلموني", "انسان", "شخص حقيقي", "مسؤول", "المدير", "شكوي", "مشكله", "استفسار خاص", "تحدث مع", "اتواصل مع حد", "اتكلم مع", "support", "agent", "human", "real person", "talk to someone", "customer service", "manager", "complaint", "problem"],
    price: ["سعر", "اسعار", "بكام", "بكم", "كم سعر", "كم يكلف", "تكلفه", "تكلف", "كم التكلفه", "عرض سعر", "ميزانيه", "باقه", "باقات", "فلوس", "رسوم", "غالي", "رخيص", "price", "prices", "pricing", "cost", "how much", "quote", "budget", "package", "fee"],
    contact: ["تواصل", "اتواصل", "رقم", "رقمكم", "واتساب", "واتس", "جوال", "موبايل", "اتصال", "اتصل", "هاتف", "تلفون", "ايميل", "بريد", "contact", "phone", "number", "whatsapp", "call", "email", "mobile"],
    hours: ["مواعيد", "دوام", "ساعات العمل", "اوقات العمل", "متي تفتحون", "فاتحين", "مفتوحين", "الساعه كام", "وقت الدوام", "hours", "open", "opening", "working hours", "when are you open"],
    address: ["عنوان", "عنوانكم", "مكانكم", "وين", "فين", "موقعكم فين", "موقعكم وين", "لوكيشن", "الفرع", "مقركم", "address", "location", "where", "office", "located"],
    works: ["اعمال", "اعمالكم", "شغلكم", "نماذج", "بورتفوليو", "سابقه", "معرض", "شغل سابق", "امثله", "work", "portfolio", "examples", "samples", "projects", "previous work"],
    offers: ["عروض", "عرض خاص", "خصم", "خصومات", "تخفيض", "اوفر", "offer", "offers", "discount", "deal", "sale"],
    services: ["خدمات", "خدماتكم", "تقدمون", "تشتغلون", "بتعملوا", "تعملون", "ايش تسوون", "ايه اللي بتعملوه", "services", "service", "what do you do", "what do you offer"],
    portal: ["بوابه العملا", "متابعه مشروعي", "مشروعي", "حسابي", "دخول العميل", "client portal", "my project", "my account", "login"],
    time: ["مده", "كم يوم", "تسليم", "امتي يخلص", "متي يخلص", "قد ايه", "how long", "delivery", "deadline", "days", "time"],
    hi: ["السلام", "سلام", "اهلا", "مرحبا", "هلا", "هاي", "صباح", "مساء", "hello", "hi", "hey", "good morning", "good evening", "salam"],
    thanks: ["شكرا", "تسلم", "مشكور", "يعطيك العافيه", "تمام", "جزاك الله", "thanks", "thank you", "thx", "great", "ok"],
    want: ["عايز", "عاوز", "ابغي", "ابغا", "ابي", "بدي", "محتاج", "حابب", "اريد", "نبغي", "want", "need", "looking for", "would like", "i want"]
  };
  var SVC_KW = {
    mic: ["برنامج", "برامج", "بودكاست", "podcast", "تلفزيون", "حلقه", "حلقات", "استوديو", "لقاء", "show", "tv", "episode", "studio", "interview"],
    ads: ["اعلان", "اعلانات", "دعايه", "بروموشن", "ريلز", "ريل", "برومو", "ad", "ads", "advert", "commercial", "promo", "reel", "reels"],
    mkt: ["تسويق", "سبونسر", "اسبونسر", "رعايه", "حمله", "انفلونسر", "مشاهير", "ماركتنج", "marketing", "sponsor", "sponsorship", "campaign", "influencer"],
    events: ["حفل", "حفله", "حفلات", "فرح", "زفاف", "عرس", "مؤتمر", "معرض", "فعاليه", "فعاليات", "تغطيه", "مناسبه", "تخرج", "event", "events", "party", "wedding", "conference", "exhibition", "graduation", "coverage"],
    cut: ["مونتاج", "مونتير", "ايديت", "edit", "تعديل فيديو", "تقطيع", "editing", "editor", "video edit", "montage"],
    gfx: ["جرافيك", "جرافكس", "لوجو", "شعار", "هويه", "موشن", "بوست", "بوستات", "سوشيال", "تصاميم", "graphic", "graphics", "design", "logo", "branding", "identity", "motion", "social media"],
    home: ["عقار", "عقارات", "فيلا", "شقه", "بيت", "عماره", "درون", "طياره", "مسيره", "مشروع سكني", "استراحه", "real estate", "property", "villa", "apartment", "house", "building", "drone"],
    web: ["موقع الكتروني", "مواقع", "ويب", "ويبسايت", "website", "متجر", "متجر الكتروني", "صفحه هبوط", "لاندينج", "موقع لشركتي", "موقع لشركه", "سايت", "site", "web", "store", "online store", "landing page", "ecommerce"],
    app: ["تطبيق", "تطبيقات", "ابلكيشن", "ابليكيشن", "ابلكيشين", "اندرويد", "ايفون", "app", "اب للجوال", "برمجه تطبيق", "apps", "application", "android", "iphone", "ios", "mobile app"]
  };
  function svcKind(title) {
    var t = String(title || ""), ak = ALF.appKind(t); if (ak) return ak;
    if (/برنامج|برامج|بودكاست|حلق/i.test(t)) return "mic";
    if (/إعلان|اعلان/i.test(t)) return "ads";
    if (/تسويق|إسبونسر|اسبونسر|رعاي/i.test(t)) return "mkt";
    if (/حفل|فعالي|مؤتمر|معرض/i.test(t)) return "events";
    if (/مونتاج/i.test(t)) return "cut";
    if (/جرافيك|تصميم|موشن/i.test(t)) return "gfx";
    if (/عقار|منزل|بيت/i.test(t)) return "home";
    return "";
  }
  var SVC = C.services.map(function (s) { var k = svcKind(s.title); return { s: s, kw: (SVC_KW[k] || []).concat([s.title]) }; });
  function svcLink(s) { return "works.html?cat=" + encodeURIComponent(s.title); }
  function contactLink() { return (PAGE === "home" ? "" : "index.html") + "#contact"; }
  var BOT = { last: null, miss: 0, lastQ: "" };

  var msgs = $("#msgs");
  function say(text, me, acts) {
    var m = el("div", "m " + (me ? "me" : "bot"), text);
    msgs.appendChild(m);
    if (acts && acts.length) {
      var row = el("div", "m-acts");
      acts.forEach(function (a) {
        var b;
        if (a.href) { b = el("a", "m-act", a.label); b.href = a.href; if (/^https:/.test(a.href)) { b.target = "_blank"; b.rel = "noopener noreferrer"; } else b.addEventListener("click", closeChatSoon); }
        else { b = el("button", "m-act", a.label); b.type = "button"; b.addEventListener("click", a.fn); }
        if (a.main) b.className += " main";
        row.appendChild(b);
      });
      msgs.appendChild(row);
    }
    msgs.scrollTop = msgs.scrollHeight;
  }
  function closeChatSoon() { if (window.innerWidth < 700) setTimeout(function () { $("#chat").hidden = true; $("#chatFab").hidden = false; }, 150); }
  function toSupport() {
    var q = BOT.lastQ;
    if (window.ALF_LIVE) window.ALF_LIVE.open(q);
    else say("تقدر تكلمنا مباشرة على واتساب.", false, [{ label: "💬 واتساب", href: wa, main: true }]);
  }
  var supportAct = { label: "🧑‍💼 تحدث مع الدعم الفني", fn: toSupport, main: true };
  function svcReply(x, withPrice) {
    var s = x.s, k = svcKind(s.title), acts = [];
    if (k === "web" || k === "app") {
      var has = appsOfService(s.title).length;
      if (!withPrice && BOT.last !== "clar-" + k) {
        BOT.last = "clar-" + k;
        var opts = k === "web" ? [["موقع لشركة", "موقع تعريفي لشركتك بالخدمات والأعمال ووسائل التواصل، مع لوحة تحكم سهلة."], ["متجر إلكتروني", "متجر بمنتجاتك وسلة ودفع إلكتروني، يشتغل على الجوال والكمبيوتر."], ["صفحة هبوط لإعلان", "صفحة واحدة سريعة لحملة إعلانية، هدفها تجيب لك طلبات وعملاء."]]
                             : [["أندرويد وآيفون", "تطبيق واحد يشتغل على الأندرويد والآيفون، جاهز للرفع على المتاجر."], ["تطبيق ويب", "تطبيق يفتح من المتصفح ويتثبت على الشاشة الرئيسية بدون متجر."], ["لوحة تحكم لشركتك", "نظام داخلي لإدارة الموظفين أو العملاء أو المشاريع."]];
        say(k === "web" ? "تمام 👌 الموقع لشركة ولا متجر ولا صفحة لإعلان؟" : "تمام 👌 التطبيق للجوال (أندرويد وآيفون) ولا تطبيق ويب ولا لوحة تحكم؟", false, opts.map(function (o) {
          return { label: o[0], fn: function () { say(o[0], true); BOT.last = s.title; setTimeout(function () {
            var a2 = [{ label: "📝 اطلب الخدمة", href: contactLink(), main: true }]; if (has) a2.push({ label: k === "web" ? "🌐 شاهد مواقع صممناها" : "📱 شاهد تطبيقات صممناها", href: svcLink(s) });
            a2.push({ label: "💬 واتساب", href: wa + "?text=" + encodeURIComponent("أبغى " + s.title + ": " + o[0]) });
            say(o[1] + " السعر حسب المطلوب، أرسل لنا التفاصيل ونرد عليك بعرض سعر.", false, a2); preselect(s.title);
          }, 300); } };
        }));
        return;
      }
      if (has) acts.push({ label: k === "web" ? "🌐 شاهد مواقع صممناها" : "📱 شاهد تطبيقات صممناها", href: svcLink(s) });
    } else acts.push({ label: "🎬 شاهد أعمال " + s.title, href: svcLink(s) });
    BOT.last = s.title; preselect(s.title);
    if (withPrice) {
      say("سعر " + s.title + " يختلف حسب حجم الشغل ومدته. أرسل لنا التفاصيل ونرد عليك بعرض سعر واضح بدون التزام.", false, [{ label: "📝 اطلب عرض سعر", href: contactLink(), main: true }, { label: "💬 واتساب", href: wa + "?text=" + encodeURIComponent("أبغى عرض سعر لـ " + s.title) }].concat(acts));
    } else {
      say(s.icon + " " + s.title + ": " + s.text, false, acts.concat([{ label: "📝 اطلب الخدمة", href: contactLink() }]));
    }
  }
  function preselect(title) { var sel = $("#svcSelect"); if (sel) { [].forEach.call(sel.options, function (o) { if (o.value === title) sel.value = title; }); } }
  function faqAnswer(t, toks) {
    var best = null, score = 0;
    (C.bot.faq || []).forEach(function (f) { var s = hit(t, toks, f.k || []); if (s > score) { score = s; best = f; } });
    if (!best || score < 1.8) return null;
    if (best.dyn === "hours") return "أوقات العمل: " + C.hours;
    if (best.dyn === "address") return "عنواننا: " + C.address;
    if (best.dyn === "contact") return "واتساب واتصال: " + C.phoneShow + (C.email ? " – البريد: " + C.email : "");
    return best.a;
  }
  function answer(q) {
    BOT.lastQ = q;
    var t = norm(q), toks = t.trim().split(" ").filter(Boolean);
    var sc = {}; Object.keys(KW).forEach(function (k) { sc[k] = hit(t, toks, KW[k]); });
    var sv = SVC.map(function (x) { return { x: x, s: hit(t, toks, x.kw) }; }).sort(function (a, b) { return b.s - a.s; })[0];
    var svOk = sv && sv.s >= 1.4 ? sv.x : null;
    // متابعة على آخر خدمة: «بكام؟» بعد ما سأل عن المونتاج
    if (!svOk && sc.price >= 1.4 && BOT.last) { var lx = SVC.filter(function (x) { return x.s.title === BOT.last; })[0]; if (lx) svOk = lx; }
    BOT.miss = 0;
    if (sc.support >= 1.8) {
      say("أكيد 🙏 بحوّلك للدعم الفني يكلمك مباشرة هنا. سجل اسمك ورقمك وبيردون عليك في أقرب وقت.", false, [supportAct, { label: "💬 أو واتساب", href: wa }]);
      return;
    }
    if (svOk && (sc.price >= 1.4 || sc.want >= 1 || sv.s >= 1.4)) { svcReply(svOk, sc.price >= 1.4); return; }
    if (sc.price >= 1.4) {
      BOT.last = null;
      say("الأسعار تختلف حسب الخدمة وحجم الشغل. تسأل عن أي خدمة؟", false, C.services.slice(0, 10).map(function (s) { return { label: s.icon + " " + s.title, fn: function () { say(s.title, true); setTimeout(function () { svcReply({ s: s }, true); }, 300); } }; }));
      return;
    }
    if (sc.contact >= 1.4) { say("تقدر تكلمنا على " + C.phoneShow + (C.email ? " أو على " + C.email : "") + ".", false, [{ label: "💬 واتساب", href: wa, main: true }, { label: "📞 اتصال", href: "tel:+" + digits }, supportAct]); return; }
    if (sc.hours >= 1.4) { say("أوقات العمل: " + C.hours + ".", false, [{ label: "💬 واتساب", href: wa }]); return; }
    if (sc.address >= 1.4) { say("عنواننا: " + C.address + ".", false, [{ label: "📍 تواصل معنا", href: contactLink() }]); return; }
    if (sc.offers >= 1.4) { say("آخر عروضنا موجودة في صفحة العروض.", false, [{ label: "📢 شاهد العروض", href: "offers.html", main: true }]); return; }
    if (sc.works >= 1.4) { say("تقدر تشاهد أعمالنا مقسمة حسب كل خدمة.", false, [{ label: "🎬 شاهد أعمالنا", href: "works.html", main: true }]); return; }
    if (sc.portal >= 1.8) { say("لو عندك مشروع معنا تقدر تتابعه من بوابة العملاء بالكود اللي وصلك.", false, [{ label: "🔐 بوابة العملاء", href: "client.html", main: true }, supportAct]); return; }
    if (sc.time >= 1.4) { say("مدة التسليم حسب حجم المشروع: الصغير خلال أيام، والكبير نتفق معك على جدول واضح قبل نبدأ.", false, [{ label: "📝 اطلب الخدمة", href: contactLink() }]); return; }
    if (sc.services >= 1.4 || (sc.want >= 1 && toks.length <= 2)) {
      say("هذي خدماتنا، اختر اللي يهمك:", false, C.services.slice(0, 10).map(function (s) { return { label: s.icon + " " + s.title, fn: function () { say(s.title, true); setTimeout(function () { svcReply({ s: s }, false); }, 300); } }; }));
      return;
    }
    if (sc.thanks >= 1.4) { say("العفو 🌟 لو احتجت أي شيء أنا هنا."); return; }
    if (sc.hi >= 1.4 && toks.length <= 4) { say("أهلاً وسهلاً 👋 كيف أقدر أساعدك؟", false, [{ label: "🛠 الخدمات", fn: function () { ask("الخدمات"); } }, { label: "💰 الأسعار", fn: function () { ask("الأسعار"); } }, supportAct]); return; }
    var f = faqAnswer(t, toks);
    if (f) { say(f, false, [supportAct]); return; }
    say("عذراً، ما فهمت قصدك تماماً 🙏 تقدر تتكلم مع الدعم الفني مباشرة، أو تختار من هنا:", false, [supportAct, { label: "🛠 الخدمات", fn: function () { ask("الخدمات"); } }, { label: "💰 الأسعار", fn: function () { ask("الأسعار"); } }]);
  }
  function ask(q) { say(q, true); setTimeout(function () { answer(q); }, 350); }
  window.ALF_BOT_ASK = ask;
  $("#chatFab").addEventListener("click", function () { hiOff(); $("#chat").hidden = false; $("#chatFab").hidden = true; if (!msgs.children.length) say(C.bot.greeting); $("#chatIn").focus(); });
  // فقاعة «كيف أقدر أخدمك؟» بتطلع من لوجو الشات مرة في كل زيارة، وتختفي لوحدها بعد شوية
  var hiB = null;
  function hiOff() { if (hiB) { hiB.classList.add("out"); var b = hiB; hiB = null; setTimeout(function () { b.remove(); }, 300); } }
  (function () {
    var EN = document.documentElement.classList.contains("en") || document.documentElement.lang === "en";
    try { if (sessionStorage.getItem("alf_hi")) return; } catch (e) {}
    setTimeout(function () {
      var fab = $("#chatFab"); if (!fab || fab.hidden || !$("#chat").hidden) return;
      try { sessionStorage.setItem("alf_hi", "1"); } catch (e) {}
      hiB = document.createElement("div"); hiB.className = "fab-hi"; hiB.setAttribute("role", "button"); hiB.tabIndex = 0;
      var t = document.createElement("b"); t.textContent = EN ? "How can I help you? 👋" : "كيف أقدر أخدمك؟ 👋";
      var s = document.createElement("small"); s.textContent = EN ? "Ask about any service or package" : "اسأل عن أي خدمة أو باقة";
      var x = document.createElement("button"); x.type = "button"; x.className = "fab-hi-x"; x.textContent = "✕"; x.setAttribute("aria-label", EN ? "Close" : "إغلاق");
      hiB.appendChild(t); hiB.appendChild(s); hiB.appendChild(x); document.body.appendChild(hiB);
      x.addEventListener("click", function (e) { e.stopPropagation(); hiOff(); });
      hiB.addEventListener("click", function () { fab.click(); });
      setTimeout(hiOff, 9000);
    }, 3000);
  })();
  $("#chatClose").addEventListener("click", function () { $("#chat").hidden = true; $("#chatFab").hidden = false; });
  C.bot.quick.forEach(function (q) { var b = el("button", "", q); b.type = "button"; b.addEventListener("click", function () { ask(q); }); $("#quick").appendChild(b); });
  $("#chatForm").addEventListener("submit", function (e) { e.preventDefault(); var v = $("#chatIn").value.trim(); if (!v) return; $("#chatIn").value = ""; ask(v); });

  // ---------- تشغيل الصفحة ----------
  if (PAGE === "home") initHome();
  else if (PAGE === "works") initWorks();
  else if (PAGE === "offers") initOffers();
  }
  ALF.loadSettings(C).then(function (o) {
    C = ALF.withAppSvcs(ALF.merge(C, o), o);
    if (window.ALF_I18N) { // الأسماء بالإنجليزي اللي كريم بيكتبها في لوحة الإدارة
      var em = {}; if (C.en && typeof C.en === "object") Object.keys(C.en).forEach(function (k) { em[k] = C.en[k]; });
      (C.services || []).forEach(function (s) { if (s && s.title && s.titleEn) em[s.title] = s.titleEn; if (s && s.text && s.textEn) em[s.text] = s.textEn; if (s && s.desc && s.descEn) em[s.desc] = s.descEn; });
      window.ALF_I18N.add(em);
    }
    main();
  });
})();
