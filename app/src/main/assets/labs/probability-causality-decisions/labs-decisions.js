/* ==========================================================================
   Part III: Decision Theory Interactive Visual Labs (Labs 6, 7, 8)
   Exposes window.DECISION_LABS — zero external dependencies
   ========================================================================== */

(function () {
  'use strict';

  function fmt(num, dec) {
    if (!isFinite(num)) return '∞';
    return Number(num).toFixed(dec == null ? 2 : dec);
  }

  function fmtMoney(num) {
    if (!isFinite(num)) return '$∞';
    var sign = num < 0 ? '−' : '';
    var a = Math.abs(num);
    if (a >= 1e15) return sign + '$' + a.toExponential(2);
    if (a >= 1e12) return sign + '$' + (a / 1e12).toFixed(2) + 'T';
    if (a >= 1e9) return sign + '$' + (a / 1e9).toFixed(2) + 'B';
    if (a >= 1e6) return sign + '$' + (a / 1e6).toFixed(2) + 'M';
    if (a >= 10000) return sign + '$' + Math.round(a).toLocaleString();
    if (a >= 100) return sign + '$' + a.toFixed(1).replace(/\.0$/, '');
    return sign + '$' + a.toFixed(2);
  }

  // Exact Box-Muller standard normal & Marsaglia-Tsang Gamma for Thompson Sampling
  function randNormal() {
    var u1 = Math.max(1e-12, Math.random());
    var u2 = Math.random();
    return Math.sqrt(-2 * Math.log(u1)) * Math.cos(2 * Math.PI * u2);
  }

  function randGamma(shape) {
    if (shape < 1) {
      return randGamma(shape + 1) * Math.pow(Math.max(1e-12, Math.random()), 1 / shape);
    }
    var d = shape - 1 / 3;
    var c = 1 / Math.sqrt(9 * d);
    while (true) {
      var x = randNormal();
      var v = 1 + c * x;
      if (v <= 0) continue;
      v = v * v * v;
      var u = Math.random();
      if (u < 1 - 0.0331 * x * x * x * x) return d * v;
      if (Math.log(Math.max(1e-12, u)) < 0.5 * x * x + d * (1 - v + Math.log(v))) return d * v;
    }
  }

  function randBeta(a, b) {
    var x = randGamma(a);
    var y = randGamma(b);
    return x / (x + y);
  }

  // ---- Pure CRRA Utility Math (exported for verification) ----
  function crraU(w, r) {
    var wc = Math.max(1e-6, w);
    if (Math.abs(r - 1) < 1e-6) return Math.log(wc);
    return (Math.pow(wc, 1 - r) - 1) / (1 - r);
  }

  function crraInv(u, r) {
    if (Math.abs(r - 1) < 1e-6) return Math.exp(u);
    var base = Math.max(1e-9, (1 - r) * u + 1);
    return Math.pow(base, 1 / (1 - r));
  }

  // ---- Pure 2x2 Game Solver (exported for verification) ----
  function solve2x2Game(g) {
    // g.payoffs[row][col] = [p1, p2]
    var a11 = g.payoffs[0][0][0], b11 = g.payoffs[0][0][1];
    var a12 = g.payoffs[0][1][0], b12 = g.payoffs[0][1][1];
    var a21 = g.payoffs[1][0][0], b21 = g.payoffs[1][0][1];
    var a22 = g.payoffs[1][1][0], b22 = g.payoffs[1][1][1];

    // Best responses
    var p1BRCol0 = a11 > a21 ? [0] : (a21 > a11 ? [1] : [0, 1]);
    var p1BRCol1 = a12 > a22 ? [0] : (a22 > a12 ? [1] : [0, 1]);
    var p2BRRow0 = b11 > b12 ? [0] : (b12 > b11 ? [1] : [0, 1]);
    var p2BRRow1 = b21 > b22 ? [0] : (b22 > b21 ? [1] : [0, 1]);

    var brMap = [
      [{ p1: p1BRCol0.indexOf(0) !== -1, p2: p2BRRow0.indexOf(0) !== -1 }, { p1: p1BRCol1.indexOf(0) !== -1, p2: p2BRRow0.indexOf(1) !== -1 }],
      [{ p1: p1BRCol0.indexOf(1) !== -1, p2: p2BRRow1.indexOf(0) !== -1 }, { p1: p1BRCol1.indexOf(1) !== -1, p2: p2BRRow1.indexOf(1) !== -1 }]
    ];

    var pureNash = [];
    for (var r = 0; r < 2; r++) {
      for (var c = 0; c < 2; c++) {
        if (brMap[r][c].p1 && brMap[r][c].p2) {
          pureNash.push({ r: r, c: c, label: '(' + g.rows[r] + ', ' + g.cols[c] + ')' });
        }
      }
    }

    // Strict / weak dominance
    function checkDom(x1, x2, y1, y2, name1, name2) {
      if (x1 > y1 && x2 > y2) return name1 + ' strictly dominates ' + name2;
      if (y1 > x1 && y2 > x2) return name2 + ' strictly dominates ' + name1;
      if (x1 >= y1 && x2 >= y2 && (x1 > y1 || x2 > y2)) return name1 + ' weakly dominates ' + name2;
      if (y1 >= x1 && y2 >= x2 && (y1 > x1 || y2 > x2)) return name2 + ' weakly dominates ' + name1;
      return 'None';
    }
    var p1Dom = checkDom(a11, a12, a21, a22, g.rows[0], g.rows[1]);
    var p2Dom = checkDom(b11, b21, b12, b22, g.cols[0], g.cols[1]);

    // Mixed Nash Equilibrium:
    // Row indifferent: q*a11 + (1-q)*a12 = q*a21 + (1-q)*a22 => q*(a11 - a12 - a21 + a22) = a22 - a12
    var denomQ = (a11 - a21) - (a12 - a22);
    var denomP = (b11 - b12) - (b21 - b22);
    var mixed = null;
    if (Math.abs(denomQ) > 1e-9 && Math.abs(denomP) > 1e-9) {
      var qStar = (a22 - a12) / denomQ;
      var pStar = (b22 - b21) / denomP;
      if (pStar > 1e-6 && pStar < 1 - 1e-6 && qStar > 1e-6 && qStar < 1 - 1e-6) {
        var eu1 = qStar * a11 + (1 - qStar) * a12;
        var eu2 = pStar * b11 + (1 - pStar) * b21;
        mixed = { p: pStar, q: qStar, eu1: eu1, eu2: eu2 };
      }
    }

    return {
      brMap: brMap,
      pureNash: pureNash,
      p1Dom: p1Dom,
      p2Dom: p2Dom,
      mixed: mixed
    };
  }

  // ========================================================================
  // LAB 6: Utility Curve, Risk Aversion & Value of Information (EVPI/EVSI)
  // ========================================================================
  function mountUtilityVoiLab(container) {
    var state = {
      submode: 'utility', // 'utility' or 'voi'
      // Utility state
      r: 0.8,
      wLow: 100,
      wHigh: 500,
      probHigh: 50,
      wSure: 260,
      // VOI state (School Fair Lemonade Stand)
      pRain: 30,       // %
      accuracy: 80,    // % forecast accuracy
      outSun: 100,
      outRain: 0,
      inSun: 45,
      inRain: 45
    };

    function buildUtilitySvg(emv, ce, euNorm, uNorm) {
      var W = 620, H = 265;
      var padL = 52, padR = 24, padT = 22, padB = 40;
      var plotW = W - padL - padR;
      var plotH = H - padT - padB;
      var wMin = 20, wMax = 600;

      function mapX(w) { return padL + ((w - wMin) / (wMax - wMin)) * plotW; }
      function mapY(u) { return padT + (1 - u) * plotH; }

      var grid = '';
      for (var g = 0; g <= 4; g++) {
        var y = padT + (g / 4) * plotH;
        grid += '<line x1="' + padL + '" y1="' + y.toFixed(1) + '" x2="' + (W - padR) + '" y2="' + y.toFixed(1) + '" stroke="var(--border)" stroke-width="1"/>';
      }

      // Utility curve U(w)
      var pts = [];
      for (var i = 0; i <= 120; i++) {
        var w = wMin + (i / 120) * (wMax - wMin);
        pts.push(mapX(w).toFixed(1) + ',' + mapY(uNorm(w)).toFixed(1));
      }

      var xL = mapX(state.wLow), yL = mapY(uNorm(state.wLow));
      var xH = mapX(state.wHigh), yH = mapY(uNorm(state.wHigh));
      var xEmv = mapX(emv), yEu = mapY(euNorm);
      var xCe = mapX(ce);
      var xSure = mapX(state.wSure), ySure = mapY(uNorm(state.wSure));

      // Risk premium horizontal highlight bar
      var rpLeft = Math.min(xCe, xEmv), rpWidth = Math.abs(xEmv - xCe);
      var rpBar = rpWidth > 2
        ? '<rect x="' + rpLeft.toFixed(1) + '" y="' + (padT + plotH - 12) + '" width="' + rpWidth.toFixed(1) + '" height="10" rx="4" fill="var(--decision)" opacity="0.75"/>'
        : '';

      var xTicks = '';
      [100, 200, 300, 400, 500, 600].forEach(function (w) {
        xTicks += '<text x="' + mapX(w).toFixed(1) + '" y="' + (H - 18) + '" text-anchor="middle" font-size="11" fill="var(--text-soft)">$' + w + '</text>';
      });

      return '<svg viewBox="0 0 ' + W + ' ' + H + '" role="img" aria-label="Utility curve and certainty equivalent">' +
        grid +
        '<polyline fill="none" stroke="var(--decision)" stroke-width="3" points="' + pts.join(' ') + '"/>' +
        // Chord connecting W_low and W_high
        '<line x1="' + xL.toFixed(1) + '" y1="' + yL.toFixed(1) + '" x2="' + xH.toFixed(1) + '" y2="' + yH.toFixed(1) + '" stroke="var(--prob)" stroke-width="1.8" stroke-dasharray="5,4"/>' +
        // Horizontal line at EU connecting CE on curve and EMV on chord
        '<line x1="' + Math.min(xCe, xEmv).toFixed(1) + '" y1="' + yEu.toFixed(1) + '" x2="' + Math.max(xCe, xEmv).toFixed(1) + '" y2="' + yEu.toFixed(1) + '" stroke="var(--causal)" stroke-width="2.2"/>' +
        // Vertical drop lines for CE and EMV
        '<line x1="' + xCe.toFixed(1) + '" y1="' + yEu.toFixed(1) + '" x2="' + xCe.toFixed(1) + '" y2="' + (padT + plotH) + '" stroke="var(--causal)" stroke-width="1.6" stroke-dasharray="4,3"/>' +
        '<line x1="' + xEmv.toFixed(1) + '" y1="' + yEu.toFixed(1) + '" x2="' + xEmv.toFixed(1) + '" y2="' + (padT + plotH) + '" stroke="var(--prob)" stroke-width="1.6" stroke-dasharray="4,3"/>' +
        rpBar +
        // Key Dots
        '<circle cx="' + xL.toFixed(1) + '" cy="' + yL.toFixed(1) + '" r="4.5" fill="var(--prob)"/>' +
        '<circle cx="' + xH.toFixed(1) + '" cy="' + yH.toFixed(1) + '" r="4.5" fill="var(--prob)"/>' +
        '<circle cx="' + xEmv.toFixed(1) + '" cy="' + yEu.toFixed(1) + '" r="5.5" fill="var(--prob)" stroke="#fff" stroke-width="1.5"/>' +
        '<circle cx="' + xCe.toFixed(1) + '" cy="' + yEu.toFixed(1) + '" r="5.5" fill="var(--causal)" stroke="#fff" stroke-width="1.5"/>' +
        '<circle cx="' + xSure.toFixed(1) + '" cy="' + ySure.toFixed(1) + '" r="5" fill="var(--synthesis)" stroke="#fff" stroke-width="1.5"/>' +
        '<text x="' + xEmv.toFixed(1) + '" y="' + (yEu + 17).toFixed(1) + '" text-anchor="middle" font-size="10.5" font-weight="700" fill="var(--prob-text)">EMV $' + Math.round(emv) + '</text>' +
        '<text x="' + Math.max(padL + 32, xCe - 8).toFixed(1) + '" y="' + (yEu - 9).toFixed(1) + '" text-anchor="end" font-size="10.5" font-weight="700" fill="var(--causal-text)">CE $' + Math.round(ce) + '</text>' +
        '<line x1="' + padL + '" y1="' + (padT + plotH) + '" x2="' + (W - padR) + '" y2="' + (padT + plotH) + '" stroke="var(--border-strong)" stroke-width="1.2"/>' +
        '<line x1="' + padL + '" y1="' + padT + '" x2="' + padL + '" y2="' + (padT + plotH) + '" stroke="var(--border-strong)" stroke-width="1.2"/>' +
        '<text x="16" y="' + (padT + plotH / 2) + '" text-anchor="middle" font-size="11" font-weight="600" fill="var(--text-muted)" transform="rotate(-90 16 ' + (padT + plotH / 2) + ')">Utility U(w)</text>' +
        xTicks +
        '<text x="' + (padL + plotW / 2) + '" y="' + (H - 3) + '" text-anchor="middle" font-size="11" font-weight="600" fill="var(--text-muted)">Wealth ($) — Amber Bar = Risk Premium (EMV − CE)</text>' +
      '</svg>';
    }

    function computeVoi() {
      var pR = state.pRain / 100;
      var pS = 1 - pR;
      var a = state.accuracy / 100;

      // 1. No Info
      var euOut = pS * state.outSun + pR * state.outRain;
      var euIn = pS * state.inSun + pR * state.inRain;
      var evNoInfo = Math.max(euOut, euIn);
      var bestNoInfo = euOut >= euIn ? 'Outdoor Booth' : 'Indoor Gym';

      // 2. Perfect Info
      var bestSun = Math.max(state.outSun, state.inSun);
      var bestRain = Math.max(state.outRain, state.inRain);
      var evPerfect = pS * bestSun + pR * bestRain;
      var evpi = Math.max(0, evPerfect - evNoInfo);

      // 3. Imperfect Forecast (Bayes + Fold-Back)
      // Forecast = "Rain" (FR) vs "Sun" (FS)
      var pFR = pR * a + pS * (1 - a);
      var pFS = pR * (1 - a) + pS * a;
      var postR_given_FR = pFR > 0 ? (pR * a) / pFR : pR;
      var postS_given_FR = 1 - postR_given_FR;
      var postR_given_FS = pFS > 0 ? (pR * (1 - a)) / pFS : pR;
      var postS_given_FS = 1 - postR_given_FS;

      var euOut_FR = postS_given_FR * state.outSun + postR_given_FR * state.outRain;
      var euIn_FR = postS_given_FR * state.inSun + postR_given_FR * state.inRain;
      var bestVal_FR = Math.max(euOut_FR, euIn_FR);
      var bestAct_FR = euOut_FR >= euIn_FR ? 'Outdoor' : 'Indoor';

      var euOut_FS = postS_given_FS * state.outSun + postR_given_FS * state.outRain;
      var euIn_FS = postS_given_FS * state.inSun + postR_given_FS * state.inRain;
      var bestVal_FS = Math.max(euOut_FS, euIn_FS);
      var bestAct_FS = euOut_FS >= euIn_FS ? 'Outdoor' : 'Indoor';

      var evSample = pFR * bestVal_FR + pFS * bestVal_FS;
      var evsi = Math.max(0, evSample - evNoInfo);

      return {
        euOut: euOut, euIn: euIn, evNoInfo: evNoInfo, bestNoInfo: bestNoInfo,
        evPerfect: evPerfect, evpi: evpi,
        pFR: pFR, pFS: pFS,
        postR_given_FR: postR_given_FR, postR_given_FS: postR_given_FS,
        bestVal_FR: bestVal_FR, bestAct_FR: bestAct_FR,
        bestVal_FS: bestVal_FS, bestAct_FS: bestAct_FS,
        evSample: evSample, evsi: evsi
      };
    }

    function buildVoiSvg(v) {
      var W = 700, H = 195;
      var padL = 148, padR = 185, padT = 20, padB = 26;
      var plotW = W - padL - padR;
      var maxV = Math.max(10, v.evPerfect * 1.12);

      var rows = [
        { label: 'No Forecast', val: v.evNoInfo, extra: 0, col: '#64748b', note: fmtMoney(v.evNoInfo) },
        { label: 'With ' + state.accuracy + '% Forecast', val: v.evNoInfo, extra: v.evsi, col: 'var(--prob)', note: fmtMoney(v.evSample) + ' (+' + fmtMoney(v.evsi) + ' EVSI)' },
        { label: 'Perfect Crystal Ball', val: v.evNoInfo, extra: v.evpi, col: 'var(--decision)', note: fmtMoney(v.evPerfect) + ' (+' + fmtMoney(v.evpi) + ' EVPI)' }
      ];

      var html = '';
      rows.forEach(function (row, idx) {
        var y = padT + idx * 52;
        var baseW = Math.max(0, (row.val / maxV) * plotW);
        var extW = Math.max(0, (row.extra / maxV) * plotW);
        html +=
          '<text x="' + (padL - 10) + '" y="' + (y + 20) + '" text-anchor="end" font-size="12" font-weight="700" fill="var(--text)">' + row.label + '</text>' +
          '<rect x="' + padL + '" y="' + (y + 4) + '" width="' + baseW.toFixed(1) + '" height="24" rx="4" fill="#94a3b8" opacity="0.65"/>' +
          (extW > 0.5 ? '<rect x="' + (padL + baseW).toFixed(1) + '" y="' + (y + 4) + '" width="' + extW.toFixed(1) + '" height="24" rx="4" fill="' + row.col + '"/>' : '') +
          '<text x="' + (padL + baseW + extW + 8).toFixed(1) + '" y="' + (y + 20) + '" font-size="11.5" font-weight="700" fill="var(--text)">' + row.note + '</text>';
      });
      return '<svg viewBox="0 0 ' + W + ' ' + H + '" role="img" aria-label="EVPI and EVSI comparison bars">' + html + '</svg>';
    }

    function render() {
      var bodyHtml = '';
      if (state.submode === 'utility') {
        var p = state.probHigh / 100;
        var emv = p * state.wHigh + (1 - p) * state.wLow;
        var euRaw = p * crraU(state.wHigh, state.r) + (1 - p) * crraU(state.wLow, state.r);
        var ce = crraInv(euRaw, state.r);
        var riskPremium = emv - ce;

        var uMin = crraU(20, state.r), uMax = crraU(600, state.r);
        function uNorm(w) { return (crraU(w, state.r) - uMin) / (uMax - uMin); }
        var euNorm = p * uNorm(state.wHigh) + (1 - p) * uNorm(state.wLow);

        var attitude = state.r > 0.05 ? 'Risk-Averse (Concave)' : (state.r < -0.05 ? 'Risk-Seeking (Convex)' : 'Risk-Neutral (Linear)');
        var choiceWin = state.wSure > ce + 0.01 ? 'Take Guaranteed ' + fmtMoney(state.wSure) : (state.wSure < ce - 0.01 ? 'Take the Gamble!' : 'Exact Tie!');

        bodyHtml =
          '<div class="lab-grid-2">' +
            '<div class="lab-controls-panel">' +
              '<div class="control-group">' +
                '<div class="control-label"><span>Risk Aversion (r)</span><span class="control-val">' + fmt(state.r, 2) + '</span></div>' +
                '<input type="range" id="ut-r" min="-0.5" max="1.6" step="0.1" value="' + state.r + '">' +
                '<div class="btn-row">' +
                  '<button class="btn btn-sm ' + (Math.abs(state.r + 0.4) < 0.05 ? 'active-pill' : '') + '" data-ut-r="-0.4">Seeking</button>' +
                  '<button class="btn btn-sm ' + (Math.abs(state.r) < 0.05 ? 'active-pill' : '') + '" data-ut-r="0">Neutral</button>' +
                  '<button class="btn btn-sm ' + (Math.abs(state.r - 0.5) < 0.05 ? 'active-pill' : '') + '" data-ut-r="0.5">√w</button>' +
                  '<button class="btn btn-sm ' + (Math.abs(state.r - 1) < 0.05 ? 'active-pill' : '') + '" data-ut-r="1">ln(w)</button>' +
                '</div>' +
              '</div>' +
              '<div class="control-group">' +
                '<div class="control-label"><span>Gamble Win Prob (p)</span><span class="control-val">' + state.probHigh + '%</span></div>' +
                '<input type="range" id="ut-p" min="10" max="90" step="5" value="' + state.probHigh + '">' +
              '</div>' +
              '<div class="control-group">' +
                '<div class="control-label"><span>Gamble Low / High</span><span class="control-val">$' + state.wLow + ' / $' + state.wHigh + '</span></div>' +
                '<input type="range" id="ut-low" min="40" max="240" step="20" value="' + state.wLow + '">' +
                '<input type="range" id="ut-high" min="260" max="580" step="20" value="' + state.wHigh + '">' +
              '</div>' +
              '<div class="control-group">' +
                '<div class="control-label"><span>Guaranteed Offer</span><span class="control-val">$' + state.wSure + '</span></div>' +
                '<input type="range" id="ut-sure" min="60" max="540" step="10" value="' + state.wSure + '">' +
                '<small style="color:var(--text-soft);font-size:0.77rem;">Purple dot on curve — compare with CE!</small>' +
              '</div>' +
            '</div>' +

            '<div>' +
              '<div class="kpi-strip">' +
                '<div class="kpi-card"><div class="kpi-label">Expected Money (EMV)</div><div class="kpi-num" style="color:var(--prob-text);">' + fmtMoney(emv) + '</div><div class="kpi-sub">Average dollar payoff</div></div>' +
                '<div class="kpi-card"><div class="kpi-label">Certainty Equiv (CE)</div><div class="kpi-num" style="color:var(--causal-text);">' + fmtMoney(ce) + '</div><div class="kpi-sub">Sure cash worth same EU</div></div>' +
                '<div class="kpi-card"><div class="kpi-label">Risk Premium</div><div class="kpi-num" style="color:var(--decision-text);">' + fmtMoney(riskPremium) + '</div><div class="kpi-sub">EMV − CE (' + attitude.split(' ')[0] + ')</div></div>' +
                '<div class="kpi-card"><div class="kpi-label">Best vs. $' + state.wSure + ' Sure</div><div class="kpi-num" style="font-size:0.95rem;color:var(--synthesis-text);">' + choiceWin + '</div><div class="kpi-sub">Compare $' + state.wSure + ' vs CE</div></div>' +
              '</div>' +

              '<div class="viz-box">' +
                '<div class="viz-title"><span>Utility Curve U(w): ' + attitude + '</span><span>Purple dot = Guaranteed Offer $' + state.wSure + '</span></div>' +
                buildUtilitySvg(emv, ce, euNorm, uNorm) +
              '</div>' +

              '<div class="insight-box decision">' +
                '<strong>Why Money ≠ Utility:</strong> The gamble averages <strong>' + fmtMoney(emv) + '</strong>, ' +
                (state.r > 0.05
                  ? 'but because your utility curve bends downward (diminishing marginal utility — your first $100 matters more than your fifth $100!), the bumpy ride feels equal to just <strong>' + fmtMoney(ce) + '</strong> for sure. You\'d give up <strong>' + fmtMoney(riskPremium) + '</strong> in average dollars (the Risk Premium) to eliminate the gamble!'
                  : state.r < -0.05
                    ? 'and because your curve bends upward (risk-seeking), the thrill of a big win makes the gamble feel worth <strong>' + fmtMoney(ce) + '</strong> — <em>more</em> than its average dollar payoff!'
                    : 'and because your utility is a straight line (risk-neutral), Certainty Equivalent equals EMV exactly (' + fmtMoney(ce) + ') with $0 Risk Premium.') +
              '</div>' +
            '</div>' +
          '</div>';
      } else {
        var v = computeVoi();
        var useful = v.bestAct_FR !== v.bestAct_FS;
        bodyHtml =
          '<div class="lab-grid-2">' +
            '<div class="lab-controls-panel">' +
              '<div style="font-size:0.84rem;color:var(--text-muted);line-height:1.5;">' +
                '<strong>Story:</strong> You\'re running a school-fair booth! <strong>Outdoor</strong> earns $' + state.outSun + ' if Sunny and $' + state.outRain + ' if Rainy. <strong>Indoor</strong> earns a steady $' + state.inSun + ' either way. How much is a weather forecast worth?' +
              '</div>' +
              '<div class="control-group">' +
                '<div class="control-label"><span>Prior Rain Chance P(Rain)</span><span class="control-val">' + state.pRain + '%</span></div>' +
                '<input type="range" id="voi-prain" min="5" max="95" step="5" value="' + state.pRain + '">' +
              '</div>' +
              '<div class="control-group">' +
                '<div class="control-label"><span>Forecast Accuracy</span><span class="control-val">' + state.accuracy + '%</span></div>' +
                '<input type="range" id="voi-acc" min="50" max="100" step="2" value="' + state.accuracy + '">' +
                '<small style="color:var(--text-soft);font-size:0.77rem;">50% = coin flip (worthless); 100% = crystal ball (EVPI!)</small>' +
              '</div>' +
              '<div class="control-group">' +
                '<div class="control-label"><span>Outdoor Payoff (Sunny)</span><span class="control-val">$' + state.outSun + '</span></div>' +
                '<input type="range" id="voi-osun" min="60" max="200" step="10" value="' + state.outSun + '">' +
              '</div>' +
              '<div class="control-group">' +
                '<div class="control-label"><span>Indoor Safe Payoff</span><span class="control-val">$' + state.inSun + '</span></div>' +
                '<input type="range" id="voi-in" min="20" max="90" step="5" value="' + state.inSun + '">' +
              '</div>' +
            '</div>' +

            '<div>' +
              '<div class="kpi-strip">' +
                '<div class="kpi-card"><div class="kpi-label">No-Info Best</div><div class="kpi-num">' + fmtMoney(v.evNoInfo) + '</div><div class="kpi-sub">Pick ' + v.bestNoInfo + '</div></div>' +
                '<div class="kpi-card" style="border-color:var(--prob-border);"><div class="kpi-label">EVSI (Forecast)</div><div class="kpi-num" style="color:var(--prob-text);">+' + fmtMoney(v.evsi) + '</div><div class="kpi-sub">Max to pay for forecast</div></div>' +
                '<div class="kpi-card" style="border-color:var(--decision-border);"><div class="kpi-label">EVPI (Perfect)</div><div class="kpi-num" style="color:var(--decision-text);">+' + fmtMoney(v.evpi) + '</div><div class="kpi-sub">Upper bound on any info</div></div>' +
              '</div>' +

              '<div class="viz-box">' +
                '<div class="viz-title"><span>Value of Information: Always 0 ≤ EVSI ≤ EVPI</span></div>' +
                buildVoiSvg(v) +
              '</div>' +

              '<div class="table-wrap" style="margin:12px 0;">' +
                '<table class="data-table">' +
                  '<thead><tr><th>Forecast Signal</th><th>Prob of Signal</th><th>Bayes Posterior P(Rain | Signal)</th><th>Optimal Action</th><th>Expected Payoff</th></tr></thead>' +
                  '<tbody>' +
                    '<tr><td><strong>Forecast: "Rain"</strong></td><td>' + fmt(v.pFR * 100, 1) + '%</td><td>' + fmt(v.postR_given_FR * 100, 1) + '%</td><td><strong>' + v.bestAct_FR + '</strong></td><td>' + fmtMoney(v.bestVal_FR) + '</td></tr>' +
                    '<tr><td><strong>Forecast: "Sunny"</strong></td><td>' + fmt(v.pFS * 100, 1) + '%</td><td>' + fmt(v.postR_given_FS * 100, 1) + '%</td><td><strong>' + v.bestAct_FS + '</strong></td><td>' + fmtMoney(v.bestVal_FS) + '</td></tr>' +
                  '</tbody>' +
                '</table>' +
              '</div>' +

              '<div class="insight-box ' + (useful ? 'good' : 'decision') + '">' +
                (useful
                  ? '<strong>Information Changes Your Action!</strong> Without a forecast, you pick <strong>' + v.bestNoInfo + '</strong> (' + fmtMoney(v.evNoInfo) + '). With the ' + state.accuracy + '% forecast, you go <strong>' + v.bestAct_FR + '</strong> when it warns Rain and <strong>' + v.bestAct_FS + '</strong> when it predicts Sun, boosting your expected earnings by <strong>' + fmtMoney(v.evsi) + '</strong> (EVSI) — never pay more than ' + fmtMoney(v.evsi) + ' for this forecast!'
                  : '<strong>Golden Rule of Information: EVSI = $0!</strong> Look at the table: whether the forecast says "Rain" or "Sunny", your optimal action stays <strong>' + v.bestAct_FR + '</strong>! Information ONLY has value when it has a chance of <em>changing your decision</em>. Raise forecast accuracy or adjust Rain Chance closer to 50% to see EVSI jump above $0!') +
              '</div>' +
            '</div>' +
          '</div>';
      }

      container.innerHTML =
        '<div class="lab-header">' +
          '<div>' +
            '<span class="badge badge-decision">Lab 6 • Decision Theory (Ch 11 &amp; 12)</span>' +
            '<h2>Utility Curves, Risk Aversion &amp; Value of Information (EVPI / EVSI)</h2>' +
            '<p>See why guaranteed cash beats a fair gamble for risk-averse thinkers, then combine Bayes\' Theorem with a decision tree to calculate the exact dollar value of a forecast.</p>' +
          '</div>' +
        '</div>' +

        '<div class="lab-subtabs">' +
          '<button class="lab-subtab ' + (state.submode === 'utility' ? 'active' : '') + '" data-lab6-sub="utility">A. Utility Curve &amp; Risk Premium</button>' +
          '<button class="lab-subtab ' + (state.submode === 'voi' ? 'active' : '') + '" data-lab6-sub="voi">B. Value of Information (EVPI / EVSI)</button>' +
        '</div>' +
        bodyHtml;

      container.querySelectorAll('[data-lab6-sub]').forEach(function (b) {
        b.addEventListener('click', function () { state.submode = b.getAttribute('data-lab6-sub'); render(); });
      });

      if (state.submode === 'utility') {
        container.querySelector('#ut-r').addEventListener('input', function (e) { state.r = parseFloat(e.target.value); render(); });
        container.querySelectorAll('[data-ut-r]').forEach(function (b) {
          b.addEventListener('click', function () { state.r = parseFloat(b.getAttribute('data-ut-r')); render(); });
        });
        container.querySelector('#ut-p').addEventListener('input', function (e) { state.probHigh = parseInt(e.target.value, 10); render(); });
        container.querySelector('#ut-low').addEventListener('input', function (e) {
          state.wLow = parseInt(e.target.value, 10);
          if (state.wLow >= state.wHigh) state.wHigh = state.wLow + 40;
          render();
        });
        container.querySelector('#ut-high').addEventListener('input', function (e) {
          state.wHigh = parseInt(e.target.value, 10);
          if (state.wHigh <= state.wLow) state.wLow = Math.max(40, state.wHigh - 40);
          render();
        });
        container.querySelector('#ut-sure').addEventListener('input', function (e) { state.wSure = parseInt(e.target.value, 10); render(); });
      } else {
        container.querySelector('#voi-prain').addEventListener('input', function (e) { state.pRain = parseInt(e.target.value, 10); render(); });
        container.querySelector('#voi-acc').addEventListener('input', function (e) { state.accuracy = parseInt(e.target.value, 10); render(); });
        container.querySelector('#voi-osun').addEventListener('input', function (e) { state.outSun = parseInt(e.target.value, 10); render(); });
        container.querySelector('#voi-in').addEventListener('input', function (e) {
          var v2 = parseInt(e.target.value, 10);
          state.inSun = v2; state.inRain = v2;
          render();
        });
      }
    }

    render();
  }

  // ========================================================================
  // LAB 7: Multi-Armed Bandit & Kelly Criterion Lab
  // ========================================================================
  function mountBanditKellyLab(container) {
    function shuffleProbs() {
      var arr = [0.25, 0.50, 0.75];
      for (var i = arr.length - 1; i > 0; i--) {
        var j = Math.floor(Math.random() * (i + 1));
        var tmp = arr[i]; arr[i] = arr[j]; arr[j] = tmp;
      }
      return arr;
    }

    function createBanditState() {
      return {
        trueProbs: shuffleProbs(),
        round: 0,
        maxRounds: 50,
        peek: false,
        lastPull: null,
        // Human
        hWins: [0, 0, 0], hPulls: [0, 0, 0], hTotal: 0, hHist: [0],
        // Epsilon-Greedy (eps = 0.15)
        eWins: [0, 0, 0], ePulls: [0, 0, 0], eTotal: 0, eHist: [0],
        // Thompson Sampling (Beta(1,1) priors)
        tWins: [0, 0, 0], tPulls: [0, 0, 0], tTotal: 0, tHist: [0],
        benchmark: null
      };
    }

    function generateFlips(n, p) {
      var arr = [];
      for (var i = 0; i < n; i++) arr.push(Math.random() < p ? 1 : 0);
      return arr;
    }

    var state = {
      submode: 'bandit', // 'bandit' or 'kelly'
      b: createBanditState(),
      // Kelly state
      kellyP: 60,     // % win prob
      kellyB: 1.0,    // payout odds b:1
      flips: generateFlips(100, 0.60)
    };

    function stepBandit(humanArm) {
      var b = state.b;
      if (b.round >= b.maxRounds) return;
      b.round += 1;

      // 1. Human pull
      var hWin = Math.random() < b.trueProbs[humanArm] ? 1 : 0;
      b.hPulls[humanArm] += 1;
      b.hWins[humanArm] += hWin;
      b.hTotal += hWin;
      b.hHist.push(b.hTotal);
      b.lastPull = { arm: humanArm, win: hWin };

      // 2. Epsilon-Greedy pull (explore untried first, then eps = 0.15)
      var eArm = 0;
      var untried = [];
      for (var i = 0; i < 3; i++) if (b.ePulls[i] === 0) untried.push(i);
      if (untried.length > 0) {
        eArm = untried[0];
      } else if (Math.random() < 0.15) {
        eArm = Math.floor(Math.random() * 3);
      } else {
        var bestRate = -1;
        for (var j = 0; j < 3; j++) {
          var r = b.eWins[j] / b.ePulls[j];
          if (r > bestRate) { bestRate = r; eArm = j; }
        }
      }
      var eWin = Math.random() < b.trueProbs[eArm] ? 1 : 0;
      b.ePulls[eArm] += 1;
      b.eWins[eArm] += eWin;
      b.eTotal += eWin;
      b.eHist.push(b.eTotal);

      // 3. Thompson Sampling pull (sample Beta(wins+1, losses+1))
      var tArm = 0, bestSample = -1;
      for (var k = 0; k < 3; k++) {
        var s = randBeta(b.tWins[k] + 1, (b.tPulls[k] - b.tWins[k]) + 1);
        if (s > bestSample) { bestSample = s; tArm = k; }
      }
      var tWin = Math.random() < b.trueProbs[tArm] ? 1 : 0;
      b.tPulls[tArm] += 1;
      b.tWins[tArm] += tWin;
      b.tTotal += tWin;
      b.tHist.push(b.tTotal);
    }

    function runBanditBenchmark() {
      var games = 200, rounds = 50;
      var eSum = 0, tSum = 0;
      var probs = [0.25, 0.50, 0.75];
      for (var g = 0; g < games; g++) {
        var ew = [0, 0, 0], ep = [0, 0, 0], tw = [0, 0, 0], tp = [0, 0, 0];
        for (var r = 0; r < rounds; r++) {
          // eps-greedy (single random draw per step)
          var ea;
          if (r < 3) {
            ea = r;
          } else if (Math.random() < 0.15) {
            ea = Math.floor(Math.random() * 3);
          } else {
            ea = 0;
            var br = -1;
            for (var i = 0; i < 3; i++) {
              var rate = ew[i] / ep[i];
              if (rate > br) { br = rate; ea = i; }
            }
          }
          var ev = Math.random() < probs[ea] ? 1 : 0;
          ep[ea]++; ew[ea] += ev; eSum += ev;

          // Thompson
          var ta = 0, bs = -1;
          for (var j = 0; j < 3; j++) {
            var sv = randBeta(tw[j] + 1, tp[j] - tw[j] + 1);
            if (sv > bs) { bs = sv; ta = j; }
          }
          var tv = Math.random() < probs[ta] ? 1 : 0;
          tp[ta]++; tw[ta] += tv; tSum += tv;
        }
      }
      state.b.benchmark = {
        epsAvg: eSum / games,
        tsAvg: tSum / games,
        oracle: 0.75 * rounds
      };
    }

    function buildBanditSvg(b) {
      var W = 620, H = 210;
      var padL = 44, padR = 20, padT = 18, padB = 34;
      var plotW = W - padL - padR, plotH = H - padT - padB;
      var maxY = 40;
      function mx(t) { return padL + (t / b.maxRounds) * plotW; }
      function my(v) { return padT + (1 - Math.min(maxY, v) / maxY) * plotH; }

      var grid = '';
      [0, 10, 20, 30, 40].forEach(function (v) {
        grid += '<line x1="' + padL + '" y1="' + my(v).toFixed(1) + '" x2="' + (W - padR) + '" y2="' + my(v).toFixed(1) + '" stroke="var(--border)" stroke-width="1"/>';
        grid += '<text x="' + (padL - 7) + '" y="' + (my(v) + 4).toFixed(1) + '" text-anchor="end" font-size="10.5" fill="var(--text-soft)">' + v + '</text>';
      });

      function lineFor(hist, stroke, dash) {
        var pts = hist.map(function (v, idx) { return mx(idx).toFixed(1) + ',' + my(v).toFixed(1); });
        return '<polyline fill="none" stroke="' + stroke + '" stroke-width="2.4" ' + (dash || '') + ' points="' + pts.join(' ') + '"/>';
      }

      var bestP = Math.max.apply(null, b.trueProbs);
      var oracleLine = '<line x1="' + mx(0) + '" y1="' + my(0) + '" x2="' + mx(b.maxRounds) + '" y2="' + my(bestP * b.maxRounds) + '" stroke="#94a3b8" stroke-width="1.6" stroke-dasharray="5,4"/>';

      return '<svg viewBox="0 0 ' + W + ' ' + H + '" role="img" aria-label="Bandit cumulative wins">' +
        grid + oracleLine +
        lineFor(b.eHist, 'var(--prob)') +
        lineFor(b.tHist, 'var(--causal)') +
        lineFor(b.hHist, 'var(--decision)') +
        '<line x1="' + padL + '" y1="' + (padT + plotH) + '" x2="' + (W - padR) + '" y2="' + (padT + plotH) + '" stroke="var(--border-strong)" stroke-width="1.2"/>' +
        '<text x="' + (padL + plotW / 2) + '" y="' + (H - 8) + '" text-anchor="middle" font-size="11" fill="var(--text-muted)">Round (0 to 50) — Higher Cumulative Coins = Lower Regret</text>' +
      '</svg>';
    }

    function computeKelly() {
      var p = state.kellyP / 100;
      var q = 1 - p;
      var b = state.kellyB;
      var fStar = Math.max(0, (b * p - q) / b);
      var fHalf = 0.5 * fStar;
      var fOver = Math.min(0.95, 2.0 * fStar);

      function logGrowth(f) {
        if (f >= 1) return -Infinity;
        return p * Math.log(1 + b * f) + q * Math.log(1 - f);
      }

      function simulatePath(f) {
        var w = 100;
        var hist = [w];
        for (var i = 0; i < state.flips.length; i++) {
          w = state.flips[i] === 1 ? w * (1 + b * f) : w * (1 - f);
          w = Math.max(0.01, w);
          hist.push(w);
        }
        return hist;
      }

      return {
        p: p, b: b, fStar: fStar, fHalf: fHalf, fOver: fOver,
        gHalf: logGrowth(fHalf), gFull: logGrowth(fStar), gOver: logGrowth(fOver),
        pathHalf: simulatePath(fHalf),
        pathFull: simulatePath(fStar),
        pathOver: simulatePath(fOver),
        logGrowth: logGrowth
      };
    }

    function buildKellyPathsSvg(k) {
      var W = 620, H = 220;
      var padL = 56, padR = 20, padT = 18, padB = 34;
      var plotW = W - padL - padR, plotH = H - padT - padB;

      // Log10 scale from $1 (0) to max observed wealth
      var all = k.pathHalf.concat(k.pathFull, k.pathOver);
      var maxW = Math.max(1000, Math.max.apply(null, all));
      var minLog = -1; // $0.10
      var maxLog = Math.max(3, Math.ceil(Math.log10(maxW)));

      function mx(t) { return padL + (t / state.flips.length) * plotW; }
      function my(w) {
        var lg = Math.max(minLog, Math.min(maxLog, Math.log10(Math.max(0.01, w))));
        return padT + (1 - (lg - minLog) / (maxLog - minLog)) * plotH;
      }

      var grid = '';
      var logStep = Math.max(1, Math.ceil((maxLog - minLog) / 6));
      for (var p10 = minLog; p10 <= maxLog; p10 += logStep) {
        var y = padT + (1 - (p10 - minLog) / (maxLog - minLog)) * plotH;
        var lbl;
        if (p10 >= 12) lbl = '$10^' + p10;
        else if (p10 >= 9) lbl = '$' + Math.round(Math.pow(10, p10 - 9)) + 'B';
        else if (p10 >= 6) lbl = '$' + Math.round(Math.pow(10, p10 - 6)) + 'M';
        else if (p10 >= 3) lbl = '$' + Math.round(Math.pow(10, p10 - 3)) + 'k';
        else if (p10 >= 0) lbl = '$' + Math.round(Math.pow(10, p10));
        else lbl = '$0.10';
        grid += '<line x1="' + padL + '" y1="' + y.toFixed(1) + '" x2="' + (W - padR) + '" y2="' + y.toFixed(1) + '" stroke="var(--border)" stroke-width="1"/>';
        grid += '<text x="' + (padL - 7) + '" y="' + (y + 4).toFixed(1) + '" text-anchor="end" font-size="10.5" fill="var(--text-soft)">' + lbl + '</text>';
      }

      function poly(path, color) {
        return '<polyline fill="none" stroke="' + color + '" stroke-width="2.3" points="' +
          path.map(function (w, i) { return mx(i).toFixed(1) + ',' + my(w).toFixed(1); }).join(' ') + '"/>';
      }

      var yStart = my(100);
      return '<svg viewBox="0 0 ' + W + ' ' + H + '" role="img" aria-label="Kelly bankroll trajectories on log scale">' +
        grid +
        '<line x1="' + padL + '" y1="' + yStart.toFixed(1) + '" x2="' + (W - padR) + '" y2="' + yStart.toFixed(1) + '" stroke="var(--text-soft)" stroke-width="1.2" stroke-dasharray="4,4"/>' +
        poly(k.pathOver, '#dc2626') +
        poly(k.pathHalf, 'var(--prob)') +
        poly(k.pathFull, 'var(--causal)') +
        '<text x="' + (padL + plotW / 2) + '" y="' + (H - 8) + '" text-anchor="middle" font-size="11" fill="var(--text-muted)">100 Identical Coin Flips (Log Wealth Scale — Starting at $100)</text>' +
      '</svg>';
    }

    function buildKellyGrowthCurveSvg(k) {
      var W = 620, H = 175;
      var padL = 56, padR = 20, padT = 18, padB = 34;
      var plotW = W - padL - padR, plotH = H - padT - padB;
      var gMax = Math.max(0.03, k.gFull * 1.45);
      var gMin = -gMax * 1.1;

      function mx(f) { return padL + f * plotW; }
      function my(g) { return padT + (1 - (Math.max(gMin, Math.min(gMax, g)) - gMin) / (gMax - gMin)) * plotH; }

      var pts = [];
      for (var i = 0; i <= 95; i++) {
        var f = i / 100;
        var g = k.logGrowth(f);
        if (g >= gMin) pts.push(mx(f).toFixed(1) + ',' + my(g).toFixed(1));
      }
      var y0 = my(0);
      var xStar = mx(k.fStar), yStar = my(k.gFull);
      var xHalf = mx(k.fHalf), yHalf = my(k.gHalf);
      var xOver = mx(k.fOver), yOver = my(k.gOver);

      return '<svg viewBox="0 0 ' + W + ' ' + H + '" role="img" aria-label="Expected log growth vs bet fraction">' +
        '<line x1="' + padL + '" y1="' + y0.toFixed(1) + '" x2="' + (W - padR) + '" y2="' + y0.toFixed(1) + '" stroke="var(--border-strong)" stroke-width="1.3" stroke-dasharray="5,4"/>' +
        '<text x="' + (padL - 7) + '" y="' + (y0 + 4).toFixed(1) + '" text-anchor="end" font-size="10.5" fill="var(--text-soft)">0%</text>' +
        '<polyline fill="none" stroke="var(--decision)" stroke-width="2.6" points="' + pts.join(' ') + '"/>' +
        '<circle cx="' + xHalf.toFixed(1) + '" cy="' + yHalf.toFixed(1) + '" r="5" fill="var(--prob)"/>' +
        '<circle cx="' + xStar.toFixed(1) + '" cy="' + yStar.toFixed(1) + '" r="6" fill="var(--causal)" stroke="#fff" stroke-width="1.5"/>' +
        '<circle cx="' + xOver.toFixed(1) + '" cy="' + yOver.toFixed(1) + '" r="5" fill="#dc2626"/>' +
        '<text x="' + xStar.toFixed(1) + '" y="' + (yStar - 9).toFixed(1) + '" text-anchor="middle" font-size="10.5" font-weight="700" fill="var(--causal-text)">Peak f* = ' + fmt(k.fStar * 100, 1) + '%</text>' +
        '<text x="' + (padL + plotW / 2) + '" y="' + (H - 8) + '" text-anchor="middle" font-size="11" fill="var(--text-muted)">Bet Fraction f (0% to 100%) — Below Dashed Line = Guaranteed Long-Run Ruin!</text>' +
      '</svg>';
    }

    function render() {
      var bodyHtml = '';
      if (state.submode === 'bandit') {
        var b = state.b;
        var names = ['Arcade A', 'Arcade B', 'Arcade C'];
        var oracleSoFar = Math.max.apply(null, b.trueProbs) * b.round;
        var machinesHtml = [0, 1, 2].map(function (i) {
          var pulls = b.hPulls[i], wins = b.hWins[i];
          var rate = pulls > 0 ? Math.round((wins / pulls) * 100) + '%' : 'Not tried yet';
          var flash = b.lastPull && b.lastPull.arm === i ? (b.lastPull.win ? 'flash-win' : 'flash-loss') : '';
          return '<div class="bandit-card ' + flash + '">' +
            '<strong>' + names[i] + '</strong>' +
            '<div style="font-size:0.84rem;color:var(--text-muted);">' + wins + ' wins / ' + pulls + ' tries (' + rate + ')</div>' +
            (b.peek || b.round >= b.maxRounds ? '<span class="badge badge-prob">True Odds: ' + Math.round(b.trueProbs[i] * 100) + '%</span>' : '<span class="badge" style="background:var(--bg);border:1px solid var(--border);">Odds Hidden</span>') +
            '<button class="btn btn-decision btn-sm" data-pull-arm="' + i + '" ' + (b.round >= b.maxRounds ? 'disabled' : '') + '>Play ' + names[i] + '</button>' +
          '</div>';
        }).join('');

        var benchHtml = b.benchmark
          ? '<div class="insight-box good"><strong>200-Game Benchmark (50 rounds each, odds 25% / 50% / 75%):</strong> Oracle max = <strong>' + fmt(b.benchmark.oracle, 1) + '</strong> coins • <strong>Thompson Sampling</strong> averaged <strong>' + fmt(b.benchmark.tsAvg, 1) + '</strong> coins (Regret ' + fmt(b.benchmark.oracle - b.benchmark.tsAvg, 1) + ') • <strong>ε-Greedy (15%)</strong> averaged <strong>' + fmt(b.benchmark.epsAvg, 1) + '</strong> coins (Regret ' + fmt(b.benchmark.oracle - b.benchmark.epsAvg, 1) + '). Thompson Sampling naturally explores early and exploits smoothly!</div>'
          : '<div class="insight-box decision"><strong>Explore vs. Exploit Dilemma:</strong> Try each machine a few times to gather clues, then lean into the winner — without getting fooled by one lucky streak! Watch how <strong>Thompson Sampling</strong> (teal) uses Beta beliefs from Lab 3 to balance curiosity and payoff automatically.</div>';

        bodyHtml =
          '<div class="kpi-strip">' +
            '<div class="kpi-card"><div class="kpi-label">Round</div><div class="kpi-num">' + b.round + ' / ' + b.maxRounds + '</div><div class="kpi-sub">Oracle avg: ' + fmt(oracleSoFar, 1) + '</div></div>' +
            '<div class="kpi-card"><div class="kpi-label">Your Coins</div><div class="kpi-num" style="color:var(--decision-text);">' + b.hTotal + '</div><div class="kpi-sub">Human player</div></div>' +
            '<div class="kpi-card"><div class="kpi-label">ε-Greedy AI</div><div class="kpi-num" style="color:var(--prob-text);">' + b.eTotal + '</div><div class="kpi-sub">15% random explore</div></div>' +
            '<div class="kpi-card"><div class="kpi-label">Thompson AI</div><div class="kpi-num" style="color:var(--causal-text);">' + b.tTotal + '</div><div class="kpi-sub">Bayesian Beta sampler</div></div>' +
          '</div>' +

          '<div class="bandit-machines">' + machinesHtml + '</div>' +

          '<div class="btn-row" style="margin-bottom:14px;">' +
            '<button class="btn btn-sm" id="bandit-auto-finish">Auto-Play Rest (Greedy)</button>' +
            '<button class="btn btn-sm" id="bandit-peek">' + (b.peek ? 'Hide True Odds' : 'Peek at True Odds') + '</button>' +
            '<button class="btn btn-sm btn-causal" id="bandit-bench">Run 200-Game AI Benchmark</button>' +
            '<button class="btn btn-sm" id="bandit-new">New Shuffled Game</button>' +
          '</div>' +

          '<div class="viz-box">' +
            '<div class="viz-title"><span>Cumulative Coins Won vs. Oracle</span></div>' +
            buildBanditSvg(b) +
            '<div class="legend-row">' +
              '<span class="legend-item"><span class="legend-swatch" style="background:var(--decision);"></span>You (' + b.hTotal + ')</span>' +
              '<span class="legend-item"><span class="legend-swatch" style="background:var(--causal);"></span>Thompson Sampling (' + b.tTotal + ')</span>' +
              '<span class="legend-item"><span class="legend-swatch" style="background:var(--prob);"></span>ε-Greedy (' + b.eTotal + ')</span>' +
              '<span class="legend-item"><span class="legend-swatch" style="background:#94a3b8;"></span>Oracle Ceiling</span>' +
            '</div>' +
          '</div>' +
          benchHtml;
      } else {
        var k = computeKelly();
        var endHalf = k.pathHalf[k.pathHalf.length - 1];
        var endFull = k.pathFull[k.pathFull.length - 1];
        var endOver = k.pathOver[k.pathOver.length - 1];
        var medFull = 100 * Math.exp(100 * k.gFull);
        var medHalf = 100 * Math.exp(100 * k.gHalf);
        var medOver = 100 * Math.exp(100 * k.gOver);

        bodyHtml =
          '<div class="lab-grid-2">' +
            '<div class="lab-controls-panel">' +
              '<div class="control-group">' +
                '<div class="control-label"><span>Coin Win Prob (p)</span><span class="control-val">' + state.kellyP + '%</span></div>' +
                '<input type="range" id="kelly-p" min="52" max="80" step="1" value="' + state.kellyP + '">' +
              '</div>' +
              '<div class="control-group">' +
                '<div class="control-label"><span>Win Payout Odds (b : 1)</span><span class="control-val">' + fmt(state.kellyB, 1) + '×</span></div>' +
                '<input type="range" id="kelly-b" min="0.5" max="2.5" step="0.1" value="' + state.kellyB + '">' +
                '<small style="color:var(--text-soft);font-size:0.77rem;">1.0× = even money (win +$1 or lose −$1 per $1 bet)</small>' +
              '</div>' +
              '<button class="btn btn-decision" id="kelly-reflip">Re-Flip 100 Coins</button>' +
              '<div class="kpi-card">' +
                '<div class="kpi-label">Exact Kelly Formula</div>' +
                '<div style="font-size:0.83rem;margin-top:6px;line-height:1.55;">' +
                  'f* = (b·p − q) / b = <strong>' + fmt(k.fStar * 100, 1) + '%</strong><br>' +
                  'Half-Kelly (0.5 f*): <strong>' + fmt(k.fHalf * 100, 1) + '%</strong><br>' +
                  'Overbetting (2.0 f*): <strong>' + fmt(k.fOver * 100, 1) + '%</strong>' +
                '</div>' +
              '</div>' +
              '<div class="kpi-card">' +
                '<div class="kpi-label">Theoretical Median (100 flips)</div>' +
                '<div style="font-size:0.82rem;margin-top:5px;line-height:1.55;">' +
                  'Half-Kelly: <strong>' + fmtMoney(medHalf) + '</strong><br>' +
                  'Full Kelly: <strong style="color:var(--causal-text);">' + fmtMoney(medFull) + '</strong><br>' +
                  '2× Overbet: <strong style="color:var(--bad);">' + fmtMoney(medOver) + '</strong>' +
                '</div>' +
              '</div>' +
            '</div>' +

            '<div>' +
              '<div class="kpi-strip">' +
                '<div class="kpi-card"><div class="kpi-label">Half-Kelly End</div><div class="kpi-num" style="color:var(--prob-text);">' + fmtMoney(endHalf) + '</div><div class="kpi-sub">Smooth growth (0.5 f*)</div></div>' +
                '<div class="kpi-card"><div class="kpi-label">Full Kelly End</div><div class="kpi-num" style="color:var(--causal-text);">' + fmtMoney(endFull) + '</div><div class="kpi-sub">Max log growth (f*)</div></div>' +
                '<div class="kpi-card"><div class="kpi-label">2× Overbet End</div><div class="kpi-num" style="color:var(--bad);">' + fmtMoney(endOver) + '</div><div class="kpi-sub">Log growth: ' + fmt(k.gOver * 100, 2) + '%/flip</div></div>' +
              '</div>' +

              '<div class="viz-box">' +
                '<div class="viz-title"><span>1. Bankroll Over 100 Identical Flips (Log Scale)</span></div>' +
                buildKellyPathsSvg(k) +
                '<div class="legend-row">' +
                  '<span class="legend-item"><span class="legend-swatch" style="background:var(--causal);"></span>Full Kelly (' + fmt(k.fStar * 100, 1) + '%)</span>' +
                  '<span class="legend-item"><span class="legend-swatch" style="background:var(--prob);"></span>Half-Kelly (' + fmt(k.fHalf * 100, 1) + '%)</span>' +
                  '<span class="legend-item"><span class="legend-swatch" style="background:#dc2626;"></span>Overbet 2× Kelly (' + fmt(k.fOver * 100, 1) + '%)</span>' +
                '</div>' +
              '</div>' +

              '<div class="viz-box">' +
                '<div class="viz-title"><span>2. Expected Compound Growth Rate g(f) vs. Bet Size</span></div>' +
                buildKellyGrowthCurveSvg(k) +
              '</div>' +

              '<div class="insight-box decision">' +
                (k.fStar <= 0
                  ? '<strong>No Positive Edge Right Now:</strong> Expected profit per dollar bet is non-positive (b·p ≤ 1 − p), so the Kelly Criterion says bet <strong>0%</strong> — never wager on a negative-edge game!'
                  : k.gOver < 0
                    ? '<strong>Why Overbetting Ruins a Winning Edge:</strong> Losing 50% and then winning 50% leaves you at 0.5 × 1.5 = <strong>75%</strong>, NOT 100%! Because losses compound multiplicatively, betting <strong>2× Kelly (' + fmt(k.fOver * 100, 1) + '%)</strong> has a negative log-growth rate of <strong>' + fmt(k.gOver * 100, 2) + '% per flip</strong> — wiping you out over time! Meanwhile, <strong>Half-Kelly</strong> captures ~75% of Full Kelly\'s growth with far gentler roller-coaster dips.'
                    : '<strong>Even With a Massive Edge, Overbetting Still Hurts:</strong> Here your edge is huge (Full Kelly f* = <strong>' + fmt(k.fStar * 100, 1) + '%</strong>), so the 2× overbet cap at <strong>' + fmt(k.fOver * 100, 1) + '%</strong> stays positive (+' + fmt(k.gOver * 100, 2) + '%/flip) — yet it STILL compounds slower than Full Kelly (+' + fmt(k.gFull * 100, 2) + '%/flip) while risking devastating 95% single-flip crashes! Meanwhile, <strong>Half-Kelly</strong> delivers smooth, steady growth.') +
              '</div>' +
            '</div>' +
          '</div>';
      }

      container.innerHTML =
        '<div class="lab-header">' +
          '<div>' +
            '<span class="badge badge-decision">Lab 7 • Decision Theory (Ch 12 &amp; 14)</span>' +
            '<h2>Explore vs. Exploit Bandits &amp; Kelly Criterion Growth Lab</h2>' +
            '<p>Race two AI algorithms across hidden arcade machines, then explore why compounding rewards smart sizing (Kelly / Half-Kelly) and punishes greedy overbetting.</p>' +
          '</div>' +
        '</div>' +

        '<div class="lab-subtabs">' +
          '<button class="lab-subtab ' + (state.submode === 'bandit' ? 'active' : '') + '" data-lab7-sub="bandit">A. Multi-Armed Bandit Arena</button>' +
          '<button class="lab-subtab ' + (state.submode === 'kelly' ? 'active' : '') + '" data-lab7-sub="kelly">B. Kelly Criterion Simulator</button>' +
        '</div>' +
        bodyHtml;

      container.querySelectorAll('[data-lab7-sub]').forEach(function (btn) {
        btn.addEventListener('click', function () { state.submode = btn.getAttribute('data-lab7-sub'); render(); });
      });

      if (state.submode === 'bandit') {
        container.querySelectorAll('[data-pull-arm]').forEach(function (btn) {
          btn.addEventListener('click', function () { stepBandit(parseInt(btn.getAttribute('data-pull-arm'), 10)); render(); });
        });
        container.querySelector('#bandit-auto-finish').addEventListener('click', function () {
          var b = state.b;
          while (b.round < b.maxRounds) {
            var pick = 0;
            if (b.round < 3) pick = b.round;
            else {
              var bestR = -1;
              for (var i = 0; i < 3; i++) {
                var rate = b.hPulls[i] > 0 ? b.hWins[i] / b.hPulls[i] : 1;
                if (rate > bestR) { bestR = rate; pick = i; }
              }
            }
            stepBandit(pick);
          }
          render();
        });
        container.querySelector('#bandit-peek').addEventListener('click', function () { state.b.peek = !state.b.peek; render(); });
        container.querySelector('#bandit-bench').addEventListener('click', function () { runBanditBenchmark(); render(); });
        container.querySelector('#bandit-new').addEventListener('click', function () { state.b = createBanditState(); render(); });
      } else {
        container.querySelector('#kelly-p').addEventListener('input', function (e) {
          state.kellyP = parseInt(e.target.value, 10);
          state.flips = generateFlips(100, state.kellyP / 100);
          render();
        });
        container.querySelector('#kelly-b').addEventListener('input', function (e) {
          state.kellyB = parseFloat(e.target.value);
          render();
        });
        container.querySelector('#kelly-reflip').addEventListener('click', function () {
          state.flips = generateFlips(100, state.kellyP / 100);
          render();
        });
      }
    }

    render();
  }

  // ========================================================================
  // LAB 8: Newcomb's Problem (EDT vs. CDT) & 2x2 Game Theory Matrix Lab
  // ========================================================================
  function mountNewcombGamesLab(container) {
    var GAME_PRESETS = {
      pd: {
        name: "Prisoner's Dilemma",
        rows: ['Cooperate', 'Defect'],
        cols: ['Cooperate', 'Defect'],
        payoffs: [[[3, 3], [0, 5]], [[5, 0], [1, 1]]],
        note: 'Both players have a strictly dominant strategy (Defect), trapping them at (1, 1) even though (3, 3) is better for everyone!'
      },
      stag: {
        name: 'Stag Hunt',
        rows: ['Hunt Stag', 'Hunt Hare'],
        cols: ['Hunt Stag', 'Hunt Hare'],
        payoffs: [[[4, 4], [0, 3]], [[3, 0], [2, 2]]],
        note: 'Two Pure Nash Equilibria (trusting Stag-Stag vs. safe Hare-Hare) plus an unstable Mixed Equilibrium where players hedge their trust!'
      },
      chicken: {
        name: 'Chicken (Hawk-Dove)',
        rows: ['Swerve', 'Straight'],
        cols: ['Swerve', 'Straight'],
        payoffs: [[[0, 0], [-1, 1]], [[1, -1], [-10, -10]]],
        note: 'Anti-coordination game: you want to do the OPPOSITE of your opponent. Two asymmetric Pure Nash Equilibria plus a risky Mixed Nash Equilibrium!'
      },
      pennies: {
        name: 'Matching Pennies',
        rows: ['Heads', 'Tails'],
        cols: ['Heads', 'Tails'],
        payoffs: [[[1, -1], [-1, 1]], [[-1, 1], [1, -1]]],
        note: 'Pure zero-sum hide-and-seek! Zero Pure Nash Equilibria — the ONLY equilibrium is to randomize 50/50 so your opponent cannot exploit you!'
      }
    };

    var state = {
      submode: 'newcomb', // 'newcomb' or 'game'
      // Newcomb / Smoking Lesion
      paradoxType: 'newcomb', // 'newcomb' or 'lesion'
      omegaAcc: 95,       // % (50 to 99.9)
      priorFull: 50,      // % P(Box B full) for CDT
      lesionBase: 20,     // % P(Lesion)
      smokeJoy: 20,       // +utility
      diseaseCost: 100,   // -utility
      geneLink: 85,       // % P(Smoke | Lesion) vs (100 - geneLink)% P(Smoke | no Lesion)
      // Game Theory
      gamePreset: 'pd',
      game: JSON.parse(JSON.stringify(GAME_PRESETS.pd))
    };

    function buildEdtCdtBarsSvg(titleA, titleB, edtA, edtB, cdtA, cdtB, isMoney) {
      var W = 620, H = 205;
      var padL = 115, padR = 90, padT = 24, padB = 20;
      var plotW = W - padL - padR;
      var vals = [edtA, edtB, cdtA, cdtB];
      var minV = Math.min(0, Math.min.apply(null, vals));
      var maxV = Math.max(10, Math.max.apply(null, vals));
      var span = Math.max(1, maxV - minV);
      function mx(v) { return padL + ((v - minV) / span) * plotW; }
      var x0 = mx(0);

      var rows = [
        { label: 'EDT: ' + titleA, v: edtA, col: 'var(--prob)', best: edtA >= edtB },
        { label: 'EDT: ' + titleB, v: edtB, col: 'var(--prob)', best: edtB > edtA },
        { label: 'CDT: ' + titleA, v: cdtA, col: 'var(--causal)', best: cdtA >= cdtB },
        { label: 'CDT: ' + titleB, v: cdtB, col: 'var(--causal)', best: cdtB > cdtA }
      ];

      var html = '<line x1="' + x0.toFixed(1) + '" y1="' + (padT - 6) + '" x2="' + x0.toFixed(1) + '" y2="' + (H - padB) + '" stroke="var(--border-strong)" stroke-width="1.3"/>';
      rows.forEach(function (r, idx) {
        var y = padT + idx * 42 + (idx >= 2 ? 8 : 0);
        var xVal = mx(r.v);
        var bx = Math.min(x0, xVal);
        var bw = Math.max(2, Math.abs(xVal - x0));
        var txt = isMoney ? fmtMoney(r.v) : (r.v >= 0 ? '+' : '') + fmt(r.v, 1) + ' utils';
        html +=
          '<text x="' + (padL - 10) + '" y="' + (y + 16) + '" text-anchor="end" font-size="11.5" font-weight="' + (r.best ? '800' : '500') + '" fill="var(--text)">' + r.label + '</text>' +
          '<rect x="' + bx.toFixed(1) + '" y="' + (y + 2) + '" width="' + bw.toFixed(1) + '" height="22" rx="4" fill="' + r.col + '" opacity="' + (r.best ? '0.95' : '0.35') + '"/>' +
          '<text x="' + (Math.max(x0, xVal) + 8).toFixed(1) + '" y="' + (y + 17) + '" font-size="11" font-weight="' + (r.best ? '800' : '500') + '" fill="var(--text)">' + txt + (r.best ? ' ★' : '') + '</text>';
      });
      return '<svg viewBox="0 0 ' + W + ' ' + H + '" role="img" aria-label="EDT versus CDT comparison">' + html + '</svg>';
    }

    function buildBestResponseSvg(g, sol) {
      var W = 310, H = 260;
      var padL = 46, padR = 24, padT = 22, padB = 42;
      var size = Math.min(W - padL - padR, H - padT - padB);
      var x0 = padL, y0 = padT + size;
      function mx(p) { return x0 + p * size; }
      function my(q) { return y0 - q * size; }

      var a11 = g.payoffs[0][0][0], a12 = g.payoffs[0][1][0], a21 = g.payoffs[1][0][0], a22 = g.payoffs[1][1][0];
      var b11 = g.payoffs[0][0][1], b12 = g.payoffs[0][1][1], b21 = g.payoffs[1][0][1], b22 = g.payoffs[1][1][1];

      // Sample best response segments for P1 (p as function of q) and P2 (q as function of p)
      var p1Pts = [];
      for (var i = 0; i <= 100; i++) {
        var q = i / 100;
        var diff1 = q * (a11 - a21) + (1 - q) * (a12 - a22);
        var pBr = diff1 > 1e-6 ? 1 : (diff1 < -1e-6 ? 0 : null);
        if (pBr !== null) p1Pts.push({ p: pBr, q: q });
      }
      var p2Pts = [];
      for (var j = 0; j <= 100; j++) {
        var p = j / 100;
        var diff2 = p * (b11 - b12) + (1 - p) * (b21 - b22);
        var qBr = diff2 > 1e-6 ? 1 : (diff2 < -1e-6 ? 0 : null);
        if (qBr !== null) p2Pts.push({ p: p, q: qBr });
      }

      function polyFrom(arr, col) {
        if (arr.length === 0) return '';
        return '<polyline fill="none" stroke="' + col + '" stroke-width="3" points="' +
          arr.map(function (pt) { return mx(pt.p).toFixed(1) + ',' + my(pt.q).toFixed(1); }).join(' ') + '"/>';
      }

      // Nash circles
      var nashDots = '';
      sol.pureNash.forEach(function (eq) {
        var px = eq.r === 0 ? 1 : 0;
        var qy = eq.c === 0 ? 1 : 0;
        nashDots += '<circle cx="' + mx(px) + '" cy="' + my(qy) + '" r="7" fill="var(--good)" stroke="#fff" stroke-width="2"/>';
      });
      if (sol.mixed) {
        nashDots += '<circle cx="' + mx(sol.mixed.p).toFixed(1) + '" cy="' + my(sol.mixed.q).toFixed(1) + '" r="7" fill="var(--synthesis)" stroke="#fff" stroke-width="2"/>';
      }

      return '<svg viewBox="0 0 ' + W + ' ' + H + '" role="img" aria-label="Best response equilibrium plot">' +
        '<rect x="' + x0 + '" y="' + padT + '" width="' + size + '" height="' + size + '" fill="var(--bg-elevated)" stroke="var(--border-strong)" stroke-width="1.2"/>' +
        '<line x1="' + mx(0.5) + '" y1="' + padT + '" x2="' + mx(0.5) + '" y2="' + y0 + '" stroke="var(--border)" stroke-dasharray="3,3"/>' +
        '<line x1="' + x0 + '" y1="' + my(0.5) + '" x2="' + (x0 + size) + '" y2="' + my(0.5) + '" stroke="var(--border)" stroke-dasharray="3,3"/>' +
        polyFrom(p1Pts, 'var(--prob)') +
        polyFrom(p2Pts, 'var(--decision)') +
        nashDots +
        '<text x="' + (x0 + size / 2) + '" y="' + (H - 8) + '" text-anchor="middle" font-size="11" font-weight="600" fill="var(--prob-text)">p = P(Row plays ' + g.rows[0] + ')</text>' +
        '<text x="14" y="' + (padT + size / 2) + '" text-anchor="middle" font-size="11" font-weight="600" fill="var(--decision-text)" transform="rotate(-90 14 ' + (padT + size / 2) + ')">q = P(Col plays ' + g.cols[0] + ')</text>' +
        '<text x="' + x0 + '" y="' + (y0 + 14) + '" text-anchor="middle" font-size="10" fill="var(--text-soft)">0</text>' +
        '<text x="' + (x0 + size) + '" y="' + (y0 + 14) + '" text-anchor="middle" font-size="10" fill="var(--text-soft)">1</text>' +
        '<text x="' + (x0 - 8) + '" y="' + (y0 + 3) + '" text-anchor="end" font-size="10" fill="var(--text-soft)">0</text>' +
        '<text x="' + (x0 - 8) + '" y="' + (padT + 4) + '" text-anchor="end" font-size="10" fill="var(--text-soft)">1</text>' +
      '</svg>';
    }

    function render() {
      var bodyHtml = '';
      if (state.submode === 'newcomb') {
        if (state.paradoxType === 'newcomb') {
          var q = state.omegaAcc / 100;
          var pFull = state.priorFull / 100;
          var M = 1000000, T = 1000;
          var edt1 = q * M;
          var edt2 = (1 - q) * M + T;
          var cdt1 = pFull * M;
          var cdt2 = pFull * M + T;
          var edtRec = edt1 > edt2 ? 'One-Box!' : (edt2 > edt1 ? 'Two-Box!' : 'Tie');

          bodyHtml =
            '<div class="lab-grid-2">' +
              '<div class="lab-controls-panel">' +
                '<div class="btn-row">' +
                  '<button class="btn btn-sm active-pill" data-p-type="newcomb">Newcomb\'s Problem</button>' +
                  '<button class="btn btn-sm" data-p-type="lesion">Smoking Lesion</button>' +
                '</div>' +
                '<div style="font-size:0.84rem;color:var(--text-muted);line-height:1.5;">' +
                  '<strong>Setup:</strong> Box A has <strong>$1,000</strong> (transparent). Box B has <strong>$1,000,000</strong> ONLY if super-predictor Omega predicted yesterday that you would take Box B alone; else $0. You can take <em>One Box (B)</em> or <em>Both Boxes (A+B)</em>.' +
                '</div>' +
                '<div class="control-group">' +
                  '<div class="control-label"><span>Omega Predictor Accuracy (q)</span><span class="control-val">' + fmt(state.omegaAcc, 1) + '%</span></div>' +
                  '<input type="range" id="nc-acc" min="50" max="99.5" step="0.5" value="' + state.omegaAcc + '">' +
                '</div>' +
                '<div class="control-group">' +
                  '<div class="control-label"><span>CDT Belief P(Box B Full Now)</span><span class="control-val">' + state.priorFull + '%</span></div>' +
                  '<input type="range" id="nc-prior" min="0" max="100" step="5" value="' + state.priorFull + '">' +
                  '<small style="color:var(--text-soft);font-size:0.77rem;">Notice: no matter what this slider is, CDT\'s 2-Box edge stays +$1,000!</small>' +
                '</div>' +
              '</div>' +
              '<div>' +
                '<div class="kpi-strip">' +
                  '<div class="kpi-card"><div class="kpi-label">EDT Verdict</div><div class="kpi-num" style="color:var(--prob-text);font-size:1.1rem;">' + edtRec + '</div><div class="kpi-sub">Uses P(Full | choice)</div></div>' +
                  '<div class="kpi-card"><div class="kpi-label">CDT Verdict</div><div class="kpi-num" style="color:var(--causal-text);font-size:1.1rem;">Two-Box!</div><div class="kpi-sub">Uses P(Full | do(choice))</div></div>' +
                  '<div class="kpi-card"><div class="kpi-label">EDT Flip Point</div><div class="kpi-num" style="font-size:1.1rem;">50.05%</div><div class="kpi-sub">q &gt; 0.5 + 1k/(2M)</div></div>' +
                '</div>' +
                '<div class="viz-box">' +
                  '<div class="viz-title"><span>Evidential (EDT) vs. Causal (CDT) Expected Value</span><span>★ = Recommended</span></div>' +
                  buildEdtCdtBarsSvg('One-Box', 'Two-Box', edt1, edt2, cdt1, cdt2, true) +
                '</div>' +
                '<div class="insight-box decision">' +
                  '<strong>Why EDT &amp; CDT Clash:</strong> Your choice today does <em>not</em> reach back in time to change Box B — so <strong>CDT</strong> applies graph surgery <code>do(choice)</code> and always takes the extra $1,000 (Two-Box). Yet <strong>EDT</strong> notices that One-Boxers walk away with ' + fmtMoney(edt1) + ' on average while Two-Boxers walk away with ' + fmtMoney(edt2) + '! Switch to <strong>Smoking Lesion</strong> to see where CDT wins cleanly.' +
                '</div>' +
              '</div>' +
            '</div>';
        } else {
          var pL = state.lesionBase / 100;
          var sH = state.geneLink / 100;
          var sL = 1 - sH;
          var pSmoke = pL * sH + (1 - pL) * sL;
          var pNoSmoke = 1 - pSmoke;
          var pL_given_S = (pL * sH) / pSmoke;
          var pL_given_NS = (pL * (1 - sH)) / pNoSmoke;

          var edtSmoke = state.smokeJoy - pL_given_S * state.diseaseCost;
          var edtNo = -pL_given_NS * state.diseaseCost;
          var cdtSmoke = state.smokeJoy - pL * state.diseaseCost;
          var cdtNo = -pL * state.diseaseCost;
          var edtFool = edtNo > edtSmoke;

          bodyHtml =
            '<div class="lab-grid-2">' +
              '<div class="lab-controls-panel">' +
                '<div class="btn-row">' +
                  '<button class="btn btn-sm" data-p-type="newcomb">Newcomb\'s Problem</button>' +
                  '<button class="btn btn-sm active-pill" data-p-type="lesion">Smoking Lesion</button>' +
                '</div>' +
                '<div style="font-size:0.84rem;color:var(--text-muted);line-height:1.5;">' +
                  '<strong>Hypothetical Puzzle:</strong> Imagine a hidden gene (L) causes <em>both</em> a craving for spicy candy (X) and a stomachache (Y), while candy itself does NOT cause the stomachache: <code>X ← L → Y</code>.' +
                '</div>' +
                '<div class="control-group">' +
                  '<div class="control-label"><span>Gene Prevalence P(L)</span><span class="control-val">' + state.lesionBase + '%</span></div>' +
                  '<input type="range" id="sl-base" min="5" max="60" step="5" value="' + state.lesionBase + '">' +
                '</div>' +
                '<div class="control-group">' +
                  '<div class="control-label"><span>Gene-Craving Link P(X | L)</span><span class="control-val">' + state.geneLink + '%</span></div>' +
                  '<input type="range" id="sl-link" min="50" max="95" step="5" value="' + state.geneLink + '">' +
                '</div>' +
                '<div class="control-group">' +
                  '<div class="control-label"><span>Enjoyment (+S) / Pain (−D)</span><span class="control-val">+' + state.smokeJoy + ' / −' + state.diseaseCost + '</span></div>' +
                  '<input type="range" id="sl-joy" min="5" max="60" step="5" value="' + state.smokeJoy + '">' +
                '</div>' +
              '</div>' +
              '<div>' +
                '<div class="kpi-strip">' +
                  '<div class="kpi-card"><div class="kpi-label">P(Gene | Eat)</div><div class="kpi-num" style="color:var(--bad);">' + fmt(pL_given_S * 100, 1) + '%</div><div class="kpi-sub">vs ' + fmt(pL_given_NS * 100, 1) + '% if Skip</div></div>' +
                  '<div class="kpi-card"><div class="kpi-label">EDT Verdict</div><div class="kpi-num" style="font-size:1.05rem;color:' + (edtFool ? 'var(--bad)' : 'var(--good)') + ';">' + (edtFool ? 'Skip! (Tricked)' : 'Enjoy!') + '</div><div class="kpi-sub">Confuses news w/ cause</div></div>' +
                  '<div class="kpi-card"><div class="kpi-label">CDT Verdict</div><div class="kpi-num" style="font-size:1.05rem;color:var(--causal-text);">Enjoy (+' + state.smokeJoy + ')</div><div class="kpi-sub">Snips L → X arrow!</div></div>' +
                '</div>' +
                '<div class="viz-box">' +
                  '<div class="viz-title"><span>EDT (Conditioning) vs. CDT (do-Intervention)</span><span>★ = Recommended</span></div>' +
                  buildEdtCdtBarsSvg('Enjoy', 'Skip', edtSmoke, edtNo, cdtSmoke, cdtNo, false) +
                '</div>' +
                '<div class="insight-box ' + (edtFool ? 'bad' : 'good') + '">' +
                  (edtFool
                    ? '<strong>Why Causal Inference Matters for Decisions!</strong> EDT treats choosing "Enjoy" as scary <em>bad news</em> that raises P(Gene) from ' + state.lesionBase + '% to ' + fmt(pL_given_S * 100, 1) + '%, so EDT tells you to skip a harmless treat just to "manage the news"! <strong>CDT</strong> uses Pearl\'s <code>do(Enjoy)</code> to snip the fork <code>L → X</code>: skipping won\'t change your DNA, so Enjoy is strictly +' + state.smokeJoy + ' utils better!'
                    : 'Raise the Gene-Craving Link slider above 70% to watch EDT fall for the "news-management trap" while CDT stays immune!') +
                '</div>' +
              '</div>' +
            '</div>';
        }
      } else {
        var g = state.game;
        var sol = solve2x2Game(g);
        var pureText = sol.pureNash.length > 0
          ? sol.pureNash.map(function (e) { return e.label; }).join(' and ')
          : 'None (requires randomization!)';
        var mixedText = sol.mixed
          ? 'Row plays ' + g.rows[0] + ' <strong>' + fmt(sol.mixed.p * 100, 1) + '%</strong>, Col plays ' + g.cols[0] + ' <strong>' + fmt(sol.mixed.q * 100, 1) + '%</strong> (Expected payoffs: ' + fmt(sol.mixed.eu1, 2) + ', ' + fmt(sol.mixed.eu2, 2) + ')'
          : 'No strictly interior mixed equilibrium (pure strategies dominate or sit on boundary).';

        function cellHtml(r, c) {
          var p1 = g.payoffs[r][c][0], p2 = g.payoffs[r][c][1];
          var br = sol.brMap[r][c];
          var isNash = br.p1 && br.p2;
          return '<td class="game-cell ' + (isNash ? 'nash-cell' : '') + '">' +
            '<div class="payoff-pair">' +
              '<input type="number" class="payoff-input" data-cell="' + r + ',' + c + ',0" value="' + p1 + '" style="color:var(--prob-text);' + (br.p1 ? 'border-color:var(--prob);border-width:2px;' : '') + '" aria-label="Row payoff">' +
              '<span>,</span>' +
              '<input type="number" class="payoff-input" data-cell="' + r + ',' + c + ',1" value="' + p2 + '" style="color:var(--decision-text);' + (br.p2 ? 'border-color:var(--decision);border-width:2px;' : '') + '" aria-label="Col payoff">' +
            '</div>' +
            '<div>' +
              (isNash ? '<span class="br-tag badge-good">★ PURE NASH</span>' : (br.p1 ? '<span class="br-tag badge-prob">Row BR</span> ' : '') + (br.p2 ? '<span class="br-tag badge-decision">Col BR</span>' : '')) +
            '</div>' +
          '</td>';
        }

        bodyHtml =
          '<div class="btn-row" style="margin-bottom:14px;">' +
            Object.keys(GAME_PRESETS).map(function (k) {
              return '<button class="btn btn-sm ' + (state.gamePreset === k ? 'active-pill' : '') + '" data-game-preset="' + k + '">' + GAME_PRESETS[k].name + '</button>';
            }).join('') +
          '</div>' +

          '<div class="lab-grid-2" style="grid-template-columns: 1.25fr 0.95fr;">' +
            '<div>' +
              '<div class="viz-box">' +
                '<div class="viz-title"><span>2×2 Payoff Matrix (Edit any number live!)</span><span><span style="color:var(--prob-text);">Blue = Row</span> • <span style="color:var(--decision-text);">Amber = Col</span></span></div>' +
                '<table class="game-matrix-table">' +
                  '<thead><tr><th>Row \\ Col</th><th>' + g.cols[0] + '</th><th>' + g.cols[1] + '</th></tr></thead>' +
                  '<tbody>' +
                    '<tr><th>' + g.rows[0] + '</th>' + cellHtml(0, 0) + cellHtml(0, 1) + '</tr>' +
                    '<tr><th>' + g.rows[1] + '</th>' + cellHtml(1, 0) + cellHtml(1, 1) + '</tr>' +
                  '</tbody>' +
                '</table>' +
              '</div>' +

              '<div class="kpi-strip">' +
                '<div class="kpi-card"><div class="kpi-label">Row Dominance</div><div style="font-size:0.84rem;font-weight:700;margin-top:4px;">' + sol.p1Dom + '</div></div>' +
                '<div class="kpi-card"><div class="kpi-label">Col Dominance</div><div style="font-size:0.84rem;font-weight:700;margin-top:4px;">' + sol.p2Dom + '</div></div>' +
              '</div>' +

              '<div class="insight-box good">' +
                '<strong>Pure Nash Equilibria:</strong> ' + pureText + '<br>' +
                '<strong>Mixed-Strategy Nash (Indifference Method):</strong> ' + mixedText + '<br>' +
                (GAME_PRESETS[state.gamePreset] ? '<span style="display:block;margin-top:6px;color:var(--text-muted);">' + GAME_PRESETS[state.gamePreset].note + '</span>' : '') +
              '</div>' +
            '</div>' +

            '<div class="viz-box">' +
              '<div class="viz-title"><span>Best-Response Intersection Plot</span></div>' +
              buildBestResponseSvg(g, sol) +
              '<div class="legend-row">' +
                '<span class="legend-item"><span class="legend-swatch" style="background:var(--good);"></span>Pure Nash</span>' +
                '<span class="legend-item"><span class="legend-swatch" style="background:var(--synthesis);"></span>Mixed Nash</span>' +
              '</div>' +
            '</div>' +
          '</div>';
      }

      container.innerHTML =
        '<div class="lab-header">' +
          '<div>' +
            '<span class="badge badge-decision">Lab 8 • Decision Theory (Ch 13)</span>' +
            '<h2>Newcomb\'s Problem (EDT vs. CDT) &amp; 2×2 Game Theory Matrix Lab</h2>' +
            '<p>Explore the sharpest intersection of Causal Inference and Decision Theory (EDT vs. CDT), then solve classic 2×2 strategic games for dominance and Pure &amp; Mixed Nash Equilibria.</p>' +
          '</div>' +
        '</div>' +

        '<div class="lab-subtabs">' +
          '<button class="lab-subtab ' + (state.submode === 'newcomb' ? 'active' : '') + '" data-lab8-sub="newcomb">A. EDT vs. CDT (Newcomb &amp; Lesion)</button>' +
          '<button class="lab-subtab ' + (state.submode === 'game' ? 'active' : '') + '" data-lab8-sub="game">B. 2×2 Game Theory &amp; Nash Solver</button>' +
        '</div>' +
        bodyHtml;

      container.querySelectorAll('[data-lab8-sub]').forEach(function (b) {
        b.addEventListener('click', function () { state.submode = b.getAttribute('data-lab8-sub'); render(); });
      });

      if (state.submode === 'newcomb') {
        container.querySelectorAll('[data-p-type]').forEach(function (b) {
          b.addEventListener('click', function () { state.paradoxType = b.getAttribute('data-p-type'); render(); });
        });
        if (state.paradoxType === 'newcomb') {
          container.querySelector('#nc-acc').addEventListener('input', function (e) { state.omegaAcc = parseFloat(e.target.value); render(); });
          container.querySelector('#nc-prior').addEventListener('input', function (e) { state.priorFull = parseInt(e.target.value, 10); render(); });
        } else {
          container.querySelector('#sl-base').addEventListener('input', function (e) { state.lesionBase = parseInt(e.target.value, 10); render(); });
          container.querySelector('#sl-link').addEventListener('input', function (e) { state.geneLink = parseInt(e.target.value, 10); render(); });
          container.querySelector('#sl-joy').addEventListener('input', function (e) { state.smokeJoy = parseInt(e.target.value, 10); render(); });
        }
      } else {
        container.querySelectorAll('[data-game-preset]').forEach(function (b) {
          b.addEventListener('click', function () {
            var k = b.getAttribute('data-game-preset');
            state.gamePreset = k;
            state.game = JSON.parse(JSON.stringify(GAME_PRESETS[k]));
            render();
          });
        });
        container.querySelectorAll('[data-cell]').forEach(function (inp) {
          inp.addEventListener('change', function (e) {
            var parts = inp.getAttribute('data-cell').split(',').map(Number);
            var val = parseFloat(e.target.value);
            if (!isNaN(val)) {
              state.game.payoffs[parts[0]][parts[1]][parts[2]] = val;
              state.gamePreset = 'custom';
              render();
            }
          });
        });
      }
    }

    render();
  }

  window.DECISION_LABS = {
    utilityVoi: mountUtilityVoiLab,
    banditKelly: mountBanditKellyLab,
    newcombGames: mountNewcombGamesLab,
    _math: { crraU: crraU, crraInv: crraInv, solve2x2Game: solve2x2Game }
  };
})();
