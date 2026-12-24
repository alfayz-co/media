/* العملة حسب دولة الزائر: الموقع بيخمّن الدولة من الجهاز (المنطقة الزمنية واللغة) ويعرض عملتها لوحده، ولو مقدرش يعرف بالريال.
   الزرار اللي فوق فيه كل دول العالم بعلمها وعملتها وبحث بالاسم.
   الأسعار محفوظة بالريال، والتحويل بسعر صرف يتسحب أوتوماتيك مرة في اليوم من خدمة مجانية (ولو وقعت يستخدم آخر سعر). */
(function () {
  "use strict";
  var EN = window.ALF_LANG === "en";
  function ls(k, v) { try { if (v === undefined) return localStorage.getItem(k); localStorage.setItem(k, v); } catch (e) {} return null; }
  // كود الدولة + كود العملة (ISO)، والمناطق الزمنية لكل دولة
  var CC = "ADEUR,AEAED,AFAFN,AGXCD,AIXCD,ALALL,AMAMD,AOAOA,ARARS,ASUSD,ATEUR,AUAUD,AWAWG,AXEUR,AZAZN,BABAM,BBBBD,BDBDT,BEEUR,BFXOF,BGEUR,BHBHD,BIBIF,BJXOF,BLEUR,BMBMD,BNBND,BOBOB,BQUSD,BRBRL,BSBSD,BTINR,BVNOK,BWBWP,BYBYN,BZBZD,CACAD,CCAUD,CDCDF,CFXAF,CGXAF,CHCHF,CIXOF,CKNZD,CLCLP,CMXAF,CNCNY,COCOP,CRCRC,CUCUP,CVCVE,CWXCG,CXAUD,CYEUR,CZCZK,DEEUR,DJDJF,DKDKK,DMXCD,DODOP,DZDZD,ECUSD,EEEUR,EGEGP,EHMAD,ERERN,ESEUR,ETETB,FIEUR,FJFJD,FKFKP,FMUSD,FODKK,FREUR,GAXAF,GBGBP,GDXCD,GEGEL,GFEUR,GGGBP,GHGHS,GIGIP,GLDKK,GMGMD,GNGNF,GPEUR,GQXAF,GREUR,GSGBP,GTGTQ,GUUSD,GWXOF,GYGYD,HKHKD,HMAUD,HNHNL,HREUR,HTHTG,HUHUF,IDIDR,IEEUR,ILILS,IMGBP,ININR,IOUSD,IQIQD,IRIRR,ISISK,ITEUR,JEGBP,JMJMD,JOJOD,JPJPY,KEKES,KGKGS,KHKHR,KIAUD,KMKMF,KNXCD,KPKPW,KRKRW,KWKWD,KYKYD,KZKZT,LALAK,LBLBP,LCXCD,LICHF,LKLKR,LRLRD,LSZAR,LTEUR,LUEUR,LVEUR,LYLYD,MAMAD,MCEUR,MDMDL,MEEUR,MFEUR,MGMGA,MHUSD,MKMKD,MLXOF,MMMMK,MNMNT,MOMOP,MPUSD,MQEUR,MRMRU,MSXCD,MTEUR,MUMUR,MVMVR,MWMWK,MXMXN,MYMYR,MZMZN,NAZAR,NCXPF,NEXOF,NFAUD,NGNGN,NINIO,NLEUR,NONOK,NPNPR,NRAUD,NUNZD,NZNZD,OMOMR,PAPAB,PEPEN,PFXPF,PGPGK,PHPHP,PKPKR,PLPLN,PMEUR,PNNZD,PRUSD,PSILS,PTEUR,PWUSD,PYPYG,QAQAR,REEUR,RORON,RSRSD,RURUB,RWRWF,SASAR,SBSBD,SCSCR,SDSDG,SESEK,SGSGD,SHSHP,SIEUR,SJNOK,SKEUR,SLSLE,SMEUR,SNXOF,SOSOS,SRSRD,SSSSP,STSTN,SVUSD,SXXCG,SYSYP,SZSZL,TCUSD,TDXAF,TFEUR,TGXOF,THTHB,TJTJS,TKNZD,TLUSD,TMTMT,TNTND,TOTOP,TRTRY,TTTTD,TVAUD,TWTWD,TZTZS,UAUAH,UGUGX,UMUSD,USUSD,UYUYU,UZUZS,VAEUR,VCXCD,VEVES,VGUSD,VIUSD,VNVND,VUVUV,WFXPF,WSWST,YEYER,YTEUR,ZAZAR,ZMZMW,ZWUSD";
  var TZ = "AD:Europe/Andorra;AE:Asia/Dubai;AF:Asia/Kabul;AG:America/Antigua;AI:America/Anguilla;AL:Europe/Tirane;AM:Asia/Yerevan;AO:Africa/Luanda;AQ:Antarctica/Casey|Antarctica/Davis|Antarctica/DumontDUrville|Antarctica/Mawson|Antarctica/McMurdo|Antarctica/Palmer|Antarctica/Rothera|Antarctica/Syowa|Antarctica/Troll|Antarctica/Vostok;AR:America/Argentina/Buenos_Aires|America/Argentina/Catamarca|America/Argentina/Cordoba|America/Argentina/Jujuy|America/Argentina/La_Rioja|America/Argentina/Mendoza|America/Argentina/Rio_Gallegos|America/Argentina/Salta|America/Argentina/San_Juan|America/Argentina/San_Luis|America/Argentina/Tucuman|America/Argentina/Ushuaia|America/Buenos_Aires;AS:Pacific/Pago_Pago;AT:Europe/Vienna;AU:Antarctica/Macquarie|Australia/Adelaide|Australia/Brisbane|Australia/Broken_Hill|Australia/Canberra|Australia/Darwin|Australia/Eucla|Australia/Hobart|Australia/Lindeman|Australia/Lord_Howe|Australia/Melbourne|Australia/Perth|Australia/Sydney;AW:America/Aruba;AX:Europe/Mariehamn;AZ:Asia/Baku;BA:Europe/Sarajevo;BB:America/Barbados;BD:Asia/Dacca|Asia/Dhaka;BE:Europe/Brussels;BF:Africa/Ouagadougou;BG:Europe/Sofia;BH:Asia/Bahrain;BI:Africa/Bujumbura;BJ:Africa/Porto-Novo;BL:America/St_Barthelemy;BM:Atlantic/Bermuda;BN:Asia/Brunei;BO:America/La_Paz;BQ:America/Kralendijk;BR:America/Araguaina|America/Bahia|America/Belem|America/Boa_Vista|America/Campo_Grande|America/Cuiaba|America/Eirunepe|America/Fortaleza|America/Maceio|America/Manaus|America/Noronha|America/Porto_Velho|America/Recife|America/Rio_Branco|America/Santarem|America/Sao_Paulo;BS:America/Nassau;BT:Asia/Thimbu|Asia/Thimphu;BW:Africa/Gaborone;BY:Europe/Minsk;BZ:America/Belize;CA:America/Atikokan|America/Blanc-Sablon|America/Cambridge_Bay|America/Creston|America/Dawson|America/Dawson_Creek|America/Edmonton|America/Fort_Nelson|America/Glace_Bay|America/Goose_Bay|America/Halifax|America/Inuvik|America/Iqaluit|America/Moncton|America/Montreal|America/Rankin_Inlet|America/Regina|America/Resolute|America/St_Johns|America/Swift_Current|America/Toronto|America/Vancouver|America/Whitehorse|America/Winnipeg;CC:Indian/Cocos;CD:Africa/Kinshasa|Africa/Lubumbashi;CF:Africa/Bangui;CG:Africa/Brazzaville;CH:Europe/Zurich;CI:Africa/Abidjan;CK:Pacific/Rarotonga;CL:America/Coyhaique|America/Punta_Arenas|America/Santiago|Pacific/Easter;CM:Africa/Douala;CN:Asia/Chongqing|Asia/Harbin|Asia/Kashgar|Asia/Shanghai|Asia/Urumqi;CO:America/Bogota;CR:America/Costa_Rica;CU:America/Havana;CV:Atlantic/Cape_Verde;CW:America/Curacao;CX:Indian/Christmas;CY:Asia/Famagusta|Asia/Nicosia;CZ:Europe/Prague;DE:Europe/Berlin|Europe/Busingen;DJ:Africa/Djibouti;DK:Europe/Copenhagen;DM:America/Dominica;DO:America/Santo_Domingo;DZ:Africa/Algiers;EC:America/Guayaquil|Pacific/Galapagos;EE:Europe/Tallinn;EG:Africa/Cairo|Egypt;EH:Africa/El_Aaiun;ER:Africa/Asmara|Africa/Asmera;ES:Africa/Ceuta|Atlantic/Canary|Europe/Madrid;ET:Africa/Addis_Ababa;FI:Europe/Helsinki;FJ:Pacific/Fiji;FK:Atlantic/Stanley;FM:Pacific/Chuuk|Pacific/Kosrae|Pacific/Pohnpei|Pacific/Truk;FO:Atlantic/Faeroe|Atlantic/Faroe;FR:Europe/Paris;GA:Africa/Libreville;GB:Europe/Belfast|Europe/London|GB;GD:America/Grenada;GE:Asia/Tbilisi;GF:America/Cayenne;GG:Europe/Guernsey;GH:Africa/Accra;GI:Europe/Gibraltar;GL:America/Danmarkshavn|America/Nuuk|America/Scoresbysund|America/Thule;GM:Africa/Banjul;GN:Africa/Conakry;GP:America/Guadeloupe;GQ:Africa/Malabo;GR:Europe/Athens;GS:Atlantic/South_Georgia;GT:America/Guatemala;GU:Pacific/Guam;GW:Africa/Bissau;GY:America/Guyana;HK:Asia/Hong_Kong;HN:America/Tegucigalpa;HR:Europe/Zagreb;HT:America/Port-au-Prince;HU:Europe/Budapest;ID:Asia/Jakarta|Asia/Jayapura|Asia/Makassar|Asia/Pontianak|Asia/Ujung_Pandang;IE:Europe/Dublin;IL:Asia/Jerusalem|Asia/Tel_Aviv;IM:Europe/Isle_of_Man;IN:Asia/Calcutta|Asia/Kolkata;IO:Indian/Chagos;IQ:Asia/Baghdad;IR:Asia/Tehran;IS:Atlantic/Reykjavik;IT:Europe/Rome;JE:Europe/Jersey;JM:America/Jamaica;JO:Asia/Amman;JP:Asia/Tokyo;KE:Africa/Nairobi;KG:Asia/Bishkek;KH:Asia/Phnom_Penh;KI:Pacific/Kanton|Pacific/Kiritimati|Pacific/Tarawa;KM:Indian/Comoro;KN:America/St_Kitts;KP:Asia/Pyongyang;KR:Asia/Seoul;KW:Asia/Kuwait;KY:America/Cayman;KZ:Asia/Almaty|Asia/Aqtau|Asia/Aqtobe|Asia/Atyrau|Asia/Oral|Asia/Qostanay|Asia/Qyzylorda;LA:Asia/Vientiane;LB:Asia/Beirut;LC:America/St_Lucia;LI:Europe/Vaduz;LK:Asia/Colombo;LR:Africa/Monrovia;LS:Africa/Maseru;LT:Europe/Vilnius;LU:Europe/Luxembourg;LV:Europe/Riga;LY:Africa/Tripoli;MA:Africa/Casablanca;MC:Europe/Monaco;MD:Europe/Chisinau;ME:Europe/Podgorica;MF:America/Marigot;MG:Indian/Antananarivo;MH:Pacific/Kwajalein|Pacific/Majuro;MK:Europe/Skopje;ML:Africa/Bamako;MM:Asia/Rangoon|Asia/Yangon;MN:Asia/Hovd|Asia/Ulaanbaatar|Asia/Ulan_Bator;MO:Asia/Macao|Asia/Macau;MP:Pacific/Saipan;MQ:America/Martinique;MR:Africa/Nouakchott;MS:America/Montserrat;MT:Europe/Malta;MU:Indian/Mauritius;MV:Indian/Maldives;MW:Africa/Blantyre;MX:America/Bahia_Banderas|America/Cancun|America/Chihuahua|America/Ciudad_Juarez|America/Hermosillo|America/Matamoros|America/Mazatlan|America/Merida|America/Mexico_City|America/Monterrey|America/Ojinaga|America/Tijuana;MY:Asia/Kuala_Lumpur|Asia/Kuching;MZ:Africa/Maputo;NA:Africa/Windhoek;NC:Pacific/Noumea;NE:Africa/Niamey;NF:Pacific/Norfolk;NG:Africa/Lagos;NI:America/Managua;NL:Europe/Amsterdam;NO:Europe/Oslo;NP:Asia/Kathmandu|Asia/Katmandu;NR:Pacific/Nauru;NU:Pacific/Niue;NZ:Pacific/Auckland|Pacific/Chatham;OM:Asia/Muscat;PA:America/Panama;PE:America/Lima;PF:Pacific/Gambier|Pacific/Marquesas|Pacific/Tahiti;PG:Pacific/Bougainville|Pacific/Port_Moresby;PH:Asia/Manila;PK:Asia/Karachi;PL:Europe/Warsaw;PM:America/Miquelon;PN:Pacific/Pitcairn;PR:America/Puerto_Rico;PS:Asia/Gaza|Asia/Hebron;PT:Atlantic/Azores|Atlantic/Madeira|Europe/Lisbon;PW:Pacific/Palau;PY:America/Asuncion;QA:Asia/Qatar;RE:Indian/Reunion;RO:Europe/Bucharest;RS:Europe/Belgrade;RU:Asia/Anadyr|Asia/Barnaul|Asia/Chita|Asia/Irkutsk|Asia/Kamchatka|Asia/Khandyga|Asia/Krasnoyarsk|Asia/Magadan|Asia/Novokuznetsk|Asia/Novosibirsk|Asia/Omsk|Asia/Sakhalin|Asia/Srednekolymsk|Asia/Tomsk|Asia/Ust-Nera|Asia/Vladivostok|Asia/Yakutsk|Asia/Yekaterinburg|Europe/Astrakhan|Europe/Kaliningrad|Europe/Kirov|Europe/Moscow|Europe/Samara|Europe/Saratov|Europe/Ulyanovsk|Europe/Volgograd;RW:Africa/Kigali;SA:Asia/Riyadh;SB:Pacific/Guadalcanal;SC:Indian/Mahe;SD:Africa/Khartoum;SE:Europe/Stockholm;SG:Asia/Singapore;SH:Atlantic/St_Helena;SI:Europe/Ljubljana;SJ:Arctic/Longyearbyen;SK:Europe/Bratislava;SL:Africa/Freetown;SM:Europe/San_Marino;SN:Africa/Dakar;SO:Africa/Mogadishu;SR:America/Paramaribo;SS:Africa/Juba;ST:Africa/Sao_Tome;SV:America/El_Salvador;SX:America/Lower_Princes;SY:Asia/Damascus;SZ:Africa/Mbabane;TC:America/Grand_Turk;TD:Africa/Ndjamena;TF:Indian/Kerguelen;TG:Africa/Lome;TH:Asia/Bangkok;TJ:Asia/Dushanbe;TK:Pacific/Fakaofo;TL:Asia/Dili;TM:Asia/Ashgabat;TN:Africa/Tunis;TO:Pacific/Tongatapu;TR:Asia/Istanbul|Europe/Istanbul;TT:America/Port_of_Spain;TV:Pacific/Funafuti;TW:Asia/Taipei;TZ:Africa/Dar_es_Salaam;UA:Europe/Kiev|Europe/Kyiv|Europe/Simferopol;UG:Africa/Kampala;UM:Pacific/Midway|Pacific/Wake;US:America/Adak|America/Anchorage|America/Boise|America/Chicago|America/Denver|America/Detroit|America/Fort_Wayne|America/Indiana/Indianapolis|America/Indiana/Knox|America/Indiana/Marengo|America/Indiana/Petersburg|America/Indiana/Tell_City|America/Indiana/Vevay|America/Indiana/Vincennes|America/Indiana/Winamac|America/Indianapolis|America/Juneau|America/Kentucky/Louisville|America/Kentucky/Monticello|America/Los_Angeles|America/Louisville|America/Menominee|America/Metlakatla|America/New_York|America/Nome|America/North_Dakota/Beulah|America/North_Dakota/Center|America/North_Dakota/New_Salem|America/Phoenix|America/Sitka|America/Yakutat|Pacific/Honolulu|US/Central|US/Eastern|US/Mountain|US/Pacific;UY:America/Montevideo;UZ:Asia/Samarkand|Asia/Tashkent;VA:Europe/Vatican;VC:America/St_Vincent;VE:America/Caracas;VG:America/Tortola;VI:America/St_Thomas;VN:Asia/Ho_Chi_Minh|Asia/Saigon;VU:Pacific/Efate;WF:Pacific/Wallis;WS:Pacific/Apia;YE:Asia/Aden;YT:Indian/Mayotte;ZA:Africa/Johannesburg;ZM:Africa/Lusaka;ZW:Africa/Harare";
  var CUR = {}; CC.split(",").forEach(function (x) { CUR[x.slice(0, 2)] = x.slice(2); });
  var ZONE = {}; TZ.split(";").forEach(function (x) { var c = x.slice(0, 2); x.slice(3).split("|").forEach(function (z) { ZONE[z] = c; }); });
  var TOP = ["SA", "EG", "AE", "KW", "QA", "BH", "OM", "JO", "US"];
  var SHORT = { SAR: ["ر.س", "SAR"], EGP: ["ج.م", "EGP"], USD: ["$", "$"], AED: ["د.إ", "AED"], KWD: ["د.ك", "KWD"], QAR: ["ر.ق", "QAR"], BHD: ["د.ب", "BHD"], OMR: ["ر.ع", "OMR"], JOD: ["د.أ", "JOD"], EUR: ["€", "€"], GBP: ["£", "£"], IQD: ["د.ع", "IQD"], LYD: ["د.ل", "LYD"], MAD: ["د.م", "MAD"], TND: ["د.ت", "TND"], DZD: ["د.ج", "DZD"], SDG: ["ج.س", "SDG"], YER: ["ر.ي", "YER"], LBP: ["ل.ل", "LBP"], SYP: ["ل.س", "SYP"] };
  var PRE = { USD: 1, EUR: 1, GBP: 1 };
  var names = null, cnames = null;
  try { names = new Intl.DisplayNames([EN ? "en" : "ar"], { type: "region" }); cnames = new Intl.DisplayNames([EN ? "en" : "ar"], { type: "currency" }); } catch (e) {}
  var namesEn = null; try { namesEn = new Intl.DisplayNames(["en"], { type: "region" }); } catch (e) {}
  function cName(c) { try { return names ? names.of(c) : c; } catch (e) { return c; } }
  function curName(k) { try { return cnames ? cnames.of(k) : k; } catch (e) { return k; } }
  function flag(c) { return /^[A-Z]{2}$/.test(c) ? String.fromCodePoint(0x1F1E6 + c.charCodeAt(0) - 65, 0x1F1E6 + c.charCodeAt(1) - 65) : "🌍"; }

  // سعر احتياطي لو أول زيارة والخدمتين واقعين (الريال مربوط بالدولار 3.75). العملات التانية تستنى أول سحب.
  var rates = { SAR: 1, USD: 1 / 3.75, EGP: 13.2 };
  try { var c0 = JSON.parse(ls("alf_rates") || "null"); if (c0 && c0.r && typeof c0.r === "object") Object.keys(c0.r).forEach(function (k) { if (/^[A-Z]{3}$/.test(k) && c0.r[k] > 0) rates[k] = c0.r[k]; }); } catch (e) {}

  // الدولة: اختيار الزائر من الزرار، وإلا تخمين من الجهاز، وإلا السعودية
  function guess() {
    var z = ""; try { z = Intl.DateTimeFormat().resolvedOptions().timeZone || ""; } catch (e) {}
    if (ZONE[z]) return ZONE[z];
    var langs = (navigator.languages && navigator.languages.length ? navigator.languages : [navigator.language || ""]);
    for (var i = 0; i < langs.length; i++) { var m = String(langs[i]).match(/[-_]([A-Za-z]{2})\b/); if (m && CUR[m[1].toUpperCase()]) return m[1].toUpperCase(); }
    return "SA";
  }
  var saved = String(ls("alf_country") || "").toUpperCase();
  var OLD = { SA: "SA", EG: "EG", US: "US", OTHER: "" }; if (saved in OLD) saved = OLD[saved]; // اختيارات النسخة القديمة
  var country = CUR[saved] ? saved : guess(), code = CUR[country] || "SAR";
  var subs = [];
  function emit() { subs.forEach(function (f) { try { f(code); } catch (e) {} }); }
  // لو عملة الدولة لسه مالهاش سعر (أول زيارة والخدمة واقعة) يعرض بالدولار
  function eff() { return rates[code] > 0 ? code : "USD"; }

  function okNum(x) { return typeof x === "number" && isFinite(x) && x > 0; }
  function save(r, src) {
    var out = {}; Object.keys(r).forEach(function (k) { var K = k.toUpperCase(); if (/^[A-Z]{3}$/.test(K) && okNum(r[k])) out[K] = r[k]; });
    if (!out.USD || !out.EGP) return false;
    Object.keys(out).forEach(function (k) { rates[k] = out[k]; }); rates.SAR = 1;
    ls("alf_rates", JSON.stringify({ d: new Date().toISOString().slice(0, 10), r: out, s: src })); emit(); return true;
  }
  function fetchJ(u) { return fetch(u, { cache: "no-store" }).then(function (r) { if (!r.ok) throw new Error(r.status); return r.json(); }); }
  function refresh() {
    var cached = null; try { cached = JSON.parse(ls("alf_rates") || "null"); } catch (e) {}
    if (cached && cached.d === new Date().toISOString().slice(0, 10) && cached.r && Object.keys(cached.r).length > 20) return;
    fetchJ("https://open.er-api.com/v6/latest/SAR").then(function (j) { if (!j || !j.rates || !save(j.rates, "er")) throw new Error("bad"); })
      .catch(function () { return fetchJ("https://cdn.jsdelivr.net/npm/@fawazahmed0/currency-api@latest/v1/currencies/sar.json").then(function (j) { if (!j || !j.sar || !save(j.sar, "fx")) throw new Error("bad"); }); })
      .catch(function () {});
  }
  // تقريب لرقم سهل: 9,487 → 9,500
  function nice(v, c) {
    if (c === "SAR") return Math.round(v / 10) * 10;
    if (v < 100) return Math.max(1, Math.round(v));
    var d = Math.floor(Math.log10(v)) + 1, step = d === 3 ? 5 : d === 4 ? 50 : Math.pow(10, d - 3);
    return Math.round(v / step) * step;
  }
  function amount(sar) { var c = eff(); return c === "SAR" ? Math.round(sar) : nice(sar * rates[c], c); }
  function unit() { var c = eff(); return SHORT[c] ? SHORT[c][EN ? 1 : 0] : c; }
  function fmtN(v, raw) {
    var c = eff(), n = (raw || c === "SAR" ? Math.round(v) : nice(v, c)).toLocaleString("en-US"), u = unit();
    return "\u2066" + (PRE[c] ? u + n : n + " " + u) + "\u2069"; // عزل اتجاه الرقم عشان € و $ ميتلخبطوش جوه النص العربي
  }
  function fmt(sar) { return fmtN(amount(sar)); }

  // ---- قائمة كل الدول (من الزرار اللي فوق) ----
  var sheet = null, LIST = null;
  function list() {
    if (LIST) return LIST;
    LIST = Object.keys(CUR).map(function (c) { var n = cName(c), en = ""; try { en = namesEn ? namesEn.of(c) : c; } catch (e) { en = c; } return { c: c, n: n, en: en, k: CUR[c] }; });
    var col = null; try { col = new Intl.Collator(EN ? "en" : "ar"); } catch (e) {}
    LIST.sort(function (a, b) { var ta = TOP.indexOf(a.c), tb = TOP.indexOf(b.c); if (ta >= 0 || tb >= 0) return (ta < 0 ? 99 : ta) - (tb < 0 ? 99 : tb); return col ? col.compare(a.n, b.n) : (a.n < b.n ? -1 : 1); });
    return LIST;
  }
  function norm(s) { return String(s || "").toLowerCase().replace(/[أإآ]/g, "ا").replace(/ة/g, "ه").replace(/ى/g, "ي").replace(/\s+/g, " ").trim(); }
  function close() { if (sheet) { sheet.remove(); sheet = null; document.removeEventListener("keydown", esc); } }
  function esc(e) { if (e.key === "Escape") close(); }
  function open() {
    if (sheet) return;
    sheet = document.createElement("div"); sheet.className = "cur-sheet"; sheet.setAttribute("role", "dialog"); sheet.setAttribute("aria-modal", "true");
    var card = document.createElement("div"); card.className = "cur-card";
    var h = document.createElement("h3"); h.textContent = EN ? "Choose your country" : "اختار دولتك";
    var p = document.createElement("p"); p.textContent = EN ? "Prices will show in its currency." : "والأسعار هتظهر بعملتها.";
    var q = document.createElement("input"); q.type = "search"; q.className = "cur-q"; q.placeholder = EN ? "Search country or currency" : "ابحث باسم الدولة أو العملة"; q.autocomplete = "off";
    var box = document.createElement("div"); box.className = "cur-list"; box.setAttribute("role", "listbox");
    var x = document.createElement("button"); x.type = "button"; x.className = "cur-x"; x.setAttribute("aria-label", EN ? "Close" : "إغلاق"); x.textContent = "×"; x.addEventListener("click", close);
    card.appendChild(x); card.appendChild(h); card.appendChild(p); card.appendChild(q); card.appendChild(box); sheet.appendChild(card); document.body.appendChild(sheet);
    sheet.addEventListener("click", function (e) { if (e.target === sheet) close(); });
    document.addEventListener("keydown", esc);
    function draw() {
      var t = norm(q.value); box.textContent = "";
      var items = list().filter(function (o) { return !t || norm(o.n).indexOf(t) >= 0 || norm(o.en).indexOf(t) >= 0 || o.k.toLowerCase().indexOf(t) >= 0 || norm(curName(o.k)).indexOf(t) >= 0; });
      if (!t) { var cur = items.filter(function (o) { return o.c === country; })[0]; if (cur) items = [cur].concat(items.filter(function (o) { return o !== cur; })); }
      items.forEach(function (o, i) {
        if (!t && i > 0 && TOP.indexOf(o.c) < 0 && TOP.indexOf(items[i - 1].c) >= 0) box.appendChild(Object.assign(document.createElement("hr"), { className: "cur-sep" }));
        var b = document.createElement("button"); b.type = "button"; b.className = "cur-it" + (o.c === country ? " on" : ""); b.setAttribute("role", "option"); b.setAttribute("aria-selected", String(o.c === country));
        var f = document.createElement("span"); f.className = "fl"; f.textContent = flag(o.c);
        var nm = document.createElement("b"); nm.textContent = o.n;
        var cu = document.createElement("small"); cu.textContent = curName(o.k) + " · " + (SHORT[o.k] ? SHORT[o.k][EN ? 1 : 0] : o.k);
        b.appendChild(f); b.appendChild(nm); b.appendChild(cu);
        b.addEventListener("click", function () { country = o.c; code = o.k; ls("alf_country", country); close(); paintBtn(); emit(); });
        box.appendChild(b);
      });
      if (!items.length) { var e = document.createElement("p"); e.className = "cur-none"; e.textContent = EN ? "No country matches." : "مفيش دولة بالاسم ده."; box.appendChild(e); }
    }
    q.addEventListener("input", draw); draw();
    if (window.matchMedia && window.matchMedia("(pointer: fine)").matches) q.focus();
  }
  var btn = null;
  function paintBtn() { if (btn) { btn.textContent = flag(country) + " " + unit(); btn.title = cName(country) + " · " + curName(eff()); btn.setAttribute("aria-label", (EN ? "Change currency: " : "تغيير العملة: ") + cName(country)); } }
  function addBtn() {
    var top = document.querySelector(".top"); if (!top || top.querySelector(".cur-sw")) return;
    btn = document.createElement("button"); btn.type = "button"; btn.className = "cur-sw"; paintBtn();
    btn.addEventListener("click", open);
    var burger = top.querySelector(".burger"); top.insertBefore(btn, burger || null);
  }
  subs.push(paintBtn);
  function start() { addBtn(); refresh(); }
  window.ALF_CUR = { fmt: fmt, fmtN: fmtN, round: function (v) { return nice(v, eff()); }, amount: amount, unit: unit, code: eff, country: function () { return country; }, on: function (f) { subs.push(f); }, ask: open };
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", start); else start();
})();
