/* جلسة الدخول المشتركة (البوابة والمشاريع ولوحة التحكم). نفس مفتاح التخزين alf_s المستخدم في admin.js */
(function () {
  "use strict";
  var C = window.CONFIG || {}, URL_ = (C.supabaseUrl || "").replace(/\/+$/, ""), KEY = C.supabaseKey || "";
  var sess = null;
  function load() { try { var v = localStorage.getItem("alf_s") || sessionStorage.getItem("alf_s"); return v ? JSON.parse(v) : null; } catch (e) { return null; } }
  function save(remember) { try { var v = JSON.stringify(sess); sessionStorage.setItem("alf_s", v); if (remember) localStorage.setItem("alf_s", v); else localStorage.removeItem("alf_s"); } catch (e) {} }
  function clear() { sess = null; try { sessionStorage.removeItem("alf_s"); localStorage.removeItem("alf_s"); } catch (e) {} }
  function tok(grant, body) {
    return fetch(URL_ + "/auth/v1/token?grant_type=" + grant, { method: "POST", headers: { apikey: KEY, "Content-Type": "application/json" }, body: JSON.stringify(body) })
      .then(function (r) { return r.json().then(function (j) { if (!r.ok || !j.access_token) throw new Error(r.status === 400 ? "اسم المستخدم أو كلمة المرور غير صحيحة." : "تعذر تسجيل الدخول."); return j; }); });
  }
  function login(email, pass, remember) {
    return tok("password", { email: email, password: pass }).then(function (j) { sess = { access: j.access_token, refresh: j.refresh_token }; save(remember); restoring = Promise.resolve(true); try { document.dispatchEvent(new Event("alf-login")); } catch (e) {} return j.user; });
  }
  function refresh() {
    if (!sess || !sess.refresh) return Promise.reject(new Error("انتهت الجلسة."));
    var remembered = !!localStorage.getItem("alf_s");
    return tok("refresh_token", { refresh_token: sess.refresh }).then(function (j) { sess = { access: j.access_token, refresh: j.refresh_token }; save(remembered); });
  }
  // يرجع true إن كانت هناك جلسة صالحة
  var restoring = null;
  function restore() {
    sess = load(); if (!sess) return (restoring = Promise.resolve(false));
    return (restoring = api("/auth/v1/user").then(function () { return true; }).catch(function () { clear(); return false; }));
  }
  // لسكربتات مشتركة (زي الإشعارات): تستنى استعادة الجلسة اللي الصفحة عملتها بدل ما تعمل طلب تاني
  function ready() { return restoring || restore(); }
  function api(path, opt, retry) {
    opt = opt || {};
    if (!sess) return Promise.reject(new Error("سجّل الدخول أولاً."));
    var h = { apikey: KEY, Authorization: "Bearer " + sess.access };
    if (opt.json !== undefined) { h["Content-Type"] = "application/json"; h.Prefer = opt.prefer || "return=representation"; }
    if (opt.type) h["Content-Type"] = opt.type;
    if (opt.upsert) h["x-upsert"] = "true";
    return fetch(URL_ + path, { method: opt.method || "GET", headers: h, body: opt.json !== undefined ? JSON.stringify(opt.json) : opt.body }).then(function (r) {
      if ((r.status === 401 || (r.status === 400 && path.indexOf("/storage/") === 0)) && !retry && sess.refresh) return refresh().then(function () { return api(path, opt, true); });
      if (r.status === 401 || r.status === 403) { var e = new Error("لا تملك صلاحية. سجّل الدخول من جديد."); e.status = r.status; throw e; }
      if (!r.ok) { var e2 = new Error(r.status === 404 ? "الجدول غير موجود. شغّل ملف supabase-projects.sql في Supabase." : "حدث خطأ (" + r.status + "). حاول مرة أخرى."); e2.status = r.status; throw e2; }
      return r.status === 204 ? [] : r.text().then(function (t) { try { return JSON.parse(t); } catch (e) { return t; } });
    });
  }
  // ملفات خاصة (bucket اسمه private): رفع وروابط موقّعة مؤقتة
  function upload(path, blob) { return api("/storage/v1/object/private/" + path, { method: "POST", body: blob, type: blob.type || "application/octet-stream", upsert: true }); }
  var urlCache = {};
  function signed(path) {
    if (!path) return Promise.resolve("");
    var c = urlCache[path]; if (c && c.t > Date.now()) return Promise.resolve(c.u);
    return api("/storage/v1/object/sign/private/" + path, { method: "POST", json: { expiresIn: 3600 } }).then(function (j) {
      var u = URL_ + "/storage/v1" + j.signedURL; urlCache[path] = { u: u, t: Date.now() + 3000 * 1000 }; return u;
    }).catch(function () { return ""; });
  }
  function removeFile(path) { return api("/storage/v1/object/private/" + path, { method: "DELETE" }).catch(function () {}); }
  function logout() { clear(); restoring = Promise.resolve(false); }
  // ----- استعادة كلمة المرور -----
  function recover(email) {
    return fetch(URL_ + "/auth/v1/recover?redirect_to=" + encodeURIComponent(location.origin + location.pathname), { method: "POST", headers: { apikey: KEY, "Content-Type": "application/json" }, body: JSON.stringify({ email: email }) })
      .then(function (r) { if (!r.ok) throw new Error("تعذر إرسال الرابط. تأكد من البريد وحاول لاحقاً."); });
  }
  function setPassword(token, pass) {
    return fetch(URL_ + "/auth/v1/user", { method: "PUT", headers: { apikey: KEY, Authorization: "Bearer " + token, "Content-Type": "application/json" }, body: JSON.stringify({ password: pass }) })
      .then(function (r) { if (!r.ok) throw new Error("تعذر تغيير كلمة المرور. اطلب رابطاً جديداً."); });
  }
  function el(t, c, x) { var e = document.createElement(t); if (c) e.className = c; if (x != null) e.textContent = x; return e; }
  // يقرأ رمز الاستعادة من رابط الصفحة ويعرض نافذة كلمة مرور جديدة
  function handleRecovery() {
    var h = location.hash.replace(/^#/, ""); if (!h) return false;
    var p = new URLSearchParams(h), type = p.get("type"), t = p.get("access_token"), err = p.get("error_description") || p.get("error");
    if (!(type === "recovery" && t) && !err) return false;
    history.replaceState(null, "", location.pathname + location.search);
    var ov = el("div", "auth-ov"), box = el("div", "auth-box"); ov.appendChild(box);
    box.appendChild(el("h2", "", "كلمة مرور جديدة"));
    if (!t) { box.appendChild(el("p", "msg", "انتهت صلاحية الرابط أو استُخدم من قبل. اطلب رابطاً جديداً من زر \"نسيت كلمة المرور\".")); var cl = el("button", "btn", "إغلاق"); cl.type = "button"; cl.onclick = function () { ov.remove(); }; box.appendChild(cl); document.body.appendChild(ov); return true; }
    var a = el("input"); a.type = "password"; a.placeholder = "كلمة المرور الجديدة (8 أحرف على الأقل)"; a.autocomplete = "new-password"; a.dir = "ltr";
    var b = el("input"); b.type = "password"; b.placeholder = "أعد كتابتها"; b.autocomplete = "new-password"; b.dir = "ltr";
    var go = el("button", "btn", "حفظ كلمة المرور"); go.type = "button"; var m = el("p", "msg"); m.setAttribute("role", "status");
    go.onclick = function () {
      if (a.value.length < 8) { m.textContent = "كلمة المرور أقل من 8 أحرف."; return; }
      if (a.value !== b.value) { m.textContent = "الكلمتان غير متطابقتين."; return; }
      go.disabled = true; m.textContent = "جارٍ الحفظ...";
      setPassword(t, a.value).then(function () { m.textContent = "تم تغيير كلمة المرور. سجّل الدخول بها الآن."; clear(); setTimeout(function () { ov.remove(); location.reload(); }, 1400); })
        .catch(function (e) { go.disabled = false; m.textContent = e.message; });
    };
    [a, b, go, m].forEach(function (x) { box.appendChild(x); }); document.body.appendChild(ov); a.focus(); return true;
  }
  // رابط "نسيت كلمة المرور؟" يُضاف تلقائياً تحت أي نموذج دخول فيه الحقل #email
  function addForgot(host, emailInput, msg) {
    var l = el("button", "linkbtn", "نسيت كلمة المرور؟"); l.type = "button";
    l.onclick = function () {
      var e = (emailInput.value || "").trim(); if (!e) { msg.textContent = "اكتب بريدك أولاً ثم اضغط نسيت كلمة المرور."; return; }
      msg.textContent = "جارٍ الإرسال..."; recover(e).then(function () { msg.textContent = "إن كان البريد مسجلاً سيصلك رابط الاستعادة. افتحه من نفس الجوال أو الكمبيوتر."; }).catch(function (x) { msg.textContent = x.message; });
    };
    host.appendChild(l);
  }
  window.AUTH = { login: login, restore: restore, ready: ready, api: api, upload: upload, signed: signed, removeFile: removeFile, logout: logout, recover: recover, handleRecovery: handleRecovery, addForgot: addForgot, URL: URL_ };
  document.addEventListener("DOMContentLoaded", function () {
    handleRecovery();
    var lb = document.getElementById("loginBox"), em = document.getElementById("email"), lm = document.getElementById("loginMsg");
    if (lb && em && lm && lb.id === "loginBox") addForgot(lb, em, lm);
  });
})();
