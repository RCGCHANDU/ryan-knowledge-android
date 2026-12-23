/* ==========================================================================
   Part I: Probability Interactive Visual Labs (Labs 1, 2, 3)
   Exposes window.PROB_LABS — zero external dependencies
   ========================================================================== */

(function () {
  'use strict';

  // ---- High-Precision Math Utilities ----
  function logGamma(z) {
    // Lanczos approximation (g=7, n=9), accurate to ~15 digits for z > 0
    var p = [
      0.99999999999980993,
      676.5203681218851,
      -1259.1392167224028,
      771.32342877765313,
      -176.61502916214059,
      12.507343278686905,
      -0.13857109526572012,
      9.9843695780195716e-6,
      1.5056327351493116e-7
    ];
    if (z < 0.5) {
      return Math.log(Math.PI / Math.sin(Math.PI * z)) - logGamma(1 - z);
    }
    z -= 1;
    var x = p[0];
    for (var i = 1; i < p.length; i++) {
      x += p[i] / (z + i);
    }
    var t = z + 7.5;
    return 0.5 * Math.log(2 * Math.PI) + (z + 0.5) * Math.log(t) - t + Math.log(x);
  }

  function erf(x) {
    // Abramowitz & Stegun 7.1.26 (max error < 1.5e-7)
    var sign = x < 0 ? -1 : 1;
    x = Math.abs(x);
    var t = 1 / (1 + 0.3275911 * x);
    var a1 = 0.254829592, a2 = -0.284496736, a3 = 1.421413741;
    var a4 = -1.453152027, a5 = 1.061405429;
    var poly = ((((a5 * t + a4) * t + a3) * t + a2) * t + a1) * t;
    return sign * (1 - poly * Math.exp(-x * x));
  }

  function normalPDF(x, mu, sigma) {
    var z = (x - mu) / sigma;
    return Math.exp(-0.5 * z * z) / (sigma * Math.sqrt(2 * Math.PI));
  }

  function normalCDF(x, mu, sigma) {
    return 0.5 * (1 + erf((x - mu) / (sigma * Math.SQRT2)));
  }

  function binomialPMF(k, n, p) {
    if (k < 0 || k > n) return 0;
    if (p <= 0) return k === 0 ? 1 : 0;
    if (p >= 1) return k === n ? 1 : 0;
    var logC = logGamma(n + 1) - logGamma(k + 1) - logGamma(n - k + 1);
    return Math.exp(logC + k * Math.log(p) + (n - k) * Math.log(1 - p));
  }

  function poissonPMF(k, lambda) {
    if (k < 0 || lambda < 0) return 0;
    if (lambda === 0) return k === 0 ? 1 : 0;
    return Math.exp(-lambda + k * Math.log(lambda) - logGamma(k + 1));
  }

  function betaPDF(x, a, b) {
    if (x <= 0) return a === 1 ? b : (a > 1 ? 0 : NaN);
    if (x >= 1) return b === 1 ? a : (b > 1 ? 0 : NaN);
    var logB = logGamma(a) + logGamma(b) - logGamma(a + b);
    return Math.exp((a - 1) * Math.log(x) + (b - 1) * Math.log(1 - x) - logB);
  }

  function largestRemainderInt(values, total) {
    var floors = values.map(function (v) { return Math.floor(v); });
    var sum = floors.reduce(function (acc, v) { return acc + v; }, 0);
    var remainders = values.map(function (v, idx) { return { idx: idx, rem: v - floors[idx] }; });
    remainders.sort(function (a, b) { return b.rem - a.rem; });
    var diff = total - sum;
    for (var i = 0; i < diff && i < remainders.length; i++) {
      floors[remainders[i].idx] += 1;
    }
    return floors;
  }

  function fmt(num, dec) {
    if (!isFinite(num)) return '∞';
    return Number(num).toFixed(dec == null ? 2 : dec);
  }

  // ========================================================================
  // LAB 1: Law of Large Numbers & Central Limit Theorem Simulator
  // ========================================================================
  function mountLlnCltLab(container) {
    var state = {
      numDice: 1,
      metric: 'avg', // 'avg' or 'sum'
      showNormal: true,
      trials: 0,
      sumOfMeans: 0,
      sumOfSqMeans: 0,
      sumCounts: {}, // integer sum s -> count
      history: [],   // [{ t, runningMean }]
      lastDice: []
    };

    function resetStats() {
      state.trials = 0;
      state.sumOfMeans = 0;
      state.sumOfSqMeans = 0;
      state.sumCounts = {};
      state.history = [];
      state.lastDice = [];
    }

    function runTrials(count) {
      var n = state.numDice;
      for (var i = 0; i < count; i++) {
        var s = 0;
        var dice = (i === count - 1) ? [] : null;
        for (var d = 0; d < n; d++) {
          var roll = 1 + Math.floor(Math.random() * 6);
          s += roll;
          if (dice) dice.push(roll);
        }
        var mean = s / n;
        state.trials += 1;
        state.sumOfMeans += mean;
        state.sumOfSqMeans += mean * mean;
        state.sumCounts[s] = (state.sumCounts[s] || 0) + 1;
        if (dice) state.lastDice = dice;

        // Record smooth history points without slowing down on 50,000+ rolls
        var t = state.trials;
        var shouldRecord =
          t <= 60 ||
          (t <= 500 && t % 5 === 0) ||
          (t <= 2500 && t % 25 === 0) ||
          (t <= 15000 && t % 150 === 0) ||
          (t % 500 === 0) ||
          (i === count - 1);
        if (shouldRecord) {
          state.history.push({ t: t, m: state.sumOfMeans / t });
        }
      }
      // Trim history gently if huge
      if (state.history.length > 350) {
        var step = Math.ceil(state.history.length / 260);
        var next = [];
        for (var k = 0; k < state.history.length; k += step) {
          next.push(state.history[k]);
        }
        if (next[next.length - 1] !== state.history[state.history.length - 1]) {
          next.push(state.history[state.history.length - 1]);
        }
        state.history = next;
      }
    }

    function buildLlnSvg() {
      var W = 640, H = 200;
      var padL = 48, padR = 20, padT = 18, padB = 32;
      var plotW = W - padL - padR;
      var plotH = H - padT - padB;
      var yMin = 1, yMax = 6;
      var yTrue = padT + (1 - (3.5 - yMin) / (yMax - yMin)) * plotH;

      var gridLines = '';
      [1, 2, 3, 4, 5, 6].forEach(function (v) {
        var y = padT + (1 - (v - yMin) / (yMax - yMin)) * plotH;
        gridLines += '<line x1="' + padL + '" y1="' + y.toFixed(1) + '" x2="' + (W - padR) + '" y2="' + y.toFixed(1) + '" stroke="var(--border)" stroke-width="1"/>';
        gridLines += '<text x="' + (padL - 8) + '" y="' + (y + 4).toFixed(1) + '" text-anchor="end" font-size="11" fill="var(--text-soft)">' + v + '</text>';
      });

      var pathHtml = '';
      var endDot = '';
      if (state.history.length > 0) {
        var maxT = Math.max(10, state.trials);
        var pts = state.history.map(function (pt) {
          var x = padL + (pt.t / maxT) * plotW;
          var clamped = Math.max(yMin, Math.min(yMax, pt.m));
          var y = padT + (1 - (clamped - yMin) / (yMax - yMin)) * plotH;
          return x.toFixed(1) + ',' + y.toFixed(1);
        });
        if (pts.length === 1) {
          var xy = pts[0].split(',');
          endDot = '<circle cx="' + xy[0] + '" cy="' + xy[1] + '" r="4.5" fill="var(--prob)"/>';
        } else {
          pathHtml = '<polyline fill="none" stroke="var(--prob)" stroke-width="2.3" stroke-linejoin="round" points="' + pts.join(' ') + '"/>';
          var last = pts[pts.length - 1].split(',');
          endDot = '<circle cx="' + last[0] + '" cy="' + last[1] + '" r="4" fill="var(--prob)"/>';
        }
      } else {
        pathHtml = '<text x="' + (padL + plotW / 2) + '" y="' + (padT + plotH / 2 + 4) + '" text-anchor="middle" font-size="13" fill="var(--text-soft)">Click a Roll button to watch the running average settle toward 3.50</text>';
      }

      var maxTLabel = state.trials > 0 ? state.trials.toLocaleString() : '10';
      return (
        '<svg viewBox="0 0 ' + W + ' ' + H + '" role="img" aria-label="Running average chart">' +
          gridLines +
          '<line x1="' + padL + '" y1="' + yTrue.toFixed(1) + '" x2="' + (W - padR) + '" y2="' + yTrue.toFixed(1) + '" stroke="var(--decision)" stroke-width="1.8" stroke-dasharray="6,4"/>' +
          '<text x="' + (W - padR - 4) + '" y="' + (yTrue - 6).toFixed(1) + '" text-anchor="end" font-size="11" font-weight="700" fill="var(--decision-text)">True Mean = 3.50</text>' +
          pathHtml + endDot +
          '<line x1="' + padL + '" y1="' + (H - padB) + '" x2="' + (W - padR) + '" y2="' + (H - padB) + '" stroke="var(--border-strong)" stroke-width="1.2"/>' +
          '<text x="' + padL + '" y="' + (H - 10) + '" font-size="11" fill="var(--text-soft)">Trial 1</text>' +
          '<text x="' + (padL + plotW / 2) + '" y="' + (H - 10) + '" text-anchor="middle" font-size="11" fill="var(--text-soft)">Number of Trials (Law of Large Numbers)</text>' +
          '<text x="' + (W - padR) + '" y="' + (H - 10) + '" text-anchor="end" font-size="11" fill="var(--text-soft)">Trial ' + maxTLabel + '</text>' +
        '</svg>'
      );
    }

    function buildCltSvg() {
      var W = 640, H = 235;
      var padL = 48, padR = 20, padT = 20, padB = 36;
      var plotW = W - padL - padR;
      var plotH = H - padT - padB;
      var n = state.numDice;
      var minS = n, maxS = 6 * n;
      var numBins = maxS - minS + 1;

      var muSum = 3.5 * n;
      var sdSum = Math.sqrt((35 / 12) * n);
      var maxTheory = normalPDF(muSum, muSum, sdSum);
      var maxEmp = 0;
      for (var s = minS; s <= maxS; s++) {
        var f = state.trials > 0 ? (state.sumCounts[s] || 0) / state.trials : 0;
        if (f > maxEmp) maxEmp = f;
      }
      var yMax = Math.max(maxEmp * 1.15, (state.showNormal ? maxTheory * 1.15 : 0), (1 / 6) * 1.25 / Math.sqrt(n));
      if (yMax <= 0) yMax = 0.25;

      // Horizontal gridlines
      var grid = '';
      for (var g = 0; g <= 4; g++) {
        var frac = g / 4;
        var y = padT + (1 - frac) * plotH;
        grid += '<line x1="' + padL + '" y1="' + y.toFixed(1) + '" x2="' + (W - padR) + '" y2="' + y.toFixed(1) + '" stroke="var(--border)" stroke-width="1"/>';
        grid += '<text x="' + (padL - 7) + '" y="' + (y + 4).toFixed(1) + '" text-anchor="end" font-size="10.5" fill="var(--text-soft)">' + (frac * yMax * 100).toFixed(0) + '%</text>';
      }

      // Bars
      var slotW = plotW / numBins;
      var barW = Math.max(2, slotW - (numBins > 30 ? 1.2 : 3));
      var bars = '';
      for (var s2 = minS; s2 <= maxS; s2++) {
        var freq = state.trials > 0 ? (state.sumCounts[s2] || 0) / state.trials : 0;
        var h = (freq / yMax) * plotH;
        var x = padL + (s2 - minS) * slotW + (slotW - barW) / 2;
        var yBar = padT + plotH - h;
        bars += '<rect x="' + x.toFixed(1) + '" y="' + yBar.toFixed(1) + '" width="' + barW.toFixed(1) + '" height="' + Math.max(0, h).toFixed(1) + '" rx="2" fill="var(--prob)" opacity="0.82"/>';
      }

      // Theoretical Normal Bell Curve Overlay (exact discrete-step scaling: PDF(s) * 1)
      var curveHtml = '';
      if (state.showNormal) {
        var curvePts = [];
        var samples = 140;
        for (var j = 0; j <= samples; j++) {
          var sVal = (minS - 0.5) + (j / samples) * numBins;
          var pdfVal = normalPDF(sVal, muSum, sdSum);
          var cx = padL + ((sVal - (minS - 0.5)) / numBins) * plotW;
          var cy = padT + plotH - (pdfVal / yMax) * plotH;
          curvePts.push(cx.toFixed(1) + ',' + Math.max(padT, cy).toFixed(1));
        }
        curveHtml = '<polyline fill="none" stroke="var(--decision)" stroke-width="2.5" points="' + curvePts.join(' ') + '"/>';
      }

      // X-axis labels
      var xLabels = '';
      var tickCount = Math.min(numBins, 11);
      for (var t = 0; t < tickCount; t++) {
        var idx = tickCount === 1 ? 0 : Math.round((t / (tickCount - 1)) * (numBins - 1));
        var sTick = minS + idx;
        var xCenter = padL + (idx + 0.5) * slotW;
        var lbl = state.metric === 'avg' ? (sTick / n).toFixed(n === 1 ? 0 : 1) : String(sTick);
        xLabels += '<text x="' + xCenter.toFixed(1) + '" y="' + (H - 18) + '" text-anchor="middle" font-size="11" fill="var(--text-soft)">' + lbl + '</text>';
      }
      var axisTitle = state.metric === 'avg'
        ? 'Sample Average of ' + n + (n === 1 ? ' Die' : ' Dice') + ' (Centered at 3.50)'
        : 'Sum of ' + n + (n === 1 ? ' Die' : ' Dice') + ' (Centered at ' + fmt(muSum, 1) + ')';

      var emptyNote = state.trials === 0
        ? '<text x="' + (padL + plotW / 2) + '" y="' + (padT + plotH / 2) + '" text-anchor="middle" font-size="13" fill="var(--text-soft)">Roll +500 or +5,000 times to watch the bars form a ' + (n === 1 ? 'flat uniform rectangle' : n === 2 ? 'triangle tent' : 'Gaussian bell curve') + '!</text>'
        : '';

      return (
        '<svg viewBox="0 0 ' + W + ' ' + H + '" role="img" aria-label="Histogram and Central Limit Theorem bell curve">' +
          grid + bars + curveHtml + emptyNote +
          '<line x1="' + padL + '" y1="' + (H - padB) + '" x2="' + (W - padR) + '" y2="' + (H - padB) + '" stroke="var(--border-strong)" stroke-width="1.2"/>' +
          xLabels +
          '<text x="' + (padL + plotW / 2) + '" y="' + (H - 3) + '" text-anchor="middle" font-size="11" font-weight="600" fill="var(--text-muted)">' + axisTitle + '</text>' +
        '</svg>'
      );
    }

    function getInsight() {
      var n = state.numDice;
      var t = state.trials;
      if (t === 0) {
        return '<strong>Try this experiment:</strong> Start with <strong>1 die</strong> and click <strong>+5,000 Rolls</strong>. Notice the histogram stays completely <em>flat</em>! Then switch to <strong>5 dice</strong> and roll +5,000 times — even though each die is flat, their average magically morphs into a smooth <strong>bell curve</strong>.';
      }
      var empMean = state.sumOfMeans / t;
      var trueSd = Math.sqrt((35 / 12) / n);
      if (n === 1) {
        return '<strong>1 Die (Flat Uniform):</strong> After ' + t.toLocaleString() + ' rolls, your running average is <strong>' + fmt(empMean, 3) + '</strong> (true mean: 3.500 — that is the <em>Law of Large Numbers</em>). Notice the bars stay flat because every face 1–6 is equally likely. Increase the slider to 3+ dice to awaken the <em>Central Limit Theorem</em>!';
      }
      if (n === 2) {
        return '<strong>2 Dice (Tent / Triangle):</strong> There is only 1 way to roll a sum of 2 (1+1) or 12 (6+6), but 6 ways to roll a 7 (average 3.5). More combinations pile up in the middle! Your running mean is <strong>' + fmt(empMean, 3) + '</strong> and theoretical spread shrank to <strong>σ = ' + fmt(trueSd, 2) + '</strong>.';
      }
      return '<strong>' + n + ' Dice (Central Limit Theorem in Action!):</strong> Averaging ' + n + ' independent flat dice produces a tight bell curve matching the amber Gaussian overlay! Notice how the spread shrinks by <strong>1/√' + n + '</strong> (theoretical SD of the average = <strong>' + fmt(trueSd, 3) + '</strong> vs. 1.708 for 1 die). That is why averages of random things are far more predictable than single outcomes.';
    }

    function render() {
      var n = state.numDice;
      var t = state.trials;
      var empMean = t > 0 ? state.sumOfMeans / t : null;
      var empVar = t > 1 ? Math.max(0, (state.sumOfSqMeans - (state.sumOfMeans * state.sumOfMeans) / t) / (t - 1)) : null;
      var empSd = empVar !== null ? Math.sqrt(empVar) : null;
      var trueMean = state.metric === 'avg' ? 3.5 : 3.5 * n;
      var trueSd = state.metric === 'avg' ? Math.sqrt((35 / 12) / n) : Math.sqrt((35 / 12) * n);
      var displayMean = empMean !== null ? (state.metric === 'avg' ? empMean : empMean * n) : null;
      var displaySd = empSd !== null ? (state.metric === 'avg' ? empSd : empSd * n) : null;

      var lastRollText = state.lastDice.length > 0
        ? '[' + state.lastDice.join(', ') + '] → avg ' + fmt(state.lastDice.reduce(function (a, b) { return a + b; }, 0) / n, 2)
        : '—';

      container.innerHTML =
        '<div class="lab-header">' +
          '<div>' +
            '<span class="badge badge-prob">Lab 1 • Probability (Ch 5)</span>' +
            '<h2>Law of Large Numbers &amp; Central Limit Theorem Simulator</h2>' +
            '<p>Roll 1 to 10 fair dice at once. Watch the running average lock onto 3.50 (LLN) while the distribution of averages morphs from a flat rectangle into a crisp bell curve (CLT).</p>' +
          '</div>' +
        '</div>' +

        '<div class="lab-grid-2">' +
          '<div class="lab-controls-panel">' +
            '<div class="control-group">' +
              '<div class="control-label"><span>Dice per Trial (n)</span><span class="control-val">' + n + (n === 1 ? ' die' : ' dice') + '</span></div>' +
              '<input type="range" id="lln-dice-slider" min="1" max="10" step="1" value="' + n + '">' +
              '<div class="btn-row">' +
                '<button class="btn btn-sm ' + (n === 1 ? 'active-pill' : '') + '" data-preset-n="1">1 (Flat)</button>' +
                '<button class="btn btn-sm ' + (n === 2 ? 'active-pill' : '') + '" data-preset-n="2">2 (Tent)</button>' +
                '<button class="btn btn-sm ' + (n === 5 ? 'active-pill' : '') + '" data-preset-n="5">5 (Bell)</button>' +
                '<button class="btn btn-sm ' + (n === 10 ? 'active-pill' : '') + '" data-preset-n="10">10 (Sharp)</button>' +
              '</div>' +
            '</div>' +

            '<div class="control-group">' +
              '<div class="control-label"><span>Run Simulation Trials</span></div>' +
              '<div class="btn-row">' +
                '<button class="btn btn-prob btn-sm" data-roll="1">+1 Roll</button>' +
                '<button class="btn btn-prob btn-sm" data-roll="50">+50</button>' +
                '<button class="btn btn-prob btn-sm" data-roll="500">+500</button>' +
                '<button class="btn btn-prob btn-sm" data-roll="5000">+5,000</button>' +
              '</div>' +
              '<button class="btn btn-sm" id="lln-reset-btn" style="margin-top:4px;">Reset Trials</button>' +
            '</div>' +

            '<div class="control-group">' +
              '<div class="control-label"><span>Histogram Axis</span></div>' +
              '<div class="btn-row">' +
                '<button class="btn btn-sm ' + (state.metric === 'avg' ? 'active-pill' : '') + '" data-metric="avg">Sample Average</button>' +
                '<button class="btn btn-sm ' + (state.metric === 'sum' ? 'active-pill' : '') + '" data-metric="sum">Dice Sum</button>' +
              '</div>' +
            '</div>' +

            '<div class="control-group">' +
              '<label style="display:flex;align-items:center;gap:8px;font-size:0.84rem;font-weight:600;cursor:pointer;">' +
                '<input type="checkbox" id="lln-normal-toggle" ' + (state.showNormal ? 'checked' : '') + '>' +
                '<span>Overlay Theoretical Bell Curve</span>' +
              '</label>' +
            '</div>' +

            '<div class="kpi-card">' +
              '<div class="kpi-label">Last Roll</div>' +
              '<div style="font-family:var(--font-mono);font-size:0.86rem;font-weight:600;margin-top:4px;">' + lastRollText + '</div>' +
            '</div>' +
          '</div>' +

          '<div>' +
            '<div class="kpi-strip">' +
              '<div class="kpi-card"><div class="kpi-label">Total Trials</div><div class="kpi-num">' + t.toLocaleString() + '</div><div class="kpi-sub">independent samples</div></div>' +
              '<div class="kpi-card"><div class="kpi-label">Observed Mean</div><div class="kpi-num">' + (displayMean !== null ? fmt(displayMean, 3) : '—') + '</div><div class="kpi-sub">True: ' + fmt(trueMean, 2) + '</div></div>' +
              '<div class="kpi-card"><div class="kpi-label">Observed Std Dev</div><div class="kpi-num">' + (displaySd !== null ? fmt(displaySd, 3) : '—') + '</div><div class="kpi-sub">Theory σ: ' + fmt(trueSd, 3) + '</div></div>' +
            '</div>' +

            '<div class="viz-box">' +
              '<div class="viz-title"><span>1. Law of Large Numbers — Running Average</span><span style="color:var(--prob-text);">Target: 3.50</span></div>' +
              buildLlnSvg() +
            '</div>' +

            '<div class="viz-box">' +
              '<div class="viz-title"><span>2. Central Limit Theorem — Histogram vs. Gaussian Bell Curve</span><span style="color:var(--decision-text);">Amber = Normal Theory</span></div>' +
              buildCltSvg() +
            '</div>' +

            '<div class="insight-box">' + getInsight() + '</div>' +
          '</div>' +
        '</div>';

      // Bind events
      container.querySelector('#lln-dice-slider').addEventListener('input', function (e) {
        state.numDice = parseInt(e.target.value, 10);
        resetStats();
        runTrials(200);
        render();
      });
      container.querySelectorAll('[data-preset-n]').forEach(function (btn) {
        btn.addEventListener('click', function () {
          state.numDice = parseInt(btn.getAttribute('data-preset-n'), 10);
          resetStats();
          runTrials(500);
          render();
        });
      });
      container.querySelectorAll('[data-roll]').forEach(function (btn) {
        btn.addEventListener('click', function () {
          runTrials(parseInt(btn.getAttribute('data-roll'), 10));
          render();
        });
      });
      container.querySelector('#lln-reset-btn').addEventListener('click', function () {
        resetStats();
        render();
      });
      container.querySelectorAll('[data-metric]').forEach(function (btn) {
        btn.addEventListener('click', function () {
          state.metric = btn.getAttribute('data-metric');
          render();
        });
      });
      container.querySelector('#lln-normal-toggle').addEventListener('change', function (e) {
        state.showNormal = e.target.checked;
        render();
      });
    }

    // Seed with 100 initial rolls so Ryan immediately sees live motion on arrival
    runTrials(100);
    render();
  }

  // ========================================================================
  // LAB 2: Bayes' Theorem 1,000-Person Natural Frequency Explorer
  // ========================================================================
  function mountBayesGridLab(container) {
    var PRESETS = {
      rare: { name: 'Rare Disease Screening', base: 1, sens: 95, fpr: 5 },
      flu: { name: 'Flu Rapid Test', base: 15, sens: 85, fpr: 4 },
      spam: { name: 'Spam Email Filter', base: 30, sens: 90, fpr: 2 },
      lie: { name: 'Polygraph Test', base: 5, sens: 80, fpr: 15 }
    };

    var state = {
      preset: 'rare',
      base: 1,    // % (0.5 to 50)
      sens: 95,   // % (50 to 100)
      fpr: 5      // % (0.5 to 30)
    };

    function computeBayes() {
      var p = state.base / 100;
      var s = state.sens / 100;
      var f = state.fpr / 100;

      var eTP = 1000 * p * s;
      var eFN = 1000 * p * (1 - s);
      var eFP = 1000 * (1 - p) * f;
      var eTN = 1000 * (1 - p) * (1 - f);

      var ints = largestRemainderInt([eTP, eFN, eFP, eTN], 1000);
      var denomPos = p * s + (1 - p) * f;
      var posterior = denomPos > 0 ? (p * s) / denomPos : 0;
      var denomNeg = (1 - p) * (1 - f) + p * (1 - s);
      var npv = denomNeg > 0 ? ((1 - p) * (1 - f)) / denomNeg : 1;
      var priorOdds = p / (1 - p);
      var bf = f > 0 ? s / f : Infinity;
      var postOdds = priorOdds * bf;

      return {
        eTP: eTP, eFN: eFN, eFP: eFP, eTN: eTN,
        nTP: ints[0], nFN: ints[1], nFP: ints[2], nTN: ints[3],
        posterior: posterior,
        npv: npv,
        priorOdds: priorOdds,
        bf: bf,
        postOdds: postOdds
      };
    }

    function buildDotGridSvg(m) {
      // 40 cols x 25 rows = 1,000 people
      var cols = 40, rows = 25;
      var cell = 15, gap = 2, r = 4.6;
      var pad = 8;
      var W = cols * cell + pad * 2;
      var H = rows * cell + pad * 2;

      var colors = {
        tp: '#16a34a', // True Positive (Green)
        fn: '#dc2626', // False Negative (Red)
        fp: '#f59e0b', // False Positive (Amber)
        tn: '#94a3b8'  // True Negative (Cool Slate)
      };

      var dots = '';
      var idx = 0;
      var cTP = m.nTP;
      var cFP = cTP + m.nFP;
      var cFN = cFP + m.nFN;

      for (var row = 0; row < rows; row++) {
        for (var col = 0; col < cols; col++) {
          var fill = colors.tn;
          var op = '0.38';
          if (idx < cTP) { fill = colors.tp; op = '1'; }
          else if (idx < cFP) { fill = colors.fp; op = '0.95'; }
          else if (idx < cFN) { fill = colors.fn; op = '0.95'; }

          var cx = pad + col * cell + cell / 2;
          var cy = pad + row * cell + cell / 2;
          dots += '<circle cx="' + cx + '" cy="' + cy + '" r="' + r + '" fill="' + fill + '" opacity="' + op + '"/>';
          idx++;
        }
      }

      return '<svg viewBox="0 0 ' + W + ' ' + H + '" role="img" aria-label="1,000 person natural frequency grid">' + dots + '</svg>';
    }

    function render() {
      var m = computeBayes();
      var postPct = m.posterior * 100;
      var fpPct = 100 - postPct;
      var posTotal = m.eTP + m.eFP;

      var insightClass = m.eFP > m.eTP ? 'decision' : 'good';
      var insightHtml = m.eFP > m.eTP
        ? '<strong>Base-Rate Surprise!</strong> Even though Sensitivity is <strong>' + state.sens + '%</strong>, a positive result only means a <strong>' + fmt(postPct, 1) + '%</strong> true probability! Why? Look at the bright dots: out of <strong>' + fmt(posTotal, 1) + '</strong> people who test positive, <strong>' + fmt(m.eFP, 1) + '</strong> are False Alarms (amber) and only <strong>' + fmt(m.eTP, 1) + '</strong> are True Positives (green), because the condition starts rare (' + state.base + '%).'
        : '<strong>High Signal-to-Noise!</strong> Out of <strong>' + fmt(posTotal, 1) + '</strong> positive tests, <strong>' + fmt(m.eTP, 1) + '</strong> are True Positives (green) vs. <strong>' + fmt(m.eFP, 1) + '</strong> False Alarms (amber), lifting your belief from <strong>' + state.base + '%</strong> up to <strong>' + fmt(postPct, 1) + '%</strong>! Try dragging Base Rate down to 1% to see how rare events flip the picture.';

      container.innerHTML =
        '<div class="lab-header">' +
          '<div>' +
            '<span class="badge badge-prob">Lab 2 • Probability (Ch 2)</span>' +
            '<h2>Bayes\' Theorem: 1,000-Person Natural Frequency Explorer</h2>' +
            '<p>Instead of memorizing symbols, picture 1,000 real people. Every dot below is one person — watch how Base Rate, Sensitivity, and False Alarms determine what a positive test actually means.</p>' +
          '</div>' +
        '</div>' +

        '<div class="lab-grid-2">' +
          '<div class="lab-controls-panel">' +
            '<div class="control-group">' +
              '<div class="control-label"><span>Scenarios</span></div>' +
              '<div class="btn-row">' +
                Object.keys(PRESETS).map(function (key) {
                  return '<button class="btn btn-sm ' + (state.preset === key ? 'active-pill' : '') + '" data-bayes-preset="' + key + '">' + PRESETS[key].name + '</button>';
                }).join('') +
              '</div>' +
            '</div>' +

            '<div class="control-group">' +
              '<div class="control-label"><span>Base Rate P(H)</span><span class="control-val">' + fmt(state.base, 1) + '%</span></div>' +
              '<input type="range" id="bayes-base" min="0.5" max="50" step="0.5" value="' + state.base + '">' +
              '<small style="color:var(--text-soft);font-size:0.77rem;">' + fmt(10 * state.base, 1) + ' of 1,000 truly have the condition</small>' +
            '</div>' +

            '<div class="control-group">' +
              '<div class="control-label"><span>Sensitivity P(+ | H)</span><span class="control-val">' + state.sens + '%</span></div>' +
              '<input type="range" id="bayes-sens" min="50" max="100" step="1" value="' + state.sens + '">' +
              '<small style="color:var(--text-soft);font-size:0.77rem;">True Positive Rate (catches real cases)</small>' +
            '</div>' +

            '<div class="control-group">' +
              '<div class="control-label"><span>False Positive Rate P(+ | not H)</span><span class="control-val">' + fmt(state.fpr, 1) + '%</span></div>' +
              '<input type="range" id="bayes-fpr" min="0.5" max="30" step="0.5" value="' + state.fpr + '">' +
              '<small style="color:var(--text-soft);font-size:0.77rem;">False Alarm Rate among healthy people</small>' +
            '</div>' +

            '<div class="kpi-card">' +
              '<div class="kpi-label">Odds Form of Bayes\' Rule</div>' +
              '<div style="font-size:0.83rem;margin-top:6px;line-height:1.55;">' +
                'Prior Odds: <strong>' + fmt(m.priorOdds, 3) + '</strong><br>' +
                'Bayes Factor (Sens / FPR): <strong>' + fmt(m.bf, 2) + '×</strong><br>' +
                'Posterior Odds: <strong>' + fmt(m.postOdds, 3) + '</strong>' +
              '</div>' +
            '</div>' +
          '</div>' +

          '<div>' +
            '<div class="kpi-strip">' +
              '<div class="kpi-card" style="border-color:var(--good-border);"><div class="kpi-label">Posterior P(H | +)</div><div class="kpi-num" style="color:var(--good);">' + fmt(postPct, 1) + '%</div><div class="kpi-sub">True chance given + test</div></div>' +
              '<div class="kpi-card"><div class="kpi-label">True Positives</div><div class="kpi-num" style="color:#16a34a;">' + fmt(m.eTP, 1) + '</div><div class="kpi-sub">Grid dots: ' + m.nTP + '</div></div>' +
              '<div class="kpi-card"><div class="kpi-label">False Positives</div><div class="kpi-num" style="color:#d97706;">' + fmt(m.eFP, 1) + '</div><div class="kpi-sub">Grid dots: ' + m.nFP + '</div></div>' +
              '<div class="kpi-card"><div class="kpi-label">Bayes Factor</div><div class="kpi-num" style="color:var(--prob-text);">' + fmt(m.bf, 1) + '×</div><div class="kpi-sub">Evidence strength</div></div>' +
            '</div>' +

            '<div class="viz-box">' +
              '<div class="viz-title"><span>Zoom on Positive Tests Only: TP / (TP + FP)</span><span>' + fmt(m.eTP, 1) + ' / ' + fmt(posTotal, 1) + ' = ' + fmt(postPct, 1) + '%</span></div>' +
              '<div style="display:flex;height:28px;border-radius:8px;overflow:hidden;border:1px solid var(--border);font-size:0.78rem;font-weight:700;color:#fff;">' +
                '<div style="width:' + Math.max(0, postPct).toFixed(2) + '%;background:#16a34a;display:flex;align-items:center;justify-content:center;overflow:hidden;">' + (postPct > 12 ? 'TP ' + fmt(postPct, 1) + '%' : '') + '</div>' +
                '<div style="width:' + Math.max(0, fpPct).toFixed(2) + '%;background:#f59e0b;display:flex;align-items:center;justify-content:center;overflow:hidden;">' + (fpPct > 12 ? 'FP ' + fmt(fpPct, 1) + '%' : '') + '</div>' +
              '</div>' +
            '</div>' +

            '<div class="viz-box">' +
              '<div class="viz-title"><span>All 1,000 People (Each Dot = 1 Person)</span><span>NPV P(not H | −) = ' + fmt(m.npv * 100, 2) + '%</span></div>' +
              buildDotGridSvg(m) +
              '<div class="legend-row">' +
                '<span class="legend-item"><span class="legend-swatch" style="background:#16a34a;"></span>True Positive (' + m.nTP + ')</span>' +
                '<span class="legend-item"><span class="legend-swatch" style="background:#f59e0b;"></span>False Positive (' + m.nFP + ')</span>' +
                '<span class="legend-item"><span class="legend-swatch" style="background:#dc2626;"></span>False Negative (' + m.nFN + ')</span>' +
                '<span class="legend-item"><span class="legend-swatch" style="background:#94a3b8;opacity:0.5;"></span>True Negative (' + m.nTN + ')</span>' +
              '</div>' +
            '</div>' +

            '<div class="insight-box ' + insightClass + '">' + insightHtml + '</div>' +
          '</div>' +
        '</div>';

      container.querySelectorAll('[data-bayes-preset]').forEach(function (btn) {
        btn.addEventListener('click', function () {
          var key = btn.getAttribute('data-bayes-preset');
          state.preset = key;
          state.base = PRESETS[key].base;
          state.sens = PRESETS[key].sens;
          state.fpr = PRESETS[key].fpr;
          render();
        });
      });
      container.querySelector('#bayes-base').addEventListener('input', function (e) {
        state.preset = 'custom';
        state.base = parseFloat(e.target.value);
        render();
      });
      container.querySelector('#bayes-sens').addEventListener('input', function (e) {
        state.preset = 'custom';
        state.sens = parseInt(e.target.value, 10);
        render();
      });
      container.querySelector('#bayes-fpr').addEventListener('input', function (e) {
        state.preset = 'custom';
        state.fpr = parseFloat(e.target.value);
        render();
      });
    }

    render();
  }

  // ========================================================================
  // LAB 3: Distribution Playground (Binomial, Poisson, Normal, Beta)
  // ========================================================================
  function mountDistributionsLab(container) {
    var state = {
      dist: 'binomial',
      // Binomial
      n: 16,
      p: 0.5,
      // Poisson
      lambda: 4.0,
      // Normal
      mu: 0,
      sigma: 1.0,
      queryX: 1.0,
      // Beta
      alpha: 2,
      beta: 2
    };

    function buildPlot() {
      var W = 640, H = 265;
      var padL = 48, padR = 22, padT = 22, padB = 40;
      var plotW = W - padL - padR;
      var plotH = H - padT - padB;

      if (state.dist === 'binomial' || state.dist === 'poisson') {
        var maxK = state.dist === 'binomial' ? state.n : Math.max(15, Math.ceil(state.lambda + 4 * Math.sqrt(state.lambda) + 3));
        var probs = [];
        var maxP = 0;
        for (var k = 0; k <= maxK; k++) {
          var pk = state.dist === 'binomial' ? binomialPMF(k, state.n, state.p) : poissonPMF(k, state.lambda);
          probs.push(pk);
          if (pk > maxP) maxP = pk;
        }
        var yMax = Math.max(maxP * 1.18, 0.05);
        var mean = state.dist === 'binomial' ? state.n * state.p : state.lambda;
        var sd = state.dist === 'binomial' ? Math.sqrt(state.n * state.p * (1 - state.p)) : Math.sqrt(state.lambda);

        var grid = '';
        for (var g = 0; g <= 4; g++) {
          var y = padT + (1 - g / 4) * plotH;
          grid += '<line x1="' + padL + '" y1="' + y.toFixed(1) + '" x2="' + (W - padR) + '" y2="' + y.toFixed(1) + '" stroke="var(--border)" stroke-width="1"/>';
          grid += '<text x="' + (padL - 7) + '" y="' + (y + 4).toFixed(1) + '" text-anchor="end" font-size="10.5" fill="var(--text-soft)">' + ((g / 4) * yMax * 100).toFixed(0) + '%</text>';
        }

        var numBins = maxK + 1;
        var slotW = plotW / numBins;
        var barW = Math.max(3, slotW - (numBins > 28 ? 1.5 : 4));

        // Shaded +/- 1 SD band
        var bandL = padL + Math.max(0, (mean - sd + 0.5) / numBins) * plotW;
        var bandR = padL + Math.min(1, (mean + sd + 0.5) / numBins) * plotW;
        var bandHtml = '<rect x="' + bandL.toFixed(1) + '" y="' + padT + '" width="' + Math.max(0, bandR - bandL).toFixed(1) + '" height="' + plotH + '" fill="var(--prob)" opacity="0.10"/>';

        var bars = '';
        for (var k2 = 0; k2 <= maxK; k2++) {
          var bh = (probs[k2] / yMax) * plotH;
          var bx = padL + k2 * slotW + (slotW - barW) / 2;
          var by = padT + plotH - bh;
          var inSd = Math.abs(k2 - mean) <= sd;
          bars += '<rect x="' + bx.toFixed(1) + '" y="' + by.toFixed(1) + '" width="' + barW.toFixed(1) + '" height="' + Math.max(0, bh).toFixed(1) + '" rx="2.5" fill="' + (inSd ? 'var(--prob)' : '#64748b') + '" opacity="' + (inSd ? '0.9' : '0.45') + '"/>';
        }

        // Mean dashed line
        var meanX = padL + ((mean + 0.5) / numBins) * plotW;
        var meanLine = '<line x1="' + meanX.toFixed(1) + '" y1="' + padT + '" x2="' + meanX.toFixed(1) + '" y2="' + (padT + plotH) + '" stroke="var(--decision)" stroke-width="2" stroke-dasharray="5,4"/>';
        meanLine += '<text x="' + Math.min(W - padR - 4, Math.max(padL + 36, meanX)).toFixed(1) + '" y="' + (padT - 6) + '" text-anchor="middle" font-size="11" font-weight="700" fill="var(--decision-text)">Mean = ' + fmt(mean, 2) + '</text>';

        var xTicks = '';
        var step = numBins <= 16 ? 1 : Math.ceil(numBins / 12);
        for (var k3 = 0; k3 <= maxK; k3 += step) {
          var tx = padL + (k3 + 0.5) * slotW;
          xTicks += '<text x="' + tx.toFixed(1) + '" y="' + (H - 20) + '" text-anchor="middle" font-size="11" fill="var(--text-soft)">' + k3 + '</text>';
        }
        var labelX = state.dist === 'binomial' ? 'Number of Successes (k)' : 'Event Count in Interval (k)';

        return '<svg viewBox="0 0 ' + W + ' ' + H + '" role="img" aria-label="Discrete PMF chart">' +
          grid + bandHtml + bars + meanLine +
          '<line x1="' + padL + '" y1="' + (padT + plotH) + '" x2="' + (W - padR) + '" y2="' + (padT + plotH) + '" stroke="var(--border-strong)" stroke-width="1.2"/>' +
          xTicks +
          '<text x="' + (padL + plotW / 2) + '" y="' + (H - 4) + '" text-anchor="middle" font-size="11" font-weight="600" fill="var(--text-muted)">' + labelX + ' (Dark blue bars lie within ±1 SD)</text>' +
        '</svg>';
      }

      if (state.dist === 'normal') {
        var xMin = -10, xMax = 10;
        var mu = state.mu, sd = state.sigma;
        var peak = normalPDF(mu, mu, sd);
        var yMaxN = Math.max(peak * 1.18, 0.25);

        function mapX(x) { return padL + ((x - xMin) / (xMax - xMin)) * plotW; }
        function mapY(y) { return padT + plotH - (y / yMaxN) * plotH; }

        var gridN = '';
        for (var g2 = 0; g2 <= 4; g2++) {
          var gy = padT + (1 - g2 / 4) * plotH;
          gridN += '<line x1="' + padL + '" y1="' + gy.toFixed(1) + '" x2="' + (W - padR) + '" y2="' + gy.toFixed(1) + '" stroke="var(--border)" stroke-width="1"/>';
          gridN += '<text x="' + (padL - 7) + '" y="' + (gy + 4).toFixed(1) + '" text-anchor="end" font-size="10.5" fill="var(--text-soft)">' + ((g2 / 4) * yMaxN).toFixed(2) + '</text>';
        }

        // Build cumulative area polygon up to queryX AND full curve
        var steps = 180;
        var curvePts = [];
        var fillPts = [mapX(xMin).toFixed(1) + ',' + (padT + plotH).toFixed(1)];
        for (var i = 0; i <= steps; i++) {
          var xv = xMin + (i / steps) * (xMax - xMin);
          var yv = normalPDF(xv, mu, sd);
          var sx = mapX(xv), sy = mapY(yv);
          curvePts.push(sx.toFixed(1) + ',' + sy.toFixed(1));
          if (xv <= state.queryX) {
            fillPts.push(sx.toFixed(1) + ',' + sy.toFixed(1));
          }
        }
        var qxClamped = Math.max(xMin, Math.min(xMax, state.queryX));
        fillPts.push(mapX(qxClamped).toFixed(1) + ',' + mapY(normalPDF(qxClamped, mu, sd)).toFixed(1));
        fillPts.push(mapX(qxClamped).toFixed(1) + ',' + (padT + plotH).toFixed(1));

        // +/- 1 SD translucent vertical band
        var b1L = Math.max(padL, mapX(mu - sd));
        var b1R = Math.min(W - padR, mapX(mu + sd));
        var sdBand = '<rect x="' + b1L.toFixed(1) + '" y="' + padT + '" width="' + Math.max(0, b1R - b1L).toFixed(1) + '" height="' + plotH + '" fill="var(--decision)" opacity="0.10"/>';

        var muX = mapX(mu);
        var qX = mapX(qxClamped);
        var xTicksN = '';
        for (var xt = -10; xt <= 10; xt += 2) {
          xTicksN += '<text x="' + mapX(xt).toFixed(1) + '" y="' + (H - 20) + '" text-anchor="middle" font-size="11" fill="var(--text-soft)">' + xt + '</text>';
        }

        return '<svg viewBox="0 0 ' + W + ' ' + H + '" role="img" aria-label="Normal PDF curve">' +
          gridN + sdBand +
          '<polygon points="' + fillPts.join(' ') + '" fill="var(--prob)" opacity="0.28"/>' +
          '<polyline fill="none" stroke="var(--prob)" stroke-width="2.6" points="' + curvePts.join(' ') + '"/>' +
          '<line x1="' + muX.toFixed(1) + '" y1="' + padT + '" x2="' + muX.toFixed(1) + '" y2="' + (padT + plotH) + '" stroke="var(--decision)" stroke-width="1.8" stroke-dasharray="5,4"/>' +
          '<line x1="' + qX.toFixed(1) + '" y1="' + padT + '" x2="' + qX.toFixed(1) + '" y2="' + (padT + plotH) + '" stroke="var(--causal)" stroke-width="2.2"/>' +
          '<text x="' + Math.min(W - padR - 4, Math.max(padL + 36, qX)).toFixed(1) + '" y="' + (padT - 6) + '" text-anchor="middle" font-size="11" font-weight="700" fill="var(--causal-text)">x = ' + fmt(qxClamped, 1) + '</text>' +
          '<line x1="' + padL + '" y1="' + (padT + plotH) + '" x2="' + (W - padR) + '" y2="' + (padT + plotH) + '" stroke="var(--border-strong)" stroke-width="1.2"/>' +
          xTicksN +
          '<text x="' + (padL + plotW / 2) + '" y="' + (H - 4) + '" text-anchor="middle" font-size="11" font-weight="600" fill="var(--text-muted)">Shaded Blue Area = P(X ≤ x) • Warm Band = μ ± 1σ (68.3%)</text>' +
        '</svg>';
      }

      // Beta(alpha, beta)
      var a = state.alpha, b = state.beta;
      var meanB = a / (a + b);
      var sdB = Math.sqrt((a * b) / ((a + b) * (a + b) * (a + b + 1)));
      var samplesB = 180;
      var vals = [];
      var maxY = 1.2;
      for (var bi = 0; bi <= samplesB; bi++) {
        var bxv = bi / samplesB;
        var byv = betaPDF(bxv, a, b);
        if (!isFinite(byv)) byv = 0;
        vals.push({ x: bxv, y: byv });
        if (byv > maxY) maxY = byv;
      }
      var yMaxB = maxY * 1.15;
      function mapXB(x) { return padL + x * plotW; }
      function mapYB(y) { return padT + plotH - (y / yMaxB) * plotH; }

      var gridB = '';
      for (var gb = 0; gb <= 4; gb++) {
        var gyb = padT + (1 - gb / 4) * plotH;
        gridB += '<line x1="' + padL + '" y1="' + gyb.toFixed(1) + '" x2="' + (W - padR) + '" y2="' + gyb.toFixed(1) + '" stroke="var(--border)" stroke-width="1"/>';
        gridB += '<text x="' + (padL - 7) + '" y="' + (gyb + 4).toFixed(1) + '" text-anchor="end" font-size="10.5" fill="var(--text-soft)">' + ((gb / 4) * yMaxB).toFixed(1) + '</text>';
      }

      var bCurve = vals.map(function (pt) { return mapXB(pt.x).toFixed(1) + ',' + mapYB(pt.y).toFixed(1); });
      var bFill = [mapXB(0).toFixed(1) + ',' + (padT + plotH).toFixed(1)].concat(bCurve, [mapXB(1).toFixed(1) + ',' + (padT + plotH).toFixed(1)]);

      var bandBL = mapXB(Math.max(0, meanB - sdB));
      var bandBR = mapXB(Math.min(1, meanB + sdB));
      var meanBX = mapXB(meanB);

      var xTicksB = '';
      for (var bt = 0; bt <= 10; bt += 2) {
        var pVal = bt / 10;
        xTicksB += '<text x="' + mapXB(pVal).toFixed(1) + '" y="' + (H - 20) + '" text-anchor="middle" font-size="11" fill="var(--text-soft)">' + (bt * 10) + '%</text>';
      }

      return '<svg viewBox="0 0 ' + W + ' ' + H + '" role="img" aria-label="Beta belief distribution curve">' +
        gridB +
        '<rect x="' + bandBL.toFixed(1) + '" y="' + padT + '" width="' + Math.max(0, bandBR - bandBL).toFixed(1) + '" height="' + plotH + '" fill="var(--decision)" opacity="0.11"/>' +
        '<polygon points="' + bFill.join(' ') + '" fill="var(--prob)" opacity="0.24"/>' +
        '<polyline fill="none" stroke="var(--prob)" stroke-width="2.6" points="' + bCurve.join(' ') + '"/>' +
        '<line x1="' + meanBX.toFixed(1) + '" y1="' + padT + '" x2="' + meanBX.toFixed(1) + '" y2="' + (padT + plotH) + '" stroke="var(--decision)" stroke-width="2" stroke-dasharray="5,4"/>' +
        '<text x="' + Math.min(W - padR - 4, Math.max(padL + 42, meanBX)).toFixed(1) + '" y="' + (padT - 6) + '" text-anchor="middle" font-size="11" font-weight="700" fill="var(--decision-text)">Mean p = ' + fmt(meanB * 100, 1) + '%</text>' +
        '<line x1="' + padL + '" y1="' + (padT + plotH) + '" x2="' + (W - padR) + '" y2="' + (padT + plotH) + '" stroke="var(--border-strong)" stroke-width="1.2"/>' +
        xTicksB +
        '<text x="' + (padL + plotW / 2) + '" y="' + (H - 4) + '" text-anchor="middle" font-size="11" font-weight="600" fill="var(--text-muted)">Plausible Coin Bias p (0% to 100%) — Beta(' + a + ', ' + b + ')</text>' +
      '</svg>';
    }

    function render() {
      var d = state.dist;
      var controlsHtml = '';
      var kpisHtml = '';
      var storyHtml = '';

      if (d === 'binomial') {
        var mean = state.n * state.p;
        var variance = state.n * state.p * (1 - state.p);
        var sd = Math.sqrt(variance);
        var mode = Math.floor((state.n + 1) * state.p);
        controlsHtml =
          '<div class="control-group">' +
            '<div class="control-label"><span>Trials (n)</span><span class="control-val">' + state.n + '</span></div>' +
            '<input type="range" id="dist-bin-n" min="1" max="40" step="1" value="' + state.n + '">' +
          '</div>' +
          '<div class="control-group">' +
            '<div class="control-label"><span>Success Prob (p)</span><span class="control-val">' + fmt(state.p * 100, 0) + '%</span></div>' +
            '<input type="range" id="dist-bin-p" min="0.05" max="0.95" step="0.05" value="' + state.p + '">' +
          '</div>';
        kpisHtml =
          '<div class="kpi-card"><div class="kpi-label">Mean (np)</div><div class="kpi-num">' + fmt(mean, 2) + '</div><div class="kpi-sub">expected hits</div></div>' +
          '<div class="kpi-card"><div class="kpi-label">Std Dev</div><div class="kpi-num">' + fmt(sd, 2) + '</div><div class="kpi-sub">Var = ' + fmt(variance, 2) + '</div></div>' +
          '<div class="kpi-card"><div class="kpi-label">Peak (Mode)</div><div class="kpi-num">' + Math.min(state.n, mode) + '</div><div class="kpi-sub">most likely k</div></div>';
        storyHtml = '<strong>Story — Coin Flips &amp; Free Throws:</strong> You shoot <strong>' + state.n + '</strong> independent free throws, each with a <strong>' + fmt(state.p * 100, 0) + '%</strong> chance of going in. Binomial(' + state.n + ', ' + fmt(state.p, 2) + ') tells you the exact chance of making 0, 1, 2, …, ' + state.n + ' shots. Notice how when <em>n</em> grows large and <em>p</em> is away from the edges, it looks remarkably like a Normal bell curve!';
      } else if (d === 'poisson') {
        var lam = state.lambda;
        var sdP = Math.sqrt(lam);
        var pZero = Math.exp(-lam) * 100;
        controlsHtml =
          '<div class="control-group">' +
            '<div class="control-label"><span>Average Rate (λ)</span><span class="control-val">' + fmt(lam, 1) + '</span></div>' +
            '<input type="range" id="dist-poi-l" min="0.5" max="18" step="0.5" value="' + lam + '">' +
          '</div>';
        kpisHtml =
          '<div class="kpi-card"><div class="kpi-label">Mean (λ)</div><div class="kpi-num">' + fmt(lam, 1) + '</div><div class="kpi-sub">average events</div></div>' +
          '<div class="kpi-card"><div class="kpi-label">Variance (λ)</div><div class="kpi-num">' + fmt(lam, 1) + '</div><div class="kpi-sub">SD = √λ = ' + fmt(sdP, 2) + '</div></div>' +
          '<div class="kpi-card"><div class="kpi-label">P(Zero Events)</div><div class="kpi-num">' + fmt(pZero, 1) + '%</div><div class="kpi-sub">e^(−λ)</div></div>';
        storyHtml = '<strong>Story — Rare Events Over Time:</strong> Meteors per hour, soccer goals per game, or texts per 10 minutes arriving independently at an average rate of <strong>λ = ' + fmt(lam, 1) + '</strong>. A signature quirk of Poisson: its <strong>Mean equals its Variance</strong>! Drag λ from 1 up to 15 to watch the skewed curve blossom into a symmetric bell.';
      } else if (d === 'normal') {
        var z = (state.queryX - state.mu) / state.sigma;
        var cdf = normalCDF(state.queryX, state.mu, state.sigma);
        controlsHtml =
          '<div class="control-group">' +
            '<div class="control-label"><span>Mean (μ)</span><span class="control-val">' + fmt(state.mu, 1) + '</span></div>' +
            '<input type="range" id="dist-nor-m" min="-5" max="5" step="0.5" value="' + state.mu + '">' +
          '</div>' +
          '<div class="control-group">' +
            '<div class="control-label"><span>Std Dev (σ)</span><span class="control-val">' + fmt(state.sigma, 1) + '</span></div>' +
            '<input type="range" id="dist-nor-s" min="0.5" max="3.5" step="0.1" value="' + state.sigma + '">' +
          '</div>' +
          '<div class="control-group">' +
            '<div class="control-label"><span>Query Cutoff (x)</span><span class="control-val">' + fmt(state.queryX, 1) + '</span></div>' +
            '<input type="range" id="dist-nor-x" min="-8" max="8" step="0.2" value="' + state.queryX + '">' +
          '</div>';
        kpisHtml =
          '<div class="kpi-card"><div class="kpi-label">z-Score</div><div class="kpi-num">' + (z >= 0 ? '+' : '') + fmt(z, 2) + 'σ</div><div class="kpi-sub">(x − μ) / σ</div></div>' +
          '<div class="kpi-card"><div class="kpi-label">P(X ≤ x)</div><div class="kpi-num" style="color:var(--prob-text);">' + fmt(cdf * 100, 2) + '%</div><div class="kpi-sub">shaded left area</div></div>' +
          '<div class="kpi-card"><div class="kpi-label">P(X > x)</div><div class="kpi-num">' + fmt((1 - cdf) * 100, 2) + '%</div><div class="kpi-sub">right tail area</div></div>';
        storyHtml = '<strong>Story — Continuous Bell Curve (68–95–99.7 Rule):</strong> Heights, test scores, and measurement errors naturally cluster around μ = <strong>' + fmt(state.mu, 1) + '</strong>. Remember: for a continuous curve, probability is <em>area</em>, so P(X = exact point) = 0, while P(X ≤ ' + fmt(state.queryX, 1) + ') = <strong>' + fmt(cdf * 100, 2) + '%</strong> (z = ' + fmt(z, 2) + ').';
      } else {
        var meanB = state.alpha / (state.alpha + state.beta);
        var sdB = Math.sqrt((state.alpha * state.beta) / (Math.pow(state.alpha + state.beta, 2) * (state.alpha + state.beta + 1)));
        var obsH = Math.max(0, state.alpha - 1);
        var obsT = Math.max(0, state.beta - 1);
        controlsHtml =
          '<div class="control-group">' +
            '<div class="control-label"><span>α (Heads + 1)</span><span class="control-val">' + state.alpha + '</span></div>' +
            '<input type="range" id="dist-bet-a" min="1" max="30" step="1" value="' + state.alpha + '">' +
          '</div>' +
          '<div class="control-group">' +
            '<div class="control-label"><span>β (Tails + 1)</span><span class="control-val">' + state.beta + '</span></div>' +
            '<input type="range" id="dist-bet-b" min="1" max="30" step="1" value="' + state.beta + '">' +
          '</div>' +
          '<div class="control-group">' +
            '<div class="control-label"><span>Bayesian Coin Updating!</span></div>' +
            '<div class="btn-row">' +
              '<button class="btn btn-prob btn-sm" id="beta-add-h">+1 Head</button>' +
              '<button class="btn btn-causal btn-sm" id="beta-add-t">+1 Tail</button>' +
              '<button class="btn btn-sm" id="beta-reset">Flat Prior (1,1)</button>' +
            '</div>' +
          '</div>';
        kpisHtml =
          '<div class="kpi-card"><div class="kpi-label">Expected p</div><div class="kpi-num">' + fmt(meanB * 100, 1) + '%</div><div class="kpi-sub">α / (α + β)</div></div>' +
          '<div class="kpi-card"><div class="kpi-label">Uncertainty (SD)</div><div class="kpi-num">±' + fmt(sdB * 100, 1) + '%</div><div class="kpi-sub">shrinks with data</div></div>' +
          '<div class="kpi-card"><div class="kpi-label">Pseudo-Data</div><div class="kpi-num">' + obsH + 'H / ' + obsT + 'T</div><div class="kpi-sub">from flat Beta(1,1)</div></div>';
        storyHtml = '<strong>Story — A Distribution Over Probabilities:</strong> You found a mystery coin and want to know its true Heads chance <em>p</em>. Start at a flat Beta(1, 1) prior (every bias 0%–100% is equally plausible). Every time you see a Head, add 1 to α; every Tail, add 1 to β! Watch the curve narrow and peak right over the coin\'s likely bias.';
      }

      container.innerHTML =
        '<div class="lab-header">' +
          '<div>' +
            '<span class="badge badge-prob">Lab 3 • Probability (Ch 4)</span>' +
            '<h2>Distribution Playground</h2>' +
            '<p>Explore the 4 workhorse probability distributions. Drag parameters to see how their shape, center (mean), and spread (standard deviation) react immediately.</p>' +
          '</div>' +
        '</div>' +

        '<div class="lab-subtabs">' +
          '<button class="lab-subtab ' + (d === 'binomial' ? 'active' : '') + '" data-dist="binomial">Binomial(n, p)</button>' +
          '<button class="lab-subtab ' + (d === 'poisson' ? 'active' : '') + '" data-dist="poisson">Poisson(λ)</button>' +
          '<button class="lab-subtab ' + (d === 'normal' ? 'active' : '') + '" data-dist="normal">Normal(μ, σ)</button>' +
          '<button class="lab-subtab ' + (d === 'beta' ? 'active' : '') + '" data-dist="beta">Beta(α, β)</button>' +
        '</div>' +

        '<div class="lab-grid-2">' +
          '<div class="lab-controls-panel">' + controlsHtml + '</div>' +
          '<div>' +
            '<div class="kpi-strip">' + kpisHtml + '</div>' +
            '<div class="viz-box">' +
              '<div class="viz-title"><span>Live ' + (d === 'binomial' || d === 'poisson' ? 'PMF (Discrete Probabilities)' : 'PDF (Continuous Density)') + '</span></div>' +
              buildPlot() +
            '</div>' +
            '<div class="insight-box">' + storyHtml + '</div>' +
          '</div>' +
        '</div>';

      container.querySelectorAll('[data-dist]').forEach(function (btn) {
        btn.addEventListener('click', function () {
          state.dist = btn.getAttribute('data-dist');
          render();
        });
      });

      if (d === 'binomial') {
        container.querySelector('#dist-bin-n').addEventListener('input', function (e) { state.n = parseInt(e.target.value, 10); render(); });
        container.querySelector('#dist-bin-p').addEventListener('input', function (e) { state.p = parseFloat(e.target.value); render(); });
      } else if (d === 'poisson') {
        container.querySelector('#dist-poi-l').addEventListener('input', function (e) { state.lambda = parseFloat(e.target.value); render(); });
      } else if (d === 'normal') {
        container.querySelector('#dist-nor-m').addEventListener('input', function (e) { state.mu = parseFloat(e.target.value); render(); });
        container.querySelector('#dist-nor-s').addEventListener('input', function (e) { state.sigma = parseFloat(e.target.value); render(); });
        container.querySelector('#dist-nor-x').addEventListener('input', function (e) { state.queryX = parseFloat(e.target.value); render(); });
      } else {
        container.querySelector('#dist-bet-a').addEventListener('input', function (e) { state.alpha = parseInt(e.target.value, 10); render(); });
        container.querySelector('#dist-bet-b').addEventListener('input', function (e) { state.beta = parseInt(e.target.value, 10); render(); });
        container.querySelector('#beta-add-h').addEventListener('click', function () { state.alpha = Math.min(30, state.alpha + 1); render(); });
        container.querySelector('#beta-add-t').addEventListener('click', function () { state.beta = Math.min(30, state.beta + 1); render(); });
        container.querySelector('#beta-reset').addEventListener('click', function () { state.alpha = 1; state.beta = 1; render(); });
      }
    }

    render();
  }

  window.PROB_LABS = {
    llnClt: mountLlnCltLab,
    bayesGrid: mountBayesGridLab,
    distributions: mountDistributionsLab,
    _math: { logGamma: logGamma, erf: erf, normalPDF: normalPDF, normalCDF: normalCDF, binomialPMF: binomialPMF, poissonPMF: poissonPMF, betaPDF: betaPDF }
  };
})();
