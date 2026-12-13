/* إسلاميات: مواقيت الصلاة (Aladhan)، المصحف بصفحات المدينة (AlQuran Cloud) مع تلاوة، وأدعية. كل المصادر مجانية بلا مفاتيح. */
(function () {
  "use strict";
  var $app = document.getElementById("app");
  var LS = { get: function (k, d) { try { var v = localStorage.getItem(k); return v == null ? d : JSON.parse(v); } catch (e) { return d; } }, set: function (k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} } };
  function h(tag, p) { var e = document.createElement(tag); p = p || {}; Object.keys(p).forEach(function (k) { var v = p[k]; if (k === "class") e.className = v; else if (k === "text") e.textContent = v; else if (k.slice(0, 2) === "on") e.addEventListener(k.slice(2), v); else if (v !== false && v != null) e.setAttribute(k, v === true ? "" : v); }); for (var i = 2; i < arguments.length; i++) add(e, arguments[i]); return e; }
  function add(e, c) { if (c == null || c === false) return; if (Array.isArray(c)) c.forEach(function (x) { add(e, x); }); else e.appendChild(typeof c === "object" ? c : document.createTextNode(String(c))); }
  function clear(e) { while (e.firstChild) e.removeChild(e.firstChild); }
  function toast(t) { var x = h("div", { class: "toast", text: t }); document.body.appendChild(x); setTimeout(function () { x.remove(); }, 2400); }
  function ar(n) { return String(n).replace(/\d/g, function (d) { return "٠١٢٣٤٥٦٧٨٩"[d]; }); }
  var tab = "times", audio = null, nav2; var rec;

  // ======================= مواقيت الصلاة =======================
  var PN = [["Fajr", "الفجر"], ["Sunrise", "الشروق"], ["Dhuhr", "الظهر"], ["Asr", "العصر"], ["Maghrib", "المغرب"], ["Isha", "العشاء"]];
  var timer = null;
  function ymd(d) { return String(d.getDate()).padStart(2, "0") + "-" + String(d.getMonth() + 1).padStart(2, "0") + "-" + d.getFullYear(); }
  function getLoc() { var l = LS.get("is_loc", null); return l || { lat: 24.7136, lng: 46.6753, name: "الرياض (افتراضي)" }; }
  function fetchTimes(d, loc) {
    var key = "is_t_" + ymd(d) + "_" + loc.lat.toFixed(2) + "_" + loc.lng.toFixed(2), c = LS.get(key, null);
    if (c) return Promise.resolve(c);
    return fetch("https://api.aladhan.com/v1/timings/" + ymd(d) + "?latitude=" + loc.lat + "&longitude=" + loc.lng + "&method=4").then(function (r) { if (!r.ok) throw 0; return r.json(); }).then(function (j) { var t = {}; PN.forEach(function (p) { t[p[0]] = String(j.data.timings[p[0]]).slice(0, 5); }); LS.set(key, t); return t; });
  }
  function at(d, hm) { var p = hm.split(":"); var x = new Date(d); x.setHours(+p[0], +p[1], 0, 0); return x; }
  function f12(hm) { var p = hm.split(":"), H = +p[0], s = H >= 12 ? "م" : "ص"; H = H % 12 || 12; return H + ":" + p[1] + " " + s; }
  function qibla(lat, lng) { var r = Math.PI / 180, kl = 21.4225 * r, kg = 39.8262 * r, l = lat * r, dg = kg - lng * r; var y = Math.sin(dg), x = Math.cos(l) * Math.tan(kl) - Math.sin(l) * Math.cos(dg); return (Math.atan2(y, x) / r + 360) % 360; }
  function viewTimes() {
    clear($app); var loc = getLoc(), d = new Date();
    $app.appendChild(h("div", { class: "tb" }, h("a", { class: "ib", href: "gate.html", text: "›" }), h("h1", { text: "مواقيت الصلاة" }), h("button", { class: "ib", type: "button", text: "📍", "aria-label": "تحديد موقعي", onclick: locate })));
    var hij = ""; try { hij = new Intl.DateTimeFormat("ar-SA-u-ca-islamic-umalqura", { weekday: "long", day: "numeric", month: "long", year: "numeric" }).format(d); } catch (e) {}
    $app.appendChild(h("div", { class: "mut", style: null, text: "📍 " + loc.name + " · " + hij }));
    var ring = h("div", { class: "pring" }), inner = h("div"), cnt = h("b", { text: "--:--:--" }), lab = h("div", { class: "mut", text: "جارٍ التحميل..." }); inner.appendChild(lab); inner.appendChild(cnt); ring.appendChild(inner); $app.appendChild(ring);
    var list = h("div", { class: "cd up" }); $app.appendChild(list);
    var q = qibla(loc.lat, loc.lng), arrow = h("div", { class: "qa", text: "🕋" }), qrow = h("div", { class: "cd up" }); qrow.style.padding = "12px"; qrow.style.textAlign = "center";
    qrow.appendChild(h("div", { text: "اتجاه القبلة: " + Math.round(q) + "° من الشمال" })); qrow.appendChild(arrow); qrow.appendChild(h("div", { class: "mut", text: "وجّه أعلى الجوال نحو السهم (البوصلة تعمل على الجوال)" })); $app.appendChild(h("div", { class: "row2" })); $app.appendChild(qrow);
    var needle = h("div", { class: "mut" }); function onOri(e) { var hd = e.webkitCompassHeading != null ? e.webkitCompassHeading : (e.alpha != null ? 360 - e.alpha : null); if (hd == null) return; arrow.style.transform = "rotate(" + (q - hd) + "deg)"; }
    window.addEventListener("deviceorientationabsolute", onOri, true); window.addEventListener("deviceorientation", onOri, true);
    var notif = h("button", { class: "btn2", type: "button", text: "🔔 تنبيه عند دخول الوقت (والتطبيق مفتوح)", onclick: function () { if (!("Notification" in window)) { toast("المتصفح لا يدعم التنبيهات"); return; } Notification.requestPermission().then(function (r) { LS.set("is_notif", r === "granted"); toast(r === "granted" ? "تم التفعيل" : "لم يُسمح بالتنبيهات"); }); } });
    $app.appendChild(notif);
    var tms = null, tmr = null;
    Promise.all([fetchTimes(d, loc), fetchTimes(new Date(d.getTime() + 864e5), loc).catch(function () { return null; })]).then(function (r) {
      tms = r[0]; tmr = r[1]; draw(); tick(); clearInterval(timer); timer = setInterval(tick, 1000);
    }).catch(function () { lab.textContent = "تعذر تحميل المواقيت. تحقق من الإنترنت."; });
    function nextIdx() { var now = new Date(); for (var i = 0; i < PN.length; i++) if (at(now, tms[PN[i][0]]) > now) return i; return -1; }
    var lastN = -2;
    function draw() { clear(list); var n = nextIdx(); PN.forEach(function (p, i) { list.appendChild(h("div", { class: "pr" + (i === n ? " nx" : "") }, h("span", { class: "d" }), h("span", { class: "n", text: p[1] }), h("span", { text: f12(tms[p[0]]) }))); }); lastN = n; }
    function tick() {
      var now = new Date(), n = nextIdx(), target, name;
      if (n === -1) { if (!tmr) { cnt.textContent = "--:--:--"; lab.textContent = "انتهت صلوات اليوم"; return; } target = at(new Date(now.getTime() + 864e5), tmr.Fajr); name = "الفجر"; } else { target = at(now, tms[PN[n][0]]); name = PN[n][1]; }
      if (n !== lastN && n !== -1) draw();
      var s = Math.max(0, Math.floor((target - now) / 1000)); cnt.textContent = String(Math.floor(s / 3600)).padStart(2, "0") + ":" + String(Math.floor(s % 3600 / 60)).padStart(2, "0") + ":" + String(s % 60).padStart(2, "0");
      lab.textContent = name + " بعد"; var prev = n > 0 ? at(now, tms[PN[n - 1][0]]) : new Date(target - 6 * 3600e3); ring.style.setProperty("--p", Math.max(0, Math.min(100, (now - prev) * 100 / (target - prev))));
      if (s === 0 && LS.get("is_notif", false) && "Notification" in window && Notification.permission === "granted") { try { new Notification("حان الآن موعد " + name); } catch (e) {} }
    }
  }
  function locate() {
    if (!navigator.geolocation) { toast("المتصفح لا يدعم تحديد الموقع"); return; }
    navigator.geolocation.getCurrentPosition(function (g) { LS.set("is_loc", { lat: +g.coords.latitude.toFixed(4), lng: +g.coords.longitude.toFixed(4), name: "موقعي الحالي" }); viewTimes(); }, function () { toast("تعذر تحديد الموقع. اسمح للموقع بالوصول."); }, { timeout: 12000 });
  }

  // ======================= المصحف =======================
  var SUR_PAGE = [1,2,50,77,106,128,151,177,187,208,221,235,249,255,262,267,282,293,305,312,322,332,342,350,359,367,377,385,396,404,411,415,418,428,434,440,446,453,458,467,477,483,489,496,499,502,507,511,515,518,520,523,526,528,531,534,537,542,545,549,551,553,554,556,558,560,562,564,566,568,570,572,574,575,577,578,580,582,583,585,586,587,587,589,590,591,591,592,593,594,595,595,596,596,597,597,598,598,599,599,600,600,601,601,601,602,602,602,603,603,603,604,604,604];
  var SUR_NAMES = ["الفاتحة","البقرة","آل عمران","النساء","المائدة","الأنعام","الأعراف","الأنفال","التوبة","يونس","هود","يوسف","الرعد","إبراهيم","الحجر","النحل","الإسراء","الكهف","مريم","طه","الأنبياء","الحج","المؤمنون","النور","الفرقان","الشعراء","النمل","القصص","العنكبوت","الروم","لقمان","السجدة","الأحزاب","سبأ","فاطر","يس","الصافات","ص","الزمر","غافر","فصلت","الشورى","الزخرف","الدخان","الجاثية","الأحقاف","محمد","الفتح","الحجرات","ق","الذاريات","الطور","النجم","القمر","الرحمن","الواقعة","الحديد","المجادلة","الحشر","الممتحنة","الصف","الجمعة","المنافقون","التغابن","الطلاق","التحريم","الملك","القلم","الحاقة","المعارج","نوح","الجن","المزمل","المدثر","القيامة","الإنسان","المرسلات","النبأ","النازعات","عبس","التكوير","الانفطار","المطففين","الانشقاق","البروج","الطارق","الأعلى","الغاشية","الفجر","البلد","الشمس","الليل","الضحى","الشرح","التين","العلق","القدر","البينة","الزلزلة","العاديات","القارعة","التكاثر","العصر","الهمزة","الفيل","قريش","الماعون","الكوثر","الكافرون","النصر","المسد","الإخلاص","الفلق","الناس"];
  var JUZ_PAGE = [1,22,42,62,82,102,121,142,162,182,201,222,242,262,282,302,322,342,362,382,402,422,442,462,482,502,522,542,562,582];
  var RECS = [["ar.alafasy", "مشاري العفاسي"], ["ar.husary", "محمود الحصري"], ["ar.abdulbasitmurattal", "عبد الباسط (مرتل)"], ["ar.minshawi", "المنشاوي"], ["ev.Nasser_Alqatami_128kbps", "ناصر القطامي"]];
  // رابط آية: قراء islamic.network بالرقم العام، وناصر القطامي من everyayah بصيغة سورة+آية (3 خانات لكل منهما)
  function pad3(n) { return ("00" + n).slice(-3); }
  function ayahUrl(r, s, a, g) { return /^ev\./.test(r) ? "https://everyayah.com/data/" + r.slice(3) + "/" + pad3(s) + pad3(a) + ".mp3" : "https://cdn.islamic.network/quran/audio/128/" + r + "/" + g + ".mp3"; }
  var cache = {}, cur = LS.get("is_page", 1), playing = false, queue = [], qi = 0, rec = LS.get("is_rec", "ar.alafasy");
  function getPage(n) {
    if (cache[n]) return Promise.resolve(cache[n]);
    var url = "https://api.alquran.cloud/v1/page/" + n + "/quran-uthmani", key = "q" + n;
    return (window.caches ? caches.open("alf-quran").then(function (c) { return c.match(url).then(function (m) { if (m) return m.json(); return fetch(url).then(function (r) { if (!r.ok) throw 0; c.put(url, r.clone()); return r.json(); }); }); }) : fetch(url).then(function (r) { return r.json(); })).then(function (j) { cache[n] = j.data.ayahs; return cache[n]; });
  }
  var BASM = "بِسْمِ ٱللَّهِ ٱلرَّحْمَٰنِ ٱلرَّحِيمِ";
  function viewQuran() {
    clear($app); var pg = Math.min(604, Math.max(1, cur));
    $app.appendChild(h("div", { class: "tb" }, h("a", { class: "ib", href: "gate.html", text: "›" }), h("h1", { text: "المصحف · صفحة " + ar(pg) }), h("button", { class: "ib", type: "button", text: "☰", "aria-label": "الفهرس", onclick: viewIndex })));
    var body = h("div", { class: "mb" }), head = h("div", { class: "mh" }), frame = h("div", { class: "mf" }, head, body, h("div", { class: "mn" }, h("b", { text: ar(pg) }))), paper = h("div", { class: "mp" }, frame);
    $app.appendChild(paper);
    var rr = h("div", { class: "row2" }); var sel = h("select"); RECS.forEach(function (r) { sel.appendChild(h("option", { value: r[0], text: r[1], selected: r[0] === rec })); }); sel.addEventListener("change", function () { rec = sel.value; LS.set("is_rec", rec); }); rr.appendChild(sel); $app.appendChild(rr);
    var bar = h("div", { class: "qbar" }), title = h("div", { class: "t", text: "اضغط على آية أو زر التشغيل" }), pp = h("button", { class: "pp", type: "button", text: "▶", "aria-label": "تشغيل" });
    bar.appendChild(h("button", { type: "button", text: "⏭", "aria-label": "الصفحة التالية", onclick: function () { go(pg + 1); } })); bar.appendChild(pp); bar.appendChild(h("button", { type: "button", text: "⏮", "aria-label": "الصفحة السابقة", onclick: function () { go(pg - 1); } })); bar.appendChild(title); $app.appendChild(bar);
    getPage(pg).then(function (ays) {
      var spans = [], names = {}, juz = ays[0].juz;
      ays.forEach(function (a) { names[a.surah.name] = 1; });
      head.appendChild(h("span", { text: "الجزء " + ar(juz) })); head.appendChild(h("span", { text: Object.keys(names).join(" · ") }));
      ays.forEach(function (a, i) {
        var t = a.text;
        if (a.numberInSurah === 1) { body.appendChild(h("span", { class: "ban", text: a.surah.name })); if (a.surah.number !== 1 && a.surah.number !== 9) { body.appendChild(h("span", { class: "bas", text: BASM })); t = t.replace(/^\S+\s+\S+\s+\S+\s+\S+\s+/, ""); } }
        var s = h("span", { class: "ay", text: t + " " }); s.appendChild(h("span", { class: "mk", text: "﴿" + ar(a.numberInSurah) + "﴾" })); s.appendChild(document.createTextNode(" "));
        s.addEventListener("click", function () { play(i); }); spans.push(s); body.appendChild(s);
      });
      fit(body); window.addEventListener("resize", function () { fit(body); });
      queue = ays; spans.forEach(function (s) { s._q = 1; }); body._sp = spans;
      pp.onclick = function () { if (playing) stop(); else if (audio && audio.src && !audio.ended && qi >= 0 && qi < queue.length && audio.currentTime > 0) { playing = true; pp.textContent = "⏸"; hl(qi); audio.play().catch(function () {}); } else play(0); };
      attachSwipe(paper, pg);
      if (playing && qi >= 0) hl(qi);
      if (window._autoplay) { window._autoplay = false; play(0); }
    }).catch(function () { body.textContent = "تعذر تحميل الصفحة. تحقق من الإنترنت (الصفحات التي فتحتها سابقاً تعمل بدون نت)."; });
    function hl(i) { var sp = body._sp || []; sp.forEach(function (s, k) { s.classList.toggle("hl", k === i); }); }
    function stop() { playing = false; if (audio) audio.pause(); pp.textContent = "▶"; hl(-1); }
    // تشغيل متواصل: آية بعد آية وصفحة بعد صفحة حتى نهاية المصحف. الخطأ المؤقت لا يوقف التلاوة (إعادة محاولة ثم تخطٍّ).
    var tries = 0;
    function url(a) { return ayahUrl(rec, a.surah.number, a.numberInSurah, a.number); }
    function preload(k) { var a = queue[k]; if (!a) return; try { var p = new Audio(); p.preload = "auto"; p.src = url(a); } catch (e) {} }
    function next() { if (qi + 1 < queue.length) play(qi + 1); else if (cur < 604) { window._autoplay = true; go(cur + 1); } else stop(); }
    function play(i) {
      if (!queue.length) return; playing = true; qi = i; pp.textContent = "⏸"; hl(i); tries = 0;
      var a = queue[i]; if (!audio) { audio = new Audio(); audio.preload = "auto"; }
      audio.src = url(a);
      title.textContent = a.surah.name + " · آية " + ar(a.numberInSurah);
      audio.onended = next;
      audio.onerror = function () { if (!playing) return; if (tries++ < 1) { var at = audio.currentTime; setTimeout(function () { if (playing) { audio.src = url(a) + (/\?/.test(url(a)) ? "&" : "?") + "r=" + Date.now(); audio.play().catch(function () {}); } }, 700); } else { toast("تعذر تشغيل آية، ننتقل للتالية"); next(); } };
      audio.play().catch(function (e) { if (e && e.name === "NotAllowedError") stop(); });
      preload(i + 1); if (i + 2 >= queue.length && cur < 604) getPage(cur + 1).catch(function () {});
      try { if ("mediaSession" in navigator) { navigator.mediaSession.metadata = new MediaMetadata({ title: a.surah.name + " · آية " + a.numberInSurah, artist: "المصحف · الفايز" }); navigator.mediaSession.setActionHandler("play", function () { audio.play(); playing = true; pp.textContent = "⏸"; }); navigator.mediaSession.setActionHandler("pause", function () { stop(); }); navigator.mediaSession.setActionHandler("nexttrack", next); navigator.mediaSession.setActionHandler("previoustrack", function () { play(Math.max(0, qi - 1)); }); } } catch (e) {}
    }
  }
  // يضبط حجم الخط ليملأ الصفحة دون تمرير
  function fit(body) {
    var avail = window.innerHeight - body.getBoundingClientRect().top - 255; avail = Math.max(280, avail); body.style.height = avail + "px";
    var lo = 12, hi = 34; for (var i = 0; i < 14; i++) { var m = (lo + hi) / 2; body.style.fontSize = m + "px"; if (body.scrollHeight > body.clientHeight + 1) hi = m; else lo = m; } body.style.fontSize = lo + "px";
  }
  function go(n) { n = Math.min(604, Math.max(1, n)); if (audio && !window._autoplay) { audio.pause(); } playing = window._autoplay ? true : false; cur = n; LS.set("is_page", n); viewQuran(); window.scrollTo(0, 0); }
  function attachSwipe(el, pg) { var x0 = null; el.addEventListener("touchstart", function (e) { x0 = e.touches[0].clientX; }, { passive: true }); el.addEventListener("touchend", function (e) { if (x0 == null) return; var dx = e.changedTouches[0].clientX - x0; x0 = null; if (Math.abs(dx) > 70) go(dx > 0 ? pg + 1 : pg - 1); }); }
  function viewIndex() {
    clear($app); $app.appendChild(h("div", { class: "tb" }, h("button", { class: "ib", type: "button", text: "›", onclick: viewQuran }), h("h1", { text: "الفهرس" }), h("a", { class: "ib", href: "gate.html", text: "🏠", "aria-label": "البوابة" })));
    var mode = "s", box = h("div"), chips = h("div", { class: "chips" }), pin = h("input", { type: "number", inputmode: "numeric", min: "1", max: "604", placeholder: "اذهب لصفحة (1-604)" });
    pin.addEventListener("keydown", function (e) { if (e.key === "Enter" && +pin.value >= 1 && +pin.value <= 604) go(+pin.value); });
    function draw() {
      clear(box); var card = h("div", { class: "cd" }); box.appendChild(card);
      if (mode === "s") SUR_NAMES.forEach(function (n, i) { card.appendChild(h("div", { class: "sr", onclick: function () { go(SUR_PAGE[i]); } }, h("div", { class: "sn" }, h("i", { text: i + 1 })), h("b", { text: "سورة " + n }), h("span", { class: "mut", style: null, text: "ص " + SUR_PAGE[i] }))); });
      else JUZ_PAGE.forEach(function (pgn, i) { card.appendChild(h("div", { class: "sr", onclick: function () { go(pgn); } }, h("div", { class: "sn" }, h("i", { text: i + 1 })), h("b", { text: "الجزء " + (i + 1) }), h("span", { class: "mut", text: "ص " + pgn }))); });
    }
    [["s", "السور"], ["j", "الأجزاء"]].forEach(function (m) { chips.appendChild(h("button", { class: "chip" + (mode === m[0] ? " on" : ""), type: "button", text: m[1], onclick: function () { mode = m[0]; Array.prototype.forEach.call(chips.children, function (c) { c.classList.remove("on"); }); this.classList.add("on"); draw(); } })); });
    $app.appendChild(pin); $app.appendChild(chips); $app.appendChild(box); draw();
  }

  // ======================= الأدعية =======================
  var DUAS = [
    ["الصباح والمساء", [["آية الكرسي", "اللَّهُ لَا إِلَٰهَ إِلَّا هُوَ الْحَيُّ الْقَيُّومُ لَا تَأْخُذُهُ سِنَةٌ وَلَا نَوْمٌ لَّهُ مَا فِي السَّمَاوَاتِ وَمَا فِي الْأَرْضِ مَن ذَا الَّذِي يَشْفَعُ عِندَهُ إِلَّا بِإِذْنِهِ يَعْلَمُ مَا بَيْنَ أَيْدِيهِمْ وَمَا خَلْفَهُمْ وَلَا يُحِيطُونَ بِشَيْءٍ مِّنْ عِلْمِهِ إِلَّا بِمَا شَاءَ وَسِعَ كُرْسِيُّهُ السَّمَاوَاتِ وَالْأَرْضَ وَلَا يَئُودُهُ حِفْظُهُمَا وَهُوَ الْعَلِيُّ الْعَظِيمُ", "البقرة: 255"],
      ["دعاء الصباح", "اللَّهُمَّ بِكَ أَصْبَحْنَا وَبِكَ أَمْسَيْنَا وَبِكَ نَحْيَا وَبِكَ نَمُوتُ وَإِلَيْكَ النُّشُورُ", "صباحاً"],
      ["دعاء المساء", "اللَّهُمَّ بِكَ أَمْسَيْنَا وَبِكَ أَصْبَحْنَا وَبِكَ نَحْيَا وَبِكَ نَمُوتُ وَإِلَيْكَ الْمَصِيرُ", "مساءً"],
      ["سيد الاستغفار", "اللَّهُمَّ أَنْتَ رَبِّي لَا إِلَٰهَ إِلَّا أَنْتَ خَلَقْتَنِي وَأَنَا عَبْدُكَ وَأَنَا عَلَى عَهْدِكَ وَوَعْدِكَ مَا اسْتَطَعْتُ أَعُوذُ بِكَ مِنْ شَرِّ مَا صَنَعْتُ أَبُوءُ لَكَ بِنِعْمَتِكَ عَلَيَّ وَأَبُوءُ بِذَنْبِي فَاغْفِرْ لِي فَإِنَّهُ لَا يَغْفِرُ الذُّنُوبَ إِلَّا أَنْتَ", "صباحاً ومساءً"],
      ["الحماية من الضرر", "بِسْمِ اللَّهِ الَّذِي لَا يَضُرُّ مَعَ اسْمِهِ شَيْءٌ فِي الْأَرْضِ وَلَا فِي السَّمَاءِ وَهُوَ السَّمِيعُ الْعَلِيمُ", "ثلاث مرات"],
      ["الرضا", "رَضِيتُ بِاللَّهِ رَبًّا وَبِالْإِسْلَامِ دِينًا وَبِمُحَمَّدٍ صَلَّى اللَّهُ عَلَيْهِ وَسَلَّمَ نَبِيًّا", "ثلاث مرات"],
      ["التسبيح", "سُبْحَانَ اللَّهِ وَبِحَمْدِهِ", "مائة مرة"]]],
    ["النوم", [["عند النوم", "بِاسْمِكَ اللَّهُمَّ أَمُوتُ وَأَحْيَا", ""], ["قبل النوم", "اللَّهُمَّ قِنِي عَذَابَكَ يَوْمَ تَبْعَثُ عِبَادَكَ", ""], ["عند الاستيقاظ", "الْحَمْدُ لِلَّهِ الَّذِي أَحْيَانَا بَعْدَ مَا أَمَاتَنَا وَإِلَيْهِ النُّشُورُ", ""]]],
    ["بعد الصلاة", [["الاستغفار", "أَسْتَغْفِرُ اللَّهَ", "ثلاث مرات"], ["السلام", "اللَّهُمَّ أَنْتَ السَّلَامُ وَمِنْكَ السَّلَامُ تَبَارَكْتَ يَا ذَا الْجَلَالِ وَالْإِكْرَامِ", ""], ["التسبيح", "سُبْحَانَ اللَّهِ، وَالْحَمْدُ لِلَّهِ، وَاللَّهُ أَكْبَرُ", "ثلاثاً وثلاثين لكلٍّ"]]],
    ["المنزل والسفر", [["دخول المنزل", "بِسْمِ اللَّهِ وَلَجْنَا وَبِسْمِ اللَّهِ خَرَجْنَا وَعَلَى رَبِّنَا تَوَكَّلْنَا", ""], ["الخروج من المنزل", "بِسْمِ اللَّهِ تَوَكَّلْتُ عَلَى اللَّهِ وَلَا حَوْلَ وَلَا قُوَّةَ إِلَّا بِاللَّهِ", ""], ["الركوب والسفر", "سُبْحَانَ الَّذِي سَخَّرَ لَنَا هَٰذَا وَمَا كُنَّا لَهُ مُقْرِنِينَ وَإِنَّا إِلَىٰ رَبِّنَا لَمُنقَلِبُونَ", "الزخرف: 13-14"]]],
    ["الطعام", [["قبل الأكل", "بِسْمِ اللَّهِ", ""], ["بعد الأكل", "الْحَمْدُ لِلَّهِ الَّذِي أَطْعَمَنِي هَٰذَا وَرَزَقَنِيهِ مِنْ غَيْرِ حَوْلٍ مِنِّي وَلَا قُوَّةٍ", ""]]],
    ["أدعية من القرآن", [["حسنة الدنيا والآخرة", "رَبَّنَا آتِنَا فِي الدُّنْيَا حَسَنَةً وَفِي الْآخِرَةِ حَسَنَةً وَقِنَا عَذَابَ النَّارِ", "البقرة: 201"], ["الثبات على الهداية", "رَبَّنَا لَا تُزِغْ قُلُوبَنَا بَعْدَ إِذْ هَدَيْتَنَا وَهَبْ لَنَا مِن لَّدُنكَ رَحْمَةً إِنَّكَ أَنتَ الْوَهَّابُ", "آل عمران: 8"], ["شرح الصدر", "رَبِّ اشْرَحْ لِي صَدْرِي وَيَسِّرْ لِي أَمْرِي", "طه: 25-26"], ["زيادة العلم", "رَّبِّ زِدْنِي عِلْمًا", "طه: 114"], ["الذرية الصالحة", "رَبَّنَا هَبْ لَنَا مِنْ أَزْوَاجِنَا وَذُرِّيَّاتِنَا قُرَّةَ أَعْيُنٍ وَاجْعَلْنَا لِلْمُتَّقِينَ إِمَامًا", "الفرقان: 74"], ["الاستغفار", "رَبَّنَا ظَلَمْنَا أَنفُسَنَا وَإِن لَّمْ تَغْفِرْ لَنَا وَتَرْحَمْنَا لَنَكُونَنَّ مِنَ الْخَاسِرِينَ", "الأعراف: 23"], ["دعاء يونس", "لَّا إِلَٰهَ إِلَّا أَنتَ سُبْحَانَكَ إِنِّي كُنتُ مِنَ الظَّالِمِينَ", "الأنبياء: 87"]]]
  ];
  // آيات الأدعية القرآنية تُقرأ بصوت قارئ حقيقي: [سورة، من آية، إلى آية]
  var QREF = { "0_0": [2, 255, 255], "3_2": [43, 13, 14], "5_0": [2, 201, 201], "5_1": [3, 8, 8], "5_2": [20, 25, 26], "5_3": [20, 114, 114], "5_4": [25, 74, 74], "5_5": [7, 23, 23], "5_6": [21, 87, 87] };
  var dAudio = null, dToken = 0;
  function stopDua() { dToken++; if (dAudio) { try { dAudio.pause(); } catch (e) {} dAudio = null; } if ("speechSynthesis" in window) speechSynthesis.cancel(); }
  function speak(t) {
    if (!("speechSynthesis" in window)) { toast("جهازك لا يدعم القراءة الصوتية"); return; }
    speechSynthesis.cancel(); var u = new SpeechSynthesisUtterance(t); u.lang = "ar-SA"; u.rate = 0.8;
    var v = speechSynthesis.getVoices().filter(function (x) { return /^ar/i.test(x.lang); })[0]; if (v) u.voice = v; else toast("لا يوجد صوت عربي مثبت على جهازك");
    speechSynthesis.speak(u);
  }
  function ayahNo(s, a) {
    var k = "is_an_" + s + "_" + a, c = LS.get(k, 0); if (c) return Promise.resolve(c);
    return fetch("https://api.alquran.cloud/v1/ayah/" + s + ":" + a).then(function (r) { if (!r.ok) throw 0; return r.json(); }).then(function (j) { LS.set(k, j.data.number); return j.data.number; });
  }
  function playAyat(q, fallback) {
    var tk = ++dToken, nums = []; for (var a = q[1]; a <= q[2]; a++) nums.push(a);
    var recN = LS.get("is_rec", "ar.alafasy"), ev = /^ev\./.test(recN);
    Promise.all(nums.map(function (a) { return ev ? Promise.resolve(0) : ayahNo(q[0], a); })).then(function (list) {
      var i = 0; (function next() {
        if (tk !== dToken || i >= list.length) return;
        dAudio = new Audio(ayahUrl(recN, q[0], nums[i], list[i])); i++;
        dAudio.onended = next; dAudio.onerror = function () { if (tk === dToken) fallback(); };
        dAudio.play().catch(function () { if (tk === dToken) fallback(); });
      })();
    }).catch(function () { if (tk === dToken) fallback(); });
  }
  // الأولوية: ملف صوت حقيقي في مجلد audio، ثم قارئ للآيات القرآنية، ثم صوت الجهاز
  function playDua(key, text) {
    stopDua(); var tk = dToken, q = QREF[key];
    var fb = function () { if (tk !== dToken) return; if (q) playAyat(q, function () { speak(text); }); else speak(text); };
    // 1) ملف بصوت الشيخ المختار: audio/<الشيخ>/<المفتاح>.mp3  2) ملف عام: audio/<المفتاح>.mp3
    var sheikh = LS.get("is_rec", "ar.alafasy").replace(/^(ar|ev)\./, "").split("_")[0].toLowerCase();
    var gdone = false, generic = function () { if (tk !== dToken || gdone) return; gdone = true; var fdone = false, fb2 = function () { if (fdone) return; fdone = true; fb(); }; dAudio = new Audio("audio/" + key + ".mp3"); dAudio.onerror = fb2; dAudio.play().catch(fb2); };
    dAudio = new Audio("audio/" + sheikh + "/" + key + ".mp3");
    dAudio.onerror = generic; dAudio.play().catch(generic);
  }
  function viewDuas() {
    clear($app); var mine = LS.get("is_mine", []);
    $app.appendChild(h("div", { class: "tb" }, h("a", { class: "ib", href: "gate.html", text: "›" }), h("h1", { text: "الأدعية" }), h("a", { class: "ib", href: "gate.html", text: "🏠", "aria-label": "البوابة" })));
    $app.appendChild(h("p", { class: "mut", text: "القراءة الصوتية بصوت جهازك (يلزم صوت عربي مثبّت). راجع النصوص من مصادر موثوقة، ويمكنك إضافة أدعيتك." }));
    var rsel = h("select"); RECS.forEach(function (r) { rsel.appendChild(h("option", { value: r[0], text: "القارئ: " + r[1], selected: r[0] === LS.get("is_rec", "ar.alafasy") })); }); rsel.addEventListener("change", function () { LS.set("is_rec", rsel.value); rec = rsel.value; });
    $app.appendChild(rsel);
    var cats = DUAS.concat(mine.length ? [["أدعيتي", mine.map(function (m) { return [m.t, m.x, ""]; })]] : []), chips = h("div", { class: "chips" }), box = h("div"), idx = 0;
    function draw() {
      clear(box); var cidx = idx; cats[idx][1].forEach(function (d, i) {
        var c = h("div", { class: "cd dua up" }, h("b", { text: d[0] }), h("div", { class: "tx", text: d[1] }), d[2] ? h("div", { class: "src", text: d[2] }) : null,
          h("div", { class: "a" }, h("button", { class: "btn2", type: "button", text: "🔊 استماع", onclick: function () { playDua(cidx + "_" + i, d[1]); } }), h("button", { class: "btn2", type: "button", text: "⏹", onclick: stopDua }), h("button", { class: "btn2", type: "button", text: "نسخ", onclick: function () { (navigator.clipboard ? navigator.clipboard.writeText(d[1]) : Promise.reject()).then(function () { toast("تم النسخ"); }).catch(function () {}); } })));
        c.style.animationDelay = Math.min(i, 8) * 0.05 + "s"; c.style.marginBottom = "10px"; box.appendChild(c);
      });
    }
    cats.forEach(function (c, i) { chips.appendChild(h("button", { class: "chip" + (i === 0 ? " on" : ""), type: "button", text: c[0], onclick: function () { idx = i; Array.prototype.forEach.call(chips.children, function (x, k) { x.classList.toggle("on", k === i); }); draw(); } })); });
    var t = h("input", { placeholder: "عنوان الدعاء", maxlength: 60 }), x = h("textarea", { placeholder: "نص الدعاء", maxlength: 1000 }); x.style.minHeight = "80px";
    var addb = h("button", { class: "btn2", type: "button", text: "＋ أضف دعاءً", onclick: function () { if (!t.value.trim() || !x.value.trim()) return; mine.push({ t: t.value.trim(), x: x.value.trim() }); LS.set("is_mine", mine); viewDuas(); } });
    $app.appendChild(chips); $app.appendChild(box); draw(); $app.appendChild(h("h3", { text: "أضف دعاءً خاصاً" })); $app.appendChild(t); $app.appendChild(x); $app.appendChild(h("div", { class: "row2" }, addb));
  }

  // ======================= التنقل =======================
  function show(t) {
    tab = t; if (timer) { clearInterval(timer); timer = null; }
    if (nav2) Array.prototype.forEach.call(nav2.children, function (b) { b.classList.toggle("on", b.dataset.t === t); });
    if (t === "times") viewTimes(); else if (t === "quran") viewQuran(); else viewDuas();
    window.scrollTo(0, 0);
  }
  nav2 = h("div", { class: "nav2" });
  [["times", "🕌", "المواقيت"], ["quran", "📖", "المصحف"], ["duas", "🤲", "الأدعية"]].forEach(function (t) { var b = h("button", { type: "button", "data-t": t[0], onclick: function () { show(t[0]); } }, h("span", { text: t[1] }), t[2]); nav2.appendChild(b); });
  nav2.appendChild(h("a", { class: "gt", href: "gate.html" }, h("span", { text: "🏠" }), "البوابة")); nav2.appendChild(h("a", { class: "gt", href: "index.html" }, h("span", { text: "🌐" }), "الموقع"));
  document.body.appendChild(nav2);
  show(location.hash === "#quran" ? "quran" : location.hash === "#duas" ? "duas" : "times");
  if ("serviceWorker" in navigator) addEventListener("load", function () { navigator.serviceWorker.register("sw.js").catch(function () {}); });
})();
