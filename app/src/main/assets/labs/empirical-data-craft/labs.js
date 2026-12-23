/* ==========================================================================
   Empirical Data Craft - Ryan's Lab Notebook  |  labs.js
   Five interactive, fully offline labs (Canvas + SVG + sliders + missions).
   API:  window.Labs = { list: [...], mount(id, rootElement) -> cleanup() }
   ========================================================================== */
(function () {
  'use strict';

  /* ------------------------------------------------------------------ *
   * Shared helpers
   * ------------------------------------------------------------------ */
  var U = {};
  U.rng = function (seed) {               // mulberry32: small, fast, seedable
    var a = (seed >>> 0) || 1;
    return function () {
      a = (a + 0x6D2B79F5) >>> 0;
      var t = a;
      t = Math.imul(t ^ (t >>> 15), t | 1);
      t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  };
  U.newSeed = function () { return (Math.random() * 4294967295) >>> 0; };
  U.gauss = function (rng) {              // Box-Muller standard normal
    var u = 0, v = 0;
    while (u === 0) u = rng();
    while (v === 0) v = rng();
    return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * v);
  };
  U.erfc = function (x) {                 // Numerical Recipes erfcc, |rel err| < 1.2e-7
    var z = Math.abs(x), t = 1 / (1 + 0.5 * z);
    var r = t * Math.exp(-z * z - 1.26551223 + t * (1.00002368 + t * (0.37409196 + t * (0.09678418 +
      t * (-0.18628806 + t * (0.27886807 + t * (-1.13520398 + t * (1.48851587 +
      t * (-0.82215223 + t * 0.17087277)))))))));
    return x >= 0 ? r : 2 - r;
  };
  U.normCdf = function (z) { return 0.5 * U.erfc(-z / Math.SQRT2); };
  U.pTwo = function (z) { return Math.min(1, U.erfc(Math.abs(z) / Math.SQRT2)); };   // two-sided p for a z statistic
  U.mean = function (a) { if (!a.length) return NaN; var s = 0; for (var i = 0; i < a.length; i++) s += a[i]; return s / a.length; };
  U.sd = function (a) {
    if (a.length < 2) return NaN;
    var m = U.mean(a), s = 0;
    for (var i = 0; i < a.length; i++) s += (a[i] - m) * (a[i] - m);
    return Math.sqrt(s / (a.length - 1));
  };
  U.clamp = function (x, lo, hi) { return Math.max(lo, Math.min(hi, x)); };
  U.fmt = function (x, d) { return (x == null || !isFinite(x)) ? '\u2014' : Number(x).toFixed(d == null ? 1 : d); };
  U.signed = function (x, d) { return (!isFinite(x)) ? '\u2014' : (x >= 0 ? '+' : '\u2212') + Math.abs(x).toFixed(d == null ? 1 : d); };
  U.pct = function (x, d) { return (!isFinite(x)) ? '\u2014' : (100 * x).toFixed(d == null ? 0 : d) + '%'; };
  U.esc = function (s) { return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;'); };
  U.colors = function () {
    var cs = getComputedStyle(document.documentElement);
    var g = function (n, fb) { var v = cs.getPropertyValue(n).trim(); return v || fb; };
    return {
      text: g('--text', '#1d2230'), soft: g('--text-soft', '#3b4255'), muted: g('--muted', '#6b7286'),
      border: g('--border', '#e2e4ea'), strong: g('--border-strong', '#cfd3dd'), surface: g('--surface', '#fff'),
      surface2: g('--surface-2', '#f1f2f6'), grid: g('--chart-grid', '#e7e9ef'),
      accent: g('--accent', '#3b5bdb'), teal: g('--teal', '#0c8c7a'), amber: g('--amber', '#e08a00'),
      red: g('--red', '#d6336c'), green: g('--green', '#2b8a3e'), purple: g('--purple', '#7048e8'),
      boardA: g('--board-a', '#f3f1ea'), boardB: g('--board-b', '#e9e5d8'),
      font: '600 12px system-ui, -apple-system, "Segoe UI", Roboto, sans-serif',
      fontSmall: '500 11px system-ui, -apple-system, "Segoe UI", Roboto, sans-serif'
    };
  };
  U.alpha = function (color, a) {          // works for #rgb/#rrggbb; otherwise returns color unchanged
    var c = String(color).trim();
    if (c.charAt(0) !== '#') return c;
    if (c.length === 4) c = '#' + c[1] + c[1] + c[2] + c[2] + c[3] + c[3];
    var r = parseInt(c.slice(1, 3), 16), g = parseInt(c.slice(3, 5), 16), b = parseInt(c.slice(5, 7), 16);
    return 'rgba(' + r + ',' + g + ',' + b + ',' + a + ')';
  };
  /* Size a canvas for crisp HiDPI drawing. Returns {ctx, w, h} in CSS pixels. */
  U.fit = function (canvas, aspect, maxH) {
    var w = Math.max(220, Math.floor(canvas.parentNode.clientWidth || canvas.clientWidth || 600));
    var h = Math.round(w * aspect);
    if (maxH) h = Math.min(h, maxH);
    var dpr = Math.min(window.devicePixelRatio || 1, 2.5);
    if (canvas.width !== Math.round(w * dpr) || canvas.height !== Math.round(h * dpr)) {
      canvas.width = Math.round(w * dpr);
      canvas.height = Math.round(h * dpr);
    }
    canvas.style.height = h + 'px';
    var ctx = canvas.getContext('2d');
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, w, h);
    return { ctx: ctx, w: w, h: h };
  };
  /* "Nice" axis ticks */
  U.ticks = function (lo, hi, count) {
    if (!(hi > lo)) return [lo];
    var span = hi - lo, step = Math.pow(10, Math.floor(Math.log(span / count) / Math.LN10));
    var err = (count * step) / span;
    if (err <= 0.15) step *= 10; else if (err <= 0.35) step *= 5; else if (err <= 0.75) step *= 2;
    var out = [], start = Math.ceil(lo / step - 1e-9) * step;
    for (var v = start; v <= hi + step * 1e-6; v += step) out.push(Math.abs(v) < step * 1e-9 ? 0 : v);
    return out;
  };
  /* Cartesian chart frame with axes; returns mapping helpers. */
  U.frame = function (ctx, w, h, o) {
    var C = o.colors, pad = o.pad || { l: 46, r: 14, t: 14, b: 34 };
    var X = function (v) { return pad.l + (v - o.x0) / (o.x1 - o.x0) * (w - pad.l - pad.r); };
    var Y = function (v) { return h - pad.b - (v - o.y0) / (o.y1 - o.y0) * (h - pad.t - pad.b); };
    ctx.save();
    ctx.font = C.fontSmall; ctx.fillStyle = C.muted; ctx.strokeStyle = C.grid; ctx.lineWidth = 1;
    if (o.yTicks !== false) {
      var yt = o.yTickVals || U.ticks(o.y0, o.y1, o.yCount || 5);
      ctx.textAlign = 'right'; ctx.textBaseline = 'middle';
      yt.forEach(function (v) {
        var y = Math.round(Y(v)) + 0.5;
        ctx.beginPath(); ctx.moveTo(pad.l, y); ctx.lineTo(w - pad.r, y); ctx.stroke();
        ctx.fillText(o.yFmt ? o.yFmt(v) : String(+v.toFixed(6)), pad.l - 6, y);
      });
    }
    if (o.xTicks !== false) {
      var xt = o.xTickVals || U.ticks(o.x0, o.x1, o.xCount || 6);
      ctx.textAlign = 'center'; ctx.textBaseline = 'top';
      xt.forEach(function (v) { ctx.fillText(o.xFmt ? o.xFmt(v) : String(+v.toFixed(6)), X(v), h - pad.b + 6); });
    }
    ctx.strokeStyle = C.strong;
    ctx.beginPath(); ctx.moveTo(pad.l, pad.t); ctx.lineTo(pad.l, h - pad.b); ctx.lineTo(w - pad.r, h - pad.b); ctx.stroke();
    if (o.xLabel) { ctx.textAlign = 'right'; ctx.textBaseline = 'bottom'; ctx.fillStyle = C.muted; ctx.fillText(o.xLabel, w - pad.r, h - 2); }
    if (o.yLabel) { ctx.textAlign = 'left'; ctx.textBaseline = 'top'; ctx.fillText(o.yLabel, pad.l + 6, pad.t); }
    ctx.restore();
    return { X: X, Y: Y, pad: pad };
  };
  U.slider = function (key, label, min, max, step, value, hint) {
    return '<label class="ctl"><span class="ctl-top"><span>' + label + '</span><output class="ctl-val" data-out="' + key + '"></output></span>' +
      '<input type="range" data-key="' + key + '" min="' + min + '" max="' + max + '" step="' + step + '" value="' + value + '" aria-label="' + U.esc(label.replace(/<[^>]+>/g, '')) + '">' +
      (hint ? '<div class="ctl-hint">' + hint + '</div>' : '') + '</label>';
  };
  U.seg = function (key, options, value) {
    return '<div class="seg" role="group" data-seg="' + key + '">' + options.map(function (o) {
      return '<button type="button" data-val="' + o[0] + '" class="' + (String(o[0]) === String(value) ? 'on' : '') + '" aria-pressed="' + (String(o[0]) === String(value)) + '">' + o[1] + '</button>';
    }).join('') + '</div>';
  };
  U.stat = function (key, label, sub) {
    return '<div class="stat" data-stat-box="' + key + '"><div class="stat-label">' + label + '</div><div class="stat-val" data-stat="' + key + '">\u2014</div>' + (sub ? '<div class="stat-sub" data-stat-sub="' + key + '">' + sub + '</div>' : '') + '</div>';
  };
  U.setStat = function (root, key, val, tone, sub) {
    var el = root.querySelector('[data-stat="' + key + '"]');
    if (el) el.textContent = val;
    var box = root.querySelector('[data-stat-box="' + key + '"]');
    if (box) box.className = 'stat' + (tone ? ' ' + tone : '');
    if (sub != null) { var s = root.querySelector('[data-stat-sub="' + key + '"]'); if (s) s.innerHTML = sub; }
  };
  /* Wire sliders to a state object. fmt maps key -> function(value) -> display string. */
  U.bindSliders = function (root, S, fmt, onChange) {
    var inputs = Array.prototype.slice.call(root.querySelectorAll('input[type=range][data-key]'));
    function show(inp) {
      var k = inp.getAttribute('data-key'), out = root.querySelector('[data-out="' + k + '"]');
      if (out) out.textContent = fmt[k] ? fmt[k](S[k]) : S[k];
    }
    inputs.forEach(function (inp) {
      var k = inp.getAttribute('data-key');
      S[k] = parseFloat(inp.value);
      show(inp);
      inp.addEventListener('input', function () { S[k] = parseFloat(inp.value); show(inp); onChange(k); });
    });
    return {
      set: function (k, v) {
        var inp = root.querySelector('input[data-key="' + k + '"]');
        S[k] = v;
        if (inp) { inp.value = v; show(inp); }
      },
      refresh: function () { inputs.forEach(show); }
    };
  };
  U.bindSeg = function (root, key, onPick) {
    var seg = root.querySelector('[data-seg="' + key + '"]');
    if (!seg) return function () {};
    function mark(v) {
      Array.prototype.forEach.call(seg.querySelectorAll('button'), function (b) {
        var on = b.getAttribute('data-val') === String(v);
        b.classList.toggle('on', on); b.setAttribute('aria-pressed', on);
      });
    }
    seg.addEventListener('click', function (e) {
      var b = e.target.closest('button[data-val]');
      if (!b) return;
      mark(b.getAttribute('data-val'));
      onPick(b.getAttribute('data-val'));
    });
    return mark;
  };
  /* Mission cards. Each mission: {title, text, check(S, mem) -> bool, reveal} */
  U.missions = function (container, missions) {
    var done = missions.map(function () { return false; });
    container.innerHTML = '<h2>\uD83C\uDFAF Try This Challenge!</h2><div class="mission-grid">' + missions.map(function (m, i) {
      return '<div class="mission" data-m="' + i + '"><div class="mission-top"><span data-m-badge>\u25CB Mission ' + (i + 1) + '</span></div><h4>' + m.title + '</h4><p>' + m.text + '</p>' +
        '<details><summary>What should I notice?</summary><p>' + m.reveal + '</p></details></div>';
    }).join('') + '</div>';
    return function update(S, mem) {
      missions.forEach(function (m, i) {
        if (done[i]) return;
        var ok = false;
        try { ok = !!m.check(S, mem); } catch (e) { ok = false; }
        if (ok) {
          done[i] = true;
          var card = container.querySelector('[data-m="' + i + '"]');
          if (card) { card.classList.add('done'); card.querySelector('[data-m-badge]').textContent = '\u2713 Mission ' + (i + 1) + ' complete'; }
        }
      });
    };
  };
  /* Lifecycle helper: tracks listeners/observers/animation frames for cleanup. */
  function Life() {
    var fns = [];
    return {
      on: function (target, ev, fn, opts) { target.addEventListener(ev, fn, opts); fns.push(function () { target.removeEventListener(ev, fn, opts); }); },
      add: function (fn) { fns.push(fn); },
      resize: function (el, fn) {
        var raf = 0;
        var run = function () { if (raf) return; raf = window.requestAnimationFrame(function () { raf = 0; fn(); }); };
        if ('ResizeObserver' in window) {
          var lastW = el.clientWidth;
          var ro = new ResizeObserver(function () { if (Math.abs(el.clientWidth - lastW) >= 2) { lastW = el.clientWidth; run(); } });
          ro.observe(el);
          fns.push(function () { ro.disconnect(); });
        } else {
          window.addEventListener('resize', run);
          fns.push(function () { window.removeEventListener('resize', run); });
        }
        fns.push(function () { if (raf) window.cancelAnimationFrame(raf); });
      },
      dispose: function () { fns.splice(0).forEach(function (f) { try { f(); } catch (e) { /* ignore */ } }); }
    };
  }
  function head(id, units, title, lede) {
    return '<header class="lab-head"><div class="lab-kicker">Interactive Lab ' + id + ' \u00B7 Unit ' + units + '</div><h1>' + title + '</h1><p class="lab-lede">' + lede + '</p></header>';
  }
  function legend(items) {
    return '<div class="legend">' + items.map(function (it) {
      return '<span><i class="' + (it[2] || '') + '" style="background:' + it[0] + '"></i>' + it[1] + '</span>';
    }).join('') + '</div>';
  }

  /* ================================================================== *
   * LAB 1 - Dartboard of Truth (bias, precision, resolution, 1/sqrt(n))
   * ================================================================== */
  function lab1(root, life) {
    var MAXN = 200, VIEW = 180, RES = [0, 1, 2, 5, 10, 20, 30];
    var S = { bx: 0, by: 0, sd: 20, n: 10, res: 0, seed: 20261212 };
    var mem = { lowNbias: false, saw10: false };
    root.innerHTML = head(1, 2, 'Dartboard of Truth', 'Every measurement is <b>Truth + Bias + Noise</b>. Throw virtual "measurements" at a target, then discover which errors shrink when you collect more data \u2014 and which ones refuse to budge.') +
      '<div class="lab-grid"><div class="stack"><section class="panel"><h2>Instrument settings</h2>' +
      U.slider('bx', 'Systematic bias \u2192 X (mm)', -50, 50, 1, 0, 'A crooked scope: every shot shifts the same way.') +
      U.slider('by', 'Systematic bias \u2191 Y (mm)', -50, 50, 1, 0) +
      U.slider('sd', 'Random noise (SD, mm)', 0, 60, 1, 20, 'Shaky hands: shots scatter in all directions.') +
      U.slider('n', 'Sample size <i>n</i>', 1, 200, 1, 10) +
      U.slider('res', 'Instrument resolution (rounding step)', 0, 6, 1, 0, 'Like ruler tick marks: readings snap to a grid.') +
      '<div class="btn-row" style="margin-top:12px"><button type="button" class="btn primary small" data-act="new">\uD83C\uDFB2 New random sample</button><button type="button" class="btn small" data-act="calib">\uD83D\uDD27 Calibrate (bias \u2192 0)</button></div></section>' +
      '<section class="panel"><h2>Live readout</h2><div class="stats">' +
      U.stat('err', 'Mean error (distance)', 'how far your average lands from the truth') +
      U.stat('bias', 'Bias you set', 'does NOT shrink with n') +
      U.stat('sdv', 'SD of shots', 'spread of individual shots') +
      U.stat('se', 'SE = SD / \u221An', 'uncertainty of the mean') +
      U.stat('inside', 'Truth inside 95% circle?', '') +
      '</div></section></div>' +
      '<div class="stack"><section class="panel"><h2>Target</h2><div class="canvas-wrap"><canvas data-c="board" role="img" aria-label="Dartboard showing individual shots, the sample mean and the 95% confidence circle"></canvas></div>' +
      legend([['var(--accent)', 'Shots (measurements)'], ['var(--green)', 'True center'], ['var(--amber)', 'Your sample mean + 95% circle'], ['var(--purple)', 'Bias arrow']]) + '</section>' +
      '<section class="panel"><h2>Error vs. sample size</h2><div class="canvas-wrap"><canvas data-c="curve" role="img" aria-label="Chart of standard error shrinking with sample size while bias stays flat"></canvas></div>' +
      legend([['var(--accent)', 'SE = \u03C3/\u221An (theory)', 'line'], ['var(--red)', 'Bias (flat!)', 'line'], ['var(--muted)', 'Your actual mean error', 'line']]) + '</section></div></div>' +
      '<div class="insight" data-insight></div><section class="missions" data-missions></section>';

    var Z = [];
    function regen() {
      var r = U.rng(S.seed);
      Z = [];
      for (var i = 0; i < MAXN; i++) Z.push([U.gauss(r), U.gauss(r)]);
    }
    function shot(i) {
      var step = RES[S.res], x = S.bx + S.sd * Z[i][0], y = S.by + S.sd * Z[i][1];
      if (step > 0) { x = Math.round(x / step) * step; y = Math.round(y / step) * step; }
      return [x, y];
    }
    function stats() {
      var n = S.n, xs = [], ys = [];
      for (var i = 0; i < n; i++) { var p = shot(i); xs.push(p[0]); ys.push(p[1]); }
      var mx = U.mean(xs), my = U.mean(ys);
      var sd = n >= 2 ? Math.sqrt((Math.pow(U.sd(xs), 2) + Math.pow(U.sd(ys), 2)) / 2) : NaN;
      var se = sd / Math.sqrt(n);
      return { xs: xs, ys: ys, mx: mx, my: my, sd: sd, se: se, err: Math.hypot(mx, my), r95: 2.45 * se };
    }
    var cBoard = root.querySelector('[data-c="board"]'), cCurve = root.querySelector('[data-c="curve"]');
    function drawBoard(st) {
      var C = U.colors(), f = U.fit(cBoard, 1, 560), ctx = f.ctx, w = f.w, h = f.h;
      var size = Math.min(w, h), cx = w / 2, cy = h / 2, k = (size / 2 - 8) / VIEW;
      var P = function (x, y) { return [cx + x * k, cy - y * k]; };
      ctx.save();
      ctx.beginPath(); ctx.rect(0, 0, w, h); ctx.clip();
      [150, 120, 90, 60, 30, 10].forEach(function (r, i) {
        ctx.beginPath(); ctx.arc(cx, cy, r * k, 0, Math.PI * 2);
        ctx.fillStyle = i % 2 ? C.boardB : C.boardA; ctx.fill();
        ctx.strokeStyle = C.strong; ctx.lineWidth = 1; ctx.stroke();
      });
      var step = RES[S.res];
      if (step >= 5 && step * k >= 5) {
        ctx.strokeStyle = U.alpha(C.muted, 0.18); ctx.lineWidth = 1;
        for (var g = -Math.floor(VIEW / step) * step; g <= VIEW; g += step) {
          var a = P(g, 0)[0], b = P(0, g)[1];
          ctx.beginPath(); ctx.moveTo(a, 0); ctx.lineTo(a, h); ctx.stroke();
          ctx.beginPath(); ctx.moveTo(0, b); ctx.lineTo(w, b); ctx.stroke();
        }
      }
      // truth crosshair
      ctx.strokeStyle = C.green; ctx.lineWidth = 2.5;
      ctx.beginPath(); ctx.moveTo(cx - 14, cy); ctx.lineTo(cx + 14, cy); ctx.moveTo(cx, cy - 14); ctx.lineTo(cx, cy + 14); ctx.stroke();
      // bias arrow
      if (Math.hypot(S.bx, S.by) >= 2) {
        var e = P(S.bx, S.by);
        ctx.strokeStyle = C.purple; ctx.lineWidth = 2; ctx.setLineDash([6, 4]);
        ctx.beginPath(); ctx.moveTo(cx, cy); ctx.lineTo(e[0], e[1]); ctx.stroke(); ctx.setLineDash([]);
        var ang = Math.atan2(e[1] - cy, e[0] - cx);
        ctx.fillStyle = C.purple; ctx.beginPath();
        ctx.moveTo(e[0], e[1]); ctx.lineTo(e[0] - 10 * Math.cos(ang - 0.4), e[1] - 10 * Math.sin(ang - 0.4)); ctx.lineTo(e[0] - 10 * Math.cos(ang + 0.4), e[1] - 10 * Math.sin(ang + 0.4)); ctx.closePath(); ctx.fill();
      }
      // shots
      var rad = S.n > 100 ? 3 : 4;
      ctx.fillStyle = U.alpha(C.accent, 0.62); ctx.strokeStyle = C.surface; ctx.lineWidth = 1;
      for (var i = 0; i < st.xs.length; i++) {
        var p = P(st.xs[i], st.ys[i]);
        ctx.beginPath(); ctx.arc(p[0], p[1], rad, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      }
      // mean + CI circle
      var m = P(st.mx, st.my);
      if (isFinite(st.r95) && st.r95 > 0) {
        ctx.beginPath(); ctx.arc(m[0], m[1], Math.max(2, st.r95 * k), 0, Math.PI * 2);
        ctx.fillStyle = U.alpha(C.amber, 0.12); ctx.fill();
        ctx.strokeStyle = C.amber; ctx.lineWidth = 2; ctx.setLineDash([5, 4]); ctx.stroke(); ctx.setLineDash([]);
      }
      ctx.strokeStyle = C.amber; ctx.lineWidth = 3;
      ctx.beginPath(); ctx.arc(m[0], m[1], 7, 0, Math.PI * 2); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(m[0] - 12, m[1]); ctx.lineTo(m[0] + 12, m[1]); ctx.moveTo(m[0], m[1] - 12); ctx.lineTo(m[0], m[1] + 12); ctx.stroke();
      ctx.font = C.font; ctx.fillStyle = C.green; ctx.textAlign = 'left'; ctx.fillText('Truth', cx + 10, cy + 18);
      ctx.fillStyle = C.amber; ctx.fillText('Your mean', m[0] + 12, m[1] - 10);
      var off = 0;
      for (var j = 0; j < st.xs.length; j++) if (Math.abs(st.xs[j]) > VIEW || Math.abs(st.ys[j]) > VIEW) off++;
      ctx.fillStyle = C.muted; ctx.font = C.fontSmall;
      ctx.fillText('n = ' + S.n + (off ? '  \u00B7  ' + off + ' off the board' : ''), 10, 18);
      ctx.restore();
    }
    function drawCurve(st) {
      var C = U.colors(), f = U.fit(cCurve, 0.42, 260), ctx = f.ctx;
      var bias = Math.hypot(S.bx, S.by);
      // observed error of the running mean for every n, using the same shots
      var sx = 0, sy = 0, obs = [];
      for (var i = 0; i < MAXN; i++) { var p = shot(i); sx += p[0]; sy += p[1]; obs.push(Math.hypot(sx / (i + 1), sy / (i + 1))); }
      var top = Math.max(5, bias * 1.25, S.sd / Math.sqrt(4) * 1.15);
      var F = U.frame(ctx, f.w, f.h, { colors: C, x0: 1, x1: MAXN, y0: 0, y1: top, xLabel: 'sample size n', yLabel: 'error (mm)', xTickVals: [1, 25, 50, 100, 150, 200] });
      ctx.save();
      ctx.beginPath(); ctx.rect(F.pad.l, F.pad.t, f.w - F.pad.l - F.pad.r, f.h - F.pad.t - F.pad.b); ctx.clip();
      ctx.strokeStyle = U.alpha(C.muted, 0.7); ctx.lineWidth = 1.4; ctx.beginPath();
      obs.forEach(function (v, i) { var x = F.X(i + 1), y = F.Y(v); if (i) ctx.lineTo(x, y); else ctx.moveTo(x, y); }); ctx.stroke();
      ctx.strokeStyle = C.accent; ctx.lineWidth = 2.5; ctx.beginPath();
      for (var n = 1; n <= MAXN; n++) { var x = F.X(n), y = F.Y(S.sd / Math.sqrt(n)); if (n > 1) ctx.lineTo(x, y); else ctx.moveTo(x, y); }
      ctx.stroke();
      ctx.strokeStyle = C.red; ctx.lineWidth = 2.5; ctx.setLineDash([7, 5]);
      ctx.beginPath(); ctx.moveTo(F.X(1), F.Y(bias)); ctx.lineTo(F.X(MAXN), F.Y(bias)); ctx.stroke(); ctx.setLineDash([]);
      var cx = F.X(S.n);
      ctx.strokeStyle = U.alpha(C.amber, 0.8); ctx.lineWidth = 1.5;
      ctx.beginPath(); ctx.moveTo(cx, F.pad.t); ctx.lineTo(cx, f.h - F.pad.b); ctx.stroke();
      ctx.fillStyle = C.amber; ctx.beginPath(); ctx.arc(cx, F.Y(obs[S.n - 1]), 5, 0, Math.PI * 2); ctx.fill();
      ctx.restore();
    }
    var missionsUpdate = U.missions(root.querySelector('[data-missions]'), [
      { title: 'Bias refuses to budge', text: 'Set <b>Bias X = 30</b> and crank <b>n from 4 to 200</b> \u2014 watch what shrinks and what refuses to budge!',
        check: function (S, m) { var b = Math.hypot(S.bx, S.by); if (b >= 28 && S.n <= 5) m.lowNbias = true; return m.lowNbias && b >= 28 && S.n >= 190; },
        reveal: 'The SE (spread of the mean) shrank about 7\u00D7, but the mean error parked at \u224830 mm. More data averages away <b>random</b> noise; a <b>systematic</b> offset survives any n. Only calibration fixes it.' },
      { title: 'Halve the uncertainty', text: 'With bias at 0 and noise 20, note the SE at <b>n = 10</b>. Which n makes the SE <b>half</b> as big?',
        check: function (S, m) { if (S.n === 10) m.saw10 = true; return m.saw10 && Math.hypot(S.bx, S.by) < 3 && S.n >= 38 && S.n <= 42; },
        reveal: 'n = 40. Because SE = SD/\u221An, you need 4\u00D7 the data to halve the SE (\u221A40 = 2\u00D7\u221A10). Ten times smaller would take 100\u00D7 the data!' },
      { title: 'The resolution trap', text: 'Set <b>noise to 2</b> and <b>resolution to 20 mm</b>. Why does the SD suddenly claim your shots are perfect?',
        check: function (S) { return S.sd <= 3 && RES[S.res] >= 20; },
        reveal: 'Every shot snaps to the same tick mark, so the instrument hides the noise (SD \u2192 0) and can even create a bias. Your resolution must be finer than the noise you want to see \u2014 otherwise precision is fake.' },
      { title: 'Confidently wrong', text: 'Set a bias of 25+ and n \u2265 100. Is the true center inside the 95% circle?',
        check: function (S, m) { return Math.hypot(S.bx, S.by) >= 25 && S.n >= 100 && m.lastInside === false; },
        reveal: 'No! A big sample gives a tiny, confident-looking circle\u2026 around the wrong spot. Confidence intervals only describe random error; they cannot warn you about bias.' }
    ]);
    function update() {
      var st = stats(), bias = Math.hypot(S.bx, S.by);
      var inside = isFinite(st.r95) ? (st.err <= st.r95) : null;
      mem.lastInside = inside;
      U.setStat(root, 'err', U.fmt(st.err, 1) + ' mm', st.err > 15 ? 'warn' : 'good');
      U.setStat(root, 'bias', U.fmt(bias, 1) + ' mm', bias >= 5 ? 'bad' : '');
      U.setStat(root, 'sdv', isFinite(st.sd) ? U.fmt(st.sd, 1) + ' mm' : 'n/a', '', isFinite(st.sd) ? 'spread of individual shots' : 'needs n \u2265 2');
      U.setStat(root, 'se', isFinite(st.se) ? U.fmt(st.se, 2) + ' mm' : 'n/a', 'accent', 'theory: \u03C3/\u221An = ' + U.fmt(S.sd / Math.sqrt(S.n), 2) + ' mm');
      U.setStat(root, 'inside', inside === null ? 'n/a' : (inside ? 'Yes \u2713' : 'No \u2717'), inside === null ? '' : (inside ? 'good' : 'bad'), isFinite(st.r95) ? 'circle radius 2.45\u00B7SE = ' + U.fmt(st.r95, 1) + ' mm' : 'needs n \u2265 2');
      var msg;
      var step = RES[S.res];
      if (step > 0 && S.sd < step / 2) msg = '<b>Resolution trap!</b> Your noise (' + S.sd + ' mm) is smaller than half a tick (' + step / 2 + ' mm), so readings collapse onto the grid. The SD looks tiny but the instrument is simply too coarse to see the real variation.';
      else if (bias >= 5 && isFinite(st.se) && bias > 3 * st.se) msg = '<b>Bias dominates.</b> Your random uncertainty (SE \u2248 ' + U.fmt(st.se, 1) + ' mm) is much smaller than the bias (' + U.fmt(bias, 1) + ' mm). Collecting more data will make you <i>more confident</i>, not more correct. Calibrate!';
      else if (isFinite(st.se) && st.se > Math.max(bias, 1)) msg = '<b>Noise dominates.</b> The SE (' + U.fmt(st.se, 1) + ' mm) is the biggest error source, so more measurements genuinely help: 4\u00D7 the shots \u2192 half the SE.';
      else if (S.n < 2) msg = '<b>One shot tells you nothing about spread.</b> With n = 1 you cannot compute an SD or SE \u2014 slide n up.';
      else msg = '<b>Well calibrated and well sampled.</b> Low bias and a small SE: the mean lands close to the truth, and the 95% circle honestly covers it about 95% of the time.';
      root.querySelector('[data-insight]').innerHTML = msg;
      drawBoard(st); drawCurve(st);
      missionsUpdate(S, mem);
    }
    var sl = U.bindSliders(root, S, {
      bx: function (v) { return (v > 0 ? '+' : '') + v + ' mm'; }, by: function (v) { return (v > 0 ? '+' : '') + v + ' mm'; },
      sd: function (v) { return v + ' mm'; }, n: function (v) { return String(v); },
      res: function (v) { return RES[v] ? RES[v] + ' mm' : 'continuous'; }
    }, update);
    life.on(root, 'click', function (e) {
      var b = e.target.closest('[data-act]');
      if (!b) return;
      if (b.getAttribute('data-act') === 'new') { S.seed = U.newSeed(); regen(); update(); }
      if (b.getAttribute('data-act') === 'calib') { sl.set('bx', 0); sl.set('by', 0); update(); }
    });
    regen();
    update();
    life.resize(root.querySelector('.lab-grid'), update);
    life.on(window, 'edc-theme', update);
  }

  /* ================================================================== *
   * LAB 2 - Confounder Buster & Randomization Studio
   * ================================================================== */
  function lab2(root, life) {
    var BASE = 20, NOISE = 2, P_SUN_T = 0.85;
    var S = { design: 'obs', effect: 2, conf: 6, n: 40, seed: 777 };
    var trials = { obs: [], rand: [], block: [] }, mem = { ran100: {}, conf0: false };
    var DESIGNS = { obs: 'Observational (self-selected)', rand: 'Randomized (coin flip)', block: 'Blocked (matched pairs)' };
    root.innerHTML = head(2, '3\u20134', 'Confounder Buster &amp; Randomization Studio', 'Does "Super Fertilizer" really grow taller plants? The catch: some pots sit by a <b>sunny window</b>, others in a <b>shady corner</b>. Sunlight is the hidden confounder. Pick a study design and see who gets fooled.') +
      '<div class="lab-grid"><div class="stack"><section class="panel"><h2>Study design</h2>' +
      U.seg('design', [['obs', 'Observational'], ['rand', 'Randomized'], ['block', 'Blocked pairs']], S.design) +
      '<div class="ctl-hint" data-design-hint style="margin:8px 0 14px"></div>' +
      U.slider('effect', 'True fertilizer effect', 0, 6, 0.5, 2, 'The real answer nature knows (you normally never see this!).') +
      U.slider('conf', 'Confounder strength (sun boost)', 0, 10, 0.5, 6, 'Extra growth from sitting in the sunny window.') +
      U.slider('n', 'Number of pots <i>n</i>', 8, 200, 4, 40) +
      '<div class="btn-row" style="margin-top:12px"><button type="button" class="btn primary small" data-act="one">\uD83C\uDFB2 Run 1 trial</button><button type="button" class="btn teal small" data-act="hundred">\u26A1 Run 100 trials</button><button type="button" class="btn small ghost" data-act="clear">Clear</button></div></section>' +
      '<section class="panel"><h2>This experiment</h2><div class="stats">' +
      U.stat('true', 'True effect', 'what nature knows') + U.stat('est', 'Estimated effect', 'fertilized avg \u2212 unfertilized avg') +
      U.stat('errv', 'Estimation error', '') + U.stat('sun', 'Sunny share: fertilized vs. not', '') +
      '</div><div class="cmp" data-cmp></div></section></div>' +
      '<div class="stack"><section class="panel garden"><h2>The garden</h2><div data-garden></div>' +
      legend([['var(--green)', 'Fertilized pot'], ['var(--muted)', 'Unfertilized pot'], ['var(--amber)', 'Sunny window zone']]) + '</section>' +
      '<section class="panel"><h2>Many experiments: where do the estimates land?</h2><div class="canvas-wrap"><canvas data-c="hist" role="img" aria-label="Histograms of estimated effects for the three study designs"></canvas></div>' +
      '<div class="stats" style="margin-top:10px">' + U.stat('h-obs', 'Observational', 'run trials to fill') + U.stat('h-rand', 'Randomized', 'run trials to fill') + U.stat('h-block', 'Blocked pairs', 'run trials to fill') + '</div></section></div></div>' +
      '<div class="insight" data-insight></div><section class="missions" data-missions></section>';

    var HINTS = {
      obs: 'The gardener chooses: pots in the sunny window get fertilizer ' + Math.round(P_SUN_T * 100) + '% of the time, shady pots only ' + Math.round((1 - P_SUN_T) * 100) + '%.',
      rand: 'A coin flip decides each pot. Sunlight can no longer "choose" the fertilizer.',
      block: 'Pots are paired with a twin in the same light; a coin flip picks which twin gets fertilizer.'
    };
    function simulate(design, rng) {
      var n = S.n, half = n / 2, pots = [], i;
      for (i = 0; i < n; i++) pots.push({ sunny: i < half, t: false, noise: U.gauss(rng) });
      if (design === 'obs') {
        pots.forEach(function (p) { p.t = rng() < (p.sunny ? P_SUN_T : 1 - P_SUN_T); });
      } else if (design === 'rand') {
        pots.forEach(function (p) { p.t = rng() < 0.5; });
      } else {
        for (i = 0; i < n; i += 2) { var c = rng() < 0.5; pots[i].t = c; pots[i + 1].t = !c; pots[i].pair = pots[i + 1].pair = i / 2; }
      }
      var nt = pots.filter(function (p) { return p.t; }).length;
      if (nt === 0 || nt === n) { var flip = pots[Math.floor(rng() * n)]; flip.t = !flip.t; }   // keep both groups non-empty
      pots.forEach(function (p) { p.h = BASE + S.conf * (p.sunny ? 1 : 0) + S.effect * (p.t ? 1 : 0) + NOISE * p.noise; });
      var T = pots.filter(function (p) { return p.t; }), Cg = pots.filter(function (p) { return !p.t; });
      var mT = U.mean(T.map(function (p) { return p.h; })), mC = U.mean(Cg.map(function (p) { return p.h; }));
      return {
        pots: pots, est: mT - mC, mT: mT, mC: mC, nT: T.length, nC: Cg.length,
        sunT: T.filter(function (p) { return p.sunny; }).length / T.length,
        sunC: Cg.filter(function (p) { return p.sunny; }).length / Cg.length
      };
    }
    var last = null;
    function runOne() { last = simulate(S.design, U.rng(S.seed)); }
    function batch(k) {
      var r = U.rng(U.newSeed());
      for (var j = 0; j < k; j++) ['obs', 'rand', 'block'].forEach(function (d) { trials[d].push(simulate(d, r).est); });
    }
    function drawGarden(res) {
      var C = U.colors(), W = 800, H = 330, half = S.n / 2;
      var cols = Math.ceil(Math.sqrt(half * 1.9)), rows = Math.ceil(half / cols);
      var zoneW = W / 2 - 12, cellW = zoneW / cols, cellH = (H - 46) / rows;
      var potW = Math.min(26, cellW * 0.62), maxStem = Math.max(10, cellH - 18), hMax = BASE + 10 + 6 + 3 * NOISE;
      var svg = '<svg viewBox="0 0 ' + W + ' ' + H + '" role="img" aria-label="Garden of ' + S.n + ' pots, sunny window on the left, shady corner on the right">' +
        '<rect x="4" y="4" width="' + (W / 2 - 8) + '" height="' + (H - 8) + '" rx="14" fill="' + U.alpha(C.amber, 0.13) + '" stroke="' + U.alpha(C.amber, 0.5) + '"/>' +
        '<rect x="' + (W / 2 + 4) + '" y="4" width="' + (W / 2 - 8) + '" height="' + (H - 8) + '" rx="14" fill="' + U.alpha(C.accent, 0.07) + '" stroke="' + C.border + '"/>' +
        '<text x="18" y="26" font-size="14" font-weight="700" fill="' + C.amber + '">\u2600 Sunny window</text>' +
        '<text x="' + (W / 2 + 18) + '" y="26" font-size="14" font-weight="700" fill="' + C.muted + '">\u2601 Shady corner</text>';
      res.pots.forEach(function (p, i) {
        var idx = p.sunny ? i : i - half, col = idx % cols, row = Math.floor(idx / cols);
        var x0 = (p.sunny ? 10 : W / 2 + 10) + col * cellW + cellW / 2, yBase = 40 + (row + 1) * cellH - 4;
        var stem = U.clamp((p.h - 8) / (hMax - 8), 0.05, 1) * maxStem;
        var col2 = p.t ? C.green : C.muted;
        if (S.design === 'block' && idx % 2 === 0 && col + 1 < cols) {
          svg += '<line x1="' + x0 + '" y1="' + (yBase + 2) + '" x2="' + (x0 + cellW) + '" y2="' + (yBase + 2) + '" stroke="' + C.purple + '" stroke-width="2" stroke-dasharray="3 3" opacity=".7"/>';
        }
        svg += '<line x1="' + x0 + '" y1="' + (yBase - potW * 0.55) + '" x2="' + x0 + '" y2="' + (yBase - potW * 0.55 - stem) + '" stroke="' + U.alpha(C.green, p.t ? 1 : 0.55) + '" stroke-width="' + Math.max(1.5, potW / 9) + '" stroke-linecap="round"/>' +
          '<circle cx="' + x0 + '" cy="' + (yBase - potW * 0.55 - stem) + '" r="' + Math.max(2.5, potW / 4.5) + '" fill="' + U.alpha(C.green, p.t ? 0.95 : 0.45) + '"/>' +
          '<path d="M' + (x0 - potW / 2) + ' ' + (yBase - potW * 0.55) + ' L' + (x0 + potW / 2) + ' ' + (yBase - potW * 0.55) + ' L' + (x0 + potW * 0.36) + ' ' + yBase + ' L' + (x0 - potW * 0.36) + ' ' + yBase + ' Z" fill="' + col2 + '" opacity="' + (p.t ? 1 : 0.55) + '"/>';
        if (p.t && potW >= 14) svg += '<text x="' + x0 + '" y="' + (yBase - potW * 0.12) + '" font-size="' + Math.round(potW * 0.42) + '" font-weight="800" text-anchor="middle" fill="#fff">F</text>';
      });
      svg += '</svg>';
      root.querySelector('[data-garden]').innerHTML = svg;
    }
    var cHist = root.querySelector('[data-c="hist"]');
    function drawHist() {
      var C = U.colors(), f = U.fit(cHist, 0.55, 330), ctx = f.ctx, w = f.w, h = f.h;
      var all = trials.obs.concat(trials.rand, trials.block);
      var lo = Math.min(-1, S.effect - 3), hi = Math.max(S.effect + 3, S.effect + 0.8 * S.conf + 3);
      all.forEach(function (v) { lo = Math.min(lo, v); hi = Math.max(hi, v); });
      lo = Math.floor(lo); hi = Math.ceil(hi);
      var padL = 104, padR = 14, padB = 28, rowH = (h - padB - 8) / 3;
      var X = function (v) { return padL + (v - lo) / (hi - lo) * (w - padL - padR); };
      var bins = 36, bw = (hi - lo) / bins;
      var rowsDef = [['obs', 'Observational', C.red], ['rand', 'Randomized', C.accent], ['block', 'Blocked pairs', C.teal]];
      ctx.font = C.fontSmall;
      rowsDef.forEach(function (rd, r) {
        var y0 = 8 + r * rowH, base = y0 + rowH - 6, arr = trials[rd[0]], counts = [];
        for (var b = 0; b < bins; b++) counts[b] = 0;
        arr.forEach(function (v) { counts[U.clamp(Math.floor((v - lo) / bw), 0, bins - 1)]++; });
        var mx = Math.max.apply(null, counts.concat([1]));
        ctx.fillStyle = U.alpha(rd[2], 0.06); ctx.fillRect(padL, y0, w - padL - padR, rowH - 6);
        ctx.fillStyle = U.alpha(rd[2], 0.8);
        counts.forEach(function (c, b) {
          if (!c) return;
          var bh = (c / mx) * (rowH - 14);
          ctx.fillRect(X(lo + b * bw) + 0.5, base - bh, Math.max(1, X(lo + (b + 1) * bw) - X(lo + b * bw) - 1), bh);
        });
        if (arr.length) {
          var m = U.mean(arr);
          ctx.strokeStyle = rd[2]; ctx.lineWidth = 2;
          ctx.beginPath(); ctx.moveTo(X(m), y0 + 2); ctx.lineTo(X(m), base); ctx.stroke();
        }
        ctx.fillStyle = C.text; ctx.textAlign = 'right'; ctx.textBaseline = 'middle';
        ctx.font = C.font; ctx.fillText(rd[1], padL - 10, y0 + rowH / 2 - 6);
        ctx.font = C.fontSmall; ctx.fillStyle = C.muted; ctx.fillText(arr.length + ' trials', padL - 10, y0 + rowH / 2 + 9);
      });
      ctx.strokeStyle = C.green; ctx.lineWidth = 2.5; ctx.setLineDash([6, 4]);
      ctx.beginPath(); ctx.moveTo(X(S.effect), 4); ctx.lineTo(X(S.effect), h - padB); ctx.stroke(); ctx.setLineDash([]);
      ctx.fillStyle = C.green; ctx.textAlign = 'center'; ctx.textBaseline = 'top'; ctx.font = C.font;
      ctx.fillText('truth', X(S.effect), h - padB + 13);
      ctx.fillStyle = C.muted; ctx.font = C.fontSmall;
      U.ticks(lo, hi, 8).forEach(function (v) { if (Math.abs(v - S.effect) > (hi - lo) / 20) ctx.fillText((v > 0 ? '+' : '') + v + ' cm', X(v), h - padB + 6); });
    }
    function summarize() {
      [['obs', 'h-obs'], ['rand', 'h-rand'], ['block', 'h-block']].forEach(function (p) {
        var a = trials[p[0]];
        if (!a.length) { U.setStat(root, p[1], '\u2014', '', 'run trials to fill'); return; }
        var m = U.mean(a), sd = U.sd(a), bias = m - S.effect;
        U.setStat(root, p[1], U.signed(m, 2) + ' cm', Math.abs(bias) > 0.5 ? 'bad' : 'good',
          'avg error ' + U.signed(bias, 2) + ' \u00B7 spread SD ' + (isFinite(sd) ? sd.toFixed(2) : '\u2014'));
      });
    }
    var missionsUpdate = U.missions(root.querySelector('[data-missions]'), [
      { title: 'Get fooled on purpose', text: 'Choose <b>Observational</b>, set the true effect to <b>0</b> and confounder strength to <b>6</b>, then <b>Run 100 trials</b>. How big is the fake effect?',
        check: function (S, m) { return m.ran100.obsZero; },
        reveal: 'About +4.2 cm of "effect" from a fertilizer that does nothing! Fertilized pots are 85% sunny vs. 15% for the rest, so they get 0.70 \u00D7 6 = 4.2 cm of free sunshine growth.' },
      { title: 'The coin-flip cure', text: 'Keep the same settings and compare the <b>Randomized</b> row of the histogram with the Observational row.',
        check: function (S, m) { return m.ran100.any && S.design === 'rand'; },
        reveal: 'The randomized estimates center on the truth. The coin cannot prefer sunny pots, so sunlight balances out on average \u2014 even if you had never noticed the window!' },
      { title: 'Narrowest histogram wins', text: 'Which design gives the <b>tightest</b> spread of estimates? Switch to <b>Blocked pairs</b> after running 100 trials.',
        check: function (S, m) { return m.ran100.any && S.design === 'block'; },
        reveal: 'Blocked pairs: each comparison is between twins in the same light, so the sunlight variation cancels completely. Same truth, far less noise \u2014 like getting extra sample size for free.' },
      { title: 'Kill the confounder', text: 'Set confounder strength to <b>0</b> and run 100 trials. Is the observational design still fooled?',
        check: function (S, m) { return m.conf0; },
        reveal: 'No. A confounder needs two links: it must affect the outcome AND be tangled up with who gets the treatment. Cut either link and the bias disappears.' }
    ]);
    function update(fromTrial) {
      if (!last || !fromTrial) runOne();
      var r = last;
      root.querySelector('[data-design-hint]').textContent = HINTS[S.design];
      U.setStat(root, 'true', U.signed(S.effect, 1) + ' cm', 'accent');
      U.setStat(root, 'est', U.signed(r.est, 2) + ' cm', '');
      var err = r.est - S.effect;
      U.setStat(root, 'errv', U.signed(err, 2) + ' cm', Math.abs(err) > 1 ? 'bad' : 'good', Math.abs(err) > 1 ? 'far from the truth' : 'close to the truth');
      var gap = r.sunT - r.sunC;
      U.setStat(root, 'sun', U.pct(r.sunT) + ' vs ' + U.pct(r.sunC), Math.abs(gap) > 0.2 ? 'bad' : 'good', Math.abs(gap) > 0.2 ? '\u26A0 groups differ in sunlight: confounded!' : 'groups get similar sunlight');
      var mx = Math.max(r.mT, r.mC, 1);
      root.querySelector('[data-cmp]').innerHTML =
        '<div class="cmp-row"><span>Fertilized (' + r.nT + ')</span><div class="cmp-track"><div class="cmp-fill" style="width:' + (100 * r.mT / mx).toFixed(1) + '%;background:var(--green)"></div></div><span class="num">' + r.mT.toFixed(1) + ' cm</span></div>' +
        '<div class="cmp-row"><span>Unfertilized (' + r.nC + ')</span><div class="cmp-track"><div class="cmp-fill" style="width:' + (100 * r.mC / mx).toFixed(1) + '%;background:var(--muted)"></div></div><span class="num">' + r.mC.toFixed(1) + ' cm</span></div>';
      drawGarden(r);
      drawHist();
      summarize();
      var expBias = S.conf * (P_SUN_T - (1 - P_SUN_T));
      var msg = S.design === 'obs'
        ? (S.conf > 0 ? '<b>Observational trap:</b> sunlight and fertilizer arrive together, so this design credits the fertilizer with sunshine growth. Expected fake boost \u2248 0.70 \u00D7 ' + S.conf + ' = <b>' + expBias.toFixed(1) + ' cm</b>, no matter how many pots you add.' : '<b>No confounding right now:</b> with zero sun boost, self-selection cannot distort the result. Raise the confounder strength to see the trap open.')
        : S.design === 'rand' ? '<b>Randomization:</b> on average, the estimate is right (unbiased). In one small experiment the coin might still put more pots in the sun by chance, which is why single estimates wobble. Run 100 trials to see the spread.'
          : '<b>Blocking:</b> every pair shares the same light, so sunlight cancels inside each pair. Estimates are unbiased <i>and</i> tight \u2014 compare the widths of the histogram rows.';
      root.querySelector('[data-insight]').innerHTML = msg;
      missionsUpdate(S, mem);
    }
    U.bindSliders(root, S, {
      effect: function (v) { return '+' + v.toFixed(1) + ' cm'; }, conf: function (v) { return '+' + v.toFixed(1) + ' cm'; }, n: function (v) { return v + ' pots'; }
    }, function () { trials = { obs: [], rand: [], block: [] }; update(false); });
    U.bindSeg(root, 'design', function (v) { S.design = v; update(false); });
    life.on(root, 'click', function (e) {
      var b = e.target.closest('[data-act]');
      if (!b) return;
      var a = b.getAttribute('data-act');
      if (a === 'one') {
        S.seed = U.newSeed(); runOne();
        ['obs', 'rand', 'block'].forEach(function (d) { trials[d].push(simulate(d, U.rng(S.seed)).est); });
        update(true);
      }
      if (a === 'hundred') {
        batch(100);
        mem.ran100.any = true;
        if (S.effect === 0 && S.conf >= 5) mem.ran100.obsZero = true;
        if (S.conf === 0) mem.conf0 = true;
        update(true);
      }
      if (a === 'clear') { trials = { obs: [], rand: [], block: [] }; update(true); }
    });
    update(false);
    life.resize(root.querySelector('.lab-grid'), function () { update(true); });
    life.on(window, 'edc-theme', function () { update(true); });
  }

  /* ================================================================== *
   * LAB 3 - The P-Hacking & Multiple-Comparisons Casino
   * ================================================================== */
  var BEANS = [['Purple', '#7b2cbf'], ['Brown', '#8d5524'], ['Pink', '#ff6fae'], ['Blue', '#3a86ff'], ['Teal', '#0fa3a3'], ['Salmon', '#fa8072'], ['Red', '#e63946'],
    ['Turquoise', '#30d5c8'], ['Magenta', '#d63384'], ['Yellow', '#ffd60a'], ['Grey', '#8d99ae'], ['Tan', '#d2b48c'], ['Cyan', '#00b4d8'], ['Green', '#2dc653'],
    ['Mauve', '#b784a7'], ['Beige', '#e9d8a6'], ['Lilac', '#c8a2c8'], ['Black', '#2b2d42'], ['Peach', '#ffb38a'], ['Orange', '#fb8500']];
  function lab3(root, life) {
    var A = { m: 20, nPer: 20, bonf: 0, rounds: 0, fwHits: 0, totalFP: 0, last: null };
    var B = { every: 1, runs: 0, peekFP: 0, honestFP: 0, traj: [], anim: 0, current: null };
    var mode = 'A', ALPHA = 0.05, NMIN = 5, NMAX = 100;
    var mem = { a1: false, a100: false, bonf100: false, b200: false, b20: false };
    root.innerHTML = head(3, 7, 'The P-Hacking &amp; Multiple-Comparisons Casino', 'In this casino the true effect is <b>always zero</b> \u2014 the jelly beans do nothing and the "treatment" is pure placebo. Yet watch how easy it is to "discover" something anyway. That is the house edge of sloppy statistics.') +
      '<div class="lab-tabs">' + U.seg('mode', [['A', '\uD83C\uDF6C Mode A \u00B7 20-Test Jelly Bean Machine'], ['B', '\uD83D\uDC40 Mode B \u00B7 Peeking Simulator']], 'A') + '</div>' +
      '<div data-pane="A"><div class="lab-grid"><div class="stack"><section class="panel"><h2>Machine settings</h2>' +
      U.slider('m', 'Number of colors tested <i>m</i>', 1, 20, 1, 20, 'Each color is compared with a no-bean control group.') +
      U.slider('nPer', 'Kids per group', 10, 100, 5, 20) +
      '<label class="toggle"><input type="checkbox" data-bonf> Turn on Bonferroni correction</label>' +
      '<div class="ctl-hint" data-thr></div>' +
      '<div class="btn-row" style="margin-top:12px"><button type="button" class="btn primary small" data-act="test">\uD83C\uDFB0 Test all colors at once</button><button type="button" class="btn teal small" data-act="test100">\u26A1 Run 100 rounds</button><button type="button" class="btn small ghost" data-act="resetA">Reset</button></div></section>' +
      '<section class="panel"><h2>Scoreboard</h2><div class="stats">' +
      U.stat('rounds', 'Rounds played') + U.stat('fw', 'Rounds with \u2265 1 false alarm', 'simulated') + U.stat('fwT', 'Theory: 1 \u2212 (1 \u2212 \u03B1)<sup>m</sup>', '') + U.stat('avg', 'False alarms per round', '') +
      '</div><div class="compare-bars cmp" data-fwbars></div></section></div>' +
      '<div class="stack"><section class="panel"><h2>This round\'s results</h2><div class="beans" data-beans></div><div class="headlines" data-headlines></div></section></div></div></div>' +
      '<div data-pane="B" hidden><div class="lab-grid"><div class="stack"><section class="panel"><h2>The peeking researcher</h2>' +
      '<p class="ctl-hint" style="font-size:13.5px;margin:0 0 12px">Two groups, true difference = 0. Subjects are added one pair at a time from n = ' + NMIN + ' to n = ' + NMAX + ' per group. The <b>peeker</b> checks the p-value along the way and stops the moment it dips below 0.05. The <b>honest</b> researcher checks once, at n = ' + NMAX + '.</p>' +
      '<div class="ctl-top" style="margin-bottom:6px"><span>Peeker checks every\u2026</span></div>' + U.seg('every', [['1', '1 subject'], ['5', '5'], ['10', '10'], ['20', '20']], '1') +
      '<div class="btn-row" style="margin-top:14px"><button type="button" class="btn primary small" data-act="run1">\u25B6 Run 1 experiment</button><button type="button" class="btn teal small" data-act="run200">\u26A1 Run 200 instantly</button><button type="button" class="btn small ghost" data-act="resetB">Reset</button></div></section>' +
      '<section class="panel"><h2>False-positive rates</h2><div class="stats">' +
      U.stat('runs', 'Experiments run') + U.stat('honest', 'Honest (one look at n = 100)', 'should be \u2248 5%') + U.stat('peek', 'Peeker (stops at first p < 0.05)', '') +
      '</div><div class="compare-bars cmp" data-pkbars></div></section></div>' +
      '<div class="stack"><section class="panel"><h2>Running p-value</h2><div class="canvas-wrap"><canvas data-c="traj" role="img" aria-label="Running p-value as sample size grows, with the 0.05 line"></canvas></div>' +
      legend([['var(--red)', 'p < 0.05 "significance" zone'], ['var(--accent)', 'Current experiment', 'line'], ['var(--muted)', 'Previous experiments', 'line'], ['var(--amber)', 'Where the peeker stops']]) + '</section></div></div></div>' +
      '<div class="insight" data-insight></div><section class="missions" data-missions></section>';

    var paneA = root.querySelector('[data-pane="A"]'), paneB = root.querySelector('[data-pane="B"]');
    function thr() { return A.bonf ? ALPHA / A.m : ALPHA; }
    function playRound(rng) {
      var res = [], k, i;
      for (k = 0; k < A.m; k++) {
        var s = 0;
        for (i = 0; i < A.nPer; i++) s += U.gauss(rng);
        // Each color vs. its own fresh control group (independent tests), known SD = 1 -> z-test
        var c2 = 0;
        for (i = 0; i < A.nPer; i++) c2 += U.gauss(rng);
        var z = (s / A.nPer - c2 / A.nPer) / Math.sqrt(2 / A.nPer);
        res.push(U.pTwo(z));
      }
      var hits = res.filter(function (p) { return p < thr(); }).length;
      A.rounds++; A.totalFP += hits; if (hits) A.fwHits++;
      return res;
    }
    function drawA() {
      var t = thr(), fwT = 1 - Math.pow(1 - t, A.m);
      root.querySelector('[data-thr]').innerHTML = 'Each color is "significant" if p &lt; <b>' + (A.bonf ? (ALPHA + ' / ' + A.m + ' = ' + t.toPrecision(2)) : '0.05') + '</b>' + (A.bonf ? ' (Bonferroni)' : '');
      var beans = root.querySelector('[data-beans]'), heads = [];
      beans.innerHTML = '';
      var html = '';
      for (var k = 0; k < A.m; k++) {
        var p = A.last ? A.last[k] : null, hit = p != null && p < t;
        var pTxt = p == null ? 'not tested' : (p < 0.001 ? 'p < 0.001' : 'p = ' + p.toFixed(3));
        if (hit) heads.push('\uD83D\uDEA8 BREAKING: <b>' + BEANS[k][0] + ' jelly beans linked to acne!</b> (' + pTxt + ')');
        html += '<div class="bean' + (hit ? ' hit' : '') + '" style="--bean:' + BEANS[k][1] + '"><div class="jb"></div><div class="bn">' + BEANS[k][0] + '</div><div class="bp">' + pTxt + '</div></div>';
      }
      beans.innerHTML = html;
      root.querySelector('[data-headlines]').innerHTML = !A.last ? '<div class="headline calm">Press <b>Test all colors at once</b> to run your first round.</div>'
        : heads.length ? heads.map(function (h) { return '<div class="headline">' + h + '</div>'; }).join('') + '<div class="headline calm">Reality check: every color is pure placebo. Each "discovery" above is a false positive.</div>'
          : '<div class="headline calm">\u2705 No false alarms this round. Keep playing \u2014 the house edge shows up over many rounds.</div>';
      var sim = A.rounds ? A.fwHits / A.rounds : NaN;
      U.setStat(root, 'rounds', String(A.rounds));
      U.setStat(root, 'fw', A.rounds ? U.pct(sim, 1) : '\u2014', A.rounds ? (sim > 0.2 ? 'bad' : 'good') : '', A.fwHits + ' of ' + A.rounds + ' rounds');
      U.setStat(root, 'fwT', U.pct(fwT, 1), 'accent', '\u03B1 = ' + t.toPrecision(2) + ', m = ' + A.m);
      U.setStat(root, 'avg', A.rounds ? (A.totalFP / A.rounds).toFixed(2) : '\u2014', '', 'theory m \u00D7 \u03B1 = ' + (A.m * t).toFixed(2));
      root.querySelector('[data-fwbars]').innerHTML =
        '<div class="cmp-row"><span>Theory</span><div class="cmp-track"><div class="cmp-fill" style="width:' + (100 * fwT).toFixed(1) + '%;background:var(--accent)"></div></div><span class="num">' + U.pct(fwT, 1) + '</span></div>' +
        '<div class="cmp-row"><span>Simulated</span><div class="cmp-track"><div class="cmp-fill" style="width:' + (A.rounds ? (100 * sim).toFixed(1) : 0) + '%;background:var(--red)"></div></div><span class="num">' + (A.rounds ? U.pct(sim, 1) : '\u2014') + '</span></div>';
      root.querySelector('[data-insight]').innerHTML = A.bonf
        ? '<b>Bonferroni on:</b> each test must beat ' + ALPHA + '/' + A.m + ' = ' + t.toPrecision(2) + '. The chance of <i>any</i> false alarm across all ' + A.m + ' colors drops back to about ' + U.pct(fwT, 1) + '. The price: real effects also get harder to detect (less power).'
        : '<b>The jelly-bean trap:</b> one test at \u03B1 = 0.05 has a 5% false-alarm risk. Run ' + A.m + ' tests and the chance that <i>at least one</i> lights up is 1 \u2212 0.95<sup>' + A.m + '</sup> \u2248 <b>' + U.pct(fwT, 1) + '</b>. Report only the "winner" and you have p-hacked.';
    }
    // ---- Mode B ----
    function experiment(rng) {
      var sx = 0, sy = 0, pts = [], stopAt = null;
      for (var n = 1; n <= NMAX; n++) {
        sx += U.gauss(rng); sy += U.gauss(rng);
        if (n < NMIN) continue;
        var p = U.pTwo((sx / n - sy / n) / Math.sqrt(2 / n));
        pts.push([n, p]);
        var look = (n - NMIN) % B.every === 0 || n === NMAX;
        if (look && stopAt === null && p < ALPHA) stopAt = [n, p];
      }
      return { pts: pts, stopAt: stopAt, final: pts[pts.length - 1][1] };
    }
    function record(e) {
      B.runs++;
      if (e.stopAt) B.peekFP++;
      if (e.final < ALPHA) B.honestFP++;
      B.traj.push(e);
      if (B.traj.length > 30) B.traj.shift();
    }
    var cTraj = root.querySelector('[data-c="traj"]');
    function drawB(progress) {
      var C = U.colors(), f = U.fit(cTraj, 0.6, 380), ctx = f.ctx;
      var F = U.frame(ctx, f.w, f.h, { colors: C, x0: 0, x1: NMAX, y0: 0, y1: 1, xLabel: 'subjects per group (n)', yLabel: 'p-value', yTickVals: [0, 0.05, 0.25, 0.5, 0.75, 1], xTickVals: [0, 5, 20, 40, 60, 80, 100], yFmt: function (v) { return v === 0.05 ? '0.05' : String(v); } });
      ctx.fillStyle = U.alpha(C.red, 0.14);
      ctx.fillRect(F.X(0), F.Y(ALPHA), F.X(NMAX) - F.X(0), F.Y(0) - F.Y(ALPHA));
      ctx.strokeStyle = C.red; ctx.lineWidth = 1.5;
      ctx.beginPath(); ctx.moveTo(F.X(0), F.Y(ALPHA)); ctx.lineTo(F.X(NMAX), F.Y(ALPHA)); ctx.stroke();
      function path(pts, upto) {
        ctx.beginPath();
        for (var i = 0; i < pts.length && pts[i][0] <= upto; i++) { var x = F.X(pts[i][0]), y = F.Y(pts[i][1]); if (i) ctx.lineTo(x, y); else ctx.moveTo(x, y); }
        ctx.stroke();
      }
      ctx.lineWidth = 1; ctx.strokeStyle = U.alpha(C.muted, 0.28);
      B.traj.forEach(function (e) { if (e !== B.current) path(e.pts, NMAX); });
      if (B.current) {
        var upto = progress == null ? NMAX : progress;
        ctx.lineWidth = 2.4; ctx.strokeStyle = C.accent; path(B.current.pts, upto);
        var s = B.current.stopAt;
        if (s && s[0] <= upto) {
          var sx = F.X(s[0]), sy = F.Y(s[1]);
          ctx.fillStyle = C.amber; ctx.beginPath();
          for (var k = 0; k < 10; k++) { var r = k % 2 ? 4 : 9, a = -Math.PI / 2 + k * Math.PI / 5; ctx[k ? 'lineTo' : 'moveTo'](sx + r * Math.cos(a), sy + r * Math.sin(a)); }
          ctx.closePath(); ctx.fill();
          ctx.font = C.font; ctx.fillStyle = C.text; ctx.textAlign = s[0] > 60 ? 'right' : 'left';
          ctx.fillText('STOP! "Significant!" at n = ' + s[0] + ' (p = ' + s[1].toFixed(3) + ')', sx + (s[0] > 60 ? -12 : 12), Math.max(F.pad.t + 10, sy - 14));
        }
        if (upto >= NMAX) {
          var fin = B.current.final;
          ctx.font = C.fontSmall; ctx.fillStyle = C.muted; ctx.textAlign = 'right';
          ctx.fillText('honest final look: p = ' + fin.toFixed(3) + (fin < ALPHA ? ' (false positive)' : ' (correctly not significant)'), F.X(NMAX) - 4, F.pad.t + 22);
        }
      }
      var hr = B.runs ? B.honestFP / B.runs : NaN, pr = B.runs ? B.peekFP / B.runs : NaN;
      U.setStat(root, 'runs', String(B.runs));
      U.setStat(root, 'honest', B.runs ? U.pct(hr, 1) : '\u2014', B.runs ? (hr <= 0.08 ? 'good' : 'warn') : '', B.honestFP + ' false positives');
      U.setStat(root, 'peek', B.runs ? U.pct(pr, 1) : '\u2014', B.runs ? 'bad' : '', B.peekFP + ' false positives \u00B7 looks every ' + B.every);
      root.querySelector('[data-pkbars]').innerHTML =
        '<div class="cmp-row"><span>Honest</span><div class="cmp-track"><div class="cmp-fill" style="width:' + (B.runs ? 100 * hr : 0).toFixed(1) + '%;background:var(--teal)"></div></div><span class="num">' + (B.runs ? U.pct(hr, 1) : '\u2014') + '</span></div>' +
        '<div class="cmp-row"><span>Peeker</span><div class="cmp-track"><div class="cmp-fill" style="width:' + (B.runs ? 100 * pr : 0).toFixed(1) + '%;background:var(--red)"></div></div><span class="num">' + (B.runs ? U.pct(pr, 1) : '\u2014') + '</span></div>';
      root.querySelector('[data-insight]').innerHTML = '<b>Optional stopping:</b> a p-value wanders up and down by pure chance. If you look ' + (B.every === 1 ? 'after every subject' : 'every ' + B.every + ' subjects') + ' and stop the first time it dips under 0.05, you give chance many tickets to win. ' +
        (B.runs >= 50 ? 'Your peeker is fooled <b>' + U.pct(pr, 0) + '</b> of the time vs. <b>' + U.pct(hr, 0) + '</b> for the honest researcher.' : 'Run a few hundred experiments to measure the damage.') + ' Fix: pre-register the sample size, or use a proper sequential-testing correction.';
    }
    function stopAnim() { if (B.anim) { window.cancelAnimationFrame(B.anim); B.anim = 0; } }
    function animate(e) {
      stopAnim();
      B.current = e;
      var t0 = null, dur = 1600;
      function step(ts) {
        if (t0 === null) t0 = ts;
        var frac = Math.min(1, (ts - t0) / dur), upto = NMIN + frac * (NMAX - NMIN);
        if (e.stopAt && upto >= e.stopAt[0] && frac < 1 && !e.paused) { e.paused = ts; }
        if (e.paused && ts - e.paused < 650) { drawB(e.stopAt[0]); B.anim = window.requestAnimationFrame(step); return; }
        if (e.paused && !e.resumed) {
          e.resumed = true;
          t0 += ts - e.paused;
          frac = Math.min(1, (ts - t0) / dur);
          upto = NMIN + frac * (NMAX - NMIN);
        }
        drawB(upto);
        if (frac < 1) B.anim = window.requestAnimationFrame(step); else { B.anim = 0; record(e); drawB(); missionsUpdate(null, mem); }
      }
      B.anim = window.requestAnimationFrame(step);
    }
    var missionsUpdate = U.missions(root.querySelector('[data-missions]'), [
      { title: 'Test 20 colors at once', text: 'In Mode A, press <b>Test all colors at once</b>. How many "discoveries" light up?',
        check: function () { return mem.a1; },
        reveal: 'On average m \u00D7 \u03B1 = 20 \u00D7 0.05 = 1 false discovery per round, even though no bean does anything. Some rounds have 0, some have 2 or 3.' },
      { title: 'Measure the house edge', text: 'With 20 colors and no correction, <b>Run 100 rounds</b>. Does the simulated false-alarm rate approach the theory?',
        check: function () { return mem.a100; },
        reveal: 'It hovers near 1 \u2212 0.95\u00B2\u2070 \u2248 64.2%. Most rounds produce at least one "breaking news" headline from pure noise.' },
      { title: 'Call in Bonferroni', text: 'Turn on <b>Bonferroni</b> and run 100 rounds again. What happens to the rate?',
        check: function () { return mem.bonf100; },
        reveal: 'It falls to about 4.9%: each color must now beat 0.05/20 = 0.0025. The family of 20 tests is back to roughly a 5% false-alarm risk.' },
      { title: 'Catch the peeker', text: 'In Mode B, peek <b>every 1 subject</b> and run 200 experiments. Compare the two rates.',
        check: function () { return mem.b200; },
        reveal: 'The honest researcher stays near 5%; the peeker typically lands around 25\u201335%. Same data, same test \u2014 only the stopping rule changed.' },
      { title: 'Peek less, still lose', text: 'Switch to peeking <b>every 20 subjects</b> and run 200 more. Does the problem vanish?',
        check: function () { return mem.b20; },
        reveal: 'Fewer looks means less inflation (often \u224810\u201314%), but it is still well above 5%. Any data-dependent stopping rule needs a correction or a pre-registered plan.' }
    ]);
    function showMode(m) {
      mode = m;
      paneA.hidden = m !== 'A'; paneB.hidden = m !== 'B';
      if (m === 'A') drawA(); else drawB();
    }
    U.bindSliders(paneA, A, { m: function (v) { return v + ' colors'; }, nPer: function (v) { return v + ' kids'; } }, function () {
      A.rounds = 0; A.fwHits = 0; A.totalFP = 0; A.last = null; drawA();
    });
    U.bindSeg(root, 'mode', showMode);
    U.bindSeg(root, 'every', function (v) { stopAnim(); B.every = +v; B.runs = 0; B.peekFP = 0; B.honestFP = 0; B.traj = []; B.current = null; drawB(); });
    life.on(root.querySelector('[data-bonf]'), 'change', function (e) {
      A.bonf = e.target.checked ? 1 : 0; A.rounds = 0; A.fwHits = 0; A.totalFP = 0; A.last = null; drawA();
    });
    life.on(root, 'click', function (e) {
      var b = e.target.closest('[data-act]');
      if (!b) return;
      var a = b.getAttribute('data-act'), r;
      if (a === 'test') { r = U.rng(U.newSeed()); A.last = playRound(r); mem.a1 = true; drawA(); }
      if (a === 'test100') {
        r = U.rng(U.newSeed());
        for (var k = 0; k < 100; k++) A.last = playRound(r);
        mem.a1 = true;
        if (A.m === 20 && !A.bonf) mem.a100 = true;
        if (A.bonf && A.rounds >= 100) mem.bonf100 = true;
        drawA();
      }
      if (a === 'resetA') { A.rounds = 0; A.fwHits = 0; A.totalFP = 0; A.last = null; drawA(); }
      if (a === 'run1') { animate(experiment(U.rng(U.newSeed()))); }
      if (a === 'run200') {
        stopAnim();
        r = U.rng(U.newSeed());
        var ex;
        for (var j = 0; j < 200; j++) { ex = experiment(r); record(ex); }
        B.current = ex;
        if (B.every === 1 && B.runs >= 200) mem.b200 = true;
        if (B.every === 20 && B.runs >= 200) mem.b20 = true;
        drawB();
      }
      if (a === 'resetB') { stopAnim(); B.runs = 0; B.peekFP = 0; B.honestFP = 0; B.traj = []; B.current = null; drawB(); }
      missionsUpdate(null, mem);
    });
    life.add(stopAnim);
    showMode('A');
    life.resize(root.querySelector('.lab-tabs').parentNode, function () { if (mode === 'B') drawB(); });
    life.on(window, 'edc-theme', function () { if (mode === 'B') drawB(); else drawA(); });
  }

  /* ================================================================== *
   * LAB 4 - Chart Lie Detector & Simpson's Paradox Explorer
   * ================================================================== */
  function lab4(root, life) {
    // ---- deterministic datasets ----
    var r1 = U.rng(4242);
    var months = [];
    for (var t = 0; t < 36; t++) months.push(70 + 0.25 * t + 4 * Math.sin(2 * Math.PI * t / 12) + 1.2 * U.gauss(r1));
    var phones = [9.1, 9.8, 10.4, 8.7, 10.9, 9.5, 7.2, 10.1, 6.8, 9.9, 10.6, 7.5];
    var r2 = U.rng(99);
    var scores = [];
    for (var s = 0; s < 45; s++) scores.push(U.clamp(58 + 6 * U.gauss(r2), 30, 100));
    for (s = 0; s < 45; s++) scores.push(U.clamp(84 + 5 * U.gauss(r2), 30, 100));
    var BAT = { a: 10.2, b: 10.6 };

    var L = { trick: 'axis', on: true, axis0: 10.0, wStart: 3, wLen: 6, drop: 3, bins: 25 };
    var SP = { aEn: 50, aEp: 92, aHn: 250, aHp: 56, bEn: 250, bEp: 84, bHn: 50, bHp: 48 };
    var DEFAULT_SP = JSON.parse(JSON.stringify(SP));
    var mem = { axisSeen: false, reversed: false, paradoxBroken: false, balanced: false, binsBlob: false };

    var TRICKS = {
      axis: { name: 'Truncated y-axis', ctl: U.slider('axis0', 'Manipulated y-axis starts at', 0, 10.1, 0.1, 10.0, 'Honest bar charts start at 0.') },
      window: { name: 'Cherry-picked time window', ctl: U.slider('wStart', 'Window starts at month', 0, 30, 1, 3) + U.slider('wLen', 'Window length (months)', 4, 36, 1, 6) },
      outlier: { name: 'Silent outlier drop', ctl: U.slider('drop', 'Lowest phones quietly deleted', 0, 5, 1, 3, 'No rule announced in advance \u2014 just "those look weird".') },
      bins: { name: 'Histogram bin-width games', ctl: U.slider('bins', 'Manipulated bin width (points)', 1, 30, 1, 25, 'Honest choice here: 5-point bins.') }
    };
    root.innerHTML = head(4, '5\u20136', 'Chart Lie Detector &amp; Simpson\'s Paradox Explorer', 'The same honest numbers can tell opposite stories depending on how they are drawn and grouped. Panel A lets you <b>commit four classic chart crimes</b> and measures the distortion. Panel B makes <b>Simpson\'s paradox</b> happen in front of your eyes.') +
      '<section class="panel"><h2>Panel A \u00B7 Visual Lie Detector</h2>' +
      U.seg('trick', [['axis', '\u2702 Truncated axis'], ['window', '\uD83C\uDF52 Cherry-picked window'], ['outlier', '\uD83D\uDDD1 Outlier drop'], ['bins', '\uD83D\uDCCA Bin-width games']], 'axis') +
      '<div class="lab-grid" style="margin-top:14px"><div><label class="toggle"><input type="checkbox" data-on checked> Apply the trick to the right-hand chart</label><div data-trick-ctl></div>' +
      '<div class="meter"><div class="ctl-top"><span>Distortion meter</span><span class="ctl-val" data-meter-val>\u2014</span></div><div class="meter-track"><div class="meter-needle" data-needle style="left:0%"></div></div><div class="meter-scale"><span>honest</span><span>misleading</span><span>outright lie</span></div><div class="meter-text" data-meter-text></div></div></div>' +
      '<div class="twin"><div><div class="twin-title honest">\u2714 Honest chart</div><div class="canvas-wrap"><canvas data-c="honest" role="img" aria-label="Honest chart"></canvas></div></div>' +
      '<div><div class="twin-title lie">\u26A0 Manipulated chart</div><div class="canvas-wrap"><canvas data-c="lie" role="img" aria-label="Manipulated chart"></canvas></div></div></div></div></section>' +
      '<section class="panel" style="margin-top:16px"><h2>Panel B \u00B7 Simpson\'s Paradox Explorer</h2>' +
      '<p class="ctl-hint" style="font-size:14px;margin:-4px 0 12px">Two study methods, two puzzle difficulties. Success rate = students who solved the puzzle. Drag the sliders and watch the overall winner flip.</p>' +
      '<div class="banner" data-banner></div>' +
      '<div class="lab-grid"><div class="simp-grid">' +
      cell('A', 'E', 'Method A \u00B7 Easy', SP.aEn, SP.aEp) + cell('A', 'H', 'Method A \u00B7 Hard', SP.aHn, SP.aHp) +
      cell('B', 'E', 'Method B \u00B7 Easy', SP.bEn, SP.bEp) + cell('B', 'H', 'Method B \u00B7 Hard', SP.bHn, SP.bHp) +
      '<div class="btn-row" style="grid-column:1/-1"><button type="button" class="btn small primary" data-act="paradox">\u21BA Reset to paradox</button><button type="button" class="btn small" data-act="balance">\u2696 Balance group sizes</button></div></div>' +
      '<div><div class="bars" data-bars></div><div class="bar-labels"><div>Easy puzzles</div><div>Hard puzzles</div><div class="agg">Everyone combined</div></div>' +
      legend([['var(--accent)', 'Method A'], ['var(--teal)', 'Method B'], ['var(--amber)', 'winner (outlined)']]) +
      '<table class="mini-table" data-table></table></div></div></section>' +
      '<div class="insight" data-insight></div><section class="missions" data-missions></section>';

    function cell(m, d, title, n, p) {
      var k = m.toLowerCase() + d;
      return '<div class="simp-cell"><h4><span>' + title + '</span><span class="muted" data-cnt="' + k + '"></span></h4>' +
        U.slider(k + 'n', 'Students', 10, 400, 10, n) + U.slider(k + 'p', 'Success rate', 0, 100, 1, p) + '</div>';
    }
    var cH = root.querySelector('[data-c="honest"]'), cL = root.querySelector('[data-c="lie"]');

    function bars(canvas, vals, labels, y0, colors, note) {
      var C = U.colors(), f = U.fit(canvas, 0.78, 340), ctx = f.ctx;
      var maxV = Math.max.apply(null, vals);
      var y1 = y0 + Math.max(0.5, (maxV - y0) * 1.24);
      var pad = { l: 46, r: 14, t: 30, b: 34 };
      var F = U.frame(ctx, f.w, f.h, { colors: C, pad: pad, x0: 0, x1: vals.length, y0: y0, y1: y1, xTicks: false, yFmt: function (v) { return v.toFixed(y1 - y0 < 3 ? 1 : 0); } });
      ctx.font = C.fontSmall; ctx.fillStyle = C.muted; ctx.textAlign = 'left'; ctx.textBaseline = 'top';
      ctx.fillText('battery life (h)', pad.l, 6);
      if (note) { ctx.fillStyle = C.red; ctx.font = C.fontSmall; ctx.textAlign = 'right'; ctx.textBaseline = 'top'; ctx.fillText(note, f.w - pad.r, 6); }
      var bw = (F.X(1) - F.X(0)) * 0.5;
      vals.forEach(function (v, i) {
        var x = F.X(i + 0.5) - bw / 2, y = F.Y(v);
        ctx.fillStyle = colors[i]; ctx.fillRect(x, y, bw, F.Y(y0) - y);
        ctx.fillStyle = C.text; ctx.font = C.font; ctx.textAlign = 'center'; ctx.textBaseline = 'bottom';
        ctx.fillText(v.toFixed(1) + ' h', x + bw / 2, y - 5);
        ctx.fillStyle = C.muted; ctx.textBaseline = 'top';
        ctx.fillText(labels[i], x + bw / 2, f.h - F.pad.b + 8);
      });
    }
    function slope(xs, ys) {
      var mx = U.mean(xs), my = U.mean(ys), num = 0, den = 0;
      for (var i = 0; i < xs.length; i++) { num += (xs[i] - mx) * (ys[i] - my); den += (xs[i] - mx) * (xs[i] - mx); }
      return { b: den ? num / den : 0, a: my - (den ? num / den : 0) * mx };
    }
    function line(canvas, from, to, tight) {
      var C = U.colors(), f = U.fit(canvas, 0.78, 340), ctx = f.ctx;
      var xs = [], ys = [];
      for (var i = from; i < to; i++) { xs.push(i + 1); ys.push(months[i]); }
      var lo = Math.min.apply(null, ys), hi = Math.max.apply(null, ys);
      var y0 = tight ? Math.floor(lo - 0.5) : 60, y1 = tight ? Math.ceil(hi + 0.5) : 90;
      var pad = { l: 46, r: 14, t: 38, b: 34 };
      var F = U.frame(ctx, f.w, f.h, { colors: C, pad: pad, x0: from + 0.5, x1: to + 0.5, y0: y0, y1: y1, xLabel: 'month', xCount: 6 });
      var fit = slope(xs, ys);
      ctx.font = C.fontSmall; ctx.fillStyle = C.muted; ctx.textAlign = 'left'; ctx.textBaseline = 'top';
      ctx.fillText('avg quiz score', pad.l, 4);
      ctx.font = C.font; ctx.fillStyle = fit.b >= 0 ? C.green : C.red; ctx.textAlign = 'right'; ctx.textBaseline = 'top';
      ctx.fillText('trend ' + (fit.b >= 0 ? '+' : '\u2212') + Math.abs(fit.b).toFixed(2) + ' pts/month', f.w - pad.r, 18);
      ctx.save();
      ctx.beginPath(); ctx.rect(pad.l, pad.t, f.w - pad.l - pad.r, f.h - pad.t - pad.b); ctx.clip();
      ctx.strokeStyle = C.accent; ctx.lineWidth = 2.2; ctx.beginPath();
      xs.forEach(function (x, k) { if (k) ctx.lineTo(F.X(x), F.Y(ys[k])); else ctx.moveTo(F.X(x), F.Y(ys[k])); }); ctx.stroke();
      ctx.fillStyle = C.accent;
      xs.forEach(function (x, k) { ctx.beginPath(); ctx.arc(F.X(x), F.Y(ys[k]), 2.6, 0, Math.PI * 2); ctx.fill(); });
      ctx.strokeStyle = fit.b >= 0 ? C.green : C.red; ctx.lineWidth = 2; ctx.setLineDash([6, 4]);
      ctx.beginPath(); ctx.moveTo(F.X(xs[0]), F.Y(fit.a + fit.b * xs[0])); ctx.lineTo(F.X(xs[xs.length - 1]), F.Y(fit.a + fit.b * xs[xs.length - 1])); ctx.stroke(); ctx.setLineDash([]);
      ctx.restore();
      return fit.b;
    }
    function dots(canvas, vals, hiddenCount) {
      var C = U.colors(), f = U.fit(canvas, 0.78, 340), ctx = f.ctx;
      var sorted = vals.slice().sort(function (a, b) { return a - b; });
      var kept = sorted.slice(hiddenCount);
      var F = U.frame(ctx, f.w, f.h, { colors: C, x0: 0, x1: 1, y0: 6, y1: 11.5, xTicks: false, yLabel: 'battery life (h)' });
      var r = U.rng(5);
      vals.forEach(function (v) {
        var x = F.X(0.3 + 0.4 * r());          // draw jitter for every point so positions match across charts
        if (sorted.indexOf(v) < hiddenCount) return;
        ctx.beginPath(); ctx.arc(x, F.Y(v), 5.5, 0, Math.PI * 2);
        ctx.fillStyle = U.alpha(C.accent, 0.75); ctx.fill();
      });
      var m = U.mean(kept);
      ctx.strokeStyle = C.amber; ctx.lineWidth = 2.5;
      ctx.beginPath(); ctx.moveTo(F.X(0.15), F.Y(m)); ctx.lineTo(F.X(0.85), F.Y(m)); ctx.stroke();
      ctx.font = C.font; ctx.fillStyle = C.amber; ctx.textAlign = 'left'; ctx.textBaseline = 'bottom';
      ctx.fillText('mean ' + m.toFixed(2) + ' h  (n = ' + kept.length + ')', F.X(0.15), F.Y(m) - 8);
      return m;
    }
    function hist(canvas, width) {
      var C = U.colors(), f = U.fit(canvas, 0.78, 340), ctx = f.ctx;
      var lo = 30, hi = 100, nb = Math.ceil((hi - lo) / width), counts = [];
      for (var b = 0; b < nb; b++) counts[b] = 0;
      scores.forEach(function (v) { counts[U.clamp(Math.floor((v - lo) / width), 0, nb - 1)]++; });
      var mx = Math.max.apply(null, counts);
      var pad = { l: 46, r: 14, t: 30, b: 34 };
      var F = U.frame(ctx, f.w, f.h, { colors: C, pad: pad, x0: lo, x1: lo + nb * width, y0: 0, y1: mx * 1.24, xLabel: 'test score' });
      ctx.fillStyle = U.alpha(C.accent, 0.8);
      counts.forEach(function (c, k) { var x0 = F.X(lo + k * width), x1 = F.X(lo + (k + 1) * width); ctx.fillRect(x0 + 0.5, F.Y(c), Math.max(1, x1 - x0 - 1), F.Y(0) - F.Y(c)); });
      var peaks = 0;
      for (var k = 0; k < nb; k++) {
        var left = k > 0 ? counts[k - 1] : -1, right = k < nb - 1 ? counts[k + 1] : -1;
        if (counts[k] >= 2 && counts[k] > left && counts[k] >= right) peaks++;
      }
      ctx.font = C.fontSmall; ctx.fillStyle = C.muted; ctx.textAlign = 'left'; ctx.textBaseline = 'top';
      ctx.fillText('students', pad.l, 6);
      ctx.font = C.font; ctx.fillStyle = C.text; ctx.textAlign = 'right'; ctx.textBaseline = 'top';
      ctx.fillText(width + '-point bins \u00B7 ' + peaks + (peaks === 1 ? ' peak' : ' peaks'), f.w - pad.r, 6);
      return peaks;
    }
    function meter(score, label, text) {
      root.querySelector('[data-needle]').style.left = U.clamp(score, 0, 100) + '%';
      root.querySelector('[data-meter-val]').textContent = label;
      root.querySelector('[data-meter-text]').innerHTML = text;
    }
    function drawA() {
      var C = U.colors(), tr = L.trick, on = L.on;
      if (tr === 'axis') {
        var start = on ? L.axis0 : 0;
        bars(cH, [BAT.a, BAT.b], ['Brand A', 'Brand B'], 0, [C.muted, C.accent]);
        bars(cL, [BAT.a, BAT.b], ['Brand A', 'Brand B'], start, [C.muted, C.accent], start > 0 ? 'axis starts at ' + start.toFixed(1) + ' h!' : '');
        var dataChange = (BAT.b - BAT.a) / BAT.a, visual = (BAT.b - BAT.a) / (BAT.a - start), lf = visual / dataChange;
        if (start >= 9.5) mem.axisSeen = true;
        meter(Math.log(lf) / Math.log(50) * 100, 'Lie Factor ' + lf.toFixed(1),
          lf < 1.2 ? 'Bars start at zero, so bar length is honest: Brand B really is just <b>' + U.pct(dataChange, 1) + '</b> better.'
            : 'Brand B\u2019s bar looks <b>' + (1 + visual).toFixed(1) + '\u00D7</b> as tall as Brand A\u2019s (+' + U.pct(visual, 0) + '), but the real difference is only <b>+' + U.pct(dataChange, 1) + '</b>. Tufte\u2019s Lie Factor = shown effect \u00F7 real effect = <b>' + lf.toFixed(1) + '</b>.');
      } else if (tr === 'window') {
        var full = line(cH, 0, 36, false);
        var a = Math.min(L.wStart, 36 - 4), b = Math.min(36, a + L.wLen);
        var part = on ? line(cL, a, b, true) : line(cL, 0, 36, false);
        var ratio = part / full, score = ratio < 0 ? 100 : U.clamp(Math.abs(Math.log(Math.max(ratio, 1e-3))) / Math.log(5) * 100, 0, 100);
        if (on && ratio < 0) mem.reversed = true;
        meter(on ? score : 0, on ? (ratio < 0 ? 'TREND REVERSED' : ratio.toFixed(1) + '\u00D7 the real trend') : 'honest',
          !on ? 'Showing all 36 months: scores rise about <b>+' + full.toFixed(2) + ' points/month</b>, with a seasonal wiggle.'
            : 'The full record rises <b>+' + full.toFixed(2) + '</b> points/month. Months ' + (a + 1) + '\u2013' + b + ' alone show <b>' + (part >= 0 ? '+' : '\u2212') + Math.abs(part).toFixed(2) + '</b> points/month' + (ratio < 0 ? ' \u2014 the opposite story! ' : '. ') + 'A zoomed y-axis makes it look even more dramatic.');
      } else if (tr === 'outlier') {
        var all = dots(cH, phones, 0), kd = on ? L.drop : 0, kept = dots(cL, phones, kd);
        var se = U.sd(phones) / Math.sqrt(phones.length), shift = kept - all;
        meter(U.clamp(Math.abs(shift) / se * 25, 0, 100), kd ? '+' + shift.toFixed(2) + ' h' : 'honest',
          !kd ? 'All 12 phones shown: the honest average is <b>' + all.toFixed(2) + ' h</b>.'
            : 'Quietly deleting the ' + kd + ' lowest phone' + (kd > 1 ? 's' : '') + ' lifts the advertised average from <b>' + all.toFixed(2) + ' h</b> to <b>' + kept.toFixed(2) + ' h</b> (+' + shift.toFixed(2) + ' h, about ' + (shift / se).toFixed(1) + ' standard errors). Honest rule: decide exclusions <i>before</i> seeing data, log them, and show results with and without.');
      } else {
        var hp = hist(cH, 5), w2 = on ? L.bins : 5, lp = hist(cL, w2);
        if (on && L.bins >= 20 && lp < 2) mem.binsBlob = true;
        var sc = U.clamp(Math.abs(Math.log(w2 / 5)) / Math.log(5) * 100, 0, 100);
        meter(sc, w2 === 5 ? 'honest' : w2 + '-pt bins',
          w2 >= 15 ? 'Fat ' + w2 + '-point bins melt two groups of students (around 58 and 84) into one blob \u2014 the story "this class has two very different groups" disappears.'
            : w2 <= 2 ? 'Tiny ' + w2 + '-point bins turn random wiggles into many fake "peaks". Too-thin bins invent patterns; too-fat bins hide them.'
              : 'With ' + w2 + '-point bins both humps (around 58 and 84) are visible: ' + lp + ' peaks vs. ' + hp + ' in the honest view.');
      }
    }
    function computeSP() {
      var c = {};
      ['aE', 'aH', 'bE', 'bH'].forEach(function (k) { var n = SP[k + 'n'], s = Math.round(n * SP[k + 'p'] / 100); c[k] = { n: n, s: s, r: n ? s / n : 0 }; });
      c.a = { n: c.aE.n + c.aH.n, s: c.aE.s + c.aH.s }; c.a.r = c.a.s / c.a.n;
      c.b = { n: c.bE.n + c.bH.n, s: c.bE.s + c.bH.s }; c.b.r = c.b.s / c.b.n;
      var aWinsE = c.aE.r > c.bE.r, aWinsH = c.aH.r > c.bH.r, aWinsAll = c.a.r > c.b.r;
      var bWinsE = c.bE.r > c.aE.r, bWinsH = c.bH.r > c.aH.r, bWinsAll = c.b.r > c.a.r;
      c.paradox = (aWinsE && aWinsH && bWinsAll) || (bWinsE && bWinsH && aWinsAll);
      return c;
    }
    function drawB() {
      var c = computeSP();
      ['aE', 'aH', 'bE', 'bH'].forEach(function (k) { var el = root.querySelector('[data-cnt="' + k + '"]'); if (el) el.textContent = c[k].s + ' / ' + c[k].n; });
      var groups = [[c.aE, c.bE], [c.aH, c.bH], [c.a, c.b]];
      root.querySelector('[data-bars]').innerHTML = groups.map(function (g) {
        var winA = g[0].r > g[1].r, winB = g[1].r > g[0].r;
        return '<div class="bar-group"><div class="bar-pair">' +
          '<div class="vbar' + (winA ? ' win' : '') + '" style="height:' + (100 * g[0].r).toFixed(1) + '%;background:var(--accent)"><span>A ' + U.pct(g[0].r, 0) + '</span></div>' +
          '<div class="vbar' + (winB ? ' win' : '') + '" style="height:' + (100 * g[1].r).toFixed(1) + '%;background:var(--teal)"><span>B ' + U.pct(g[1].r, 0) + '</span></div></div></div>';
      }).join('');
      var row = function (name, x) { return '<td>' + x.s + ' / ' + x.n + '</td><td>' + U.pct(x.r, 1) + '</td>'; };
      root.querySelector('[data-table]').innerHTML = '<thead><tr><th>Group</th><th>A solved</th><th>A rate</th><th>B solved</th><th>B rate</th></tr></thead><tbody>' +
        '<tr><td>Easy</td>' + row('', c.aE) + row('', c.bE) + '</tr><tr><td>Hard</td>' + row('', c.aH) + row('', c.bH) + '</tr>' +
        '<tr><td><b>Combined</b></td>' + row('', c.a) + row('', c.b) + '</tr></tbody>';
      var banner = root.querySelector('[data-banner]');
      var hardA = c.aH.n / c.a.n, hardB = c.bH.n / c.b.n;
      if (c.paradox) {
        var w = c.aE.r > c.bE.r ? 'A' : 'B', lsr = w === 'A' ? 'B' : 'A';
        banner.className = 'banner on';
        banner.innerHTML = '\u26A0 PARADOX ACTIVE: Method ' + w + ' wins in BOTH groups, yet Method ' + lsr + ' wins overall!';
      } else {
        banner.className = 'banner off';
        banner.textContent = 'No paradox right now: the combined result agrees with the subgroup results (or the subgroups disagree with each other).';
        if (SP.aEn !== DEFAULT_SP.aEn || SP.aHn !== DEFAULT_SP.aHn || SP.bEn !== DEFAULT_SP.bEn || SP.bHn !== DEFAULT_SP.bHn) mem.paradoxBroken = true;
      }
      root.querySelector('[data-insight]').innerHTML = '<b>Why it happens:</b> ' + U.pct(hardA, 0) + ' of Method A\u2019s students got <i>hard</i> puzzles, versus ' + U.pct(hardB, 0) + ' of Method B\u2019s. ' +
        'The combined rate is a <i>weighted</i> average, so whichever method faces more hard puzzles gets dragged down \u2014 even if it is better at both difficulties. ' +
        'Puzzle difficulty is a lurking (confounding) variable: compare like with like, then combine fairly.';
    }
    var missionsUpdate = U.missions(root.querySelector('[data-missions]'), [
      { title: 'Make a 4% gap look like 200%', text: 'In <b>Truncated axis</b>, drag the manipulated axis start up to 9.5 h or more. Read the Lie Factor.',
        check: function () { return mem.axisSeen; },
        reveal: 'At a 10.0 h start, B\u2019s bar is 3\u00D7 taller even though it is only 3.9% better: a Lie Factor of about 51. Bars encode size by length, so they need a zero baseline.' },
      { title: 'Reverse the trend', text: 'In <b>Cherry-picked window</b>, find a window where a rising record looks like it is falling.',
        check: function () { return mem.reversed; },
        reveal: 'Any short window that starts at a seasonal peak and ends in a trough "proves" decline. Always ask: why does the chart start <i>there</i>?' },
      { title: 'Hide the two groups', text: 'In <b>Bin-width games</b>, make the bins 20+ points wide. Where did the second hump go?',
        check: function () { return mem.binsBlob; },
        reveal: 'Wide bins average away structure. Good practice: try several bin widths, and overlay the individual data points when n is small.' },
      { title: 'Break the paradox', text: 'In Panel B, press <b>Balance group sizes</b> (or drag the student counts) until the paradox banner turns off.',
        check: function () { return mem.paradoxBroken; },
        reveal: 'When both methods face the same mix of easy and hard puzzles, the overall comparison agrees with the subgroups again. The paradox comes from unequal group mixes, not from the methods themselves.' }
    ]);
    function renderTrickCtl() {
      var holder = root.querySelector('[data-trick-ctl]');
      holder.innerHTML = TRICKS[L.trick].ctl;
      U.bindSliders(holder, L, {
        axis0: function (v) { return v.toFixed(1) + ' h'; }, wStart: function (v) { return 'month ' + (v + 1); }, wLen: function (v) { return v + ' months'; },
        drop: function (v) { return v + ' phones'; }, bins: function (v) { return v + ' points'; }
      }, function () { drawA(); missionsUpdate(null, mem); });
    }
    U.bindSeg(root, 'trick', function (v) { L.trick = v; renderTrickCtl(); drawA(); missionsUpdate(null, mem); });
    life.on(root.querySelector('[data-on]'), 'change', function (e) { L.on = e.target.checked; drawA(); missionsUpdate(null, mem); });
    var spPanel = root.querySelector('.simp-grid');
    var spCtl = U.bindSliders(spPanel, SP, (function () {
      var f = {};
      ['aE', 'aH', 'bE', 'bH'].forEach(function (k) { f[k + 'n'] = function (v) { return String(v); }; f[k + 'p'] = function (v) { return v + '%'; }; });
      return f;
    })(), function () { drawB(); missionsUpdate(null, mem); });
    life.on(root, 'click', function (e) {
      var b = e.target.closest('[data-act]');
      if (!b) return;
      var a = b.getAttribute('data-act');
      if (a === 'paradox') Object.keys(DEFAULT_SP).forEach(function (k) { spCtl.set(k, DEFAULT_SP[k]); });
      if (a === 'balance') { ['aEn', 'aHn', 'bEn', 'bHn'].forEach(function (k) { spCtl.set(k, 150); }); mem.balanced = true; }
      drawB(); missionsUpdate(null, mem);
    });
    renderTrickCtl();
    drawA(); drawB();
    life.resize(root.querySelector('.twin'), drawA);
    life.on(window, 'edc-theme', drawA);
  }

  /* ================================================================== *
   * LAB 5 - Replication & File-Drawer Simulator
   * ================================================================== */
  function lab5(root, life) {
    var K = 50;
    var S = { d: 0.3, n: 20, bias: 100, seed: 5150 };
    var open = { on: false, prev: 100 }, mem = { curse: false, open: false, ghost: false, power: false };
    root.innerHTML = head(5, '4 &amp; 8', 'Replication &amp; File-Drawer Simulator', 'Simulate a whole research field: <b>50 labs</b> study the same question. Journals love "significant" results, so the boring ones vanish into the file drawer. See how the published record drifts away from the truth \u2014 and how open science pulls it back.') +
      '<div class="lab-grid"><div class="stack"><section class="panel"><h2>The research field</h2>' +
      U.slider('d', 'True effect size (Cohen\u2019s d)', 0, 1, 0.05, 0.3, 'What nature knows. 0.2 small \u00B7 0.5 medium \u00B7 0.8 large.') +
      U.slider('n', 'Typical sample size per group <i>n</i>', 5, 200, 5, 20, 'Each lab\u2019s n varies around this (\u00B160%).') +
      U.slider('bias', 'Publication bias: non-significant results hidden', 0, 100, 5, 100, '"Only publish p < 0.05" strength.') +
      '<div class="btn-row" style="margin-top:12px"><button type="button" class="btn primary small" data-act="field">\uD83C\uDFB2 Run a new field of 50 studies</button></div>' +
      '<button type="button" class="btn teal" data-act="open" style="width:100%;margin-top:10px">\uD83D\uDD13 Switch to Pre-Registered Open Science (0% file-drawer)</button></section>' +
      '<section class="panel"><h2>What the field "knows"</h2><div class="stats">' +
      U.stat('truth', 'True effect') + U.stat('pub', 'Published average', '') + U.stat('allavg', 'Average of ALL 50 studies', 'including the file drawer') +
      U.stat('power', 'Empirical power', '') + U.stat('repl', 'Replication success', 'published significant studies, re-run once') + U.stat('count', 'Published / hidden') +
      '</div></section></div>' +
      '<div class="stack"><section class="panel"><h2>Funnel plot</h2><div class="canvas-wrap"><canvas data-c="funnel" role="img" aria-label="Funnel plot of 50 studies: observed effect versus standard error"></canvas></div>' +
      legend([['var(--accent)', 'Published study'], ['var(--muted)', 'Hidden in file drawer (ghost)'], ['var(--green)', 'True effect', 'line'], ['var(--amber)', 'Published average', 'line'], ['var(--red)', 'Significance boundary (|d| = 1.96\u00B7SE)', 'line']]) + '</section></div></div>' +
      '<div class="insight" data-insight></div><section class="missions" data-missions></section>';

    function field() {
      var r = U.rng(S.seed), out = [];
      for (var i = 0; i < K; i++) {
        var u = r(), z = U.gauss(r), v = r(), z2 = U.gauss(r);
        var ni = Math.max(4, Math.round(S.n * (0.4 + 1.2 * u)));
        var se = Math.sqrt(2 / ni), est = S.d + se * z, p = U.pTwo(est / se), sig = p < 0.05;
        var published = sig || v >= S.bias / 100;
        var repEst = S.d + se * z2, repSig = U.pTwo(repEst / se) < 0.05 && (repEst > 0) === (est > 0);
        out.push({ n: ni, se: se, est: est, p: p, sig: sig, pub: published, rep: repSig });
      }
      return out;
    }
    var cF = root.querySelector('[data-c="funnel"]');
    function draw(st, pubAvg) {
      var C = U.colors(), f = U.fit(cF, 0.72, 470), ctx = f.ctx;
      var seMax = 0, lo = -0.8, hi = 1.6;
      st.forEach(function (s) { seMax = Math.max(seMax, s.se); lo = Math.min(lo, s.est - 0.1); hi = Math.max(hi, s.est + 0.1); });
      seMax = Math.max(0.2, seMax * 1.08);
      var pad = { l: 50, r: 16, t: 22, b: 36 };
      var X = function (v) { return pad.l + (v - lo) / (hi - lo) * (f.w - pad.l - pad.r); };
      var Y = function (se) { return pad.t + se / seMax * (f.h - pad.t - pad.b); };   // small SE (big studies) at the top
      ctx.font = C.fontSmall; ctx.fillStyle = C.muted; ctx.strokeStyle = C.grid; ctx.lineWidth = 1;
      U.ticks(0, seMax, 5).forEach(function (v) {
        var y = Math.round(Y(v)) + 0.5;
        ctx.beginPath(); ctx.moveTo(pad.l, y); ctx.lineTo(f.w - pad.r, y); ctx.stroke();
        ctx.textAlign = 'right'; ctx.textBaseline = 'middle'; ctx.fillText(v.toFixed(2), pad.l - 6, y);
      });
      ctx.textAlign = 'center'; ctx.textBaseline = 'top';
      U.ticks(lo, hi, 7).forEach(function (v) { ctx.fillText(v.toFixed(1), X(v), f.h - pad.b + 6); });
      ctx.textAlign = 'right'; ctx.textBaseline = 'bottom'; ctx.fillText('observed effect (d)', f.w - pad.r, f.h - 2);
      ctx.textAlign = 'left'; ctx.textBaseline = 'top'; ctx.fillText('standard error (bigger studies \u2191)', pad.l, 4);
      // Clip the funnel cone, reference lines and points to the plot area so nothing spills onto the y-axis ticks
      ctx.save();
      ctx.beginPath(); ctx.rect(pad.l, pad.t, f.w - pad.l - pad.r, f.h - pad.t - pad.b); ctx.clip();
      // non-significant zone: |est| < 1.96 SE
      ctx.fillStyle = U.alpha(C.muted, 0.1);
      ctx.beginPath(); ctx.moveTo(X(0), Y(0)); ctx.lineTo(X(1.96 * seMax), Y(seMax)); ctx.lineTo(X(-1.96 * seMax), Y(seMax)); ctx.closePath(); ctx.fill();
      ctx.strokeStyle = U.alpha(C.red, 0.75); ctx.lineWidth = 1.5; ctx.setLineDash([4, 4]);
      ctx.beginPath(); ctx.moveTo(X(0), Y(0)); ctx.lineTo(X(1.96 * seMax), Y(seMax)); ctx.moveTo(X(0), Y(0)); ctx.lineTo(X(-1.96 * seMax), Y(seMax)); ctx.stroke(); ctx.setLineDash([]);
      ctx.fillStyle = C.muted; ctx.font = C.fontSmall; ctx.textAlign = 'center'; ctx.textBaseline = 'bottom';
      ctx.fillText('not significant zone', U.clamp(X(0), pad.l + 60, f.w - pad.r - 60), f.h - pad.b - 6);
      ctx.strokeStyle = C.strong; ctx.lineWidth = 1;
      ctx.beginPath(); ctx.moveTo(X(0), pad.t); ctx.lineTo(X(0), f.h - pad.b); ctx.stroke();
      ctx.strokeStyle = C.green; ctx.lineWidth = 2.5;
      ctx.beginPath(); ctx.moveTo(X(S.d), pad.t); ctx.lineTo(X(S.d), f.h - pad.b); ctx.stroke();
      if (isFinite(pubAvg)) {
        ctx.strokeStyle = C.amber; ctx.lineWidth = 2.5; ctx.setLineDash([7, 5]);
        ctx.beginPath(); ctx.moveTo(X(pubAvg), pad.t); ctx.lineTo(X(pubAvg), f.h - pad.b); ctx.stroke(); ctx.setLineDash([]);
      }
      st.forEach(function (s) {
        if (s.pub) return;
        ctx.beginPath(); ctx.arc(X(s.est), Y(s.se), 5, 0, Math.PI * 2);
        ctx.strokeStyle = U.alpha(C.muted, 0.6); ctx.lineWidth = 1.3; ctx.stroke();
      });
      st.forEach(function (s) {
        if (!s.pub) return;
        ctx.beginPath(); ctx.arc(X(s.est), Y(s.se), 5.5, 0, Math.PI * 2);
        ctx.fillStyle = s.sig ? C.accent : U.alpha(C.accent, 0.55); ctx.fill();
        ctx.strokeStyle = C.surface; ctx.lineWidth = 1.2; ctx.stroke();
      });
      ctx.restore();
      // crisp axes border around the clipped plot area
      ctx.strokeStyle = C.strong; ctx.lineWidth = 1;
      ctx.beginPath(); ctx.moveTo(pad.l, pad.t); ctx.lineTo(pad.l, f.h - pad.b); ctx.lineTo(f.w - pad.r, f.h - pad.b); ctx.stroke();
    }
    var missionsUpdate = U.missions(root.querySelector('[data-missions]'), [
      { title: "The winner's curse", text: 'Set true effect <b>0.2</b>, n <b>20</b>, publication bias <b>100%</b>. Compare the published average with the truth.',
        check: function () { return mem.curse; },
        reveal: 'With n \u2248 20 a study only reaches p < 0.05 if its estimate lands beyond roughly \u00B10.6, so the published record typically claims an effect 2\u20134\u00D7 bigger than the real 0.2.' },
      { title: 'Open science to the rescue', text: 'Press <b>Switch to Pre-Registered Open Science</b>. What happens to the published average?',
        check: function () { return mem.open; },
        reveal: 'Every study is published, so the ghosts come back and the published average snaps back near the truth. Registered reports accept a study before the results are known.' },
      { title: 'A field built on nothing', text: 'Set the true effect to <b>0</b> with publication bias at 100%. What is in the journals?',
        check: function () { return mem.ghost; },
        reveal: 'Only false positives \u2014 about 5% of studies \u2014 and they still look impressive. Their replications almost always fail (\u22482.5% succeed in the same direction).' },
      { title: 'Power up', text: 'Set the true effect to <b>0.3</b> and raise n to <b>150+</b>. Watch power, replication and inflation.',
        check: function () { return mem.power; },
        reveal: 'Big studies detect the real effect most of the time, so few results are hidden, the published average sits near the truth, and replications usually succeed. Power is the antidote to the winner\u2019s curse.' }
    ]);
    function update() {
      var st = field();
      var pub = st.filter(function (s) { return s.pub; }), hid = K - pub.length;
      var pubAvg = pub.length ? U.mean(pub.map(function (s) { return s.est; })) : NaN;
      var allAvg = U.mean(st.map(function (s) { return s.est; }));
      var sig = st.filter(function (s) { return s.sig; });
      var power = sig.length / K;
      var seAvg = Math.sqrt(2 / S.n), theo = U.normCdf(S.d / seAvg - 1.96) + U.normCdf(-S.d / seAvg - 1.96);
      var pubSig = pub.filter(function (s) { return s.sig; });
      var repl = pubSig.length ? pubSig.filter(function (s) { return s.rep; }).length / pubSig.length : NaN;
      U.setStat(root, 'truth', 'd = ' + S.d.toFixed(2), 'accent');
      var infl = S.d >= 0.05 && isFinite(pubAvg) ? (pubAvg / S.d - 1) : NaN;
      U.setStat(root, 'pub', isFinite(pubAvg) ? 'd = ' + pubAvg.toFixed(2) : 'none', isFinite(pubAvg) && Math.abs(pubAvg - S.d) > 0.1 ? 'bad' : 'good',
        isFinite(infl) ? (infl >= 0 ? '+' : '') + U.pct(infl, 0) + ' vs. truth' + (infl > 0.25 ? " \u2014 winner's curse!" : '') : (S.d < 0.05 ? 'truth is zero: any effect here is fake' : ''));
      U.setStat(root, 'allavg', 'd = ' + allAvg.toFixed(2), Math.abs(allAvg - S.d) <= 0.1 ? 'good' : 'warn');
      U.setStat(root, 'power', U.pct(power, 0), power >= 0.8 ? 'good' : power < 0.5 ? 'warn' : '', 'theory at n = ' + S.n + ': ' + U.pct(theo, 0) + (S.d === 0 ? ' (= false-positive rate)' : ''));
      U.setStat(root, 'repl', isFinite(repl) ? U.pct(repl, 0) : '\u2014', isFinite(repl) ? (repl >= 0.7 ? 'good' : 'bad') : '', pubSig.length + ' significant published studies re-run');
      U.setStat(root, 'count', pub.length + ' / ' + hid, hid > 10 ? 'warn' : '');
      draw(st, pubAvg);
      var msg;
      if (S.bias === 0) msg = '<b>Open science world:</b> every study is published, null results included. The published average (' + (isFinite(pubAvg) ? pubAvg.toFixed(2) : '\u2014') + ') honestly tracks the truth (' + S.d.toFixed(2) + '). Individual small studies still scatter widely \u2014 that is why we pool many.';
      else if (S.d === 0) msg = '<b>Ghost field:</b> the true effect is zero, so every significant study is a false positive. With ' + S.bias + '% of nulls hidden, the journals still print "effects" averaging ' + (isFinite(pubAvg) ? pubAvg.toFixed(2) : '\u2014') + '.';
      else msg = '<b>File-drawer distortion:</b> ' + hid + ' of 50 studies are hidden. The surviving ones are mostly the lucky over-estimates outside the grey zone, so the literature claims d \u2248 ' + (isFinite(pubAvg) ? pubAvg.toFixed(2) : '\u2014') + ' when the truth is ' + S.d.toFixed(2) + '. Replications regress toward the truth and often "fail" (' + (isFinite(repl) ? U.pct(repl, 0) : '\u2014') + ' succeed).';
      root.querySelector('[data-insight]').innerHTML = msg;
      if (S.d >= 0.15 && S.d <= 0.25 && S.n <= 25 && S.bias >= 95) mem.curse = true;
      if (S.d === 0 && S.bias >= 95) mem.ghost = true;
      if (S.d >= 0.2 && S.d <= 0.4 && S.n >= 150) mem.power = true;
      missionsUpdate(S, mem);
      var btn = root.querySelector('[data-act="open"]');
      btn.textContent = open.on ? '\u21A9 Back to the "publish only winners" world' : '\uD83D\uDD13 Switch to Pre-Registered Open Science (0% file-drawer)';
      btn.className = open.on ? 'btn' : 'btn teal';
    }
    var sl = U.bindSliders(root, S, {
      d: function (v) { return v.toFixed(2); }, n: function (v) { return v + ' per group'; }, bias: function (v) { return v + '%'; }
    }, function (k) { if (k === 'bias' && open.on && S.bias > 0) open.on = false; update(); });
    life.on(root, 'click', function (e) {
      var b = e.target.closest('[data-act]');
      if (!b) return;
      var a = b.getAttribute('data-act');
      if (a === 'field') { S.seed = U.newSeed(); update(); }
      if (a === 'open') {
        if (!open.on) { open.prev = S.bias || 100; sl.set('bias', 0); open.on = true; mem.open = true; }
        else { sl.set('bias', open.prev); open.on = false; }
        update();
      }
    });
    update();
    life.resize(root.querySelector('.lab-grid'), update);
    life.on(window, 'edc-theme', update);
  }

  /* ------------------------------------------------------------------ *
   * Registry
   * ------------------------------------------------------------------ */
  var LIST = [
    { id: 1, short: 'Dartboard of Truth', title: 'Dartboard of Truth', icon: '\uD83C\uDFAF', units: [2], fn: lab1,
      blurb: 'Bias vs. noise vs. resolution, and the 1/\u221An law: what more data can and cannot fix.' },
    { id: 2, short: 'Confounder Buster', title: 'Confounder Buster & Randomization Studio', icon: '\uD83C\uDF31', units: [3, 4], fn: lab2,
      blurb: 'Self-selection vs. coin flips vs. matched pairs in a garden with a sneaky sunny window.' },
    { id: 3, short: 'P-Hacking Casino', title: 'The P-Hacking & Multiple-Comparisons Casino', icon: '\uD83C\uDFB0', units: [7], fn: lab3,
      blurb: '20 jelly-bean tests, Bonferroni, and the peeking researcher who stops at p < 0.05.' },
    { id: 4, short: 'Chart Lie Detector', title: "Chart Lie Detector & Simpson's Paradox Explorer", icon: '\uD83D\uDD75\uFE0F', units: [5, 6], fn: lab4,
      blurb: 'Commit four chart crimes with a distortion meter, then make Simpson\u2019s paradox appear.' },
    { id: 5, short: 'Replication Simulator', title: 'Replication & File-Drawer Simulator', icon: '\uD83D\uDDC4\uFE0F', units: [4, 8], fn: lab5,
      blurb: 'A field of 50 studies, publication bias, the winner\u2019s curse, and the open-science fix.' }
  ];

  window.Labs = {
    list: LIST.map(function (L) { return { id: L.id, short: L.short, title: L.title, icon: L.icon, units: L.units, blurb: L.blurb }; }),
    utils: U,
    mount: function (id, rootEl) {
      var lab = LIST.filter(function (L) { return L.id === +id; })[0];
      if (!lab || !rootEl) return function () {};
      var life = Life();
      rootEl.innerHTML = '';
      lab.fn(rootEl, life);
      return function cleanup() { life.dispose(); };
    }
  };
})();
