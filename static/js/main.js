/* GRADE project page, v4.0. Vanilla JS, no dependencies. */
(function () {
  "use strict";
  var $ = function (s, r) { return (r || document).querySelector(s); };
  var $$ = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };
  var root = document.documentElement;
  var reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
  var SVGNS = "http://www.w3.org/2000/svg";
  var esc = function (t) { return String(t).replace(/[&<>"]/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]; }); };
  var f1 = function (v) { return (Math.round(v * 10) / 10).toFixed(1); };
  var sg = function (v) { return (v < 0 && f1(Math.abs(v)) !== "0.0" ? "−" : "+") + f1(Math.abs(v)); };   // thesis convention: +0.0

  /* ------------------------------------------------------------ theme */
  var tbtn = $("#theme");
  function syncTheme() { tbtn.setAttribute("aria-label", root.getAttribute("data-theme") === "dark" ? "Switch to light mode" : "Switch to dark mode"); }
  syncTheme();
  tbtn.addEventListener("click", function () {
    var d = root.getAttribute("data-theme") !== "dark";
    var apply = function () {
      root.setAttribute("data-theme", d ? "dark" : "light");
      try { localStorage.setItem("grade-theme", d ? "dark" : "light"); } catch (e) {}
      syncTheme(); renderCharts();
    };
    if (reduce || !document.startViewTransition) { apply(); return; }
    var r = tbtn.getBoundingClientRect();
    root.style.setProperty("--vt-x", (r.left + r.width / 2) + "px"); root.style.setProperty("--vt-y", (r.top + r.height / 2) + "px");
    root.classList.add("vt-theme");
    var vt = document.startViewTransition(apply);
    vt.finished.then(function () { root.classList.remove("vt-theme"); }, function () { root.classList.remove("vt-theme"); });
  });

  /* ------------------------------------------------------------ nav */
  var nav = $("#nav");
  var prog = $("#progress"), ticking = false;
  var onScroll = function () {
    if (ticking) return; ticking = true;
    requestAnimationFrame(function () {
      ticking = false;
      nav.classList.toggle("scrolled", window.scrollY > 8);
      var h = document.documentElement.scrollHeight - window.innerHeight;
      if (prog) prog.style.transform = "scaleX(" + (h > 0 ? Math.min(1, window.scrollY / h) : 0).toFixed(4) + ")";
    });
  };
  onScroll(); window.addEventListener("scroll", onScroll, { passive: true });
  var mb = $("#menu-btn"), menu = $("#menu");
  if (mb && menu) {
    var setMenu = function (open) {
      menu.hidden = !open; mb.setAttribute("aria-expanded", String(open));
      mb.setAttribute("aria-label", open ? "Close the section menu" : "Open the section menu"); nav.classList.toggle("menu-open", open);
    };
    mb.addEventListener("click", function () { setMenu(menu.hidden); });
    $$("a", menu).forEach(function (a) { a.addEventListener("click", function () { setMenu(false); }); });
    document.addEventListener("keydown", function (e) { if (e.key === "Escape" && !menu.hidden) { setMenu(false); mb.focus(); } });
    document.addEventListener("click", function (e) { if (!menu.hidden && !nav.contains(e.target)) setMenu(false); });
    window.addEventListener("resize", function () { if (window.innerWidth > 640 && !menu.hidden) setMenu(false); });
  }
  var links = $$(".nav-in > nav a, .menu a");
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
    var rv = $$(".sec .sec-h, .sec .card, .plate.big, .stagebar, .stagepanel, .mod, .decision, .lim, .tile, .two > div, .thumbs, .ex, .tryown");
    $$(".lims .lim, .tiles .tile").forEach(function (el, i) { el.style.setProperty("--d", (i % 3) * 90 + "ms"); });
    var rIO = new IntersectionObserver(function (es) {
      es.forEach(function (e) { if (e.isIntersecting) { e.target.classList.add("in"); rIO.unobserve(e.target); } });
    }, { rootMargin: "0px 0px -8% 0px" });
    rv.forEach(function (el) {
      var r = el.getBoundingClientRect();
      if (r.top < window.innerHeight) return;           // already visible: never hide it
      el.classList.add("reveal"); rIO.observe(el);
    });
  }

  /* ------------------------------------------------------------ hero numbers: count up once */
  (function () {
    var nums = $$("[data-count]"); if (reduce || !nums.length) return;
    nums.forEach(function (el) {
      var to = +el.getAttribute("data-count"), sign = el.getAttribute("data-sign") || "", t0 = null, D = 1100;
      el.style.minWidth = el.offsetWidth + "px";
      var step = function (ts) {
        if (t0 == null) t0 = ts;
        var u = Math.min(1, (ts - t0) / D), e = 1 - Math.pow(1 - u, 3);
        el.textContent = sign + (to * e).toFixed(1);
        if (u < 1) requestAnimationFrame(step); else el.textContent = sign + to.toFixed(1);
      };
      el.textContent = sign + "0.0"; setTimeout(function () { requestAnimationFrame(step); }, 350);
    });
  })();

  /* ------------------------------------------------------------ motion hero (continuous, no controls) */
  (function () {
    var host = $("#mo-stage"); if (!host) return;
    var fig = $("#motion"), X = "static/explore/x/";
    var S = ["t_s0", "t_s1", "t_s2", "t_s3", "t_s4", "t_s5", "t_s6", "t_s7"], DEF = [1, 0, 0, 0, 1, 0, 1, 0], OKI = [1, 3, 7];
    var DEP = [{ b: "t_d", ov: "t_dmap", d: 1, lv: .92 }, { b: "t_r0", d: 0, lv: .16 }, { b: "hazelnut_th", ov: "hazelnut_map", d: 1, lv: .84 }, { b: "t_r1", d: 0, lv: .12 }];
    var CFG = {
      wide: { W: 1100, H: 372, size: 72, sp: 120, v: 40, bx0: -96, endX: 452, by: 290, gate: 244,
        slots: [[148, 64], [230, 64], [312, 64]], slotS: 64, shelfY: 140,
        lens: [452, 66, 236, 192], q: [574, 110, 104], refs: [[476, 104], [476, 178]], refS: 62, verdict: [570, 228],
        path: [[680, 160], [716, 108], [752, 104], [790, 140]], stu: [790, 100, 178, 82], halo: [784, 94, 190, 94],
        dep: { x0: 800, sp: 150, n: 4, size: 72, by: 290, r0: 840, r1: 900, fade: 46 }, gate2: [878, 204, 100],
        belts: [[0, 556], [790, 1100]],
        caps: [["Unlabelled stream", 24, 316], ["Certified references", 148, 32], ["VLM compares", 520, 40], ["Student runs alone · ~50 ms · no VLM", 790, 316]] },
      compact: { W: 420, H: 470, size: 56, sp: 96, v: 32, bx0: -70, endX: 206, by: 236, gate: 104,
        slots: [[22, 66], [86, 66], [150, 66]], slotS: 52, shelfY: 126,
        lens: [228, 70, 184, 160], q: [312, 104, 86], refs: [[240, 98], [240, 152]], refS: 46, verdict: [300, 214],
        path: [[330, 232], [330, 282], [250, 308], [176, 330]], stu: [20, 296, 168, 70], halo: [14, 290, 180, 82],
        dep: { x0: 196, sp: 118, n: 4, size: 58, by: 388, r0: 224, r1: 276, fade: 34 }, gate2: [254, 318, 82],
        belts: [[0, 270], [196, 420]],
        caps: [["Unlabelled stream", 20, 258], ["Certified references", 22, 38], ["VLM compares", 262, 44], ["~50 ms · no VLM", 24, 382]] }
    };
    var C, k = 1, el = {}, world, t = 0, last = 0, running = false, visible = false;
    var clamp = function (v, a, b) { return v < a ? a : v > b ? b : v; };
    var ease = function (x) { x = clamp(x, 0, 1); return x * x * (3 - 2 * x); };
    var eo = function (x) { x = clamp(x, 0, 1); return 1 - Math.pow(1 - x, 3); };
    var lerp = function (a, b, u) { return a + (b - a) * u; };
    var mod = function (a, n) { return ((a % n) + n) % n; };
    function mk(cls, html, parent) { var d = document.createElement("div"); d.className = cls; if (html) d.innerHTML = html; (parent || world).appendChild(d); return d; }
    function img(src) { return '<img src="' + X + src + '.webp" alt="" draggable="false" decoding="async">'; }
    function put(e, x, y, s, o) { e.style.transform = "translate3d(" + x.toFixed(2) + "px," + y.toFixed(2) + "px,0)" + (s != null && s !== 1 ? " scale(" + s.toFixed(4) + ")" : ""); if (o != null) e.style.opacity = o.toFixed(3); }
    function size(e, w, h) { e.style.width = w + "px"; e.style.height = h + "px"; }

    function build() {
      host.innerHTML = ""; world = mk("mo-world", "", host); size(world, C.W, C.H);
      el = { parts: [], glows: [], ghosts: [], slots: [], pings: [], refs: [], dots: [], deps: [] };
      C.belts.forEach(function (b) { var e = mk("mo-belt", "<i></i>"); size(e, b[1] - b[0], 4); put(e, b[0], C.by + 10); (el.belts = el.belts || []).push(e); });
      if (C.dep.by !== C.by) { put(el.belts[1], C.belts[1][0], C.dep.by + 10); }
      var g = mk("mo-gate"); size(g, 2, C.size + 34); put(g, C.gate + C.size / 2, C.by - C.size - 16, 1, .9);
      var sh = mk("mo-shelf"); size(sh, C.slots[2][0] + C.slotS - C.slots[0][0] + 24, 0); put(sh, C.slots[0][0] - 12, C.shelfY);
      C.slots.forEach(function (p, j) { var e = mk("mo-slot", img(S[OKI[j]]) + '<span class="mo-ping"></span>'); size(e, C.slotS, C.slotS); put(e, p[0], p[1]); el.slots.push(e); el.pings.push(e.lastChild); });
      var L = mk("mo-lens"); size(L, C.lens[2], C.lens[3]); put(L, C.lens[0], C.lens[1]);
      var pth = document.createElementNS(SVGNS, "svg"); pth.setAttribute("class", "mo-path"); pth.setAttribute("width", C.W); pth.setAttribute("height", C.H);
      var P = C.path; pth.innerHTML = '<path d="M' + P[0] + "C" + P[1] + " " + P[2] + " " + P[3] + '"/>'; world.appendChild(pth);
      el.halo = mk("mo-halo"); size(el.halo, C.halo[2], C.halo[3]); put(el.halo, C.halo[0], C.halo[1], 1, 0);
      el.stu = mk("mo-stu", '<span class="ic" aria-hidden="true"><i></i><i></i><i></i><em><b></b><b></b></em></span><span class="tx">Student<small>one image in</small></span>');
      size(el.stu, C.stu[2], C.stu[3]); put(el.stu, C.stu[0], C.stu[1]);
      var g2 = mk("mo-gate"); size(g2, 2, C.gate2[2]); put(g2, C.gate2[0], C.gate2[1], 1, .9); el.gate2 = g2;
      for (var r = 0; r < 2; r++) { var re = mk("mo-ref", img(S[OKI[r]])); size(re, C.refS, C.refS); el.refs.push(re); }
      S.forEach(function (s, i) { var e = mk("mo-part", img(s) + '<span class="mo-glow"></span>'); size(e, C.size, C.size); el.parts.push(e); el.glows.push(e.lastChild); });
      OKI.forEach(function (i) { var e = mk("mo-ghost", img(S[i]) + '<span class="mo-glow" style="opacity:1"></span>'); size(e, C.size, C.size); el.ghosts.push(e); });
      el.q = mk("mo-q", "<img alt=''>"); size(el.q, C.q[2], C.q[2]); el.qimg = el.q.firstChild;
      el.beam = mk("mo-beam"); size(el.beam, 30, C.q[2]);
      el.verdict = mk("mo-verdict", "defective");
      for (var d = 0; d < 10; d++) el.dots.push(mk("mo-dot"));
      DEP.forEach(function (o) {
        var e = mk("mo-dep", img(o.b) + (o.ov ? '<span class="ov">' + img(o.ov) + "</span>" : "") + '<span class="sc"></span>'); size(e, C.dep.size, C.dep.size);
        var tg = mk("mo-tag " + (o.d ? "d" : "ok"), '<span class="bar"><i></i></span><span>' + (o.d ? "defective" : "normal") + "</span>");
        el.deps.push({ e: e, ov: o.ov ? e.querySelector(".ov") : null, oi: o.ov ? e.querySelector(".ov img") : null, sc: e.querySelector(".sc"), tag: tg, bar: tg.querySelector("i"), o: o });
      });
      C.caps.forEach(function (c) { var e = mk("mo-cap", esc(c[0])); put(e, c[1], c[2]); });
      el.qIdx = -1;
    }
    function layout() {
      var cw = host.clientWidth || fig.clientWidth, want = cw >= 760 ? CFG.wide : CFG.compact;
      if (want !== C) { C = want; build(); }
      k = C === CFG.wide ? cw / C.W : Math.min(cw / C.W, 1.35);
      var ox = Math.max(0, (cw - C.W * k) / 2);
      world.style.transform = "translate(" + ox + "px,0) scale(" + k + ")";
      world.style.setProperty("--fs", Math.max(13, 12.5 / k).toFixed(1) + "px");
      host.style.height = Math.round(C.H * k) + "px";
      frame();
    }
    function bez(P, u) {
      var a = 1 - u;
      return [a * a * a * P[0][0] + 3 * a * a * u * P[1][0] + 3 * a * u * u * P[2][0] + u * u * u * P[3][0],
              a * a * a * P[0][1] + 3 * a * a * u * P[1][1] + 3 * a * u * u * P[2][1] + u * u * u * P[3][1]];
    }
    function frame() {
      var n = S.length, Lp = n * C.sp, sz = C.size, top = C.by - sz, qs = C.q[2] / sz, cur = -1, cu = 0;
      el.belts.forEach(function (b) { put(b.firstChild, mod(t * C.v, 26) - 26, 0); });
      for (var i = 0; i < n; i++) {
        var x = C.bx0 + mod(t * C.v + (n - 1 - i) * C.sp, Lp), e = el.parts[i], ok = OKI.indexOf(i);
        if (x < C.endX) { put(e, x, top, 1, x < C.bx0 + 30 ? clamp((x - C.bx0) / 30, 0, 1) : 1); }
        else if (x < C.endX + C.sp) { cur = i; cu = (x - C.endX) / C.sp; put(e, x, top, 1, 0); }
        else put(e, x, top, 1, 0);
        el.glows[i].style.opacity = ok < 0 ? 0 : clamp((x - C.gate) / 36, 0, 1).toFixed(3);
        if (ok >= 0) {
          var gx = (x - C.gate) / 92, gh = el.ghosts[ok], sl = C.slots[ok];
          if (gx > 0 && gx < 1) {
            var u = ease(gx / .86), s = lerp(1, C.slotS / sz, u);
            put(gh, lerp(C.gate, sl[0], u), lerp(top, sl[1], u) - Math.sin(Math.PI * u) * 26 * (sz / 72), s, gx < .82 ? 1 : (1 - gx) / .18);
          } else put(gh, sl[0], sl[1], 1, 0);
          var pg = x - C.gate - 80, pv = pg > 0 && pg < 70 ? 1 - pg / 70 : 0;
          put(el.pings[ok], 0, 0, 1 + (1 - pv) * .28, pv * .9);
        }
      }
      // lens phase of the current part
      var q = el.q, qx = C.q[0], qy = C.q[1];
      if (cur >= 0) {
        if (el.qIdx !== cur) { el.qIdx = cur; el.qimg.src = X + S[cur] + ".webp"; el.verdict.textContent = DEF[cur] ? "defective" : "normal"; el.verdict.className = "mo-verdict" + (DEF[cur] ? "" : " ok"); }
        var m = ease(cu / .16), qo = cu < .86 ? 1 : 1 - (cu - .86) / .14;
        put(q, lerp(C.endX, qx, m), lerp(top, qy, m) - Math.sin(Math.PI * m) * 18, lerp(sz / C.q[2], 1, m), qo);
        q.style.boxShadow = OKI.indexOf(cur) >= 0 && cu < .9 ? "0 0 0 2.5px var(--acc-hi), 0 18px 34px -16px rgba(0,0,0,.55)" : "";
        var ri = ease((cu - .1) / .2) * (1 - ease((cu - .84) / .14));
        for (var r = 0; r < 2; r++) { var from = C.slots[r], to = C.refs[r]; put(el.refs[r], lerp(from[0], to[0], ri), lerp(from[1], to[1], ri), lerp(C.slotS, C.refS, ri) / C.refS, ri > .02 ? 1 : 0); }
        var bu = (cu - .3) / .28;
        put(el.beam, qx - 15 + clamp(bu, 0, 1) * C.q[2], qy, 1, bu > 0 && bu < 1 ? Math.sin(Math.PI * bu) : 0);
        var vo = clamp((cu - .56) / .06, 0, 1) * (cu < .86 ? 1 : 1 - (cu - .86) / .1);
        put(el.verdict, C.verdict[0], C.verdict[1] + (1 - eo((cu - .56) / .1)) * 8, 1, clamp(vo, 0, 1));
        for (var d = 0; d < el.dots.length; d++) {
          var s2 = (cu - .58 - d * .022) / .26;
          if (s2 > 0 && s2 < 1) { var pt = bez(C.path, ease(s2)); put(el.dots[d], pt[0], pt[1], .6 + .5 * Math.sin(Math.PI * s2), Math.sin(Math.PI * s2)); }
          else el.dots[d].style.opacity = 0;
        }
        var pu = clamp((cu - .78) / .22, 0, 1), pulse = Math.sin(Math.PI * pu);
        put(el.halo, C.halo[0], C.halo[1], 1 + pulse * .015, pulse * .9);
        put(el.stu, C.stu[0], C.stu[1], 1 + pulse * .025);
      }
      // deployment: new parts pass under the student, the map sweeps over them
      var D = C.dep, Ld = D.n * D.sp, dtop = D.by - D.size, anyIn = 0;
      for (var j = 0; j < el.deps.length; j++) {
        var it = el.deps[j], dx = D.x0 + mod(t * C.v + (D.n - 1 - j) * D.sp, Ld), p = clamp((dx - D.r0) / (D.r1 - D.r0), 0, 1);
        put(it.e, dx, dtop, 1, dx > C.W ? 0 : clamp((dx - D.x0) / D.fade, 0, 1));
        if (it.ov) { put(it.ov, (p - 1) * D.size, 0); put(it.oi, (1 - p) * D.size, 0); }
        put(it.sc, p * (D.size - 2), 0, 1, p > 0 && p < 1 ? 1 : 0);
        if (p > 0 && p < 1) anyIn = 1;
        var tp = eo((dx - D.r1) / 46);
        var tfade = clamp((C.W - 104 - dx) / 30, 0, 1);
        put(it.tag, dx, dtop - 26 * (D.size / 72) - (1 - tp) * 6, 1, dx > D.r1 ? tp * tfade : 0);
        it.bar.style.transform = "scaleX(" + (it.o.lv * eo((dx - D.r1) / 70)).toFixed(3) + ")";
      }
      el.gate2.style.opacity = (.55 + .45 * anyIn).toFixed(2);
    }
    function tick(now) {
      if (!running) return;
      var dt = last ? Math.min(.05, (now - last) / 1000) : 0; last = now; t += dt; frame();
      requestAnimationFrame(tick);
    }
    function sync() {
      var go = visible && !document.hidden && !reduce;
      if (go && !running) { running = true; last = 0; requestAnimationFrame(tick); } else if (!go) running = false;
    }
    C = null; layout();
    if (reduce) { fig.classList.add("static"); t = (C.endX + .74 * C.sp - C.bx0 - 7 * C.sp) / C.v; frame(); }
    var rT; window.addEventListener("resize", function () { clearTimeout(rT); rT = setTimeout(layout, 80); });
    document.addEventListener("visibilitychange", sync);
    if ("IntersectionObserver" in window) new IntersectionObserver(function (es) { visible = es[0].isIntersecting; sync(); }, { threshold: .05 }).observe(fig);
    else { visible = true; sync(); }
    window.__gradeMotion = { time: function () { return t; } };
  })();

  /* ------------------------------------------------------------ thesis figures + stages */
  (function () {
    var tpl = $("#stages"); if (!tpl) return;
    var data = Array.prototype.slice.call((tpl.content || tpl).querySelectorAll("div")).map(function (d) {
      return { f: d.getAttribute("data-f"), h: +d.getAttribute("data-h"), t: d.getAttribute("data-t"), n: d.getAttribute("data-n"), l: d.getAttribute("data-l"), p: d.innerHTML };
    });
    var btns = $$(".stagebar button"), im = $("#st-img"), cap = $("#archcap");
    function setImg(node, f, h, alt) {
      if (node.getAttribute("data-f") === f) return;
      node.setAttribute("data-f", f);
      var nx = new Image(); nx.src = "static/fig/" + f + ".webp";
      node.classList.add("fading");
      var swap = function () { node.src = "static/fig/" + f + ".webp"; node.srcset = "static/fig/" + f + ".webp 1200w, static/fig/" + f + "@2x.webp 2400w"; node.height = h; node.alt = alt; node.classList.remove("fading"); };
      if (nx.complete) setTimeout(swap, 180); else { nx.onload = swap; nx.onerror = swap; }
    }
    function sel(i, anim) {
      btns.forEach(function (b) { var on = +b.getAttribute("data-st") === i; b.setAttribute("aria-selected", String(on)); b.tabIndex = on ? 0 : -1; });
      var d = data[i];
      $("#ac-k").innerHTML = d.t; $("#ac-p").innerHTML = d.p; $("#ac-n").innerHTML = d.n; $("#ac-l").innerHTML = d.l;
      setImg(im, d.f, d.h, d.t.replace(/&middot;/g, "·").replace(/<[^>]+>/g, "") + " (thesis figure)");
      if (anim) { cap.classList.remove("swap"); void cap.offsetWidth; cap.classList.add("swap"); }
    }
    btns.forEach(function (b, j) {
      b.addEventListener("click", function () { sel(+b.getAttribute("data-st"), true); });
      b.addEventListener("keydown", function (e) {
        var k = e.key, n = btns.length, to = k === "ArrowRight" || k === "ArrowDown" ? (j + 1) % n : k === "ArrowLeft" || k === "ArrowUp" ? (j + n - 1) % n : k === "Home" ? 0 : k === "End" ? n - 1 : -1;
        if (to < 0) return; e.preventDefault(); btns[to].focus(); sel(+btns[to].getAttribute("data-st"), true);
      });
    });
    im.setAttribute("data-f", "stage_comparative");
    var k0 = btns.filter(function (b) { return b.classList.contains("key"); })[0];
    sel(k0 ? +k0.getAttribute("data-st") : 0, false);
    var bgt = $("#bgdata"), bgImg = $("#bg-img"), bgCap = $("#bg-cap");
    if (bgt && bgImg) {
      var BG = Array.prototype.slice.call((bgt.content || bgt).querySelectorAll("div"));
      var bgTabs = $$(".bgtabs button");
      var bgSel = function (i) {
        var d = BG[i]; bgTabs.forEach(function (b, j) { b.setAttribute("aria-selected", String(j === i)); b.tabIndex = j === i ? 0 : -1; });
        setImg(bgImg, d.getAttribute("data-f"), +d.getAttribute("data-h"), d.getAttribute("data-a") + " (thesis figure)");
        bgCap.innerHTML = d.innerHTML;
      };
      bgTabs.forEach(function (b, j) {
        b.addEventListener("click", function () { bgSel(j); });
        b.addEventListener("keydown", function (e) {
          var n = bgTabs.length, to = e.key === "ArrowRight" ? (j + 1) % n : e.key === "ArrowLeft" ? (j + n - 1) % n : -1;
          if (to < 0) return; e.preventDefault(); bgTabs[to].focus(); bgSel(to);
        });
      });
      bgSel(0);
    }
    var tabs = $$(".figtabs:not(.bgtabs) button"), ov = $("#ov-img"), ovc = $("#ov-cap");
    var OV = { overview: [734, "GRADE architecture (thesis figure): the offline teacher on the unlabelled stream and the deployed student.", "Thesis figure &middot; offline teacher, modules a and b (top), and deployed student, modules c and d (bottom). The badges number the pipeline steps in execution order."],
               teaser: [566, "GRADE in one picture (thesis teaser figure): VLM teacher with self-certified references offline, cloud-free student at deployment.", "Thesis figure &middot; GRADE in one picture, including a logical anomaly (MVTec LOCO AD) that only the comparison detects."] };
    ov.setAttribute("data-f", "overview");
    tabs.forEach(function (b) {
      b.addEventListener("click", function () {
        var f = b.getAttribute("data-fig");
        tabs.forEach(function (o) { o.setAttribute("aria-selected", String(o === b)); });
        setImg(ov, f, OV[f][0], OV[f][1]); ovc.innerHTML = OV[f][2];
      });
    });
  })();

  /* ------------------------------------------------------------ lightbox (zoom + pan, pinch) */
  (function () {
    var dlg = $("#lightbox"); if (!dlg || !dlg.showModal) return;
    var view = $("#lb-view"), img = $("#lb-img"), s = 1, x = 0, y = 0, fit = 1, ptrs = {}, start = null;
    function apply() { img.style.transform = "translate3d(" + x + "px," + y + "px,0) scale(" + s + ")"; }
    function clampPan() {
      var W = view.clientWidth, H = view.clientHeight, w = img.naturalWidth * s, h = img.naturalHeight * s;
      x = w <= W ? (W - w) / 2 : Math.min(0, Math.max(W - w, x)); y = h <= H ? (H - h) / 2 : Math.min(0, Math.max(H - h, y));
    }
    function doFit() {
      var W = view.clientWidth, H = view.clientHeight;
      fit = Math.min((W - 32) / img.naturalWidth, (H - 120) / img.naturalHeight); s = fit; clampPan(); apply();
    }
    function zoomAt(f, cx, cy) {
      var ns = Math.max(fit, Math.min(fit * 6, s * f)); x = cx - (cx - x) * (ns / s); y = cy - (cy - y) * (ns / s); s = ns; clampPan(); apply();
    }
    function open(src) {
      img.onload = function () { doFit(); }; img.src = src.replace(/\.webp$/, "@2x.webp");
      dlg.showModal(); document.body.style.overflow = "hidden";
    }
    dlg.addEventListener("close", function () { document.body.style.overflow = ""; });
    $$("[data-zoom]").forEach(function (b) { b.addEventListener("click", function () { var i = b.querySelector("img"); open(i.getAttribute("src")); }); });
    $("#lb-x").addEventListener("click", function () { dlg.close(); });
    $("#lb-fit").addEventListener("click", doFit);
    $("#lb-in").addEventListener("click", function () { zoomAt(1.5, view.clientWidth / 2, view.clientHeight / 2); });
    $("#lb-out").addEventListener("click", function () { zoomAt(1 / 1.5, view.clientWidth / 2, view.clientHeight / 2); });
    view.addEventListener("wheel", function (e) { e.preventDefault(); var r = view.getBoundingClientRect(); zoomAt(Math.exp(-e.deltaY * .0018), e.clientX - r.left, e.clientY - r.top); }, { passive: false });
    view.addEventListener("dblclick", function (e) { var r = view.getBoundingClientRect(); if (s > fit * 1.05) doFit(); else zoomAt(2.5, e.clientX - r.left, e.clientY - r.top); });
    view.addEventListener("pointerdown", function (e) { view.setPointerCapture(e.pointerId); ptrs[e.pointerId] = [e.clientX, e.clientY]; start = null; view.classList.add("drag"); });
    view.addEventListener("pointermove", function (e) {
      if (!ptrs[e.pointerId]) return;
      var prev = ptrs[e.pointerId], ids = Object.keys(ptrs); ptrs[e.pointerId] = [e.clientX, e.clientY];
      if (ids.length === 1) { x += e.clientX - prev[0]; y += e.clientY - prev[1]; clampPan(); apply(); return; }
      var a = ptrs[ids[0]], b = ptrs[ids[1]], dist = Math.hypot(a[0] - b[0], a[1] - b[1]), r = view.getBoundingClientRect();
      if (start) zoomAt(dist / start, (a[0] + b[0]) / 2 - r.left, (a[1] + b[1]) / 2 - r.top);
      start = dist;
    });
    var up = function (e) { delete ptrs[e.pointerId]; start = null; if (!Object.keys(ptrs).length) view.classList.remove("drag"); };
    view.addEventListener("pointerup", up); view.addEventListener("pointercancel", up);
    window.addEventListener("resize", function () { if (dlg.open) doFit(); });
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
    if (shape === "tdown") { var t = r * 1.2; return '<path class="mk" d="M' + x + " " + (y + t) + "L" + (x + t) + " " + (y - t * .8) + "L" + (x - t) + " " + (y - t * .8) + 'Z" style="' + st + '"/>'; }
    if (shape === "diamond") { var d = r * 1.25; return '<path class="mk" d="M' + x + " " + (y - d) + "L" + (x + d) + " " + y + "L" + x + " " + (y + d) + "L" + (x - d) + " " + y + 'Z" style="' + st + '"/>'; }
    var h = r * 1.2; return '<path class="mk" d="M' + x + " " + (y - h) + "L" + (x + h) + " " + (y + h * .8) + "L" + (x - h) + " " + (y + h * .8) + 'Z" style="' + st + '"/>';
  };
  var tagMk = function (m, k, i) { return m.replace('class="mk"', 'class="mk"' + (k ? ' data-s="' + k + '"' : "")).replace('style="', 'style="--i:' + i + ";"); };
  var legendKey = function (shape, color, hollow) { return '<svg viewBox="-7 -7 14 14">' + marker(shape, 0, 0, 5, color, hollow).replace('class="mk"', "") + "</svg>"; };

  var ROWS = ["Real-IAD Var-20", "Real-IAD Var-B", "Magnetic Tile", "DAGM", "KolektorSDD2", "Eyecandies", "Mean of six"];
  var ROWS_S = ["Var-20", "Var-B", "MTD", "DAGM", "KSDD2", "Eyecandies", "Mean"];
  var SERIES = [
    { k: "clip", n: "AnomalyCLIP", c: "var(--s-clip)", sh: "triangle", v: [72.6, 75.8, 70.5, 97.7, 93.9, 65.6, 79.4] },
    { k: "vfm", n: "AnomalyVFM", c: "var(--s-vfm)", sh: "diamond", v: [85.2, 83.8, 74.5, 99.9, 97.3, 85.8, 87.8] },
    { k: "musc", n: "MuSc", c: "var(--s-musc)", sh: "square", v: [86.6, 86.5, 82.2, 98.9, 95.5, 81.4, 88.5] },
    { k: "musc2", n: "MuSc-V2", c: "var(--s-musc2)", sh: "tdown", v: [85.5, 83.2, 83.9, 91.4, 97.0, 85.6, 87.8] },
    { k: "blind", n: "Blind VLM", c: "var(--s-vlm)", sh: "circle", hollow: true, vlm: true, v: [88.8, 87.3, 83.3, 93.9, 96.6, 75.5, 87.6] },
    { k: "comp", n: "Semantic expert", c: "var(--s-vlm)", sh: "square", hollow: true, vlm: true, v: [92.2, 91.1, 84.1, 99.9, 94.8, 74.9, 89.5] },
    { k: "grade", n: "GRADE", c: "var(--s-grade)", sh: "circle", big: true, v: [93.4, 92.4, 85.9, 99.9, 96.2, 78.9, 91.1] }
  ];
  var showVLM = false;

  function dots() {
    var box = $("#ch-dots"); if (!box || !box.clientWidth) return;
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
      ser.forEach(function (s) { o += tagMk(marker(s.sh, X(s.v[i]), y, s.big ? 7 : 5.5, s.c, s.hollow), s.k, i); });
      if (i === 6) o += '<text class="val" x="' + (X(ser[ser.length - 1].v[6]) + 12) + '" y="' + (y + 4.5) + '">' + f1(ser[ser.length - 1].v[6]) + "</text>";
      var tipH = "<b>" + esc(rn) + "</b><br>" + ser.slice().reverse().map(function (s) { return esc(s.n) + " " + f1(s.v[i]); }).join(" &middot; ");
      o += '<rect class="hit" x="0" y="' + (y - RH / 2) + '" width="' + W + '" height="' + RH + '" data-tip="' + esc(tipH) + '" tabindex="0" aria-label="' + esc(rn) + '"/>';
    });
    o += "</svg>";
    box.innerHTML = o; bindTips(box);
    var lg = $("#lg-dots");
    lg.innerHTML = ser.slice().reverse().map(function (s) { return '<span tabindex="0" data-s="' + s.k + '">' + legendKey(s.sh, s.c, s.hollow) + esc(s.n) + " <em>" + f1(s.v[6]) + "</em></span>"; }).join("");
    $$("[data-s]", lg).forEach(function (sp) {
      var on = function () { highlight(box, sp.getAttribute("data-s")); lg.classList.add("hl"); sp.classList.add("on"); };
      var off = function () { highlight(box, null); lg.classList.remove("hl"); sp.classList.remove("on"); };
      sp.addEventListener("mouseenter", on); sp.addEventListener("focus", on); sp.addEventListener("mouseleave", off); sp.addEventListener("blur", off);
    });
  }
  function highlight(box, k) {
    box.classList.toggle("hl", !!k);
    $$(".mk[data-s]", box).forEach(function (m) { m.classList.toggle("dim", !!k && m.getAttribute("data-s") !== k); });
  }

  var DIFF = [
    { n: "vs MuSc", m: [2.6, 1.4, 3.7], r: [[6.8, 5.3, 8.3], [5.9, 4.6, 7.1], [3.7, 1.0, 6.2], [1.0, .8, 1.4], [.7, -1.8, 3.3], [-2.5, -8.5, 3.1]] },
    { n: "vs MuSc-V2", m: [3.3, 2.3, 4.4], r: [[7.9, 6.4, 9.5], [9.2, 7.7, 10.8], [2.0, -.6, 4.6], [8.5, 7.7, 9.5], [-.8, -3.0, 1.0], [-6.7, -11.5, -2.1]] },
    { n: "vs AnomalyVFM", m: [3.3, 2.4, 4.3], r: [[8.2, 7.0, 9.4], [8.6, 7.2, 10.0], [11.4, 9.6, 13.2], [0, -.1, .2], [-1.1, -2.8, .2], [-6.9, -12.2, -1.8]] },
    { n: "vs AnomalyCLIP", m: [11.7, 10.5, 13.1], r: [[20.8, 19.0, 22.6], [16.6, 14.8, 18.5], [15.4, 12.3, 18.4], [2.2, 1.7, 2.7], [2.3, -1.2, 5.7], [13.3, 7.6, 19.2]] }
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
      o += '<line class="ci" style="--i:' + i + '" x1="' + X(v[1]) + '" x2="' + X(v[2]) + '" y1="' + y + '" y2="' + y + '"/>';
      o += '<circle class="mk" cx="' + X(v[0]) + '" cy="' + y + '" r="' + (i === 6 ? 6 : 4.5) + '" style="--i:' + i + ';' + (sig ? "fill:var(--s-grade)" : "fill:var(--surface);stroke:var(--s-grade);stroke-width:2") + '"/>';
      if (i === 6) o += '<text class="val" x="' + (X(v[2]) + 8) + '" y="' + (y + 4.5) + '">' + sg(v[0]) + "</text>";
      var th = "<b>" + ROWS[i] + "</b> " + d.n + ": " + sg(v[0]) + " [" + sg(v[1]) + ", " + sg(v[2]) + "]";
      o += '<rect class="hit" x="0" y="' + (y - RH / 2) + '" width="' + W + '" height="' + RH + '" data-tip="' + esc(th) + '" tabindex="0" aria-label="' + esc(th.replace(/<[^>]+>/g, "")) + '"/>';
    });
    return o + "</svg>";
  }
  function diffs() {
    var box = $("#ch-diff"); if (!box) return;
    var W = box.clientWidth, n = DIFF.length, GAPX = 28, LW = 92, PAD = 8, RR = 40;
    if (!W) return;                                   // hidden tab: render when shown
    var cols = W >= 1040 ? n : W >= 620 ? 2 : 1;
    if (cols === 1) {
      box.style.gridTemplateColumns = "";
      box.innerHTML = DIFF.map(function (d) { return '<div><p class="m-t">GRADE ' + d.n + "</p>" + diffPanel(d, W, true) + "</div>"; }).join("");
    } else {
      var plot = Math.floor((W - (cols - 1) * GAPX - LW - (cols - 1) * PAD - cols * RR) / cols), ws = [];
      for (var c = 0; c < cols; c++) ws.push((c ? PAD : LW) + plot + RR);
      box.style.gridTemplateColumns = ws.map(function (w) { return w + "px"; }).join(" ");
      box.innerHTML = DIFF.map(function (d, j) { var c = j % cols; return '<div><p class="m-t" style="padding-left:' + (c ? PAD : LW) + 'px">GRADE ' + d.n + "</p>" + diffPanel(d, ws[c], c === 0) + "</div>"; }).join("");
    }
    bindTips(box);
  }

  function ops() {
    var box = $("#ch-ops"); if (!box || !box.clientWidth) return;
    var W = Math.max(300, box.clientWidth), L = 70, R = 44, T = 10, BH = 18, G = 6, RG = 26;
    var rows = [["SegF1", 34.7, 51.0], ["ClassF1", 76.6, 91.3]];    var H = T + rows.length * (2 * BH + G) + (rows.length - 1) * RG + 26;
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
      o += '<rect class="hit" x="0" y="' + y + '" width="' + W + '" height="' + (2 * BH + G) + '" data-tip="<b>' + r[0] + "</b> label-free " + f1(r[1]) + " &middot; best threshold in hindsight " + f1(r[2]) + '" tabindex="0" aria-label="' + r[0] + '"/>';
    });
    box.innerHTML = o + "</svg>"; bindTips(box);
    $("#lg-ops").innerHTML = "<span>" + legendKey("square", "var(--s-grade)") + "label-free (GRADE)</span><span>" + legendKey("square", "var(--s-clip)") + "best threshold in hindsight</span>";
  }

  /* decomposition of the generalisation-suite result (thesis decomposition table), drawn as branches:
     each node is compared with its reference node `ref` (difference and paired 95 % CI in `c`).
     Branch "rec": recurrence-selected memory; branch "vlm": memory selected by the VLM.
     Nodes with hide: true are placeholders for follow-up results; a branch heading is drawn only when
     more than one branch has more than one visible node. */
  var NODES = [
    { id: "rec", b: "rec", n: "Recurrence-selected memory", s: "Recurrence memory", d: "no VLM in the selection", v: 90.5 },
    { id: "recd", b: "rec", ref: "rec", n: "Dense student, recurrence memory", s: "Recurrence-distilled", d: "distillation", v: null, c: null, hide: true },
    { id: "vlm", b: "vlm", ref: "rec", n: "VLM-selected memory (module b)", s: "VLM-selected memory", d: "selection", v: 91.9, c: [1.4, .8, 2.0] },
    { id: "dense", b: "vlm", ref: "vlm", n: "Dense student (module c)", s: "Dense student", d: "distillation", v: 92.4, c: [.5, 0, 1.1] },
    { id: "fused", b: "vlm", ref: "dense", n: "Fused with the image heads (module d)", s: "Fused student", d: "fusion", v: 91.0, c: [-1.4, -2.1, -.7] },
    { id: "final", b: "vlm", ref: "fused", n: "GRADE", s: "GRADE", d: "group-aware folds, two-scale branch, thresholds", ds: "group folds, two-scale, thresholds", v: 91.1, c: [.1, 0, .1], big: true }
  ];
  var BRANCH = { rec: "Memory selected by recurrence", vlm: "Memory selected by the VLM" };
  function steps() {
    var box = $("#ch-steps"); if (!box || !box.clientWidth) return;
    var vis = NODES.filter(function (st) { return !st.hide && st.v != null; });
    var per = {}; vis.forEach(function (st) { per[st.b] = (per[st.b] || 0) + 1; });
    var heads = Object.keys(per).filter(function (k) { return per[k] > 1; }).length > 1;
    var rows = []; vis.forEach(function (st, i) { if (heads && (!i || vis[i - 1].b !== st.b)) rows.push({ head: st.b }); rows.push(st); });
    var W = Math.max(300, box.clientWidth), narrow = W < 620, L = narrow ? 10 : 300, R = 46, T = 26, RH = narrow ? 70 : 46, DY = narrow ? 18 : 0, HH = 30;
    var ys = [], yy = T; rows.forEach(function (r, i) { if (r.head) { if (i) yy += 14; ys.push(yy + 18); yy += HH; } else { ys.push(yy + RH / 2 + DY); yy += RH; } });
    var H = yy + 4, x0 = 89, x1 = 93, X = function (v) { return L + (v - x0) / (x1 - x0) * (W - L - R); };
    var at = {}; rows.forEach(function (r, i) { if (!r.head) at[r.id] = { x: X(r.v), y: ys[i] }; });
    var o = '<svg viewBox="0 0 ' + W + " " + H + '" width="' + W + '" height="' + H + '"><g class="grid">';
    for (var g = 89; g <= 93; g++) o += '<line x1="' + X(g) + '" x2="' + X(g) + '" y1="' + (T - 6) + '" y2="' + (H - 4) + '"/><text x="' + X(g) + '" y="' + (T - 12) + '" text-anchor="middle">' + g + "</text>";
    o += "</g>";
    var stp = "", mks = "", hits = "", k = 0;
    rows.forEach(function (st, i) {
      var y = ys[i];
      if (st.head) { o += '<text class="lbl mean" x="0" y="' + y + '">' + esc(BRANCH[st.head]) + "</text>"; return; }
      var x = X(st.v), r0 = st.ref && at[st.ref]; k++;
      if (r0) stp += '<path class="step" pathLength="1" style="--i:' + k + '" d="M' + r0.x + " " + r0.y + "V" + y + "H" + x + '"/>';
      var ly = narrow ? y - 34 : y - 3;
      o += '<text class="lbl' + (st.big ? " mean" : "") + '" x="0" y="' + ly + '">' + esc(narrow ? st.s : st.n) + "</text>";
      var ci = st.c ? " " + sg(st.c[0]) + " [" + sg(st.c[1]) + ", " + sg(st.c[2]) + "]" : "";
      var dl = st.d + ci, dv = (narrow && st.ds ? st.ds : st.d) + ci;
      o += '<text class="sub" x="0" y="' + (ly + 17) + '">' + esc(dv) + "</text>";
      mks += '<circle class="mk" cx="' + x + '" cy="' + y + '" r="' + (st.big ? 7.5 : 6) + '" style="--i:' + k + ';fill:' + (st.ref ? "var(--s-grade)" : "var(--surface);stroke:var(--s-grade);stroke-width:2") + '"/>';
      o += '<text class="val" x="' + (x + 12) + '" y="' + (y + 4.5) + '">' + f1(st.v) + "</text>";
      var th = "<b>" + esc(st.n) + "</b> " + f1(st.v) + (st.c ? " &middot; " + esc(dl) : "");
      hits += '<rect class="hit" x="0" y="' + (y - RH / 2) + '" width="' + W + '" height="' + RH + '" data-tip="' + esc(th) + '" tabindex="0" aria-label="' + esc(th.replace(/<[^>]+>/g, "")) + '"/>';
    });
    box.innerHTML = o.replace("</g>", "</g>" + stp) + mks + hits + "</svg>"; bindTips(box);
  }

  var DEV = [["MVTec AD", 99.4, 99.3], ["VisA", 96.4, 95.8], ["MVTec AD 2", 65.9, 66.5], ["MPDD", 93.2, 93.0], ["BTAD", 97.1, 96.9], ["Mean of five", 90.4, 90.3]];
  function dev() {
    var box = $("#ch-dev"); if (!box || !box.clientWidth) return;
    var W = Math.max(300, box.clientWidth), narrow = W < 560, L = narrow ? 92 : 130, R = 46, T = 26, RH = 34, BH = 14, GAP = 12;
    var H = T + RH * DEV.length + GAP + 16, X = function (v) { return L + (v - 50) / 50 * (W - L - R); };
    var Y = function (i) { return T + RH * i + RH / 2 + (i === DEV.length - 1 ? GAP : 0); };
    var o = '<svg viewBox="0 0 ' + W + " " + H + '" width="' + W + '" height="' + H + '">';
    var lastY = Y(DEV.length - 1);
    o += '<rect class="rowbg" x="' + (L - 10) + '" y="' + (lastY - RH / 2 + 2) + '" width="' + (W - L - R + 20) + '" height="' + (RH - 4) + '" rx="10"/><g class="grid">';
    for (var g = 50; g <= 100; g += 10) o += '<line x1="' + X(g) + '" x2="' + X(g) + '" y1="' + (T - 6) + '" y2="' + (H - 18) + '"/><text x="' + X(g) + '" y="' + (T - 12) + '" text-anchor="middle">' + g + "</text>";
    o += '</g><text x="' + X(50) + '" y="' + (H - 2) + '">50 = chance</text>';
    DEV.forEach(function (d, i) {
      var y = Y(i), x = X(d[1]), r = 4, x0 = X(50), last = i === DEV.length - 1;
      o += '<text class="lbl' + (last ? " mean" : "") + '" x="0" y="' + (y + 4.5) + '">' + esc(narrow && last ? "Mean" : d[0]) + "</text>";
      o += '<path class="bar" style="--i:' + i + '" d="M' + x0 + " " + (y - BH / 2) + "H" + (x - r) + "Q" + x + " " + (y - BH / 2) + " " + x + " " + (y - BH / 2 + r) + "V" + (y + BH / 2 - r) + "Q" + x + " " + (y + BH / 2) + " " + (x - r) + " " + (y + BH / 2) + "H" + x0 + 'Z"/>';
      o += '<text class="val" x="' + (x + 8) + '" y="' + (y + 4.5) + '">' + f1(d[1]) + "</text>";
      var th = "<b>" + esc(d[0]) + "</b> GRADE " + f1(d[1]) + " &middot; SF " + f1(d[2]);
      o += '<rect class="hit" x="0" y="' + (y - RH / 2) + '" width="' + W + '" height="' + RH + '" data-tip="' + esc(th) + '" tabindex="0" aria-label="' + esc(th.replace(/<[^>]+>/g, "")) + '"/>';
    });
    box.innerHTML = o + "</svg>"; bindTips(box);
  }

  var HELD = [["MuSc", 81.6, "var(--s-musc)"], ["MuSc-V2", 82.7, "var(--s-musc2)"], ["GRADE", 92.5, "var(--s-grade)"]];
  function held() {
    var box = $("#ch-held"); if (!box || !box.clientWidth) return;
    var W = Math.max(300, box.clientWidth), narrow = W < 560, L = narrow ? 76 : 110, R = 46, T = 26, RH = 38, BH = 16;
    var H = T + RH * HELD.length + 16, x0v = 70, X = function (v) { return L + (v - x0v) / (100 - x0v) * (W - L - R); };
    var o = '<svg viewBox="0 0 ' + W + " " + H + '" width="' + W + '" height="' + H + '"><g class="grid">';
    for (var g = 70; g <= 100; g += 10) o += '<line x1="' + X(g) + '" x2="' + X(g) + '" y1="' + (T - 6) + '" y2="' + (H - 12) + '"/><text x="' + X(g) + '" y="' + (T - 12) + '" text-anchor="middle">' + g + "</text>";
    o += "</g>";
    HELD.forEach(function (d, i) {
      var y = T + RH * i + RH / 2, x = X(d[1]), r = 4, xa = X(x0v), last = i === HELD.length - 1;
      o += '<text class="lbl' + (last ? " mean" : "") + '" x="0" y="' + (y + 4.5) + '">' + esc(d[0]) + "</text>";
      o += '<path class="bar" style="--i:' + i + ";fill:" + d[2] + '" d="M' + xa + " " + (y - BH / 2) + "H" + (x - r) + "Q" + x + " " + (y - BH / 2) + " " + x + " " + (y - BH / 2 + r) + "V" + (y + BH / 2 - r) + "Q" + x + " " + (y + BH / 2) + " " + (x - r) + " " + (y + BH / 2) + "H" + xa + 'Z"/>';
      o += '<text class="val" x="' + (x + 8) + '" y="' + (y + 4.5) + '">' + f1(d[1]) + "</text>";
      var th = "<b>" + esc(d[0]) + "</b> " + f1(d[1]) + " image AUROC, 20 held-out Real-IAD Variety categories";
      o += '<rect class="hit" x="0" y="' + (y - RH / 2) + '" width="' + W + '" height="' + RH + '" data-tip="' + esc(th) + '" tabindex="0" aria-label="' + esc(th.replace(/<[^>]+>/g, "")) + '"/>';
    });
    box.innerHTML = o + "</svg>"; bindTips(box);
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

  function renderCharts() { dots(); diffs(); held(); steps(); dev(); ops(); ace(); }
  /* play the entrance animation once per chart, the first time it scrolls into view */
  if (!reduce && "IntersectionObserver" in window) {
    var cIO = new IntersectionObserver(function (es) {
      es.forEach(function (e) {
        if (!e.isIntersecting) return; var el = e.target; cIO.unobserve(el);
        el.classList.add("play"); setTimeout(function () { el.classList.remove("play"); el.classList.add("played"); }, 1600);
      });
    }, { rootMargin: "0px 0px -12% 0px" });
    $$(".chart, .multiples").forEach(function (c) { if (!c.closest("#p-d")) cIO.observe(c); });
    var devTab = $("#t-d");
    if (devTab) devTab.addEventListener("click", function () { $$("#p-d .chart").forEach(function (c) { if (!c.classList.contains("played")) { c.classList.add("play"); setTimeout(function () { c.classList.remove("play"); c.classList.add("played"); }, 1600); } }); });
  }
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
      var su = $("#ex-suite"); su.textContent = x.suite === "untouched" ? "Generalisation suite" : "Development suite"; su.className = "tag" + (x.suite === "untouched" ? " unt" : "");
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

    var exSec = $("#explore"), exIn = false;
    if ("IntersectionObserver" in window) new IntersectionObserver(function (es) { exIn = es[0].isIntersecting; }, { threshold: .25 }).observe(exSec);
    document.addEventListener("keydown", function (e) {
      if (!exIn || !items.length || e.metaKey || e.ctrlKey || e.altKey) return;
      var t = e.target; if (t && (/^(INPUT|TEXTAREA|SELECT)$/.test(t.tagName) || t.isContentEditable)) return;
      var pre = !$("#guess").hidden, k = e.key.toLowerCase();
      if (pre && (k === "d" || k === "n")) { e.preventDefault(); reveal(k === "d" ? 1 : 0); }
      else if (pre && k === " " && t === document.body) { e.preventDefault(); reveal(-1); }
      else if (k === "arrowright" && t !== handle && !(t && t.type === "range")) { e.preventDefault(); $("#next").click(); }
    });

    fetch("static/explore/explore.json").then(function (r) { return r.json(); }).then(function (j) { items = j; build(); load(0); }).catch(function () {
      $("#ex").innerHTML = '<p class="fine">The examples could not be loaded.</p>';
    });
  })();
})();
