(function () {
  "use strict";
  var C = window.CONFIG || {}, U = (C.supabaseUrl || "").replace(/\/+$/, ""), K = C.supabaseKey || "", SK = "alf_c";
  var $app = document.getElementById("app"), sess = null, mode = "in";
  function h(t, a) { var e = document.createElement(t); a = a || {}; Object.keys(a).forEach(function (k) { if (k === "text") e.textContent = a[k]; else if (k === "onclick") e.addEventListener("click", a[k]); else if (a[k] != null) e.setAttribute(k, a[k]); }); for (var i = 2; i < arguments.length; i++) { var c = arguments[i]; if (c) e.appendChild(typeof c === "string" ? document.createTextNode(c) : c); } return e; }
  function clear(n) { while (n.firstChild) n.removeChild(n.firstChild); }
  function money(n) { return Number(n || 0).toLocaleString("ar-SA") + " ر.س"; }
  function load() { try { return JSON.parse(localStorage.getItem(SK) || "null"); } catch (e) { return null; } }
  function save() { try { if (sess) localStorage.setItem(SK, JSON.stringify(sess)); else localStorage.removeItem(SK); } catch (e) {} }
  // اسم المستخدم يتحول لبريد داخلي؛ البريد الحقيقي يُستخدم كما هو
  function toEmail(id) { id = String(id || "").trim().toLowerCase(); if (id.indexOf("@") > 0) return id; return "u." + id.replace(/[^a-z0-9_.-]/g, "") + "@alfayz-clients.com"; }
  function post(path, body, token) {
    return fetch(U + path, { method: "POST", headers: { apikey: K, Authorization: "Bearer " + (token || K), "Content-Type": "application/json" }, body: JSON.stringify(body) })
      .then(function (r) { return r.text().then(function (t) { var j = {}; try { j = JSON.parse(t); } catch (e) {} if (!r.ok) { var e2 = new Error(j.msg || j.error_description || j.message || "خطأ"); e2.status = r.status; e2.code = j.error_code || j.code; throw e2; } return j; }); });
  }
  function authErr(e) {
    var m = String(e.message || "");
    if (/Invalid login/i.test(m)) return "بيانات الدخول غير صحيحة.";
    if (/already registered|already exists/i.test(m)) return "هذا الاسم مسجّل من قبل. جرّب «دخول».";
    if (/at least|weak|short/i.test(m)) return "كلمة المرور قصيرة (6 أحرف على الأقل).";
    if (/invalid/i.test(m) && /email/i.test(m)) return "اسم المستخدم غير مقبول. استخدم بريداً إلكترونياً حقيقياً.";
    if (/confirm/i.test(m)) return "فعّل رابط التأكيد المرسل إلى بريدك ثم ادخل.";
    if (/rate|limit/i.test(m)) return "محاولات كثيرة، انتظر قليلاً.";
    return "تعذر إتمام العملية: " + m;
  }
  function setSess(j) { sess = { access: j.access_token, refresh: j.refresh_token }; save(); }
  function rpc(fn, body, retry) {
    return post("/rest/v1/rpc/" + fn, body || {}, sess && sess.access).catch(function (e) {
      if ((e.status === 401 || e.status === 403) && !retry && sess && sess.refresh) return post("/auth/v1/token?grant_type=refresh_token", { refresh_token: sess.refresh }).then(function (j) { setSess(j); return rpc(fn, body, true); }).catch(function () { sess = null; save(); throw e; });
      throw e;
    });
  }
  function head(sub) { return h("div", { class: "hd" }, h("img", { src: "assets/logo-mark.png", alt: "الفايز", width: 90, height: 66 }), h("h1", { text: "بوابة العملاء" }), h("p", { text: sub || "تابع مشروعك ودفعاتك" })); }
  function authView(msg) {
    clear($app); $app.appendChild(head());
    var id = h("input", { placeholder: "البريد الإلكتروني أو اسم المستخدم", dir: "ltr", autocomplete: "username", autocapitalize: "none", maxlength: 80 });
    var pw = h("input", { type: "password", placeholder: "كلمة المرور", dir: "ltr", autocomplete: mode === "in" ? "current-password" : "new-password", maxlength: 72 });
    var er = h("p", { class: "err", text: msg || "" }), go = h("button", { class: "btn", type: "button", text: mode === "in" ? "دخول" : "إنشاء حساب" });
    var tg = h("div", { class: "tg" }, h("button", { type: "button", class: mode === "in" ? "on" : "", text: "دخول", onclick: function () { mode = "in"; authView(); } }), h("button", { type: "button", class: mode === "up" ? "on" : "", text: "حساب جديد", onclick: function () { mode = "up"; authView(); } }));
    var box = h("div", { class: "cd box" }, tg, id, pw, mode === "up" ? h("p", { class: "mut", text: "اسم المستخدم حروف إنجليزية وأرقام. بعد التسجيل ستُدخل الكود السري الذي أرسلناه لك لربط مشروعك." }) : null, er, go);
    $app.appendChild(box);
    function run() {
      if (!id.value.trim() || pw.value.length < 6) { er.textContent = "اكتب البريد/اسم المستخدم وكلمة مرور (6 أحرف على الأقل)."; return; }
      er.textContent = ""; go.disabled = true;
      var em = toEmail(id.value), p = mode === "in" ? post("/auth/v1/token?grant_type=password", { email: em, password: pw.value }) : post("/auth/v1/signup", { email: em, password: pw.value });
      p.then(function (j) { if (!j.access_token) { authView("تم إنشاء الحساب. أكّد بريدك الإلكتروني من الرسالة ثم ادخل."); return; } setSess(j); home(); })
        .catch(function (e) { er.textContent = authErr(e); }).then(function () { go.disabled = false; });
    }
    go.addEventListener("click", run); pw.addEventListener("keydown", function (e) { if (e.key === "Enter") run(); });
  }
  function driveOk(u) { return /^https:\/\/(drive|docs)\.google\.com\//i.test(u || ""); }
  function projCard(p, i) {
    var ins = p.installments || [], paidN = ins.filter(function (x) { return x.paid; }).length, paid = ins.reduce(function (s, x) { return s + (x.paid ? Number(x.amount) || 0 : 0); }, 0), price = Number(p.price) || ins.reduce(function (s, x) { return s + (Number(x.amount) || 0); }, 0);
    var today = new Date().toISOString().slice(0, 10), pr = Math.max(0, Math.min(100, +p.progress || 0));
    var bar = h("div", { class: "prog" }, (function () { var b = h("i"); b.style.width = pr + "%"; return b; })());
    var c = h("div", { class: "cd pcard" }, h("h2", { text: p.name }), h("div", { class: "mut", text: [p.city, p.district].filter(Boolean).join("، ") }),
      h("div", { class: "stg" }, h("span", { text: p.stage ? "المرحلة: " + p.stage : "نسبة إنجاز المشروع" }), h("b", { text: pr + "%" })), bar,
      h("div", { class: "sum s3" }, h("div", { class: "cd" }, h("small", { text: "إجمالي المشروع" }), h("b", { text: money(price) })), h("div", { class: "cd" }, h("small", { text: "المدفوع" }), h("b", { class: "ok", text: money(paid) })), h("div", { class: "cd" }, h("small", { text: "المتبقي" }), h("b", { class: "warn", text: money(Math.max(0, price - paid)) }))),
      h("div", { class: "stg" }, h("b", { text: "الدفعات" }), h("span", { class: "mut", text: "سُدِّدت " + paidN + " من " + ins.length })));
    ins.forEach(function (x, k) {
      var late = !x.paid && x.due && x.due < today;
      c.appendChild(h("div", { class: "ins2 " + (x.paid ? "pd" : late ? "lt" : "") }, h("div", { class: "dt", text: x.paid ? "✓" : String(k + 1) }), h("div", { class: "tx" }, h("b", { text: x.title || "دفعة " + (k + 1) }), h("small", { text: x.paid ? "تم السداد" + (x.paidAt ? " · " + x.paidAt : "") : (x.due ? "الاستحقاق " + x.due : "") + (late ? " · متأخرة" : "") })), h("b", { text: money(x.amount) })));
    });
    if (driveOk(p.drive_url)) c.appendChild(h("a", { class: "drv", href: p.drive_url, target: "_blank", rel: "noopener noreferrer", text: "📁 صور وفيديوهات المشروع" }));
    c.style.animationDelay = i * 0.08 + "s"; return c;
  }
  function home(msg) {
    clear($app); $app.appendChild(head("أهلاً بك"));
    var holder = h("div", {}, h("p", { class: "mut", text: "جارٍ التحميل..." })); $app.appendChild(holder);
    var code = h("input", { placeholder: "كود المشروع", dir: "ltr", maxlength: 20, autocapitalize: "characters" }), er = h("p", { class: "err", text: msg || "" });
    var claimBtn = h("button", { class: "btn", type: "button", text: "ربط المشروع" });
    claimBtn.addEventListener("click", function () {
      er.className = "err"; if (code.value.trim().length < 6) { er.textContent = "اكتب الكود كاملاً."; return; }
      claimBtn.disabled = true;
      rpc("claim_project", { p_code: code.value }).then(function (ok) { if (ok === true) home("تم ربط المشروع ✓"); else er.textContent = "الكود غير صحيح أو مرتبط بحساب آخر."; }).catch(function () { er.textContent = "تعذر الربط الآن."; }).then(function () { claimBtn.disabled = false; });
    });
    rpc("my_projects").then(function (rows) {
      clear(holder);
      if (msg) holder.appendChild(h("p", { class: "okm", text: msg }));
      if (!rows.length) holder.appendChild(h("div", { class: "cd box" }, h("b", { text: "اربط مشروعك" }), h("p", { class: "mut", text: "أدخل الكود السري الذي وصلك من الفايز لتظهر لك تفاصيل مشروعك ودفعاتك." }), code, er, claimBtn));
      else { rows.forEach(function (p, i) { holder.appendChild(projCard(p, i)); }); holder.appendChild(h("details", { class: "cd box" }, h("summary", { text: "ربط مشروع آخر بكود" }), code, er, claimBtn)); }
      holder.appendChild(h("div", { class: "lo" }, h("button", { class: "lk", type: "button", text: "تسجيل الخروج", onclick: function () { sess = null; save(); authView(); } }), h("a", { class: "lk", href: "index.html", text: "موقع الفايز" })));
    }).catch(function (e) { if (e.status === 401 || e.status === 403 || !sess) { authView("انتهت الجلسة، ادخل من جديد."); } else { clear(holder); holder.appendChild(h("p", { class: "err", text: e.status === 404 ? "الخدمة غير مفعّلة بعد (يلزم تشغيل ملف SQL)." : "تعذر التحميل." })); } });
  }
  sess = load();
  if (sess) home(); else authView();
})();
