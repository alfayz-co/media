/* صوت ضغط واطي (نقرة ناعمة) على أي زرار أو أيقونة في الموقع والتطبيق. متعمول بالكود، من غير ملفات صوت. */
(function () {
  "use strict";
  var ctx = null, buf = null, last = 0, SEL = "button,a[href],[role=button],.t,.tile,summary,select,input[type=checkbox],input[type=radio],label.chk,.chip,.svc";
  function make() {
    var AC = window.AudioContext || window.webkitAudioContext; if (!AC) return false;
    ctx = new AC(); var sr = ctx.sampleRate, n = Math.floor(sr * 0.045), b = ctx.createBuffer(1, n, sr), d = b.getChannelData(0), seed = 1;
    function rnd() { seed = (seed * 16807) % 2147483647; return seed / 1073741823.5 - 1; }
    for (var i = 0; i < n; i++) d[i] = (Math.sin(2 * Math.PI * 2200 * i / sr) * 0.6 + rnd() * 0.4 * Math.exp(-i / (sr * 0.002))) * Math.exp(-i / (sr * 0.007));
    buf = b; return true;
  }
  function tick() {
    try {
      var now = Date.now(); if (now - last < 60) return; last = now;
      if (!ctx && !make()) return;
      if (ctx.state === "suspended") ctx.resume();
      var s = ctx.createBufferSource(), g = ctx.createGain(); g.gain.value = 0.12;
      s.buffer = buf; s.connect(g); g.connect(ctx.destination); s.start();
    } catch (e) {}
  }
  document.addEventListener("pointerdown", function (e) {
    if (e.button > 0) return;
    var t = e.target && e.target.closest && e.target.closest(SEL);
    if (t && !t.disabled) tick();
  }, { passive: true, capture: true });
  window.ALF_TICK = tick;
})();
