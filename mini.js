/* الشاشة المصغرة لصاحب الموقع
   - تطبيق الأندرويد: لما تخرج من التطبيق بتظهر نافذة صغيرة فوق أي تطبيق فيها نفس الصفحة (الكود الأصلي في android-native).
     هنا بس الإعدادات: تشغيل وإيقاف، وإذن «الظهور فوق التطبيقات» مرة واحدة.
   - الكمبيوتر (كروم أو إيدج): زرار 🗗 بيفتح نافذة صغيرة بتفضل فوق أي برنامج، فيها الصفحة اللي إنت فاتحها.
   - الآيفون: مش متاحة، أبل مش بتسمح لأي تطبيق يفضل فوق التطبيقات التانية. */
(function () {
  "use strict";
  if (window.top !== window) return; // جوه الشاشة المصغرة نفسها
  var Cap = window.Capacitor, NATIVE = !!(Cap && Cap.isNativePlatform && Cap.isNativePlatform());
  var F = null;
  if (NATIVE) { try { F = (Cap.Plugins && Cap.Plugins.Floating) || (Cap.registerPlugin && Cap.registerPlugin("Floating")); } catch (e) {} }
  var PIP = !NATIVE && "documentPictureInPicture" in window;
  if (!NATIVE && !PIP) return;
  function el(t, c, x) { var e = document.createElement(t); if (c) e.className = c; if (x != null) e.textContent = x; return e; }

  // ---------- الكمبيوتر ----------
  var pipWin = null;
  function openPip() {
    if (pipWin && !pipWin.closed) { pipWin.focus(); return; }
    window.documentPictureInPicture.requestWindow({ width: 380, height: 640 }).then(function (w) {
      pipWin = w; var d = w.document;
      d.title = "الفايز — شاشة مصغرة";
      d.documentElement.style.cssText = "height:100%;background:#0d0c0b"; d.body.style.cssText = "margin:0;height:100%;background:#0d0c0b";
      var f = d.createElement("iframe"); f.src = location.href; f.style.cssText = "border:0;width:100%;height:100%;display:block"; f.setAttribute("allow", "clipboard-write");
      d.body.appendChild(f);
    }).catch(function () { alert("المتصفح ده مش بيسمح بالشاشة المصغرة. استخدم كروم أو إيدج على الكمبيوتر."); });
  }

  // ---------- الأندرويد ----------
  function call(m, a) { return F && F[m] ? Promise.resolve(F[m](a || {})) : Promise.reject(new Error("old")); }
  function settings() {
    var bg = el("div", "mw-bg"), s = el("div", "mw-sheet"); s.setAttribute("role", "dialog");
    function close() { bg.remove(); s.remove(); document.removeEventListener("visibilitychange", vis); }
    bg.addEventListener("click", close);
    s.appendChild(el("h3", "", "🗗 الشاشة المصغرة"));
    var body = el("div", "mw-body"); s.appendChild(body);
    var x = el("button", "btn ghost block", "تمام"); x.type = "button"; x.addEventListener("click", close); s.appendChild(x);
    document.body.appendChild(bg); document.body.appendChild(s);
    function draw(st) {
      body.textContent = "";
      if (!st) { body.appendChild(el("p", "mw-p", "النسخة دي من التطبيق قديمة ومافيهاش الشاشة المصغرة. نزّل آخر نسخة أندرويد من صفحة التحميل.")); return; }
      body.appendChild(el("p", "mw-p", "لما تخرج من التطبيق (زرار الهوم أو تسحب لفوق) بتظهر شاشة صغيرة فوق أي تطبيق تاني فيها نفس الصفحة اللي كنت فاتحها. تسحبها من فوق، وتكبّرها من الركن اللي تحت، و— بيصغّرها لدايرة، و⤢ يرجّعك للتطبيق."));
      var row = el("label", "mw-row"), cb = el("input"); cb.type = "checkbox"; cb.checked = !!st.auto;
      row.appendChild(el("span", "", "تظهر لوحدها لما أخرج من التطبيق")); row.appendChild(cb); body.appendChild(row);
      cb.addEventListener("change", function () { call("setAuto", { on: cb.checked }).then(draw).catch(function () {}); });
      if (!st.granted) {
        body.appendChild(el("p", "mw-warn", "محتاجة إذن «الظهور فوق التطبيقات» مرة واحدة بس من إعدادات الموبايل. اضغط الزرار، فعّل الإذن للفايز، وارجع هنا."));
        var g = el("button", "btn block", "افتح الإعدادات"); g.type = "button"; body.appendChild(g);
        g.addEventListener("click", function () { call("requestPermission").catch(function () {}); });
      } else {
        body.appendChild(el("p", "mw-ok", "✓ الإذن متفعّل"));
        var o = el("button", "btn block", "افتحها دلوقتي"); o.type = "button"; body.appendChild(o);
        o.addEventListener("click", function () { close(); call("openNow", { url: location.href }).catch(function () {}); });
      }
    }
    function vis() { if (!document.hidden) call("status").then(draw).catch(function () { draw(null); }); }
    document.addEventListener("visibilitychange", vis);
    call("status").then(draw).catch(function () { draw(null); });
  }

  // ---------- الزرار ----------
  function addBtn() {
    if (document.querySelector(".mw-btn")) return true;
    var host = document.querySelector(".fxbar") || document.querySelector(".g-foot");
    if (!host) return false;
    var b = el("button", "mw-btn", "🗗"); b.type = "button";
    b.title = NATIVE ? "الشاشة المصغرة" : "افتح شاشة مصغرة فوق أي برنامج"; b.setAttribute("aria-label", "الشاشة المصغرة");
    b.addEventListener("click", function (e) { e.preventDefault(); e.stopPropagation(); if (NATIVE) settings(); else openPip(); });
    if (host.classList.contains("g-foot")) { b.textContent = "🗗 الشاشة المصغرة"; b.className = "linkbtn mw-btn mw-g"; }
    host.appendChild(b);
    return true;
  }
  var n = 0; (function tryAdd() { if (!addBtn() && n++ < 20) setTimeout(tryAdd, 300); })();
})();
