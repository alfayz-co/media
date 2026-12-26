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

  var OWNER = "kemo.alfayz@gmail.com";
  // العدّادات على بطاقتي المحادثات والزوار (تتجاهل الخطأ إن لم يُشغَّل ملف SQL)
  function live() {
    Promise.all([
      AUTH.api("/rest/v1/chat_threads?select=unread").catch(function () { return []; }),
      AUTH.api("/rest/v1/orders?select=id&status=eq.new").catch(function () { return []; })
    ]).then(function (r) {
      var n = r[0].reduce(function (s, x) { return s + (x.unread || 0); }, 0), o = r[1].length, b = $("#cBdg"); b.hidden = !(n + o); b.textContent = n + o;
      var t = []; if (n) t.push(n + " رسالة"); if (o) t.push(o + (o === 1 ? " طلب جديد" : " طلبات جديدة"));
      $("#cSub").textContent = t.length ? t.join(" · ") : r[0].length + " محادثة";
    });
    AUTH.api("/rest/v1/visits?select=last_seen&last_seen=gte." + new Date(Date.now() - 120000).toISOString()).then(function (r) { $("#vSub").textContent = r.length ? r.length + " في الموقع الآن" : "لا أحد في الموقع الآن"; }).catch(function () {});
  }
  function show(on) { loginBox.hidden = on; tiles.hidden = !on; $("#hello").textContent = on ? "أهلاً بك" : "بوابة الفايز"; if (on) { summary(); live(); } }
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
      .then(function (u) { if (u && u.email && u.email.toLowerCase() !== OWNER) { AUTH.logout(); throw new Error("هذه البوابة لصاحب الشركة فقط. العملاء يدخلون من بوابة العملاء."); } msg.textContent = ""; show(true); })
      .catch(function (e) { msg.textContent = e.message; })
      .then(function () { $("#loginBtn").disabled = false; });
  }
  $("#loginBtn").addEventListener("click", go);
  $("#pass").addEventListener("keydown", function (e) { if (e.key === "Enter") go(); });
  $("#logout").addEventListener("click", function () { AUTH.logout(); show(false); });
  AUTH.restore().then(function (ok) { show(ok); });
})();
