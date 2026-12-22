/* مشاهد متحركة (SVG + CSS) تعبّر عن كل خدمة. تُستخدم عند عدم رفع صورة/فيديو للبطاقة */
(function () {
  "use strict";
  var G = "#f0c27a", O = "#d98e45", D = "#14110f", W = "#f5f1ec";
  function svg(inner) { return '<svg class="scn" direction="ltr" viewBox="0 0 300 150" xmlns="http://www.w3.org/2000/svg" aria-hidden="true" focusable="false">' + inner + "</svg>"; }
  function bars(n, x0, gap, w, y, cls) { var s = ""; for (var i = 0; i < n; i++) s += '<rect class="' + cls + ' b' + (i % 7) + '" x="' + (x0 + i * gap) + '" y="' + (y - 40) + '" width="' + w + '" height="40" rx="2" fill="' + (i % 2 ? O : G) + '"/>'; return s; }
  var S = {
    mic: svg('<rect x="136" y="26" width="28" height="52" rx="14" fill="' + G + '"/><path d="M122 62a28 28 0 0 0 56 0M150 90v22M132 112h36" stroke="' + G + '" stroke-width="5" fill="none" stroke-linecap="round"/>' +
      '<circle class="rg r1" cx="150" cy="52" r="34" fill="none" stroke="' + O + '" stroke-width="2"/><circle class="rg r2" cx="150" cy="52" r="34" fill="none" stroke="' + O + '" stroke-width="2"/>' +
      bars(7, 12, 12, 7, 140, "eq") + bars(7, 204, 12, 7, 140, "eq")),
    ads: svg('<path d="M96 62h26l52-28v82l-52-28H96z" fill="' + G + '"/><rect x="104" y="90" width="14" height="26" rx="4" fill="' + O + '"/>' +
      '<path class="wv w1" d="M188 56q18 19 0 38" fill="none" stroke="' + O + '" stroke-width="5" stroke-linecap="round"/><path class="wv w2" d="M204 44q30 31 0 62" fill="none" stroke="' + G + '" stroke-width="5" stroke-linecap="round"/><path class="wv w3" d="M220 32q42 43 0 86" fill="none" stroke="' + O + '" stroke-width="5" stroke-linecap="round"/>' +
      '<g class="bob"><rect x="40" y="20" width="44" height="30" rx="8" fill="' + D + '" stroke="' + G + '" stroke-width="2"/><path d="M57 28l16 7-16 7z" fill="' + G + '"/></g>'),
    mkt: svg('<rect class="gr g1" x="60" y="90" width="26" height="40" rx="3" fill="' + O + '"/><rect class="gr g2" x="104" y="70" width="26" height="60" rx="3" fill="' + G + '"/><rect class="gr g3" x="148" y="50" width="26" height="80" rx="3" fill="' + O + '"/><rect class="gr g4" x="192" y="28" width="26" height="102" rx="3" fill="' + G + '"/>' +
      '<path class="ln" d="M40 108L99 80 143 62 205 30 250 18" fill="none" stroke="' + W + '" stroke-width="3" stroke-linecap="round" stroke-dasharray="260" stroke-dashoffset="260"/><circle class="pt" cx="250" cy="18" r="6" fill="' + W + '"/>'),
    events: svg('<g class="bm"><polygon points="60,0 40,150 90,150" fill="' + G + '" opacity=".35"/></g><g class="bm b2"><polygon points="150,0 120,150 180,150" fill="' + O + '" opacity=".35"/></g><g class="bm b3"><polygon points="240,0 210,150 260,150" fill="' + G + '" opacity=".35"/></g>' +
      '<circle class="sp s1" cx="70" cy="40" r="3" fill="' + W + '"/><circle class="sp s2" cx="220" cy="60" r="4" fill="' + G + '"/><circle class="sp s3" cx="150" cy="30" r="3" fill="' + W + '"/><circle class="sp s4" cx="270" cy="90" r="3" fill="' + O + '"/>' +
      '<rect x="0" y="126" width="300" height="24" fill="' + D + '"/><g fill="#000">' + [20, 60, 100, 140, 180, 220, 260].map(function (x, i) { return '<circle cx="' + x + '" cy="' + (132 + (i % 2) * 4) + '" r="10"/>'; }).join("") + "</g>"),
    cut: svg('<rect x="20" y="30" width="260" height="26" rx="4" fill="#1d1915"/><rect x="20" y="64" width="260" height="26" rx="4" fill="#1d1915"/><rect x="20" y="98" width="260" height="26" rx="4" fill="#1d1915"/>' +
      '<rect class="cl c1" x="28" y="34" width="70" height="18" rx="3" fill="' + G + '"/><rect class="cl c2" x="108" y="34" width="90" height="18" rx="3" fill="' + O + '"/><rect class="cl c3" x="40" y="68" width="110" height="18" rx="3" fill="' + O + '"/><rect class="cl c4" x="160" y="68" width="70" height="18" rx="3" fill="' + G + '"/><rect class="cl c5" x="60" y="102" width="60" height="18" rx="3" fill="' + G + '"/><rect class="cl c6" x="130" y="102" width="110" height="18" rx="3" fill="' + O + '"/>' +
      '<g class="ph"><rect x="-1.5" y="18" width="3" height="116" fill="' + W + '"/><path d="M-8 10h16l-8 12z" fill="' + W + '"/></g>'),
    gfx: svg('<path class="dr" d="M30 112C70 20 110 150 150 70S230 20 270 90" fill="none" stroke="' + G + '" stroke-width="4" stroke-linecap="round" stroke-dasharray="420" stroke-dashoffset="420"/>' +
      '<polygon class="sh t1" points="80,50 100,86 60,86" fill="' + O + '"/><circle class="sh t2" cx="150" cy="40" r="16" fill="' + G + '"/><rect class="sh t3" x="200" y="86" width="32" height="32" rx="5" fill="' + O + '"/>'),
    home: svg('<path d="M70 124V70l80-48 80 48v54z" fill="none" stroke="' + G + '" stroke-width="4" stroke-linejoin="round" stroke-dasharray="520" class="hs"/><rect class="wn" x="96" y="84" width="30" height="24" rx="3" fill="' + G + '"/><rect class="wn w2" x="174" y="84" width="30" height="24" rx="3" fill="' + G + '"/><rect x="136" y="90" width="28" height="34" rx="3" fill="' + O + '"/>' +
      '<g class="dn"><circle cx="150" cy="22" r="7" fill="' + W + '"/><path d="M143 18l-9-4M157 18l9-4M143 26l-9 4M157 26l9 4" stroke="' + W + '" stroke-width="2"/></g>'),
    web: svg('<rect x="40" y="16" width="220" height="118" rx="10" fill="#1d1915" stroke="' + G + '" stroke-width="3"/><path d="M40 36h220" stroke="' + G + '" stroke-width="2"/><circle cx="54" cy="26" r="4" fill="#e63946"/><circle cx="68" cy="26" r="4" fill="' + G + '"/><circle cx="82" cy="26" r="4" fill="' + O + '"/>' +
      '<rect class="wb b1" x="56" y="48" width="110" height="14" rx="3" fill="' + G + '"/><rect class="wb b2" x="56" y="70" width="80" height="8" rx="3" fill="' + O + '"/><rect class="wb b3" x="56" y="84" width="96" height="8" rx="3" fill="' + O + '" opacity=".7"/>' +
      '<rect class="wb b4" x="56" y="104" width="44" height="16" rx="8" fill="' + G + '"/><rect class="wb b5" x="180" y="48" width="64" height="72" rx="6" fill="' + O + '" opacity=".85"/>' +
      '<g class="cur"><path d="M0 0l0 18 5-5 4 9 4-2-4-9 7 0z" fill="' + W + '" stroke="' + D + '" stroke-width="1.5"/></g>'),
    app: svg('<rect x="112" y="8" width="76" height="136" rx="14" fill="#1d1915" stroke="' + G + '" stroke-width="3"/><rect x="138" y="14" width="24" height="5" rx="2.5" fill="' + G + '"/>' +
      [[124, 30], [152, 30], [124, 58], [152, 58], [124, 86], [152, 86]].map(function (p, i) { return '<rect class="ai a' + i + '" x="' + p[0] + '" y="' + p[1] + '" width="22" height="22" rx="6" fill="' + (i % 2 ? O : G) + '"/>'; }).join("") +
      '<rect x="124" y="118" width="52" height="14" rx="7" fill="' + G + '" opacity=".35"/><rect class="ld" x="124" y="118" width="52" height="14" rx="7" fill="' + G + '"/>' +
      '<g class="dl"><circle cx="232" cy="70" r="20" fill="' + O + '"/><path d="M232 58v20M224 70l8 8 8-8M222 84h20" stroke="' + D + '" stroke-width="4" fill="none" stroke-linecap="round" stroke-linejoin="round"/></g>' +
      '<g class="bob"><circle cx="66" cy="60" r="18" fill="none" stroke="' + G + '" stroke-width="3"/><path d="M58 60l6 6 11-12" stroke="' + G + '" stroke-width="4" fill="none" stroke-linecap="round" stroke-linejoin="round"/></g>'),
    cam: svg('<circle cx="150" cy="75" r="46" fill="#1d1915" stroke="' + G + '" stroke-width="4"/><g class="ap"><path d="M150 75L150 33M150 75L186 54M150 75L186 96M150 75L150 117M150 75L114 96M150 75L114 54" stroke="' + O + '" stroke-width="12" stroke-linecap="round"/></g><circle cx="150" cy="75" r="12" fill="' + D + '"/>' +
      '<circle class="rc" cx="40" cy="26" r="6" fill="#e63946"/><text x="54" y="31" fill="' + W + '" font-size="14" font-family="sans-serif" font-weight="700">REC</text>')
  };
  function pick(t, i) {
    t = String(t || "");
    var ak = window.ALF && window.ALF.appKind ? window.ALF.appKind(t) : "";
    if (ak) return ak;
    if (/برنامج|برامج|بودكاست|podcast|حلق/i.test(t)) return "mic";
    if (/إعلان|اعلان|ad/i.test(t)) return "ads";
    if (/تسويق|إسبونسر|اسبونسر|رعاي|sponsor/i.test(t)) return "mkt";
    if (/حفل|فعالي|مؤتمر|معرض|event/i.test(t)) return "events";
    if (/مونتاج|montage|edit/i.test(t)) return "cut";
    if (/جرافيك|تصميم|موشن|graphic/i.test(t)) return "gfx";
    if (/عقار|منزل|بيت|مشروع/i.test(t)) return "home";
    return "cam";
  }
  window.SVC_SCENE = function (title) { return S[pick(title)]; };
})();
