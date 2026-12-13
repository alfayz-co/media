/* أي شعار: ضغطة مطوّلة تفتح البوابة + شريط شعار ثابت داخل التطبيقات + حركة الشعار المختارة */
(function () {
  "use strict";
  var de = document.documentElement, FXS = ["float", "pulse", "glow", "flip", "swing", "bounce", "shine", "rec", "zoom", "none"];
  try { var f = localStorage.getItem("alf_fx"); if (f && FXS.indexOf(f) > -1) de.dataset.fx = f; } catch (e) {}
  var onGate = /gate\.html$/.test(location.pathname);
  function press(el) {
    if (el.__lp) return; el.__lp = 1;
    var t = null, fired = false, sx = 0, sy = 0;
    function cancel() { clearTimeout(t); t = null; }
    el.addEventListener("pointerdown", function (e) {
      fired = false; sx = e.clientX; sy = e.clientY; cancel();
      t = setTimeout(function () { fired = true; if (navigator.vibrate) try { navigator.vibrate(30); } catch (x) {} if (!onGate) location.href = "gate.html"; }, 700);
    });
    el.addEventListener("pointermove", function (e) { if (t && (Math.abs(e.clientX - sx) > 10 || Math.abs(e.clientY - sy) > 10)) cancel(); });
    ["pointerup", "pointercancel", "pointerleave"].forEach(function (n) { el.addEventListener(n, cancel); });
    el.addEventListener("contextmenu", function (e) { e.preventDefault(); });
    el.addEventListener("click", function (e) { if (fired) { e.preventDefault(); e.stopImmediatePropagation(); fired = false; } }, true);
  }
  function scan() {
    [].forEach.call(document.querySelectorAll('img[src*="logo"], .brand, .mark, .g-logo'), function (n) {
      if (n.tagName === "IMG") n.classList.add("fx");
      press(n);
    });
  }
  function bar() {
    var b = document.body;
    if (!b || !/\b(pj|is|adm)\b/.test(b.className) || document.querySelector(".fxbar")) return;
    var d = document.createElement("div"); d.className = "fxbar";
    var i = document.createElement("img"); i.src = "assets/logo-mark.png"; i.alt = "الفايز"; i.width = 40; i.height = 29;
    var s = document.createElement("span"); s.textContent = "الفايز";
    d.appendChild(i); d.appendChild(s); b.insertBefore(d, b.firstChild);
  }
  function init() { bar(); scan(); }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", init); else init();
  // عناصر تُرسم لاحقاً (صفحات التطبيق)
  window.addEventListener("load", scan);
  setTimeout(scan, 1200);
})();
