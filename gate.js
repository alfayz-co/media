(function () {
  "use strict";
  var $ = function (s) { return document.querySelector(s); };
  var loginBox = $("#loginBox"), tiles = $("#tiles"), msg = $("#loginMsg");
  // التاريخ الميلادي والهجري
  try {
    var d = new Date();
    $("#dateLine").textContent = new Intl.DateTimeFormat("ar-SA-u-ca-gregory", { weekday: "long", day: "numeric", month: "long" }).format(d) + " · " + new Intl.DateTimeFormat("ar-SA-u-ca-islamic-umalqura", { day: "numeric", month: "long", year: "numeric" }).format(d);
  } catch (e) {}
  if ("serviceWorker" in navigator) addEventListener("load", function () { navigator.serviceWorker.register("sw.js").catch(function () {}); });

  function show(on) { loginBox.hidden = on; tiles.hidden = !on; $("#hello").textContent = on ? "أهلاً بك" : "بوابة الفايز"; if (on) summary(); }
  // ملخص صغير على بطاقة المشاريع (يتجاهل الخطأ إن لم يُشغَّل ملف SQL بعد)
  function summary() {
    AUTH.api("/rest/v1/projects?select=price,installments").then(function (rows) {
      var late = 0, today = new Date().toISOString().slice(0, 10);
      rows.forEach(function (p) { (p.installments || []).forEach(function (i) { if (!i.paid && i.due && i.due < today) late++; }); });
      $("#pSub").textContent = rows.length + " مشروع" + (late ? " · " + late + " دفعة متأخرة" : "");
    }).catch(function () {});
  }
  function go() {
    msg.textContent = "جارٍ الدخول..."; $("#loginBtn").disabled = true;
    AUTH.login($("#email").value.trim(), $("#pass").value, $("#remember").checked)
      .then(function () { msg.textContent = ""; show(true); })
      .catch(function (e) { msg.textContent = e.message; })
      .then(function () { $("#loginBtn").disabled = false; });
  }
  $("#loginBtn").addEventListener("click", go);
  $("#pass").addEventListener("keydown", function (e) { if (e.key === "Enter") go(); });
  $("#logout").addEventListener("click", function () { AUTH.logout(); show(false); });
  AUTH.restore().then(function (ok) { show(ok); });
})();
