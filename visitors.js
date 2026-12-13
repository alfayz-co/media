(function () {
  "use strict";
  var $app = document.getElementById("app");
  function h(t, a) { var e = document.createElement(t); a = a || {}; Object.keys(a).forEach(function (k) { if (k === "text") e.textContent = a[k]; else if (k === "onclick") e.addEventListener("click", a[k]); else if (a[k] != null) e.setAttribute(k, a[k]); }); for (var i = 2; i < arguments.length; i++) { var c = arguments[i]; if (c) e.appendChild(typeof c === "string" ? document.createTextNode(c) : c); } return e; }
  function clear(n) { while (n.firstChild) n.removeChild(n.firstChild); }
  function ago(d) { var s = (Date.now() - new Date(d)) / 1000; if (s < 60) return "الآن"; if (s < 3600) return "قبل " + Math.floor(s / 60) + " د"; if (s < 86400) return "قبل " + Math.floor(s / 3600) + " س"; return "قبل " + Math.floor(s / 86400) + " يوم"; }
  function ar(n) { return Number(n).toLocaleString("ar-SA"); }
  function rank(rows, key, n) {
    var m = {}; rows.forEach(function (r) { var k = r[key] || "غير معروف"; m[k] = (m[k] || 0) + 1; });
    return Object.keys(m).map(function (k) { return [k, m[k]]; }).sort(function (a, b) { return b[1] - a[1]; }).slice(0, n);
  }
  function rankBox(title, items, total) {
    var c = h("div", { class: "cd" }); c.style.padding = "10px 14px";
    items.forEach(function (it) { var r = h("div", { class: "rk" }, h("span", { text: it[0] }), h("b", { text: ar(it[1]) }), h("div", { class: "br" }, (function () { var i = h("i"); i.style.width = Math.max(4, Math.round(it[1] / total * 100)) + "%"; return i; })())); c.appendChild(r); });
    if (!items.length) c.appendChild(h("div", { class: "mut", text: "لا بيانات بعد." }));
    return h("div", {}, h("div", { class: "sec2", text: title }), c);
  }
  function draw(rows) {
    var now = Date.now(), d0 = new Date(); d0.setHours(0, 0, 0, 0);
    var online = rows.filter(function (r) { return now - new Date(r.last_seen) < 120000; });
    var today = rows.filter(function (r) { return new Date(r.first_seen) >= d0; });
    var week = rows.filter(function (r) { return now - new Date(r.first_seen) < 7 * 864e5; });
    var uniq = function (a) { var s = {}; a.forEach(function (r) { s[r.vid || r.sid] = 1; }); return Object.keys(s).length; };
    clear($app);
    $app.appendChild(h("div", { class: "tb" }, h("a", { class: "ib", href: "gate.html", text: "›" }), h("h1", { text: "الزوار" }), h("a", { class: "ib", href: "gate.html", text: "🏠", "aria-label": "البوابة" })));
    var s1 = h("div", { class: "sum" },
      h("div", { class: "cd" }, h("small", {}, h("span", { class: "live-dot" }), "في الموقع الآن"), h("b", { class: "big ok", text: ar(online.length) })),
      h("div", { class: "cd" }, h("small", { text: "زيارات اليوم" }), h("b", { class: "big", text: ar(today.length) }), h("small", { text: ar(uniq(today)) + " زائر مختلف" })),
      h("div", { class: "cd" }, h("small", { text: "آخر 7 أيام" }), h("b", { class: "big", text: ar(week.length) }), h("small", { text: ar(uniq(week)) + " زائر مختلف" })),
      h("div", { class: "cd" }, h("small", { text: "آخر 30 يوماً" }), h("b", { class: "big", text: ar(rows.length) }), h("small", { text: ar(uniq(rows)) + " زائر مختلف" })));
    $app.appendChild(s1);
    $app.appendChild(h("div", { class: "sec2", text: "المتواجدون الآن" }));
    if (!online.length) $app.appendChild(h("div", { class: "cd vs" }, h("small", { text: "لا أحد في الموقع حالياً." })));
    online.forEach(function (r) { $app.appendChild(h("div", { class: "cd vs" }, h("b", {}, h("span", { text: [r.country, r.city, r.region && r.region !== r.city ? r.region : ""].filter(Boolean).join(" · ") || "موقع غير معروف" }), h("span", { class: "ok", text: "● " + ago(r.last_seen) })), h("small", { text: "يتصفح: " + (r.path || "index.html") + " · " + (r.device === "mobile" ? "📱 جوال" : "💻 كمبيوتر") + (r.ref ? " · من " + r.ref : "") }))); });
    $app.appendChild(rankBox("الدول", rank(rows, "country", 6), rows.length || 1));
    $app.appendChild(rankBox("المدن", rank(rows, "city", 8), rows.length || 1));
    $app.appendChild(rankBox("الأجهزة", rank(rows.map(function (r) { return { d: r.device === "mobile" ? "جوال" : "كمبيوتر" }; }), "d", 2), rows.length || 1));
    $app.appendChild(h("div", { class: "sec2", text: "آخر الزيارات" }));
    rows.slice(0, 25).forEach(function (r) { $app.appendChild(h("div", { class: "cd vs" }, h("b", {}, h("span", { text: [r.country, r.city].filter(Boolean).join(" · ") || "غير معروف" }), h("span", { class: "mut", text: ago(r.last_seen) })), h("small", { text: (r.path || "") + " · " + ar(r.hits) + " نشاط · " + (r.device === "mobile" ? "جوال" : "كمبيوتر") }))); });
    $app.appendChild(h("p", { class: "nt", text: "الموقع يُحدَّد تقريبياً من عنوان الشبكة، ودقته على مستوى المدينة غالباً، ولا يمكن معرفة الحي. زياراتك أنت (وأنت مسجّل دخول) لا تُحسب." }));
  }
  function load() {
    var since = new Date(Date.now() - 30 * 864e5).toISOString();
    AUTH.api("/rest/v1/visits?select=*&last_seen=gte." + since + "&order=last_seen.desc&limit=2000").then(draw).catch(function (e) { clear($app); $app.appendChild(h("div", { class: "emp", text: e.status === 404 ? "شغّل ملف supabase-live.sql في Supabase أولاً." : e.message })); });
  }
  AUTH.restore().then(function (ok) { if (!ok) { location.href = "gate.html"; return; } load(); setInterval(load, 15000); });
})();
