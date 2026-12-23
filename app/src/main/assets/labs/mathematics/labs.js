/* ==========================================================================
   Complete Mathematics Atlas for Ryan — 6 Interactive Visual Math Labs
   Pure Canvas / DOM, zero dependencies, 100% file:// & offline compatible.
   ========================================================================== */

(function () {
  "use strict";

  let activeCleanup = null;
  let activeLabId = null;
  let activeContainer = null;

  function registerCleanup(fn) {
    activeCleanup = fn;
  }

  function cleanupCurrent() {
    if (typeof activeCleanup === "function") {
      try {
        activeCleanup();
      } catch (_err) {
        // Ignore cleanup errors
      }
      activeCleanup = null;
    }
  }

  function getPalette() {
    const cs = getComputedStyle(document.documentElement);
    const get = function (name, fallback) {
      const v = cs.getPropertyValue(name);
      return v ? v.trim() : fallback;
    };
    return {
      bg: get("--surface", "#ffffff"),
      bgSubtle: get("--bg", "#f7f4ee"),
      border: get("--border", "#e5dfd3"),
      borderStrong: get("--border-strong", "#d3cab9"),
      ink: get("--ink", "#1e242c"),
      inkSec: get("--ink-secondary", "#4e5968"),
      inkMuted: get("--ink-muted", "#768192"),
      blue: get("--pillar-foundations", "#2563eb"),
      teal: get("--pillar-geometry", "#0f766e"),
      orange: get("--pillar-analysis", "#c2410c"),
      purple: get("--pillar-logic", "#6d28d9"),
      success: get("--success", "#15803d"),
      danger: get("--danger", "#b91c1c"),
    };
  }

  function setupCanvas(canvas, cssW, cssH) {
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = Math.round(cssW * dpr);
    canvas.height = Math.round(cssH * dpr);
    canvas.style.width = "100%";
    canvas.style.maxWidth = cssW + "px";
    canvas.style.aspectRatio = cssW + " / " + cssH;
    const ctx = canvas.getContext("2d");
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    return ctx;
  }

  function fmt(num, digits) {
    if (!Number.isFinite(num)) return "undefined";
    const d = typeof digits === "number" ? digits : 3;
    const rounded = Math.abs(num) < 1e-10 ? 0 : num;
    return Number(rounded.toFixed(d)).toString();
  }

  function drawArrow(ctx, x1, y1, x2, y2, color, width) {
    const dx = x2 - x1;
    const dy = y2 - y1;
    const len = Math.hypot(dx, dy);
    if (len < 1e-3) return;
    const headLen = Math.min(11, Math.max(6, len * 0.25));
    const angle = Math.atan2(dy, dx);

    ctx.save();
    ctx.strokeStyle = color;
    ctx.fillStyle = color;
    ctx.lineWidth = width || 2.5;
    ctx.lineCap = "round";
    ctx.beginPath();
    ctx.moveTo(x1, y1);
    ctx.lineTo(x2, y2);
    ctx.stroke();

    ctx.beginPath();
    ctx.moveTo(x2, y2);
    ctx.lineTo(x2 - headLen * Math.cos(angle - Math.PI / 6), y2 - headLen * Math.sin(angle - Math.PI / 6));
    ctx.lineTo(x2 - headLen * Math.cos(angle + Math.PI / 6), y2 - headLen * Math.sin(angle + Math.PI / 6));
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }

  /* ========================================================================
     LAB 1: Prime Sieve & Modular Clock Lab (Vol 01 & Vol 09)
     ======================================================================== */

  function posMod(n, m) {
    return ((n % m) + m) % m;
  }

  function extGcd(a, b) {
    let oldR = Math.abs(a), r = Math.abs(b);
    let oldS = a < 0 ? -1 : 1, s = 0;
    let oldT = 0, t = b < 0 ? -1 : 1;
    while (r !== 0) {
      const q = Math.floor(oldR / r);
      const tmpR = oldR - q * r; oldR = r; r = tmpR;
      const tmpS = oldS - q * s; oldS = s; s = tmpS;
      const tmpT = oldT - q * t; oldT = t; t = tmpT;
    }
    return { g: oldR, x: oldS, y: oldT };
  }

  function modInverse(a, m) {
    if (m <= 1) return null;
    const aNorm = posMod(a, m);
    const res = extGcd(aNorm, m);
    if (res.g !== 1) return null;
    return posMod(res.x, m);
  }

  function modPow(base, exp, m) {
    if (m === 1) return 0;
    if (exp < 0) return null;
    let result = 1n;
    let b = BigInt(posMod(base, m));
    let e = BigInt(exp);
    const mod = BigInt(m);
    while (e > 0n) {
      if (e & 1n) result = (result * b) % mod;
      b = (b * b) % mod;
      e >>= 1n;
    }
    return Number(result);
  }

  function primeFactorize(n) {
    const factors = [];
    let rem = n;
    for (let d = 2; d * d <= rem; d++) {
      let count = 0;
      while (rem % d === 0) {
        rem = Math.floor(rem / d);
        count++;
      }
      if (count > 0) factors.push({ p: d, e: count });
    }
    if (rem > 1) factors.push({ p: rem, e: 1 });
    return factors;
  }

  function mountLab1(container) {
    container.innerHTML =
      '<div class="lab-card">' +
        '<div class="lab-card-header">' +
          '<div><h2>Lab 1: Prime Sieve &amp; Modular Clock Lab</h2>' +
          '<p class="section-sub">Explore wrap-around clock arithmetic, modular inverses, and how primes emerge from the Sieve of Eratosthenes.</p></div>' +
          '<span class="pillar-tag foundations">Vol 01 · Vol 09</span>' +
        "</div>" +
        '<div class="lab-insight"><strong>What to notice:</strong> When <em>m</em> is prime (like 7, 11, or 13), every non-zero number on the clock has a multiplicative inverse—making the clock a <em>finite field</em>! In the Sieve of Eratosthenes up to 100, once you cross out multiples of 2, 3, 5, and 7 (all primes &le; &radic;100 = 10), every single number left standing is guaranteed prime.</div>' +
        '<div class="lab-grid-equal">' +
          '<div class="lab-panel">' +
            '<h3>Modular Clock Arithmetic</h3>' +
            '<div class="lab-canvas-wrap" style="margin-bottom:0.85rem"><canvas id="lab1ClockCanvas" class="lab-canvas"></canvas></div>' +
            '<div class="control-group"><label><span>Modulus m</span><span id="lab1MVal">12</span></label><input type="range" id="lab1M" min="2" max="24" step="1" value="12"/></div>' +
            '<div class="control-row">' +
              '<div class="control-group" style="flex:1"><label><span>a</span></label><input type="number" id="lab1A" min="-500" max="500" value="7"/></div>' +
              '<div class="control-group" style="width:92px"><label><span>Op</span></label><select id="lab1Op"><option value="+">+</option><option value="-">&minus;</option><option value="*">&times;</option><option value="^">a^b</option></select></div>' +
              '<div class="control-group" style="flex:1"><label><span>b</span></label><input type="number" id="lab1B" min="0" max="500" value="8"/></div>' +
            "</div>" +
            '<div class="control-group"><label><span>Clock Pattern Overlay</span></label>' +
              '<select id="lab1Overlay">' +
                '<option value="step">Highlight Operation (a &rarr; result)</option>' +
                '<option value="times">Times-Table Web: k &rarr; (a &middot; k) mod m</option>' +
                '<option value="powers">Power Orbit: 1, a, a&sup2;, a&sup3;, &hellip; mod m</option>' +
              "</select>" +
            "</div>" +
            '<div class="stat-grid">' +
              '<div class="stat-box"><div class="stat-label">Result</div><div class="stat-val" id="lab1Res">—</div></div>' +
              '<div class="stat-box"><div class="stat-label">gcd(a, m)</div><div class="stat-val" id="lab1Gcd">—</div></div>' +
              '<div class="stat-box"><div class="stat-label">Inverse a&supmin;&sup1; mod m</div><div class="stat-val" id="lab1Inv">—</div></div>' +
            "</div>" +
          "</div>" +
          '<div class="lab-panel">' +
            '<h3>Sieve of Eratosthenes (1–100) &amp; Factorizer</h3>' +
            '<div class="btn-row">' +
              '<button class="btn btn-primary small" id="lab1SieveStep" type="button">Step Next Prime</button>' +
              '<button class="btn btn-secondary small" id="lab1SieveAll" type="button">Finish Sieve</button>' +
              '<button class="btn btn-ghost small" id="lab1SieveReset" type="button">Reset</button>' +
            "</div>" +
            '<div id="lab1SieveStatus" style="font-size:0.84rem;color:var(--ink-secondary);margin-bottom:0.4rem">Ready: click "Step Next Prime" to cross out multiples starting at p = 2.</div>' +
            '<div class="sieve-grid" id="lab1SieveGrid"></div>' +
            '<div style="margin-top:1rem;padding-top:0.85rem;border-top:1px solid var(--border)">' +
              '<div class="control-group"><label><span>Prime Factorizer (2 to 10,000,000)</span></label>' +
              '<input type="number" id="lab1FactInput" min="1" max="10000000" value="360"/></div>' +
              '<div class="stat-grid">' +
                '<div class="stat-box"><div class="stat-label">Factorization</div><div class="stat-val" id="lab1FactOut">—</div></div>' +
                '<div class="stat-box"><div class="stat-label">Divisors &tau;(n)</div><div class="stat-val" id="lab1DivCount">—</div></div>' +
              "</div>" +
            "</div>" +
          "</div>" +
        "</div>" +
      "</div>";

    const canvas = document.getElementById("lab1ClockCanvas");
    const mSlider = document.getElementById("lab1M");
    const mVal = document.getElementById("lab1MVal");
    const aInp = document.getElementById("lab1A");
    const bInp = document.getElementById("lab1B");
    const opSel = document.getElementById("lab1Op");
    const overlaySel = document.getElementById("lab1Overlay");

    const sievePrimes = [2, 3, 5, 7];
    let sieveIdx = 0; // how many primes in sievePrimes have been applied
    let sieveComplete = false;

    function drawClock() {
      const ctx = setupCanvas(canvas, 440, 340);
      const p = getPalette();
      const m = Math.max(2, Math.min(24, parseInt(mSlider.value, 10) || 12));
      const a = parseInt(aInp.value, 10) || 0;
      const b = parseInt(bInp.value, 10) || 0;
      const op = opSel.value;
      const overlay = overlaySel.value;
      mVal.textContent = String(m);

      let result = 0;
      let exprStr = "";
      if (op === "+") {
        result = posMod(a + b, m);
        exprStr = "(" + a + " + " + b + ") ≡ " + result + " (mod " + m + ")";
      } else if (op === "-") {
        result = posMod(a - b, m);
        exprStr = "(" + a + " − " + b + ") ≡ " + result + " (mod " + m + ")";
      } else if (op === "*") {
        result = posMod(a * b, m);
        exprStr = "(" + a + " × " + b + ") ≡ " + result + " (mod " + m + ")";
      } else {
        const expSafe = Math.max(0, b);
        result = modPow(a, expSafe, m);
        exprStr = a + "^" + expSafe + " ≡ " + result + " (mod " + m + ")";
      }

      const aMod = posMod(a, m);
      const g = extGcd(aMod, m).g;
      const inv = modInverse(a, m);

      document.getElementById("lab1Res").textContent = exprStr;
      document.getElementById("lab1Gcd").textContent = String(g);
      document.getElementById("lab1Inv").textContent =
        inv !== null ? inv + " (" + aMod + "×" + inv + "≡1)" : "None (gcd ≠ 1)";

      ctx.fillStyle = p.bg;
      ctx.fillRect(0, 0, 440, 340);

      const cx = 220, cy = 172, R = 122;

      // Clock ring
      ctx.beginPath();
      ctx.arc(cx, cy, R, 0, Math.PI * 2);
      ctx.strokeStyle = p.borderStrong;
      ctx.lineWidth = 2;
      ctx.stroke();

      function pt(k, radius) {
        const ang = -Math.PI / 2 + (2 * Math.PI * k) / m;
        return { x: cx + radius * Math.cos(ang), y: cy + radius * Math.sin(ang), ang: ang };
      }

      // Overlay chords
      if (overlay === "times") {
        ctx.strokeStyle = p.purple;
        ctx.globalAlpha = 0.5;
        ctx.lineWidth = 1.6;
        for (let k = 0; k < m; k++) {
          const target = posMod(a * k, m);
          const p1 = pt(k, R - 6);
          const p2 = pt(target, R - 6);
          ctx.beginPath();
          ctx.moveTo(p1.x, p1.y);
          ctx.lineTo(p2.x, p2.y);
          ctx.stroke();
        }
        ctx.globalAlpha = 1;
      } else if (overlay === "powers") {
        const seen = new Set();
        let cur = 1 % m;
        const seq = [cur];
        seen.add(cur);
        for (let step = 0; step < m + 2; step++) {
          const nxt = posMod(cur * aMod, m);
          seq.push(nxt);
          if (seen.has(nxt)) break;
          seen.add(nxt);
          cur = nxt;
        }
        for (let s = 0; s < seq.length - 1; s++) {
          const p1 = pt(seq[s], R - 10);
          const p2 = pt(seq[s + 1], R - 10);
          drawArrow(ctx, p1.x, p1.y, p2.x, p2.y, p.teal, 2);
        }
      } else {
        // Highlight arrow from a mod m to result
        const p1 = pt(aMod, R - 12);
        const p2 = pt(result, R - 12);
        if (aMod !== result) {
          drawArrow(ctx, p1.x, p1.y, p2.x, p2.y, p.orange, 2.8);
        }
      }

      // Clock nodes & numbers
      ctx.font = "600 12px monospace";
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      for (let k = 0; k < m; k++) {
        const dot = pt(k, R);
        const lbl = pt(k, R + 22);
        const isRes = k === result;
        const isA = k === aMod;

        ctx.beginPath();
        ctx.arc(dot.x, dot.y, isRes ? 8 : isA ? 6.5 : 4.5, 0, Math.PI * 2);
        ctx.fillStyle = isRes ? p.orange : isA ? p.blue : p.borderStrong;
        ctx.fill();
        if (isRes || isA) {
          ctx.strokeStyle = p.bg;
          ctx.lineWidth = 2;
          ctx.stroke();
        }

        ctx.fillStyle = isRes ? p.orange : isA ? p.blue : p.ink;
        ctx.fillText(String(k), lbl.x, lbl.y);
      }

      // Center caption
      ctx.fillStyle = p.inkMuted;
      ctx.font = "600 12px sans-serif";
      ctx.fillText("mod " + m, cx, cy - 8);
      ctx.fillStyle = p.ink;
      ctx.font = "700 18px monospace";
      ctx.fillText("= " + result, cx, cy + 14);
    }

    function renderSieve() {
      const grid = document.getElementById("lab1SieveGrid");
      const status = document.getElementById("lab1SieveStatus");
      const crossed = new Set();
      const confirmedPrimes = new Set();
      const activePrime = sieveIdx > 0 && !sieveComplete ? sievePrimes[sieveIdx - 1] : null;

      for (let idx = 0; idx < sieveIdx; idx++) {
        const prime = sievePrimes[idx];
        confirmedPrimes.add(prime);
        for (let mult = prime * 2; mult <= 100; mult += prime) {
          crossed.add(mult);
        }
      }

      if (sieveComplete) {
        for (let n = 2; n <= 100; n++) {
          if (!crossed.has(n)) confirmedPrimes.add(n);
        }
      }

      let html = "";
      for (let n = 1; n <= 100; n++) {
        let cls = "sieve-cell";
        if (n === 1) cls += " unit";
        else if (n === activePrime) cls += " active-prime";
        else if (confirmedPrimes.has(n)) cls += " prime";
        else if (crossed.has(n)) cls += " crossed";
        html += '<div class="' + cls + '">' + n + "</div>";
      }
      grid.innerHTML = html;

      if (sieveIdx === 0 && !sieveComplete) {
        status.textContent = "Ready: 1 is crossed out (not prime). Click 'Step Next Prime' to sieve by p = 2.";
      } else if (!sieveComplete) {
        const curP = sievePrimes[sieveIdx - 1];
        status.textContent =
          "Sieving by p = " + curP + ": crossed out all multiples of " + curP + " (starting from " + (curP * curP) + " for new composites). " +
          (sieveIdx < sievePrimes.length ? "Next prime ≤ √100 is " + sievePrimes[sieveIdx] + "." : "All primes ≤ √100 done — click once more to certify all remaining primes!");
      } else {
        status.textContent = "Complete! Exactly " + confirmedPrimes.size + " primes found from 1 to 100.";
      }
    }

    function updateFactorizer() {
      const inp = document.getElementById("lab1FactInput");
      const out = document.getElementById("lab1FactOut");
      const divOut = document.getElementById("lab1DivCount");
      const raw = Number(inp.value);
      if (!Number.isInteger(raw) || raw < 1 || raw > 10000000) {
        out.textContent = "Enter integer 1..10,000,000";
        divOut.textContent = "—";
        return;
      }
      if (raw === 1) {
        out.textContent = "1 (unit: neither prime nor composite)";
        divOut.textContent = "1";
        return;
      }
      const facs = primeFactorize(raw);
      const isPrime = facs.length === 1 && facs[0].e === 1;
      const expr = facs.map(function (f) { return f.e > 1 ? f.p + "^" + f.e : String(f.p); }).join(" × ");
      const tau = facs.reduce(function (acc, f) { return acc * (f.e + 1); }, 1);
      out.textContent = isPrime ? raw + " (Prime!)" : expr;
      divOut.textContent = String(tau);
    }

    [mSlider, aInp, bInp, opSel, overlaySel].forEach(function (el) {
      el.addEventListener("input", drawClock);
      el.addEventListener("change", drawClock);
    });

    document.getElementById("lab1SieveStep").addEventListener("click", function () {
      if (sieveIdx < sievePrimes.length) {
        sieveIdx++;
      } else {
        sieveComplete = true;
      }
      renderSieve();
    });
    document.getElementById("lab1SieveAll").addEventListener("click", function () {
      sieveIdx = sievePrimes.length;
      sieveComplete = true;
      renderSieve();
    });
    document.getElementById("lab1SieveReset").addEventListener("click", function () {
      sieveIdx = 0;
      sieveComplete = false;
      renderSieve();
    });

    document.getElementById("lab1FactInput").addEventListener("input", updateFactorizer);

    drawClock();
    renderSieve();
    updateFactorizer();

    registerCleanup(function () {});
  }

  /* ========================================================================
     LAB 2: Function, Derivative & Integral Lab (Vol 02 & Vol 05)
     ======================================================================== */

  const CALC_FUNCS = {
    x2: {
      label: "f(x) = x²",
      f: function (x) { return x * x; },
      df: function (x) { return 2 * x; },
      F: function (x) { return (x * x * x) / 3; },
      xMin: -3.5, xMax: 3.5, yMin: -2, yMax: 10,
      defX0: 1.2, defA: -1, defB: 2,
    },
    sin: {
      label: "f(x) = sin(x)",
      f: function (x) { return Math.sin(x); },
      df: function (x) { return Math.cos(x); },
      F: function (x) { return -Math.cos(x); },
      xMin: -6.5, xMax: 6.5, yMin: -1.8, yMax: 1.8,
      defX0: 0.8, defA: 0, defB: 3.14,
    },
    cubic: {
      label: "f(x) = x³ − 3x",
      f: function (x) { return x * x * x - 3 * x; },
      df: function (x) { return 3 * x * x - 3; },
      F: function (x) { return (x * x * x * x) / 4 - 1.5 * x * x; },
      xMin: -2.8, xMax: 2.8, yMin: -4.5, yMax: 4.5,
      defX0: 0.7, defA: -1.5, defB: 1.8,
    },
    exp: {
      label: "f(x) = eˣ",
      f: function (x) { return Math.exp(x); },
      df: function (x) { return Math.exp(x); },
      F: function (x) { return Math.exp(x); },
      xMin: -3.0, xMax: 2.4, yMin: -1, yMax: 11,
      defX0: 0.8, defA: -1, defB: 1.5,
    },
    lorentz: {
      label: "f(x) = 4 / (1 + x²)",
      f: function (x) { return 4 / (1 + x * x); },
      df: function (x) { return (-8 * x) / Math.pow(1 + x * x, 2); },
      F: function (x) { return 4 * Math.atan(x); },
      xMin: -4.5, xMax: 4.5, yMin: -1, yMax: 5,
      defX0: 1.0, defA: -2, defB: 2,
    },
    cosline: {
      label: "f(x) = cos(x) + 0.4x",
      f: function (x) { return Math.cos(x) + 0.4 * x; },
      df: function (x) { return -Math.sin(x) + 0.4; },
      F: function (x) { return Math.sin(x) + 0.2 * x * x; },
      xMin: -5, xMax: 5, yMin: -3.2, yMax: 3.2,
      defX0: 1.2, defA: -2, defB: 2.5,
    },
  };

  function mountLab2(container) {
    container.innerHTML =
      '<div class="lab-card">' +
        '<div class="lab-card-header">' +
          '<div><h2>Lab 2: Function, Derivative &amp; Integral Lab</h2>' +
          '<p class="section-sub">Drag the orange point directly on the curve to feel instantaneous slope, and increase rectangle count <em>n</em> to watch Riemann sums converge to the exact integral.</p></div>' +
          '<span class="pillar-tag analysis">Vol 02 · Vol 05</span>' +
        "</div>" +
        '<div class="lab-insight"><strong>What to notice:</strong> Where the curve hits a peak or valley, the tangent slope <em>f\'(x₀)</em> passes smoothly through 0. Try <em>f(x) = eˣ</em>: notice that its height <em>f(x₀)</em> and its slope <em>f\'(x₀)</em> are always identical!</div>' +
        '<div class="lab-grid-2">' +
          '<div>' +
            '<div class="lab-canvas-wrap"><canvas id="lab2Canvas" class="lab-canvas"></canvas></div>' +
            '<div class="stat-grid">' +
              '<div class="stat-box"><div class="stat-label">Point (x₀, f(x₀))</div><div class="stat-val" id="lab2Pt">—</div></div>' +
              '<div class="stat-box"><div class="stat-label">Tangent Slope f\'(x₀)</div><div class="stat-val" id="lab2Slope">—</div></div>' +
              '<div class="stat-box"><div class="stat-label">Riemann Sum Sₙ</div><div class="stat-val" id="lab2Riemann">—</div></div>' +
              '<div class="stat-box"><div class="stat-label">Exact Integral &int;</div><div class="stat-val" id="lab2Exact">—</div></div>' +
              '<div class="stat-box"><div class="stat-label">Error |Sₙ &minus; Exact|</div><div class="stat-val" id="lab2Err">—</div></div>' +
            "</div>" +
          "</div>" +
          '<div class="lab-panel">' +
            '<h3>Controls</h3>' +
            '<div class="control-group"><label><span>Function</span></label>' +
              '<select id="lab2Func">' +
                Object.keys(CALC_FUNCS).map(function (k) { return '<option value="' + k + '">' + CALC_FUNCS[k].label + "</option>"; }).join("") +
              "</select>" +
            "</div>" +
            '<div class="control-group"><label><span>Tangent Point x₀ (or drag on graph)</span><span id="lab2X0Val">1.20</span></label><input type="range" id="lab2X0" min="-3.5" max="3.5" step="0.05" value="1.2"/></div>' +
            '<div class="control-group"><label><input type="checkbox" id="lab2ShowDeriv" style="width:auto;margin-right:0.4rem"/> Overlay derivative curve y = f\'(x)</label></div>' +
            '<hr style="border:none;border-top:1px solid var(--border);margin:0.85rem 0"/>' +
            '<div class="control-group"><label><input type="checkbox" id="lab2ShowRiemann" checked style="width:auto;margin-right:0.4rem"/> Show Riemann Sum Integral</label></div>' +
            '<div class="control-group"><label><span>Lower Bound a</span><span id="lab2AVal">-1.0</span></label><input type="range" id="lab2A" min="-3.5" max="3.5" step="0.1" value="-1"/></div>' +
            '<div class="control-group"><label><span>Upper Bound b</span><span id="lab2BVal">2.0</span></label><input type="range" id="lab2B" min="-3.5" max="3.5" step="0.1" value="2"/></div>' +
            '<div class="control-group"><label><span>Rectangles n</span><span id="lab2NVal">12</span></label><input type="range" id="lab2N" min="1" max="100" step="1" value="12"/></div>' +
            '<div class="control-group"><label><span>Approximation Rule</span></label>' +
              '<select id="lab2Rule">' +
                '<option value="midpoint">Midpoint Rule (fast convergence)</option>' +
                '<option value="left">Left Endpoint</option>' +
                '<option value="right">Right Endpoint</option>' +
                '<option value="trapezoid">Trapezoidal Rule</option>' +
              "</select>" +
            "</div>" +
          "</div>" +
        "</div>" +
      "</div>";

    const canvas = document.getElementById("lab2Canvas");
    const funcSel = document.getElementById("lab2Func");
    const x0Slider = document.getElementById("lab2X0");
    const aSlider = document.getElementById("lab2A");
    const bSlider = document.getElementById("lab2B");
    const nSlider = document.getElementById("lab2N");
    const ruleSel = document.getElementById("lab2Rule");
    const showDerivCb = document.getElementById("lab2ShowDeriv");
    const showRiemannCb = document.getElementById("lab2ShowRiemann");

    const W = 620, H = 410, PAD = 42;
    let dragging = false;

    function syncRangesToFunc() {
      const fn = CALC_FUNCS[funcSel.value];
      [x0Slider, aSlider, bSlider].forEach(function (sl) {
        sl.min = String(fn.xMin);
        sl.max = String(fn.xMax);
      });
      x0Slider.value = String(fn.defX0);
      aSlider.value = String(fn.defA);
      bSlider.value = String(fn.defB);
    }

    function draw() {
      const ctx = setupCanvas(canvas, W, H);
      const p = getPalette();
      const fn = CALC_FUNCS[funcSel.value];
      const x0 = parseFloat(x0Slider.value);
      const a = parseFloat(aSlider.value);
      const b = parseFloat(bSlider.value);
      const n = Math.max(1, parseInt(nSlider.value, 10) || 12);
      const rule = ruleSel.value;

      document.getElementById("lab2X0Val").textContent = x0.toFixed(2);
      document.getElementById("lab2AVal").textContent = a.toFixed(1);
      document.getElementById("lab2BVal").textContent = b.toFixed(1);
      document.getElementById("lab2NVal").textContent = String(n);

      const xToPx = function (x) { return PAD + ((x - fn.xMin) / (fn.xMax - fn.xMin)) * (W - 2 * PAD); };
      const yToPx = function (y) { return H - PAD - ((y - fn.yMin) / (fn.yMax - fn.yMin)) * (H - 2 * PAD); };

      ctx.fillStyle = p.bg;
      ctx.fillRect(0, 0, W, H);

      // Grid lines
      ctx.strokeStyle = p.border;
      ctx.lineWidth = 1;
      for (let gx = Math.ceil(fn.xMin); gx <= Math.floor(fn.xMax); gx++) {
        const px = xToPx(gx);
        ctx.beginPath(); ctx.moveTo(px, PAD); ctx.lineTo(px, H - PAD); ctx.stroke();
      }
      const yStep = fn.yMax - fn.yMin > 8 ? 2 : 1;
      for (let gy = Math.ceil(fn.yMin / yStep) * yStep; gy <= fn.yMax; gy += yStep) {
        const py = yToPx(gy);
        ctx.beginPath(); ctx.moveTo(PAD, py); ctx.lineTo(W - PAD, py); ctx.stroke();
      }

      // Axes
      const x0Px = xToPx(0);
      const y0Px = yToPx(0);
      ctx.strokeStyle = p.borderStrong;
      ctx.lineWidth = 1.8;
      if (fn.xMin <= 0 && fn.xMax >= 0) {
        ctx.beginPath(); ctx.moveTo(x0Px, PAD); ctx.lineTo(x0Px, H - PAD); ctx.stroke();
      }
      if (fn.yMin <= 0 && fn.yMax >= 0) {
        ctx.beginPath(); ctx.moveTo(PAD, y0Px); ctx.lineTo(W - PAD, y0Px); ctx.stroke();
      }

      // Compute Riemann sum (works cleanly even when a > b or a === b)
      const dx = (b - a) / n;
      let riemannSum = 0;
      const exactIntegral = fn.F(b) - fn.F(a);

      ctx.save();
      ctx.beginPath();
      ctx.rect(PAD, PAD, W - 2 * PAD, H - 2 * PAD);
      ctx.clip();

      if (showRiemannCb.checked && Math.abs(b - a) > 1e-9) {
        for (let i = 0; i < n; i++) {
          const xl = a + i * dx;
          const xr = xl + dx;
          const pxl = xToPx(xl);
          const pxr = xToPx(xr);

          if (rule === "trapezoid") {
            const yl = fn.f(xl);
            const yr = fn.f(xr);
            const area = 0.5 * (yl + yr) * dx;
            riemannSum += area;
            ctx.beginPath();
            ctx.moveTo(pxl, y0Px);
            ctx.lineTo(pxl, yToPx(yl));
            ctx.lineTo(pxr, yToPx(yr));
            ctx.lineTo(pxr, y0Px);
            ctx.closePath();
            ctx.fillStyle = area >= 0 ? "rgba(15, 118, 110, 0.24)" : "rgba(194, 65, 12, 0.24)";
            ctx.fill();
            ctx.strokeStyle = area >= 0 ? p.teal : p.orange;
            ctx.lineWidth = n > 45 ? 0.5 : 1.1;
            ctx.stroke();
          } else {
            const sampleX = rule === "left" ? xl : rule === "right" ? xr : xl + 0.5 * dx;
            const yVal = fn.f(sampleX);
            const area = yVal * dx;
            riemannSum += area;
            const py = yToPx(yVal);
            const rx = Math.min(pxl, pxr);
            const rw = Math.abs(pxr - pxl);
            const ry = Math.min(y0Px, py);
            const rh = Math.abs(y0Px - py);
            ctx.fillStyle = area >= 0 ? "rgba(15, 118, 110, 0.24)" : "rgba(194, 65, 12, 0.24)";
            ctx.fillRect(rx, ry, rw, rh);
            ctx.strokeStyle = area >= 0 ? p.teal : p.orange;
            ctx.lineWidth = n > 45 ? 0.5 : 1.1;
            ctx.strokeRect(rx, ry, rw, rh);
          }
        }
      } else if (Math.abs(b - a) > 1e-9) {
        for (let i = 0; i < n; i++) {
          const xl = a + i * dx;
          const xr = xl + dx;
          if (rule === "trapezoid") riemannSum += 0.5 * (fn.f(xl) + fn.f(xr)) * dx;
          else {
            const sx = rule === "left" ? xl : rule === "right" ? xr : xl + 0.5 * dx;
            riemannSum += fn.f(sx) * dx;
          }
        }
      }

      // Optional derivative curve f'(x)
      if (showDerivCb.checked) {
        ctx.beginPath();
        ctx.setLineDash([6, 4]);
        ctx.strokeStyle = p.purple;
        ctx.lineWidth = 2;
        for (let s = 0; s <= 240; s++) {
          const x = fn.xMin + (s / 240) * (fn.xMax - fn.xMin);
          const px = xToPx(x);
          const py = yToPx(fn.df(x));
          if (s === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
        }
        ctx.stroke();
        ctx.setLineDash([]);
      }

      // Main function curve f(x)
      ctx.beginPath();
      ctx.strokeStyle = p.blue;
      ctx.lineWidth = 3;
      for (let s = 0; s <= 260; s++) {
        const x = fn.xMin + (s / 260) * (fn.xMax - fn.xMin);
        const px = xToPx(x);
        const py = yToPx(fn.f(x));
        if (s === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
      }
      ctx.stroke();

      // Tangent line at x0
      const y0 = fn.f(x0);
      const slope = fn.df(x0);
      const span = (fn.xMax - fn.xMin) * 0.35;
      ctx.beginPath();
      ctx.strokeStyle = p.orange;
      ctx.lineWidth = 2.4;
      ctx.moveTo(xToPx(x0 - span), yToPx(y0 - slope * span));
      ctx.lineTo(xToPx(x0 + span), yToPx(y0 + slope * span));
      ctx.stroke();

      // Point (x0, f(x0))
      const ptX = xToPx(x0);
      const ptY = yToPx(y0);
      ctx.beginPath();
      ctx.arc(ptX, ptY, 7, 0, Math.PI * 2);
      ctx.fillStyle = p.orange;
      ctx.fill();
      ctx.strokeStyle = p.bg;
      ctx.lineWidth = 2.5;
      ctx.stroke();

      ctx.restore();

      // Axis labels
      ctx.fillStyle = p.inkMuted;
      ctx.font = "11px monospace";
      ctx.textAlign = "center";
      for (let gx = Math.ceil(fn.xMin); gx <= Math.floor(fn.xMax); gx++) {
        ctx.fillText(String(gx), xToPx(gx), H - PAD + 16);
      }
      ctx.textAlign = "right";
      ctx.textBaseline = "middle";
      for (let gy = Math.ceil(fn.yMin / yStep) * yStep; gy <= fn.yMax; gy += yStep) {
        ctx.fillText(String(gy), PAD - 8, yToPx(gy));
      }

      document.getElementById("lab2Pt").textContent = "(" + fmt(x0, 2) + ", " + fmt(y0, 3) + ")";
      document.getElementById("lab2Slope").textContent = fmt(slope, 4);
      document.getElementById("lab2Riemann").textContent = fmt(riemannSum, 4);
      document.getElementById("lab2Exact").textContent = fmt(exactIntegral, 4);
      document.getElementById("lab2Err").textContent = fmt(Math.abs(riemannSum - exactIntegral), 5);
    }

    function pointerToX(ev) {
      const rect = canvas.getBoundingClientRect();
      const fn = CALC_FUNCS[funcSel.value];
      const clientX = ev.touches ? ev.touches[0].clientX : ev.clientX;
      const relX = ((clientX - rect.left) / rect.width) * W;
      const frac = (relX - PAD) / (W - 2 * PAD);
      const clamped = Math.max(0, Math.min(1, frac));
      return fn.xMin + clamped * (fn.xMax - fn.xMin);
    }

    canvas.addEventListener("pointerdown", function (ev) {
      dragging = true;
      canvas.setPointerCapture && canvas.setPointerCapture(ev.pointerId);
      x0Slider.value = pointerToX(ev).toFixed(2);
      draw();
    });
    canvas.addEventListener("pointermove", function (ev) {
      if (!dragging) return;
      x0Slider.value = pointerToX(ev).toFixed(2);
      draw();
    });
    canvas.addEventListener("pointerup", function () { dragging = false; });

    funcSel.addEventListener("change", function () { syncRangesToFunc(); draw(); });
    [x0Slider, aSlider, bSlider, nSlider, ruleSel, showDerivCb, showRiemannCb].forEach(function (el) {
      el.addEventListener("input", draw);
      el.addEventListener("change", draw);
    });

    syncRangesToFunc();
    draw();
    registerCleanup(function () {});
  }

  /* ========================================================================
     LAB 3: Unit Circle & Fourier Wave Builder (Vol 03 & Vol 08)
     ======================================================================== */

  function mountLab3(container) {
    container.innerHTML =
      '<div class="lab-card">' +
        '<div class="lab-card-header">' +
          '<div><h2>Lab 3: Unit Circle &amp; Fourier Wave Builder</h2>' +
          '<p class="section-sub">Watch circular rotation unroll into sine and cosine waves, then stack pure harmonics to sculpt square, sawtooth, and triangle waves.</p></div>' +
          '<span class="pillar-tag geometry">Vol 03 · Vol 08</span>' +
        "</div>" +
        '<div class="lab-insight"><strong>What to notice:</strong> Sine is literally the vertical height of a point riding around the unit circle, and cosine is its horizontal shadow. Fourier discovered that almost <em>any</em> repeating wave—even sharp square corners—can be built by adding pure circular sine waves together!</div>' +
        '<div class="lab-panel" style="margin-bottom:1.25rem">' +
          '<div class="control-row">' +
            '<h3 style="margin:0">Part A: Unit Circle &amp; Live Trig Unrolling</h3>' +
            '<div class="btn-row" style="margin:0">' +
              '<button class="btn btn-primary small" id="lab3PlayBtn" type="button">▶ Animate Rotation</button>' +
              '<button class="btn btn-ghost small" id="lab3SnapPi4" type="button">45° (π/4)</button>' +
              '<button class="btn btn-ghost small" id="lab3SnapPi2" type="button">90° (π/2)</button>' +
              '<button class="btn btn-ghost small" id="lab3Snap5Pi6" type="button">150° (5π/6)</button>' +
            "</div>" +
          "</div>" +
          '<div class="lab-canvas-wrap" style="margin-bottom:0.8rem"><canvas id="lab3CircleCanvas" class="lab-canvas"></canvas></div>' +
          '<div class="control-group"><label><span>Angle &theta; (drag handle on circle or slide)</span><span id="lab3AngleLbl">45° (0.25π rad)</span></label>' +
          '<input type="range" id="lab3Theta" min="0" max="360" step="1" value="45"/></div>' +
          '<div class="stat-grid">' +
            '<div class="stat-box"><div class="stat-label">cos(&theta;) [x]</div><div class="stat-val" id="lab3Cos">—</div></div>' +
            '<div class="stat-box"><div class="stat-label">sin(&theta;) [y]</div><div class="stat-val" id="lab3Sin">—</div></div>' +
            '<div class="stat-box"><div class="stat-label">tan(&theta;) [y/x]</div><div class="stat-val" id="lab3Tan">—</div></div>' +
            '<div class="stat-box"><div class="stat-label">cos&sup2;&theta; + sin&sup2;&theta;</div><div class="stat-val" id="lab3Pyth">1</div></div>' +
          "</div>" +
        "</div>" +
        '<div class="lab-panel">' +
          '<div class="control-row">' +
            '<h3 style="margin:0">Part B: Fourier Wave Builder — y(t) = &Sigma; aₙ sin(nt)</h3>' +
            '<div class="btn-row" style="margin:0">' +
              '<button class="btn btn-secondary small" data-fpreset="sine" type="button">Pure Sine</button>' +
              '<button class="btn btn-secondary small" data-fpreset="square" type="button">Square Wave</button>' +
              '<button class="btn btn-secondary small" data-fpreset="sawtooth" type="button">Sawtooth</button>' +
              '<button class="btn btn-secondary small" data-fpreset="triangle" type="button">Triangle</button>' +
              '<button class="btn btn-ghost small" data-fpreset="clear" type="button">Zero</button>' +
            "</div>" +
          "</div>" +
          '<div class="lab-grid-2">' +
            '<div>' +
              '<div class="lab-canvas-wrap"><canvas id="lab3FourierCanvas" class="lab-canvas"></canvas></div>' +
              '<div style="margin-top:0.55rem;font-size:0.84rem;color:var(--ink-secondary)">' +
                '<label><input type="checkbox" id="lab3ShowParts" checked style="width:auto;margin-right:0.4rem"/> Show faint individual harmonics aₙ sin(nt)</label>' +
              "</div>" +
            "</div>" +
            '<div id="lab3Sliders"></div>' +
          "</div>" +
        "</div>" +
      "</div>";

    const circleCanvas = document.getElementById("lab3CircleCanvas");
    const fourierCanvas = document.getElementById("lab3FourierCanvas");
    const thetaSlider = document.getElementById("lab3Theta");
    const playBtn = document.getElementById("lab3PlayBtn");
    const showPartsCb = document.getElementById("lab3ShowParts");

    let deg = 45;
    let playing = false;
    let rafId = null;
    let draggingCircle = false;
    let activePreset = "square";
    const amps = [4 / Math.PI, 0, 4 / (3 * Math.PI), 0, 4 / (5 * Math.PI), 0, 4 / (7 * Math.PI)];

    // Build 7 harmonic sliders
    const slidersWrap = document.getElementById("lab3Sliders");
    const sliderEls = [];
    for (let h = 1; h <= 7; h++) {
      const div = document.createElement("div");
      div.className = "control-group";
      div.style.marginBottom = "0.42rem";
      div.innerHTML =
        '<label><span>Harmonic n = ' + h + ' (a' + h + ')</span><span id="lab3HVal' + h + '">' + amps[h - 1].toFixed(2) + "</span></label>" +
        '<input type="range" id="lab3H' + h + '" min="-1.5" max="1.5" step="0.02" value="' + amps[h - 1].toFixed(2) + '"/>';
      slidersWrap.appendChild(div);
      const sl = div.querySelector("input");
      sliderEls.push(sl);
      (function (idx, inputEl) {
        inputEl.addEventListener("input", function () {
          amps[idx] = parseFloat(inputEl.value);
          activePreset = "custom";
          document.getElementById("lab3HVal" + (idx + 1)).textContent = amps[idx].toFixed(2);
          drawFourier();
        });
      })(h - 1, sl);
    }

    function applyFourierPreset(name) {
      activePreset = name;
      for (let n = 1; n <= 7; n++) {
        let val = 0;
        if (name === "sine") val = n === 1 ? 1 : 0;
        else if (name === "square") val = n % 2 === 1 ? 4 / (Math.PI * n) : 0;
        else if (name === "sawtooth") val = (2 * Math.pow(-1, n + 1)) / (Math.PI * n);
        else if (name === "triangle") val = n % 2 === 1 ? (8 / (Math.PI * Math.PI * n * n)) * Math.pow(-1, (n - 1) / 2) : 0;
        amps[n - 1] = val;
        sliderEls[n - 1].value = val.toFixed(2);
        document.getElementById("lab3HVal" + n).textContent = val.toFixed(2);
      }
      drawFourier();
    }

    function drawUnitCircle() {
      const W = 760, H = 260;
      const ctx = setupCanvas(circleCanvas, W, H);
      const p = getPalette();
      const rad = (deg * Math.PI) / 180;
      const c = Math.cos(rad);
      const s = Math.sin(rad);

      ctx.fillStyle = p.bg;
      ctx.fillRect(0, 0, W, H);

      const cx = 135, cy = 130, R = 92;

      // Unit circle axes & circle
      ctx.strokeStyle = p.borderStrong;
      ctx.lineWidth = 1.2;
      ctx.beginPath(); ctx.moveTo(cx - R - 18, cy); ctx.lineTo(cx + R + 18, cy); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(cx, cy - R - 18); ctx.lineTo(cx, cy + R + 18); ctx.stroke();

      ctx.beginPath();
      ctx.arc(cx, cy, R, 0, Math.PI * 2);
      ctx.strokeStyle = p.borderStrong;
      ctx.lineWidth = 2;
      ctx.stroke();

      const px = cx + R * c;
      const py = cy - R * s;

      // Angle arc
      ctx.beginPath();
      ctx.arc(cx, cy, 24, 0, -rad, true);
      ctx.strokeStyle = p.purple;
      ctx.lineWidth = 2;
      ctx.stroke();

      // Right triangle: cos (blue) and sin (teal)
      ctx.beginPath(); ctx.moveTo(cx, cy); ctx.lineTo(px, cy);
      ctx.strokeStyle = p.blue; ctx.lineWidth = 3; ctx.stroke();

      ctx.beginPath(); ctx.moveTo(px, cy); ctx.lineTo(px, py);
      ctx.strokeStyle = p.teal; ctx.lineWidth = 3; ctx.stroke();

      // Radius vector
      ctx.beginPath(); ctx.moveTo(cx, cy); ctx.lineTo(px, py);
      ctx.strokeStyle = p.ink; ctx.lineWidth = 2; ctx.stroke();

      // Wave box on right
      const wx0 = 295, ww = 435;
      ctx.strokeStyle = p.border;
      ctx.lineWidth = 1;
      ctx.beginPath(); ctx.moveTo(wx0, cy - R); ctx.lineTo(wx0 + ww, cy - R); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(wx0, cy + R); ctx.lineTo(wx0 + ww, cy + R); ctx.stroke();
      ctx.strokeStyle = p.borderStrong;
      ctx.beginPath(); ctx.moveTo(wx0, cy); ctx.lineTo(wx0 + ww, cy); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(wx0, cy - R - 12); ctx.lineTo(wx0, cy + R + 12); ctx.stroke();

      // Full cos curve (faint blue) & sin curve (teal)
      ctx.beginPath();
      ctx.strokeStyle = p.blue;
      ctx.globalAlpha = 0.45;
      ctx.lineWidth = 2;
      for (let i = 0; i <= 200; i++) {
        const t = (i / 200) * Math.PI * 2;
        const x = wx0 + (i / 200) * ww;
        const y = cy - R * Math.cos(t);
        if (i === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
      }
      ctx.stroke();
      ctx.globalAlpha = 1;

      ctx.beginPath();
      ctx.strokeStyle = p.teal;
      ctx.lineWidth = 2.6;
      for (let i = 0; i <= 200; i++) {
        const t = (i / 200) * Math.PI * 2;
        const x = wx0 + (i / 200) * ww;
        const y = cy - R * Math.sin(t);
        if (i === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
      }
      ctx.stroke();

      // Projection dashed line from circle point to live sine point
      const curWaveX = wx0 + (rad / (Math.PI * 2)) * ww;
      ctx.setLineDash([5, 4]);
      ctx.strokeStyle = p.orange;
      ctx.lineWidth = 1.6;
      ctx.beginPath(); ctx.moveTo(px, py); ctx.lineTo(curWaveX, py); ctx.stroke();
      ctx.setLineDash([]);

      // Dots
      ctx.beginPath(); ctx.arc(px, py, 7, 0, Math.PI * 2); ctx.fillStyle = p.orange; ctx.fill();
      ctx.beginPath(); ctx.arc(curWaveX, py, 6, 0, Math.PI * 2); ctx.fillStyle = p.teal; ctx.fill();
      ctx.beginPath(); ctx.arc(curWaveX, cy - R * c, 5, 0, Math.PI * 2); ctx.fillStyle = p.blue; ctx.fill();

      // Labels
      ctx.fillStyle = p.inkMuted;
      ctx.font = "11px monospace";
      ctx.textAlign = "center";
      ctx.fillText("0", wx0, cy + R + 18);
      ctx.fillText("π/2", wx0 + ww * 0.25, cy + R + 18);
      ctx.fillText("π", wx0 + ww * 0.5, cy + R + 18);
      ctx.fillText("3π/2", wx0 + ww * 0.75, cy + R + 18);
      ctx.fillText("2π", wx0 + ww, cy + R + 18);
      ctx.textAlign = "left";
      ctx.fillStyle = p.teal; ctx.fillText("— sin(θ)", wx0 + 8, 20);
      ctx.fillStyle = p.blue; ctx.fillText("— cos(θ)", wx0 + 78, 20);

      document.getElementById("lab3AngleLbl").textContent =
        Math.round(deg) + "° (" + (deg / 180).toFixed(2) + "π rad = " + rad.toFixed(3) + ")";
      document.getElementById("lab3Cos").textContent = fmt(c, 4);
      document.getElementById("lab3Sin").textContent = fmt(s, 4);
      document.getElementById("lab3Tan").textContent = Math.abs(c) < 1e-5 ? "undefined (∞)" : fmt(s / c, 4);
      document.getElementById("lab3Pyth").textContent = fmt(c * c + s * s, 6);
    }

    function drawFourier() {
      const W = 540, H = 290, PAD = 28;
      const ctx = setupCanvas(fourierCanvas, W, H);
      const p = getPalette();

      ctx.fillStyle = p.bg;
      ctx.fillRect(0, 0, W, H);

      const midY = H / 2;
      const scaleY = (H - 2 * PAD) / 3.4;

      // Axes
      ctx.strokeStyle = p.border;
      ctx.lineWidth = 1;
      ctx.beginPath(); ctx.moveTo(PAD, midY - scaleY); ctx.lineTo(W - PAD, midY - scaleY); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(PAD, midY + scaleY); ctx.lineTo(W - PAD, midY + scaleY); ctx.stroke();
      ctx.strokeStyle = p.borderStrong;
      ctx.lineWidth = 1.5;
      ctx.beginPath(); ctx.moveTo(PAD, midY); ctx.lineTo(W - PAD, midY); ctx.stroke();

      // Target ideal wave ghost when preset active
      if (activePreset === "square" || activePreset === "sawtooth" || activePreset === "triangle") {
        ctx.beginPath();
        ctx.setLineDash([5, 4]);
        ctx.strokeStyle = p.inkMuted;
        ctx.lineWidth = 1.6;
        for (let i = 0; i <= 260; i++) {
          const t = (i / 260) * Math.PI * 2;
          let y = 0;
          if (activePreset === "square") {
            y = t < Math.PI ? 1 : -1;
          } else if (activePreset === "sawtooth") {
            y = t < Math.PI ? t / Math.PI : (t - 2 * Math.PI) / Math.PI;
          } else if (activePreset === "triangle") {
            if (t < Math.PI / 2) y = t / (Math.PI / 2);
            else if (t < (3 * Math.PI) / 2) y = 2 - t / (Math.PI / 2);
            else y = -4 + t / (Math.PI / 2);
          }
          const px = PAD + (i / 260) * (W - 2 * PAD);
          const py = midY - y * scaleY;
          if (i === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
        }
        ctx.stroke();
        ctx.setLineDash([]);
      }

      // Faint individual harmonics
      if (showPartsCb.checked) {
        const cols = [p.blue, p.teal, p.orange, p.purple, p.blue, p.teal, p.orange];
        for (let n = 1; n <= 7; n++) {
          if (Math.abs(amps[n - 1]) < 0.01) continue;
          ctx.beginPath();
          ctx.strokeStyle = cols[n - 1];
          ctx.globalAlpha = 0.25;
          ctx.lineWidth = 1.3;
          for (let i = 0; i <= 240; i++) {
            const t = (i / 240) * Math.PI * 2;
            const y = amps[n - 1] * Math.sin(n * t);
            const px = PAD + (i / 240) * (W - 2 * PAD);
            const py = midY - y * scaleY;
            if (i === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
          }
          ctx.stroke();
        }
        ctx.globalAlpha = 1;
      }

      // Composite Fourier sum
      ctx.beginPath();
      ctx.strokeStyle = p.purple;
      ctx.lineWidth = 3;
      for (let i = 0; i <= 320; i++) {
        const t = (i / 320) * Math.PI * 2;
        let y = 0;
        for (let n = 1; n <= 7; n++) y += amps[n - 1] * Math.sin(n * t);
        const px = PAD + (i / 320) * (W - 2 * PAD);
        const py = midY - y * scaleY;
        if (i === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
      }
      ctx.stroke();

      ctx.fillStyle = p.inkMuted;
      ctx.font = "11px monospace";
      ctx.fillText("0", PAD, H - 8);
      ctx.fillText("π", W / 2 - 4, H - 8);
      ctx.fillText("2π", W - PAD - 14, H - 8);
    }

    function stepAnim() {
      if (!playing) return;
      deg = (deg + 0.9) % 360;
      thetaSlider.value = String(Math.round(deg));
      drawUnitCircle();
      rafId = requestAnimationFrame(stepAnim);
    }

    playBtn.addEventListener("click", function () {
      playing = !playing;
      playBtn.textContent = playing ? "⏸ Pause" : "▶ Animate Rotation";
      if (playing) rafId = requestAnimationFrame(stepAnim);
      else if (rafId) cancelAnimationFrame(rafId);
    });

    thetaSlider.addEventListener("input", function () {
      deg = parseFloat(thetaSlider.value);
      drawUnitCircle();
    });

    document.getElementById("lab3SnapPi4").addEventListener("click", function () { deg = 45; thetaSlider.value = "45"; drawUnitCircle(); });
    document.getElementById("lab3SnapPi2").addEventListener("click", function () { deg = 90; thetaSlider.value = "90"; drawUnitCircle(); });
    document.getElementById("lab3Snap5Pi6").addEventListener("click", function () { deg = 150; thetaSlider.value = "150"; drawUnitCircle(); });

    function updateAngleFromPointer(ev) {
      const rect = circleCanvas.getBoundingClientRect();
      const x = ((ev.clientX - rect.left) / rect.width) * 760;
      const y = ((ev.clientY - rect.top) / rect.height) * 260;
      const dx = x - 135;
      const dy = -(y - 130);
      if (Math.hypot(dx, dy) > 8) {
        let a = (Math.atan2(dy, dx) * 180) / Math.PI;
        if (a < 0) a += 360;
        deg = a;
        thetaSlider.value = String(Math.round(deg));
        drawUnitCircle();
      }
    }

    circleCanvas.addEventListener("pointerdown", function (ev) {
      const rect = circleCanvas.getBoundingClientRect();
      const x = ((ev.clientX - rect.left) / rect.width) * 760;
      if (x <= 265) {
        draggingCircle = true;
        circleCanvas.setPointerCapture && circleCanvas.setPointerCapture(ev.pointerId);
        updateAngleFromPointer(ev);
      }
    });
    circleCanvas.addEventListener("pointermove", function (ev) {
      if (draggingCircle) updateAngleFromPointer(ev);
    });
    circleCanvas.addEventListener("pointerup", function () { draggingCircle = false; });

    container.querySelectorAll("[data-fpreset]").forEach(function (btn) {
      btn.addEventListener("click", function () { applyFourierPreset(btn.getAttribute("data-fpreset")); });
    });
    showPartsCb.addEventListener("change", drawFourier);

    drawUnitCircle();
    drawFourier();

    registerCleanup(function () {
      playing = false;
      if (rafId) cancelAnimationFrame(rafId);
    });
  }

  /* ========================================================================
     LAB 4: 2D Matrix Space Transformer (Vol 06)
     ======================================================================== */

  function analyzeMatrix2x2(a, b, c, d) {
    const eps = 1e-7;
    const tr = a + d;
    const det = a * d - b * c;
    const disc = (a - d) * (a - d) + 4 * b * c;
    const isZero = Math.abs(a) < eps && Math.abs(b) < eps && Math.abs(c) < eps && Math.abs(d) < eps;
    const rank = isZero ? 0 : Math.abs(det) < 1e-6 ? 1 : 2;

    function eigenvectorFor(lam) {
      const r1x = a - lam, r1y = b;
      const r2x = c, r2y = d - lam;
      const n1 = Math.hypot(r1x, r1y);
      const n2 = Math.hypot(r2x, r2y);
      let vx, vy;
      if (n1 >= n2 && n1 > eps) {
        vx = -r1y; vy = r1x;
      } else if (n2 > eps) {
        vx = r2y; vy = -r2x;
      } else {
        return { x: 1, y: 0 };
      }
      const norm = Math.hypot(vx, vy) || 1;
      return { x: vx / norm, y: vy / norm };
    }

    let eigenKind = "real-distinct";
    let eigenList = [];
    let eigenText = "";

    if (Math.abs(b) < eps && Math.abs(c) < eps && Math.abs(a - d) < eps) {
      eigenKind = "scalar";
      eigenText = "λ = " + fmt(a, 3) + " (all directions are eigenvectors!)";
    } else if (disc < -eps) {
      eigenKind = "complex";
      const re = tr / 2;
      const im = Math.sqrt(-disc) / 2;
      eigenText = fmt(re, 3) + " ± " + fmt(im, 3) + "i (rotation: no real invariant lines)";
    } else if (Math.abs(disc) <= eps) {
      eigenKind = "repeated";
      const lam = tr / 2;
      const v = eigenvectorFor(lam);
      eigenList = [{ lam: lam, v: v }];
      eigenText = "Repeated λ = " + fmt(lam, 3) + " (1 invariant line)";
    } else {
      eigenKind = "real-distinct";
      const sq = Math.sqrt(disc);
      const l1 = (tr + sq) / 2;
      const l2 = (tr - sq) / 2;
      eigenList = [
        { lam: l1, v: eigenvectorFor(l1) },
        { lam: l2, v: eigenvectorFor(l2) },
      ];
      eigenText = "λ₁ = " + fmt(l1, 3) + ",  λ₂ = " + fmt(l2, 3);
    }

    let invText = "None (singular: space collapsed)";
    if (rank === 2) {
      invText =
        "[" + fmt(d / det, 2) + ", " + fmt(-b / det, 2) + "; " +
        fmt(-c / det, 2) + ", " + fmt(a / det, 2) + "]";
    }

    return { tr: tr, det: det, rank: rank, eigenKind: eigenKind, eigenList: eigenList, eigenText: eigenText, invText: invText };
  }

  function mountLab4(container) {
    container.innerHTML =
      '<div class="lab-card">' +
        '<div class="lab-card-header">' +
          '<div><h2>Lab 4: 2D Matrix Space Transformer</h2>' +
          '<p class="section-sub">A 2&times;2 matrix is not a grid of static numbers—it is a smooth deformation of space. Watch where the unit square, grid lines, and eigenvectors go.</p></div>' +
          '<span class="pillar-tag foundations">Vol 06</span>' +
        "</div>" +
        '<div class="lab-insight"><strong>What to notice:</strong> The columns of the matrix are literally the landing spots of the basis vectors <strong>î</strong> (blue) and <strong>ĵ</strong> (teal). The area of the shaded parallelogram equals <strong>|det(A)|</strong>; if det(A) &lt; 0, space flipped inside out; if det(A) = 0, 2D space got squished onto a line! Dashed purple lines are <strong>eigenvectors</strong>—directions that only stretch without turning.</div>' +
        '<div class="lab-grid-2">' +
          '<div>' +
            '<div class="lab-canvas-wrap"><canvas id="lab4Canvas" class="lab-canvas"></canvas></div>' +
            '<div class="stat-grid">' +
              '<div class="stat-box"><div class="stat-label">Determinant det(A)</div><div class="stat-val" id="lab4Det">—</div></div>' +
              '<div class="stat-box"><div class="stat-label">Rank &amp; Trace</div><div class="stat-val" id="lab4Rank">—</div></div>' +
              '<div class="stat-box"><div class="stat-label">Eigenvalues</div><div class="stat-val" id="lab4Eigen">—</div></div>' +
              '<div class="stat-box"><div class="stat-label">Inverse A&supmin;&sup1;</div><div class="stat-val" id="lab4Inv">—</div></div>' +
            "</div>" +
          "</div>" +
          '<div class="lab-panel">' +
            '<h3>Matrix A = [a, b; c, d]</h3>' +
            '<div style="display:flex;align-items:center;gap:1rem;margin-bottom:0.9rem;flex-wrap:wrap">' +
              '<div class="matrix-input-box">' +
                '<input type="number" id="mA" step="0.1" min="-3" max="3" value="1.5"/>' +
                '<input type="number" id="mB" step="0.1" min="-3" max="3" value="0.8"/>' +
                '<input type="number" id="mC" step="0.1" min="-3" max="3" value="0.2"/>' +
                '<input type="number" id="mD" step="0.1" min="-3" max="3" value="1.2"/>' +
              "</div>" +
              '<button class="btn btn-primary small" id="lab4AnimBtn" type="button">▶ Animate Morph</button>' +
            "</div>" +
            '<div class="control-group"><label><span>Morph Progress t (Identity &rarr; A)</span><span id="lab4TVal">1.00</span></label><input type="range" id="lab4T" min="0" max="1" step="0.01" value="1"/></div>' +
            '<div class="control-group"><label><input type="checkbox" id="lab4ShowEigen" checked style="width:auto;margin-right:0.4rem"/> Draw real eigenvector directions</label></div>' +
            '<div style="font-size:0.84rem;font-weight:600;color:var(--ink-secondary);margin:0.85rem 0 0.45rem">Presets</div>' +
            '<div class="btn-row">' +
              '<button class="btn btn-secondary small" data-mpreset="identity" type="button">Identity</button>' +
              '<button class="btn btn-secondary small" data-mpreset="rot45" type="button">Rotate 45°</button>' +
              '<button class="btn btn-secondary small" data-mpreset="shear" type="button">Shear</button>' +
              '<button class="btn btn-secondary small" data-mpreset="scale" type="button">Stretch</button>' +
              '<button class="btn btn-secondary small" data-mpreset="reflect" type="button">Reflect (det &lt; 0)</button>' +
              '<button class="btn btn-secondary small" data-mpreset="singular" type="button">Singular Squish</button>' +
              '<button class="btn btn-secondary small" data-mpreset="squeeze" type="button">Squeeze (det = 1)</button>' +
            "</div>" +
          "</div>" +
        "</div>" +
      "</div>";

    const canvas = document.getElementById("lab4Canvas");
    const mA = document.getElementById("mA");
    const mB = document.getElementById("mB");
    const mC = document.getElementById("mC");
    const mD = document.getElementById("mD");
    const tSlider = document.getElementById("lab4T");
    const showEigenCb = document.getElementById("lab4ShowEigen");
    let animRaf = null;

    const PRESETS = {
      identity: [1, 0, 0, 1],
      rot45: [0.7071, -0.7071, 0.7071, 0.7071],
      shear: [1, 1, 0, 1],
      scale: [2, 0, 0, 0.6],
      reflect: [0, 1, 1, 0],
      singular: [1, 2, 0.5, 1],
      squeeze: [2, 0, 0, 0.5],
    };

    function draw() {
      const W = 580, H = 420;
      const ctx = setupCanvas(canvas, W, H);
      const p = getPalette();

      const a = parseFloat(mA.value) || 0;
      const b = parseFloat(mB.value) || 0;
      const c = parseFloat(mC.value) || 0;
      const d = parseFloat(mD.value) || 0;
      const t = parseFloat(tSlider.value);
      document.getElementById("lab4TVal").textContent = t.toFixed(2);

      // Interpolated matrix M(t) = (1-t)I + tA
      const ma = 1 - t + t * a;
      const mb = t * b;
      const mc = t * c;
      const md = 1 - t + t * d;

      const cx = W / 2, cy = H / 2, scale = 54;
      const toPx = function (x, y) { return { x: cx + x * scale, y: cy - y * scale }; };
      const mapPt = function (x, y) { return toPx(ma * x + mb * y, mc * x + md * y); };

      ctx.fillStyle = p.bg;
      ctx.fillRect(0, 0, W, H);

      // Faint background identity grid
      ctx.strokeStyle = p.border;
      ctx.lineWidth = 1;
      for (let k = -6; k <= 6; k++) {
        const p1 = toPx(k, -6), p2 = toPx(k, 6);
        ctx.beginPath(); ctx.moveTo(p1.x, p1.y); ctx.lineTo(p2.x, p2.y); ctx.stroke();
        const q1 = toPx(-6, k), q2 = toPx(6, k);
        ctx.beginPath(); ctx.moveTo(q1.x, q1.y); ctx.lineTo(q2.x, q2.y); ctx.stroke();
      }

      // Transformed grid lines
      for (let k = -5; k <= 5; k++) {
        ctx.strokeStyle = k === 0 ? p.inkMuted : p.blue;
        ctx.globalAlpha = k === 0 ? 0.65 : 0.25;
        ctx.lineWidth = k === 0 ? 1.8 : 1.1;

        const v1 = mapPt(k, -6), v2 = mapPt(k, 6);
        ctx.beginPath(); ctx.moveTo(v1.x, v1.y); ctx.lineTo(v2.x, v2.y); ctx.stroke();

        const h1 = mapPt(-6, k), h2 = mapPt(6, k);
        ctx.beginPath(); ctx.moveTo(h1.x, h1.y); ctx.lineTo(h2.x, h2.y); ctx.stroke();
      }
      ctx.globalAlpha = 1;

      // Unit square image
      const curDet = ma * md - mb * mc;
      const o = mapPt(0, 0);
      const u1 = mapPt(1, 0);
      const u12 = mapPt(1, 1);
      const u2 = mapPt(0, 1);

      ctx.beginPath();
      ctx.moveTo(o.x, o.y);
      ctx.lineTo(u1.x, u1.y);
      ctx.lineTo(u12.x, u12.y);
      ctx.lineTo(u2.x, u2.y);
      ctx.closePath();
      ctx.fillStyle =
        Math.abs(curDet) < 1e-4
          ? "rgba(194, 65, 12, 0.35)"
          : curDet > 0
          ? "rgba(15, 118, 110, 0.22)"
          : "rgba(185, 28, 28, 0.22)";
      ctx.fill();
      ctx.strokeStyle = curDet >= 0 ? p.teal : p.danger;
      ctx.lineWidth = 1.6;
      ctx.stroke();

      // Eigenanalysis of target matrix A
      const info = analyzeMatrix2x2(a, b, c, d);

      if (showEigenCb.checked && info.eigenList.length > 0) {
        info.eigenList.forEach(function (eg) {
          const e1 = toPx(-eg.v.x * 6, -eg.v.y * 6);
          const e2 = toPx(eg.v.x * 6, eg.v.y * 6);
          ctx.save();
          ctx.setLineDash([6, 4]);
          ctx.strokeStyle = p.purple;
          ctx.lineWidth = 1.8;
          ctx.beginPath(); ctx.moveTo(e1.x, e1.y); ctx.lineTo(e2.x, e2.y); ctx.stroke();
          ctx.restore();

          // Show mapped eigenvector v -> M(t)v
          const tip = mapPt(eg.v.x, eg.v.y);
          drawArrow(ctx, o.x, o.y, tip.x, tip.y, p.purple, 2.5);
        });
      }

      // Basis vectors i' and j'
      drawArrow(ctx, o.x, o.y, u1.x, u1.y, p.blue, 3.2);
      drawArrow(ctx, o.x, o.y, u2.x, u2.y, p.teal, 3.2);

      ctx.font = "700 13px sans-serif";
      ctx.fillStyle = p.blue;
      ctx.fillText("î' (" + fmt(ma, 2) + ", " + fmt(mc, 2) + ")", u1.x + 8, u1.y - 6);
      ctx.fillStyle = p.teal;
      ctx.fillText("ĵ' (" + fmt(mb, 2) + ", " + fmt(md, 2) + ")", u2.x + 8, u2.y - 6);

      // Update stats for full matrix A
      const detLabel =
        Math.abs(info.det) < 1e-6
          ? "0 (collapsed!)"
          : fmt(info.det, 3) + (info.det < 0 ? " (flipped)" : "");
      document.getElementById("lab4Det").textContent = detLabel;
      document.getElementById("lab4Rank").textContent = "rank " + info.rank + " · tr " + fmt(info.tr, 2);
      document.getElementById("lab4Eigen").textContent = info.eigenText;
      document.getElementById("lab4Inv").textContent = info.invText;
    }

    function animateMorph() {
      if (animRaf) cancelAnimationFrame(animRaf);
      const start = performance.now();
      const duration = 900;
      function tick(now) {
        const u = Math.min(1, (now - start) / duration);
        // Smoothstep easing
        const eased = u * u * (3 - 2 * u);
        tSlider.value = eased.toFixed(2);
        draw();
        if (u < 1) animRaf = requestAnimationFrame(tick);
      }
      animRaf = requestAnimationFrame(tick);
    }

    [mA, mB, mC, mD, tSlider, showEigenCb].forEach(function (el) {
      el.addEventListener("input", draw);
      el.addEventListener("change", draw);
    });

    document.getElementById("lab4AnimBtn").addEventListener("click", animateMorph);

    container.querySelectorAll("[data-mpreset]").forEach(function (btn) {
      btn.addEventListener("click", function () {
        const vals = PRESETS[btn.getAttribute("data-mpreset")];
        if (!vals) return;
        mA.value = vals[0]; mB.value = vals[1]; mC.value = vals[2]; mD.value = vals[3];
        animateMorph();
      });
    });

    draw();
    registerCleanup(function () { if (animRaf) cancelAnimationFrame(animRaf); });
  }

  /* ========================================================================
     LAB 5: Probability & Central Limit Theorem Simulator (Vol 07)
     ======================================================================== */

  function mountLab5(container) {
    container.innerHTML =
      '<div class="lab-card">' +
        '<div class="lab-card-header">' +
          '<div><h2>Lab 5: Probability &amp; Central Limit Theorem Simulator</h2>' +
          '<p class="section-sub">Roll <em>k</em> dice over and over and watch flat, uniform randomness magically assemble into the universal Normal bell curve.</p></div>' +
          '<span class="pillar-tag logic">Vol 07</span>' +
        "</div>" +
        '<div class="lab-insight"><strong>What to notice:</strong> With 1 die (<em>k</em> = 1), the bars stay flat (uniform). With 2 dice, they form a triangle. By <em>k</em> = 4 or 6 dice, the sum hugs the smooth Normal bell curve with mean &mu; = k(s+1)/2 and standard deviation &sigma; = &radic;(k(s&sup2;&minus;1)/12)—even though each die has nothing "bell-shaped" about it!</div>' +
        '<div class="lab-grid-2">' +
          '<div>' +
            '<div class="lab-canvas-wrap"><canvas id="lab5Canvas" class="lab-canvas"></canvas></div>' +
            '<div id="lab5LastRoll" style="margin-top:0.55rem;font-family:var(--font-mono);font-size:0.84rem;color:var(--ink-secondary)">Click a Roll button to begin experimenting.</div>' +
            '<div class="stat-grid">' +
              '<div class="stat-box"><div class="stat-label">Total Rolls N</div><div class="stat-val" id="lab5N">0</div></div>' +
              '<div class="stat-box"><div class="stat-label">Mean (Emp / Theory)</div><div class="stat-val" id="lab5Mean">—</div></div>' +
              '<div class="stat-box"><div class="stat-label">Std Dev (Emp / Theory)</div><div class="stat-val" id="lab5Std">—</div></div>' +
            "</div>" +
          "</div>" +
          '<div class="lab-panel">' +
            '<h3>Experiment Controls</h3>' +
            '<div class="control-group"><label><span>Dice per Trial (k)</span><span id="lab5KVal">3</span></label><input type="range" id="lab5K" min="1" max="10" step="1" value="3"/></div>' +
            '<div class="control-group"><label><span>Sides per Die (s)</span></label>' +
              '<select id="lab5Sides">' +
                '<option value="2">2 (Coin: 1 or 2)</option>' +
                '<option value="4">4 (d4)</option>' +
                '<option value="6" selected>6 (Standard d6)</option>' +
                '<option value="8">8 (d8)</option>' +
                '<option value="10">10 (d10)</option>' +
                '<option value="12">12 (d12)</option>' +
              "</select>" +
            "</div>" +
            '<div class="btn-row" style="margin-top:0.8rem">' +
              '<button class="btn btn-primary small" id="lab5Roll1" type="button">Roll +1</button>' +
              '<button class="btn btn-secondary small" id="lab5Roll10" type="button">+10</button>' +
              '<button class="btn btn-secondary small" id="lab5Roll100" type="button">+100</button>' +
              '<button class="btn btn-secondary small" id="lab5Roll1000" type="button">+1,000</button>' +
            "</div>" +
            '<div class="btn-row">' +
              '<button class="btn btn-secondary small" id="lab5Auto" type="button">▶ Auto-Roll</button>' +
              '<button class="btn btn-ghost small" id="lab5Reset" type="button">Reset</button>' +
            "</div>" +
            '<div class="control-group" style="margin-top:0.65rem"><label><input type="checkbox" id="lab5NormalCb" checked style="width:auto;margin-right:0.4rem"/> Overlay Theoretical Normal Bell Curve</label></div>' +
          "</div>" +
        "</div>" +
      "</div>";

    const canvas = document.getElementById("lab5Canvas");
    const kSlider = document.getElementById("lab5K");
    const sidesSel = document.getElementById("lab5Sides");
    const normalCb = document.getElementById("lab5NormalCb");
    const autoBtn = document.getElementById("lab5Auto");

    let k = 3, sides = 6;
    let counts = {};
    let totalRolls = 0;
    let sumX = 0;
    let sumX2 = 0;
    let lastDice = null;
    let autoTimer = null;

    function resetData() {
      k = parseInt(kSlider.value, 10) || 3;
      sides = parseInt(sidesSel.value, 10) || 6;
      document.getElementById("lab5KVal").textContent = String(k);
      counts = {};
      totalRolls = 0;
      sumX = 0;
      sumX2 = 0;
      lastDice = null;
      document.getElementById("lab5LastRoll").textContent = "Ready with " + k + "d" + sides + ". Click a Roll button!";
      draw();
    }

    function doRolls(numTrials) {
      let lastRollArr = null;
      let lastSum = 0;
      for (let t = 0; t < numTrials; t++) {
        let s = 0;
        if (t === numTrials - 1) lastRollArr = [];
        for (let d = 0; d < k; d++) {
          const v = 1 + Math.floor(Math.random() * sides);
          s += v;
          if (lastRollArr) lastRollArr.push(v);
        }
        counts[s] = (counts[s] || 0) + 1;
        totalRolls++;
        sumX += s;
        sumX2 += s * s;
        lastSum = s;
      }
      lastDice = { arr: lastRollArr, sum: lastSum };
      document.getElementById("lab5LastRoll").textContent =
        "Latest trial (#" + totalRolls.toLocaleString() + "): [" + lastDice.arr.join(", ") + "] → Sum = " + lastDice.sum;
      draw();
    }

    function draw() {
      const W = 600, H = 370, PAD_L = 48, PAD_R = 20, PAD_T = 26, PAD_B = 42;
      const ctx = setupCanvas(canvas, W, H);
      const p = getPalette();

      const minSum = k;
      const maxSum = k * sides;
      const bins = maxSum - minSum + 1;
      const mu = k * ((sides + 1) / 2);
      const sigma = Math.sqrt(k * ((sides * sides - 1) / 12));
      const normalPeak = 1 / (sigma * Math.sqrt(2 * Math.PI));

      let maxFreq = normalPeak * 1.15;
      if (totalRolls > 0) {
        for (let v = minSum; v <= maxSum; v++) {
          const f = (counts[v] || 0) / totalRolls;
          if (f > maxFreq) maxFreq = f * 1.1;
        }
      }
      if (maxFreq <= 0) maxFreq = 0.5;

      ctx.fillStyle = p.bg;
      ctx.fillRect(0, 0, W, H);

      const plotW = W - PAD_L - PAD_R;
      const plotH = H - PAD_T - PAD_B;

      // Horizontal grid lines
      ctx.strokeStyle = p.border;
      ctx.lineWidth = 1;
      ctx.font = "11px monospace";
      ctx.fillStyle = p.inkMuted;
      ctx.textAlign = "right";
      ctx.textBaseline = "middle";
      for (let g = 0; g <= 4; g++) {
        const frac = g / 4;
        const y = PAD_T + plotH * (1 - frac);
        ctx.beginPath(); ctx.moveTo(PAD_L, y); ctx.lineTo(W - PAD_R, y); ctx.stroke();
        ctx.fillText((maxFreq * frac * 100).toFixed(0) + "%", PAD_L - 6, y);
      }

      // Histogram bars
      const barW = plotW / bins;
      for (let i = 0; i < bins; i++) {
        const val = minSum + i;
        const freq = totalRolls > 0 ? (counts[val] || 0) / totalRolls : 0;
        const bh = (freq / maxFreq) * plotH;
        const bx = PAD_L + i * barW;
        const by = PAD_T + plotH - bh;
        ctx.fillStyle = "rgba(109, 40, 217, 0.36)";
        ctx.fillRect(bx + 1, by, Math.max(1, barW - 2), bh);
        ctx.strokeStyle = p.purple;
        ctx.lineWidth = bins > 40 ? 0.5 : 1.1;
        ctx.strokeRect(bx + 1, by, Math.max(1, barW - 2), bh);
      }

      // Theoretical Normal curve overlay
      if (normalCb.checked) {
        ctx.beginPath();
        ctx.strokeStyle = p.orange;
        ctx.lineWidth = 2.8;
        const samples = 220;
        for (let i = 0; i <= samples; i++) {
          const xVal = minSum - 0.5 + (i / samples) * bins;
          const pdf = (1 / (sigma * Math.sqrt(2 * Math.PI))) * Math.exp(-0.5 * Math.pow((xVal - mu) / sigma, 2));
          const px = PAD_L + ((xVal - (minSum - 0.5)) / bins) * plotW;
          const py = PAD_T + plotH - (pdf / maxFreq) * plotH;
          if (i === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
        }
        ctx.stroke();

        // Dashed mean line
        const muPx = PAD_L + ((mu - (minSum - 0.5)) / bins) * plotW;
        ctx.save();
        ctx.setLineDash([4, 4]);
        ctx.strokeStyle = p.teal;
        ctx.lineWidth = 1.6;
        ctx.beginPath(); ctx.moveTo(muPx, PAD_T); ctx.lineTo(muPx, PAD_T + plotH); ctx.stroke();
        ctx.restore();
      }

      // X-axis tick labels
      ctx.fillStyle = p.inkMuted;
      ctx.textAlign = "center";
      ctx.textBaseline = "top";
      const labelStep = Math.max(1, Math.ceil(bins / 14));
      for (let i = 0; i < bins; i += labelStep) {
        const val = minSum + i;
        const px = PAD_L + (i + 0.5) * barW;
        ctx.fillText(String(val), px, PAD_T + plotH + 8);
      }

      // Update stats
      document.getElementById("lab5N").textContent = totalRolls.toLocaleString();
      if (totalRolls === 0) {
        document.getElementById("lab5Mean").textContent = "— / " + fmt(mu, 2);
        document.getElementById("lab5Std").textContent = "— / " + fmt(sigma, 2);
      } else {
        const empMean = sumX / totalRolls;
        let empStdText = "—";
        if (totalRolls >= 2) {
          const empVar = Math.max(0, (sumX2 - (sumX * sumX) / totalRolls) / (totalRolls - 1));
          empStdText = fmt(Math.sqrt(empVar), 2);
        }
        document.getElementById("lab5Mean").textContent = fmt(empMean, 2) + " / " + fmt(mu, 2);
        document.getElementById("lab5Std").textContent = empStdText + " / " + fmt(sigma, 2);
      }
    }

    function stopAuto() {
      if (autoTimer) {
        clearInterval(autoTimer);
        autoTimer = null;
        autoBtn.textContent = "▶ Auto-Roll";
      }
    }

    kSlider.addEventListener("input", function () { stopAuto(); resetData(); });
    sidesSel.addEventListener("change", function () { stopAuto(); resetData(); });
    normalCb.addEventListener("change", draw);
    document.getElementById("lab5Roll1").addEventListener("click", function () { doRolls(1); });
    document.getElementById("lab5Roll10").addEventListener("click", function () { doRolls(10); });
    document.getElementById("lab5Roll100").addEventListener("click", function () { doRolls(100); });
    document.getElementById("lab5Roll1000").addEventListener("click", function () { doRolls(1000); });
    document.getElementById("lab5Reset").addEventListener("click", function () { stopAuto(); resetData(); });
    autoBtn.addEventListener("click", function () {
      if (autoTimer) {
        stopAuto();
      } else {
        autoBtn.textContent = "⏸ Stop Auto";
        autoTimer = setInterval(function () { doRolls(25); }, 80);
      }
    });

    resetData();
    registerCleanup(stopAuto);
  }

  /* ========================================================================
     LAB 6: Chaos (Logistic Map) & Graph Euler Explorer (Vol 04, 08, 09)
     ======================================================================== */

  function analyzeGraph(nodes, edges) {
    const V = nodes.length;
    const E = edges.length;
    const deg = {};
    const adj = {};
    nodes.forEach(function (n) { deg[n.id] = 0; adj[n.id] = []; });

    edges.forEach(function (e, idx) {
      if (deg[e.u] !== undefined && deg[e.v] !== undefined) {
        deg[e.u]++;
        deg[e.v]++;
        adj[e.u].push({ to: e.v, edgeIdx: idx });
        adj[e.v].push({ to: e.u, edgeIdx: idx });
      }
    });

    const oddNodes = nodes.filter(function (n) { return deg[n.id] % 2 === 1; });
    const activeNodes = nodes.filter(function (n) { return deg[n.id] > 0; });

    // Count connected components among non-isolated vertices
    const visited = new Set();
    let activeComponents = 0;
    activeNodes.forEach(function (startNode) {
      if (visited.has(startNode.id)) return;
      activeComponents++;
      const queue = [startNode.id];
      visited.add(startNode.id);
      while (queue.length > 0) {
        const cur = queue.shift();
        adj[cur].forEach(function (nb) {
          if (!visited.has(nb.to)) {
            visited.add(nb.to);
            queue.push(nb.to);
          }
        });
      }
    });

    let status = "none";
    let verdict = "";
    if (E === 0) {
      status = "empty";
      verdict = "No edges yet — add edges between nodes to test Eulerian paths.";
    } else if (activeComponents > 1) {
      status = "disconnected";
      verdict = "No Eulerian path (edges lie in " + activeComponents + " disconnected components).";
    } else if (oddNodes.length === 0) {
      status = "circuit";
      verdict = "Eulerian Circuit exists! (0 odd-degree vertices — start anywhere and return to start.)";
    } else if (oddNodes.length === 2) {
      status = "path";
      verdict =
        "Eulerian Path exists (not a circuit): exactly 2 odd vertices (" +
        oddNodes[0].label + " & " + oddNodes[1].label + "). Start at one, end at the other!";
    } else {
      status = "impossible";
      verdict =
        "No Eulerian path exists (" + oddNodes.length + " odd-degree vertices; Euler's theorem requires 0 or 2).";
    }

    // Hierholzer's algorithm to produce an actual edge order when circuit/path exists
    let eulerEdgeOrder = null;
    if (status === "circuit" || status === "path") {
      const usedEdge = new Array(E).fill(false);
      const localAdj = {};
      nodes.forEach(function (n) { localAdj[n.id] = adj[n.id].slice(); });
      const startId = status === "path" ? oddNodes[0].id : activeNodes[0].id;
      const stack = [{ node: startId, viaEdge: -1 }];
      const edgeResult = [];

      while (stack.length > 0) {
        const top = stack[stack.length - 1];
        const list = localAdj[top.node];
        let nextMove = null;
        while (list.length > 0) {
          const cand = list.pop();
          if (!usedEdge[cand.edgeIdx]) {
            nextMove = cand;
            break;
          }
        }
        if (nextMove) {
          usedEdge[nextMove.edgeIdx] = true;
          stack.push({ node: nextMove.to, viaEdge: nextMove.edgeIdx });
        } else {
          const finished = stack.pop();
          if (finished.viaEdge !== -1) {
            edgeResult.push(finished.viaEdge);
          }
        }
      }
      edgeResult.reverse();
      if (edgeResult.length === E) {
        eulerEdgeOrder = edgeResult;
      }
    }

    const sumDeg = Object.keys(deg).reduce(function (acc, id) { return acc + deg[id]; }, 0);
    return { V: V, E: E, deg: deg, sumDeg: sumDeg, oddCount: oddNodes.length, activeComponents: activeComponents, status: status, verdict: verdict, eulerEdgeOrder: eulerEdgeOrder };
  }

  function mountLab6(container) {
    container.innerHTML =
      '<div class="lab-card">' +
        '<div class="lab-card-header">' +
          '<div><h2>Lab 6: Chaos (Logistic Map) &amp; Graph Euler Explorer</h2>' +
          '<p class="section-sub">Watch a one-line formula shatter from calm stability into deterministic chaos, or build networks to test Euler\'s 1736 bridge theorem.</p></div>' +
          '<span class="pillar-tag logic">Vol 04 · Vol 08 · Vol 09</span>' +
        "</div>" +
        '<div class="subtab-row">' +
          '<button class="pill-btn active" id="lab6SubChaos" type="button">6A. Logistic Map Chaos Explorer</button>' +
          '<button class="pill-btn" id="lab6SubGraph" type="button">6B. Graph &amp; Eulerian Path Explorer</button>' +
        "</div>" +
        '<div id="lab6ChaosPane">' +
          '<div class="lab-insight"><strong>What to notice:</strong> Drag <em>r</em> slowly across 3.0 (stability splits into a 2-cycle), 3.45 (4-cycle), and 3.57 (chaos!). Turn on <strong>Butterfly Effect</strong> at <em>r = 3.9</em> to see two starting values differing by just 0.0001 tear completely apart within 15 steps. Click anywhere on the right Bifurcation Diagram to jump directly to that <em>r</em>!</div>' +
          '<div class="lab-grid-equal">' +
            '<div class="lab-panel">' +
              '<h3>Cobweb Plot &amp; Time Series: xₙ₊₁ = r·xₙ(1 − xₙ)</h3>' +
              '<div class="lab-canvas-wrap" style="margin-bottom:0.65rem"><canvas id="lab6Cobweb" class="lab-canvas"></canvas></div>' +
              '<div class="lab-canvas-wrap"><canvas id="lab6Series" class="lab-canvas"></canvas></div>' +
            "</div>" +
            '<div class="lab-panel">' +
              '<h3>Bifurcation Diagram (Click or Drag to Set r)</h3>' +
              '<div class="lab-canvas-wrap" style="margin-bottom:0.85rem"><canvas id="lab6Bifurc" class="lab-canvas"></canvas></div>' +
              '<div class="control-group"><label><span>Growth Rate r</span><span id="lab6RVal">3.200</span></label><input type="range" id="lab6R" min="0.5" max="4.0" step="0.005" value="3.2"/></div>' +
              '<div class="control-group"><label><span>Starting Population x₀</span><span id="lab6X0Val">0.23</span></label><input type="range" id="lab6X0" min="0.02" max="0.98" step="0.01" value="0.23"/></div>' +
              '<div class="control-group"><label><input type="checkbox" id="lab6Butterfly" style="width:auto;margin-right:0.4rem"/> Butterfly Effect (compare x₀ vs x₀ + 0.0001)</label></div>' +
              '<div class="btn-row">' +
                '<button class="btn btn-secondary small" data-rval="2.6" type="button">Stable (2.6)</button>' +
                '<button class="btn btn-secondary small" data-rval="3.2" type="button">Period-2 (3.2)</button>' +
                '<button class="btn btn-secondary small" data-rval="3.5" type="button">Period-4 (3.5)</button>' +
                '<button class="btn btn-secondary small" data-rval="3.57" type="button">Edge of Chaos (3.57)</button>' +
                '<button class="btn btn-secondary small" data-rval="3.83" type="button">Period-3 Window (3.83)</button>' +
                '<button class="btn btn-secondary small" data-rval="3.95" type="button">Chaos (3.95)</button>' +
              "</div>" +
              '<div class="stat-grid">' +
                '<div class="stat-box"><div class="stat-label">Dynamical Regime</div><div class="stat-val" id="lab6Regime">—</div></div>' +
                '<div class="stat-box"><div class="stat-label">Long-Run Values</div><div class="stat-val" id="lab6Attractor">—</div></div>' +
              "</div>" +
            "</div>" +
          "</div>" +
        "</div>" +
        '<div id="lab6GraphPane" style="display:none">' +
          '<div class="lab-insight"><strong>What to notice:</strong> In 1736, Leonhard Euler proved you can cross every edge of a connected network exactly once if and only if <strong>0 or 2 vertices have an odd number of edges</strong>. Load <em>Königsberg Bridges</em> to see all four land masses have odd degree (3, 3, 3, 5)—then click two nodes to add an 8th bridge and watch an Eulerian path unlock!</div>' +
          '<div class="lab-grid-2">' +
            '<div>' +
              '<div class="lab-canvas-wrap"><canvas id="lab6GraphCanvas" class="lab-canvas"></canvas></div>' +
              '<div class="path-note" id="lab6EulerVerdict" style="margin-top:0.8rem;margin-bottom:0">—</div>' +
              '<div class="stat-grid">' +
                '<div class="stat-box"><div class="stat-label">Vertices V / Edges E</div><div class="stat-val" id="lab6VE">—</div></div>' +
                '<div class="stat-box"><div class="stat-label">Handshake &Sigma;deg = 2E</div><div class="stat-val" id="lab6Hand">—</div></div>' +
                '<div class="stat-box"><div class="stat-label">Odd-Degree Vertices</div><div class="stat-val" id="lab6Odd">—</div></div>' +
              "</div>" +
            "</div>" +
            '<div class="lab-panel">' +
              '<h3>Graph Builder</h3>' +
              '<div class="control-group"><label><span>Click Mode</span></label>' +
                '<select id="lab6GraphMode">' +
                  '<option value="build">Add Node (click empty) / Connect 2 Nodes</option>' +
                  '<option value="move">Drag Nodes to Reposition</option>' +
                  '<option value="delete">Click Node or Edge to Delete</option>' +
                "</select>" +
              "</div>" +
              '<div class="btn-row">' +
                '<button class="btn btn-primary small" id="lab6TraceBtn" type="button">Trace Eulerian Path</button>' +
                '<button class="btn btn-ghost small" id="lab6ClearTrace" type="button">Hide Trace</button>' +
              "</div>" +
              '<div style="font-size:0.84rem;font-weight:600;color:var(--ink-secondary);margin:0.85rem 0 0.45rem">Famous Graph Presets</div>' +
              '<div class="btn-row">' +
                '<button class="btn btn-secondary small" data-gpreset="konigsberg" type="button">Königsberg Bridges</button>' +
                '<button class="btn btn-secondary small" data-gpreset="envelope" type="button">House Envelope</button>' +
                '<button class="btn btn-secondary small" data-gpreset="k4" type="button">K₄ Complete</button>' +
                '<button class="btn btn-secondary small" data-gpreset="k5" type="button">K₅ (Euler Circuit)</button>' +
                '<button class="btn btn-secondary small" data-gpreset="octa" type="button">Octahedron</button>' +
                '<button class="btn btn-ghost small" data-gpreset="clear" type="button">Clear Graph</button>' +
              "</div>" +
              '<p style="font-size:0.82rem;color:var(--ink-muted);margin-top:0.75rem;margin-bottom:0">Node badge colors: <strong style="color:var(--pillar-geometry)">Teal = Even degree</strong>, <strong style="color:var(--pillar-analysis)">Orange = Odd degree</strong>. Click two nodes consecutively in Build mode to add an edge (parallel bridges supported!).</p>' +
            "</div>" +
          "</div>" +
        "</div>" +
      "</div>";

    // Subtab switching
    const subChaosBtn = document.getElementById("lab6SubChaos");
    const subGraphBtn = document.getElementById("lab6SubGraph");
    const chaosPane = document.getElementById("lab6ChaosPane");
    const graphPane = document.getElementById("lab6GraphPane");

    // --- Part 6A: Logistic Map Chaos ---
    const cobwebCanvas = document.getElementById("lab6Cobweb");
    const seriesCanvas = document.getElementById("lab6Series");
    const bifurcCanvas = document.getElementById("lab6Bifurc");
    const rSlider = document.getElementById("lab6R");
    const x0Slider = document.getElementById("lab6X0");
    const butterflyCb = document.getElementById("lab6Butterfly");

    // Offscreen bifurcation cache
    const BW = 460, BH = 255, BPAD_L = 34, BPAD_R = 14, BPAD_T = 14, BPAD_B = 28;
    let bifurcCache = null;

    function buildBifurcationCache() {
      const off = document.createElement("canvas");
      off.width = BW;
      off.height = BH;
      const octx = off.getContext("2d");
      const p = getPalette();
      octx.fillStyle = p.bg;
      octx.fillRect(0, 0, BW, BH);

      const pw = BW - BPAD_L - BPAD_R;
      const ph = BH - BPAD_T - BPAD_B;

      octx.strokeStyle = p.border;
      octx.strokeRect(BPAD_L, BPAD_T, pw, ph);

      octx.fillStyle = p.blue;
      octx.globalAlpha = 0.22;
      for (let px = 0; px < pw; px++) {
        const r = 1.0 + (px / (pw - 1)) * 3.0;
        let x = 0.5;
        for (let k = 0; k < 220; k++) x = r * x * (1 - x);
        for (let k = 0; k < 95; k++) {
          x = r * x * (1 - x);
          const py = BPAD_T + ph * (1 - x);
          octx.fillRect(BPAD_L + px, py, 1.1, 1.1);
        }
      }
      octx.globalAlpha = 1;

      octx.fillStyle = p.inkMuted;
      octx.font = "11px monospace";
      octx.textAlign = "center";
      [1, 2, 3, 3.57, 4].forEach(function (rv) {
        const gx = BPAD_L + ((rv - 1.0) / 3.0) * pw;
        octx.fillText(String(rv), gx, BH - 8);
      });
      octx.textAlign = "right";
      octx.fillText("1", BPAD_L - 6, BPAD_T + 8);
      octx.fillText("0", BPAD_L - 6, BPAD_T + ph);
      bifurcCache = off;
    }

    function drawChaos() {
      const r = parseFloat(rSlider.value);
      const x0 = parseFloat(x0Slider.value);
      const showBfly = butterflyCb.checked;
      const p = getPalette();

      document.getElementById("lab6RVal").textContent = r.toFixed(3);
      document.getElementById("lab6X0Val").textContent = x0.toFixed(2);

      // Compute trajectories
      const seq1 = [x0];
      const seq2 = [Math.min(0.9999, x0 + 0.0001)];
      for (let i = 0; i < 60; i++) {
        const a = seq1[i];
        const b = seq2[i];
        seq1.push(r * a * (1 - a));
        seq2.push(r * b * (1 - b));
      }

      // 1) Cobweb diagram
      const CW = 440, CH = 300, CPAD = 34;
      const cctx = setupCanvas(cobwebCanvas, CW, CH);
      const cSide = Math.min(CW - 2 * CPAD, CH - 2 * CPAD);
      const ox = (CW - cSide) / 2;
      const oy = CPAD;
      const tx = function (x) { return ox + x * cSide; };
      const ty = function (y) { return oy + (1 - y) * cSide; };

      cctx.fillStyle = p.bg;
      cctx.fillRect(0, 0, CW, CH);
      cctx.strokeStyle = p.borderStrong;
      cctx.lineWidth = 1.2;
      cctx.strokeRect(ox, oy, cSide, cSide);

      // Diagonal y = x
      cctx.beginPath();
      cctx.setLineDash([4, 4]);
      cctx.strokeStyle = p.inkMuted;
      cctx.moveTo(tx(0), ty(0)); cctx.lineTo(tx(1), ty(1));
      cctx.stroke();
      cctx.setLineDash([]);

      // Parabola y = r*x*(1-x)
      cctx.beginPath();
      cctx.strokeStyle = p.blue;
      cctx.lineWidth = 2.4;
      for (let i = 0; i <= 140; i++) {
        const x = i / 140;
        const y = r * x * (1 - x);
        if (i === 0) cctx.moveTo(tx(x), ty(y)); else cctx.lineTo(tx(x), ty(y));
      }
      cctx.stroke();

      // Cobweb path
      cctx.beginPath();
      cctx.strokeStyle = p.orange;
      cctx.globalAlpha = 0.72;
      cctx.lineWidth = 1.3;
      cctx.moveTo(tx(seq1[0]), ty(0));
      for (let i = 0; i < 55; i++) {
        cctx.lineTo(tx(seq1[i]), ty(seq1[i + 1]));
        cctx.lineTo(tx(seq1[i + 1]), ty(seq1[i + 1]));
      }
      cctx.stroke();
      cctx.globalAlpha = 1;

      cctx.fillStyle = p.inkMuted;
      cctx.font = "11px monospace";
      cctx.fillText("0", ox - 12, oy + cSide + 12);
      cctx.fillText("1", ox + cSide - 4, oy + cSide + 14);
      cctx.fillText("1", ox - 14, oy + 8);

      // 2) Time-series strip
      const SW = 440, SH = 128, SPAD = 24;
      const sctx = setupCanvas(seriesCanvas, SW, SH);
      sctx.fillStyle = p.bg;
      sctx.fillRect(0, 0, SW, SH);
      sctx.strokeStyle = p.border;
      sctx.strokeRect(SPAD, 12, SW - 2 * SPAD, SH - 28);

      const stepsShown = 45;
      function plotSeries(arr, color) {
        sctx.beginPath();
        sctx.strokeStyle = color;
        sctx.lineWidth = 2;
        for (let i = 0; i <= stepsShown; i++) {
          const px = SPAD + (i / stepsShown) * (SW - 2 * SPAD);
          const py = 12 + (1 - arr[i]) * (SH - 28);
          if (i === 0) sctx.moveTo(px, py); else sctx.lineTo(px, py);
        }
        sctx.stroke();
      }
      plotSeries(seq1, p.blue);
      if (showBfly) plotSeries(seq2, p.orange);
      sctx.fillStyle = p.inkMuted;
      sctx.font = "10.5px monospace";
      sctx.fillText("n = 0 .. 45" + (showBfly ? "  (blue: x₀, orange: x₀+0.0001)" : ""), SPAD + 4, SH - 4);

      // 3) Bifurcation diagram with live cursor
      if (!bifurcCache) buildBifurcationCache();
      const bctx = setupCanvas(bifurcCanvas, BW, BH);
      bctx.drawImage(bifurcCache, 0, 0);
      if (r >= 1.0 && r <= 4.0) {
        const pw = BW - BPAD_L - BPAD_R;
        const rx = BPAD_L + ((r - 1.0) / 3.0) * pw;
        bctx.strokeStyle = p.orange;
        bctx.lineWidth = 2;
        bctx.beginPath(); bctx.moveTo(rx, BPAD_T); bctx.lineTo(rx, BH - BPAD_B); bctx.stroke();
      }

      // Classify attractor regime by running 300 transient + inspecting last 64
      let x = x0;
      for (let i = 0; i < 300; i++) x = r * x * (1 - x);
      const unique = [];
      for (let i = 0; i < 64; i++) {
        x = r * x * (1 - x);
        if (!unique.some(function (u) { return Math.abs(u - x) < 0.002; })) {
          unique.push(x);
        }
      }
      unique.sort(function (u, v) { return u - v; });

      let regime = "";
      if (r < 1.0) regime = "Extinction (x → 0)";
      else if (unique.length === 1) {
        const multiplier = Math.abs(r * (1 - 2 * unique[0]));
        regime = multiplier <= 1 + 1e-6 ? "Stable Fixed Point (Period 1)" : "Unstable Fixed Point (exact hit)";
      } else if (unique.length <= 16) regime = "Periodic Orbit (Period " + unique.length + ")";
      else regime = "Deterministic Chaos!";

      document.getElementById("lab6Regime").textContent = regime;
      document.getElementById("lab6Attractor").textContent =
        unique.length <= 4
          ? unique.map(function (v) { return v.toFixed(3); }).join(", ")
          : unique.length + "+ values in [" + unique[0].toFixed(2) + ", " + unique[unique.length - 1].toFixed(2) + "]";
    }

    let draggingBifurc = false;
    function setRFromBifurc(ev) {
      const rect = bifurcCanvas.getBoundingClientRect();
      const px = ((ev.clientX - rect.left) / rect.width) * BW;
      const pw = BW - BPAD_L - BPAD_R;
      const frac = Math.max(0, Math.min(1, (px - BPAD_L) / pw));
      const newR = 1.0 + frac * 3.0;
      rSlider.value = newR.toFixed(3);
      drawChaos();
    }

    bifurcCanvas.addEventListener("pointerdown", function (ev) {
      draggingBifurc = true;
      bifurcCanvas.setPointerCapture && bifurcCanvas.setPointerCapture(ev.pointerId);
      setRFromBifurc(ev);
    });
    bifurcCanvas.addEventListener("pointermove", function (ev) { if (draggingBifurc) setRFromBifurc(ev); });
    bifurcCanvas.addEventListener("pointerup", function () { draggingBifurc = false; });

    [rSlider, x0Slider, butterflyCb].forEach(function (el) {
      el.addEventListener("input", drawChaos);
      el.addEventListener("change", drawChaos);
    });
    container.querySelectorAll("[data-rval]").forEach(function (btn) {
      btn.addEventListener("click", function () {
        rSlider.value = btn.getAttribute("data-rval");
        drawChaos();
      });
    });

    // --- Part 6B: Graph & Eulerian Path Explorer ---
    const graphCanvas = document.getElementById("lab6GraphCanvas");
    const modeSel = document.getElementById("lab6GraphMode");
    const GW = 580, GH = 380;

    let nodes = [];
    let edges = [];
    let nextNodeId = 1;
    let selectedNodeId = null;
    let draggingNodeId = null;
    let showTrace = false;

    function loadGraphPreset(name) {
      selectedNodeId = null;
      showTrace = false;
      if (name === "konigsberg") {
        // Real 7 bridges: North(deg 3), South(deg 3), East(deg 3), Island(deg 5)
        nodes = [
          { id: 1, label: "N", x: 290, y: 72 },
          { id: 2, label: "I", x: 245, y: 190 },
          { id: 3, label: "S", x: 290, y: 310 },
          { id: 4, label: "E", x: 430, y: 190 },
        ];
        edges = [
          { u: 1, v: 2 }, { u: 1, v: 2 },
          { u: 3, v: 2 }, { u: 3, v: 2 },
          { u: 1, v: 4 }, { u: 2, v: 4 }, { u: 3, v: 4 },
        ];
        nextNodeId = 5;
      } else if (name === "envelope") {
        nodes = [
          { id: 1, label: "A", x: 290, y: 65 },
          { id: 2, label: "B", x: 175, y: 165 },
          { id: 3, label: "C", x: 405, y: 165 },
          { id: 4, label: "D", x: 175, y: 310 },
          { id: 5, label: "E", x: 405, y: 310 },
        ];
        edges = [
          { u: 1, v: 2 }, { u: 1, v: 3 }, { u: 2, v: 3 },
          { u: 2, v: 4 }, { u: 3, v: 5 }, { u: 4, v: 5 },
          { u: 2, v: 5 }, { u: 3, v: 4 },
        ];
        nextNodeId = 6;
      } else if (name === "k4") {
        nodes = [
          { id: 1, label: "A", x: 290, y: 65 },
          { id: 2, label: "B", x: 160, y: 280 },
          { id: 3, label: "C", x: 420, y: 280 },
          { id: 4, label: "D", x: 290, y: 205 },
        ];
        edges = [
          { u: 1, v: 2 }, { u: 1, v: 3 }, { u: 1, v: 4 },
          { u: 2, v: 3 }, { u: 2, v: 4 }, { u: 3, v: 4 },
        ];
        nextNodeId = 5;
      } else if (name === "k5") {
        nodes = [];
        for (let i = 0; i < 5; i++) {
          const ang = -Math.PI / 2 + (2 * Math.PI * i) / 5;
          nodes.push({ id: i + 1, label: String.fromCharCode(65 + i), x: 290 + 130 * Math.cos(ang), y: 195 + 130 * Math.sin(ang) });
        }
        edges = [];
        for (let i = 1; i <= 5; i++) {
          for (let j = i + 1; j <= 5; j++) edges.push({ u: i, v: j });
        }
        nextNodeId = 6;
      } else if (name === "octa") {
        nodes = [
          { id: 1, label: "A", x: 290, y: 50 },
          { id: 2, label: "B", x: 130, y: 190 },
          { id: 3, label: "C", x: 245, y: 160 },
          { id: 4, label: "D", x: 335, y: 220 },
          { id: 5, label: "E", x: 450, y: 190 },
          { id: 6, label: "F", x: 290, y: 330 },
        ];
        edges = [
          { u: 1, v: 2 }, { u: 1, v: 3 }, { u: 1, v: 4 }, { u: 1, v: 5 },
          { u: 6, v: 2 }, { u: 6, v: 3 }, { u: 6, v: 4 }, { u: 6, v: 5 },
          { u: 2, v: 3 }, { u: 3, v: 5 }, { u: 5, v: 4 }, { u: 4, v: 2 },
        ];
        nextNodeId = 7;
      } else {
        nodes = [];
        edges = [];
        nextNodeId = 1;
      }
      drawGraph();
    }

    function getEdgeGeometry(e, idx) {
      const nu = nodes.find(function (n) { return n.id === e.u; });
      const nv = nodes.find(function (n) { return n.id === e.v; });
      if (!nu || !nv) return null;
      // Count parallel edges between same pair
      const pairKey = Math.min(e.u, e.v) + "-" + Math.max(e.u, e.v);
      const siblings = [];
      edges.forEach(function (other, j) {
        const k = Math.min(other.u, other.v) + "-" + Math.max(other.u, other.v);
        if (k === pairKey) siblings.push(j);
      });
      const posInGroup = siblings.indexOf(idx);
      const offsetIndex = posInGroup - (siblings.length - 1) / 2;

      const nMin = e.u <= e.v ? nu : nv;
      const nMax = e.u <= e.v ? nv : nu;
      const mx = (nMin.x + nMax.x) / 2;
      const my = (nMin.y + nMax.y) / 2;
      const dx = nMax.x - nMin.x;
      const dy = nMax.y - nMin.y;
      const len = Math.hypot(dx, dy) || 1;
      const nx = -dy / len;
      const ny = dx / len;
      const curve = offsetIndex * 36;
      const cx = mx + nx * curve;
      const cy = my + ny * curve;
      // Midpoint on quadratic Bézier at t=0.5
      const midX = 0.25 * nMin.x + 0.5 * cx + 0.25 * nMax.x;
      const midY = 0.25 * nMin.y + 0.5 * cy + 0.25 * nMax.y;
      return { nu: nMin, nv: nMax, cx: cx, cy: cy, midX: midX, midY: midY };
    }

    function drawGraph() {
      const ctx = setupCanvas(graphCanvas, GW, GH);
      const p = getPalette();
      const analysis = analyzeGraph(nodes, edges);

      ctx.fillStyle = p.bg;
      ctx.fillRect(0, 0, GW, GH);

      // Subtle dot grid
      ctx.fillStyle = p.border;
      for (let gx = 20; gx < GW; gx += 28) {
        for (let gy = 20; gy < GH; gy += 28) {
          ctx.fillRect(gx, gy, 1.5, 1.5);
        }
      }

      const traceStepMap = {};
      if (showTrace && analysis.eulerEdgeOrder) {
        analysis.eulerEdgeOrder.forEach(function (edgeIdx, step) {
          traceStepMap[edgeIdx] = step + 1;
        });
      }

      // Draw edges
      edges.forEach(function (e, idx) {
        const geom = getEdgeGeometry(e, idx);
        if (!geom) return;
        const stepNum = traceStepMap[idx];
        ctx.beginPath();
        ctx.moveTo(geom.nu.x, geom.nu.y);
        ctx.quadraticCurveTo(geom.cx, geom.cy, geom.nv.x, geom.nv.y);
        ctx.strokeStyle = stepNum ? p.purple : p.inkSec;
        ctx.lineWidth = stepNum ? 3.2 : 2.2;
        ctx.stroke();

        if (stepNum) {
          ctx.beginPath();
          ctx.arc(geom.midX, geom.midY, 10, 0, Math.PI * 2);
          ctx.fillStyle = p.purple;
          ctx.fill();
          ctx.fillStyle = "#ffffff";
          ctx.font = "700 10px monospace";
          ctx.textAlign = "center";
          ctx.textBaseline = "middle";
          ctx.fillText(String(stepNum), geom.midX, geom.midY);
        }
      });

      // Draw nodes
      nodes.forEach(function (n) {
        const d = analysis.deg[n.id] || 0;
        const isOdd = d % 2 === 1;
        const isSel = n.id === selectedNodeId;

        ctx.beginPath();
        ctx.arc(n.x, n.y, 19, 0, Math.PI * 2);
        ctx.fillStyle = isOdd ? p.orange : p.teal;
        ctx.fill();
        ctx.lineWidth = isSel ? 4 : 2.5;
        ctx.strokeStyle = isSel ? p.blue : p.bg;
        ctx.stroke();

        ctx.fillStyle = "#ffffff";
        ctx.font = "700 13px sans-serif";
        ctx.textAlign = "center";
        ctx.textBaseline = "middle";
        ctx.fillText(n.label, n.x, n.y - 3);
        ctx.font = "600 9.5px monospace";
        ctx.fillText("d=" + d, n.x, n.y + 9);
      });

      document.getElementById("lab6VE").textContent = "V = " + analysis.V + "  /  E = " + analysis.E;
      document.getElementById("lab6Hand").textContent = analysis.sumDeg + " = 2×" + analysis.E;
      document.getElementById("lab6Odd").textContent = String(analysis.oddCount);
      const verdictEl = document.getElementById("lab6EulerVerdict");
      verdictEl.innerHTML = "<strong>Euler Verdict:</strong> " + analysis.verdict;
      verdictEl.style.borderLeftColor =
        analysis.status === "circuit" || analysis.status === "path" ? p.success : analysis.status === "empty" ? p.blue : p.orange;

      const traceBtn = document.getElementById("lab6TraceBtn");
      traceBtn.disabled = !(analysis.status === "circuit" || analysis.status === "path");
    }

    function graphCoords(ev) {
      const rect = graphCanvas.getBoundingClientRect();
      return {
        x: ((ev.clientX - rect.left) / rect.width) * GW,
        y: ((ev.clientY - rect.top) / rect.height) * GH,
      };
    }

    function findNodeAt(pt) {
      return nodes.find(function (n) { return Math.hypot(n.x - pt.x, n.y - pt.y) <= 22; }) || null;
    }

    function findEdgeAt(pt) {
      for (let i = 0; i < edges.length; i++) {
        const g = getEdgeGeometry(edges[i], i);
        if (g && Math.hypot(g.midX - pt.x, g.midY - pt.y) <= 18) return i;
      }
      return -1;
    }

    graphCanvas.addEventListener("pointerdown", function (ev) {
      const pt = graphCoords(ev);
      const mode = modeSel.value;
      const hitNode = findNodeAt(pt);

      if (mode === "move") {
        if (hitNode) {
          draggingNodeId = hitNode.id;
          graphCanvas.setPointerCapture && graphCanvas.setPointerCapture(ev.pointerId);
        }
        return;
      }

      if (mode === "delete") {
        showTrace = false;
        if (hitNode) {
          nodes = nodes.filter(function (n) { return n.id !== hitNode.id; });
          edges = edges.filter(function (e) { return e.u !== hitNode.id && e.v !== hitNode.id; });
          if (selectedNodeId === hitNode.id) selectedNodeId = null;
          drawGraph();
          return;
        }
        const hitEdge = findEdgeAt(pt);
        if (hitEdge !== -1) {
          edges.splice(hitEdge, 1);
          drawGraph();
        }
        return;
      }

      // Build mode
      showTrace = false;
      if (hitNode) {
        if (selectedNodeId === null) {
          selectedNodeId = hitNode.id;
        } else if (selectedNodeId === hitNode.id) {
          selectedNodeId = null;
        } else {
          edges.push({ u: selectedNodeId, v: hitNode.id });
          selectedNodeId = null;
        }
        drawGraph();
      } else {
        const label = nextNodeId <= 26 ? String.fromCharCode(64 + nextNodeId) : "V" + nextNodeId;
        nodes.push({ id: nextNodeId++, label: label, x: Math.max(24, Math.min(GW - 24, pt.x)), y: Math.max(24, Math.min(GH - 24, pt.y)) });
        selectedNodeId = null;
        drawGraph();
      }
    });

    graphCanvas.addEventListener("pointermove", function (ev) {
      if (draggingNodeId === null) return;
      const pt = graphCoords(ev);
      const node = nodes.find(function (n) { return n.id === draggingNodeId; });
      if (node) {
        node.x = Math.max(24, Math.min(GW - 24, pt.x));
        node.y = Math.max(24, Math.min(GH - 24, pt.y));
        drawGraph();
      }
    });
    graphCanvas.addEventListener("pointerup", function () { draggingNodeId = null; });

    document.getElementById("lab6TraceBtn").addEventListener("click", function () { showTrace = true; drawGraph(); });
    document.getElementById("lab6ClearTrace").addEventListener("click", function () { showTrace = false; drawGraph(); });
    container.querySelectorAll("[data-gpreset]").forEach(function (btn) {
      btn.addEventListener("click", function () { loadGraphPreset(btn.getAttribute("data-gpreset")); });
    });

    subChaosBtn.addEventListener("click", function () {
      subChaosBtn.classList.add("active");
      subGraphBtn.classList.remove("active");
      chaosPane.style.display = "";
      graphPane.style.display = "none";
      drawChaos();
    });
    subGraphBtn.addEventListener("click", function () {
      subGraphBtn.classList.add("active");
      subChaosBtn.classList.remove("active");
      chaosPane.style.display = "none";
      graphPane.style.display = "";
      drawGraph();
    });

    drawChaos();
    loadGraphPreset("konigsberg");
    registerCleanup(function () {});
  }

  /* ========================================================================
     Public Lab Registry
     ======================================================================== */

  const LAB_MOUNT = {
    lab1: mountLab1,
    lab2: mountLab2,
    lab3: mountLab3,
    lab4: mountLab4,
    lab5: mountLab5,
    lab6: mountLab6,
  };

  window.MathAtlasLabs = {
    mount: function (labId, container) {
      cleanupCurrent();
      activeLabId = LAB_MOUNT[labId] ? labId : "lab1";
      activeContainer = container;
      LAB_MOUNT[activeLabId](container);
    },
    cleanup: cleanupCurrent,
    onThemeChange: function () {
      if (activeLabId && activeContainer && activeContainer.offsetParent !== null) {
        cleanupCurrent();
        LAB_MOUNT[activeLabId](activeContainer);
      }
    },
    // Export pure mathematical helpers for unit verification
    _math: {
      posMod: posMod,
      extGcd: extGcd,
      modInverse: modInverse,
      modPow: modPow,
      primeFactorize: primeFactorize,
      analyzeMatrix2x2: analyzeMatrix2x2,
      analyzeGraph: analyzeGraph,
      CALC_FUNCS: CALC_FUNCS,
    },
  };
})();
