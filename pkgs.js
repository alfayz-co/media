/* باقات التسويق الشهرية (جوه خدمة التسويق والإسبونسر) + حاسبة السعر + خانة «بروفايل لمشروعك» بعارض PDF يقلّب الصفحات */
(function () {
  "use strict";
  var EN = window.ALF_LANG === "en";
  function tt(ar, en) { return EN ? en : ar; }
  function el(tag, cls, text) { var n = document.createElement(tag); if (cls) n.className = cls; if (text != null) n.textContent = text; return n; }
  function num(v, d, lo, hi) { v = Math.round(+v); if (!isFinite(v)) v = d; return Math.min(hi, Math.max(lo, v)); }
  function money(sar) { return window.ALF_CUR ? window.ALF_CUR.fmt(sar) : Math.round(sar).toLocaleString("en-US") + tt(" ر.س", " SAR"); }
  function isMkt(t) { return /التسويق|الإسبونسر|الاسبونسر/.test(String(t || "")); }
  function isProf(t) { return /بروفايل|بروفيل/.test(String(t || "")); }

  // ---------- البيانات (الافتراضي في config.js، والتعديل من لوحة الإدارة) ----------
  function clean(P) {
    P = P && typeof P === "object" ? P : {};
    var list = (Array.isArray(P.list) ? P.list : []).filter(function (p) { return p && typeof p.name === "string" && p.name.trim(); }).slice(0, 8).map(function (p, i) {
      function arr(a) { return (Array.isArray(a) ? a : []).filter(function (x) { return typeof x === "string" && x.trim(); }).map(function (x) { return x.trim().slice(0, 120); }).slice(0, 14); }
      return { id: String(p.id || "p" + i), name: p.name.trim().slice(0, 40), nameEn: String(p.nameEn || "").trim().slice(0, 40), price: num(p.price, 0, 0, 1e7),
        plats: num(p.plats, 0, 0, 99), posts: num(p.posts, 0, 0, 999), stories: num(p.stories, 0, 0, 999), videos: num(p.videos, 0, 0, 999),
        badge: String(p.badge || "").trim().slice(0, 30), badgeEn: String(p.badgeEn || "").trim().slice(0, 30), items: arr(p.items), itemsEn: arr(p.itemsEn) };
    });
    var disc = (Array.isArray(P.disc) ? P.disc : []).map(function (d) { return { m: num(d && d.m, 0, 0, 60), p: num(d && d.p, 0, 0, 90) }; }).filter(function (d) { return d.m >= 2 && d.p > 0; }).sort(function (a, b) { return a.m - b.m; });
    return { title: String(P.title || ""), titleEn: String(P.titleEn || ""), sub: String(P.sub || ""), subEn: String(P.subEn || ""),
      vid: num(P.vid, 100, 0, 1e6), vidP: num(P.vidP, 350, 0, 1e6), post: num(P.post, 50, 0, 1e6), plat: num(P.plat, 300, 0, 1e6), platMax: num(P.platMax, 7, 2, 20), platAll: num(P.platAll, 5, 2, 20),
      ugcTip: String(P.ugcTip || "").trim().slice(0, 300), ugcTipEn: String(P.ugcTipEn || "").trim().slice(0, 400), disc: disc, list: list };
  }
  function pName(p) { return EN && p.nameEn ? p.nameEn : p.name; }
  function discOf(P, m) { var d = 0; P.disc.forEach(function (x) { if (m >= x.m) d = x.p; }); return d; }
  function platsLine(n) { return n >= 99 || n === 0 ? tt("جميع المنصات", "All platforms") : n === 1 ? tt("منصة واحدة", "1 platform") : n === 2 ? tt("منصتين", "2 platforms") : tt(n + " منصات", n + " platforms"); }
  function lines(p) {
    var L = [platsLine(p.plats)];
    if (p.posts) L.push(tt(p.posts + " بوست (تصميم صور)", p.posts + " posts (image designs)"));
    if (p.stories) L.push(tt(p.stories + " ستوري", p.stories + " stories"));
    if (p.videos) L.push(tt(p.videos + " فيديو" + (p.videos % 4 === 0 && p.videos <= 28 ? " (" + (p.videos / 4 === 1 ? "فيديو" : p.videos / 4 + " فيديو") + " كل أسبوع)" : ""),
      p.videos + " videos" + (p.videos % 4 === 0 && p.videos <= 28 ? " (" + p.videos / 4 + " a week)" : "")));
    var it = EN && p.itemsEn.length ? p.itemsEn : p.items;
    return L.concat(it);
  }
  function openChat(text, order) {
    var chat = document.getElementById("chat"), fab = document.getElementById("chatFab");
    if (window.ALF_LIVE && chat) { chat.hidden = false; if (fab) fab.hidden = true; window.ALF_LIVE.open(text, order); return; }
    var wa = (window.CONFIG && window.CONFIG.whatsapp || "").replace(/\D/g, "");
    window.open("https://wa.me/" + wa + "?text=" + encodeURIComponent(text), "_blank", "noopener");
  }

  // ---------- الباقات + الحاسبة ----------
  function renderPkgs(host, C) {
    var P = clean(C.pkgs); host.textContent = "";
    if (!P.list.length) { host.hidden = true; return; }
    host.hidden = false;
    var head = el("div", "pk-head");
    head.appendChild(el("h2", "", EN ? (P.titleEn || "Monthly marketing packages") : (P.title || "باقات التسويق الشهرية")));
    head.appendChild(el("p", "", EN ? (P.subEn || "Pick a package, adjust videos, posts and months, and the price updates right away.") : (P.sub || "اختار باقتك، وعدّل عدد الفيديوهات والبوستات والمدة، والسعر يتحسب لك على طول.")));
    host.appendChild(head);
    var grid = el("div", "pk-grid"); host.appendChild(grid);
    var calc = el("div", "pk-calc"); calc.id = "pkCalc"; host.appendChild(calc);
    var S = { i: Math.min(2, P.list.length - 1), v: 0, vp: 0, po: 0, pl: 0, m: 1 };
    function lim(p) { return p.plats > 0 && p.plats < 99; } // الباقة ليها عدد منصات محدد (مش كل المنصات)
    function reset(i) { var p = P.list[i]; S.i = i; S.v = p.videos; S.vp = 0; S.po = p.posts; S.pl = lim(p) ? p.plats : 0; }
    var cards = [];
    P.list.forEach(function (p, i) {
      var c = el("article", "pk" + (p.badge ? " hot" : "") + " t" + Math.min(i, 3));
      if (p.badge) c.appendChild(el("span", "pk-badge", EN && p.badgeEn ? p.badgeEn : p.badge));
      c.appendChild(el("span", "pk-lvl", tt("الباقة " + ["الأولى", "الثانية", "الثالثة", "الرابعة", "الخامسة", "السادسة", "السابعة", "الثامنة"][i], "Package " + (i + 1))));
      c.appendChild(el("h3", "", pName(p)));
      var pr = el("div", "pk-price"); pr.appendChild(el("b", "pk-amt", money(p.price))); pr.appendChild(el("span", "", tt("/ شهريًا", "/ month"))); c.appendChild(pr);
      var ul = el("ul", "pk-list"); lines(p).forEach(function (t) { ul.appendChild(el("li", "", t)); }); c.appendChild(ul);
      var acts = el("div", "pk-acts");
      var o = el("button", "btn small", tt("اطلب الباقة", "Order package")); o.type = "button";
      o.addEventListener("click", function () { reset(i); S.m = 1; draw(); openChat(summary(), orderData()); });
      var cu = el("button", "btn small ghost", tt("خصّص الباقة", "Customize")); cu.type = "button";
      cu.addEventListener("click", function () { reset(i); draw(); calc.scrollIntoView({ behavior: "smooth", block: "start" }); });
      acts.appendChild(o); acts.appendChild(cu); c.appendChild(acts);
      c.addEventListener("click", function (e) { if (e.target.closest("button")) return; reset(i); draw(); });
      cards.push({ el: c, amt: pr.firstChild, p: p }); grid.appendChild(c);
    });
    reset(S.i);
    function costOf(p) { return p.price + Math.max(0, S.v - p.videos) * P.vid + S.vp * P.vidP + Math.max(0, S.po - p.posts) * P.post + (lim(p) ? Math.max(0, S.pl - p.plats) * P.plat : 0); }
    function monthly() { return costOf(P.list[S.i]); }
    // أعلى باقة اختياراتك وصلت لمحتواها (الباقة اللي بوستاتها أقل بتتقارن بالفيديوهات بس)
    function reached() {
      var cur = P.list[S.i], vids = S.v, best = -1;
      for (var j = S.i + 1; j < P.list.length; j++) {
        var n = P.list[j], okV = vids >= n.videos, okP = n.posts < cur.posts ? true : S.po >= n.posts;
        if (n.videos > 0 && okV && okP) best = j;
      }
      // لو زوّد المنصات لحد عدد معين في باقة محدودة المنصات، يتقترح عليه أول باقة فيها كل المنصات
      if (lim(cur) && S.pl >= P.platAll) for (var k = S.i + 1; k < P.list.length; k++) if (!lim(P.list[k])) { if (k > best) best = k; break; }
      return best;
    }
    function summary() {
      var p = P.list[S.i], d = discOf(P, S.m), CU = window.ALF_CUR, monL = CU ? CU.amount(monthly()) : monthly(), totL = d ? (CU ? CU.round(monL * S.m * (1 - d / 100)) : Math.round(monL * S.m * (1 - d / 100))) : monL * S.m;
      var L = [tt("أبغى باقة «" + p.name + "» من التسويق والإسبونسر", "I'd like the «" + pName(p) + "» marketing package")];
      L.push(lim(p) ? tt("المنصات: " + S.pl, "Platforms: " + S.pl) : tt("المنصات: كل المنصات", "Platforms: all"));
      L.push(tt("الفيديوهات: " + S.v + (S.vp ? " + " + S.vp + " UGC" : ""), "Videos: " + S.v + (S.vp ? " + " + S.vp + " UGC" : "")));
      L.push(tt("البوستات: " + S.po, "Posts: " + S.po));
      L.push(tt("المدة: " + monthsTxt(S.m) + (d ? " (خصم " + d + "%)" : ""), "Duration: " + S.m + (S.m === 1 ? " month" : " months") + (d ? " (" + d + "% off)" : "")));
      L.push(tt("السعر الشهري: ", "Monthly: ") + (CU ? CU.fmtN(monL, true) : monL));
      L.push(tt("الإجمالي: ", "Total: ") + (CU ? CU.fmtN(totL, true) : totL + " SAR"));
      return L.join("\n");
    }
    // الطلب اللي بيتسجل في «المحادثات والطلبات» عند صاحب الموقع (بالعربي دايمًا)
    function orderData() {
      var p = P.list[S.i], d = discOf(P, S.m), CU = window.ALF_CUR, monL = CU ? CU.amount(monthly()) : monthly(), totL = d ? (CU ? CU.round(monL * S.m * (1 - d / 100)) : Math.round(monL * S.m * (1 - d / 100))) : monL * S.m;
      var ln = (lim(p) ? S.pl + " منصات" : "كل المنصات") + " · " + S.v + " فيديو" + (S.vp ? " + " + S.vp + " UGC" : "") + " · " + S.po + " بوست · " + monthsTxt(S.m) + (d ? " (خصم " + d + "%)" : "");
      return { kind: "package", title: "باقة " + p.name + " — التسويق والإسبونسر", lines: ln, price: totL, currency: CU ? CU.code() : "SAR", months: S.m,
        data: { pkg: p.name, platforms: lim(p) ? S.pl : "all", videos: S.v, ugc: S.vp, posts: S.po, monthly: monL, disc: d } };
    }
    function monthsTxt(m) { return m === 1 ? "شهر" : m === 2 ? "شهرين" : m <= 10 ? m + " شهور" : m + " شهر"; }
    function stepper(label, hint, get, set, min, max, tip) {
      max = max || 200;
      var r = el("div", "pk-step"), t = el("div", "pk-st"), lb = el("b", "", label); t.appendChild(lb);
      if (tip) lb.appendChild(tipBtn(tip));
      if (hint) t.appendChild(el("small", "", hint)); r.appendChild(t);
      var w = el("div", "pk-ctl"), mi = el("button", "", "−"), out = el("output", "", String(get())), pl = el("button", "", "+");
      mi.type = pl.type = "button"; mi.setAttribute("aria-label", tt("أقل", "Less")); pl.setAttribute("aria-label", tt("أكتر", "More"));
      mi.disabled = get() <= min;
      mi.addEventListener("click", function () { if (get() > min) { set(get() - 1); draw(); } });
      pl.disabled = get() >= max;
      pl.addEventListener("click", function () { if (get() < max) { set(get() + 1); draw(); } });
      w.appendChild(mi); w.appendChild(out); w.appendChild(pl); r.appendChild(w); return r;
    }
    // علامة ⓘ: الشرح يظهر لما الماوس يقف عليها ويختفي لما يمشي، وعلى الموبايل باللمس
    function tipBtn(text) {
      var w = el("span", "pk-tip"), b = el("button", "pk-tipb", "i"), bx = el("span", "pk-tipx", text);
      b.type = "button"; b.setAttribute("aria-label", tt("شرح", "Info")); bx.setAttribute("role", "tooltip");
      b.addEventListener("click", function (e) { e.stopPropagation(); var on = !w.classList.contains("open"); document.querySelectorAll(".pk-tip.open").forEach(function (x) { x.classList.remove("open"); }); w.classList.toggle("open", on); });
      w.addEventListener("mouseleave", function () { w.classList.remove("open"); });
      w.appendChild(b); w.appendChild(bx); return w;
    }
    document.addEventListener("click", function () { document.querySelectorAll(".pk-tip.open").forEach(function (x) { x.classList.remove("open"); }); });
    function draw() {
      var p = P.list[S.i];
      cards.forEach(function (x, j) { x.el.classList.toggle("sel", j === S.i); x.amt.textContent = money(x.p.price); });
      calc.textContent = "";
      var top = el("div", "pk-ctop");
      top.appendChild(el("h3", "", tt("احسب سعر باقتك", "Price your package")));
      var tabs = el("div", "pk-tabs");
      P.list.forEach(function (q, j) {
        var b = el("button", j === S.i ? "on" : "", pName(q)); b.type = "button"; b.setAttribute("aria-pressed", String(j === S.i));
        b.addEventListener("click", function () { reset(j); draw(); }); tabs.appendChild(b);
      });
      top.appendChild(tabs); calc.appendChild(top);
      var body = el("div", "pk-cbody"), left = el("div", "pk-ctrls");
      if (lim(p)) left.appendChild(stepper(tt("المنصات", "Platforms"), tt("فيها " + p.plats + "، وكل منصة زيادة " + money(P.plat) + " في الشهر", p.plats + " included, extra " + money(P.plat) + " a month each"), function () { return S.pl; }, function (x) { S.pl = x; }, p.plats, Math.max(p.plats, P.platMax)));
      else { var ap = el("div", "pk-step pk-all"), at = el("div", "pk-st"); at.appendChild(el("b", "", tt("المنصات", "Platforms"))); at.appendChild(el("small", "", tt("الباقة دي فيها كل المنصات من غير زيادة", "This package includes all platforms at no extra cost"))); ap.appendChild(at); ap.appendChild(el("span", "pk-allb", tt("كل المنصات ✓", "All ✓"))); left.appendChild(ap); }
      left.appendChild(stepper(tt("فيديوهات (بدون تصوير أشخاص)", "Videos (no people filming)"), tt("فيها " + p.videos + "، والزيادة " + money(P.vid) + " للفيديو", p.videos + " included, extra " + money(P.vid) + " each"), function () { return S.v; }, function (x) { S.v = x; }, p.videos));
      var tip = EN ? (P.ugcTipEn || "UGC means videos with real people trying your product or service and talking about it naturally, like a customer's experience, so they feel honest and convince more.")
                   : (P.ugcTip || "UGC يعني فيديوهات بأشخاص حقيقيين بيجرّبوا منتجك أو خدمتك ويتكلموا عنها بشكل طبيعي زي تجربة عميل، فبتبان صادقة وبتقنع أكتر.");
      left.appendChild(stepper(tt("فيديوهات UGC", "UGC videos"), tt(money(P.vidP) + " للفيديو", money(P.vidP) + " each"), function () { return S.vp; }, function (x) { S.vp = x; }, 0, 200, tip));
      left.appendChild(stepper(tt("بوستات (تصميم صور)", "Posts (image designs)"), tt("فيها " + p.posts + "، والزيادة " + money(P.post) + " للبوست", p.posts + " included, extra " + money(P.post) + " each"), function () { return S.po; }, function (x) { S.po = x; }, p.posts));
      var mo = el("div", "pk-months"); mo.appendChild(el("b", "", tt("مدة الاشتراك", "Duration")));
      var mr = el("div", "pk-mchips");
      [1, 2, 3, 6, 12].forEach(function (m) {
        var d = discOf(P, m), b = el("button", S.m === m ? "on" : ""); b.type = "button";
        b.appendChild(el("span", "", EN ? m + (m === 1 ? " month" : " months") : monthsTxt(m)));
        if (d) b.appendChild(el("small", "", tt("خصم " + d + "%", d + "% off")));
        b.addEventListener("click", function () { S.m = m; draw(); }); mr.appendChild(b);
      });
      mo.appendChild(mr); left.appendChild(mo);
      body.appendChild(left);
      // الحساب بالعملة اللي ظاهرة للزائر عشان الأرقام تبان متطابقة (الشهري × الشهور − الخصم)
      var CU = window.ALF_CUR, sum = el("div", "pk-sum"), mon = monthly(), d = discOf(P, S.m);
      var monL = CU ? CU.amount(mon) : mon, fullL = monL * S.m, totL = d ? (CU ? CU.round(fullL * (1 - d / 100)) : Math.round(fullL * (1 - d / 100))) : fullL, saveL = fullL - totL;
      function M(v) { return CU ? CU.fmtN(v, true) : Math.round(v).toLocaleString("en-US") + tt(" ر.س", " SAR"); }
      sum.appendChild(el("span", "pk-sname", tt("باقة ", "") + pName(p) + tt("", " package")));
      var r1 = el("div", "pk-row"); r1.appendChild(el("span", "", tt("السعر الشهري", "Monthly price"))); r1.appendChild(el("b", "", M(monL))); sum.appendChild(r1);
      var r2 = el("div", "pk-row"); r2.appendChild(el("span", "", tt("المدة", "Duration"))); r2.appendChild(el("b", "", EN ? S.m + (S.m === 1 ? " month" : " months") : monthsTxt(S.m))); sum.appendChild(r2);
      if (d) { var r3 = el("div", "pk-row save"); r3.appendChild(el("span", "", tt("الخصم " + d + "%", d + "% discount"))); r3.appendChild(el("b", "", "− " + M(saveL))); sum.appendChild(r3); }
      var tw = el("div", "pk-total"); tw.appendChild(el("span", "", tt("الإجمالي", "Total")));
      var tb = el("div", "pk-tv"); if (d) tb.appendChild(el("s", "", M(fullL))); tb.appendChild(el("b", "", M(totL))); tw.appendChild(tb); sum.appendChild(tw);
      var up = reached();
      if (up >= 0) {
        var n = P.list[up], nm = costOf(n);
        var note = el("div", "pk-up");
        note.appendChild(el("p", "", nm < mon
          ? tt("اختياراتك وصلت لمحتوى باقة «" + n.name + "»، ولو حوّلت لها هتوفّر " + money(mon - nm) + " في الشهر.", "Your picks reach the «" + pName(n) + "» package. Switching saves you " + money(mon - nm) + " a month.")
          : tt("اختياراتك وصلت لمحتوى باقة «" + n.name + "» (" + money(n.price) + " في الشهر)، وفيها مميزات أكتر.", "Your picks reach the «" + pName(n) + "» package (" + money(n.price) + " a month), which includes more.")));
        var ub = el("button", "btn small", tt("حوّل لباقة " + n.name, "Switch to " + pName(n))); ub.type = "button";
        ub.addEventListener("click", function () { S.i = up; S.v = Math.max(n.videos, S.v); S.po = Math.max(n.posts, S.po); S.pl = lim(n) ? Math.max(n.plats, S.pl) : 0; draw(); });
        note.appendChild(ub); sum.appendChild(note);
      }
      var ob = el("button", "btn pk-order", tt("اطلب الباقة", "Order package")); ob.type = "button";
      ob.addEventListener("click", function () { openChat(summary(), orderData()); }); sum.appendChild(ob);
      sum.appendChild(el("small", "pk-fine", tt("الأسعار بالتقريب حسب سعر الصرف اليوم، والسعر النهائي يتأكد معاك قبل البدء.", "Prices are approximate at today's exchange rate; the final price is confirmed with you before we start.")));
      body.appendChild(sum); calc.appendChild(body);
    }
    draw();
    if (window.ALF_CUR) window.ALF_CUR.on(draw);
  }

  // ---------- بروفايل لمشروعك ----------
  function profiles(C) {
    return (Array.isArray(C.profiles) ? C.profiles : []).filter(function (p) { return p && typeof p.name === "string" && p.name.trim() && typeof p.pdf === "string" && /^https:\/\//.test(p.pdf); });
  }
  function profCard(p, safePath) {
    var b = el("button", "prof"); b.type = "button";
    var cv = el("div", "prof-cv");
    if (p.cover && safePath(p.cover)) { var im = new Image(); im.src = p.cover; im.alt = ""; im.loading = "lazy"; cv.appendChild(im); }
    else cv.appendChild(el("span", "prof-ph", "📘"));
    cv.appendChild(el("span", "prof-hint", tt("اضغط لتصفح البروفايل", "Tap to flip through")));
    b.appendChild(cv);
    var cap = el("div", "cap"); cap.appendChild(el("b", "", p.name)); cap.appendChild(el("small", "", tt("بروفايل شركة", "Company profile"))); b.appendChild(cap);
    b.addEventListener("click", function () { openBook(p); });
    return b;
  }
  var pdfLib = null;
  function lib() {
    if (pdfLib) return pdfLib;
    pdfLib = import("./vendor/pdfjs/pdf.min.mjs").then(function (m) { m.GlobalWorkerOptions.workerSrc = "vendor/pdfjs/pdf.worker.min.mjs"; return m; });
    pdfLib.catch(function () { pdfLib = null; });
    return pdfLib;
  }
  function openBook(p) {
    var ov = el("div", "book"); ov.setAttribute("role", "dialog"); ov.setAttribute("aria-modal", "true"); ov.setAttribute("aria-label", p.name);
    var bar = el("div", "book-bar"); bar.appendChild(el("b", "", p.name));
    var dl = el("a", "book-dl", tt("تحميل PDF", "Download PDF")); dl.href = p.pdf; dl.target = "_blank"; dl.rel = "noopener noreferrer";
    var x = el("button", "book-x", "×"); x.type = "button"; x.setAttribute("aria-label", tt("إغلاق", "Close"));
    bar.appendChild(dl); bar.appendChild(x); ov.appendChild(bar);
    var stage = el("div", "book-stage"), pageBox = el("div", "book-page"), cv = document.createElement("canvas"); pageBox.appendChild(cv); stage.appendChild(pageBox);
    var load = el("p", "book-load", tt("جارٍ فتح البروفايل...", "Opening the profile...")); stage.appendChild(load);
    var prev = el("button", "book-nav prev", EN ? "‹" : "›"), next = el("button", "book-nav next", EN ? "›" : "‹"); prev.type = next.type = "button";
    prev.setAttribute("aria-label", tt("الصفحة السابقة", "Previous page")); next.setAttribute("aria-label", tt("الصفحة التالية", "Next page"));
    stage.appendChild(prev); stage.appendChild(next); ov.appendChild(stage);
    var cnt = el("div", "book-cnt", ""); ov.appendChild(cnt);
    document.body.appendChild(ov); document.documentElement.classList.add("noscroll");
    var doc = null, pg = 1, busy = false, task = null;
    function close() { ov.remove(); document.documentElement.classList.remove("noscroll"); document.removeEventListener("keydown", key); if (task) try { task.destroy(); } catch (e) {} }
    function key(e) { if (e.key === "Escape") close(); else if (e.key === "ArrowLeft") go(EN ? -1 : 1); else if (e.key === "ArrowRight") go(EN ? 1 : -1); }
    document.addEventListener("keydown", key);
    x.addEventListener("click", close);
    // في العربي الصفحة التالية على الشمال زي الكتاب العربي
    prev.addEventListener("click", function () { go(-1); }); next.addEventListener("click", function () { go(1); });
    var sx = 0; stage.addEventListener("touchstart", function (e) { sx = e.touches[0].clientX; }, { passive: true });
    stage.addEventListener("touchend", function (e) { var d = e.changedTouches[0].clientX - sx; if (Math.abs(d) > 40) go((d > 0) === !EN ? 1 : -1); }, { passive: true });
    function render(n, dir) {
      busy = true;
      return doc.getPage(n).then(function (page) {
        var vw = stage.clientWidth - 24, vh = stage.clientHeight - 24, v1 = page.getViewport({ scale: 1 });
        var sc = Math.min(vw / v1.width, vh / v1.height), dpr = Math.min(window.devicePixelRatio || 1, 2.5), vp = page.getViewport({ scale: sc * dpr });
        var c2 = document.createElement("canvas"); c2.width = vp.width; c2.height = vp.height; c2.style.width = Math.round(vp.width / dpr) + "px"; c2.style.height = Math.round(vp.height / dpr) + "px";
        return page.render({ canvasContext: c2.getContext("2d"), viewport: vp }).promise.then(function () {
          pageBox.classList.remove("in-l", "in-r"); void pageBox.offsetWidth;
          pageBox.replaceChild(c2, pageBox.firstChild); if (dir) pageBox.classList.add(dir > 0 ? "in-l" : "in-r");
          pg = n; cnt.textContent = n + " / " + doc.numPages; prev.disabled = n <= 1; next.disabled = n >= doc.numPages; busy = false;
        });
      }).catch(function () { busy = false; });
    }
    function go(d) { if (!doc || busy) return; var n = pg + d; if (n < 1 || n > doc.numPages) return; render(n, d); }
    lib().then(function (L) {
      task = L.getDocument({ url: p.pdf, isEvalSupported: false, cMapUrl: "vendor/pdfjs/cmaps/", cMapPacked: true, standardFontDataUrl: "vendor/pdfjs/standard_fonts/" });
      return task.promise;
    }).then(function (d) { doc = d; load.remove(); return render(1, 0); })
      .catch(function () { load.textContent = tt("تعذر فتح البروفايل هنا. اضغط «تحميل PDF» لفتحه.", "Couldn't open the profile here. Tap «Download PDF» to open it."); });
    var rt; window.addEventListener("resize", function () { clearTimeout(rt); rt = setTimeout(function () { if (doc && document.body.contains(ov)) render(pg, 0); }, 250); });
  }
  window.ALF_PKGS = { isMkt: isMkt, isProf: isProf, renderPkgs: renderPkgs, profiles: profiles, profCard: profCard, clean: clean };
})();
