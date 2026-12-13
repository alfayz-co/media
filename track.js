/* إحصاءات زيارات مجهولة: دولة/مدينة تقريبية من عنوان الشبكة (لا نحفظ العنوان نفسه). لا تعمل لو كنت مسجلاً كمالك. */
(function () {
  "use strict";
  var C = window.CONFIG || {}, U = (C.supabaseUrl || "").replace(/\/+$/, ""), K = C.supabaseKey || "";
  if (!U || !K) return;
  try { if (localStorage.getItem("alf_s") || sessionStorage.getItem("alf_s")) return; } catch (e) {}
  function rid() { var a = new Uint8Array(10); (window.crypto || {}).getRandomValues ? crypto.getRandomValues(a) : a.forEach(function (_, i) { a[i] = Math.random() * 256; }); return Array.prototype.map.call(a, function (b) { return ("0" + b.toString(16)).slice(-2); }).join(""); }
  var sid, vid;
  try { sid = sessionStorage.getItem("alf_sid"); if (!sid) { sid = rid(); sessionStorage.setItem("alf_sid", sid); } vid = localStorage.getItem("alf_vid"); if (!vid) { vid = rid(); localStorage.setItem("alf_vid", vid); } } catch (e) { sid = rid(); vid = ""; }
  var geo = null;
  try { geo = JSON.parse(sessionStorage.getItem("alf_geo") || "null"); } catch (e) {}
  function getGeo() {
    if (geo) return Promise.resolve(geo);
    function save(g) { geo = g; try { sessionStorage.setItem("alf_geo", JSON.stringify(g)); } catch (e) {} return g; }
    return fetch("https://ipwho.is/?fields=success,country,city,region&lang=ar").then(function (r) { return r.json(); }).then(function (j) { if (!j || j.success === false) throw 0; return save({ country: j.country || "", city: j.city || "", region: j.region || "" }); })
      .catch(function () { return fetch("https://ipapi.co/json/").then(function (r) { return r.json(); }).then(function (j) { return save({ country: j.country_name || "", city: j.city || "", region: j.region || "" }); }); })
      .catch(function () { return { country: "", city: "", region: "" }; });
  }
  var dev = /Mobi|Android|iPhone/i.test(navigator.userAgent) ? "mobile" : "desktop";
  function ping() {
    getGeo().then(function (g) {
      var ref = ""; try { ref = document.referrer ? new URL(document.referrer).hostname : ""; } catch (e) {}
      fetch(U + "/rest/v1/rpc/track", { method: "POST", keepalive: true, headers: { apikey: K, Authorization: "Bearer " + K, "Content-Type": "application/json" },
        body: JSON.stringify({ p_sid: sid, p_vid: vid, p_path: location.pathname.split("/").pop() || "index.html", p_country: g.country, p_city: g.city, p_region: g.region, p_device: dev, p_ref: ref }) }).catch(function () {});
    });
  }
  ping();
  setInterval(function () { if (!document.hidden) ping(); }, 45000);
  document.addEventListener("visibilitychange", function () { if (!document.hidden) ping(); });
})();
