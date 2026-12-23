/* ==========================================================================
   Complete Economics for Ryan — 8 Interactive Economic Simulators
   Pure vanilla JS + live inline SVG graphics. Zero external dependencies.
   ========================================================================== */

(function () {
  "use strict";

  const CATALOG = [
    {
      id: "lab-1",
      moduleNum: 1,
      shortName: "1. PPF & Opportunity Cost",
      title: "PPF & Opportunity Cost Explorer",
      summary: "Slide along a bowed-out Production Possibilities Frontier, test inefficiency vs. growth, and see increasing marginal opportunity cost live.",
    },
    {
      id: "lab-2",
      moduleNum: 2,
      shortName: "2. Supply, Demand & Policy",
      title: "Supply, Demand & Policy Lab",
      summary: "Shift demand and supply curves, test price ceilings, price floors, and per-unit taxes, and watch equilibrium, surpluses, and deadweight loss update.",
    },
    {
      id: "lab-3",
      moduleNum: 3,
      shortName: "3. Monopoly & Externalities",
      title: "Market Structure & Externality Lab",
      summary: "Compare Perfect Competition against Monopoly pricing, then dial a Pigouvian pollution tax to eliminate externality deadweight loss.",
    },
    {
      id: "lab-4",
      moduleNum: 4,
      shortName: "4. Growth & Inflation",
      title: "Economic Growth (Rule of 70) & Inflation Machine",
      summary: "Race two countries over 50 years using the Rule of 70, and test how inflation quietly erodes $100 over time.",
    },
    {
      id: "lab-5",
      moduleNum: 5,
      shortName: "5. Central Bank & Money",
      title: "Central Bank & Money Multiplier Console",
      summary: "Watch fractional-reserve banking multiply a $1,000 deposit, then steer interest rates and fiscal policy to achieve a soft landing.",
    },
    {
      id: "lab-6",
      moduleNum: 6,
      shortName: "6. Comparative Advantage",
      title: "Comparative Advantage Trade Lab",
      summary: "Even when one country is better at everything, watch specialization and fair terms of trade push BOTH countries outside their own PPFs.",
    },
    {
      id: "lab-7",
      moduleNum: 7,
      shortName: "7. Game Theory & Compounding",
      title: "Game Theory & Teen Compound Interest Lab",
      summary: "Play repeated Prisoner's Dilemma against classic strategies, then compare starting investing at age 14 vs. 24 vs. 34.",
    },
    {
      id: "lab-8",
      moduleNum: 8,
      shortName: "8. News Claim Analyzer",
      title: "Economist's News Claim Analyzer",
      summary: "Stress-test 6 realistic headlines using the 5-question economist's critical-thinking checklist.",
    },
  ];

  // Utility formatting helpers
  function fmtMoney(n, decimals) {
    const d = decimals === undefined ? 0 : decimals;
    const sign = n < 0 ? "-" : "";
    const abs = Math.abs(n);
    return (
      sign +
      "$" +
      abs.toLocaleString("en-US", {
        minimumFractionDigits: d,
        maximumFractionDigits: d,
      })
    );
  }

  function fmtNum(n, decimals) {
    const d = decimals === undefined ? 1 : decimals;
    return Number(n).toLocaleString("en-US", {
      minimumFractionDigits: d,
      maximumFractionDigits: d,
    });
  }

  function esc(str) {
    return String(str)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;");
  }

  function labShellHtml(meta, bodyHtml) {
    return (
      '<div class="lab-stage">' +
      '<div class="lab-header">' +
      "<div>" +
      '<span class="pill pill-accent">Module ' + meta.moduleNum + " Interactive Lab</span>" +
      "<h2>" + esc(meta.title) + "</h2>" +
      "<p>" + esc(meta.summary) + "</p>" +
      "</div>" +
      '<button type="button" class="btn btn-sm btn-soft" data-jump-module="' + meta.moduleNum + '">Read Module ' + meta.moduleNum + " &rarr;</button>" +
      "</div>" +
      bodyHtml +
      "</div>"
    );
  }

  /* ========================================================================
     LAB 1: PPF & Opportunity Cost Explorer
     ======================================================================== */
  function mountLab1(container, meta, onInteract) {
    const state = {
      allocPct: 55, // % of max X along the curve
      effPct: 100, // 65% to 115% (inside / on / outside)
      tech: "base", // base | both | pizza | robot
    };

    const TECH_PRESETS = {
      base: { label: "Current Tech", tx: 1.0, ty: 1.0 },
      both: { label: "Broad Tech Boost (+25%)", tx: 1.25, ty: 1.25 },
      pizza: { label: "Faster Ovens (+30% Pizza)", tx: 1.3, ty: 1.0 },
      robot: { label: "AI Robotics (+30% Robots)", tx: 1.0, ty: 1.3 },
    };

    container.innerHTML = labShellHtml(
      meta,
      '<div class="lab-grid">' +
        '<div class="lab-controls">' +
          '<div class="control-group">' +
            '<label class="control-label" for="l1Alloc"><span>Pizza Production Mix</span><span class="control-val" id="l1AllocVal"></span></label>' +
            '<input id="l1Alloc" type="range" min="0" max="100" step="1" value="55" />' +
            '<span class="control-hint">Slide right to shift workers &amp; ovens from Robots to Pizzas.</span>' +
          "</div>" +
          '<div class="control-group">' +
            '<label class="control-label" for="l1Eff"><span>Resource Use (Point Position)</span><span class="control-val" id="l1EffVal"></span></label>' +
            '<input id="l1Eff" type="range" min="65" max="115" step="5" value="100" />' +
            '<span class="control-hint">&lt;100% = Unemployment/Waste · 100% = Efficient · &gt;100% = Unattainable</span>' +
          "</div>" +
          '<div class="control-group">' +
            '<div class="control-label"><span>Technology / Growth Shift</span></div>' +
            '<div class="preset-row" id="l1TechBtns"></div>' +
          "</div>" +
          '<button type="button" class="btn btn-sm" id="l1Reset">Reset Explorer</button>' +
        "</div>" +
        '<div class="lab-visual-col">' +
          '<div class="svg-card" id="l1SvgWrap"></div>' +
          '<div class="metrics-grid" id="l1Metrics"></div>' +
          '<div class="insight-banner" id="l1Insight"></div>' +
        "</div>" +
      "</div>"
    );

    const allocInput = container.querySelector("#l1Alloc");
    const effInput = container.querySelector("#l1Eff");
    const techBtnsWrap = container.querySelector("#l1TechBtns");

    function renderTechButtons() {
      techBtnsWrap.innerHTML = Object.keys(TECH_PRESETS)
        .map(function (k) {
          return (
            '<button type="button" class="preset-btn' +
            (state.tech === k ? " active" : "") +
            '" data-tech="' + k + '">' +
            esc(TECH_PRESETS[k].label) +
            "</button>"
          );
        })
        .join("");
    }

    function update() {
      const tp = TECH_PRESETS[state.tech];
      const baseMaxX = 100;
      const baseMaxY = 50;
      const maxX = baseMaxX * tp.tx;
      const maxY = baseMaxY * tp.ty;

      // Point on frontier for current allocation
      const xFrac = state.allocPct / 100;
      const fx = xFrac * maxX;
      const fy = maxY * Math.sqrt(Math.max(0, 1 - xFrac * xFrac));

      // Actual chosen point scaled by efficiency
      const scale = state.effPct / 100;
      const px = fx * scale;
      const py = fy * scale;

      // Exact step marginal opportunity cost along the active frontier (+10 pizzas or last 10)
      const stepX = 10;
      let x1 = fx;
      let x2 = fx + stepX;
      if (x2 > maxX) {
        x2 = maxX;
        x1 = Math.max(0, maxX - stepX);
      }
      const y1 = maxY * Math.sqrt(Math.max(0, 1 - Math.pow(x1 / maxX, 2)));
      const y2 = maxY * Math.sqrt(Math.max(0, 1 - Math.pow(x2 / maxX, 2)));
      const robotsGivenUp = y1 - y2;
      const actualDx = Math.max(0.001, x2 - x1);
      const mocPerPizza = robotsGivenUp / actualDx;

      // Classify point relative to current frontier (x/maxX)^2 + (y/maxY)^2
      const normDist = Math.pow(px / maxX, 2) + Math.pow(py / maxY, 2);
      let statusLabel = "Efficient (On PPF)";
      let statusCls = "accent";
      if (normDist < 0.99) {
        statusLabel = "Inefficient (Inside)";
        statusCls = "orange";
      } else if (normDist > 1.01) {
        statusLabel = "Unattainable (Outside)";
        statusCls = "danger";
      }

      container.querySelector("#l1AllocVal").textContent = Math.round(fx) + " / " + Math.round(maxX) + " Pizzas";
      container.querySelector("#l1EffVal").textContent = state.effPct + "%";

      // Build SVG (domain X: 0..140, Y: 0..72)
      const W = 540, H = 310, padL = 54, padR = 24, padT = 22, padB = 44;
      const plotW = W - padL - padR;
      const plotH = H - padT - padB;
      const domX = 140, domY = 72;
      const sx = function (x) { return padL + (x / domX) * plotW; };
      const sy = function (y) { return padT + plotH - (y / domY) * plotH; };

      function curvePath(mx, my) {
        const pts = [];
        for (let i = 0; i <= 60; i++) {
          const t = i / 60;
          const xv = t * mx;
          const yv = my * Math.sqrt(Math.max(0, 1 - t * t));
          pts.push((i === 0 ? "M" : "L") + sx(xv).toFixed(1) + " " + sy(yv).toFixed(1));
        }
        return pts.join(" ");
      }

      const basePath = curvePath(baseMaxX, baseMaxY);
      const activePath = curvePath(maxX, maxY);
      const activeArea = activePath + " L " + sx(0).toFixed(1) + " " + sy(0).toFixed(1) + " Z";

      // Grid lines
      let grid = "";
      for (let gx = 0; gx <= 140; gx += 20) {
        grid += '<line x1="' + sx(gx) + '" y1="' + sy(0) + '" x2="' + sx(gx) + '" y2="' + sy(domY) + '" stroke="var(--chart-grid)" stroke-width="1"/>';
        grid += '<text x="' + sx(gx) + '" y="' + (H - 22) + '" text-anchor="middle" font-size="11" fill="var(--chart-axis)">' + gx + "</text>";
      }
      for (let gy = 0; gy <= 70; gy += 10) {
        grid += '<line x1="' + sx(0) + '" y1="' + sy(gy) + '" x2="' + sx(domX) + '" y2="' + sy(gy) + '" stroke="var(--chart-grid)" stroke-width="1"/>';
        grid += '<text x="' + (padL - 8) + '" y="' + (sy(gy) + 4) + '" text-anchor="end" font-size="11" fill="var(--chart-axis)">' + gy + "</text>";
      }

      const dotColor = normDist > 1.01 ? "var(--chart-rose)" : normDist < 0.99 ? "var(--chart-orange)" : "var(--chart-teal)";

      // Step triangle showing marginal opportunity cost on frontier
      const stepVisual =
        state.effPct === 100
          ? '<path d="M ' + sx(x1).toFixed(1) + " " + sy(y1).toFixed(1) +
            " L " + sx(x1).toFixed(1) + " " + sy(y2).toFixed(1) +
            " L " + sx(x2).toFixed(1) + " " + sy(y2).toFixed(1) +
            '" fill="none" stroke="var(--chart-amber)" stroke-width="2.2" stroke-dasharray="4 3"/>'
          : "";

      const lblRight = sx(px) > W - 135;
      const lblX = lblRight ? sx(px) - 10 : sx(px) + 10;
      const lblAnchor = lblRight ? "end" : "start";

      const svg =
        '<svg class="sim-svg" viewBox="0 0 ' + W + " " + H + '" role="img" aria-label="Production Possibilities Frontier chart">' +
        grid +
        '<line x1="' + sx(0) + '" y1="' + sy(0) + '" x2="' + sx(domX) + '" y2="' + sy(0) + '" stroke="var(--chart-axis)" stroke-width="1.6"/>' +
        '<line x1="' + sx(0) + '" y1="' + sy(0) + '" x2="' + sx(0) + '" y2="' + sy(domY) + '" stroke="var(--chart-axis)" stroke-width="1.6"/>' +
        '<path d="' + activeArea + '" fill="var(--chart-teal-fill)"/>' +
        (state.tech !== "base"
          ? '<path d="' + basePath + '" fill="none" stroke="var(--text-muted)" stroke-width="2" stroke-dasharray="6 4"/>' +
            '<text x="' + sx(baseMaxX * 0.62) + '" y="' + (sy(baseMaxY * 0.78) + 14) + '" font-size="11" fill="var(--text-muted)">Old PPF</text>'
          : "") +
        '<path d="' + activePath + '" fill="none" stroke="var(--chart-teal)" stroke-width="3"/>' +
        stepVisual +
        '<line x1="' + sx(px) + '" y1="' + sy(0) + '" x2="' + sx(px) + '" y2="' + sy(py) + '" stroke="' + dotColor + '" stroke-width="1.2" stroke-dasharray="3 3"/>' +
        '<line x1="' + sx(0) + '" y1="' + sy(py) + '" x2="' + sx(px) + '" y2="' + sy(py) + '" stroke="' + dotColor + '" stroke-width="1.2" stroke-dasharray="3 3"/>' +
        '<circle cx="' + sx(px).toFixed(1) + '" cy="' + sy(py).toFixed(1) + '" r="6.5" fill="' + dotColor + '" stroke="var(--bg)" stroke-width="2.2"/>' +
        '<text x="' + lblX.toFixed(1) + '" y="' + Math.max(20, sy(py) - 8).toFixed(1) + '" text-anchor="' + lblAnchor + '" font-size="11.5" font-weight="700" fill="' + dotColor + '">(' + fmtNum(px, 1) + " P, " + fmtNum(py, 1) + " R)</text>" +
        '<text x="' + (padL + plotW / 2) + '" y="' + (H - 5) + '" text-anchor="middle" font-size="12" font-weight="600" fill="var(--text)">Pizzas Produced</text>' +
        '<text x="16" y="' + (padT + plotH / 2) + '" text-anchor="middle" font-size="12" font-weight="600" fill="var(--text)" transform="rotate(-90 16 ' + (padT + plotH / 2) + ')">Robots Produced</text>' +
        "</svg>";

      container.querySelector("#l1SvgWrap").innerHTML = svg;

      container.querySelector("#l1Metrics").innerHTML =
        '<div class="metric-box ' + statusCls + '"><div class="m-lbl">Point Status</div><div class="m-val" style="font-size:0.95rem">' + statusLabel + "</div></div>" +
        '<div class="metric-box"><div class="m-lbl">Pizzas / Robots</div><div class="m-val">' + fmtNum(px, 1) + " / " + fmtNum(py, 1) + "</div></div>" +
        '<div class="metric-box orange"><div class="m-lbl">Next 10 Pizzas Cost</div><div class="m-val">' + fmtNum(robotsGivenUp, 1) + " Robots</div></div>" +
        '<div class="metric-box blue"><div class="m-lbl">Marginal Opp. Cost</div><div class="m-val">' + fmtNum(mocPerPizza, 2) + " R/Pizza</div></div>";

      const ins = container.querySelector("#l1Insight");
      ins.className = "insight-banner" + (normDist > 1.01 ? " danger" : normDist < 0.99 ? " warn" : "");
      if (normDist > 1.01) {
        ins.innerHTML =
          "<strong>Unattainable right now!</strong> Producing " + fmtNum(px, 1) + " Pizzas and " + fmtNum(py, 1) +
          " Robots lies outside the current frontier. Click <strong>Broad Tech Boost (+25%)</strong> to expand the PPF outward and make this point reachable!";
      } else if (normDist < 0.99) {
        ins.innerHTML =
          "<strong>Inside the PPF (Inefficient):</strong> Resources are sitting idle (like unemployment). The economy could make <strong>" +
          fmtNum(fx - px, 1) + " more Pizzas AND " + fmtNum(fy - py, 1) + " more Robots</strong> with zero trade-off just by using existing resources fully.";
      } else {
        const slopeNote =
          state.allocPct < 30
            ? "Because you are currently making mostly Robots, shifting a few oven-friendly workers into Pizza costs very few Robots."
            : state.allocPct > 75
            ? "Notice how steep the opportunity cost gets! Now you have to pull your best robotics engineers into making Pizza, giving up " + fmtNum(robotsGivenUp, 1) + " Robots just for 10 more Pizzas."
            : "Every point on the curve is productively efficient — you cannot get more Pizzas without giving up Robots. Watch the amber step get steeper as you slide further right (Law of Increasing Opportunity Cost).";
        ins.innerHTML = "<strong>On the Frontier:</strong> " + slopeNote;
      }
    }

    allocInput.addEventListener("input", function () {
      state.allocPct = Number(allocInput.value);
      update();
      onInteract(meta.id);
    });
    effInput.addEventListener("input", function () {
      state.effPct = Number(effInput.value);
      update();
      onInteract(meta.id);
    });
    techBtnsWrap.addEventListener("click", function (e) {
      const btn = e.target.closest("[data-tech]");
      if (!btn) return;
      state.tech = btn.getAttribute("data-tech");
      renderTechButtons();
      update();
      onInteract(meta.id);
    });
    container.querySelector("#l1Reset").addEventListener("click", function () {
      state.allocPct = 55;
      state.effPct = 100;
      state.tech = "base";
      allocInput.value = "55";
      effInput.value = "100";
      renderTechButtons();
      update();
    });

    renderTechButtons();
    update();
  }

  /* ========================================================================
     LAB 2: Supply, Demand & Policy Lab
     ======================================================================== */
  function mountLab2(container, meta, onInteract) {
    const state = {
      dShift: 0, // -20..+20 => a = 100 + dShift
      sShift: 0, // -20..+20 => c = 20 - sShift
      policy: "none", // none | ceiling | floor | tax
      ceiling: 42,
      floor: 76,
      tax: 20,
    };

    container.innerHTML = labShellHtml(
      meta,
      '<div class="lab-grid">' +
        '<div class="lab-controls">' +
          '<div class="control-group">' +
            '<label class="control-label" for="l2D"><span>Demand Shift (&Delta;D)</span><span class="control-val" id="l2DVal">0</span></label>' +
            '<input id="l2D" type="range" min="-20" max="20" step="2" value="0" />' +
            '<span class="control-hint">Right (+): higher income, viral trend, more buyers.</span>' +
          "</div>" +
          '<div class="control-group">' +
            '<label class="control-label" for="l2S"><span>Supply Shift (&Delta;S)</span><span class="control-val" id="l2SVal">0</span></label>' +
            '<input id="l2S" type="range" min="-20" max="20" step="2" value="0" />' +
            '<span class="control-hint">Right (+): cheaper inputs, better tech, more sellers.</span>' +
          "</div>" +
          '<div class="control-group">' +
            '<div class="control-label"><span>Government Policy</span></div>' +
            '<div class="preset-row" id="l2PolicyBtns">' +
              '<button type="button" class="preset-btn active" data-pol="none">Free Market</button>' +
              '<button type="button" class="preset-btn" data-pol="ceiling">Price Ceiling</button>' +
              '<button type="button" class="preset-btn" data-pol="floor">Price Floor</button>' +
              '<button type="button" class="preset-btn" data-pol="tax">Per-Unit Tax</button>' +
            "</div>" +
          "</div>" +
          '<div class="control-group hidden" id="l2ParamWrap">' +
            '<label class="control-label" for="l2Param"><span id="l2ParamLbl">Policy Level</span><span class="control-val" id="l2ParamVal"></span></label>' +
            '<input id="l2Param" type="range" min="10" max="95" step="2" value="42" />' +
          "</div>" +
          '<button type="button" class="btn btn-sm" id="l2Reset">Reset Market</button>' +
        "</div>" +
        '<div class="lab-visual-col">' +
          '<div class="svg-card" id="l2SvgWrap"></div>' +
          '<div class="metrics-grid" id="l2Metrics"></div>' +
          '<div class="insight-banner" id="l2Insight"></div>' +
        "</div>" +
      "</div>"
    );

    const dIn = container.querySelector("#l2D");
    const sIn = container.querySelector("#l2S");
    const polWrap = container.querySelector("#l2PolicyBtns");
    const paramWrap = container.querySelector("#l2ParamWrap");
    const paramLbl = container.querySelector("#l2ParamLbl");
    const paramVal = container.querySelector("#l2ParamVal");
    const paramIn = container.querySelector("#l2Param");

    function syncPolicyControl() {
      polWrap.querySelectorAll("[data-pol]").forEach(function (b) {
        b.classList.toggle("active", b.getAttribute("data-pol") === state.policy);
      });
      if (state.policy === "none") {
        paramWrap.classList.add("hidden");
      } else {
        paramWrap.classList.remove("hidden");
        if (state.policy === "ceiling") {
          paramLbl.textContent = "Price Ceiling (Max Legal Price)";
          paramIn.min = "10";
          paramIn.max = "96";
          paramIn.step = "2";
          paramIn.value = String(state.ceiling);
        } else if (state.policy === "floor") {
          paramLbl.textContent = "Price Floor (Min Legal Price)";
          paramIn.min = "20";
          paramIn.max = "106";
          paramIn.step = "2";
          paramIn.value = String(state.floor);
        } else {
          paramLbl.textContent = "Per-Unit Excise Tax";
          paramIn.min = "0";
          paramIn.max = "50";
          paramIn.step = "2";
          paramIn.value = String(state.tax);
        }
      }
    }

    function update() {
      const a = 100 + state.dShift; // P_d(Q) = a - Q
      const c = 20 - state.sShift; // P_s(Q) = c + Q
      const qEq = (a - c) / 2;
      const pEq = (a + c) / 2;

      container.querySelector("#l2DVal").textContent = (state.dShift > 0 ? "+" : "") + state.dShift;
      container.querySelector("#l2SVal").textContent = (state.sShift > 0 ? "+" : "") + state.sShift;

      let qTraded = qEq;
      let pBuyer = pEq;
      let pSeller = pEq;
      let cs = 0.5 * (a - pEq) * qEq;
      let ps = 0.5 * (pEq - c) * qEq;
      let taxRev = 0;
      let dwl = 0;
      let imbalanceLabel = "Balanced";
      let imbalanceAmt = 0;
      let insightText = "";
      let insightTone = "";
      let extraOverlay = "";

      const W = 540, H = 320, padL = 54, padR = 24, padT = 20, padB = 42;
      const plotW = W - padL - padR;
      const plotH = H - padT - padB;
      const domQ = 100, domP = 120;
      const sx = function (q) { return padL + (q / domQ) * plotW; };
      const sy = function (p) { return padT + plotH - (p / domP) * plotH; };

      let csPoly = "";
      let psPoly = "";
      let taxRect = "";
      let dwlPoly = "";

      function polyPts(arr) {
        return arr.map(function (pt) { return sx(pt[0]).toFixed(1) + "," + sy(pt[1]).toFixed(1); }).join(" ");
      }

      if (state.policy === "none") {
        csPoly = polyPts([[0, a], [qEq, pEq], [0, pEq]]);
        psPoly = polyPts([[0, c], [qEq, pEq], [0, pEq]]);
        insightText =
          "<strong>Free-Market Equilibrium:</strong> At <strong>P* = " + fmtMoney(pEq, 1) +
          "</strong> and <strong>Q* = " + fmtNum(qEq, 1) +
          "</strong>, buyers' willingness to pay equals sellers' marginal cost. Total surplus is maximized at <strong>" +
          fmtMoney(cs + ps, 0) + "</strong> with zero deadweight loss.";
      } else if (state.policy === "ceiling") {
        paramVal.textContent = fmtMoney(state.ceiling, 0);
        const pc = state.ceiling;
        extraOverlay +=
          '<line x1="' + sx(0) + '" y1="' + sy(pc) + '" x2="' + sx(domQ) + '" y2="' + sy(pc) +
          '" stroke="var(--chart-rose)" stroke-width="2" stroke-dasharray="6 4"/>' +
          '<text x="' + (sx(domQ) - 4) + '" y="' + (sy(pc) - 6) + '" text-anchor="end" font-size="11" font-weight="700" fill="var(--chart-rose)">Ceiling ' + fmtMoney(pc) + "</text>";

        if (pc >= pEq) {
          csPoly = polyPts([[0, a], [qEq, pEq], [0, pEq]]);
          psPoly = polyPts([[0, c], [qEq, pEq], [0, pEq]]);
          insightTone = "success";
          insightText =
            "<strong>Non-Binding Price Ceiling!</strong> Because the legal cap (" + fmtMoney(pc) +
            ") is at or above equilibrium (" + fmtMoney(pEq, 1) + "), the market ignores it and trades normally at " + fmtMoney(pEq, 1) + ".";
        } else {
          const qs = Math.max(0, pc - c);
          const qd = Math.max(0, a - pc);
          qTraded = Math.min(qs, qEq);
          pBuyer = pc;
          pSeller = pc;
          const pWtp = a - qTraded;
          imbalanceLabel = "Shortage";
          imbalanceAmt = Math.max(0, qd - qs);
          cs = 0.5 * ((a - pc) + (pWtp - pc)) * qTraded;
          ps = 0.5 * (pc - c) * qTraded;
          dwl = 0.5 * (pWtp - (c + qTraded)) * (qEq - qTraded);

          if (qTraded > 0) {
            csPoly = polyPts([[0, a], [qTraded, pWtp], [qTraded, pc], [0, pc]]);
            psPoly = polyPts([[0, c], [qTraded, pc], [0, pc]]);
          }
          dwlPoly = polyPts([[qTraded, pWtp], [qEq, pEq], [qTraded, c + qTraded]]);

          // Shortage bracket
          const qdClip = Math.min(domQ, qd);
          extraOverlay +=
            '<line x1="' + sx(qTraded) + '" y1="' + (sy(pc) + 10) + '" x2="' + sx(qdClip) + '" y2="' + (sy(pc) + 10) +
            '" stroke="var(--chart-rose)" stroke-width="2.6"/>' +
            '<text x="' + sx((qTraded + qdClip) / 2) + '" y="' + (sy(pc) + 23) + '" text-anchor="middle" font-size="11" font-weight="700" fill="var(--chart-rose)">Shortage: ' + fmtNum(imbalanceAmt, 1) + "</text>";

          insightTone = "warn";
          insightText =
            "<strong>Binding Price Ceiling!</strong> At " + fmtMoney(pc) + ", buyers want <strong>" + fmtNum(qd, 1) +
            "</strong> units, but sellers only supply <strong>" + fmtNum(qs, 1) +
            "</strong> — creating a <strong>shortage of " + fmtNum(imbalanceAmt, 1) +
            " units</strong> and <strong>" + fmtMoney(dwl, 0) + "</strong> of deadweight loss from trades that never happen.";
        }
      } else if (state.policy === "floor") {
        paramVal.textContent = fmtMoney(state.floor, 0);
        const pf = state.floor;
        extraOverlay +=
          '<line x1="' + sx(0) + '" y1="' + sy(pf) + '" x2="' + sx(domQ) + '" y2="' + sy(pf) +
          '" stroke="var(--chart-amber)" stroke-width="2" stroke-dasharray="6 4"/>' +
          '<text x="' + (sx(domQ) - 4) + '" y="' + (sy(pf) - 6) + '" text-anchor="end" font-size="11" font-weight="700" fill="var(--chart-amber)">Floor ' + fmtMoney(pf) + "</text>";

        if (pf <= pEq) {
          csPoly = polyPts([[0, a], [qEq, pEq], [0, pEq]]);
          psPoly = polyPts([[0, c], [qEq, pEq], [0, pEq]]);
          insightTone = "success";
          insightText =
            "<strong>Non-Binding Price Floor!</strong> Because the minimum price (" + fmtMoney(pf) +
            ") is at or below equilibrium (" + fmtMoney(pEq, 1) + "), the market already pays more and stays unaffected.";
        } else {
          const qd = Math.max(0, a - pf);
          const qs = Math.max(0, pf - c);
          qTraded = Math.min(qd, qEq);
          pBuyer = pf;
          pSeller = pf;
          const pMc = c + qTraded;
          imbalanceLabel = "Surplus";
          imbalanceAmt = Math.max(0, qs - qd);
          cs = 0.5 * (a - pf) * qTraded;
          ps = 0.5 * ((pf - c) + (pf - pMc)) * qTraded;
          dwl = 0.5 * ((a - qTraded) - pMc) * (qEq - qTraded);

          if (qTraded > 0) {
            csPoly = polyPts([[0, a], [qTraded, pf], [0, pf]]);
            psPoly = polyPts([[0, c], [qTraded, pMc], [qTraded, pf], [0, pf]]);
          }
          dwlPoly = polyPts([[qTraded, a - qTraded], [qEq, pEq], [qTraded, pMc]]);

          const qsClip = Math.min(domQ, qs);
          extraOverlay +=
            '<line x1="' + sx(qTraded) + '" y1="' + (sy(pf) - 10) + '" x2="' + sx(qsClip) + '" y2="' + (sy(pf) - 10) +
            '" stroke="var(--chart-amber)" stroke-width="2.6"/>' +
            '<text x="' + sx((qTraded + qsClip) / 2) + '" y="' + (sy(pf) - 16) + '" text-anchor="middle" font-size="11" font-weight="700" fill="var(--chart-amber)">Surplus: ' + fmtNum(imbalanceAmt, 1) + "</text>";

          insightTone = "warn";
          insightText =
            "<strong>Binding Price Floor!</strong> At " + fmtMoney(pf) + ", sellers offer <strong>" + fmtNum(qs, 1) +
            "</strong> units, but buyers only purchase <strong>" + fmtNum(qd, 1) +
            "</strong> — leaving an unsold <strong>surplus of " + fmtNum(imbalanceAmt, 1) +
            " units</strong> and <strong>" + fmtMoney(dwl, 0) + "</strong> of deadweight loss.";
        }
      } else {
        // Per-unit tax
        paramVal.textContent = fmtMoney(state.tax, 0) + " / unit";
        const t = state.tax;
        qTraded = Math.max(0, (a - c - t) / 2);
        pBuyer = a - qTraded;
        pSeller = c + qTraded;
        const effectiveTax = pBuyer - pSeller;
        cs = 0.5 * (a - pBuyer) * qTraded;
        ps = 0.5 * (pSeller - c) * qTraded;
        taxRev = effectiveTax * qTraded;
        dwl = 0.5 * effectiveTax * (qEq - qTraded);

        if (qTraded > 0) {
          csPoly = polyPts([[0, a], [qTraded, pBuyer], [0, pBuyer]]);
          psPoly = polyPts([[0, c], [qTraded, pSeller], [0, pSeller]]);
          taxRect =
            '<rect x="' + sx(0).toFixed(1) + '" y="' + sy(pBuyer).toFixed(1) +
            '" width="' + (sx(qTraded) - sx(0)).toFixed(1) +
            '" height="' + (sy(pSeller) - sy(pBuyer)).toFixed(1) +
            '" fill="var(--chart-teal-fill)" stroke="var(--chart-teal)" stroke-width="1"/>';
        }
        if (t > 0) {
          dwlPoly = polyPts([[qTraded, pBuyer], [qEq, pEq], [qTraded, pSeller]]);
          // Shifted S + Tax curve
          const qEndSt = Math.min(domQ, domP - (c + t));
          extraOverlay +=
            '<line x1="' + sx(0) + '" y1="' + sy(Math.min(domP, c + t)) + '" x2="' + sx(Math.max(0, qEndSt)) + '" y2="' + sy(Math.min(domP, c + t + Math.max(0, qEndSt))) +
            '" stroke="var(--chart-orange)" stroke-width="1.8" stroke-dasharray="5 4"/>';
        }
        insightTone = t > 0 ? "warn" : "";
        insightText =
          t === 0
            ? "<strong>Zero Tax:</strong> Slide the per-unit tax up to see a tax wedge split the buyer price and seller price!"
            : "<strong>Per-Unit Tax Wedge (" + fmtMoney(t) + "):</strong> Buyers pay <strong>" + fmtMoney(pBuyer, 1) +
              "</strong> (+" + fmtMoney(pBuyer - pEq, 1) + "), sellers keep <strong>" + fmtMoney(pSeller, 1) +
              "</strong> (-" + fmtMoney(pEq - pSeller, 1) + "). Government collects <strong>" + fmtMoney(taxRev, 0) +
              "</strong>, while shrinking quantity from " + fmtNum(qEq, 1) + " to " + fmtNum(qTraded, 1) +
              " causes <strong>" + fmtMoney(dwl, 0) + "</strong> of deadweight loss.";
      }

      // Draw Grid & Curves
      let grid = "";
      for (let gq = 0; gq <= 100; gq += 20) {
        grid += '<line x1="' + sx(gq) + '" y1="' + sy(0) + '" x2="' + sx(gq) + '" y2="' + sy(domP) + '" stroke="var(--chart-grid)" stroke-width="1"/>';
        grid += '<text x="' + sx(gq) + '" y="' + (H - 22) + '" text-anchor="middle" font-size="11" fill="var(--chart-axis)">' + gq + "</text>";
      }
      for (let gp = 0; gp <= 120; gp += 20) {
        grid += '<line x1="' + sx(0) + '" y1="' + sy(gp) + '" x2="' + sx(domQ) + '" y2="' + sy(gp) + '" stroke="var(--chart-grid)" stroke-width="1"/>';
        grid += '<text x="' + (padL - 8) + '" y="' + (sy(gp) + 4) + '" text-anchor="end" font-size="11" fill="var(--chart-axis)">$' + gp + "</text>";
      }

      // Clip demand & supply endpoints to plot box [0..100] x [0..120]
      const dQ1 = Math.max(0, a - domP), dP1 = a - dQ1;
      const dQ2 = Math.min(domQ, a), dP2 = a - dQ2;
      const sQ1 = 0, sP1 = c;
      const sQ2 = Math.min(domQ, domP - c), sP2 = c + sQ2;

      const svg =
        '<svg class="sim-svg" viewBox="0 0 ' + W + " " + H + '" role="img" aria-label="Supply and Demand chart">' +
        grid +
        (csPoly ? '<polygon points="' + csPoly + '" fill="var(--chart-blue-fill)"/>' : "") +
        (psPoly ? '<polygon points="' + psPoly + '" fill="var(--chart-orange-fill)"/>' : "") +
        taxRect +
        (dwlPoly ? '<polygon points="' + dwlPoly + '" fill="var(--chart-rose-fill)"/>' : "") +
        '<line x1="' + sx(0) + '" y1="' + sy(0) + '" x2="' + sx(domQ) + '" y2="' + sy(0) + '" stroke="var(--chart-axis)" stroke-width="1.6"/>' +
        '<line x1="' + sx(0) + '" y1="' + sy(0) + '" x2="' + sx(0) + '" y2="' + sy(domP) + '" stroke="var(--chart-axis)" stroke-width="1.6"/>' +
        '<line x1="' + sx(dQ1) + '" y1="' + sy(dP1) + '" x2="' + sx(dQ2) + '" y2="' + sy(dP2) + '" stroke="var(--chart-blue)" stroke-width="2.8"/>' +
        '<line x1="' + sx(sQ1) + '" y1="' + sy(sP1) + '" x2="' + sx(sQ2) + '" y2="' + sy(sP2) + '" stroke="var(--chart-orange)" stroke-width="2.8"/>' +
        '<text x="' + (sx(dQ2) - 10) + '" y="' + Math.max(18, sy(dP2) - 8) + '" font-size="12" font-weight="700" fill="var(--chart-blue)">D</text>' +
        '<text x="' + (sx(sQ2) - 10) + '" y="' + Math.max(18, sy(sP2) + 16) + '" font-size="12" font-weight="700" fill="var(--chart-orange)">S</text>' +
        extraOverlay +
        '<circle cx="' + sx(qEq) + '" cy="' + sy(pEq) + '" r="5" fill="var(--chart-teal)" stroke="var(--bg)" stroke-width="2"/>' +
        '<text x="' + (sx(qEq) + 8) + '" y="' + (sy(pEq) - 7) + '" font-size="11" font-weight="700" fill="var(--chart-teal)">E* (' + fmtNum(qEq, 0) + ", $" + fmtNum(pEq, 0) + ")</text>" +
        // Compact legend at top-right
        '<rect x="' + (W - 222) + '" y="6" width="208" height="22" rx="6" fill="var(--bg-elevated)" stroke="var(--border)"/>' +
        '<circle cx="' + (W - 208) + '" cy="17" r="4" fill="var(--chart-blue)"/><text x="' + (W - 200) + '" y="21" font-size="10" fill="var(--text-secondary)">CS</text>' +
        '<circle cx="' + (W - 172) + '" cy="17" r="4" fill="var(--chart-orange)"/><text x="' + (W - 164) + '" y="21" font-size="10" fill="var(--text-secondary)">PS</text>' +
        '<circle cx="' + (W - 134) + '" cy="17" r="4" fill="var(--chart-teal)"/><text x="' + (W - 126) + '" y="21" font-size="10" fill="var(--text-secondary)">Tax</text>' +
        '<circle cx="' + (W - 92) + '" cy="17" r="4" fill="var(--chart-rose)"/><text x="' + (W - 84) + '" y="21" font-size="10" fill="var(--text-secondary)">DWL</text>' +
        '<text x="' + (padL + plotW / 2) + '" y="' + (H - 5) + '" text-anchor="middle" font-size="12" font-weight="600" fill="var(--text)">Quantity (Units)</text>' +
        '<text x="15" y="' + (padT + plotH / 2) + '" text-anchor="middle" font-size="12" font-weight="600" fill="var(--text)" transform="rotate(-90 15 ' + (padT + plotH / 2) + ')">Price ($)</text>' +
        "</svg>";

      container.querySelector("#l2SvgWrap").innerHTML = svg;

      container.querySelector("#l2Metrics").innerHTML =
        '<div class="metric-box accent"><div class="m-lbl">Traded Qty / Price</div><div class="m-val">' + fmtNum(qTraded, 1) + " / " + fmtMoney(pBuyer, 0) + "</div></div>" +
        '<div class="metric-box blue"><div class="m-lbl">Consumer Surplus</div><div class="m-val">' + fmtMoney(cs, 0) + "</div></div>" +
        '<div class="metric-box orange"><div class="m-lbl">Producer Surplus</div><div class="m-val">' + fmtMoney(ps, 0) + "</div></div>" +
        (state.policy === "tax"
          ? '<div class="metric-box accent"><div class="m-lbl">Tax Revenue</div><div class="m-val">' + fmtMoney(taxRev, 0) + "</div></div>"
          : '<div class="metric-box ' + (imbalanceAmt > 0 ? "danger" : "success") + '"><div class="m-lbl">' + imbalanceLabel + '</div><div class="m-val">' + (imbalanceAmt > 0 ? fmtNum(imbalanceAmt, 1) + " units" : "None") + "</div></div>") +
        '<div class="metric-box ' + (dwl > 0 ? "danger" : "success") + '"><div class="m-lbl">Deadweight Loss</div><div class="m-val">' + fmtMoney(dwl, 0) + "</div></div>";

      const ins = container.querySelector("#l2Insight");
      ins.className = "insight-banner" + (insightTone ? " " + insightTone : "");
      ins.innerHTML = insightText;
    }

    dIn.addEventListener("input", function () { state.dShift = Number(dIn.value); update(); onInteract(meta.id); });
    sIn.addEventListener("input", function () { state.sShift = Number(sIn.value); update(); onInteract(meta.id); });
    polWrap.addEventListener("click", function (e) {
      const btn = e.target.closest("[data-pol]");
      if (!btn) return;
      state.policy = btn.getAttribute("data-pol");
      syncPolicyControl();
      update();
      onInteract(meta.id);
    });
    paramIn.addEventListener("input", function () {
      const v = Number(paramIn.value);
      if (state.policy === "ceiling") state.ceiling = v;
      else if (state.policy === "floor") state.floor = v;
      else state.tax = v;
      update();
      onInteract(meta.id);
    });
    container.querySelector("#l2Reset").addEventListener("click", function () {
      state.dShift = 0; state.sShift = 0; state.policy = "none"; state.ceiling = 42; state.floor = 76; state.tax = 20;
      dIn.value = "0"; sIn.value = "0";
      syncPolicyControl();
      update();
    });

    syncPolicyControl();
    update();
  }

  /* ========================================================================
     LAB 3: Market Structure (Competition vs. Monopoly) & Pollution Externality
     ======================================================================== */
  function mountLab3(container, meta, onInteract) {
    const state = {
      subtab: "monopoly", // monopoly | externality
      mc: 20,
      structure: "monopoly", // competition | monopoly
      extCost: 20,
      pigouTax: 0,
    };

    container.innerHTML = labShellHtml(
      meta,
      '<div class="subtab-bar">' +
        '<button type="button" class="subtab-btn active" data-l3tab="monopoly">A. Competition vs. Monopoly</button>' +
        '<button type="button" class="subtab-btn" data-l3tab="externality">B. Pollution &amp; Pigouvian Tax</button>' +
      "</div>" +
      '<div id="l3Body"></div>'
    );

    const body = container.querySelector("#l3Body");

    function renderSubtab() {
      container.querySelectorAll("[data-l3tab]").forEach(function (b) {
        b.classList.toggle("active", b.getAttribute("data-l3tab") === state.subtab);
      });

      if (state.subtab === "monopoly") {
        body.innerHTML =
          '<div class="lab-grid">' +
            '<div class="lab-controls">' +
              '<div class="control-group">' +
                '<div class="control-label"><span>Market Structure</span></div>' +
                '<div class="preset-row" id="l3StructBtns">' +
                  '<button type="button" class="preset-btn' + (state.structure === "competition" ? " active" : "") + '" data-st="competition">Perfect Competition</button>' +
                  '<button type="button" class="preset-btn' + (state.structure === "monopoly" ? " active" : "") + '" data-st="monopoly">Monopoly (MR = MC)</button>' +
                "</div>" +
              "</div>" +
              '<div class="control-group">' +
                '<label class="control-label" for="l3Mc"><span>Marginal Cost (MC = ATC)</span><span class="control-val" id="l3McVal"></span></label>' +
                '<input id="l3Mc" type="range" min="10" max="60" step="2" value="' + state.mc + '" />' +
                '<span class="control-hint">Demand is fixed at P = 100 &minus; Q. See how each structure responds to cost changes.</span>' +
              "</div>" +
            "</div>" +
            '<div class="lab-visual-col">' +
              '<div class="svg-card" id="l3Svg"></div>' +
              '<div class="metrics-grid" id="l3Metrics"></div>' +
              '<div class="insight-banner" id="l3Insight"></div>' +
            "</div>" +
          "</div>";

        const mcIn = body.querySelector("#l3Mc");
        mcIn.addEventListener("input", function () { state.mc = Number(mcIn.value); updateMonopoly(); onInteract(meta.id); });
        body.querySelector("#l3StructBtns").addEventListener("click", function (e) {
          const btn = e.target.closest("[data-st]");
          if (!btn) return;
          state.structure = btn.getAttribute("data-st");
          body.querySelectorAll("[data-st]").forEach(function (b) { b.classList.toggle("active", b === btn); });
          updateMonopoly();
          onInteract(meta.id);
        });
        updateMonopoly();
      } else {
        body.innerHTML =
          '<div class="lab-grid">' +
            '<div class="lab-controls">' +
              '<div class="control-group">' +
                '<label class="control-label" for="l3Ext"><span>Pollution Cost per Unit (External Cost)</span><span class="control-val" id="l3ExtVal"></span></label>' +
                '<input id="l3Ext" type="range" min="0" max="40" step="2" value="' + state.extCost + '" />' +
                '<span class="control-hint">Smoke damage to neighbors not paid by the factory.</span>' +
              "</div>" +
              '<div class="control-group">' +
                '<label class="control-label" for="l3Tax"><span>Pigouvian Pollution Tax</span><span class="control-val" id="l3TaxVal"></span></label>' +
                '<input id="l3Tax" type="range" min="0" max="44" step="2" value="' + state.pigouTax + '" />' +
                '<span class="control-hint">Try matching the tax to the External Cost!</span>' +
              "</div>" +
              '<button type="button" class="btn btn-sm btn-soft" id="l3MatchBtn">Set Optimal Pigouvian Tax (T = E)</button>' +
            "</div>" +
            '<div class="lab-visual-col">' +
              '<div class="svg-card" id="l3Svg"></div>' +
              '<div class="metrics-grid" id="l3Metrics"></div>' +
              '<div class="insight-banner" id="l3Insight"></div>' +
            "</div>" +
          "</div>";

        const extIn = body.querySelector("#l3Ext");
        const taxIn = body.querySelector("#l3Tax");
        extIn.addEventListener("input", function () { state.extCost = Number(extIn.value); updateExternality(); onInteract(meta.id); });
        taxIn.addEventListener("input", function () { state.pigouTax = Number(taxIn.value); updateExternality(); onInteract(meta.id); });
        body.querySelector("#l3MatchBtn").addEventListener("click", function () {
          state.pigouTax = state.extCost;
          taxIn.value = String(state.pigouTax);
          updateExternality();
          onInteract(meta.id);
        });
        updateExternality();
      }
    }

    function updateMonopoly() {
      const mc = state.mc;
      const qc = 100 - mc;
      const pc = mc;
      const qm = (100 - mc) / 2;
      const pm = (100 + mc) / 2;

      const isMon = state.structure === "monopoly";
      const q = isMon ? qm : qc;
      const p = isMon ? pm : pc;
      const profit = isMon ? (pm - mc) * qm : 0;
      const cs = 0.5 * (100 - p) * q;
      const dwl = isMon ? 0.5 * (pm - mc) * (qc - qm) : 0;

      body.querySelector("#l3McVal").textContent = fmtMoney(mc) + " / unit";

      const W = 540, H = 310, padL = 54, padR = 24, padT = 20, padB = 42;
      const plotW = W - padL - padR, plotH = H - padT - padB;
      const sx = function (qv) { return padL + (qv / 100) * plotW; };
      const sy = function (pv) { return padT + plotH - (pv / 110) * plotH; };

      let grid = "";
      for (let g = 0; g <= 100; g += 20) {
        grid += '<line x1="' + sx(g) + '" y1="' + sy(0) + '" x2="' + sx(g) + '" y2="' + sy(110) + '" stroke="var(--chart-grid)"/>';
        grid += '<text x="' + sx(g) + '" y="' + (H - 22) + '" text-anchor="middle" font-size="11" fill="var(--chart-axis)">' + g + "</text>";
        grid += '<line x1="' + sx(0) + '" y1="' + sy(g) + '" x2="' + sx(100) + '" y2="' + sy(g) + '" stroke="var(--chart-grid)"/>';
        grid += '<text x="' + (padL - 8) + '" y="' + (sy(g) + 4) + '" text-anchor="end" font-size="11" fill="var(--chart-axis)">$' + g + "</text>";
      }

      const csPoly = sx(0) + "," + sy(100) + " " + sx(q) + "," + sy(p) + " " + sx(0) + "," + sy(p);
      const profitRect = isMon
        ? '<rect x="' + sx(0) + '" y="' + sy(pm) + '" width="' + (sx(qm) - sx(0)) + '" height="' + (sy(mc) - sy(pm)) + '" fill="var(--chart-teal-fill)" stroke="var(--chart-teal)" stroke-width="1"/>'
        : "";
      const dwlPoly = isMon
        ? '<polygon points="' + sx(qm) + "," + sy(pm) + " " + sx(qc) + "," + sy(mc) + " " + sx(qm) + "," + sy(mc) + '" fill="var(--chart-rose-fill)"/>'
        : "";

      const svg =
        '<svg class="sim-svg" viewBox="0 0 ' + W + " " + H + '" role="img" aria-label="Competition vs Monopoly diagram">' +
        grid +
        '<polygon points="' + csPoly + '" fill="var(--chart-blue-fill)"/>' +
        profitRect +
        dwlPoly +
        '<line x1="' + sx(0) + '" y1="' + sy(0) + '" x2="' + sx(100) + '" y2="' + sy(0) + '" stroke="var(--chart-axis)" stroke-width="1.6"/>' +
        '<line x1="' + sx(0) + '" y1="' + sy(0) + '" x2="' + sx(0) + '" y2="' + sy(110) + '" stroke="var(--chart-axis)" stroke-width="1.6"/>' +
        // Demand P = 100 - Q
        '<line x1="' + sx(0) + '" y1="' + sy(100) + '" x2="' + sx(100) + '" y2="' + sy(0) + '" stroke="var(--chart-blue)" stroke-width="2.6"/>' +
        '<text x="' + (sx(94)) + '" y="' + (sy(12)) + '" font-size="11.5" font-weight="700" fill="var(--chart-blue)">D</text>' +
        // MR = 100 - 2Q
        '<line x1="' + sx(0) + '" y1="' + sy(100) + '" x2="' + sx(50) + '" y2="' + sy(0) + '" stroke="var(--chart-amber)" stroke-width="2" stroke-dasharray="5 4"/>' +
        '<text x="' + (sx(48) + 4) + '" y="' + (sy(8)) + '" font-size="11" font-weight="700" fill="var(--chart-amber)">MR</text>' +
        // MC horizontal
        '<line x1="' + sx(0) + '" y1="' + sy(mc) + '" x2="' + sx(100) + '" y2="' + sy(mc) + '" stroke="var(--chart-orange)" stroke-width="2.5"/>' +
        '<text x="' + (sx(97)) + '" y="' + (sy(mc) - 6) + '" text-anchor="end" font-size="11" font-weight="700" fill="var(--chart-orange)">MC = ' + fmtMoney(mc) + "</text>" +
        // Guide lines
        '<line x1="' + sx(q) + '" y1="' + sy(0) + '" x2="' + sx(q) + '" y2="' + sy(p) + '" stroke="var(--text-muted)" stroke-dasharray="3 3"/>' +
        '<circle cx="' + sx(q) + '" cy="' + sy(p) + '" r="6" fill="var(--chart-teal)" stroke="var(--bg)" stroke-width="2"/>' +
        '<text x="' + (sx(q) > W - 115 ? sx(q) - 9 : sx(q) + 9) + '" y="' + (sy(p) - 6) + '" text-anchor="' + (sx(q) > W - 115 ? "end" : "start") + '" font-size="11.5" font-weight="700" fill="var(--chart-teal)">(' + fmtNum(q, 0) + ", " + fmtMoney(p, 0) + ")</text>" +
        '<text x="' + (padL + plotW / 2) + '" y="' + (H - 5) + '" text-anchor="middle" font-size="12" font-weight="600" fill="var(--text)">Quantity</text>' +
        '<text x="15" y="' + (padT + plotH / 2) + '" text-anchor="middle" font-size="12" font-weight="600" fill="var(--text)" transform="rotate(-90 15 ' + (padT + plotH / 2) + ')">Price / Cost ($)</text>' +
        "</svg>";

      body.querySelector("#l3Svg").innerHTML = svg;
      body.querySelector("#l3Metrics").innerHTML =
        '<div class="metric-box accent"><div class="m-lbl">Price / Quantity</div><div class="m-val">' + fmtMoney(p, 0) + " / " + fmtNum(q, 0) + "</div></div>" +
        '<div class="metric-box blue"><div class="m-lbl">Consumer Surplus</div><div class="m-val">' + fmtMoney(cs, 0) + "</div></div>" +
        '<div class="metric-box success"><div class="m-lbl">Economic Profit</div><div class="m-val">' + fmtMoney(profit, 0) + "</div></div>" +
        '<div class="metric-box ' + (dwl > 0 ? "danger" : "success") + '"><div class="m-lbl">Deadweight Loss</div><div class="m-val">' + fmtMoney(dwl, 0) + "</div></div>";

      const ins = body.querySelector("#l3Insight");
      ins.className = "insight-banner" + (isMon ? " warn" : " success");
      ins.innerHTML = isMon
        ? "<strong>Monopoly Result:</strong> By setting <strong>MR = MC</strong>, the monopolist cuts output in half (from " + fmtNum(qc, 0) + " to <strong>" + fmtNum(qm, 0) + "</strong>) and raises price from " + fmtMoney(pc, 0) + " to <strong>" + fmtMoney(pm, 0) + "</strong>. That creates " + fmtMoney(profit, 0) + " in profit, shrinks Consumer Surplus, and destroys <strong>" + fmtMoney(dwl, 0) + "</strong> in Deadweight Loss."
        : "<strong>Perfect Competition Result:</strong> Competition pushes price down to <strong>P = MC (" + fmtMoney(pc, 0) + ")</strong>. Buyers get <strong>" + fmtNum(qc, 0) + "</strong> units, Consumer Surplus hits its maximum (<strong>" + fmtMoney(cs, 0) + "</strong>), long-run economic profit is $0, and Deadweight Loss is $0!";
    }

    function updateExternality() {
      const E = state.extCost;
      const T = state.pigouTax;
      const qMkt = 40;
      const qOpt = Math.max(0, (80 - E) / 2);
      const qAct = Math.max(0, (80 - T) / 2);
      const pBuyer = 100 - qAct;
      const damage = E * qAct;
      const socialWelfare = (80 - E) * qAct - qAct * qAct;
      const maxWelfare = qOpt * qOpt;
      const dwl = Math.max(0, maxWelfare - socialWelfare);

      body.querySelector("#l3ExtVal").textContent = fmtMoney(E) + " / unit";
      body.querySelector("#l3TaxVal").textContent = fmtMoney(T) + " / unit";

      const W = 540, H = 310, padL = 54, padR = 24, padT = 20, padB = 42;
      const plotW = W - padL - padR, plotH = H - padT - padB;
      const sx = function (q) { return padL + (q / 90) * plotW; };
      const sy = function (p) { return padT + plotH - (p / 120) * plotH; };

      let grid = "";
      for (let gq = 0; gq <= 80; gq += 20) {
        grid += '<line x1="' + sx(gq) + '" y1="' + sy(0) + '" x2="' + sx(gq) + '" y2="' + sy(120) + '" stroke="var(--chart-grid)"/>';
        grid += '<text x="' + sx(gq) + '" y="' + (H - 22) + '" text-anchor="middle" font-size="11" fill="var(--chart-axis)">' + gq + "</text>";
      }
      for (let gp = 0; gp <= 120; gp += 20) {
        grid += '<line x1="' + sx(0) + '" y1="' + sy(gp) + '" x2="' + sx(90) + '" y2="' + sy(gp) + '" stroke="var(--chart-grid)"/>';
        grid += '<text x="' + (padL - 8) + '" y="' + (sy(gp) + 4) + '" text-anchor="end" font-size="11" fill="var(--chart-axis)">$' + gp + "</text>";
      }

      // DWL triangle between qAct and qOpt (between MPB and MSC)
      const dwlPoly =
        Math.abs(qAct - qOpt) > 0.1
          ? '<polygon points="' +
            sx(qOpt) + "," + sy(100 - qOpt) + " " +
            sx(qAct) + "," + sy(100 - qAct) + " " +
            sx(qAct) + "," + sy(20 + E + qAct) +
            '" fill="var(--chart-rose-fill)"/>'
          : "";

      const mscEndQ = Math.min(90, 120 - (20 + E));
      const mpcTaxEndQ = Math.min(90, 120 - (20 + T));

      const svg =
        '<svg class="sim-svg" viewBox="0 0 ' + W + " " + H + '" role="img" aria-label="Negative Externality and Pigouvian Tax chart">' +
        grid +
        dwlPoly +
        '<line x1="' + sx(0) + '" y1="' + sy(0) + '" x2="' + sx(90) + '" y2="' + sy(0) + '" stroke="var(--chart-axis)" stroke-width="1.6"/>' +
        '<line x1="' + sx(0) + '" y1="' + sy(0) + '" x2="' + sx(0) + '" y2="' + sy(120) + '" stroke="var(--chart-axis)" stroke-width="1.6"/>' +
        // Demand / MPB
        '<line x1="' + sx(0) + '" y1="' + sy(100) + '" x2="' + sx(90) + '" y2="' + sy(10) + '" stroke="var(--chart-blue)" stroke-width="2.6"/>' +
        '<text x="' + sx(84) + '" y="' + (sy(16) - 6) + '" font-size="11" font-weight="700" fill="var(--chart-blue)">D (MPB)</text>' +
        // Private Supply MPC
        '<line x1="' + sx(0) + '" y1="' + sy(20) + '" x2="' + sx(90) + '" y2="' + sy(110) + '" stroke="var(--chart-orange)" stroke-width="2.2"/>' +
        '<text x="' + sx(84) + '" y="' + (sy(104) + 14) + '" text-anchor="end" font-size="11" font-weight="700" fill="var(--chart-orange)">S (Private)</text>' +
        // Social Cost MSC
        '<line x1="' + sx(0) + '" y1="' + sy(20 + E) + '" x2="' + sx(mscEndQ) + '" y2="' + sy(20 + E + mscEndQ) + '" stroke="var(--chart-rose)" stroke-width="2.6"/>' +
        '<text x="' + sx(Math.max(10, mscEndQ - 4)) + '" y="' + (sy(20 + E + mscEndQ) + 14) + '" text-anchor="end" font-size="11" font-weight="700" fill="var(--chart-rose)">MSC (Social)</text>' +
        // Supply + Tax
        (T > 0
          ? '<line x1="' + sx(0) + '" y1="' + sy(20 + T) + '" x2="' + sx(mpcTaxEndQ) + '" y2="' + sy(20 + T + mpcTaxEndQ) + '" stroke="var(--chart-teal)" stroke-width="2.2" stroke-dasharray="6 3"/>'
          : "") +
        // Optimal dot & Actual dot
        '<circle cx="' + sx(qOpt) + '" cy="' + sy(100 - qOpt) + '" r="5.5" fill="var(--chart-rose)" stroke="var(--bg)" stroke-width="2"/>' +
        '<circle cx="' + sx(qAct) + '" cy="' + sy(pBuyer) + '" r="6" fill="var(--chart-teal)" stroke="var(--bg)" stroke-width="2"/>' +
        '<text x="' + (sx(qAct) + 8) + '" y="' + (sy(pBuyer) - 7) + '" font-size="11" font-weight="700" fill="var(--chart-teal)">Actual Q=' + fmtNum(qAct, 0) + "</text>" +
        '<text x="' + (padL + plotW / 2) + '" y="' + (H - 5) + '" text-anchor="middle" font-size="12" font-weight="600" fill="var(--text)">Quantity of Factory Output</text>' +
        '<text x="15" y="' + (padT + plotH / 2) + '" text-anchor="middle" font-size="12" font-weight="600" fill="var(--text)" transform="rotate(-90 15 ' + (padT + plotH / 2) + ')">Price / Cost ($)</text>' +
        "</svg>";

      body.querySelector("#l3Svg").innerHTML = svg;
      body.querySelector("#l3Metrics").innerHTML =
        '<div class="metric-box accent"><div class="m-lbl">Actual / Optimal Q</div><div class="m-val">' + fmtNum(qAct, 0) + " / " + fmtNum(qOpt, 0) + "</div></div>" +
        '<div class="metric-box orange"><div class="m-lbl">Pollution Damage</div><div class="m-val">' + fmtMoney(damage, 0) + "</div></div>" +
        '<div class="metric-box blue"><div class="m-lbl">Net Social Welfare</div><div class="m-val">' + fmtMoney(socialWelfare, 0) + "</div></div>" +
        '<div class="metric-box ' + (dwl === 0 ? "success" : "danger") + '"><div class="m-lbl">Social DWL</div><div class="m-val">' + fmtMoney(dwl, 0) + "</div></div>";

      const ins = body.querySelector("#l3Insight");
      if (T === E) {
        ins.className = "insight-banner success";
        ins.innerHTML =
          "<strong>Bullseye! Zero Deadweight Loss!</strong> Setting the Pigouvian tax equal to the <strong>" + fmtMoney(E) +
          "</strong> external cost makes the factory pay the true social cost. Output drops from " + qMkt + " to the socially optimal <strong>" + fmtNum(qOpt, 0) + "</strong> units.";
      } else if (T < E) {
        ins.className = "insight-banner warn";
        ins.innerHTML =
          "<strong>Overproduction!</strong> Because the tax (" + fmtMoney(T) + ") is below the pollution damage (" + fmtMoney(E) +
          "), the market produces <strong>" + fmtNum(qAct - qOpt, 1) + " too many units</strong>, creating <strong>" + fmtMoney(dwl, 0) + "</strong> of social deadweight loss.";
      } else {
        ins.className = "insight-banner danger";
        ins.innerHTML =
          "<strong>Over-Taxed (Underproduction):</strong> Your tax (" + fmtMoney(T) + ") exceeds the pollution cost (" + fmtMoney(E) +
          "), cutting output below the socially optimal " + fmtNum(qOpt, 0) + " and creating <strong>" + fmtMoney(dwl, 0) + "</strong> of deadweight loss.";
      }
    }

    container.querySelectorAll("[data-l3tab]").forEach(function (btn) {
      btn.addEventListener("click", function () {
        state.subtab = btn.getAttribute("data-l3tab");
        renderSubtab();
        onInteract(meta.id);
      });
    });

    renderSubtab();
  }

  /* ========================================================================
     LAB 4: Economic Growth (Rule of 70) & Inflation Time Machine
     ======================================================================== */
  function mountLab4(container, meta, onInteract) {
    const state = {
      subtab: "growth",
      gA: 2.0,
      gB: 5.0,
      years: 50,
      infl: 3.0,
      inflYears: 30,
      nomRate: 2.0,
    };

    container.innerHTML = labShellHtml(
      meta,
      '<div class="subtab-bar">' +
        '<button type="button" class="subtab-btn active" data-l4tab="growth">A. Growth Race &amp; Rule of 70</button>' +
        '<button type="button" class="subtab-btn" data-l4tab="inflation">B. Inflation Time Machine ($100)</button>' +
      "</div>" +
      '<div id="l4Body"></div>'
    );

    const body = container.querySelector("#l4Body");

    function renderSubtab() {
      container.querySelectorAll("[data-l4tab]").forEach(function (b) {
        b.classList.toggle("active", b.getAttribute("data-l4tab") === state.subtab);
      });

      if (state.subtab === "growth") {
        body.innerHTML =
          '<div class="lab-grid">' +
            '<div class="lab-controls">' +
              '<div class="control-group">' +
                '<label class="control-label" for="l4gA"><span>Country A Growth Rate</span><span class="control-val" id="l4gAVal"></span></label>' +
                '<input id="l4gA" type="range" min="1" max="8" step="0.5" value="' + state.gA + '" />' +
              "</div>" +
              '<div class="control-group">' +
                '<label class="control-label" for="l4gB"><span>Country B Growth Rate</span><span class="control-val" id="l4gBVal"></span></label>' +
                '<input id="l4gB" type="range" min="1" max="8" step="0.5" value="' + state.gB + '" />' +
              "</div>" +
              '<div class="control-group">' +
                '<label class="control-label" for="l4Y"><span>Time Horizon</span><span class="control-val" id="l4YVal"></span></label>' +
                '<input id="l4Y" type="range" min="10" max="50" step="5" value="' + state.years + '" />' +
                '<span class="control-hint">Both countries start at $10,000 GDP per person.</span>' +
              "</div>" +
            "</div>" +
            '<div class="lab-visual-col">' +
              '<div class="svg-card" id="l4Svg"></div>' +
              '<div class="metrics-grid" id="l4Metrics"></div>' +
              '<div class="insight-banner" id="l4Insight"></div>' +
            "</div>" +
          "</div>";

        body.querySelector("#l4gA").addEventListener("input", function (e) { state.gA = Number(e.target.value); updateGrowth(); onInteract(meta.id); });
        body.querySelector("#l4gB").addEventListener("input", function (e) { state.gB = Number(e.target.value); updateGrowth(); onInteract(meta.id); });
        body.querySelector("#l4Y").addEventListener("input", function (e) { state.years = Number(e.target.value); updateGrowth(); onInteract(meta.id); });
        updateGrowth();
      } else {
        body.innerHTML =
          '<div class="lab-grid">' +
            '<div class="lab-controls">' +
              '<div class="control-group">' +
                '<label class="control-label" for="l4Inf"><span>Annual Inflation Rate</span><span class="control-val" id="l4InfVal"></span></label>' +
                '<input id="l4Inf" type="range" min="0" max="15" step="0.5" value="' + state.infl + '" />' +
                '<span class="control-hint">Central banks usually aim near 2%. Try 8% or 12%!</span>' +
              "</div>" +
              '<div class="control-group">' +
                '<label class="control-label" for="l4IY"><span>Years Into the Future</span><span class="control-val" id="l4IYVal"></span></label>' +
                '<input id="l4IY" type="range" min="5" max="50" step="5" value="' + state.inflYears + '" />' +
              "</div>" +
              '<div class="control-group">' +
                '<label class="control-label" for="l4Nom"><span>Savings Interest Rate (Nominal)</span><span class="control-val" id="l4NomVal"></span></label>' +
                '<input id="l4Nom" type="range" min="0" max="10" step="0.5" value="' + state.nomRate + '" />' +
                '<span class="control-hint">See your Real Interest Rate (Nominal &minus; Inflation).</span>' +
              "</div>" +
            "</div>" +
            '<div class="lab-visual-col">' +
              '<div class="svg-card" id="l4Svg"></div>' +
              '<div class="metrics-grid" id="l4Metrics"></div>' +
              '<div class="insight-banner" id="l4Insight"></div>' +
            "</div>" +
          "</div>";

        body.querySelector("#l4Inf").addEventListener("input", function (e) { state.infl = Number(e.target.value); updateInflation(); onInteract(meta.id); });
        body.querySelector("#l4IY").addEventListener("input", function (e) { state.inflYears = Number(e.target.value); updateInflation(); onInteract(meta.id); });
        body.querySelector("#l4Nom").addEventListener("input", function (e) { state.nomRate = Number(e.target.value); updateInflation(); onInteract(meta.id); });
        updateInflation();
      }
    }

    function updateGrowth() {
      const start = 10000;
      const yrs = state.years;
      const endA = start * Math.pow(1 + state.gA / 100, yrs);
      const endB = start * Math.pow(1 + state.gB / 100, yrs);
      const dblA = 70 / state.gA;
      const dblB = 70 / state.gB;
      const exactDblA = Math.log(2) / Math.log(1 + state.gA / 100);
      const exactDblB = Math.log(2) / Math.log(1 + state.gB / 100);

      body.querySelector("#l4gAVal").textContent = fmtNum(state.gA, 1) + "% / yr";
      body.querySelector("#l4gBVal").textContent = fmtNum(state.gB, 1) + "% / yr";
      body.querySelector("#l4YVal").textContent = yrs + " years";

      const maxVal = Math.max(endA, endB, 25000) * 1.1;
      const W = 540, H = 300, padL = 66, padR = 26, padT = 22, padB = 40;
      const plotW = W - padL - padR, plotH = H - padT - padB;
      const sx = function (t) { return padL + (t / yrs) * plotW; };
      const sy = function (v) { return padT + plotH - (v / maxVal) * plotH; };

      function makeCurve(rate) {
        const pts = [];
        for (let t = 0; t <= yrs; t++) {
          const v = start * Math.pow(1 + rate / 100, t);
          pts.push((t === 0 ? "M" : "L") + sx(t).toFixed(1) + " " + sy(v).toFixed(1));
        }
        return pts.join(" ");
      }

      let grid = "";
      for (let i = 0; i <= 4; i++) {
        const v = (maxVal / 4) * i;
        grid += '<line x1="' + sx(0) + '" y1="' + sy(v) + '" x2="' + sx(yrs) + '" y2="' + sy(v) + '" stroke="var(--chart-grid)"/>';
        grid += '<text x="' + (padL - 8) + '" y="' + (sy(v) + 4) + '" text-anchor="end" font-size="10.5" fill="var(--chart-axis)">$' + Math.round(v / 1000) + "k</text>";
      }
      for (let t = 0; t <= yrs; t += Math.max(5, Math.round(yrs / 5))) {
        grid += '<line x1="' + sx(t) + '" y1="' + sy(0) + '" x2="' + sx(t) + '" y2="' + sy(maxVal) + '" stroke="var(--chart-grid)"/>';
        grid += '<text x="' + sx(t) + '" y="' + (H - 20) + '" text-anchor="middle" font-size="11" fill="var(--chart-axis)">Yr ' + t + "</text>";
      }

      let yLblA = Math.max(18, sy(endA) - 8);
      let yLblB = Math.max(18, sy(endB) - 8);
      if (Math.abs(yLblA - yLblB) < 16) {
        if (endB >= endA) { yLblB = Math.max(16, yLblB - 8); yLblA = yLblB + 16; }
        else { yLblA = Math.max(16, yLblA - 8); yLblB = yLblA + 16; }
      }

      body.querySelector("#l4Svg").innerHTML =
        '<svg class="sim-svg" viewBox="0 0 ' + W + " " + H + '" role="img" aria-label="Economic growth comparison chart">' +
        grid +
        '<line x1="' + sx(0) + '" y1="' + sy(0) + '" x2="' + sx(yrs) + '" y2="' + sy(0) + '" stroke="var(--chart-axis)" stroke-width="1.5"/>' +
        '<line x1="' + sx(0) + '" y1="' + sy(0) + '" x2="' + sx(0) + '" y2="' + sy(maxVal) + '" stroke="var(--chart-axis)" stroke-width="1.5"/>' +
        '<path d="' + makeCurve(state.gA) + '" fill="none" stroke="var(--chart-blue)" stroke-width="3"/>' +
        '<path d="' + makeCurve(state.gB) + '" fill="none" stroke="var(--chart-teal)" stroke-width="3"/>' +
        '<circle cx="' + sx(yrs) + '" cy="' + sy(endA) + '" r="5" fill="var(--chart-blue)"/>' +
        '<circle cx="' + sx(yrs) + '" cy="' + sy(endB) + '" r="5" fill="var(--chart-teal)"/>' +
        '<text x="' + (sx(yrs) - 8) + '" y="' + yLblA.toFixed(1) + '" text-anchor="end" font-size="11" font-weight="700" fill="var(--chart-blue)">A: ' + fmtMoney(endA, 0) + "</text>" +
        '<text x="' + (sx(yrs) - 8) + '" y="' + yLblB.toFixed(1) + '" text-anchor="end" font-size="11" font-weight="700" fill="var(--chart-teal)">B: ' + fmtMoney(endB, 0) + "</text>" +
        '<text x="' + (padL + plotW / 2) + '" y="' + (H - 4) + '" text-anchor="middle" font-size="12" font-weight="600" fill="var(--text)">Years Elapsed</text>' +
        "</svg>";

      body.querySelector("#l4Metrics").innerHTML =
        '<div class="metric-box blue"><div class="m-lbl">Country A (Yr ' + yrs + ')</div><div class="m-val">' + fmtMoney(endA, 0) + "</div></div>" +
        '<div class="metric-box accent"><div class="m-lbl">Country B (Yr ' + yrs + ')</div><div class="m-val">' + fmtMoney(endB, 0) + "</div></div>" +
        '<div class="metric-box blue"><div class="m-lbl">Rule of 70 (A)</div><div class="m-val">' + fmtNum(dblA, 1) + " yrs</div></div>" +
        '<div class="metric-box accent"><div class="m-lbl">Rule of 70 (B)</div><div class="m-val">' + fmtNum(dblB, 1) + " yrs</div></div>";

      const leader = endB >= endA ? "Country B" : "Country A";
      const ratio = Math.max(endA, endB) / Math.min(endA, endB);
      body.querySelector("#l4Insight").className = "insight-banner";
      body.querySelector("#l4Insight").innerHTML =
        "<strong>The Magic of Compounding:</strong> Using the Rule of 70, Country A doubles roughly every <strong>" +
        fmtNum(dblA, 1) + " years</strong> (exact: " + fmtNum(exactDblA, 1) + " yrs), while Country B doubles every <strong>" +
        fmtNum(dblB, 1) + " years</strong> (exact: " + fmtNum(exactDblB, 1) + " yrs). After " + yrs + " years, <strong>" +
        leader + "</strong> is <strong>" + fmtNum(ratio, 2) + "x richer</strong> per person!";
    }

    function updateInflation() {
      const pi = state.infl;
      const yrs = state.inflYears;
      const power = 100 / Math.pow(1 + pi / 100, yrs);
      const basketCost = 100 * Math.pow(1 + pi / 100, yrs);
      const approxReal = state.nomRate - pi;
      const exactReal = ((1 + state.nomRate / 100) / (1 + pi / 100) - 1) * 100;

      body.querySelector("#l4InfVal").textContent = fmtNum(pi, 1) + "% / yr";
      body.querySelector("#l4IYVal").textContent = yrs + " years";
      body.querySelector("#l4NomVal").textContent = fmtNum(state.nomRate, 1) + "%";

      const W = 540, H = 285, padL = 54, padR = 24, padT = 20, padB = 40;
      const plotW = W - padL - padR, plotH = H - padT - padB;
      const sx = function (t) { return padL + (t / yrs) * plotW; };
      const sy = function (v) { return padT + plotH - (v / 105) * plotH; };

      const pts = [];
      for (let t = 0; t <= yrs; t++) {
        const v = 100 / Math.pow(1 + pi / 100, t);
        pts.push((t === 0 ? "M" : "L") + sx(t).toFixed(1) + " " + sy(v).toFixed(1));
      }
      const linePath = pts.join(" ");
      const areaPath = linePath + " L " + sx(yrs).toFixed(1) + " " + sy(0).toFixed(1) + " L " + sx(0).toFixed(1) + " " + sy(0).toFixed(1) + " Z";

      let grid = "";
      for (let v = 0; v <= 100; v += 25) {
        grid += '<line x1="' + sx(0) + '" y1="' + sy(v) + '" x2="' + sx(yrs) + '" y2="' + sy(v) + '" stroke="var(--chart-grid)"/>';
        grid += '<text x="' + (padL - 8) + '" y="' + (sy(v) + 4) + '" text-anchor="end" font-size="11" fill="var(--chart-axis)">$' + v + "</text>";
      }
      for (let t = 0; t <= yrs; t += Math.max(5, Math.round(yrs / 5))) {
        grid += '<text x="' + sx(t) + '" y="' + (H - 18) + '" text-anchor="middle" font-size="11" fill="var(--chart-axis)">Yr ' + t + "</text>";
      }

      body.querySelector("#l4Svg").innerHTML =
        '<svg class="sim-svg" viewBox="0 0 ' + W + " " + H + '" role="img" aria-label="Purchasing power of $100 over time">' +
        grid +
        '<path d="' + areaPath + '" fill="var(--chart-rose-fill)"/>' +
        '<line x1="' + sx(0) + '" y1="' + sy(0) + '" x2="' + sx(yrs) + '" y2="' + sy(0) + '" stroke="var(--chart-axis)" stroke-width="1.5"/>' +
        '<line x1="' + sx(0) + '" y1="' + sy(0) + '" x2="' + sx(0) + '" y2="' + sy(105) + '" stroke="var(--chart-axis)" stroke-width="1.5"/>' +
        '<path d="' + linePath + '" fill="none" stroke="var(--chart-rose)" stroke-width="3"/>' +
        '<circle cx="' + sx(yrs) + '" cy="' + sy(power) + '" r="5.5" fill="var(--chart-rose)"/>' +
        '<text x="' + (sx(yrs) - 8) + '" y="' + Math.max(20, sy(power) - 10) + '" text-anchor="end" font-size="12" font-weight="700" fill="var(--chart-rose)">Real value: ' + fmtMoney(power, 2) + "</text>" +
        '<text x="' + (padL + plotW / 2) + '" y="' + (H - 3) + '" text-anchor="middle" font-size="12" font-weight="600" fill="var(--text)">Purchasing Power of $100 Cash Kept Under a Mattress</text>' +
        "</svg>";

      body.querySelector("#l4Metrics").innerHTML =
        '<div class="metric-box danger"><div class="m-lbl">$100 Cash Buys</div><div class="m-val">' + fmtMoney(power, 2) + "</div></div>" +
        '<div class="metric-box orange"><div class="m-lbl">$100 Basket Costs</div><div class="m-val">' + fmtMoney(basketCost, 2) + "</div></div>" +
        '<div class="metric-box ' + (exactReal >= 0 ? "success" : "danger") + '"><div class="m-lbl">Real Interest Rate</div><div class="m-val">' + (exactReal >= 0 ? "+" : "") + fmtNum(exactReal, 2) + "%</div></div>" +
        '<div class="metric-box blue"><div class="m-lbl">Purchasing Power Lost</div><div class="m-val">' + fmtNum(100 - power, 1) + "%</div></div>";

      const ins = body.querySelector("#l4Insight");
      ins.className = "insight-banner" + (exactReal < 0 ? " warn" : " success");
      ins.innerHTML =
        "<strong>Fisher Equation Check:</strong> At <strong>" + fmtNum(pi, 1) + "%</strong> annual inflation, a $100 shopping cart today will cost <strong>" +
        fmtMoney(basketCost, 2) + "</strong> in " + yrs + " years. Your savings account paying " + fmtNum(state.nomRate, 1) +
        "% nominal gives a real return of roughly <strong>" + fmtNum(approxReal, 1) + "%</strong> (exact: " + fmtNum(exactReal, 2) + "%). " +
        (exactReal < 0 ? "Your cash is quietly losing buying power every year!" : "Your savings are beating inflation and growing in real buying power!");
    }

    container.querySelectorAll("[data-l4tab]").forEach(function (btn) {
      btn.addEventListener("click", function () {
        state.subtab = btn.getAttribute("data-l4tab");
        renderSubtab();
        onInteract(meta.id);
      });
    });

    renderSubtab();
  }

  /* ========================================================================
     LAB 5: Central Bank & Money Multiplier Console
     ======================================================================== */
  function mountLab5(container, meta, onInteract) {
    const state = {
      subtab: "multiplier",
      deposit: 1000,
      rr: 10,
      drag: 0,
      scenario: "recession",
      rate: 3.5,
      fiscal: 0,
    };

    const SCENARIOS = {
      recession: {
        name: "Deep Recession",
        desc: "Factories are idle, jobs are scarce (8.2% unemployment), and inflation is very low (0.7%).",
        baseGap: -3.5,
        baseUnemp: 8.2,
        baseInfl: 0.7,
        inflSens: 0.42,
        unempSens: 0.85,
        gapSens: 0.82,
      },
      inflation: {
        name: "High Inflation Spike",
        desc: "Prices are surging at 7.4% while the economy is running red-hot (+3.2% above capacity).",
        baseGap: 3.2,
        baseUnemp: 3.3,
        baseInfl: 7.4,
        inflSens: 1.15,
        unempSens: 0.42,
        gapSens: 0.78,
      },
      slowdown: {
        name: "Mild Slowdown",
        desc: "Growth has cooled, unemployment ticked up to 6.4%, and inflation sits softly at 1.4%.",
        baseGap: -1.8,
        baseUnemp: 6.4,
        baseInfl: 1.4,
        inflSens: 0.45,
        unempSens: 0.8,
        gapSens: 0.85,
      },
    };

    container.innerHTML = labShellHtml(
      meta,
      '<div class="subtab-bar">' +
        '<button type="button" class="subtab-btn active" data-l5tab="multiplier">A. Money Multiplier Cascade</button>' +
        '<button type="button" class="subtab-btn" data-l5tab="policy">B. Central Bank &amp; Fiscal Console</button>' +
      "</div>" +
      '<div id="l5Body"></div>'
    );

    const body = container.querySelector("#l5Body");

    function renderSubtab() {
      container.querySelectorAll("[data-l5tab]").forEach(function (b) {
        b.classList.toggle("active", b.getAttribute("data-l5tab") === state.subtab);
      });

      if (state.subtab === "multiplier") {
        body.innerHTML =
          '<div class="lab-grid">' +
            '<div class="lab-controls">' +
              '<div class="control-group">' +
                '<label class="control-label" for="l5Dep"><span>Initial New Deposit</span><span class="control-val" id="l5DepVal"></span></label>' +
                '<input id="l5Dep" type="range" min="500" max="5000" step="500" value="' + state.deposit + '" />' +
              "</div>" +
              '<div class="control-group">' +
                '<label class="control-label" for="l5RR"><span>Required Reserve Ratio</span><span class="control-val" id="l5RRVal"></span></label>' +
                '<input id="l5RR" type="range" min="5" max="50" step="5" value="' + state.rr + '" />' +
                '<span class="control-hint">Simple Money Multiplier = 1 &divide; Reserve Ratio</span>' +
              "</div>" +
              '<div class="control-group">' +
                '<label class="control-label" for="l5Drag"><span>Real-World Cash / Excess Reserve Drag</span><span class="control-val" id="l5DragVal"></span></label>' +
                '<input id="l5Drag" type="range" min="0" max="20" step="5" value="' + state.drag + '" />' +
                '<span class="control-hint">Keep at 0% for textbook max; raise to see why real multipliers are smaller.</span>' +
              "</div>" +
            "</div>" +
            '<div class="lab-visual-col">' +
              '<div class="svg-card" id="l5Svg"></div>' +
              '<div class="metrics-grid" id="l5Metrics"></div>' +
              '<div class="insight-banner" id="l5Insight"></div>' +
            "</div>" +
          "</div>";

        body.querySelector("#l5Dep").addEventListener("input", function (e) { state.deposit = Number(e.target.value); updateMult(); onInteract(meta.id); });
        body.querySelector("#l5RR").addEventListener("input", function (e) { state.rr = Number(e.target.value); updateMult(); onInteract(meta.id); });
        body.querySelector("#l5Drag").addEventListener("input", function (e) { state.drag = Number(e.target.value); updateMult(); onInteract(meta.id); });
        updateMult();
      } else {
        body.innerHTML =
          '<div class="lab-grid">' +
            '<div class="lab-controls">' +
              '<div class="control-group">' +
                '<div class="control-label"><span>Choose Economic Crisis</span></div>' +
                '<div class="preset-row" id="l5ScenBtns">' +
                  Object.keys(SCENARIOS).map(function (k) {
                    return '<button type="button" class="preset-btn' + (state.scenario === k ? " active" : "") + '" data-sc="' + k + '">' + esc(SCENARIOS[k].name) + "</button>";
                  }).join("") +
                "</div>" +
                '<span class="control-hint" id="l5ScenDesc"></span>' +
              "</div>" +
              '<div class="control-group">' +
                '<label class="control-label" for="l5Rate"><span>Central Bank Interest Rate</span><span class="control-val" id="l5RateVal"></span></label>' +
                '<input id="l5Rate" type="range" min="0" max="10" step="0.5" value="' + state.rate + '" />' +
                '<span class="control-hint">Neutral = 3.5%. Lower = gas pedal; Higher = brake.</span>' +
              "</div>" +
              '<div class="control-group">' +
                '<label class="control-label" for="l5Fisc"><span>Government Fiscal Stance</span><span class="control-val" id="l5FiscVal"></span></label>' +
                '<input id="l5Fisc" type="range" min="-3" max="3" step="0.5" value="' + state.fiscal + '" />' +
                '<span class="control-hint">Negative = spending cuts / higher taxes; Positive = stimulus.</span>' +
              "</div>" +
            "</div>" +
            '<div class="lab-visual-col">' +
              '<div class="svg-card" id="l5Svg"></div>' +
              '<div class="metrics-grid" id="l5Metrics"></div>' +
              '<div class="insight-banner" id="l5Insight"></div>' +
            "</div>" +
          "</div>";

        body.querySelector("#l5ScenBtns").addEventListener("click", function (e) {
          const btn = e.target.closest("[data-sc]");
          if (!btn) return;
          state.scenario = btn.getAttribute("data-sc");
          state.rate = 3.5;
          state.fiscal = 0;
          body.querySelector("#l5Rate").value = "3.5";
          body.querySelector("#l5Fisc").value = "0";
          body.querySelectorAll("[data-sc]").forEach(function (b) { b.classList.toggle("active", b === btn); });
          updatePolicy();
          onInteract(meta.id);
        });
        body.querySelector("#l5Rate").addEventListener("input", function (e) { state.rate = Number(e.target.value); updatePolicy(); onInteract(meta.id); });
        body.querySelector("#l5Fisc").addEventListener("input", function (e) { state.fiscal = Number(e.target.value); updatePolicy(); onInteract(meta.id); });
        updatePolicy();
      }
    }

    function updateMult() {
      const dep = state.deposit;
      const effLeak = Math.min(0.95, (state.rr + state.drag) / 100);
      const mult = 1 / effLeak;
      const totalMoney = dep * mult;
      const newLoans = totalMoney - dep;
      const keepFrac = 1 - effLeak;

      body.querySelector("#l5DepVal").textContent = fmtMoney(dep);
      body.querySelector("#l5RRVal").textContent = state.rr + "%";
      body.querySelector("#l5DragVal").textContent = state.drag + "%";

      // Build 6 rounds + "All later rounds"
      const rounds = [];
      let sumShown = 0;
      for (let r = 0; r < 6; r++) {
        const amt = dep * Math.pow(keepFrac, r);
        const kept = amt * effLeak;
        const lent = amt - kept;
        rounds.push({ label: "Round " + (r + 1), amt: amt, kept: kept, lent: lent });
        sumShown += amt;
      }
      const rest = Math.max(0, totalMoney - sumShown);

      const W = 540, H = 265, padL = 78, padR = 82, padT = 18, padB = 18;
      const barMaxW = W - padL - padR;
      const rowH = 31;
      let bars = "";

      rounds.forEach(function (rd, idx) {
        const y = padT + idx * rowH;
        const wTot = (rd.amt / dep) * barMaxW;
        const wKept = (rd.kept / dep) * barMaxW;
        const wLent = Math.max(0, wTot - wKept);
        bars += '<text x="' + (padL - 8) + '" y="' + (y + 15) + '" text-anchor="end" font-size="11" font-weight="600" fill="var(--text-secondary)">' + rd.label + "</text>";
        bars += '<rect x="' + padL + '" y="' + y + '" width="' + wKept.toFixed(1) + '" height="20" rx="3" fill="var(--chart-amber)"/>';
        bars += '<rect x="' + (padL + wKept).toFixed(1) + '" y="' + y + '" width="' + wLent.toFixed(1) + '" height="20" rx="3" fill="var(--chart-teal)"/>';
        bars += '<text x="' + (padL + wTot + 6).toFixed(1) + '" y="' + (y + 14) + '" font-size="10.5" fill="var(--text)">' + fmtMoney(rd.amt, 0) + "</text>";
      });

      const yRest = padT + 6 * rowH + 6;
      bars +=
        '<text x="' + padL + '" y="' + (yRest + 12) + '" font-size="11.5" font-weight="700" fill="var(--text-secondary)">+ Remaining Rounds: ' +
        fmtMoney(rest, 0) + "  &rarr;  Grand Total Deposits: " + fmtMoney(totalMoney, 0) + "</text>" +
        '<rect x="' + padL + '" y="' + (H - 18) + '" width="10" height="10" rx="2" fill="var(--chart-amber)"/><text x="' + (padL + 15) + '" y="' + (H - 9) + '" font-size="10.5" fill="var(--text-muted)">Held in Reserves / Cash</text>' +
        '<rect x="' + (padL + 165) + '" y="' + (H - 18) + '" width="10" height="10" rx="2" fill="var(--chart-teal)"/><text x="' + (padL + 180) + '" y="' + (H - 9) + '" font-size="10.5" fill="var(--text-muted)">Lent Out &amp; Re-Deposited</text>';

      body.querySelector("#l5Svg").innerHTML =
        '<svg class="sim-svg" viewBox="0 0 ' + W + " " + H + '" role="img" aria-label="Fractional reserve deposit expansion rounds">' + bars + "</svg>";

      body.querySelector("#l5Metrics").innerHTML =
        '<div class="metric-box accent"><div class="m-lbl">Money Multiplier</div><div class="m-val">' + fmtNum(mult, 2) + "x</div></div>" +
        '<div class="metric-box blue"><div class="m-lbl">Total Money Supply</div><div class="m-val">' + fmtMoney(totalMoney, 0) + "</div></div>" +
        '<div class="metric-box success"><div class="m-lbl">New Money Created</div><div class="m-val">' + fmtMoney(newLoans, 0) + "</div></div>" +
        '<div class="metric-box orange"><div class="m-lbl">Round 1 Loan</div><div class="m-val">' + fmtMoney(rounds[0].lent, 0) + "</div></div>";

      body.querySelector("#l5Insight").className = "insight-banner";
      body.querySelector("#l5Insight").innerHTML =
        "<strong>How Banks Multiply Money:</strong> When you deposit <strong>" + fmtMoney(dep) +
        "</strong>, the bank keeps " + (state.rr + state.drag) + "% (" + fmtMoney(rounds[0].kept, 0) + ") and lends out " +
        fmtMoney(rounds[0].lent, 0) + ". That borrower spends it, someone deposits it in another bank, and the cycle repeats up to <strong>" +
        fmtMoney(totalMoney, 0) + "</strong> total deposits (" + fmtNum(mult, 2) + "x)!";
    }

    function updatePolicy() {
      const sc = SCENARIOS[state.scenario];
      body.querySelector("#l5ScenDesc").textContent = sc.desc;
      body.querySelector("#l5RateVal").textContent = fmtNum(state.rate, 1) + "%";
      body.querySelector("#l5FiscVal").textContent = (state.fiscal > 0 ? "+" : "") + fmtNum(state.fiscal, 1) + "% GDP";

      const impulse = (3.5 - state.rate) * 0.9 + state.fiscal * 0.8;
      const gap = Math.max(-8, Math.min(8, sc.baseGap + impulse * sc.gapSens));
      const unemp = Math.max(2.5, Math.min(13, sc.baseUnemp - impulse * sc.unempSens));
      const infl = Math.max(-1.5, Math.min(13, sc.baseInfl + impulse * sc.inflSens));

      const inflOk = infl >= 1.5 && infl <= 3.0;
      const unempOk = unemp >= 3.5 && unemp <= 5.5;
      const gapOk = gap >= -1.0 && gap <= 1.0;
      const softLanding = inflOk && unempOk && gapOk;

      // Clean 3-gauge horizontal target dashboard SVG
      function gauge(y, label, val, min, max, tMin, tMax, unit) {
        const x0 = 138, gw = 330;
        const pos = function (v) { return x0 + (Math.max(min, Math.min(max, v)) - min) / (max - min) * gw; };
        const ok = val >= tMin && val <= tMax;
        const col = ok ? "var(--success)" : "var(--chart-rose)";
        return (
          '<text x="12" y="' + (y + 15) + '" font-size="12" font-weight="700" fill="var(--text)">' + label + "</text>" +
          '<rect x="' + x0 + '" y="' + y + '" width="' + gw + '" height="18" rx="9" fill="var(--bg-subtle)" stroke="var(--border)"/>' +
          '<rect x="' + pos(tMin).toFixed(1) + '" y="' + y + '" width="' + (pos(tMax) - pos(tMin)).toFixed(1) + '" height="18" rx="4" fill="var(--success-soft)" stroke="var(--success)" stroke-width="1.2"/>' +
          '<circle cx="' + pos(val).toFixed(1) + '" cy="' + (y + 9) + '" r="8" fill="' + col + '" stroke="var(--bg)" stroke-width="2"/>' +
          '<text x="' + (x0 + gw + 10) + '" y="' + (y + 14) + '" font-size="12" font-weight="700" fill="' + col + '">' + fmtNum(val, 1) + unit + "</text>" +
          '<text x="' + pos((tMin + tMax) / 2).toFixed(1) + '" y="' + (y + 33) + '" text-anchor="middle" font-size="10" fill="var(--text-muted)">Target: ' + tMin + " to " + tMax + unit + "</text>"
        );
      }

      body.querySelector("#l5Svg").innerHTML =
        '<svg class="sim-svg" viewBox="0 0 540 185" role="img" aria-label="Macroeconomic policy target gauges">' +
        gauge(18, "Inflation Rate", infl, -1, 11, 1.5, 3.0, "%") +
        gauge(74, "Unemployment", unemp, 2, 12, 3.5, 5.5, "%") +
        gauge(130, "GDP Output Gap", gap, -6, 6, -1.0, 1.0, "%") +
        "</svg>";

      body.querySelector("#l5Metrics").innerHTML =
        '<div class="metric-box ' + (inflOk ? "success" : "danger") + '"><div class="m-lbl">Inflation</div><div class="m-val">' + fmtNum(infl, 1) + "%</div></div>" +
        '<div class="metric-box ' + (unempOk ? "success" : "danger") + '"><div class="m-lbl">Unemployment</div><div class="m-val">' + fmtNum(unemp, 1) + "%</div></div>" +
        '<div class="metric-box ' + (gapOk ? "success" : "orange") + '"><div class="m-lbl">GDP Gap</div><div class="m-val">' + (gap >= 0 ? "+" : "") + fmtNum(gap, 1) + "%</div></div>" +
        '<div class="metric-box ' + (softLanding ? "success" : "accent") + '"><div class="m-lbl">Mission Status</div><div class="m-val" style="font-size:0.95rem">' + (softLanding ? "Soft Landing!" : "Adjusting...") + "</div></div>";

      const ins = body.querySelector("#l5Insight");
      if (softLanding) {
        ins.className = "insight-banner success";
        ins.innerHTML =
          "<strong>Soft Landing Achieved!</strong> You balanced the Dual Mandate: inflation is calm (" + fmtNum(infl, 1) +
          "%), unemployment is healthy (" + fmtNum(unemp, 1) + "%), and GDP is right near full capacity!";
      } else if (infl > 3.0) {
        ins.className = "insight-banner danger";
        ins.innerHTML =
          "<strong>Inflation Too Hot (" + fmtNum(infl, 1) + "%):</strong> Use contractionary policy — <strong>raise the interest rate</strong> above 3.5% and/or pull back fiscal stimulus to cool demand.";
      } else if (unemp > 5.5 || gap < -1.0) {
        ins.className = "insight-banner warn";
        ins.innerHTML =
          "<strong>Economy Still Slack (Unemployment " + fmtNum(unemp, 1) + "%):</strong> Use expansionary policy — <strong>lower interest rates</strong> below 3.5% and/or add fiscal stimulus to boost spending and hiring.";
      } else {
        ins.className = "insight-banner";
        ins.innerHTML = "<strong>Almost there!</strong> Fine-tune either lever slightly to land all three gauges inside the green target zones.";
      }
    }

    container.querySelectorAll("[data-l5tab]").forEach(function (btn) {
      btn.addEventListener("click", function () {
        state.subtab = btn.getAttribute("data-l5tab");
        renderSubtab();
        onInteract(meta.id);
      });
    });

    renderSubtab();
  }

  /* ========================================================================
     LAB 6: Comparative Advantage Trade Lab
     ======================================================================== */
  function mountLab6(container, meta, onInteract) {
    const state = {
      aL: 40,
      aS: 80,
      bL: 20,
      bS: 60,
      priceFrac: 0.5, // position between OC_low and OC_high (0.15..0.85)
    };

    container.innerHTML = labShellHtml(
      meta,
      '<div class="lab-grid">' +
        '<div class="lab-controls">' +
          '<div class="preset-row">' +
            '<button type="button" class="preset-btn active" id="l6Preset1">Alpha Better at Both</button>' +
            '<button type="button" class="preset-btn" id="l6Preset2">Classic Split</button>' +
            '<button type="button" class="preset-btn" id="l6Preset3">Same Opp. Cost</button>' +
          "</div>" +
          '<div class="control-group">' +
            '<label class="control-label" for="l6aL"><span>Alpha Max Laptops</span><span class="control-val" id="l6aLVal"></span></label>' +
            '<input id="l6aL" type="range" min="10" max="60" step="2" value="40" />' +
          "</div>" +
          '<div class="control-group">' +
            '<label class="control-label" for="l6aS"><span>Alpha Max Sneakers</span><span class="control-val" id="l6aSVal"></span></label>' +
            '<input id="l6aS" type="range" min="20" max="100" step="4" value="80" />' +
          "</div>" +
          '<div class="control-group">' +
            '<label class="control-label" for="l6bL"><span>Beta Max Laptops</span><span class="control-val" id="l6bLVal"></span></label>' +
            '<input id="l6bL" type="range" min="10" max="60" step="2" value="20" />' +
          "</div>" +
          '<div class="control-group">' +
            '<label class="control-label" for="l6bS"><span>Beta Max Sneakers</span><span class="control-val" id="l6bSVal"></span></label>' +
            '<input id="l6bS" type="range" min="20" max="100" step="4" value="60" />' +
          "</div>" +
          '<div class="control-group">' +
            '<label class="control-label" for="l6Price"><span>Terms of Trade (Sneakers / Laptop)</span><span class="control-val" id="l6PriceVal"></span></label>' +
            '<input id="l6Price" type="range" min="15" max="85" step="5" value="50" />' +
            '<span class="control-hint">Slide between the two opportunity costs to share trade gains.</span>' +
          "</div>" +
        "</div>" +
        '<div class="lab-visual-col">' +
          '<div class="dual-svg-grid" id="l6Svgs"></div>' +
          '<div class="metrics-grid" id="l6Metrics"></div>' +
          '<div class="insight-banner" id="l6Insight"></div>' +
        "</div>" +
      "</div>"
    );

    const aLIn = container.querySelector("#l6aL");
    const aSIn = container.querySelector("#l6aS");
    const bLIn = container.querySelector("#l6bL");
    const bSIn = container.querySelector("#l6bS");
    const pIn = container.querySelector("#l6Price");

    function ppfSvg(name, maxL, maxS, autL, autS, postL, postS, color) {
      const W = 265, H = 225, padL = 42, padR = 16, padT = 24, padB = 34;
      const plotW = W - padL - padR, plotH = H - padT - padB;
      const domL = Math.max(maxL, postL) * 1.18;
      const domS = Math.max(maxS, postS) * 1.18;
      const sx = function (l) { return padL + (l / domL) * plotW; };
      const sy = function (s) { return padT + plotH - (s / domS) * plotH; };

      const hasGain = postL > autL + 0.01 && postS > autS + 0.01;
      return (
        '<div class="svg-card">' +
        '<svg class="sim-svg" viewBox="0 0 ' + W + " " + H + '" role="img" aria-label="' + esc(name) + ' PPF and trade gain">' +
        '<text x="' + padL + '" y="14" font-size="11.5" font-weight="700" fill="var(--text)">' + esc(name) + "</text>" +
        '<polygon points="' + sx(0) + "," + sy(maxS) + " " + sx(maxL) + "," + sy(0) + " " + sx(0) + "," + sy(0) + '" fill="' + color + '" opacity="0.12"/>' +
        '<line x1="' + sx(0) + '" y1="' + sy(0) + '" x2="' + sx(domL) + '" y2="' + sy(0) + '" stroke="var(--chart-axis)" stroke-width="1.4"/>' +
        '<line x1="' + sx(0) + '" y1="' + sy(0) + '" x2="' + sx(0) + '" y2="' + sy(domS) + '" stroke="var(--chart-axis)" stroke-width="1.4"/>' +
        '<line x1="' + sx(0) + '" y1="' + sy(maxS) + '" x2="' + sx(maxL) + '" y2="' + sy(0) + '" stroke="' + color + '" stroke-width="2.5"/>' +
        // Autarky point
        '<circle cx="' + sx(autL).toFixed(1) + '" cy="' + sy(autS).toFixed(1) + '" r="4.8" fill="var(--text-muted)" stroke="var(--bg)" stroke-width="1.5"/>' +
        '<text x="' + Math.max(padL + 4, sx(autL) - 4).toFixed(1) + '" y="' + (sy(autS) + 15).toFixed(1) + '" text-anchor="' + (sx(autL) < padL + 72 ? "start" : "end") + '" font-size="9.5" fill="var(--text-muted)">Alone (' + fmtNum(autL, 1) + "," + fmtNum(autS, 1) + ")</text>" +
        // Post-trade point
        (hasGain
          ? '<line x1="' + sx(autL).toFixed(1) + '" y1="' + sy(autS).toFixed(1) + '" x2="' + sx(postL).toFixed(1) + '" y2="' + sy(postS).toFixed(1) + '" stroke="var(--success)" stroke-width="1.8" stroke-dasharray="3 2"/>' +
            '<circle cx="' + sx(postL).toFixed(1) + '" cy="' + sy(postS).toFixed(1) + '" r="5.5" fill="var(--success)" stroke="var(--bg)" stroke-width="1.8"/>' +
            '<text x="' + (sx(postL) > W - 88 ? sx(postL) - 6 : sx(postL) + 6).toFixed(1) + '" y="' + Math.max(26, sy(postS) - 7).toFixed(1) + '" text-anchor="' + (sx(postL) > W - 88 ? "end" : "start") + '" font-size="9.8" font-weight="700" fill="var(--success)">Trade (' + fmtNum(postL, 1) + "," + fmtNum(postS, 1) + ")</text>"
          : "") +
        '<text x="' + (padL + plotW / 2) + '" y="' + (H - 6) + '" text-anchor="middle" font-size="10.5" fill="var(--text-secondary)">Laptops (max ' + maxL + ")</text>" +
        '<text x="12" y="' + (padT + plotH / 2) + '" text-anchor="middle" font-size="10.5" fill="var(--text-secondary)" transform="rotate(-90 12 ' + (padT + plotH / 2) + ')">Sneakers (' + maxS + ")</text>" +
        "</svg></div>"
      );
    }

    function update() {
      const aL = state.aL, aS = state.aS, bL = state.bL, bS = state.bS;
      container.querySelector("#l6aLVal").textContent = aL;
      container.querySelector("#l6aSVal").textContent = aS;
      container.querySelector("#l6bLVal").textContent = bL;
      container.querySelector("#l6bSVal").textContent = bS;

      const ocAL = aS / aL; // Alpha's OC of 1 Laptop in Sneakers
      const ocBL = bS / bL; // Beta's OC of 1 Laptop in Sneakers

      const absL = aL > bL ? "Alpha" : bL > aL ? "Beta" : "Tie";
      const absS = aS > bS ? "Alpha" : bS > aS ? "Beta" : "Tie";

      const autAL = aL / 2, autAS = aS / 2;
      const autBL = bL / 2, autBS = bS / 2;

      if (Math.abs(ocAL - ocBL) < 0.001) {
        container.querySelector("#l6PriceVal").textContent = fmtNum(ocAL, 2) + " (No spread)";
        container.querySelector("#l6Svgs").innerHTML =
          ppfSvg("Country Alpha", aL, aS, autAL, autAS, autAL, autAS, "var(--chart-blue)") +
          ppfSvg("Country Beta", bL, bS, autBL, autBS, autBL, autBS, "var(--chart-orange)");
        container.querySelector("#l6Metrics").innerHTML =
          '<div class="metric-box blue"><div class="m-lbl">Alpha OC (1 Laptop)</div><div class="m-val">' + fmtNum(ocAL, 2) + " Snk</div></div>" +
          '<div class="metric-box orange"><div class="m-lbl">Beta OC (1 Laptop)</div><div class="m-val">' + fmtNum(ocBL, 2) + " Snk</div></div>" +
          '<div class="metric-box"><div class="m-lbl">Absolute Advantage</div><div class="m-val" style="font-size:0.9rem">' + absL + " / " + absS + "</div></div>" +
          '<div class="metric-box"><div class="m-lbl">Comparative Adv.</div><div class="m-val" style="font-size:0.9rem">None (Identical)</div></div>';
        container.querySelector("#l6Insight").className = "insight-banner warn";
        container.querySelector("#l6Insight").innerHTML =
          "<strong>No Comparative Advantage!</strong> Both countries give up exactly <strong>" + fmtNum(ocAL, 2) +
          " Sneakers per Laptop</strong>. Trade only creates gains when opportunity costs DIFFER. Nudge any slider to unlock mutual gains!";
        return;
      }

      // Identify Laptop specialist (lower OC of Laptop) and Sneaker specialist (higher OC of Laptop)
      const alphaLaptop = ocAL < ocBL;
      const ocLow = Math.min(ocAL, ocBL);
      const ocHigh = Math.max(ocAL, ocBL);
      const p = ocLow + state.priceFrac * (ocHigh - ocLow); // Sneakers per Laptop

      container.querySelector("#l6PriceVal").textContent = fmtNum(p, 2) + " Snk / Laptop";

      // Guaranteed mutually beneficial on-PPF specialization & trade volume
      const L1 = alphaLaptop ? aL : bL;
      const S1 = alphaLaptop ? aS : bS;
      const L2 = alphaLaptop ? bL : aL;
      const S2 = alphaLaptop ? bS : aS;

      const tMax1 = S1 / (ocLow + p);
      const tMax2 = L2 / (1 + p / ocHigh);
      const tradeL = 0.85 * Math.min(tMax1, tMax2);
      const tradeS = p * tradeL;

      const eps = 0.5 * (ocLow + p) * tradeL; // C1 shifts sneaker capacity into laptops
      const delta = 0.5 * (1 + p / ocHigh) * tradeL; // C2 shifts laptop capacity into sneakers

      const c1PostL = L1 / 2 + eps / ocLow - tradeL;
      const c1PostS = S1 / 2 - eps + tradeS;
      const c2PostL = L2 / 2 - delta + tradeL;
      const c2PostS = S2 / 2 + delta * ocHigh - tradeS;

      const postAL = alphaLaptop ? c1PostL : c2PostL;
      const postAS = alphaLaptop ? c1PostS : c2PostS;
      const postBL = alphaLaptop ? c2PostL : c1PostL;
      const postBS = alphaLaptop ? c2PostS : c1PostS;

      container.querySelector("#l6Svgs").innerHTML =
        ppfSvg("Country Alpha", aL, aS, autAL, autAS, postAL, postAS, "var(--chart-blue)") +
        ppfSvg("Country Beta", bL, bS, autBL, autBS, postBL, postBS, "var(--chart-orange)");

      const caL = alphaLaptop ? "Alpha" : "Beta";
      const caS = alphaLaptop ? "Beta" : "Alpha";

      container.querySelector("#l6Metrics").innerHTML =
        '<div class="metric-box blue"><div class="m-lbl">Alpha OC (1 Laptop)</div><div class="m-val">' + fmtNum(ocAL, 2) + " Snk</div></div>" +
        '<div class="metric-box orange"><div class="m-lbl">Beta OC (1 Laptop)</div><div class="m-val">' + fmtNum(ocBL, 2) + " Snk</div></div>" +
        '<div class="metric-box accent"><div class="m-lbl">Specializes In</div><div class="m-val" style="font-size:0.88rem">' + caL + ": L · " + caS + ": S</div></div>" +
        '<div class="metric-box success"><div class="m-lbl">Trade Gains (A / B)</div><div class="m-val" style="font-size:0.86rem">+' + fmtNum(postAL - autAL, 1) + "L,+" + fmtNum(postAS - autAS, 1) + "S | +" + fmtNum(postBL - autBL, 1) + "L,+" + fmtNum(postBS - autBS, 1) + "S</div></div>";

      const ins = container.querySelector("#l6Insight");
      ins.className = "insight-banner success";
      ins.innerHTML =
        "<strong>Both Countries Escape Their Own PPFs!</strong> " +
        (absL === absS && absL !== "Tie" ? "Even though <strong>" + absL + " has Absolute Advantage in BOTH goods</strong>, " : "") +
        "<strong>" + caL + "</strong> has the lower opportunity cost in Laptops (" + fmtNum(ocLow, 2) + " vs. " + fmtNum(ocHigh, 2) +
        " Sneakers), so <strong>" + caL + "</strong> exports <strong>" + fmtNum(tradeL, 1) + " Laptops</strong> to " + caS +
        " in exchange for <strong>" + fmtNum(tradeS, 1) + " Sneakers</strong> (at " + fmtNum(p, 2) + " Sneakers/Laptop). Both green dots sit strictly OUTSIDE each nation's own PPF!";
    }

    function applyPreset(aL, aS, bL, bS, activeId) {
      state.aL = aL; state.aS = aS; state.bL = bL; state.bS = bS; state.priceFrac = 0.5;
      aLIn.value = String(aL); aSIn.value = String(aS); bLIn.value = String(bL); bSIn.value = String(bS); pIn.value = "50";
      ["l6Preset1", "l6Preset2", "l6Preset3"].forEach(function (id) {
        container.querySelector("#" + id).classList.toggle("active", id === activeId);
      });
      update();
      onInteract(meta.id);
    }

    [aLIn, aSIn, bLIn, bSIn, pIn].forEach(function (el) {
      el.addEventListener("input", function () {
        state.aL = Number(aLIn.value);
        state.aS = Number(aSIn.value);
        state.bL = Number(bLIn.value);
        state.bS = Number(bSIn.value);
        state.priceFrac = Number(pIn.value) / 100;
        update();
        onInteract(meta.id);
      });
    });

    container.querySelector("#l6Preset1").addEventListener("click", function () { applyPreset(40, 80, 20, 60, "l6Preset1"); });
    container.querySelector("#l6Preset2").addEventListener("click", function () { applyPreset(50, 40, 20, 80, "l6Preset2"); });
    container.querySelector("#l6Preset3").addEventListener("click", function () { applyPreset(40, 80, 20, 40, "l6Preset3"); });

    update();
  }

  /* ========================================================================
     LAB 7: Game Theory (Prisoner's Dilemma) & Teen Compound Interest Lab
     ======================================================================== */
  function mountLab7(container, meta, onInteract) {
    const state = {
      subtab: "game",
      bot: "tft", // tft | coop | defect | grim
      history: [],
      myScore: 0,
      botScore: 0,
      // Compound interest state
      monthly: 100,
      rate: 7.5,
      earlyBirdMode: false,
    };

    const BOTS = {
      tft: { name: "Tit-for-Tat", desc: "Starts friendly, then copies your last move. Forgives if you cooperate again!" },
      coop: { name: "Always Cooperate", desc: "Always trusts you — easy to exploit, great for mutual rewards." },
      defect: { name: "Always Defect", desc: "Always plays selfishly. Cooperation gets exploited every round." },
      grim: { name: "Grim Trigger", desc: "Cooperates until you defect ONCE, then defects forever!" },
    };

    container.innerHTML = labShellHtml(
      meta,
      '<div class="subtab-bar">' +
        '<button type="button" class="subtab-btn active" data-l7tab="game">A. Repeated Prisoner\'s Dilemma</button>' +
        '<button type="button" class="subtab-btn" data-l7tab="compound">B. Teen Compound Interest (14 vs 24 vs 34)</button>' +
      "</div>" +
      '<div id="l7Body"></div>'
    );

    const body = container.querySelector("#l7Body");

    function botMove() {
      if (state.bot === "coop") return "C";
      if (state.bot === "defect") return "D";
      if (state.bot === "tft") {
        return state.history.length === 0 ? "C" : state.history[state.history.length - 1].you;
      }
      // Grim Trigger
      const everDefected = state.history.some(function (h) { return h.you === "D"; });
      return everDefected ? "D" : "C";
    }

    function payoff(you, opp) {
      if (you === "C" && opp === "C") return [3, 3];
      if (you === "D" && opp === "C") return [5, 0];
      if (you === "C" && opp === "D") return [0, 5];
      return [1, 1];
    }

    function renderSubtab() {
      container.querySelectorAll("[data-l7tab]").forEach(function (b) {
        b.classList.toggle("active", b.getAttribute("data-l7tab") === state.subtab);
      });

      if (state.subtab === "game") {
        body.innerHTML =
          '<div class="lab-grid">' +
            '<div class="lab-controls">' +
              '<div class="control-group">' +
                '<div class="control-label"><span>Opponent Strategy</span></div>' +
                '<div class="preset-row" id="l7BotBtns">' +
                  Object.keys(BOTS).map(function (k) {
                    return '<button type="button" class="preset-btn' + (state.bot === k ? " active" : "") + '" data-bot="' + k + '">' + esc(BOTS[k].name) + "</button>";
                  }).join("") +
                "</div>" +
                '<span class="control-hint" id="l7BotDesc"></span>' +
              "</div>" +
              '<div class="control-group">' +
                '<div class="control-label"><span>Your Next Move</span></div>' +
                '<div style="display:flex;gap:8px">' +
                  '<button type="button" class="btn btn-primary" style="flex:1" id="l7PlayC">Cooperate</button>' +
                  '<button type="button" class="btn btn-warm" style="flex:1" id="l7PlayD">Defect</button>' +
                "</div>" +
              "</div>" +
              '<button type="button" class="btn btn-sm" id="l7ResetGame">Reset Match</button>' +
            "</div>" +
            '<div class="lab-visual-col">' +
              '<div class="card" style="padding:16px" id="l7MatrixWrap"></div>' +
              '<div class="metrics-grid" id="l7Metrics"></div>' +
              '<div class="insight-banner" id="l7Insight"></div>' +
            "</div>" +
          "</div>";

        body.querySelector("#l7BotBtns").addEventListener("click", function (e) {
          const btn = e.target.closest("[data-bot]");
          if (!btn) return;
          state.bot = btn.getAttribute("data-bot");
          state.history = [];
          state.myScore = 0;
          state.botScore = 0;
          body.querySelectorAll("[data-bot]").forEach(function (b) { b.classList.toggle("active", b === btn); });
          updateGame();
          onInteract(meta.id);
        });
        body.querySelector("#l7PlayC").addEventListener("click", function () { playRound("C"); });
        body.querySelector("#l7PlayD").addEventListener("click", function () { playRound("D"); });
        body.querySelector("#l7ResetGame").addEventListener("click", function () {
          state.history = []; state.myScore = 0; state.botScore = 0; updateGame();
        });
        updateGame();
      } else {
        body.innerHTML =
          '<div class="lab-grid">' +
            '<div class="lab-controls">' +
              '<div class="control-group">' +
                '<label class="control-label" for="l7Mo"><span>Monthly Investment</span><span class="control-val" id="l7MoVal"></span></label>' +
                '<input id="l7Mo" type="range" min="25" max="300" step="25" value="' + state.monthly + '" />' +
              "</div>" +
              '<div class="control-group">' +
                '<label class="control-label" for="l7Rate"><span>Annual Compound Return</span><span class="control-val" id="l7RateVal"></span></label>' +
                '<input id="l7Rate" type="range" min="4" max="10" step="0.5" value="' + state.rate + '" />' +
                '<span class="control-hint">Broad stock index funds have historically averaged ~7% after inflation.</span>' +
              "</div>" +
              '<div class="control-group">' +
                '<div class="control-label"><span>Comparison Mode</span></div>' +
                '<div class="preset-row">' +
                  '<button type="button" class="preset-btn' + (!state.earlyBirdMode ? " active" : "") + '" id="l7ModeAll">Save Until Age 65</button>' +
                  '<button type="button" class="preset-btn' + (state.earlyBirdMode ? " active" : "") + '" id="l7ModeEarly">Early-Bird Miracle (14–24 Only!)</button>' +
                "</div>" +
              "</div>" +
            "</div>" +
            '<div class="lab-visual-col">' +
              '<div class="svg-card" id="l7Svg"></div>' +
              '<div class="metrics-grid" id="l7Metrics"></div>' +
              '<div class="insight-banner" id="l7Insight"></div>' +
            "</div>" +
          "</div>";

        body.querySelector("#l7Mo").addEventListener("input", function (e) { state.monthly = Number(e.target.value); updateCompound(); onInteract(meta.id); });
        body.querySelector("#l7Rate").addEventListener("input", function (e) { state.rate = Number(e.target.value); updateCompound(); onInteract(meta.id); });
        body.querySelector("#l7ModeAll").addEventListener("click", function () { state.earlyBirdMode = false; renderSubtab(); onInteract(meta.id); });
        body.querySelector("#l7ModeEarly").addEventListener("click", function () { state.earlyBirdMode = true; renderSubtab(); onInteract(meta.id); });
        updateCompound();
      }
    }

    function playRound(you) {
      const opp = botMove();
      const res = payoff(you, opp);
      state.myScore += res[0];
      state.botScore += res[1];
      state.history.push({ round: state.history.length + 1, you: you, opp: opp, pYou: res[0], pOpp: res[1] });
      updateGame();
      onInteract(meta.id);
    }

    function updateGame() {
      const last = state.history.length ? state.history[state.history.length - 1] : null;
      body.querySelector("#l7BotDesc").textContent = BOTS[state.bot].desc;

      function cellCls(y, o) {
        return "payoff-cell" + (last && last.you === y && last.opp === o ? " highlight" : "");
      }

      const recentHtml = state.history.slice(-8).map(function (h) {
        return '<span class="pill" style="font-size:0.72rem">R' + h.round + ": " + h.you + "/" + h.opp + " (+" + h.pYou + ")</span>";
      }).join(" ");

      body.querySelector("#l7MatrixWrap").innerHTML =
        '<table class="payoff-table">' +
          "<thead><tr><th>You \\ " + esc(BOTS[state.bot].name) + "</th><th>Opp: Cooperate</th><th>Opp: Defect</th></tr></thead>" +
          "<tbody>" +
            '<tr><th>You: Cooperate</th><td class="' + cellCls("C", "C") + '">You +3 · Opp +3<div style="font-size:0.72rem;color:var(--text-muted)">Mutual Reward</div></td>' +
            '<td class="' + cellCls("C", "D") + '">You +0 · Opp +5<div style="font-size:0.72rem;color:var(--text-muted)">Exploited</div></td></tr>' +
            '<tr><th>You: Defect</th><td class="' + cellCls("D", "C") + '">You +5 · Opp +0<div style="font-size:0.72rem;color:var(--text-muted)">Temptation</div></td>' +
            '<td class="' + cellCls("D", "D") + '">You +1 · Opp +1<div><span class="payoff-nash">1-Shot Nash Eq.</span></div></td></tr>' +
          "</tbody>" +
        "</table>" +
        (recentHtml ? '<div style="margin-top:10px;display:flex;flex-wrap:wrap;gap:5px">' + recentHtml + "</div>" : "");

      const rounds = state.history.length;
      const avg = rounds ? state.myScore / rounds : 0;

      body.querySelector("#l7Metrics").innerHTML =
        '<div class="metric-box accent"><div class="m-lbl">Rounds Played</div><div class="m-val">' + rounds + "</div></div>" +
        '<div class="metric-box blue"><div class="m-lbl">Your Score</div><div class="m-val">' + state.myScore + "</div></div>" +
        '<div class="metric-box orange"><div class="m-lbl">Opponent Score</div><div class="m-val">' + state.botScore + "</div></div>" +
        '<div class="metric-box"><div class="m-lbl">Your Avg / Round</div><div class="m-val">' + fmtNum(avg, 2) + "</div></div>";

      const ins = body.querySelector("#l7Insight");
      ins.className = "insight-banner";
      if (!last) {
        ins.innerHTML =
          "<strong>The Dilemma:</strong> In a single round, <strong>Defect</strong> beats Cooperate no matter what your opponent does (5&gt;3 and 1&gt;0), making (Defect, Defect) the Nash Equilibrium. Play 5+ rounds against <strong>Tit-for-Tat</strong> to see how repeated interaction changes the game!";
      } else {
        ins.innerHTML =
          "<strong>Round " + last.round + ":</strong> You chose <strong>" + (last.you === "C" ? "Cooperate" : "Defect") +
          "</strong> and " + esc(BOTS[state.bot].name) + " chose <strong>" + (last.opp === "C" ? "Cooperate" : "Defect") +
          "</strong> (You +" + last.pYou + ", Opp +" + last.pOpp + "). " +
          (state.bot === "tft"
            ? "Notice: steady cooperation earns 3/round, while defecting triggers retaliation and drops both players to 1/round!"
            : state.bot === "grim" && last.opp === "D"
            ? "Once Grim Trigger loses trust, cooperation can never be restored — a harsh reminder of reputation value."
            : "Try switching opponents to compare how shadow-of-the-future strategies outperform one-shot selfishness.");
      }
    }

    function simulateCurve(startAge, stopAge, endAge, pmt, annualRate) {
      const rm = annualRate / 100 / 12;
      let bal = 0;
      let contrib = 0;
      const pts = [];
      for (let age = 14; age <= endAge; age++) {
        pts.push({ age: age, val: bal });
        if (age < endAge) {
          for (let m = 0; m < 12; m++) {
            bal *= 1 + rm;
            if (age >= startAge && age < stopAge) {
              bal += pmt;
              contrib += pmt;
            }
          }
        }
      }
      return { pts: pts, finalVal: bal, contrib: contrib };
    }

    function updateCompound() {
      const pmt = state.monthly;
      const r = state.rate;
      const endAge = 65;

      body.querySelector("#l7MoVal").textContent = fmtMoney(pmt) + " / mo";
      body.querySelector("#l7RateVal").textContent = fmtNum(r, 1) + "% / yr";

      const stop14 = state.earlyBirdMode ? 24 : endAge;
      const s14 = simulateCurve(14, stop14, endAge, pmt, r);
      const s24 = simulateCurve(24, endAge, endAge, pmt, r);
      const s34 = simulateCurve(34, endAge, endAge, pmt, r);

      const maxVal = Math.max(s14.finalVal, s24.finalVal, s34.finalVal, 50000) * 1.1;
      const W = 540, H = 295, padL = 68, padR = 24, padT = 22, padB = 40;
      const plotW = W - padL - padR, plotH = H - padT - padB;
      const sx = function (age) { return padL + ((age - 14) / (endAge - 14)) * plotW; };
      const sy = function (v) { return padT + plotH - (v / maxVal) * plotH; };

      function pathOf(curve) {
        return curve.pts.map(function (pt, idx) {
          return (idx === 0 ? "M" : "L") + sx(pt.age).toFixed(1) + " " + sy(pt.val).toFixed(1);
        }).join(" ");
      }

      let grid = "";
      for (let i = 0; i <= 4; i++) {
        const v = (maxVal / 4) * i;
        grid += '<line x1="' + sx(14) + '" y1="' + sy(v) + '" x2="' + sx(endAge) + '" y2="' + sy(v) + '" stroke="var(--chart-grid)"/>';
        grid += '<text x="' + (padL - 8) + '" y="' + (sy(v) + 4) + '" text-anchor="end" font-size="10.5" fill="var(--chart-axis)">$' + Math.round(v / 1000) + "k</text>";
      }
      [14, 24, 34, 44, 54, 65].forEach(function (age) {
        grid += '<line x1="' + sx(age) + '" y1="' + sy(0) + '" x2="' + sx(age) + '" y2="' + sy(maxVal) + '" stroke="var(--chart-grid)"/>';
        grid += '<text x="' + sx(age) + '" y="' + (H - 18) + '" text-anchor="middle" font-size="11" fill="var(--chart-axis)">Age ' + age + "</text>";
      });

      body.querySelector("#l7Svg").innerHTML =
        '<svg class="sim-svg" viewBox="0 0 ' + W + " " + H + '" role="img" aria-label="Compound interest growth by starting age">' +
        grid +
        '<line x1="' + sx(14) + '" y1="' + sy(0) + '" x2="' + sx(endAge) + '" y2="' + sy(0) + '" stroke="var(--chart-axis)" stroke-width="1.5"/>' +
        '<line x1="' + sx(14) + '" y1="' + sy(0) + '" x2="' + sx(14) + '" y2="' + sy(maxVal) + '" stroke="var(--chart-axis)" stroke-width="1.5"/>' +
        '<path d="' + pathOf(s34) + '" fill="none" stroke="var(--chart-orange)" stroke-width="2.6"/>' +
        '<path d="' + pathOf(s24) + '" fill="none" stroke="var(--chart-blue)" stroke-width="2.8"/>' +
        '<path d="' + pathOf(s14) + '" fill="none" stroke="var(--chart-teal)" stroke-width="3.2"/>' +
        '<circle cx="' + sx(endAge) + '" cy="' + sy(s14.finalVal) + '" r="5" fill="var(--chart-teal)"/>' +
        '<circle cx="' + sx(endAge) + '" cy="' + sy(s24.finalVal) + '" r="5" fill="var(--chart-blue)"/>' +
        '<circle cx="' + sx(endAge) + '" cy="' + sy(s34.finalVal) + '" r="5" fill="var(--chart-orange)"/>' +
        '<text x="' + (padL + 8) + '" y="30" font-size="11" font-weight="700" fill="var(--chart-teal)">&#9632; Start Age 14' + (state.earlyBirdMode ? " (Stop at 24!)" : "") + "</text>" +
        '<text x="' + (padL + 8) + '" y="46" font-size="11" font-weight="700" fill="var(--chart-blue)">&#9632; Start Age 24 (Save to 65)</text>' +
        '<text x="' + (padL + 8) + '" y="62" font-size="11" font-weight="700" fill="var(--chart-orange)">&#9632; Start Age 34 (Save to 65)</text>' +
        "</svg>";

      body.querySelector("#l7Metrics").innerHTML =
        '<div class="metric-box accent"><div class="m-lbl">Start Age 14 (In: ' + fmtMoney(s14.contrib, 0) + ')</div><div class="m-val">' + fmtMoney(s14.finalVal, 0) + "</div></div>" +
        '<div class="metric-box blue"><div class="m-lbl">Start Age 24 (In: ' + fmtMoney(s24.contrib, 0) + ')</div><div class="m-val">' + fmtMoney(s24.finalVal, 0) + "</div></div>" +
        '<div class="metric-box orange"><div class="m-lbl">Start Age 34 (In: ' + fmtMoney(s34.contrib, 0) + ')</div><div class="m-val">' + fmtMoney(s34.finalVal, 0) + "</div></div>";

      const ins = body.querySelector("#l7Insight");
      ins.className = "insight-banner success";
      if (state.earlyBirdMode) {
        const beat = s14.finalVal > s24.finalVal;
        ins.innerHTML =
          "<strong>The Early-Bird Miracle:</strong> Saving " + fmtMoney(pmt) + "/mo ONLY from age 14 to 24 puts in just <strong>" +
          fmtMoney(s14.contrib, 0) + "</strong> total, yet grows to <strong>" + fmtMoney(s14.finalVal, 0) +
          "</strong> by 65 — compared to someone starting at 24 who contributes <strong>" + fmtMoney(s24.contrib, 0) +
          "</strong> (4.1x as much cash!) and ends at <strong>" + fmtMoney(s24.finalVal, 0) + "</strong>. " +
          (beat ? "Starting 10 years earlier literally beats 41 years of saving!" : "Raise the return rate to 7.5%+ to watch the 10-year teen head start actually overtake 41 years of saving!");
      } else {
        const growthShare = ((s14.finalVal - s14.contrib) / Math.max(1, s14.finalVal)) * 100;
        ins.innerHTML =
          "<strong>Time Is Your Superpower, Ryan:</strong> Starting at 14 instead of 24 adds <strong>" +
          fmtMoney(s14.finalVal - s24.finalVal, 0) + "</strong> extra wealth at age 65 — and <strong>" +
          fmtNum(growthShare, 0) + "%</strong> of your final total comes from compound growth, not your own deposits!";
      }
    }

    container.querySelectorAll("[data-l7tab]").forEach(function (btn) {
      btn.addEventListener("click", function () {
        state.subtab = btn.getAttribute("data-l7tab");
        renderSubtab();
        onInteract(meta.id);
      });
    });

    renderSubtab();
  }

  /* ========================================================================
     LAB 8: Economist's News Claim Analyzer
     ======================================================================== */
  function mountLab8(container, meta, onInteract) {
    const CHECKLIST = [
      { id: "corr", title: "1. Correlation vs. Causation", desc: "Could causation run backward, or is a hidden third factor driving both?" },
      { id: "opp", title: "2. Missing Opportunity Cost", desc: "What else could those same dollars, workers, or resources have produced?" },
      { id: "inc", title: "3. Incentive Trap", desc: "How will real people and businesses change their behavior in response?" },
      { id: "real", title: "4. Nominal vs. Real", desc: "Did they adjust for inflation, population size, or starting base?" },
      { id: "sr", title: "5. Short-Run vs. Long-Run (Winners & Losers)", desc: "Who pays the hidden cost, and what happens once people adjust over time?" },
    ];

    const CASES = [
      {
        tag: "Viral Social Post",
        headline: "\"Cities With More Police Officers Have Higher Crime Rates — Proving Police Cause Crime!\"",
        context: "A chart compares 50 cities and shows a strong positive correlation between police per 10,000 residents and total reported crimes.",
        primary: ["corr"],
        bonus: [],
        verdict:
          "Classic reverse causality! High-crime cities hire MORE police officers in response to crime — just like hospitals have lots of sick people because sick people go to hospitals, not because hospitals make people sick. To estimate causal impact, economists use natural experiments (like unexpected staffing changes during elections or terror alerts).",
      },
      {
        tag: "Local News Headline",
        headline: "\"City Passes Strict Law Freezing All Apartment Rents at $900 — Housing Crisis Solved Forever!\"",
        context: "Renters who already have apartments celebrate immediately, and the mayor predicts plenty of affordable apartments for every future resident.",
        primary: ["inc", "sr"],
        bonus: ["opp"],
        verdict:
          "Two classic traps: Incentives and Short-Run vs. Long-Run! In the short run, current tenants benefit from lower rent. In the long run, capping rent below market equilibrium shrinks the incentive to build new apartments or maintain older ones — shrinking housing supply and creating long waiting lists for newcomers.",
      },
      {
        tag: "Entertainment Blog",
        headline: "\"Movie Tickets Hit an All-Time Record of $14 — Going to the Movies Has Never Been Less Affordable!\"",
        context: "The article compares today's $14 ticket to $2.50 in 1979 without mentioning wages or overall prices.",
        primary: ["real"],
        bonus: [],
        verdict:
          "Nominal vs. Real trap! Because of 45+ years of cumulative inflation, almost EVERY nominal price hits 'record highs' over time. Once you adjust $2.50 in 1979 for inflation (CPI), it equals roughly $10–$11 today — and average hourly wages rose substantially too. Always compare in real, inflation-adjusted terms!",
      },
      {
        tag: "Press Release",
        headline: "\"Our $2 Billion Highway Project Created 2,000 Construction Jobs — Pure Economic Win With Zero Downside!\"",
        context: "The speech highlights the visible workers and bulldozers, concluding the project automatically makes society $2 billion richer.",
        primary: ["opp"],
        bonus: ["sr"],
        verdict:
          "Missing Opportunity Cost (Bastiat's 'Seen vs. Unseen')! The 2,000 construction jobs are visible. Unseen are the jobs, schools, small-business investments, or household spending that the same $2 billion in taxes or borrowing would have funded elsewhere. A highway is a win ONLY if its benefits exceed the next-best alternative!",
      },
      {
        tag: "Trade Policy Clip",
        headline: "\"A 50% Tariff on Imported Bicycles Will Save 500 Local Factory Jobs — Everybody Wins!\"",
        context: "Local bike manufacturers cheer the tariff, and the commentator says the country suffers no cost because foreign factories pay it.",
        primary: ["sr", "inc"],
        bonus: ["opp"],
        verdict:
          "Concentrated benefits, dispersed costs! First, domestic importers and consumers pay much of a tariff through higher bike prices (tax incidence). Second, saving 500 factory jobs is visible and concentrated, while millions of families paying $80 extra per bike have less to spend on other local businesses — creating trade-offs rather than a free lunch.",
      },
      {
        tag: "Parenting Newsletter",
        headline: "\"Study: Teens Who Own Violins Score 18% Higher on Math Tests — Buy Every Teen a Violin to Boost Math!\"",
        context: "The study surveyed 10,000 middle schoolers and found violin owners averaged much higher math scores than non-owners.",
        primary: ["corr"],
        bonus: ["opp"],
        verdict:
          "Omitted Variable (Confounding Factor) Bias! Families who buy violins and private lessons often also have higher incomes, more books at home, tutoring access, or parents heavily involved in academics. Those hidden third factors boost math scores even if the violin never leaves its case. Only a randomized experiment could separate the true effect!",
      },
    ];

    const state = {
      idx: 0,
      selected: {},
      checked: {},
      scores: {},
    };

    container.innerHTML = labShellHtml(meta, '<div id="l8Body"></div>');
    const body = container.querySelector("#l8Body");

    function renderCase() {
      const c = CASES[state.idx];
      const sel = state.selected[state.idx] || [];
      const isChecked = !!state.checked[state.idx];
      const totalSolved = Object.keys(state.scores).length;
      const totalCorrect = Object.values(state.scores).filter(Boolean).length;

      const casePills = CASES.map(function (_, i) {
        const done = state.checked[i];
        const ok = state.scores[i];
        return (
          '<button type="button" class="preset-btn' + (i === state.idx ? " active" : "") + '" data-case="' + i + '">' +
          "Case " + (i + 1) + (done ? (ok ? " &#10003;" : " &#9679;") : "") +
          "</button>"
        );
      }).join("");

      const checklistHtml = CHECKLIST.map(function (item) {
        const active = sel.indexOf(item.id) !== -1;
        let badge = "";
        if (isChecked) {
          if (c.primary.indexOf(item.id) !== -1) badge = ' <span class="pill pill-accent">Core Flaw</span>';
          else if (c.bonus.indexOf(item.id) !== -1) badge = ' <span class="pill">Also Relevant</span>';
        }
        return (
          '<label class="check-option' + (active ? " selected" : "") + '">' +
            '<input type="checkbox" value="' + item.id + '"' + (active ? " checked" : "") + (isChecked ? " disabled" : "") + " />" +
            "<div><strong>" + esc(item.title) + "</strong>" + badge + '<div style="font-size:0.82rem;color:var(--text-secondary)">' + esc(item.desc) + "</div></div>" +
          "</label>"
        );
      }).join("");

      let feedbackHtml = "";
      if (isChecked) {
        const hitAllPrimary = c.primary.every(function (p) { return sel.indexOf(p) !== -1; });
        const pickedWrong = sel.some(function (id) { return c.primary.indexOf(id) === -1 && c.bonus.indexOf(id) === -1; });
        const good = hitAllPrimary && !pickedWrong;
        feedbackHtml =
          '<div class="insight-banner ' + (good ? "success" : "warn") + '" style="margin-top:14px">' +
          "<strong>" + (good ? "Sharp Economist's Eye!" : "Good Effort — Here's the Core Economist Lens:") + "</strong> " +
          esc(c.verdict) +
          "</div>";
      }

      body.innerHTML =
        '<div style="display:flex;flex-wrap:wrap;justify-content:space-between;align-items:center;gap:10px;margin-bottom:14px">' +
          '<div class="preset-row">' + casePills + "</div>" +
          '<span class="pill pill-accent">Cases Analyzed: ' + totalSolved + "/6 · Nailed: " + totalCorrect + "</span>" +
        "</div>" +
        '<div class="news-headline-card">' +
          '<div class="news-source-tag">' + esc(c.tag) + " · Case " + (state.idx + 1) + " of " + CASES.length + "</div>" +
          '<p class="news-headline-text">' + esc(c.headline) + "</p>" +
          '<p style="margin:0;font-size:0.88rem;color:var(--text-secondary)">' + esc(c.context) + "</p>" +
        "</div>" +
        '<div style="font-size:0.86rem;font-weight:700;margin-bottom:8px">Which critical-thinking checks catch the main flaw here? (Select 1 or 2)</div>' +
        '<div class="checklist-grid">' + checklistHtml + "</div>" +
        '<div style="display:flex;flex-wrap:wrap;gap:10px;align-items:center">' +
          (!isChecked
            ? '<button type="button" class="btn btn-primary" id="l8CheckBtn"' + (sel.length === 0 ? " disabled" : "") + ">Evaluate My Analysis</button>"
            : '<button type="button" class="btn btn-soft" id="l8RetryBtn">Try This Case Again</button>') +
          (state.idx < CASES.length - 1
            ? '<button type="button" class="btn" id="l8NextBtn">Next Headline &rarr;</button>'
            : '<button type="button" class="btn" id="l8FirstBtn">Back to Case 1</button>') +
          (!isChecked && sel.length === 0 ? '<span id="l8PickHint" style="font-size:0.8rem;color:var(--text-muted)">Select at least one check above to evaluate</span>' : "") +
        "</div>" +
        feedbackHtml;

      body.querySelectorAll("[data-case]").forEach(function (btn) {
        btn.addEventListener("click", function () {
          state.idx = Number(btn.getAttribute("data-case"));
          renderCase();
        });
      });

      body.querySelectorAll('input[type="checkbox"]').forEach(function (cb) {
        cb.addEventListener("change", function () {
          const arr = Array.from(body.querySelectorAll('input[type="checkbox"]:checked')).map(function (x) { return x.value; });
          state.selected[state.idx] = arr;
          cb.closest(".check-option").classList.toggle("selected", cb.checked);
          const btn = body.querySelector("#l8CheckBtn");
          if (btn) btn.disabled = arr.length === 0;
          const hint = body.querySelector("#l8PickHint");
          if (hint) hint.style.display = arr.length === 0 ? "" : "none";
        });
      });

      const checkBtn = body.querySelector("#l8CheckBtn");
      if (checkBtn) {
        checkBtn.addEventListener("click", function () {
          const picked = state.selected[state.idx] || [];
          if (!picked.length) return;
          state.checked[state.idx] = true;
          const hitAll = c.primary.every(function (p) { return picked.indexOf(p) !== -1; });
          const noWrong = picked.every(function (p) { return c.primary.indexOf(p) !== -1 || c.bonus.indexOf(p) !== -1; });
          state.scores[state.idx] = hitAll && noWrong;
          renderCase();
          onInteract(meta.id);
        });
      }

      const retryBtn = body.querySelector("#l8RetryBtn");
      if (retryBtn) {
        retryBtn.addEventListener("click", function () {
          delete state.checked[state.idx];
          state.selected[state.idx] = [];
          renderCase();
        });
      }

      const nextBtn = body.querySelector("#l8NextBtn");
      if (nextBtn) {
        nextBtn.addEventListener("click", function () { state.idx += 1; renderCase(); });
      }
      const firstBtn = body.querySelector("#l8FirstBtn");
      if (firstBtn) {
        firstBtn.addEventListener("click", function () { state.idx = 0; renderCase(); });
      }
    }

    renderCase();
  }

  const MOUNTERS = {
    "lab-1": mountLab1,
    "lab-2": mountLab2,
    "lab-3": mountLab3,
    "lab-4": mountLab4,
    "lab-5": mountLab5,
    "lab-6": mountLab6,
    "lab-7": mountLab7,
    "lab-8": mountLab8,
  };

  window.ECON_SIMULATORS = {
    catalog: CATALOG,
    mount: function (labId, container, onInteract) {
      const meta = CATALOG.find(function (c) { return c.id === labId; }) || CATALOG[0];
      const fn = MOUNTERS[meta.id] || mountLab1;
      fn(container, meta, onInteract || function () {});
    },
  };
})();
