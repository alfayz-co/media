(function () {
  "use strict";
  var $app = document.getElementById("app"), cur = null, lastMax = 0, timer = null, seen = {}, first = true;
  function h(t, a) { var e = document.createElement(t); a = a || {}; Object.keys(a).forEach(function (k) { if (k === "text") e.textContent = a[k]; else if (k === "onclick") e.addEventListener("click", a[k]); else if (a[k] != null) e.setAttribute(k, a[k]); }); for (var i = 2; i < arguments.length; i++) { var c = arguments[i]; if (c) e.appendChild(typeof c === "string" ? document.createTextNode(c) : c); } return e; }
  function clear(n) { while (n.firstChild) n.removeChild(n.firstChild); }
  function ago(d) { var s = (Date.now() - new Date(d)) / 1000; if (s < 60) return "الآن"; if (s < 3600) return Math.floor(s / 60) + " د"; if (s < 86400) return Math.floor(s / 3600) + " س"; return Math.floor(s / 86400) + " يوم"; }
  function beep() { try { var a = new (window.AudioContext || window.webkitAudioContext)(), o = a.createOscillator(), g = a.createGain(); o.connect(g); g.connect(a.destination); o.frequency.value = 880; g.gain.value = .08; o.start(); setTimeout(function () { o.stop(); a.close(); }, 180); } catch (e) {} }
  function top(title, back) {
    return h("div", { class: "tb" }, back ? h("button", { class: "ib", type: "button", text: "›", onclick: back }) : h("a", { class: "ib", href: "gate.html", text: "›" }), h("h1", { text: title }), h("a", { class: "ib", href: "gate.html", text: "🏠", "aria-label": "البوابة" }));
  }
  function listView() {
    cur = null; window.ALF_INBOX_CUR = null; clearInterval(timer); document.title = "المحادثات المباشرة";
    function draw(rows) {
      clear($app); $app.appendChild(top("المحادثات المباشرة"));
      if (!rows.length) { $app.appendChild(h("div", { class: "emp", text: "لا توجد محادثات بعد. تظهر هنا عندما يكتب لك زائر من زر «تحدث مع موظف» في الموقع." })); return; }
      var tot = 0;
      rows.forEach(function (t, i) {
        tot += t.unread;
        var c = h("div", { class: "cd th", role: "button", tabindex: "0", onclick: function () { convView(t); } }, h("div", { class: "av", text: (t.name || "؟").charAt(0) }),
          h("div", { class: "tx" }, h("b", { text: t.name || "زائر" }), h("small", { text: t.last_msg || "" })), h("div", {}, h("div", { class: "tm", text: ago(t.last_at) }), t.unread ? h("div", { class: "bd", text: t.unread }) : null));
        c.style.animationDelay = Math.min(i, 8) * 0.04 + "s"; $app.appendChild(c);
      });
      if (!first && tot > lastMax) beep(); lastMax = tot; first = false; if (tot) document.title = "(" + tot + ") المحادثات المباشرة";
    }
    function load() { AUTH.api("/rest/v1/chat_threads?select=*&order=last_at.desc&limit=100").then(draw).catch(function (e) { clear($app); $app.appendChild(top("المحادثات المباشرة")); $app.appendChild(h("div", { class: "emp", text: e.status === 404 ? "شغّل ملف supabase-live.sql في Supabase أولاً." : e.message })); }); }
    load(); timer = setInterval(load, 6000);
  }
  function convView(t) {
    cur = t; window.ALF_INBOX_CUR = t.id; clearInterval(timer); clear($app); var after = 0;
    $app.appendChild(top(t.name || "زائر", listView));
    var acts = h("div", { class: "act" });
    if (t.phone) { var ph = t.phone.replace(/[^\d]/g, ""); if (/^0\d{9}$/.test(ph)) ph = "966" + ph.slice(1); acts.appendChild(h("a", { class: "wa", href: "https://wa.me/" + ph, target: "_blank", rel: "noopener", text: "واتساب " + t.phone })); acts.appendChild(h("a", { href: "tel:" + t.phone.replace(/[^\d+]/g, ""), text: "📞 اتصال" })); }
    acts.appendChild(h("button", { type: "button", text: "🗑 حذف", onclick: function () { if (confirm("حذف المحادثة؟")) AUTH.api("/rest/v1/chat_threads?id=eq." + encodeURIComponent(t.id), { method: "DELETE" }).then(listView); } }));
    $app.appendChild(acts);
    var conv = h("div", { class: "conv" }), inp = h("input", { placeholder: "اكتب ردك...", maxlength: 1000, autocomplete: "off" });
    var f = h("form", { class: "rep" }, inp, h("button", { class: "btn small", type: "submit", text: "إرسال" }));
    $app.appendChild(conv); $app.appendChild(f);
    function add(m) {
      if (m.id <= after) return; after = m.id;
      conv.appendChild(h("div", { class: "bub " + m.sender }, m.body, h("small", { text: new Date(m.created_at).toLocaleTimeString("ar-SA", { hour: "2-digit", minute: "2-digit" }) }))); window.scrollTo(0, document.body.scrollHeight);
    }
    function pull() {
      AUTH.api("/rest/v1/chat_msgs?select=*&thread_id=eq." + encodeURIComponent(t.id) + "&id=gt." + after + "&order=id.asc").then(function (rows) {
        var gotV = rows.some(function (m) { return m.sender === "v" && m.id > after; }); rows.forEach(add);
        if (rows.length) { if (gotV && after > 0 && conv.children.length > 1) beep(); AUTH.api("/rest/v1/chat_threads?id=eq." + encodeURIComponent(t.id), { method: "PATCH", json: { unread: 0 }, prefer: "return=minimal" }).catch(function () {}); }
      }).catch(function () {});
    }
    pull(); timer = setInterval(pull, 4000);
    f.addEventListener("submit", function (e) {
      e.preventDefault(); var v = inp.value.trim(); if (!v) return; inp.value = "";
      AUTH.api("/rest/v1/chat_msgs", { method: "POST", json: { thread_id: t.id, sender: "o", body: v }, prefer: "return=minimal" }).then(function () {
        AUTH.api("/rest/v1/chat_threads?id=eq." + encodeURIComponent(t.id), { method: "PATCH", json: { last_at: new Date().toISOString(), last_msg: v.slice(0, 120), unread: 0 }, prefer: "return=minimal" }).catch(function () {}); pull();
      }).catch(function (er) { alert(er.message); });
    });
  }
  window.ALF_INBOX_OPEN = function (t) { convView(t); };
  // فتح محادثة مباشرة من الإشعار: inbox.html?t=رقم_المحادثة
  function openFromLink() {
    var id = new URLSearchParams(location.search).get("t");
    if (!id || !/^[\w-]{8,60}$/.test(id)) return listView();
    try { history.replaceState(null, "", "inbox.html"); } catch (e) {}
    AUTH.api("/rest/v1/chat_threads?select=*&id=eq." + encodeURIComponent(id)).then(function (r) { if (r && r[0]) convView(r[0]); else listView(); }).catch(listView);
  }
  AUTH.restore().then(function (ok) { if (!ok) { location.href = "gate.html"; return; } openFromLink(); });
})();
