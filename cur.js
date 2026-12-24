/* العملة حسب دولة الزائر: يسأله أول مرة «أنت من أي دولة؟» ويحفظ اختياره.
   الأسعار محفوظة بالريال، والتحويل بسعر صرف يتسحب أوتوماتيك مرة في اليوم من خدمة مجانية (ولو وقعت يستخدم آخر سعر). */
(function () {
  "use strict";
  var EN = window.ALF_LANG === "en";
  function ls(k, v) { try { if (v === undefined) return localStorage.getItem(k); localStorage.setItem(k, v); } catch (e) {} return null; }
  var CUR = {
    SAR: { ar: "ر.س", en: "SAR", flag: "🇸🇦", country: ["السعودية", "Saudi Arabia"] },
    EGP: { ar: "ج.م", en: "EGP", flag: "🇪🇬", country: ["مصر", "Egypt"] },
    USD: { ar: "$", en: "$", flag: "🇺🇸", country: ["أمريكا", "USA"] }
  };
  var CHOICES = [["sa", "SAR"], ["eg", "EGP"], ["us", "USD"], ["other", "USD"]];
  // سعر احتياطي لو أول زيارة والخدمتين واقعين (الريال مربوط بالدولار 3.75)
  var FALLBACK = { USD: 1 / 3.75, EGP: 13.2 };
  var rates = { SAR: 1, USD: FALLBACK.USD, EGP: FALLBACK.EGP };
  try { var c0 = JSON.parse(ls("alf_rates") || "null"); if (c0 && c0.r && c0.r.EGP > 0 && c0.r.USD > 0) { rates.EGP = c0.r.EGP; rates.USD = c0.r.USD; } } catch (e) {}
  var country = ls("alf_country") || "", code = "SAR";
  CHOICES.forEach(function (c) { if (c[0] === country) code = c[1]; });
  var subs = [];
  function emit() { subs.forEach(function (f) { try { f(code); } catch (e) {} }); }

  function okNum(x) { return typeof x === "number" && isFinite(x) && x > 0; }
  function save(r, src) { rates.EGP = r.EGP; rates.USD = r.USD; ls("alf_rates", JSON.stringify({ d: new Date().toISOString().slice(0, 10), r: { EGP: r.EGP, USD: r.USD }, s: src })); emit(); }
  function fetchJ(u) { return fetch(u, { cache: "no-store" }).then(function (r) { if (!r.ok) throw new Error(r.status); return r.json(); }); }
  function refresh() {
    var cached = null; try { cached = JSON.parse(ls("alf_rates") || "null"); } catch (e) {}
    if (cached && cached.d === new Date().toISOString().slice(0, 10)) return;
    fetchJ("https://open.er-api.com/v6/latest/SAR").then(function (j) {
      var r = j && j.rates; if (!r || !okNum(r.EGP) || !okNum(r.USD)) throw new Error("bad");
      save({ EGP: r.EGP, USD: r.USD }, "er");
    }).catch(function () {
      return fetchJ("https://cdn.jsdelivr.net/npm/@fawazahmed0/currency-api@latest/v1/currencies/sar.json").then(function (j) {
        var r = j && j.sar; if (!r || !okNum(r.egp) || !okNum(r.usd)) throw new Error("bad");
        save({ EGP: r.egp, USD: r.usd }, "fx");
      });
    }).catch(function () {});
  }
  // تقريب لرقم سهل: 9,487 → 9,500
  function nice(v, c) {
    if (c === "SAR") return Math.round(v / 10) * 10;
    var step = v < 100 ? 1 : v < 1000 ? 5 : v < 10000 ? 50 : 100;
    return Math.max(step, Math.round(v / step) * step);
  }
  function amount(sar) { return code === "SAR" ? Math.round(sar) : nice(sar * rates[code], code); }
  function fmt(sar) { return fmtN(amount(sar)); }
  // رقم بالعملة المحلية جاهز (بعد التحويل)، يتقرب ويتكتب
  function fmtN(v, raw) {
    var n = (raw ? Math.round(v) : code === "SAR" ? Math.round(v) : nice(v, code)).toLocaleString("en-US"), u = CUR[code];
    if (code === "USD") return "$" + n;
    return n + " " + (EN ? u.en : u.ar);
  }
  function unit() { return EN ? CUR[code].en : CUR[code].ar; }

  // ---- نافذة «أنت من أي دولة؟» ----
  var sheet = null;
  function ask(force) {
    if (sheet) return;
    sheet = document.createElement("div"); sheet.className = "cur-sheet"; sheet.setAttribute("role", "dialog"); sheet.setAttribute("aria-modal", "true");
    var card = document.createElement("div"); card.className = "cur-card";
    var h = document.createElement("h3"); h.textContent = EN ? "Where are you from?" : "أنت من أي دولة؟";
    var p = document.createElement("p"); p.textContent = EN ? "So we show you prices in your currency." : "عشان نعرض لك الأسعار بعملة بلدك.";
    card.appendChild(h); card.appendChild(p);
    var g = document.createElement("div"); g.className = "cur-opts";
    var lab = { sa: ["🇸🇦", "السعودية", "Saudi Arabia", "ريال سعودي", "Saudi riyal"], eg: ["🇪🇬", "مصر", "Egypt", "جنيه مصري", "Egyptian pound"], us: ["🇺🇸", "أمريكا", "USA", "دولار", "US dollar"], other: ["🌍", "دولة أخرى", "Other country", "دولار", "US dollar"] };
    CHOICES.forEach(function (c) {
      var b = document.createElement("button"); b.type = "button"; b.className = "cur-opt" + (country === c[0] ? " on" : "");
      var L = lab[c[0]], f = document.createElement("span"); f.className = "fl"; f.textContent = L[0];
      var t = document.createElement("b"); t.textContent = EN ? L[2] : L[1];
      var s = document.createElement("small"); s.textContent = EN ? L[4] : L[3];
      b.appendChild(f); b.appendChild(t); b.appendChild(s);
      b.addEventListener("click", function () { country = c[0]; code = c[1]; ls("alf_country", country); close(); paintBtn(); emit(); });
      g.appendChild(b);
    });
    card.appendChild(g);
    if (force) { var x = document.createElement("button"); x.type = "button"; x.className = "cur-x"; x.setAttribute("aria-label", EN ? "Close" : "إغلاق"); x.textContent = "×"; x.addEventListener("click", close); card.appendChild(x); }
    sheet.appendChild(card); document.body.appendChild(sheet);
    if (force) sheet.addEventListener("click", function (e) { if (e.target === sheet) close(); });
    function close() { if (sheet) { sheet.remove(); sheet = null; } }
  }
  var btn = null;
  function paintBtn() { if (btn) { btn.textContent = CUR[code].flag + " " + (EN ? CUR[code].en : CUR[code].ar); btn.setAttribute("aria-label", EN ? "Change currency" : "تغيير العملة"); } }
  function addBtn() {
    var top = document.querySelector(".top"); if (!top || top.querySelector(".cur-sw")) return;
    btn = document.createElement("button"); btn.type = "button"; btn.className = "cur-sw"; paintBtn();
    btn.addEventListener("click", function () { ask(true); });
    var burger = top.querySelector(".burger"); top.insertBefore(btn, burger || null);
  }
  function start() { addBtn(); refresh(); if (!country) setTimeout(function () { ask(false); }, 700); }
  window.ALF_CUR = { fmt: fmt, fmtN: fmtN, round: function (v) { return nice(v, code); }, amount: amount, unit: unit, code: function () { return code; }, on: function (f) { subs.push(f); }, ask: function () { ask(true); } };
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", start); else start();
})();
