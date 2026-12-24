/* محادثة مباشرة مع الفريق داخل نافذة المساعد */
(function () {
  "use strict";
  var C = window.CONFIG || {}, U = (C.supabaseUrl || "").replace(/\/+$/, ""), K = C.supabaseKey || "";
  var chat = document.getElementById("chat"); if (!chat || !U || !K) return;
  var head = chat.querySelector("header"), msgs = document.getElementById("msgs"), quick = document.getElementById("quick"), form = document.getElementById("chatForm");
  function el(t, c, x) { var e = document.createElement(t); if (c) e.className = c; if (x != null) e.textContent = x; return e; }
  function ls(k, v) { try { if (v === undefined) return localStorage.getItem(k); if (v === null) localStorage.removeItem(k); else localStorage.setItem(k, v); } catch (e) {} return null; }
  function rid(n) { var a = new Uint8Array(n); crypto.getRandomValues(a); return Array.prototype.map.call(a, function (b) { return ("0" + b.toString(16)).slice(-2); }).join(""); }
  function rpc(fn, body) {
    return fetch(U + "/rest/v1/rpc/" + fn, { method: "POST", headers: { apikey: K, Authorization: "Bearer " + K, "Content-Type": "application/json" }, body: JSON.stringify(body) })
      .then(function (r) { if (!r.ok) throw new Error(r.status); return r.json(); });
  }
  var pending = "", pOrder = null;
  // تسجيل الطلب (باقة أو خدمة) في «المحادثات والطلبات» عند صاحب الموقع، مربوط بالمحادثة
  function submitOrder() {
    var o = pOrder; pOrder = null; if (!o || !tid || !sec) return;
    rpc("order_submit", { p_tid: tid, p_secret: sec, p_name: "", p_phone: "", p_kind: o.kind || "service", p_title: o.title || "", p_lines: o.lines || "", p_price: o.price == null ? null : o.price, p_currency: o.currency || "SAR", p_months: o.months || 1, p_data: o.data || {} }).catch(function () {});
  }
  var tid = ls("alf_tid"), sec = ls("alf_ts"), after = +(ls("alf_after") || 0), timer = null, on = false;
  var box = el("div", "live"); box.hidden = true;
  var list = el("div", "msgs live-list"), lform = el("form", "live-form"), lin = el("input"), lbtn = el("button", "btn small", "إرسال");
  lin.maxLength = 1000; lin.placeholder = "اكتب رسالتك..."; lin.autocomplete = "off"; lbtn.type = "submit"; lform.appendChild(lin); lform.appendChild(lbtn);
  var intro = el("form", "live-intro"), nm = el("input"), ph = el("input"), go = el("button", "btn small", "ابدأ المحادثة");
  nm.placeholder = "اسمك"; nm.maxLength = 60; nm.autocomplete = "name"; ph.placeholder = "رقم جوالك"; ph.maxLength = 20; ph.type = "tel"; ph.dir = "ltr"; ph.inputMode = "tel"; go.type = "submit";
  intro.appendChild(el("p", "", "سجّل اسمك ورقم جوالك، وطلبك يوصل لنا على طول وهنتواصل معاك خلال دقائق."));
  var pend = el("p", "live-pend", ""); pend.hidden = true; intro.appendChild(pend); // ملخص الطلب (زي الباقة اللي اختارها) قبل ما يبعت
  intro.appendChild(nm); intro.appendChild(ph);
  var backB = el("button", "live-back", "→ رجوع للمساعد"); backB.type = "button";
  var ibtns = el("div", "live-ibtns"); ibtns.appendChild(go); ibtns.appendChild(backB); intro.appendChild(ibtns);
  backB.addEventListener("click", function () { pending = ""; pOrder = null; pend.hidden = true; note.textContent = ""; setMode(false); });
  var note = el("p", "live-note", ""); box.appendChild(intro); box.appendChild(list); box.appendChild(note); box.appendChild(lform);
  chat.insertBefore(box, form);
  var tog = el("button", "live-tog", "💬 تحدث مع موظف"); tog.type = "button"; head.insertBefore(tog, head.querySelector("button"));

  function setMode(live) {
    on = live; box.hidden = !live; msgs.hidden = live; quick.hidden = live; form.hidden = live;
    tog.textContent = live ? "🤖 المساعد" : "💬 تحدث مع موظف";
    head.querySelector("b").textContent = live ? "محادثة مباشرة" : "المساعد";
    clearInterval(timer);
    if (live) { var has = !!(tid && sec); intro.hidden = has; list.hidden = !has; lform.hidden = !has; if (has) { poll(); timer = setInterval(poll, 4000); lin.focus(); } else nm.focus(); }
  }
  function add(m) {
    if (m.id <= after) return; after = m.id; ls("alf_after", String(after));
    list.appendChild(el("div", "m " + (m.sender === "v" ? "me" : "bot"), m.sender === "v" ? String(m.body || "").replace(/^\(من المساعد\) /, "") : m.body)); list.scrollTop = list.scrollHeight;
  }
  function poll() {
    if (!tid || chat.hidden) return Promise.resolve();
    return rpc("chat_poll", { p_tid: tid, p_secret: sec, p_after: after }).then(function (rows) { rows.forEach(add); }).catch(function () {});
  }
  function send(text, name, phone) {
    note.textContent = "";
    return rpc("chat_send", { p_tid: tid, p_secret: sec, p_name: name || ls("alf_tn") || "", p_phone: phone || ls("alf_tp") || "", p_body: text })
      .then(function () { submitOrder(); return Promise.resolve(poll()).catch(function () {}).then(function () { return true; }); }).catch(function () { note.textContent = "تعذر الإرسال، حاول بعد قليل أو تواصل واتساب."; return false; });
  }
  intro.addEventListener("submit", function (e) {
    e.preventDefault(); if (!nm.value.trim()) { nm.focus(); return; }
    var dg = ph.value.replace(/[^\d]/g, "");
    if (dg.length < 9 || dg.length > 15) { note.textContent = "اكتب رقم جوال صحيح عشان نقدر نتواصل معك."; ph.focus(); return; }
    note.textContent = "";
    tid = rid(14); sec = rid(16); ls("alf_tid", tid); ls("alf_ts", sec); ls("alf_tn", nm.value.trim()); ls("alf_tp", ph.value.trim()); after = 0; ls("alf_after", "0");
    intro.hidden = true; list.hidden = false; lform.hidden = false; list.textContent = "";
    list.appendChild(el("div", "m bot", "أهلاً " + nm.value.trim() + " 👋 وصل طلبك، وهنتواصل معاك خلال دقائق. تقدر تكتب أي تفاصيل زيادة هنا."));
    try { sessionStorage.setItem("alf_ack", "1"); } catch (e) {}
    // أول رسالة توصل لصاحب الموقع على طول (ومعاها إشعار)، فيها سؤال الزائر لو جاي من المساعد
    if (pending) { try { sessionStorage.setItem("alf_lastp", pending); } catch (e) {} }
    send(pending ? "(من المساعد) " + pending : "أبغى أتكلم مع الدعم الفني"); pending = "";
    timer = setInterval(poll, 4000); lin.focus();
  });
  // رد تلقائي مرة واحدة في الزيارة: إن الطلب وصل وهنتواصل خلال دقائق (مش بيتحفظ كرسالة من الفريق)
  function ack(force) {
    var done = false; try { done = sessionStorage.getItem("alf_ack") === "1"; } catch (e) {}
    if (done && !force) return;
    try { sessionStorage.setItem("alf_ack", "1"); } catch (e) {}
    var nmv = ls("alf_tn") || "";
    list.appendChild(el("div", "m bot", "وصل طلبك ✅ " + (nmv ? "يا " + nmv + "، " : "") + "هنتواصل معاك خلال دقائق.")); list.scrollTop = list.scrollHeight;
  }
  lform.addEventListener("submit", function (e) { e.preventDefault(); var v = lin.value.trim(); if (!v) return; lin.value = ""; send(v).then(function (ok) { if (ok) ack(false); }); });
  tog.addEventListener("click", function () { setMode(!on); });
  // المساعد الآلي بيحوّل هنا: «تحدث مع الدعم الفني»
  window.ALF_LIVE = { open: function (q, order) {
    pending = String(q || "").slice(0, 500); pOrder = order && typeof order === "object" ? order : null;
    pend.textContent = /\n/.test(pending) ? pending : ""; pend.hidden = !pend.textContent;
    setMode(true);
    if (tid && sec && pending) {
      // نفس الطلب مايتبعتش مرتين ورا بعض (لو داس على الزرار تاني)
      var last = ""; try { last = sessionStorage.getItem("alf_lastp") || ""; } catch (e) {}
      if (last !== pending) { try { sessionStorage.setItem("alf_lastp", pending); } catch (e) {} send("(من المساعد) " + pending).then(function (ok) { if (ok) ack(true); else try { sessionStorage.removeItem("alf_lastp"); } catch (e) {} }); }
      else ack(false);
      pending = "";
    }
  } };
  document.getElementById("chatClose").addEventListener("click", function () { clearInterval(timer); on = on; });
  document.getElementById("chatFab").addEventListener("click", function () { if (on) { poll(); clearInterval(timer); timer = setInterval(poll, 4000); } });
  // رسائل سابقة عند العودة
  if (tid && sec) { rpc("chat_poll", { p_tid: tid, p_secret: sec, p_after: 0 }).then(function (rows) { list.textContent = ""; after = 0; rows.forEach(add); }).catch(function () {}); }
})();
