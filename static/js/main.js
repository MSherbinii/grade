/* GRADE project page — v3. Vanilla JS, no dependencies. */
(function () {
  "use strict";
  var $ = function (s, r) { return (r || document).querySelector(s); };
  var $$ = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };
  var root = document.documentElement;
  var reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
  var SVGNS = "http://www.w3.org/2000/svg";
  var esc = function (t) { return String(t).replace(/[&<>"]/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]; }); };
  var f1 = function (v) { return (Math.round(v * 10) / 10).toFixed(1); };
  var sg = function (v) { return (v > 0 ? "+" : v < 0 ? "−" : "±") + f1(Math.abs(v)); };

  /* ------------------------------------------------------------ theme */
  var tbtn = $("#theme");
  function syncTheme() { tbtn.setAttribute("aria-label", root.getAttribute("data-theme") === "dark" ? "Switch to light mode" : "Switch to dark mode"); }
  syncTheme();
  tbtn.addEventListener("click", function () {
    var d = root.getAttribute("data-theme") !== "dark";
    root.setAttribute("data-theme", d ? "dark" : "light");
    try { localStorage.setItem("grade-theme", d ? "dark" : "light"); } catch (e) {}
    syncTheme(); renderCharts();
  });

  /* ------------------------------------------------------------ nav */
  var nav = $("#nav");
  var onScroll = function () { nav.classList.toggle("scrolled", window.scrollY > 8); };
  onScroll(); window.addEventListener("scroll", onScroll, { passive: true });
  var links = $$(".nav nav a");
  if ("IntersectionObserver" in window) {
    var secIO = new IntersectionObserver(function (es) {
      es.forEach(function (e) {
        if (e.isIntersecting) links.forEach(function (a) { a.classList.toggle("on", a.getAttribute("href") === "#" + e.target.id); });
      });
    }, { rootMargin: "-45% 0px -50% 0px" });
    links.forEach(function (a) { var t = $(a.getAttribute("href")); if (t) secIO.observe(t); });
  }

  /* ------------------------------------------------------------ reveal on scroll */
  if (!reduce && "IntersectionObserver" in window) {
    var rv = $$(".sec .sec-h, .sec .card, .arch, .archcap, .lim, .tile, .two > div, .thumbs, .ex, .tryown");
    var rIO = new IntersectionObserver(function (es) {
      es.forEach(function (e) { if (e.isIntersecting) { e.target.classList.add("in"); rIO.unobserve(e.target); } });
    }, { rootMargin: "0px 0px -8% 0px" });
    rv.forEach(function (el) {
      var r = el.getBoundingClientRect();
      if (r.top < window.innerHeight) return;           // already visible: never hide it
      el.classList.add("reveal"); rIO.observe(el);
    });
  }

  /* ------------------------------------------------------------ teaser */
  (function () {
    var t = $("#teaser"); if (!t) return;
    var scenes = $$(".scene", t), bars = $$(".t-prog i", t), btn = $("#t-play"), DUR = 3600;
    if (reduce) { t.classList.add("static"); scenes.forEach(function (s) { s.classList.add("done"); }); bars.forEach(function (b) { b.classList.add("done"); }); btn.hidden = true; return; }
    t.style.setProperty("--dur", DUR + "ms");
    var k = -1, timer = null, paused = false, hover = false, visible = false, remain = DUR, started = 0;
    function show(i) {
      k = i;
      scenes.forEach(function (s, j) { s.classList.toggle("on", j === i); s.classList.toggle("done", j < i); });
      bars.forEach(function (b, j) { b.classList.remove("on"); b.classList.toggle("done", j < i); });
      void bars[i].offsetWidth; bars[i].classList.add("on");
      remain = i === scenes.length - 1 ? DUR + 1400 : DUR; schedule();
    }
    function schedule() {
      clearTimeout(timer);
      if (paused || hover || !visible || document.hidden) return;
      started = Date.now();
      timer = setTimeout(function () { show((k + 1) % scenes.length); }, remain);
    }
    function hold() { if (timer) { clearTimeout(timer); timer = null; remain = Math.max(200, remain - (Date.now() - started)); } }
    function sync() { var p = paused || hover; t.classList.toggle("paused", p); if (p || !visible) hold(); else schedule(); }
    t.addEventListener("mouseenter", function () { hover = true; sync(); });
    t.addEventListener("mouseleave", function () { hover = false; sync(); });
    btn.addEventListener("click", function () { paused = !paused; btn.setAttribute("aria-label", paused ? "Play animation" : "Pause animation"); sync(); });
    document.addEventListener("visibilitychange", sync);
    if ("IntersectionObserver" in window) {
      new IntersectionObserver(function (es) { visible = es[0].isIntersecting; if (k < 0 && visible) show(0); else sync(); }, { threshold: .25 }).observe(t);
    } else { visible = true; show(0); }
  })();

  /* ------------------------------------------------------------ architecture */
  (function () {
    var arch = $("#arch"); if (!arch) return;
    var tpl = $("#stages"), data = Array.prototype.slice.call((tpl.content || tpl).querySelectorAll("div")).map(function (d) { return { t: d.getAttribute("data-t"), n: d.getAttribute("data-n"), l: d.getAttribute("data-l"), p: d.innerHTML }; });
    var chips = $$(".chips button", arch), steps = $$(".step", arch), cap = $("#archcap");
    var stepOf = [0, 0, 1, 1, 1, 2, 2];
    function sel(i, anim) {
      chips.forEach(function (c) { c.setAttribute("aria-pressed", String(+c.getAttribute("data-st") === i)); });
      steps.forEach(function (s, j) { s.classList.toggle("act", j === stepOf[i]); });
      $$(".viz [data-part]", arch).forEach(function (p) { p.classList.toggle("hl", +p.getAttribute("data-part") === i); });
      arch.classList.add("sel");
      var d = data[i];
      $("#ac-k").innerHTML = d.t; $("#ac-p").innerHTML = d.p; $("#ac-n").innerHTML = d.n; $("#ac-l").innerHTML = d.l;
      if (anim) { cap.classList.remove("swap"); void cap.offsetWidth; cap.classList.add("swap"); }
    }
    chips.forEach(function (c) { c.addEventListener("click", function (e) { e.stopPropagation(); sel(+c.getAttribute("data-st"), true); }); });
    steps.forEach(function (s, j) {
      s.addEventListener("click", function () { if (!s.classList.contains("act")) sel(stepOf.indexOf(j), true); });
    });
    sel(2, false);
    if ("IntersectionObserver" in window && !reduce) {
      new IntersectionObserver(function (es) { arch.classList.toggle("flowing", es[0].isIntersecting); }, { threshold: .2 }).observe(arch);
    }
  })();

  /* ------------------------------------------------------------ tooltip */
  var tip = $("#tip");
  function showTip(html, x, y) { tip.innerHTML = html; tip.hidden = false; tip.style.left = x + "px"; tip.style.top = y + "px"; }
  function hideTip() { tip.hidden = true; }
  document.addEventListener("scroll", hideTip, { passive: true });
  function bindTips(svg) {
    $$("[data-tip]", svg).forEach(function (el) {
      var on = function (e) {
        var r = el.getBoundingClientRect();
        var x = e && e.clientX != null && e.type.indexOf("mouse") === 0 ? e.clientX : r.left + r.width / 2;
        showTip(el.getAttribute("data-tip"), x, r.top + (el.hasAttribute("data-tip-mid") ? r.height / 2 : 0));
      };
      el.addEventListener("mousemove", on); el.addEventListener("mouseenter", on); el.addEventListener("mouseleave", hideTip);
      el.addEventListener("focus", on); el.addEventListener("blur", hideTip);
    });
  }

  /* ------------------------------------------------------------ charts */
  var marker = function (shape, x, y, r, color, hollow) {
    var st = hollow ? "fill:var(--surface);stroke:" + color + ";stroke-width:2" : "fill:" + color;
    if (shape === "circle") return '<circle class="mk" cx="' + x + '" cy="' + y + '" r="' + r + '" style="' + st + '"/>';
    if (shape === "square") { var a = r * .9; return '<rect class="mk" x="' + (x - a) + '" y="' + (y - a) + '" width="' + 2 * a + '" height="' + 2 * a + '" rx="1.5" style="' + st + '"/>'; }
    if (shape === "diamond") { var d = r * 1.25; return '<path class="mk" d="M' + x + " " + (y - d) + "L" + (x + d) + " " + y + "L" + x + " " + (y + d) + "L" + (x - d) + " " + y + 'Z" style="' + st + '"/>'; }
    var h = r * 1.2; return '<path class="mk" d="M' + x + " " + (y - h) + "L" + (x + h) + " " + (y + h * .8) + "L" + (x - h) + " " + (y + h * .8) + 'Z" style="' + st + '"/>';
  };
  var legendKey = function (shape, color, hollow) { return '<svg viewBox="-7 -7 14 14">' + marker(shape, 0, 0, 5, color, hollow).replace('class="mk"', "") + "</svg>"; };

  var ROWS = ["Real-IAD Var-20", "Real-IAD Var-B", "Magnetic Tile", "DAGM", "KolektorSDD2", "Eyecandies", "Mean of six"];
  var ROWS_S = ["Var-20", "Var-B", "MTD", "DAGM", "KSDD2", "Eyecandies", "Mean"];
  var SERIES = [
    { k: "clip", n: "AnomalyCLIP", c: "var(--s-clip)", sh: "triangle", v: [72.6, 75.8, 70.5, 97.7, 93.9, 65.6, 79.4] },
    { k: "vfm", n: "AnomalyVFM", c: "var(--s-vfm)", sh: "diamond", v: [85.2, 83.8, 74.5, 99.9, 97.3, 85.8, 87.8] },
    { k: "musc", n: "MuSc", c: "var(--s-musc)", sh: "square", v: [86.6, 86.5, 82.2, 98.9, 95.5, 81.4, 88.5] },
    { k: "blind", n: "Blind VLM", c: "var(--s-vlm)", sh: "circle", hollow: true, vlm: true, v: [87.3, 85.5, 80.8, 95.7, 86.8, 69.8, 84.3] },
    { k: "comp", n: "Comparative VLM", c: "var(--s-vlm)", sh: "square", hollow: true, vlm: true, v: [92.9, 91.2, 84.1, 99.9, 94.8, 73.1, 89.3] },
    { k: "grade", n: "GRADE (final)", c: "var(--s-grade)", sh: "circle", big: true, v: [94.0, 92.9, 85.9, 99.9, 96.2, 80.7, 91.6] }
  ];
  var showVLM = false;

  function dots() {
    var box = $("#ch-dots"); if (!box) return;
    var W = Math.max(300, box.clientWidth), narrow = W < 560;
    var L = narrow ? 82 : 150, R = 34, T = 30, RH = narrow ? 36 : 40, GAP = 14;
    var ser = SERIES.filter(function (s) { return showVLM || !s.vlm; });
    var H = T + RH * 7 + GAP + 8;
    var x0 = 60, x1 = 100, X = function (v) { return L + (v - x0) / (x1 - x0) * (W - L - R); };
    var Y = function (i) { return T + RH * i + RH / 2 + (i === 6 ? GAP : 0); };
    var o = '<svg viewBox="0 0 ' + W + " " + H + '" width="' + W + '" height="' + H + '">';
    o += '<rect class="rowbg" x="' + (L - 10) + '" y="' + (Y(6) - RH / 2 + 2) + '" width="' + (W - L - R + 20) + '" height="' + (RH - 4) + '" rx="10"/>';
    o += '<g class="grid">';
    for (var g = 60; g <= 100; g += 10) o += '<line x1="' + X(g) + '" x2="' + X(g) + '" y1="' + (T - 6) + '" y2="' + (H - 6) + '"/><text x="' + X(g) + '" y="' + (T - 14) + '" text-anchor="middle">' + g + "</text>";
    o += "</g>";
    ROWS.forEach(function (rn, i) {
      var y = Y(i), vs = ser.map(function (s) { return s.v[i]; });
      o += '<text class="lbl' + (i === 6 ? " mean" : "") + '" x="0" y="' + (y + 4.5) + '">' + esc(narrow ? ROWS_S[i] : rn) + "</text>";
      o += '<line class="span" x1="' + X(Math.min.apply(null, vs)) + '" x2="' + X(Math.max.apply(null, vs)) + '" y1="' + y + '" y2="' + y + '"/>';
      ser.forEach(function (s) { o += marker(s.sh, X(s.v[i]), y, s.big ? 7 : 5.5, s.c, s.hollow); });
      if (i === 6) o += '<text class="val" x="' + (X(ser[ser.length - 1].v[6]) + 12) + '" y="' + (y + 4.5) + '">91.6</text>';
      var tipH = "<b>" + esc(rn) + "</b><br>" + ser.slice().reverse().map(function (s) { return esc(s.n) + " " + f1(s.v[i]); }).join(" &middot; ");
      o += '<rect class="hit" x="0" y="' + (y - RH / 2) + '" width="' + W + '" height="' + RH + '" data-tip="' + esc(tipH) + '" tabindex="0" aria-label="' + esc(rn) + '"/>';
    });
    o += "</svg>";
    box.innerHTML = o; bindTips(box);
    $("#lg-dots").innerHTML = ser.slice().reverse().map(function (s) { return "<span>" + legendKey(s.sh, s.c, s.hollow) + esc(s.n) + " <em>" + f1(s.v[6]) + "</em></span>"; }).join("");
  }

  var DIFF = [
    { n: "vs MuSc", m: [3.1, 2.0, 4.3], r: [[7.4, 5.8, 8.9], [6.4, 5.1, 7.5], [3.7, .9, 6.2], [1.0, .8, 1.4], [.7, -1.8, 3.3], [-.7, -6.2, 4.9]] },
    { n: "vs AnomalyVFM", m: [3.8, 3.0, 4.8], r: [[8.8, 7.6, 10.0], [9.1, 7.8, 10.5], [11.4, 9.6, 13.2], [0, -.1, .2], [-1.1, -2.9, .2], [-5.1, -10.1, -.1]] },
    { n: "vs AnomalyCLIP", m: [12.2, 10.9, 13.5], r: [[21.4, 19.6, 23.2], [17.1, 15.2, 18.8], [15.4, 12.2, 18.3], [2.2, 1.7, 2.7], [2.3, -1.2, 5.6], [15.1, 9.5, 21.1]] }
  ];
  function diffPanel(d, W, withLabels) {
    var L = withLabels ? 92 : 8, R = 40, T = 26, RH = 30, GAP = 12, H = T + RH * 7 + GAP + 6;
    var x0 = -12, x1 = 24, X = function (v) { return L + (v - x0) / (x1 - x0) * (W - L - R); };
    var Y = function (i) { return T + RH * i + RH / 2 + (i === 6 ? GAP : 0); };
    var o = '<svg viewBox="0 0 ' + W + " " + H + '" width="' + W + '" height="' + H + '">';
    o += '<rect class="rowbg" x="' + (L - 6) + '" y="' + (Y(6) - RH / 2 + 2) + '" width="' + (W - L - R + 12) + '" height="' + (RH - 4) + '" rx="8"/>';
    o += '<g class="grid">';
    [-10, 0, 10, 20].forEach(function (g) { o += '<line x1="' + X(g) + '" x2="' + X(g) + '" y1="' + (T - 4) + '" y2="' + (H - 4) + '"' + (g === 0 ? ' class="zero"' : "") + '/><text x="' + X(g) + '" y="' + (T - 10) + '" text-anchor="middle">' + (g > 0 ? "+" + g : g < 0 ? "−" + Math.abs(g) : "0") + "</text>"; });
    o += "</g>";
    var rows = d.r.concat([d.m]);
    rows.forEach(function (v, i) {
      var y = Y(i), sig = v[1] > 0 || v[2] < 0;
      if (withLabels) o += '<text class="lbl' + (i === 6 ? " mean" : "") + '" x="0" y="' + (y + 4.5) + '">' + ROWS_S[i] + "</text>";
      o += '<line class="ci" x1="' + X(v[1]) + '" x2="' + X(v[2]) + '" y1="' + y + '" y2="' + y + '"/>';
      o += '<circle class="mk" cx="' + X(v[0]) + '" cy="' + y + '" r="' + (i === 6 ? 6 : 4.5) + '" style="' + (sig ? "fill:var(--s-grade)" : "fill:var(--surface);stroke:var(--s-grade);stroke-width:2") + '"/>';
      if (i === 6) o += '<text class="val" x="' + (X(v[2]) + 8) + '" y="' + (y + 4.5) + '">' + sg(v[0]) + "</text>";
      var th = "<b>" + ROWS[i] + "</b> " + d.n + ": " + sg(v[0]) + " [" + sg(v[1]) + ", " + sg(v[2]) + "]";
      o += '<rect class="hit" x="0" y="' + (y - RH / 2) + '" width="' + W + '" height="' + RH + '" data-tip="' + esc(th) + '" tabindex="0" aria-label="' + esc(th.replace(/<[^>]+>/g, "")) + '"/>';
    });
    return o + "</svg>";
  }
  function diffs() {
    var box = $("#ch-diff"); if (!box) return;
    var W = box.clientWidth, stacked = W < 760, GAPX = 28, LW = 92;
    if (stacked) {
      box.style.gridTemplateColumns = "";
      box.innerHTML = DIFF.map(function (d) { return '<div><p class="m-t">GRADE ' + d.n + "</p>" + diffPanel(d, W, true) + "</div>"; }).join("");
    } else {
      var plot = Math.floor((W - 2 * GAPX - LW - 2 * 8 - 3 * 40) / 3), ws = [LW + plot + 40, 8 + plot + 40, 8 + plot + 40];
      box.style.gridTemplateColumns = ws.map(function (w) { return w + "px"; }).join(" ");
      box.innerHTML = DIFF.map(function (d, j) { return '<div><p class="m-t"' + (j ? ' style="padding-left:8px"' : ' style="padding-left:' + LW + 'px"') + ">GRADE " + d.n + "</p>" + diffPanel(d, ws[j], j === 0) + "</div>"; }).join("");
    }
    bindTips(box);
  }

  function ops() {
    var box = $("#ch-ops"); if (!box) return;
    var W = Math.max(300, box.clientWidth), L = 70, R = 44, T = 10, BH = 18, G = 6, RG = 26;
    var rows = [["SegF1", 34.4, 52.1], ["ClassF1", 76.4, 91.1]];
    var H = T + rows.length * (2 * BH + G) + (rows.length - 1) * RG + 26;
    var X = function (v) { return L + v / 100 * (W - L - R); };
    var o = '<svg viewBox="0 0 ' + W + " " + H + '" width="' + W + '" height="' + H + '"><g class="grid">';
    for (var g = 0; g <= 100; g += 25) o += '<line x1="' + X(g) + '" x2="' + X(g) + '" y1="' + T + '" y2="' + (H - 20) + '"/><text x="' + X(g) + '" y="' + (H - 4) + '" text-anchor="middle">' + g + "</text>";
    o += "</g>";
    var bar = function (x, y, w, h, c) { var r = 4; return '<path d="M' + x + " " + y + "H" + (x + w - r) + "Q" + (x + w) + " " + y + " " + (x + w) + " " + (y + r) + "V" + (y + h - r) + "Q" + (x + w) + " " + (y + h) + " " + (x + w - r) + " " + (y + h) + "H" + x + 'Z" style="fill:' + c + '"/>'; };
    rows.forEach(function (r, i) {
      var y = T + i * (2 * BH + G + RG);
      o += '<text class="lbl" x="0" y="' + (y + BH + G / 2 + 4) + '">' + r[0] + "</text>";
      o += bar(X(0), y, X(r[1]) - X(0), BH, "var(--s-grade)") + '<text class="val" x="' + (X(r[1]) + 6) + '" y="' + (y + BH - 4.5) + '">' + f1(r[1]) + "</text>";
      o += bar(X(0), y + BH + G, X(r[2]) - X(0), BH, "var(--s-clip)") + '<text class="val" x="' + (X(r[2]) + 6) + '" y="' + (y + 2 * BH + G - 4.5) + '">' + f1(r[2]) + "</text>";
      o += '<rect class="hit" x="0" y="' + y + '" width="' + W + '" height="' + (2 * BH + G) + '" data-tip="<b>' + r[0] + "</b> label-free " + f1(r[1]) + " &middot; oracle " + f1(r[2]) + '" tabindex="0" aria-label="' + r[0] + '"/>';
    });
    box.innerHTML = o + "</svg>"; bindTips(box);
    $("#lg-ops").innerHTML = "<span>" + legendKey("square", "var(--s-grade)") + "label-free (GRADE)</span><span>" + legendKey("square", "var(--s-clip)") + "oracle threshold</span>";
  }

  /* ------------------------------------------------------------ ACE widget */
  var aA = $("#a-A"), aP = $("#a-pp"), aN = $("#a-pn");
  function ace() {
    var box = $("#ch-ace"); if (!box || !aA) return;
    var A = +aA.value, pp = +aP.value, pn = +aN.value, J = pp + pn - 1, w = .5 + J * (A - .5);
    $("#o-A").textContent = A.toFixed(2); $("#o-pp").textContent = pp.toFixed(2); $("#o-pn").textContent = pn.toFixed(2);
    $("#a-res").innerHTML = "<b>J = " + J.toFixed(2) + "</b> &rarr; expected agreement <b>" + w.toFixed(2) + "</b> for a true AUROC of " + A.toFixed(2) + ". " +
      (J <= 0 ? "With J &le; 0 the agreement says nothing usable about A: the gate is set to zero." : J < .5 ? "An impure anchor shrinks the signal strongly." : "A pure anchor keeps most of the signal.");
    var W = Math.max(260, box.clientWidth), H = Math.round(Math.min(260, W * .72)), L = 40, R = 14, T = 12, B = 34;
    var X = function (a) { return L + (a - .5) / .5 * (W - L - R); }, Y = function (v) { return T + (1 - v) * (H - T - B); };
    var o = '<svg viewBox="0 0 ' + W + " " + H + '" width="' + W + '" height="' + H + '"><g class="grid">';
    [0, .25, .5, .75, 1].forEach(function (v) { o += '<line x1="' + L + '" x2="' + (W - R) + '" y1="' + Y(v) + '" y2="' + Y(v) + '"/><text x="' + (L - 8) + '" y="' + (Y(v) + 4) + '" text-anchor="end">' + v.toFixed(2).replace(/0$/, "") + "</text>"; });
    [.5, .75, 1].forEach(function (a) { o += '<text x="' + X(a) + '" y="' + (H - B + 18) + '" text-anchor="middle">' + a.toFixed(2).replace(/0$/, "") + "</text>"; });
    o += '</g><text x="' + ((L + W - R) / 2) + '" y="' + (H - 2) + '" text-anchor="middle">true visual AUROC A</text>';
    o += '<path class="ref" d="M' + X(.5) + " " + Y(.5) + "L" + X(1) + " " + Y(1) + '"/><text x="' + (X(1) - 4) + '" y="' + (Y(1) + 16) + '" text-anchor="end">J = 1</text>';
    o += '<path class="area" d="M' + X(.5) + " " + Y(.5) + "L" + X(1) + " " + Y(.5 + J * .5) + "L" + X(1) + " " + Y(.5) + 'Z"/>';
    o += '<path class="line" d="M' + X(.5) + " " + Y(.5) + "L" + X(1) + " " + Y(.5 + J * .5) + '"/>';
    o += '<line class="guide" x1="' + X(A) + '" x2="' + X(A) + '" y1="' + Y(w) + '" y2="' + (H - B) + '"/><line class="guide" x1="' + L + '" x2="' + X(A) + '" y1="' + Y(w) + '" y2="' + Y(w) + '"/>';
    o += '<circle class="mk" cx="' + X(A) + '" cy="' + Y(w) + '" r="6" style="fill:var(--s-grade)"/>';
    o += '<text class="val" x="' + (X(A) + (A > .9 ? -10 : 10)) + '" y="' + (Y(w) - 10) + '" text-anchor="' + (A > .9 ? "end" : "start") + '" style="fill:var(--ink);font-weight:750">E[w] = ' + w.toFixed(2) + "</text>";
    box.innerHTML = o + "</svg>";
  }
  [aA, aP, aN].forEach(function (el) { if (el) el.addEventListener("input", ace); });

  function renderCharts() { dots(); diffs(); ops(); ace(); }
  var vt = $("#show-vlm"); if (vt) vt.addEventListener("change", function () { showVLM = vt.checked; dots(); });
  renderCharts();
  var rz; window.addEventListener("resize", function () { clearTimeout(rz); rz = setTimeout(function () { renderCharts(); }, 120); });

  /* ------------------------------------------------------------ tabs */
  $$(".seg").forEach(function (seg) {
    var tabs = $$('[role="tab"]', seg);
    function act(t, focus) {
      tabs.forEach(function (x) { var on = x === t; x.setAttribute("aria-selected", String(on)); x.tabIndex = on ? 0 : -1; $("#" + x.getAttribute("aria-controls")).hidden = !on; });
      if (focus) t.focus(); renderCharts();
    }
    tabs.forEach(function (t, i) {
      t.addEventListener("click", function () { act(t); });
      t.addEventListener("keydown", function (e) {
        if (e.key === "ArrowRight" || e.key === "ArrowLeft") { e.preventDefault(); act(tabs[(i + (e.key === "ArrowRight" ? 1 : tabs.length - 1)) % tabs.length], true); }
      });
    });
  });

  /* ------------------------------------------------------------ copy */
  $$(".copy").forEach(function (b) {
    b.addEventListener("click", function () {
      var txt = $("#" + b.getAttribute("data-copy")).textContent;
      var done = function () { b.textContent = "Copied"; setTimeout(function () { b.textContent = "Copy"; }, 1600); };
      if (navigator.clipboard) navigator.clipboard.writeText(txt).then(done, done); else done();
    });
  });

  /* ------------------------------------------------------------ explorer */
  (function () {
    var thumbs = $("#thumbs"); if (!thumbs) return;
    var X = "static/explore/x/", items = [], idx = 0, filt = "all", state = {};
    var viewer = $("#viewer"), vImg = $("#v-img"), vMap = $("#v-map"), vGt = $("#v-gt"), handle = $("#v-handle");
    var SHORT = { "KolektorSDD2": "KSDD2", "Magnetic Tile": "Magnetic Tile", "DAGM 2007": "DAGM", "Eyecandies": "Eyecandies", "BTAD": "BTAD" };
    var tl = function (x) { return /^\d+$/.test(x.category) || x.ds === "ksdd2" || x.ds === "mtd" || x.ds === "dagm" || x.ds === "eyecandies" ? (SHORT[x.dataset] || x.dataset) + (/^\d+$/.test(x.category) ? " " + x.category : "") : x.category; };
    var correct = function (x) { return (x.flagged ? 1 : 0) === x.label; };

    function tally() {
      var g = Object.keys(state).filter(function (k) { return state[k].g >= 0; });
      var right = g.filter(function (k) { return state[k].right; }).length;
      var gr = g.filter(function (k) { return state[k].grade; }).length;
      $("#ex-score").innerHTML = g.length ? "You <b>" + right + "/" + g.length + "</b> &middot; GRADE <b>" + gr + "/" + g.length + "</b> on the same images" : "Make a call to start scoring";
    }
    function build() {
      thumbs.innerHTML = items.map(function (x, i) {
        return '<button type="button" role="option" aria-selected="false" data-i="' + i + '" aria-label="' + esc(x.dataset + " " + x.category) + '">' +
          '<img src="' + X + x.key + '_th.webp" alt="" width="192" height="192" loading="lazy" decoding="async"><span class="t-m"></span><span class="t-l">' + esc(tl(x)) + "</span></button>";
      }).join("");
      $$("button", thumbs).forEach(function (b) { b.addEventListener("click", function () { load(+b.getAttribute("data-i")); }); });
      tally();
    }
    function visible() { return items.map(function (x, i) { return i; }).filter(function (i) { return filt === "all" || items[i].suite === filt; }); }
    function setCut(p) { p = Math.max(0, Math.min(100, p)); viewer.style.setProperty("--cut", p + "%"); handle.setAttribute("aria-valuenow", String(Math.round(p))); }

    function hist(x) {
      var box = $("#ex-hist"), W = Math.max(240, box.clientWidth || 300), H = 100, T = 18, B = 22, n = x.hist.length;
      var lo = x.smin, hi = x.smax, X2 = function (v) { return (v - lo) / (hi - lo) * W; };
      var mx = Math.max.apply(null, x.hist), bw = W / n;
      var o = '<svg viewBox="0 0 ' + W + " " + H + '" width="' + W + '" height="' + H + '">';
      x.hist.forEach(function (c, i) {
        var h = c / mx * (H - T - B), x0 = i * bw + 1, mid = lo + (i + .5) / n * (hi - lo);
        if (c) o += '<rect x="' + x0 + '" y="' + (H - B - h) + '" width="' + Math.max(1, bw - 2) + '" height="' + h + '" rx="1.5" style="fill:' + (mid >= x.threshold ? "color-mix(in srgb, var(--faint) 75%, var(--ink))" : "var(--line-2)") + '"/>';
      });
      var tx = X2(x.threshold), sx = X2(x.score);
      o += '<line x1="0" x2="' + W + '" y1="' + (H - B) + '" y2="' + (H - B) + '" class="zero"/>';
      o += '<line x1="' + tx + '" x2="' + tx + '" y1="' + (T - 4) + '" y2="' + (H - B) + '" style="stroke:var(--ink-2);stroke-width:1.2"/>';
      o += '<text x="' + (tx + (tx > W - 90 ? -4 : 4)) + '" y="' + (T - 6) + '" text-anchor="' + (tx > W - 90 ? "end" : "start") + '">threshold</text>';
      o += '<line x1="' + sx + '" x2="' + sx + '" y1="' + (T + 6) + '" y2="' + (H - B) + '" style="stroke:var(--s-grade);stroke-width:2.5;stroke-linecap:round"/>';
      o += '<circle class="mk" cx="' + sx + '" cy="' + (T + 6) + '" r="5" style="fill:var(--s-grade)"/>';
      o += '<text x="0" y="' + (H - 4) + '">lower scores</text><text x="' + W + '" y="' + (H - 4) + '" text-anchor="end">higher scores</text>';
      box.innerHTML = o + "</svg>";
      box.setAttribute("aria-label", "Histogram of the " + x.n + " image scores in this stream; this image's score and the label-free threshold are marked");
    }

    function reveal(g) {
      var x = items[idx], s = state[x.key] || {};
      if (!s.done) { s.done = true; s.g = g; s.right = g >= 0 && g === x.label; s.grade = correct(x); state[x.key] = s; }
      viewer.classList.add("rev"); viewer.classList.toggle("gt", $("#gtt").checked && x.gt);
      $("#guess").hidden = true; $("#tools").hidden = false;
      $("#ex-pre").hidden = true; $("#ex-post").hidden = false;
      var vb = $("#ex-ver"); vb.textContent = x.flagged ? "defective" : "normal"; vb.className = x.flagged ? "def" : "nor";
      hist(x);
      $("#ex-pct").textContent = "Score " + (x.score > 0 ? "+" : "") + x.score.toFixed(2) + " · higher than " + Math.round(x.percentile) + " % of the " + x.n + " images in its stream.";
      var ok = correct(x);
      var gtxt = x.label ? "defective" + (x.defect && x.defect !== "defect" ? " · " + esc(x.defect) : "") : "normal";
      var area = x.label && x.area_pct != null ? "<small>defect area " + (x.area_pct < .1 ? x.area_pct.toFixed(3) : x.area_pct.toFixed(1)) + " % of the image</small>" : "";
      var gw = ok ? '<span class="st r"><i>&#10003;</i>GRADE correct</span>' : '<span class="st w"><i>&#10005;</i>GRADE ' + (x.label ? "missed it" : "false alarm") + "</span>";
      var yw = s.g < 0 ? '<small>You skipped the guess.</small>' : s.right ? '<span class="st r"><i>&#10003;</i>Your call: right</span>' : '<span class="st w"><i>&#10005;</i>Your call: wrong</span>';
      $("#ex-truth").innerHTML = "Ground truth: <b>" + gtxt + "</b>" + area + '<div style="display:flex;flex-wrap:wrap;gap:6px 16px;margin-top:8px">' + gw + yw + "</div>";
      $("#ex-note").textContent = x.note || "";
      var tb = $('button[data-i="' + idx + '"] .t-m', thumbs);
      if (tb && s.g >= 0) { tb.className = "t-m " + (s.right ? "r" : "w"); tb.textContent = s.right ? "✓" : "✕"; }
      tally();
    }

    function load(i) {
      idx = i; var x = items[i];
      $$("button", thumbs).forEach(function (b) { b.setAttribute("aria-selected", String(+b.getAttribute("data-i") === i)); });
      viewer.classList.remove("rev", "gt"); setCut(50);
      vImg.src = X + x.key + ".webp"; vImg.width = x.w; vImg.height = x.h; vImg.alt = x.dataset + " " + x.category + " test image";
      vMap.src = X + x.key + "_map.webp"; vMap.alt = "GRADE anomaly map";
      if (x.gt) { vGt.src = X + x.key + "_gt.webp"; vGt.alt = "ground-truth outline"; vGt.hidden = false; } else { vGt.removeAttribute("src"); vGt.hidden = true; }
      $("#ex-ds").textContent = x.dataset; $("#ex-cat").textContent = x.category.replace(/_/g, " ");
      var su = $("#ex-suite"); su.textContent = x.suite === "untouched" ? "Untouched suite" : "Development suite"; su.className = "tag" + (x.suite === "untouched" ? " unt" : "");
      $("#ex-n").textContent = "stream of " + x.n + " images";
      $("#gtt").disabled = !x.gt;
      var s = state[x.key];
      if (s && s.done) reveal(s.g); else { $("#guess").hidden = false; $("#tools").hidden = true; $("#ex-pre").hidden = false; $("#ex-post").hidden = true; }
      var nx = visible().filter(function (j) { return j > i; })[0];
      if (nx != null) { var p = new Image(); p.src = X + items[nx].key + ".webp"; }
    }

    $$("#guess [data-g]").forEach(function (b) { b.addEventListener("click", function () { reveal(+b.getAttribute("data-g")); }); });
    $("#next").addEventListener("click", function () { var v = visible(), k = v.indexOf(idx); load(v[(k + 1) % v.length]); });
    $("#op").addEventListener("input", function (e) { viewer.style.setProperty("--op", e.target.value / 100); });
    $("#gtt").addEventListener("change", function (e) { viewer.classList.toggle("gt", e.target.checked && items[idx].gt); });
    $$(".ex-filter .chip").forEach(function (c) {
      c.addEventListener("click", function () {
        filt = c.getAttribute("data-f");
        $$(".ex-filter .chip").forEach(function (d) { d.classList.toggle("on", d === c); d.setAttribute("aria-pressed", String(d === c)); });
        var v = visible();
        $$("button", thumbs).forEach(function (b) { b.hidden = v.indexOf(+b.getAttribute("data-i")) < 0; });
        if (v.indexOf(idx) < 0) load(v[0]);
      });
    });
    var drag = false;
    var at = function (e) { var r = viewer.getBoundingClientRect(); setCut((e.clientX - r.left) / r.width * 100); };
    viewer.addEventListener("pointerdown", function (e) { if (!viewer.classList.contains("rev")) return; drag = true; viewer.setPointerCapture(e.pointerId); at(e); });
    viewer.addEventListener("pointermove", function (e) { if (drag) at(e); });
    viewer.addEventListener("pointerup", function () { drag = false; });
    viewer.addEventListener("pointercancel", function () { drag = false; });
    handle.addEventListener("keydown", function (e) {
      var v = +handle.getAttribute("aria-valuenow");
      if (e.key === "ArrowLeft" || e.key === "ArrowRight") { e.preventDefault(); setCut(v + (e.key === "ArrowRight" ? 5 : -5)); }
    });

    fetch("static/explore/explore.json").then(function (r) { return r.json(); }).then(function (j) { items = j; build(); load(0); }).catch(function () {
      $("#ex").innerHTML = '<p class="fine">The examples could not be loaded.</p>';
    });
  })();
})();
