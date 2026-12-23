/* ==========================================================================
   labs.js — 6 Interactive, Offline HTML5 Canvas & Particle Physics Labs
   For Ryan's "The Complete Guide to Theoretical Physics"
   100% self-contained, accurate SI physics, clean RAF lifecycle management.
   ========================================================================== */

(function (global) {
  "use strict";

  const LAB_CATALOG = [
    {
      id: "cannonball",
      chapterNum: 2,
      chapterLabel: "Ch 02",
      title: "Newton's Cannonball & Orbits",
      shortTitle: "Newton's Cannonball",
      description:
        "Launch a cannonball horizontally from a 300 km mountain peak above Earth. Watch how launch speed transitions from sub-orbital impact to circular orbit, elliptical orbit, and escape velocity — while Total Energy stays conserved!",
    },
    {
      id: "light-clock",
      chapterNum: 6,
      chapterLabel: "Ch 06",
      title: "Einstein's Light Clock & Time Dilation",
      shortTitle: "Light Clock",
      description:
        "Compare a stationary Earth light clock with an identical clock aboard a speeding spaceship. Because light always travels at c, its diagonal path takes longer — slowing proper time by the Lorentz factor γ!",
    },
    {
      id: "lensing",
      chapterNum: 7,
      chapterLabel: "Ch 07",
      title: "Spacetime Curvature & Gravitational Lensing",
      shortTitle: "Gravitational Lensing",
      description:
        "Trace exact General Relativity null geodesics around a dense mass with Schwarzschild radius r_s = 2GM/c². Adjust mass and ray height to observe weak bending, photon-sphere looping, and black-hole capture!",
    },
    {
      id: "entropy",
      chapterNum: 8,
      chapterLabel: "Ch 08",
      title: "Boltzmann Entropy & Arrow of Time",
      shortTitle: "Boltzmann Entropy",
      description:
        "120 gas particles start trapped in the left half of an insulated box. Open the gate and watch them diffuse while exact microstate entropy S = k_B ln(Ω) climbs relentlessly toward equilibrium!",
    },
    {
      id: "double-slit",
      chapterNum: 9,
      chapterLabel: "Ch 09–10",
      title: "Quantum Double-Slit Interference Lab",
      shortTitle: "Double-Slit Lab",
      description:
        "Fire individual photons one at a time through two slits. Watch single dots mysteriously build an interference pattern — then turn ON the Which-Slit Detector to watch decoherence erase the fringes!",
    },
    {
      id: "standard-model",
      chapterNum: 13,
      chapterLabel: "Ch 13",
      title: "Standard Model Particle Explorer",
      shortTitle: "Standard Model",
      description:
        "Explore all 17 fundamental particles of nature — 6 quarks, 6 leptons, 4 gauge bosons, and the Higgs boson — with exact masses, charges, spins, forces, and an interactive Proton / Neutron / Atom builder!",
    },
  ];

  // Active lifecycle handle so switching labs or views cleanly stops RAF loops
  let activeCleanup = null;
  let activeLabId = null;

  function stopActive() {
    if (typeof activeCleanup === "function") {
      try {
        activeCleanup();
      } catch (e) {
        // Ignore cleanup errors
      }
    }
    activeCleanup = null;
  }

  function setupHiDPICanvas(canvas, logicalW, logicalH) {
    const dpr = Math.min(global.devicePixelRatio || 1, 2);
    canvas.width = Math.round(logicalW * dpr);
    canvas.height = Math.round(logicalH * dpr);
    canvas.style.aspectRatio = logicalW + " / " + logicalH;
    const ctx = canvas.getContext("2d");
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    return ctx;
  }

  function formatSci(val, digits) {
    if (!Number.isFinite(val)) return "—";
    if (val === 0) return "0";
    const exp = Math.floor(Math.log10(Math.abs(val)));
    const mant = val / Math.pow(10, exp);
    return mant.toFixed(digits || 2) + " × 10" + toSuperscript(String(exp));
  }

  function toSuperscript(str) {
    const map = {
      "-": "⁻",
      "+": "⁺",
      "0": "⁰",
      "1": "¹",
      "2": "²",
      "3": "³",
      "4": "⁴",
      "5": "⁵",
      "6": "⁶",
      "7": "⁷",
      "8": "⁸",
      "9": "⁹",
    };
    return str.replace(/[-+0-9]/g, function (c) {
      return map[c] || c;
    });
  }

  function wavelengthToRGB(nm) {
    let r = 0, g = 0, b = 0;
    if (nm >= 380 && nm < 440) {
      r = -(nm - 440) / (440 - 380);
      g = 0;
      b = 1;
    } else if (nm >= 440 && nm < 490) {
      r = 0;
      g = (nm - 440) / (490 - 440);
      b = 1;
    } else if (nm >= 490 && nm < 510) {
      r = 0;
      g = 1;
      b = -(nm - 510) / (510 - 490);
    } else if (nm >= 510 && nm < 580) {
      r = (nm - 510) / (580 - 510);
      g = 1;
      b = 0;
    } else if (nm >= 580 && nm < 645) {
      r = 1;
      g = -(nm - 645) / (645 - 580);
      b = 0;
    } else if (nm >= 645 && nm <= 750) {
      r = 1;
      g = 0;
      b = 0;
    }
    return {
      r: Math.round(r * 255),
      g: Math.round(g * 255),
      b: Math.round(b * 255),
      css: "rgb(" + Math.round(r * 255) + "," + Math.round(g * 255) + "," + Math.round(b * 255) + ")",
    };
  }

  /* ========================================================================
     LAB 1: Newton's Cannonball & Orbits (Chapter 02)
     Exact SI Earth gravity + symplectic Velocity Verlet integration
     ======================================================================== */
  function mountCannonballLab(container, meta) {
    const MU = 3.986004418e14; // G * M_earth (m^3 / s^2)
    const R_EARTH = 6.371e6;   // m
    const LAUNCH_ALT = 3.0e5;  // 300 km mountain above atmosphere
    const R0 = R_EARTH + LAUNCH_ALT; // 6.671e6 m
    const V_CIRC = Math.sqrt(MU / R0); // ~7729.8 m/s
    const V_ESC = Math.sqrt((2 * MU) / R0); // ~10931.6 m/s
    const V_MIN_ORBIT = Math.sqrt((2 * MU * R_EARTH) / (R0 * (R0 + R_EARTH))); // ~7640.5 m/s

    container.innerHTML =
      '<div class="lab-card">' +
        '<div class="lab-card-top">' +
          '<div>' +
            '<h2>' + meta.title + '</h2>' +
            '<p>' + meta.description + '</p>' +
          '</div>' +
        '</div>' +
        '<div class="lab-stage-grid">' +
          '<div class="lab-canvas-wrap">' +
            '<canvas id="cb-canvas" class="lab-canvas"></canvas>' +
          '</div>' +
          '<div class="lab-controls-panel">' +
            '<div class="control-group">' +
              '<div class="control-label-row">' +
                '<label for="cb-speed">Launch Speed v₀</label>' +
                '<span id="cb-speed-val" class="control-val">7.73 km/s</span>' +
              '</div>' +
              '<input id="cb-speed" class="lab-slider" type="range" min="2.50" max="12.50" step="0.01" value="7.73" />' +
            '</div>' +
            '<div class="lab-btn-row">' +
              '<button class="lab-btn" data-preset="5.50" type="button">Sub-Orbital</button>' +
              '<button class="lab-btn" data-preset="7.73" type="button">Circular (7.73)</button>' +
              '<button class="lab-btn" data-preset="9.40" type="button">Elliptical</button>' +
              '<button class="lab-btn" data-preset="11.20" type="button">Escape (&gt;10.93)</button>' +
            '</div>' +
            '<div class="lab-btn-row">' +
              '<button id="cb-launch" class="lab-btn primary" type="button">&#9654; Launch / Relaunch</button>' +
              '<button id="cb-pause" class="lab-btn" type="button">Pause</button>' +
              '<button id="cb-reset" class="lab-btn" type="button">Reset</button>' +
            '</div>' +
            '<div class="readout-grid">' +
              '<div class="readout-box full">' +
                '<div class="readout-label">Orbit Regime</div>' +
                '<div id="cb-regime" class="readout-value">Circular Orbit</div>' +
              '</div>' +
              '<div class="readout-box">' +
                '<div class="readout-label">Current Speed v</div>' +
                '<div id="cb-v" class="readout-value">7.73 km/s</div>' +
              '</div>' +
              '<div class="readout-box">' +
                '<div class="readout-label">Altitude h</div>' +
                '<div id="cb-alt" class="readout-value">300 km</div>' +
              '</div>' +
            '</div>' +
            '<div class="energy-bars">' +
              '<div class="energy-row">' +
                '<div class="energy-row-head"><span>Kinetic Energy (K/m = ½v²)</span><span id="cb-k-val">+29.9 MJ/kg</span></div>' +
                '<div class="energy-track"><div class="energy-center-line"></div><div id="cb-k-bar" class="energy-bar-fill" style="background:#38bdf8;"></div></div>' +
              '</div>' +
              '<div class="energy-row">' +
                '<div class="energy-row-head"><span>Potential Energy (U/m = −GM/r)</span><span id="cb-u-val">−59.8 MJ/kg</span></div>' +
                '<div class="energy-track"><div class="energy-center-line"></div><div id="cb-u-bar" class="energy-bar-fill" style="background:#a78bfa;"></div></div>' +
              '</div>' +
              '<div class="energy-row">' +
                '<div class="energy-row-head"><span>Total Energy (E/m = K/m + U/m)</span><span id="cb-e-val">−29.9 MJ/kg</span></div>' +
                '<div class="energy-track"><div class="energy-center-line"></div><div id="cb-e-bar" class="energy-bar-fill" style="background:#34d399;"></div></div>' +
              '</div>' +
            '</div>' +
          '</div>' +
        '</div>' +
        '<div class="lab-explainer">' +
          '<strong>The Physics:</strong> A satellite stays in orbit not because gravity disappears, but because it moves sideways so fast that Earth\'s surface curves away underneath it at the exact rate it falls! ' +
          'At 300 km altitude, circular orbit speed is <strong>v_circ = √(GM/r₀) ≈ 7.73 km/s</strong> and escape velocity is <strong>v_esc = √(2GM/r₀) ≈ 10.93 km/s</strong>. ' +
          'Notice that on an elliptical orbit, Kinetic Energy (K) and Potential Energy (U) trade back and forth continuously, while Total Energy (E = K + U) stays rock-steady! Bound orbits always have E &lt; 0; escaping trajectories have E ≥ 0.' +
        '</div>' +
      '</div>';

    const W = 640, H = 500;
    const canvas = container.querySelector("#cb-canvas");
    const ctx = setupHiDPICanvas(canvas, W, H);

    const speedSlider = container.querySelector("#cb-speed");
    const speedValEl = container.querySelector("#cb-speed-val");
    const regimeEl = container.querySelector("#cb-regime");
    const vEl = container.querySelector("#cb-v");
    const altEl = container.querySelector("#cb-alt");
    const kValEl = container.querySelector("#cb-k-val");
    const uValEl = container.querySelector("#cb-u-val");
    const eValEl = container.querySelector("#cb-e-val");
    const kBar = container.querySelector("#cb-k-bar");
    const uBar = container.querySelector("#cb-u-bar");
    const eBar = container.querySelector("#cb-e-bar");
    const pauseBtn = container.querySelector("#cb-pause");

    // Pre-generate subtle starfield
    const stars = [];
    for (let i = 0; i < 90; i++) {
      stars.push({
        x: (Math.sin(i * 127.1) * 0.5 + 0.5) * W,
        y: (Math.sin(i * 311.7) * 0.5 + 0.5) * H,
        r: (i % 3 === 0 ? 1.4 : 0.9),
        a: 0.25 + (i % 5) * 0.14,
      });
    }

    let state = {
      x: 0,
      y: R0,
      vx: V_CIRC,
      vy: 0,
      trail: [],
      running: true,
      crashed: false,
      escaped: false,
      elapsedSimSec: 0,
      maxR: R0 * 1.6,
    };

    function classifySpeed(v0) {
      if (v0 < V_MIN_ORBIT) return "Sub-Orbital Trajectory (Impacts Earth)";
      if (Math.abs(v0 - V_CIRC) < 60) return "Circular Orbit (E < 0)";
      if (v0 < V_ESC - 25) return "Elliptical Bound Orbit (E < 0)";
      if (Math.abs(v0 - V_ESC) <= 25) return "Parabolic Escape Trajectory (E ≈ 0)";
      return "Hyperbolic Escape Trajectory (E > 0)";
    }

    function resetSimulation(vKmS) {
      const v0 = vKmS * 1000;
      state.x = 0;
      state.y = R0;
      state.vx = v0;
      state.vy = 0;
      state.trail = [{ x: 0, y: R0 }];
      state.crashed = false;
      state.escaped = false;
      state.elapsedSimSec = 0;
      state.running = true;
      pauseBtn.textContent = "Pause";

      // Choose clean visual scale based on theoretical apogee
      const eps = 0.5 * v0 * v0 - MU / R0;
      if (eps < -1e5) {
        const semiMajor = -MU / (2 * eps);
        const rApo = Math.max(R0, 2 * semiMajor - R0);
        state.maxR = Math.min(Math.max(rApo * 1.18, R_EARTH * 2.0), R_EARTH * 6.5);
      } else {
        state.maxR = R_EARTH * 3.8;
      }
      regimeEl.textContent = classifySpeed(v0);
      updateReadouts();
    }

    function setEnergyBar(barEl, valueMJ, maxRangeMJ) {
      const clamped = Math.max(-maxRangeMJ, Math.min(maxRangeMJ, valueMJ));
      const pct = (Math.abs(clamped) / maxRangeMJ) * 50;
      if (clamped >= 0) {
        barEl.style.left = "50%";
        barEl.style.width = pct.toFixed(1) + "%";
      } else {
        barEl.style.left = (50 - pct).toFixed(1) + "%";
        barEl.style.width = pct.toFixed(1) + "%";
      }
    }

    function updateReadouts() {
      const r = Math.hypot(state.x, state.y);
      const v = Math.hypot(state.vx, state.vy);
      const altKm = Math.max(0, (r - R_EARTH) / 1000);
      const kMJ = (0.5 * v * v) / 1e6;
      const uMJ = (-MU / r) / 1e6;
      const eMJ = kMJ + uMJ;

      vEl.textContent = (v / 1000).toFixed(2) + " km/s";
      altEl.textContent = Math.round(altKm).toLocaleString() + " km";

      kValEl.textContent = "+" + kMJ.toFixed(1) + " MJ/kg";
      uValEl.textContent = uMJ.toFixed(1) + " MJ/kg";
      eValEl.textContent = (eMJ >= 0 ? "+" : "") + eMJ.toFixed(1) + " MJ/kg";

      const scaleMJ = 85;
      setEnergyBar(kBar, kMJ, scaleMJ);
      setEnergyBar(uBar, uMJ, scaleMJ);
      setEnergyBar(eBar, eMJ, scaleMJ);
    }

    function stepPhysics() {
      if (!state.running || state.crashed || state.escaped) return;

      // Symplectic Velocity Verlet integration (8 substeps/frame -> tiny energy drift)
      const substeps = 8;
      const dt = 3.0; // seconds per substep => 24 sim-sec/frame (~1440x real time)
      for (let s = 0; s < substeps; s++) {
        const r2 = state.x * state.x + state.y * state.y;
        const r = Math.sqrt(r2);
        const aFactor = -MU / (r2 * r);
        const ax1 = aFactor * state.x;
        const ay1 = aFactor * state.y;

        state.x += state.vx * dt + 0.5 * ax1 * dt * dt;
        state.y += state.vy * dt + 0.5 * ay1 * dt * dt;

        const r2Next = state.x * state.x + state.y * state.y;
        const rNext = Math.sqrt(r2Next);

        if (rNext <= R_EARTH) {
          // Project cleanly onto Earth's surface
          const scale = R_EARTH / rNext;
          state.x *= scale;
          state.y *= scale;
          state.crashed = true;
          regimeEl.textContent = "Impacted Earth! (Sub-Orbital)";
          break;
        }

        const aFactorNext = -MU / (r2Next * rNext);
        const ax2 = aFactorNext * state.x;
        const ay2 = aFactorNext * state.y;

        state.vx += 0.5 * (ax1 + ax2) * dt;
        state.vy += 0.5 * (ay1 + ay2) * dt;
        state.elapsedSimSec += dt;

        if (rNext > state.maxR * 1.45 && (0.5 * (state.vx * state.vx + state.vy * state.vy) - MU / rNext) >= -1e4) {
          state.escaped = true;
          regimeEl.textContent = "Escaped Earth's Gravity! (E ≥ 0)";
          break;
        }
      }

      const last = state.trail[state.trail.length - 1];
      if (!last || Math.hypot(state.x - last.x, state.y - last.y) > state.maxR * 0.012) {
        state.trail.push({ x: state.x, y: state.y });
        if (state.trail.length > 900) state.trail.shift();
      }
      updateReadouts();
    }

    function draw() {
      ctx.fillStyle = "#060c1a";
      ctx.fillRect(0, 0, W, H);

      // Stars
      for (let i = 0; i < stars.length; i++) {
        const s = stars[i];
        ctx.fillStyle = "rgba(226, 232, 240, " + s.a + ")";
        ctx.beginPath();
        ctx.arc(s.x, s.y, s.r, 0, Math.PI * 2);
        ctx.fill();
      }

      // World-to-screen mapping: place Earth slightly above center if elliptical apogee extends downward
      const cx = W * 0.5;
      const cy = H * 0.48;
      const scale = Math.min(W, H) * 0.44 / state.maxR;
      const toSX = function (wx) { return cx + wx * scale; };
      const toSY = function (wy) { return cy - wy * scale; };

      // Reference circular orbit dashed ring
      ctx.save();
      ctx.strokeStyle = "rgba(148, 163, 184, 0.22)";
      ctx.setLineDash([5, 5]);
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.arc(cx, cy, R0 * scale, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();

      // Earth atmosphere glow
      const earthPx = R_EARTH * scale;
      const atmoGrad = ctx.createRadialGradient(cx, cy, earthPx * 0.9, cx, cy, earthPx * 1.24);
      atmoGrad.addColorStop(0, "rgba(56, 189, 248, 0.35)");
      atmoGrad.addColorStop(1, "rgba(56, 189, 248, 0)");
      ctx.fillStyle = atmoGrad;
      ctx.beginPath();
      ctx.arc(cx, cy, earthPx * 1.24, 0, Math.PI * 2);
      ctx.fill();

      // Earth body
      const earthGrad = ctx.createRadialGradient(
        cx - earthPx * 0.25,
        cy - earthPx * 0.25,
        earthPx * 0.1,
        cx,
        cy,
        earthPx
      );
      earthGrad.addColorStop(0, "#38bdf8");
      earthGrad.addColorStop(0.55, "#1d4ed8");
      earthGrad.addColorStop(1, "#0f172a");
      ctx.fillStyle = earthGrad;
      ctx.beginPath();
      ctx.arc(cx, cy, earthPx, 0, Math.PI * 2);
      ctx.fill();

      // Stylized Earth continents hint
      ctx.save();
      ctx.beginPath();
      ctx.arc(cx, cy, earthPx, 0, Math.PI * 2);
      ctx.clip();
      ctx.fillStyle = "rgba(52, 211, 153, 0.38)";
      ctx.beginPath();
      ctx.ellipse(cx - earthPx * 0.25, cy - earthPx * 0.15, earthPx * 0.35, earthPx * 0.22, -0.3, 0, Math.PI * 2);
      ctx.fill();
      ctx.beginPath();
      ctx.ellipse(cx + earthPx * 0.32, cy + earthPx * 0.22, earthPx * 0.28, earthPx * 0.36, 0.4, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();

      // Newton's Mountain peak at north pole (0, R0)
      const peakY = toSY(R0);
      const surfY = toSY(R_EARTH);
      ctx.fillStyle = "#cbd5e1";
      ctx.beginPath();
      ctx.moveTo(cx - 5, surfY + 2);
      ctx.lineTo(cx, peakY);
      ctx.lineTo(cx + 5, surfY + 2);
      ctx.closePath();
      ctx.fill();

      // Trail
      if (state.trail.length > 1) {
        ctx.save();
        ctx.strokeStyle = state.crashed ? "#fb7185" : state.escaped ? "#fbbf24" : "#38bdf8";
        ctx.lineWidth = 2.4;
        ctx.beginPath();
        for (let i = 0; i < state.trail.length; i++) {
          const sx = toSX(state.trail[i].x);
          const sy = toSY(state.trail[i].y);
          if (i === 0) ctx.moveTo(sx, sy);
          else ctx.lineTo(sx, sy);
        }
        ctx.stroke();
        ctx.restore();
      }

      // Cannonball & velocity arrow
      const bx = toSX(state.x);
      const by = toSY(state.y);
      if (!state.crashed) {
        const vMag = Math.hypot(state.vx, state.vy);
        if (vMag > 1) {
          const arrowLen = Math.min(44, (vMag / 1000) * 3.4);
          const ux = state.vx / vMag;
          const uy = -state.vy / vMag; // canvas y inverted
          ctx.strokeStyle = "#fbbf24";
          ctx.lineWidth = 2;
          ctx.beginPath();
          ctx.moveTo(bx, by);
          ctx.lineTo(bx + ux * arrowLen, by + uy * arrowLen);
          ctx.stroke();
        }
      }

      ctx.fillStyle = state.crashed ? "#f43f5e" : "#ffffff";
      ctx.beginPath();
      ctx.arc(bx, by, state.crashed ? 6 : 5, 0, Math.PI * 2);
      ctx.fill();

      // Top-left HUD
      ctx.fillStyle = "rgba(226, 232, 240, 0.85)";
      ctx.font = "600 12px Segoe UI, sans-serif";
      ctx.fillText("Earth (R = 6,371 km)  •  Launch Alt = 300 km", 14, 22);
      ctx.fillStyle = "rgba(148, 163, 184, 0.85)";
      ctx.font = "11.5px Consolas, monospace";
      ctx.fillText("v_circ = 7.73 km/s   |   v_esc = 10.93 km/s   |   Sim t = " + (state.elapsedSimSec / 60).toFixed(1) + " min", 14, 40);
    }

    let rafId = 0;
    function loop() {
      stepPhysics();
      draw();
      rafId = global.requestAnimationFrame(loop);
    }

    speedSlider.addEventListener("input", function () {
      const v = parseFloat(speedSlider.value);
      speedValEl.textContent = v.toFixed(2) + " km/s";
      resetSimulation(v);
    });

    container.querySelectorAll("[data-preset]").forEach(function (btn) {
      btn.addEventListener("click", function () {
        const v = parseFloat(btn.getAttribute("data-preset"));
        speedSlider.value = v.toFixed(2);
        speedValEl.textContent = v.toFixed(2) + " km/s";
        resetSimulation(v);
      });
    });

    container.querySelector("#cb-launch").addEventListener("click", function () {
      resetSimulation(parseFloat(speedSlider.value));
    });

    pauseBtn.addEventListener("click", function () {
      state.running = !state.running;
      pauseBtn.textContent = state.running ? "Pause" : "Resume";
    });

    container.querySelector("#cb-reset").addEventListener("click", function () {
      speedSlider.value = "7.73";
      speedValEl.textContent = "7.73 km/s";
      resetSimulation(7.73);
    });

    resetSimulation(7.73);
    rafId = global.requestAnimationFrame(loop);

    return function cleanup() {
      global.cancelAnimationFrame(rafId);
    };
  }

  /* ========================================================================
     LAB 2: Einstein's Light Clock & Time Dilation (Chapter 06)
     Exact Lorentz factor gamma = 1/sqrt(1 - beta^2), zigzag path & triangle
     ======================================================================== */
  function mountLightClockLab(container, meta) {
    const C = 299792458; // m/s
    const MIRROR_DIST = 1.5; // 1.50 m -> 1 rest round-trip = 2L/c = 10.007 ns
    const REST_ROUND_TRIP_NS = ((2 * MIRROR_DIST) / C) * 1e9; // 10.0069 ns

    container.innerHTML =
      '<div class="lab-card">' +
        '<div class="lab-card-top">' +
          '<div>' +
            '<h2>' + meta.title + '</h2>' +
            '<p>' + meta.description + '</p>' +
          '</div>' +
        '</div>' +
        '<div class="lab-stage-grid">' +
          '<div class="lab-canvas-wrap">' +
            '<canvas id="lc-canvas" class="lab-canvas"></canvas>' +
          '</div>' +
          '<div class="lab-controls-panel">' +
            '<div class="control-group">' +
              '<div class="control-label-row">' +
                '<label for="lc-beta">Spaceship Speed (v / c)</label>' +
                '<span id="lc-beta-val" class="control-val">0.80 c</span>' +
              '</div>' +
              '<input id="lc-beta" class="lab-slider" type="range" min="0.00" max="0.99" step="0.001" value="0.80" />' +
            '</div>' +
            '<div class="lab-btn-row">' +
              '<button class="lab-btn" data-beta="0.000" type="button">0.00 c</button>' +
              '<button class="lab-btn" data-beta="0.600" type="button">0.60 c (γ=1.25)</button>' +
              '<button class="lab-btn" data-beta="0.866" type="button">0.866 c (γ=2.00)</button>' +
              '<button class="lab-btn" data-beta="0.990" type="button">0.99 c (γ=7.09)</button>' +
            '</div>' +
            '<div class="lab-btn-row">' +
              '<button id="lc-pause" class="lab-btn primary" type="button">Pause</button>' +
              '<button id="lc-reset" class="lab-btn" type="button">Reset Clocks</button>' +
            '</div>' +
            '<div class="readout-grid">' +
              '<div class="readout-box">' +
                '<div class="readout-label">Lorentz Factor γ</div>' +
                '<div id="lc-gamma" class="readout-value">1.667</div>' +
              '</div>' +
              '<div class="readout-box">' +
                '<div class="readout-label">Length Contraction</div>' +
                '<div id="lc-contract" class="readout-value">60.0% of L₀</div>' +
              '</div>' +
              '<div class="readout-box">' +
                '<div class="readout-label">Earth Time t</div>' +
                '<div id="lc-t-earth" class="readout-value">0.0 ns (0 ticks)</div>' +
              '</div>' +
              '<div class="readout-box">' +
                '<div class="readout-label">Ship Proper Time τ</div>' +
                '<div id="lc-t-ship" class="readout-value">0.0 ns (0 ticks)</div>' +
              '</div>' +
            '</div>' +
          '</div>' +
        '</div>' +
        '<div class="lab-explainer">' +
          '<strong>The Physics:</strong> Both clocks have mirror separation L = 1.50 m (perpendicular to motion, so L does not length-contract). ' +
          'In Earth\'s frame, the spaceship\'s photon must chase the moving mirrors along a diagonal hypotenuse of length <strong>cΔt/2</strong> while covering vertical height L and horizontal distance <strong>vΔt/2</strong>. ' +
          'By Pythagoras, (cΔt/2)² = L² + (vΔt/2)², giving <strong>Δt = γ Δτ</strong> where <strong>γ = 1/√(1 − v²/c²)</strong>! The photon still moves at exact speed c along the diagonal, so its vertical bounce speed is only c/γ.' +
        '</div>' +
      '</div>';

    const W = 640, H = 480;
    const canvas = container.querySelector("#lc-canvas");
    const ctx = setupHiDPICanvas(canvas, W, H);

    const betaSlider = container.querySelector("#lc-beta");
    const betaValEl = container.querySelector("#lc-beta-val");
    const gammaEl = container.querySelector("#lc-gamma");
    const contractEl = container.querySelector("#lc-contract");
    const earthTimeEl = container.querySelector("#lc-t-earth");
    const shipTimeEl = container.querySelector("#lc-t-ship");
    const pauseBtn = container.querySelector("#lc-pause");

    let beta = 0.80;
    let running = true;
    let coordTicks = 0; // Measured in Earth round-trips (1 tick = 10.007 ns)
    let shipTrail = [];
    let lastTimestamp = null;

    function getGamma(b) {
      return 1 / Math.sqrt(Math.max(1e-6, 1 - b * b));
    }

    function updateStaticReadouts() {
      const gamma = getGamma(beta);
      betaValEl.textContent = (beta === 0.866 ? "0.866" : beta.toFixed(2)) + " c";
      gammaEl.textContent = gamma.toFixed(3);
      contractEl.textContent = ((100 / gamma).toFixed(1)) + "% of L₀";
    }

    function resetClocks() {
      coordTicks = 0;
      shipTrail = [];
      lastTimestamp = null;
      updateTimeReadouts();
    }

    function updateTimeReadouts() {
      const gamma = getGamma(beta);
      const properTicks = coordTicks / gamma;
      const tNs = coordTicks * REST_ROUND_TRIP_NS;
      const tauNs = properTicks * REST_ROUND_TRIP_NS;
      earthTimeEl.textContent = tNs.toFixed(1) + " ns (" + Math.floor(coordTicks) + " ticks)";
      shipTimeEl.textContent = tauNs.toFixed(1) + " ns (" + Math.floor(properTicks) + " ticks)";
    }

    function triangleWave(phase) {
      // 0 -> 1 -> 0 over period 1
      const p = ((phase % 1) + 1) % 1;
      return p < 0.5 ? p * 2 : 2 - p * 2;
    }

    function drawClockAssembly(cx, topY, botY, halfW, photonY, color, label) {
      // Mirrors
      ctx.fillStyle = "#94a3b8";
      ctx.fillRect(cx - halfW, topY - 5, halfW * 2, 5);
      ctx.fillRect(cx - halfW, botY, halfW * 2, 5);

      // Subtle glowing mirror edge
      ctx.fillStyle = color;
      ctx.fillRect(cx - halfW, topY, halfW * 2, 2);
      ctx.fillRect(cx - halfW, botY - 2, halfW * 2, 2);

      // Vertical rails
      ctx.strokeStyle = "rgba(148, 163, 184, 0.25)";
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(cx - halfW + 4, topY);
      ctx.lineTo(cx - halfW + 4, botY);
      ctx.moveTo(cx + halfW - 4, topY);
      ctx.lineTo(cx + halfW - 4, botY);
      ctx.stroke();

      // Photon glow
      const grad = ctx.createRadialGradient(cx, photonY, 1, cx, photonY, 14);
      grad.addColorStop(0, "#ffffff");
      grad.addColorStop(0.35, color);
      grad.addColorStop(1, "rgba(0,0,0,0)");
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.arc(cx, photonY, 14, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = "#ffffff";
      ctx.beginPath();
      ctx.arc(cx, photonY, 4.2, 0, Math.PI * 2);
      ctx.fill();

      if (label) {
        ctx.fillStyle = "#cbd5e1";
        ctx.font = "600 11.5px Segoe UI, sans-serif";
        ctx.textAlign = "center";
        ctx.fillText(label, cx, botY + 22);
        ctx.textAlign = "left";
      }
    }

    function drawFrame(ts) {
      if (lastTimestamp === null) lastTimestamp = ts;
      const dtSec = Math.min(0.05, (ts - lastTimestamp) / 1000);
      lastTimestamp = ts;

      const gamma = getGamma(beta);
      if (running) {
        // 0.65 Earth round-trip ticks per real second for calm, readable motion
        coordTicks += dtSec * 0.65;
        updateTimeReadouts();
      }

      ctx.fillStyle = "#060c1a";
      ctx.fillRect(0, 0, W, H);

      // Divider between Earth panel (top) and Spaceship panel (bottom)
      const splitY = 215;
      ctx.strokeStyle = "rgba(148, 163, 184, 0.22)";
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(16, splitY);
      ctx.lineTo(W - 16, splitY);
      ctx.stroke();

      // --- TOP PANEL: Stationary Earth Clock ---
      const eTop = 58, eBot = 172;
      const mirrorH = eBot - eTop; // 114 px represents L = 1.50 m
      const earthPhase = triangleWave(coordTicks);
      const earthPhotonY = eBot - earthPhase * mirrorH;

      ctx.fillStyle = "#38bdf8";
      ctx.font = "700 13px Segoe UI, sans-serif";
      ctx.fillText("STATIONARY EARTH CLOCK (v = 0)", 20, 28);
      ctx.fillStyle = "#94a3b8";
      ctx.font = "12px Consolas, monospace";
      ctx.fillText("t = " + (coordTicks * REST_ROUND_TRIP_NS).toFixed(1) + " ns   |   Ticks: " + Math.floor(coordTicks), 20, 46);

      // Vertical beam path
      ctx.strokeStyle = "rgba(56, 189, 248, 0.35)";
      ctx.setLineDash([4, 4]);
      ctx.beginPath();
      ctx.moveTo(155, eTop);
      ctx.lineTo(155, eBot);
      ctx.stroke();
      ctx.setLineDash([]);

      drawClockAssembly(155, eTop, eBot, 34, earthPhotonY, "#38bdf8", "Straight path = L");

      // Pythagorean Time-Dilation Triangle diagram on top-right
      const triOriginX = 330, triOriginY = 170;
      const triH = 95;
      const triBase = Math.min(240, triH * beta * gamma); // Exact ratio: base/height = v*gamma/c = beta/sqrt(1-beta^2)
      ctx.fillStyle = "rgba(15, 23, 42, 0.75)";
      ctx.strokeStyle = "rgba(148, 163, 184, 0.25)";
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.roundRect ? ctx.roundRect(285, 36, 335, 160, 10) : ctx.rect(285, 36, 335, 160);
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = "#e2e8f0";
      ctx.font = "700 12px Segoe UI, sans-serif";
      ctx.fillText("Pythagorean Proof (Half-Tick Geometry)", 302, 56);

      // Right triangle: vertical leg L, horizontal leg v*dt/2, hypotenuse c*dt/2
      const bxEnd = triOriginX + Math.max(4, triBase);
      ctx.strokeStyle = "#38bdf8";
      ctx.lineWidth = 2.2;
      ctx.beginPath();
      ctx.moveTo(triOriginX, triOriginY);
      ctx.lineTo(triOriginX, triOriginY - triH);
      ctx.stroke();

      ctx.strokeStyle = "#94a3b8";
      ctx.beginPath();
      ctx.moveTo(triOriginX, triOriginY);
      ctx.lineTo(bxEnd, triOriginY);
      ctx.stroke();

      ctx.strokeStyle = "#fbbf24";
      ctx.lineWidth = 2.6;
      ctx.beginPath();
      ctx.moveTo(triOriginX, triOriginY - triH);
      ctx.lineTo(bxEnd, triOriginY);
      ctx.stroke();

      ctx.fillStyle = "#38bdf8";
      ctx.font = "11px Consolas, monospace";
      ctx.fillText("L = cΔτ/2", triOriginX - 36, triOriginY - triH * 0.5);
      ctx.fillStyle = "#fbbf24";
      ctx.fillText("cΔt/2", (triOriginX + bxEnd) * 0.5 + 8, triOriginY - triH * 0.52);
      ctx.fillStyle = "#cbd5e1";
      ctx.fillText("vΔt/2 (v = " + beta.toFixed(2) + "c)", triOriginX + 8, triOriginY + 15);

      // --- BOTTOM PANEL: Moving Spaceship Light Clock ---
      const sTop = 278, sBot = 392; // Exact same vertical height (114 px)
      const properTicks = coordTicks / gamma;
      const shipPhase = triangleWave(properTicks);
      const shipPhotonY = sBot - shipPhase * mirrorH;

      // Exact geometric scaling: photon speed = 2 * mirrorH pixels per Earth tick!
      // Horizontal speed of ship in pixels per Earth tick = beta * 2 * mirrorH!
      const pxPerEarthTickC = 2 * mirrorH;
      const trackMargin = 70;
      const trackSpan = W - trackMargin * 2;
      const rawShipX = beta === 0 ? W * 0.5 : trackMargin + ((coordTicks * beta * pxPerEarthTickC) % trackSpan);

      // Record zigzag trail cleanly (reset trail on wraparound)
      if (shipTrail.length > 0 && rawShipX < shipTrail[shipTrail.length - 1].x - 20) {
        shipTrail = [];
      }
      if (running || shipTrail.length === 0) {
        shipTrail.push({ x: rawShipX, y: shipPhotonY });
        if (shipTrail.length > 500) shipTrail.shift();
      }

      ctx.fillStyle = "#fbbf24";
      ctx.font = "700 13px Segoe UI, sans-serif";
      ctx.fillText("MOVING SPACESHIP CLOCK (v = " + beta.toFixed(2) + " c  |  γ = " + gamma.toFixed(2) + ")", 20, 242);
      ctx.fillStyle = "#94a3b8";
      ctx.font = "12px Consolas, monospace";
      ctx.fillText("τ = " + (properTicks * REST_ROUND_TRIP_NS).toFixed(1) + " ns   |   Ticks: " + Math.floor(properTicks) + "   |   v_vertical = c/γ = " + (1 / gamma).toFixed(2) + " c", 20, 260);

      // Draw zigzag light trail
      if (shipTrail.length > 1) {
        ctx.strokeStyle = "rgba(251, 191, 36, 0.72)";
        ctx.lineWidth = 2.2;
        ctx.beginPath();
        for (let i = 0; i < shipTrail.length; i++) {
          if (i === 0) ctx.moveTo(shipTrail[i].x, shipTrail[i].y);
          else ctx.lineTo(shipTrail[i].x, shipTrail[i].y);
        }
        ctx.stroke();
      }

      // Spaceship hull outline (showing Lorentz length contraction horizontally!)
      const contractedHalfW = Math.max(12, 34 / gamma);
      ctx.fillStyle = "rgba(30, 41, 59, 0.72)";
      ctx.strokeStyle = "rgba(251, 191, 36, 0.45)";
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.roundRect
        ? ctx.roundRect(rawShipX - contractedHalfW - 8, sTop - 10, (contractedHalfW + 8) * 2, mirrorH + 20, 10)
        : ctx.rect(rawShipX - contractedHalfW - 8, sTop - 10, (contractedHalfW + 8) * 2, mirrorH + 20);
      ctx.fill();
      ctx.stroke();

      drawClockAssembly(rawShipX, sTop, sBot, contractedHalfW, shipPhotonY, "#fbbf24", "Diagonal speed = c");

      // Bottom note
      ctx.fillStyle = "rgba(148, 163, 184, 0.85)";
      ctx.font = "11.5px Segoe UI, sans-serif";
      ctx.fillText("Notice: Ship hull narrows horizontally (L = L₀/γ), while vertical mirror height L stays unchanged.", 20, H - 16);

      rafId = global.requestAnimationFrame(drawFrame);
    }

    betaSlider.addEventListener("input", function () {
      beta = parseFloat(betaSlider.value);
      updateStaticReadouts();
      resetClocks();
    });

    container.querySelectorAll("[data-beta]").forEach(function (btn) {
      btn.addEventListener("click", function () {
        beta = parseFloat(btn.getAttribute("data-beta"));
        betaSlider.value = beta.toFixed(3);
        updateStaticReadouts();
        resetClocks();
      });
    });

    pauseBtn.addEventListener("click", function () {
      running = !running;
      pauseBtn.textContent = running ? "Pause" : "Resume";
      lastTimestamp = null;
    });

    container.querySelector("#lc-reset").addEventListener("click", resetClocks);

    updateStaticReadouts();
    updateTimeReadouts();
    let rafId = global.requestAnimationFrame(drawFrame);

    return function cleanup() {
      global.cancelAnimationFrame(rafId);
    };
  }

  /* ========================================================================
     LAB 3: Spacetime Curvature & Gravitational Lensing (Chapter 07)
     Exact Schwarzschild null geodesic ODE: d²u/dψ² + u = (3/2) r_s u²
     ======================================================================== */
  function integrateSchwarzschildRay(rs, b) {
    // Exact GR null geodesic starting from infinity: u(0) = 0, u'(0) = 1/b
    // Angle psi = pi - phi increases as light travels from left (-x) toward right (+x).
    const h = 0.008;
    let psi = 0;
    let u = 0;
    let du = 1 / b;
    const pts = [];
    let captured = false;
    let uMax = 0;

    function deriv(uVal, duVal) {
      return {
        du: duVal,
        ddu: 1.5 * rs * uVal * uVal - uVal,
      };
    }

    const maxSteps = 3500; // Allows multiple loops near photon sphere
    for (let step = 0; step < maxSteps; step++) {
      if (u > 1e-6) {
        const r = 1 / u;
        if (r < 600) {
          const phi = Math.PI - psi;
          pts.push({ x: r * Math.cos(phi), y: r * Math.sin(phi), r: r });
        }
      }
      if (u > uMax) uMax = u;

      // RK4 step
      const k1 = deriv(u, du);
      const k2 = deriv(u + 0.5 * h * k1.du, du + 0.5 * h * k1.ddu);
      const k3 = deriv(u + 0.5 * h * k2.du, du + 0.5 * h * k2.ddu);
      const k4 = deriv(u + h * k3.du, du + h * k3.ddu);

      const nextU = u + (h / 6) * (k1.du + 2 * k2.du + 2 * k3.du + k4.du);
      const nextDu = du + (h / 6) * (k1.ddu + 2 * k2.ddu + 2 * k3.ddu + k4.ddu);
      const nextPsi = psi + h;

      // Crossed event horizon r <= r_s
      if (rs > 0 && nextU >= 1 / rs) {
        captured = true;
        const phiCap = Math.PI - nextPsi;
        pts.push({ x: rs * Math.cos(phiCap), y: rs * Math.sin(phiCap), r: rs });
        break;
      }

      // Escaped back to infinity (u crosses 0 downward after passing closest approach)
      if (step > 5 && nextU <= 0) {
        // Linear interpolation for exact exit angle psi_exit
        const frac = u / (u - nextU);
        psi = psi + frac * h;
        break;
      }

      u = nextU;
      du = nextDu;
      psi = nextPsi;
    }

    const deflectionRad = captured ? null : Math.max(0, psi - Math.PI);
    const rMin = uMax > 0 ? 1 / uMax : Infinity;
    return {
      points: pts,
      captured: captured,
      deflectionRad: deflectionRad,
      rMin: rMin,
    };
  }

  function mountLensingLab(container, meta) {
    const RS_PER_SOLAR_MASS_KM = 2.95325; // 2*G*M_sun / c^2 in km

    container.innerHTML =
      '<div class="lab-card">' +
        '<div class="lab-card-top">' +
          '<div>' +
            '<h2>' + meta.title + '</h2>' +
            '<p>' + meta.description + '</p>' +
          '</div>' +
        '</div>' +
        '<div class="lab-stage-grid">' +
          '<div class="lab-canvas-wrap">' +
            '<canvas id="gl-canvas" class="lab-canvas"></canvas>' +
          '</div>' +
          '<div class="lab-controls-panel">' +
            '<div class="control-group">' +
              '<div class="control-label-row">' +
                '<label for="gl-mass">Central Mass M</label>' +
                '<span id="gl-mass-val" class="control-val">5.0 M☉</span>' +
              '</div>' +
              '<input id="gl-mass" class="lab-slider" type="range" min="1.0" max="15.0" step="0.5" value="5.0" />' +
            '</div>' +
            '<div class="control-group">' +
              '<div class="control-label-row">' +
                '<label for="gl-impact">Light Ray Height (b)</label>' +
                '<span id="gl-impact-val" class="control-val">65 km</span>' +
              '</div>' +
              '<input id="gl-impact" class="lab-slider" type="range" min="12" max="140" step="1" value="65" />' +
            '</div>' +
            '<div class="lab-btn-row">' +
              '<button id="gl-bundle" class="lab-btn active" type="button">Ray Bundle: ON</button>' +
              '<button id="gl-pause" class="lab-btn" type="button">Pause Photons</button>' +
              '<button id="gl-reset" class="lab-btn" type="button">Reset</button>' +
            '</div>' +
            '<div class="readout-grid">' +
              '<div class="readout-box">' +
                '<div class="readout-label">Event Horizon r_s</div>' +
                '<div id="gl-rs" class="readout-value">14.8 km</div>' +
              '</div>' +
              '<div class="readout-box">' +
                '<div class="readout-label">Capture Cutoff b_crit</div>' +
                '<div id="gl-bcrit" class="readout-value">38.4 km</div>' +
              '</div>' +
              '<div class="readout-box full">' +
                '<div class="readout-label">Exact GR Deflection Δθ</div>' +
                '<div id="gl-defl" class="readout-value">31.5°</div>' +
              '</div>' +
              '<div class="readout-box">' +
                '<div class="readout-label">Weak-Field 4GM/(c²b)</div>' +
                '<div id="gl-weak" class="readout-value">26.0°</div>' +
              '</div>' +
              '<div class="readout-box">' +
                '<div class="readout-label">Clock Rate at r_min</div>' +
                '<div id="gl-clock" class="readout-value">0.84 × t_∞</div>' +
              '</div>' +
            '</div>' +
          '</div>' +
        '</div>' +
        '<div class="lab-explainer">' +
          '<strong>The Physics:</strong> Light follows the straightest possible path (a <em>null geodesic</em>) through curved spacetime. ' +
          'General Relativity predicts exact bending from <strong>d²u/dψ² + u = (3/2) r_s u²</strong>, giving weak-field deflection <strong>Δθ = 4GM/(c²b) = 2r_s/b</strong> — exactly <em>twice</em> the naive Newtonian value because BOTH time curvature and space curvature contribute equally to bending light! ' +
          'Any ray with impact parameter <strong>b ≤ (3√3/2) r_s ≈ 2.60 r_s</strong> spirals inside the photon sphere (1.5 r_s) and is captured by the black hole.' +
        '</div>' +
      '</div>';

    const W = 640, H = 480;
    const canvas = container.querySelector("#gl-canvas");
    const ctx = setupHiDPICanvas(canvas, W, H);

    const massSlider = container.querySelector("#gl-mass");
    const impactSlider = container.querySelector("#gl-impact");
    const massValEl = container.querySelector("#gl-mass-val");
    const impactValEl = container.querySelector("#gl-impact-val");
    const rsEl = container.querySelector("#gl-rs");
    const bcritEl = container.querySelector("#gl-bcrit");
    const deflEl = container.querySelector("#gl-defl");
    const weakEl = container.querySelector("#gl-weak");
    const clockEl = container.querySelector("#gl-clock");
    const bundleBtn = container.querySelector("#gl-bundle");
    const pauseBtn = container.querySelector("#gl-pause");

    let massSolar = 5.0;
    let impactKm = 65;
    let showBundle = true;
    let running = true;
    let animPhase = 0;

    let cachedPrimary = null;
    let cachedBundle = [];

    const KM_VIEW_HALF_X = 210;
    const KM_VIEW_HALF_Y = 158;

    function recomputeRays() {
      const rs = massSolar * RS_PER_SOLAR_MASS_KM;
      const bCrit = (1.5 * Math.sqrt(3)) * rs;

      cachedPrimary = integrateSchwarzschildRay(rs, impactKm);
      cachedBundle = [];
      const offsets = [-125, -95, -65, -40, 40, 65, 95, 125];
      for (let i = 0; i < offsets.length; i++) {
        const bAbs = Math.abs(offsets[i]);
        const sign = offsets[i] >= 0 ? 1 : -1;
        const res = integrateSchwarzschildRay(rs, bAbs);
        cachedBundle.push({ sign: sign, b: bAbs, res: res });
      }

      massValEl.textContent = massSolar.toFixed(1) + " M☉";
      impactValEl.textContent = impactKm.toFixed(0) + " km";
      rsEl.textContent = rs.toFixed(1) + " km";
      bcritEl.textContent = bCrit.toFixed(1) + " km (2.60 r_s)";

      const weakDeg = ((2 * rs) / impactKm) * (180 / Math.PI);
      weakEl.textContent = weakDeg.toFixed(1) + "°";

      if (cachedPrimary.captured) {
        deflEl.textContent = "CAPTURED by Black Hole!";
        clockEl.textContent = "0.00 (Horizon)";
      } else {
        const deg = cachedPrimary.deflectionRad * (180 / Math.PI);
        deflEl.textContent = deg.toFixed(1) + "° (exact GR)";
        const dilation = Math.sqrt(Math.max(0, 1 - rs / cachedPrimary.rMin));
        clockEl.textContent = dilation.toFixed(3) + " × t_∞";
      }
    }

    function kmToSX(xKm) { return W * 0.5 + (xKm / KM_VIEW_HALF_X) * (W * 0.5); }
    function kmToSY(yKm) { return H * 0.5 - (yKm / KM_VIEW_HALF_Y) * (H * 0.5); }

    function drawWarpedGrid(rs) {
      // Subtle gravitational potential / spacetime curvature visual grid
      ctx.strokeStyle = "rgba(56, 189, 248, 0.13)";
      ctx.lineWidth = 1;
      const step = 28;
      function warp(xKm, yKm) {
        const r = Math.hypot(xKm, yKm);
        const safeR = Math.max(r, rs * 1.15, 6);
        const pull = Math.min(0.62, (rs * 1.35) / safeR);
        return {
          x: xKm * (1 - pull * 0.38),
          y: yKm * (1 - pull * 0.38),
        };
      }
      for (let gx = -210; gx <= 210; gx += step) {
        ctx.beginPath();
        for (let gy = -168; gy <= 168; gy += 8) {
          const p = warp(gx, gy);
          if (gy === -168) ctx.moveTo(kmToSX(p.x), kmToSY(p.y));
          else ctx.lineTo(kmToSX(p.x), kmToSY(p.y));
        }
        ctx.stroke();
      }
      for (let gy = -140; gy <= 140; gy += step) {
        ctx.beginPath();
        for (let gx = -210; gx <= 210; gx += 8) {
          const p = warp(gx, gy);
          if (gx === -210) ctx.moveTo(kmToSX(p.x), kmToSY(p.y));
          else ctx.lineTo(kmToSX(p.x), kmToSY(p.y));
        }
        ctx.stroke();
      }
    }

    function drawGeodesic(res, sign, color, width, animateDot) {
      const pts = res.points;
      if (pts.length < 2) return;
      ctx.strokeStyle = color;
      ctx.lineWidth = width;
      ctx.beginPath();
      for (let i = 0; i < pts.length; i++) {
        const sx = kmToSX(pts[i].x);
        const sy = kmToSY(pts[i].y * sign);
        if (i === 0) ctx.moveTo(sx, sy);
        else ctx.lineTo(sx, sy);
      }
      ctx.stroke();

      if (animateDot) {
        // Animate 2 photon wavepackets moving along the geodesic points
        for (let k = 0; k < 2; k++) {
          const frac = (animPhase + k * 0.5) % 1;
          const idx = Math.min(pts.length - 1, Math.floor(frac * pts.length));
          const sx = kmToSX(pts[idx].x);
          const sy = kmToSY(pts[idx].y * sign);
          const g = ctx.createRadialGradient(sx, sy, 1, sx, sy, 9);
          g.addColorStop(0, "#ffffff");
          g.addColorStop(0.45, color);
          g.addColorStop(1, "rgba(0,0,0,0)");
          ctx.fillStyle = g;
          ctx.beginPath();
          ctx.arc(sx, sy, 9, 0, Math.PI * 2);
          ctx.fill();
        }
      }
    }

    function draw() {
      const rs = massSolar * RS_PER_SOLAR_MASS_KM;
      const pxPerKm = (W * 0.5) / KM_VIEW_HALF_X;

      ctx.fillStyle = "#060c1a";
      ctx.fillRect(0, 0, W, H);

      drawWarpedGrid(rs);

      // Unbent straight reference line for primary ray
      ctx.save();
      ctx.strokeStyle = "rgba(148, 163, 184, 0.30)";
      ctx.setLineDash([5, 5]);
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.moveTo(0, kmToSY(impactKm));
      ctx.lineTo(W, kmToSY(impactKm));
      ctx.stroke();
      ctx.restore();

      // Background ray bundle
      if (showBundle) {
        for (let i = 0; i < cachedBundle.length; i++) {
          const item = cachedBundle[i];
          const col = item.res.captured ? "rgba(244, 63, 94, 0.35)" : "rgba(56, 189, 248, 0.42)";
          drawGeodesic(item.res, item.sign, col, 1.5, true);
        }
      }

      // Highlighted primary ray
      drawGeodesic(
        cachedPrimary,
        1,
        cachedPrimary.captured ? "#fb7185" : "#fbbf24",
        3.0,
        true
      );

      // Photon sphere (1.5 r_s)
      const cx = W * 0.5, cy = H * 0.5;
      ctx.save();
      ctx.strokeStyle = "rgba(251, 191, 36, 0.6)";
      ctx.setLineDash([4, 4]);
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.arc(cx, cy, 1.5 * rs * pxPerKm, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();

      // Gravitational glow around black hole
      const bhR = Math.max(4, rs * pxPerKm);
      const glow = ctx.createRadialGradient(cx, cy, bhR * 0.95, cx, cy, bhR * 2.4);
      glow.addColorStop(0, "rgba(251, 146, 60, 0.72)");
      glow.addColorStop(0.35, "rgba(139, 92, 246, 0.32)");
      glow.addColorStop(1, "rgba(0, 0, 0, 0)");
      ctx.fillStyle = glow;
      ctx.beginPath();
      ctx.arc(cx, cy, bhR * 2.4, 0, Math.PI * 2);
      ctx.fill();

      // Event Horizon (r_s)
      ctx.fillStyle = "#000000";
      ctx.strokeStyle = "#f97316";
      ctx.lineWidth = 1.8;
      ctx.beginPath();
      ctx.arc(cx, cy, bhR, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      // Legend HUD
      ctx.fillStyle = "rgba(226, 232, 240, 0.9)";
      ctx.font = "600 12px Segoe UI, sans-serif";
      ctx.fillText("Incoming Starlight (Left → Right)  •  Yellow = Selected Ray", 14, 22);
      ctx.fillStyle = "rgba(251, 191, 36, 0.85)";
      ctx.font = "11px Consolas, monospace";
      ctx.fillText("Orange Ring: Event Horizon r_s = " + rs.toFixed(1) + " km   |   Dashed: Photon Sphere 1.5 r_s", 14, 40);
    }

    let rafId = 0;
    function loop() {
      if (running) {
        animPhase = (animPhase + 0.008) % 1;
      }
      draw();
      rafId = global.requestAnimationFrame(loop);
    }

    massSlider.addEventListener("input", function () {
      massSolar = parseFloat(massSlider.value);
      recomputeRays();
    });

    impactSlider.addEventListener("input", function () {
      impactKm = parseFloat(impactSlider.value);
      recomputeRays();
    });

    bundleBtn.addEventListener("click", function () {
      showBundle = !showBundle;
      bundleBtn.textContent = showBundle ? "Ray Bundle: ON" : "Ray Bundle: OFF";
      bundleBtn.classList.toggle("active", showBundle);
    });

    pauseBtn.addEventListener("click", function () {
      running = !running;
      pauseBtn.textContent = running ? "Pause Photons" : "Resume Photons";
    });

    container.querySelector("#gl-reset").addEventListener("click", function () {
      massSolar = 5.0;
      impactKm = 65;
      showBundle = true;
      running = true;
      massSlider.value = "5.0";
      impactSlider.value = "65";
      bundleBtn.textContent = "Ray Bundle: ON";
      bundleBtn.classList.add("active");
      pauseBtn.textContent = "Pause Photons";
      recomputeRays();
    });

    recomputeRays();
    rafId = global.requestAnimationFrame(loop);

    return function cleanup() {
      global.cancelAnimationFrame(rafId);
    };
  }

  /* ========================================================================
     LAB 4: Boltzmann Entropy & Arrow of Time (Chapter 08)
     120 gas particles + exact S = k_B ln(C(N, N_L)) + live graph
     ======================================================================== */
  function mountEntropyLab(container, meta) {
    const N_PARTICLES = 120;
    const K_B = 1.380649e-23; // Exact SI Boltzmann constant (J/K)

    // Precompute exact log-factorials for exact binomial multiplicity Omega = C(120, N_L)
    const logFact = new Float64Array(N_PARTICLES + 1);
    for (let i = 1; i <= N_PARTICLES; i++) {
      logFact[i] = logFact[i - 1] + Math.log(i);
    }
    const MAX_S_OVER_KB = logFact[N_PARTICLES] - 2 * logFact[N_PARTICLES / 2]; // 80.5560...

    function calcSOverKb(nLeft) {
      const nRight = N_PARTICLES - nLeft;
      return logFact[N_PARTICLES] - logFact[nLeft] - logFact[nRight];
    }

    function formatOmegaFromLn(lnOmega) {
      if (lnOmega <= 1e-9) return "1";
      const log10Val = lnOmega / Math.LN10;
      const exp = Math.floor(log10Val);
      const mant = Math.pow(10, log10Val - exp);
      if (exp < 4) return Math.round(Math.exp(lnOmega)).toLocaleString();
      return mant.toFixed(2) + " × 10" + toSuperscript(String(exp));
    }

    container.innerHTML =
      '<div class="lab-card">' +
        '<div class="lab-card-top">' +
          '<div>' +
            '<h2>' + meta.title + '</h2>' +
            '<p>' + meta.description + '</p>' +
          '</div>' +
        '</div>' +
        '<div class="lab-stage-grid">' +
          '<div class="lab-canvas-wrap">' +
            '<canvas id="en-canvas" class="lab-canvas"></canvas>' +
          '</div>' +
          '<div class="lab-controls-panel">' +
            '<div class="lab-btn-row">' +
              '<button id="en-gate" class="lab-btn primary" type="button">Open Gate</button>' +
              '<button id="en-pause" class="lab-btn" type="button">Pause</button>' +
              '<button id="en-reset" class="lab-btn" type="button">Reset (All Left)</button>' +
            '</div>' +
            '<div class="control-group">' +
              '<div class="control-label-row">' +
                '<label for="en-temp">Gas Temperature T</label>' +
                '<span id="en-temp-val" class="control-val">300 K</span>' +
              '</div>' +
              '<input id="en-temp" class="lab-slider" type="range" min="100" max="900" step="25" value="300" />' +
            '</div>' +
            '<div class="readout-grid">' +
              '<div class="readout-box">' +
                '<div class="readout-label">Left / Right</div>' +
                '<div id="en-split" class="readout-value">120 | 0</div>' +
              '</div>' +
              '<div class="readout-box">' +
                '<div class="readout-label">Entropy S / k_B</div>' +
                '<div id="en-skb" class="readout-value">0.00 / ' + MAX_S_OVER_KB.toFixed(2) + '</div>' +
              '</div>' +
              '<div class="readout-box full">' +
                '<div class="readout-label">Microstates Ω = C(120, N_L)</div>' +
                '<div id="en-omega" class="readout-value">1</div>' +
              '</div>' +
              '<div class="readout-box full">' +
                '<div class="readout-label">Physical Entropy S = k_B ln Ω</div>' +
                '<div id="en-sj" class="readout-value">0.00 × 10⁻²¹ J/K</div>' +
              '</div>' +
            '</div>' +
          '</div>' +
        '</div>' +
        '<div class="lab-explainer">' +
          '<strong>The Physics:</strong> No force pushes the gas into the right half! Each particle just bounces randomly according to time-reversible mechanics. ' +
          'Yet there is only <strong>1 way</strong> for all 120 particles to be on the left (Ω = 1, S = 0), versus <strong>~9.66 × 10³⁴ ways</strong> for them to split 60–60 (S/k_B ≈ ' + MAX_S_OVER_KB.toFixed(2) + '). ' +
          'Higher temperature T increases particle speed (v_rms ∝ √T), speeding up diffusion toward equilibrium!' +
        '</div>' +
      '</div>';

    const W = 640, H = 500;
    const BOX_X = 24, BOX_Y = 34, BOX_W = 592, BOX_H = 260;
    const MID_X = BOX_X + BOX_W / 2;
    const RADIUS = 4.2;

    const GRAPH_X = 48, GRAPH_Y = 330, GRAPH_W = 564, GRAPH_H = 142;

    const canvas = container.querySelector("#en-canvas");
    const ctx = setupHiDPICanvas(canvas, W, H);

    const gateBtn = container.querySelector("#en-gate");
    const pauseBtn = container.querySelector("#en-pause");
    const tempSlider = container.querySelector("#en-temp");
    const tempValEl = container.querySelector("#en-temp-val");
    const splitEl = container.querySelector("#en-split");
    const skbEl = container.querySelector("#en-skb");
    const omegaEl = container.querySelector("#en-omega");
    const sjEl = container.querySelector("#en-sj");

    let particles = [];
    let gateOpen = false;
    let running = true;
    let temperature = 300;
    let history = [];
    let frameCount = 0;

    function initParticles() {
      particles = [];
      history = [];
      gateOpen = false;
      running = true;
      frameCount = 0;
      gateBtn.textContent = "Open Gate";
      gateBtn.classList.add("primary");
      pauseBtn.textContent = "Pause";

      const speedBase = 2.4 * Math.sqrt(temperature / 300);
      for (let i = 0; i < N_PARTICLES; i++) {
        // Place neatly inside left half with jitter
        const col = i % 10;
        const row = Math.floor(i / 10);
        const px = BOX_X + 18 + col * ((BOX_W / 2 - 36) / 9) + (Math.random() - 0.5) * 8;
        const py = BOX_Y + 18 + row * ((BOX_H - 36) / 11) + (Math.random() - 0.5) * 6;
        // Avoid purely vertical velocity so no particle stays stuck forever
        let angle = Math.random() * Math.PI * 2;
        if (Math.abs(Math.cos(angle)) < 0.18) angle += 0.35;
        const spd = speedBase * (0.75 + Math.random() * 0.5);
        particles.push({
          x: px,
          y: py,
          vx: Math.cos(angle) * spd,
          vy: Math.sin(angle) * spd,
        });
      }
      history.push(0);
      updateMetrics(N_PARTICLES);
    }

    function rescaleSpeeds(oldT, newT) {
      const factor = Math.sqrt(newT / oldT);
      for (let i = 0; i < particles.length; i++) {
        particles[i].vx *= factor;
        particles[i].vy *= factor;
      }
    }

    function updateMetrics(nLeft) {
      const nRight = N_PARTICLES - nLeft;
      const sKb = calcSOverKb(nLeft);
      const sPhys = sKb * K_B * 1e21; // in 10^-21 J/K
      splitEl.textContent = nLeft + " | " + nRight;
      skbEl.textContent = sKb.toFixed(2) + " / " + MAX_S_OVER_KB.toFixed(2);
      omegaEl.textContent = formatOmegaFromLn(sKb);
      sjEl.textContent = sPhys.toFixed(2) + " × 10⁻²¹ J/K";
      return sKb;
    }

    function stepParticles() {
      const gateGapTop = BOX_Y + BOX_H * 0.28;
      const gateGapBot = BOX_Y + BOX_H * 0.72;

      for (let i = 0; i < particles.length; i++) {
        const p = particles[i];
        const prevX = p.x;
        p.x += p.vx;
        p.y += p.vy;

        // Outer box walls
        if (p.x - RADIUS < BOX_X) {
          p.x = BOX_X + RADIUS;
          p.vx = Math.abs(p.vx);
        } else if (p.x + RADIUS > BOX_X + BOX_W) {
          p.x = BOX_X + BOX_W - RADIUS;
          p.vx = -Math.abs(p.vx);
        }
        if (p.y - RADIUS < BOX_Y) {
          p.y = BOX_Y + RADIUS;
          p.vy = Math.abs(p.vy);
        } else if (p.y + RADIUS > BOX_Y + BOX_H) {
          p.y = BOX_Y + BOX_H - RADIUS;
          p.vy = -Math.abs(p.vy);
        }

        // Center divider wall (solid when closed; solid above/below doorway when open)
        const inDoorway = gateOpen && p.y > gateGapTop + RADIUS && p.y < gateGapBot - RADIUS;
        if (!inDoorway) {
          if (prevX <= MID_X && p.x + RADIUS > MID_X) {
            p.x = MID_X - RADIUS;
            p.vx = -Math.abs(p.vx);
          } else if (prevX >= MID_X && p.x - RADIUS < MID_X) {
            p.x = MID_X + RADIUS;
            p.vx = Math.abs(p.vx);
          }
        }
      }

      // Elastic equal-mass 2D disk collisions (N=120 -> fast O(N^2) < 7200 checks!)
      const minDist = RADIUS * 2;
      const minDist2 = minDist * minDist;
      for (let i = 0; i < particles.length; i++) {
        const a = particles[i];
        for (let j = i + 1; j < particles.length; j++) {
          const b = particles[j];
          const dx = b.x - a.x;
          const dy = b.y - a.y;
          const d2 = dx * dx + dy * dy;
          if (d2 > 0.001 && d2 < minDist2) {
            const d = Math.sqrt(d2);
            const nx = dx / d;
            const ny = dy / d;
            const overlap = 0.5 * (minDist - d);
            a.x -= nx * overlap;
            a.y -= ny * overlap;
            b.x += nx * overlap;
            b.y += ny * overlap;

            const dvx = a.vx - b.vx;
            const dvy = a.vy - b.vy;
            const vn = dvx * nx + dvy * ny;
            if (vn > 0) {
              a.vx -= vn * nx;
              a.vy -= vn * ny;
              b.vx += vn * nx;
              b.vy += vn * ny;
            }
          }
        }
      }

      let nLeft = 0;
      for (let i = 0; i < particles.length; i++) {
        if (particles[i].x < MID_X) nLeft++;
      }
      const sKb = updateMetrics(nLeft);
      frameCount++;
      if (frameCount % 4 === 0) {
        history.push(sKb);
        if (history.length > 260) history.shift();
      }
    }

    function draw() {
      ctx.fillStyle = "#060c1a";
      ctx.fillRect(0, 0, W, H);

      // Chamber background halves
      ctx.fillStyle = "rgba(56, 189, 248, 0.05)";
      ctx.fillRect(BOX_X, BOX_Y, BOX_W / 2, BOX_H);
      ctx.fillStyle = "rgba(167, 139, 250, 0.05)";
      ctx.fillRect(MID_X, BOX_Y, BOX_W / 2, BOX_H);

      // Outer box frame
      ctx.strokeStyle = "#475569";
      ctx.lineWidth = 2.5;
      ctx.strokeRect(BOX_X, BOX_Y, BOX_W, BOX_H);

      // Divider wall / Gate
      const gateGapTop = BOX_Y + BOX_H * 0.28;
      const gateGapBot = BOX_Y + BOX_H * 0.72;
      ctx.strokeStyle = gateOpen ? "#34d399" : "#f59e0b";
      ctx.lineWidth = 4;
      ctx.beginPath();
      if (gateOpen) {
        ctx.moveTo(MID_X, BOX_Y);
        ctx.lineTo(MID_X, gateGapTop);
        ctx.moveTo(MID_X, gateGapBot);
        ctx.lineTo(MID_X, BOX_Y + BOX_H);
      } else {
        ctx.moveTo(MID_X, BOX_Y);
        ctx.lineTo(MID_X, BOX_Y + BOX_H);
      }
      ctx.stroke();

      // Particles colored gently by speed
      for (let i = 0; i < particles.length; i++) {
        const p = particles[i];
        const spd = Math.hypot(p.vx, p.vy);
        ctx.fillStyle = spd > 3.6 ? "#fb7185" : spd > 2.2 ? "#38bdf8" : "#60a5fa";
        ctx.beginPath();
        ctx.arc(p.x, p.y, RADIUS, 0, Math.PI * 2);
        ctx.fill();
      }

      // Box labels
      ctx.fillStyle = "#cbd5e1";
      ctx.font = "600 12px Segoe UI, sans-serif";
      ctx.fillText("Left Half", BOX_X + 10, BOX_Y - 10);
      ctx.fillText("Right Half", MID_X + 10, BOX_Y - 10);
      ctx.fillStyle = gateOpen ? "#34d399" : "#fbbf24";
      ctx.fillText(gateOpen ? "Gate: OPEN" : "Gate: CLOSED", MID_X - 38, BOX_Y - 10);

      // --- Real-Time Entropy Graph ---
      ctx.fillStyle = "rgba(15, 23, 42, 0.85)";
      ctx.fillRect(GRAPH_X, GRAPH_Y, GRAPH_W, GRAPH_H);
      ctx.strokeStyle = "#334155";
      ctx.lineWidth = 1.2;
      ctx.strokeRect(GRAPH_X, GRAPH_Y, GRAPH_W, GRAPH_H);

      // Equilibrium dashed ceiling (S/k_B = 80.56)
      const eqY = GRAPH_Y + 14;
      ctx.save();
      ctx.strokeStyle = "rgba(52, 211, 153, 0.5)";
      ctx.setLineDash([5, 5]);
      ctx.beginPath();
      ctx.moveTo(GRAPH_X, eqY);
      ctx.lineTo(GRAPH_X + GRAPH_W, eqY);
      ctx.stroke();
      ctx.restore();

      ctx.fillStyle = "#34d399";
      ctx.font = "11px Consolas, monospace";
      ctx.fillText("Equilibrium Max: S/k_B = ln C(120,60) ≈ " + MAX_S_OVER_KB.toFixed(2), GRAPH_X + 10, eqY + 13);

      // Y-axis ticks
      ctx.fillStyle = "#94a3b8";
      ctx.font = "10.5px Consolas, monospace";
      ctx.fillText("81", GRAPH_X - 24, eqY + 4);
      ctx.fillText("40", GRAPH_X - 24, GRAPH_Y + GRAPH_H * 0.55);
      ctx.fillText("0", GRAPH_X - 18, GRAPH_Y + GRAPH_H - 3);
      ctx.fillText("Time →   (Live Entropy Graph: S / k_B)", GRAPH_X + 6, GRAPH_Y - 8);

      // Plot curve
      if (history.length > 1) {
        const plotH = GRAPH_H - 18;
        ctx.strokeStyle = "#38bdf8";
        ctx.lineWidth = 2.4;
        ctx.beginPath();
        for (let i = 0; i < history.length; i++) {
          const gx = GRAPH_X + (i / Math.max(1, history.length - 1)) * GRAPH_W;
          const gy = GRAPH_Y + GRAPH_H - 4 - (history[i] / MAX_S_OVER_KB) * plotH;
          if (i === 0) ctx.moveTo(gx, gy);
          else ctx.lineTo(gx, gy);
        }
        ctx.stroke();
      }
    }

    let rafId = 0;
    function loop() {
      if (running) stepParticles();
      draw();
      rafId = global.requestAnimationFrame(loop);
    }

    gateBtn.addEventListener("click", function () {
      gateOpen = !gateOpen;
      gateBtn.textContent = gateOpen ? "Close Gate" : "Open Gate";
      gateBtn.classList.toggle("primary", !gateOpen);
    });

    pauseBtn.addEventListener("click", function () {
      running = !running;
      pauseBtn.textContent = running ? "Pause" : "Resume";
    });

    container.querySelector("#en-reset").addEventListener("click", initParticles);

    tempSlider.addEventListener("input", function () {
      const nextT = parseFloat(tempSlider.value);
      rescaleSpeeds(temperature, nextT);
      temperature = nextT;
      tempValEl.textContent = temperature + " K";
    });

    initParticles();
    rafId = global.requestAnimationFrame(loop);

    return function cleanup() {
      global.cancelAnimationFrame(rafId);
    };
  }

  /* ========================================================================
     LAB 5: Quantum Double-Slit Interference Lab (Chapters 09–10)
     Exact |ψ₁ + ψ₂|² vs |ψ₁|² + |ψ₂|² inverse-CDF quantum hit sampling
     ======================================================================== */
  function mountDoubleSlitLab(container, meta) {
    const SCREEN_HALF_M = 0.20; // ±20 cm detector height
    const SCREEN_DIST_M = 0.25; // D = 0.25 m
    const NUM_BINS = 160;
    const SIGMA = 0.044; // Envelope width (m)
    const BEAM_OFFSET = 0.062; // Subtle slit-aligned projection centers (±6.2 cm)

    container.innerHTML =
      '<div class="lab-card">' +
        '<div class="lab-card-top">' +
          '<div>' +
            '<h2>' + meta.title + '</h2>' +
            '<p>' + meta.description + '</p>' +
          '</div>' +
        '</div>' +
        '<div class="lab-stage-grid">' +
          '<div class="lab-canvas-wrap">' +
            '<canvas id="ds-canvas" class="lab-canvas"></canvas>' +
          '</div>' +
          '<div class="lab-controls-panel">' +
            '<div class="lab-btn-row">' +
              '<button id="ds-fire-1" class="lab-btn primary" type="button">Fire 1</button>' +
              '<button id="ds-fire-10" class="lab-btn primary" type="button">Fire 10</button>' +
              '<button id="ds-fire-100" class="lab-btn" type="button">Fire 100</button>' +
              '<button id="ds-stream" class="lab-btn" type="button">Stream: OFF</button>' +
            '</div>' +
            '<div class="lab-btn-row">' +
              '<button id="ds-detector" class="lab-btn" type="button">Which-Slit Detector: OFF</button>' +
              '<button id="ds-clear" class="lab-btn danger" type="button">Clear Screen</button>' +
            '</div>' +
            '<div class="control-group">' +
              '<div class="control-label-row">' +
                '<label for="ds-lambda">Wavelength λ</label>' +
                '<span id="ds-lambda-val" class="control-val">530 nm</span>' +
              '</div>' +
              '<input id="ds-lambda" class="lab-slider" type="range" min="400" max="700" step="5" value="530" />' +
            '</div>' +
            '<div class="control-group">' +
              '<div class="control-label-row">' +
                '<label for="ds-spacing">Slit Spacing d</label>' +
                '<span id="ds-spacing-val" class="control-val">3.0 μm</span>' +
              '</div>' +
              '<input id="ds-spacing" class="lab-slider" type="range" min="1.5" max="6.0" step="0.1" value="3.0" />' +
            '</div>' +
            '<div class="readout-grid">' +
              '<div class="readout-box">' +
                '<div class="readout-label">Quanta Detected</div>' +
                '<div id="ds-count" class="readout-value">0</div>' +
              '</div>' +
              '<div class="readout-box">' +
                '<div class="readout-label">Fringe Spacing λD/d</div>' +
                '<div id="ds-fringe" class="readout-value">4.42 cm</div>' +
              '</div>' +
              '<div class="readout-box full">' +
                '<div class="readout-label">Active Probability Law</div>' +
                '<div id="ds-law" class="readout-value">P(y) = |ψ₁ + ψ₂|² (Interference)</div>' +
              '</div>' +
            '</div>' +
          '</div>' +
        '</div>' +
        '<div class="lab-explainer">' +
          '<strong>The Physics:</strong> Every photon lands as a single localized dot on the screen — never half a dot! ' +
          'Yet with the Which-Slit Detector <strong>OFF</strong>, both path amplitudes add before squaring: <strong>P = |ψ₁ + ψ₂|²</strong>, creating bright constructive fringes and dark destructive zeros spaced by <strong>Δy ≈ λD/d</strong>. ' +
          'Turning the Which-Slit Detector <strong>ON</strong> physically entangles the particle with the detector (decoherence — no human watching required!), destroying the interference cross-term so hits pile into two smooth classical bands: <strong>P = |ψ₁|² + |ψ₂|²</strong>.' +
        '</div>' +
      '</div>';

    const W = 640, H = 480;
    const canvas = container.querySelector("#ds-canvas");
    const ctx = setupHiDPICanvas(canvas, W, H);

    const streamBtn = container.querySelector("#ds-stream");
    const detBtn = container.querySelector("#ds-detector");
    const lambdaSlider = container.querySelector("#ds-lambda");
    const spacingSlider = container.querySelector("#ds-spacing");
    const lambdaValEl = container.querySelector("#ds-lambda-val");
    const spacingValEl = container.querySelector("#ds-spacing-val");
    const countEl = container.querySelector("#ds-count");
    const fringeEl = container.querySelector("#ds-fringe");
    const lawEl = container.querySelector("#ds-law");

    let lambdaNm = 530;
    let spacingUm = 3.0;
    let detectorOn = false;
    let streaming = false;

    let pdf = new Float64Array(NUM_BINS);
    let cdf = new Float64Array(NUM_BINS);
    let maxPdf = 1;
    let bins = new Uint32Array(NUM_BINS);
    let hits = []; // Individual glowing hit dots { xJitter, binY }
    let totalHits = 0;
    let flying = []; // Visual in-flight particles
    let waveTick = 0;

    function rebuildDistribution() {
      const lam = lambdaNm * 1e-9;
      const d = spacingUm * 1e-6;
      let sum = 0;
      maxPdf = 0;

      for (let i = 0; i < NUM_BINS; i++) {
        const frac = (i + 0.5) / NUM_BINS; // 0..1
        const y = (frac * 2 - 1) * SCREEN_HALF_M;
        const g1 = Math.exp(-Math.pow(y - BEAM_OFFSET, 2) / (2 * SIGMA * SIGMA));
        const g2 = Math.exp(-Math.pow(y + BEAM_OFFSET, 2) / (2 * SIGMA * SIGMA));

        let p;
        if (detectorOn) {
          p = g1 + g2;
        } else {
          const sinTheta = y / Math.sqrt(SCREEN_DIST_M * SCREEN_DIST_M + y * y);
          const phaseDiff = (2 * Math.PI * d * sinTheta) / lam;
          p = g1 + g2 + 2 * Math.sqrt(g1 * g2) * Math.cos(phaseDiff);
        }
        p = Math.max(0, p);
        pdf[i] = p;
        sum += p;
        if (p > maxPdf) maxPdf = p;
      }

      let acc = 0;
      for (let i = 0; i < NUM_BINS; i++) {
        acc += pdf[i] / (sum || 1);
        cdf[i] = acc;
      }
      cdf[NUM_BINS - 1] = 1;

      const fringeCm = ((lam * SCREEN_DIST_M) / d) * 100;
      lambdaValEl.textContent = lambdaNm + " nm";
      spacingValEl.textContent = spacingUm.toFixed(1) + " μm";
      fringeEl.textContent = detectorOn ? "Erased (No fringes)" : fringeCm.toFixed(2) + " cm";
      lawEl.textContent = detectorOn
        ? "P(y) = |ψ₁|² + |ψ₂|² (Classical Sum)"
        : "P(y) = |ψ₁ + ψ₂|² (Quantum Interference)";
    }

    function sampleBin() {
      const r = Math.random();
      let lo = 0, hi = NUM_BINS - 1;
      while (lo < hi) {
        const mid = (lo + hi) >> 1;
        if (cdf[mid] < r) lo = mid + 1;
        else hi = mid;
      }
      return lo;
    }

    function recordHit(binIdx) {
      bins[binIdx]++;
      totalHits++;
      hits.push({
        bin: binIdx,
        jx: (Math.random() - 0.5) * 44,
        jy: (Math.random() - 0.5) * 2.2,
      });
      if (hits.length > 2600) hits.shift();
      countEl.textContent = totalHits.toLocaleString();
    }

    function fireParticles(count) {
      if (count <= 12) {
        for (let i = 0; i < count; i++) {
          const targetBin = sampleBin();
          let slitChoice = Math.random() < 0.5 ? -1 : 1;
          if (detectorOn) {
            const frac = (targetBin + 0.5) / NUM_BINS;
            const y = (frac * 2 - 1) * SCREEN_HALF_M;
            const gLower = Math.exp(-Math.pow(y - BEAM_OFFSET, 2) / (2 * SIGMA * SIGMA));
            const gUpper = Math.exp(-Math.pow(y + BEAM_OFFSET, 2) / (2 * SIGMA * SIGMA));
            const pUpper = gUpper / (gUpper + gLower || 1);
            slitChoice = Math.random() < pUpper ? -1 : 1;
          }
          flying.push({
            progress: -i * 0.12,
            targetBin: targetBin,
            slitChoice: slitChoice,
          });
        }
      } else {
        for (let i = 0; i < count; i++) {
          recordHit(sampleBin());
        }
      }
    }

    function clearScreen() {
      bins.fill(0);
      hits = [];
      flying = [];
      totalHits = 0;
      countEl.textContent = "0";
    }

    function draw() {
      ctx.fillStyle = "#060c1a";
      ctx.fillRect(0, 0, W, H);

      const rgb = wavelengthToRGB(lambdaNm);
      const emitterX = 48;
      const barrierX = 185;
      const screenX = 390;
      const screenW = 54;
      const histX = 462;
      const histW = 158;
      const topY = 48;
      const botY = H - 36;
      const spanY = botY - topY;
      const midY = (topY + botY) / 2;

      const slitSepPx = 28 + ((spacingUm - 1.5) / 4.5) * 58;
      const slit1Y = midY - slitSepPx / 2;
      const slit2Y = midY + slitSepPx / 2;
      const slitOpen = 10;

      // Subtle animated wave arcs from slits when Detector is OFF
      if (!detectorOn) {
        ctx.save();
        ctx.beginPath();
        ctx.rect(barrierX + 3, topY, screenX - barrierX - 3, spanY);
        ctx.clip();
        const lamPx = 14 + ((lambdaNm - 400) / 300) * 14;
        const offset = (waveTick * 0.9) % lamPx;
        ctx.strokeStyle = "rgba(" + rgb.r + "," + rgb.g + "," + rgb.b + ", 0.22)";
        ctx.lineWidth = 1.4;
        for (let r = offset; r < 260; r += lamPx) {
          ctx.beginPath();
          ctx.arc(barrierX, slit1Y, r, -Math.PI * 0.48, Math.PI * 0.48);
          ctx.stroke();
          ctx.beginPath();
          ctx.arc(barrierX, slit2Y, r, -Math.PI * 0.48, Math.PI * 0.48);
          ctx.stroke();
        }
        ctx.restore();
      }

      // Emitter box
      ctx.fillStyle = "#1e293b";
      ctx.strokeStyle = "#64748b";
      ctx.lineWidth = 1.6;
      ctx.fillRect(emitterX - 24, midY - 22, 40, 44);
      ctx.strokeRect(emitterX - 24, midY - 22, 40, 44);
      ctx.fillStyle = rgb.css;
      ctx.fillRect(emitterX + 12, midY - 6, 8, 12);

      // Double-slit barrier
      ctx.fillStyle = "#475569";
      ctx.fillRect(barrierX - 4, topY, 8, slit1Y - slitOpen / 2 - topY);
      ctx.fillRect(barrierX - 4, slit1Y + slitOpen / 2, 8, slit2Y - slit1Y - slitOpen);
      ctx.fillRect(barrierX - 4, slit2Y + slitOpen / 2, 8, botY - (slit2Y + slitOpen / 2));

      // Which-slit detector sensor indicator when ON
      if (detectorOn) {
        ctx.fillStyle = "#f43f5e";
        ctx.beginPath();
        ctx.arc(barrierX + 12, slit1Y - 12, 5, 0, Math.PI * 2);
        ctx.arc(barrierX + 12, slit2Y + 12, 5, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = "#fda4af";
        ctx.font = "700 10.5px Segoe UI, sans-serif";
        ctx.fillText("DETECTOR ON", barrierX - 24, topY - 10);
      }

      // Detector Screen strip
      ctx.fillStyle = "#091224";
      ctx.strokeStyle = "#334155";
      ctx.lineWidth = 1.4;
      ctx.fillRect(screenX, topY, screenW, spanY);
      ctx.strokeRect(screenX, topY, screenW, spanY);

      // Draw accumulated individual hit dots
      ctx.fillStyle = "rgba(" + rgb.r + "," + rgb.g + "," + rgb.b + ", 0.85)";
      for (let i = 0; i < hits.length; i++) {
        const h = hits[i];
        const hy = topY + ((h.bin + 0.5) / NUM_BINS) * spanY + h.jy;
        const hx = screenX + screenW * 0.5 + h.jx;
        ctx.fillRect(hx - 1.2, hy - 1.2, 2.4, 2.4);
      }

      // Draw in-flight single particles
      for (let i = flying.length - 1; i >= 0; i--) {
        const f = flying[i];
        f.progress += 0.055;
        if (f.progress < 0) continue;
        if (f.progress >= 1) {
          recordHit(f.targetBin);
          flying.splice(i, 1);
          continue;
        }
        const targetY = topY + ((f.targetBin + 0.5) / NUM_BINS) * spanY;
        const slitY = f.slitChoice < 0 ? slit1Y : slit2Y;
        let px, py;
        if (f.progress < 0.42) {
          const t = f.progress / 0.42;
          px = emitterX + 18 + (barrierX - (emitterX + 18)) * t;
          py = midY + (detectorOn ? (slitY - midY) * t : 0);
        } else {
          const t = (f.progress - 0.42) / 0.58;
          px = barrierX + (screenX + screenW * 0.5 - barrierX) * t;
          const startY = detectorOn ? slitY : midY;
          py = startY + (targetY - startY) * t;
        }
        ctx.fillStyle = "#ffffff";
        ctx.beginPath();
        ctx.arc(px, py, 3.6, 0, Math.PI * 2);
        ctx.fill();
      }

      // Histogram + Theoretical Probability Curve Panel
      ctx.fillStyle = "rgba(15, 23, 42, 0.85)";
      ctx.fillRect(histX, topY, histW, spanY);
      ctx.strokeStyle = "#334155";
      ctx.strokeRect(histX, topY, histW, spanY);

      // Compute bin max for clean normalization
      let maxBin = 1;
      for (let i = 0; i < NUM_BINS; i++) {
        if (bins[i] > maxBin) maxBin = bins[i];
      }

      // Draw experimental histogram bars
      const binH = spanY / NUM_BINS;
      ctx.fillStyle = "rgba(" + rgb.r + "," + rgb.g + "," + rgb.b + ", 0.52)";
      if (totalHits > 0) {
        for (let i = 0; i < NUM_BINS; i++) {
          if (bins[i] === 0) continue;
          const bw = (bins[i] / maxBin) * (histW - 14);
          ctx.fillRect(histX + 1, topY + i * binH, bw, Math.max(1.5, binH));
        }
      }

      // Draw theoretical curve overlay
      ctx.strokeStyle = "#f8fafc";
      ctx.lineWidth = 1.8;
      ctx.beginPath();
      for (let i = 0; i < NUM_BINS; i++) {
        const y = topY + (i + 0.5) * binH;
        const x = histX + 2 + (pdf[i] / (maxPdf || 1)) * (histW - 14);
        if (i === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      }
      ctx.stroke();

      // Labels
      ctx.fillStyle = "#cbd5e1";
      ctx.font = "600 11.5px Segoe UI, sans-serif";
      ctx.fillText("Source", emitterX - 20, topY - 12);
      if (!detectorOn) ctx.fillText("Double Slit", barrierX - 28, topY - 12);
      ctx.fillText("Hits", screenX + 14, topY - 12);
      ctx.fillText("Histogram & P(y)", histX + 22, topY - 12);
    }

    let rafId = 0;
    function loop() {
      waveTick++;
      if (streaming) {
        for (let k = 0; k < 4; k++) {
          recordHit(sampleBin());
        }
      }
      draw();
      rafId = global.requestAnimationFrame(loop);
    }

    container.querySelector("#ds-fire-1").addEventListener("click", function () { fireParticles(1); });
    container.querySelector("#ds-fire-10").addEventListener("click", function () { fireParticles(10); });
    container.querySelector("#ds-fire-100").addEventListener("click", function () { fireParticles(100); });

    streamBtn.addEventListener("click", function () {
      streaming = !streaming;
      streamBtn.textContent = streaming ? "Stream: ON" : "Stream: OFF";
      streamBtn.classList.toggle("active", streaming);
    });

    detBtn.addEventListener("click", function () {
      detectorOn = !detectorOn;
      detBtn.textContent = detectorOn ? "Which-Slit Detector: ON" : "Which-Slit Detector: OFF";
      detBtn.classList.toggle("active", detectorOn);
      clearScreen();
      rebuildDistribution();
    });

    container.querySelector("#ds-clear").addEventListener("click", clearScreen);

    lambdaSlider.addEventListener("input", function () {
      lambdaNm = parseInt(lambdaSlider.value, 10);
      clearScreen();
      rebuildDistribution();
    });

    spacingSlider.addEventListener("input", function () {
      spacingUm = parseFloat(spacingSlider.value);
      clearScreen();
      rebuildDistribution();
    });

    rebuildDistribution();
    rafId = global.requestAnimationFrame(loop);

    return function cleanup() {
      global.cancelAnimationFrame(rafId);
    };
  }

  /* ========================================================================
     LAB 6: Standard Model Particle Explorer (Chapter 13)
     All 17 fundamental particles with PDG 2024 exact values + Matter Builder
     ======================================================================== */
  const STANDARD_MODEL_PARTICLES = [
    // Row 0: Up-type Quarks (cols 0,1,2) + Gluon (col 3) + Higgs (col 4)
    {
      id: "u", symbol: "u", name: "Up Quark", category: "quark", catLabel: "Quark • Generation I",
      mass: "~2.16 MeV/c²", shortMass: "~2.16 MeV", charge: "+2/3 e", spin: "1/2", color: "Red, Green, or Blue",
      forces: ["Strong", "Electromagnetic", "Weak", "Gravity"], higgs: true,
      row: 0, col: 0,
      role: "Lightest quark. Two up quarks and one down quark bound by gluons form every proton in the universe!",
    },
    {
      id: "c", symbol: "c", name: "Charm Quark", category: "quark", catLabel: "Quark • Generation II",
      mass: "~1.27 GeV/c²", shortMass: "~1.27 GeV", charge: "+2/3 e", spin: "1/2", color: "Red, Green, or Blue",
      forces: ["Strong", "Electromagnetic", "Weak", "Gravity"], higgs: true,
      row: 0, col: 1,
      role: "Heavier cousin of the up quark (heavier than a whole proton!). Discovered in 1974 in the J/ψ meson.",
    },
    {
      id: "t", symbol: "t", name: "Top Quark", category: "quark", catLabel: "Quark • Generation III",
      mass: "172.57 GeV/c²", shortMass: "172.6 GeV", charge: "+2/3 e", spin: "1/2", color: "Red, Green, or Blue",
      forces: ["Strong", "Electromagnetic", "Weak", "Gravity"], higgs: true,
      row: 0, col: 2,
      role: "The heaviest elementary particle known — roughly as massive as a tungsten atom! Decays before it can form hadrons.",
    },
    {
      id: "g", symbol: "g", name: "Gluon", category: "gauge", catLabel: "Gauge Boson • Strong Force (QCD)",
      mass: "0", shortMass: "0 (massless)", charge: "0", spin: "1", color: "8 Color-Anticolor states",
      forces: ["Strong", "Gravity"], higgs: false,
      row: 0, col: 3,
      role: "Carries the Strong Force (SU(3)). Because gluons themselves carry color charge, they bind quarks tightly — supplying ~99% of a proton's mass via E = mc²!",
    },
    {
      id: "H", symbol: "H<sup>0</sup>", name: "Higgs Boson", category: "higgs", catLabel: "Scalar Boson • Higgs Field",
      mass: "125.20 GeV/c²", shortMass: "125.2 GeV", charge: "0", spin: "0", color: "None",
      forces: ["Weak", "Gravity"], higgs: true,
      row: 0, col: 4,
      role: "Quantum ripple of the Higgs field! Its non-zero vacuum value gives intrinsic mass to W/Z bosons, quarks, and charged leptons (without exerting viscous drag!).",
    },
    // Row 1: Down-type Quarks (cols 0,1,2) + Photon (col 3)
    {
      id: "d", symbol: "d", name: "Down Quark", category: "quark", catLabel: "Quark • Generation I",
      mass: "~4.70 MeV/c²", shortMass: "~4.70 MeV", charge: "−1/3 e", spin: "1/2", color: "Red, Green, or Blue",
      forces: ["Strong", "Electromagnetic", "Weak", "Gravity"], higgs: true,
      row: 1, col: 0,
      role: "Partner of the up quark. Two down quarks and one up quark form every neutron inside atomic nuclei.",
    },
    {
      id: "s", symbol: "s", name: "Strange Quark", category: "quark", catLabel: "Quark • Generation II",
      mass: "~93.5 MeV/c²", shortMass: "~93.5 MeV", charge: "−1/3 e", spin: "1/2", color: "Red, Green, or Blue",
      forces: ["Strong", "Electromagnetic", "Weak", "Gravity"], higgs: true,
      row: 1, col: 1,
      role: "Found in kaons and cosmic-ray showers. Decays via the weak force into lighter quarks.",
    },
    {
      id: "b", symbol: "b", name: "Bottom Quark", category: "quark", catLabel: "Quark • Generation III",
      mass: "~4.18 GeV/c²", shortMass: "~4.18 GeV", charge: "−1/3 e", spin: "1/2", color: "Red, Green, or Blue",
      forces: ["Strong", "Electromagnetic", "Weak", "Gravity"], higgs: true,
      row: 1, col: 2,
      role: "Heavy third-generation quark central to studying matter–antimatter asymmetry (CP violation) at CERN.",
    },
    {
      id: "gamma", symbol: "γ", name: "Photon", category: "gauge", catLabel: "Gauge Boson • Electromagnetism (QED)",
      mass: "0", shortMass: "0 (massless)", charge: "0", spin: "1", color: "None",
      forces: ["Electromagnetic", "Gravity"], higgs: false,
      row: 1, col: 3,
      role: "Quantum of light and the electromagnetic field! Massless, travels at c, and binds electrons to nuclei to create all chemistry.",
    },
    // Row 2: Charged Leptons (cols 0,1,2) + Z Boson (col 3)
    {
      id: "e", symbol: "e<sup>−</sup>", name: "Electron", category: "lepton", catLabel: "Lepton • Generation I",
      mass: "0.511 MeV/c²", shortMass: "0.511 MeV", charge: "−1 e", spin: "1/2", color: "None",
      forces: ["Electromagnetic", "Weak", "Gravity"], higgs: true,
      row: 2, col: 0,
      role: "Orbits nuclei as quantum standing waves, driving every chemical bond, electric circuit, and touch you feel!",
    },
    {
      id: "mu", symbol: "μ<sup>−</sup>", name: "Muon", category: "lepton", catLabel: "Lepton • Generation II",
      mass: "105.66 MeV/c²", shortMass: "105.7 MeV", charge: "−1 e", spin: "1/2", color: "None",
      forces: ["Electromagnetic", "Weak", "Gravity"], higgs: true,
      row: 2, col: 1,
      role: "207× heavier cousin of the electron. Cosmic-ray muons reach Earth's surface thanks to Einstein's time dilation!",
    },
    {
      id: "tau", symbol: "τ<sup>−</sup>", name: "Tau", category: "lepton", catLabel: "Lepton • Generation III",
      mass: "1.777 GeV/c²", shortMass: "1.78 GeV", charge: "−1 e", spin: "1/2", color: "None",
      forces: ["Electromagnetic", "Weak", "Gravity"], higgs: true,
      row: 2, col: 2,
      role: "Super-heavy unstable lepton (~3,477× electron mass). Lives just ~2.9 × 10⁻¹³ s before decaying via the weak force.",
    },
    {
      id: "Z", symbol: "Z<sup>0</sup>", name: "Z Boson", category: "gauge", catLabel: "Gauge Boson • Weak Force",
      mass: "91.19 GeV/c²", shortMass: "91.2 GeV", charge: "0", spin: "1", color: "None",
      forces: ["Weak", "Gravity"], higgs: true,
      row: 2, col: 3,
      role: "Electrically neutral carrier of the Weak Force. Its huge mass (from the Higgs mechanism) makes the weak force ultra-short-range.",
    },
    // Row 3: Neutrinos (cols 0,1,2) + W Boson (col 3)
    {
      id: "ve", symbol: "ν<sub>e</sub>", name: "Electron Neutrino", category: "lepton", catLabel: "Lepton • Generation I",
      mass: "tiny, nonzero (< 0.45 eV/c²)", shortMass: "<0.45 eV", charge: "0", spin: "1/2", color: "None",
      forces: ["Weak", "Gravity"], higgs: false,
      row: 3, col: 0,
      role: "Ghostly neutral particle created in nuclear fusion inside the Sun — trillions pass harmlessly through your hand every second! Flavor neutrinos are superpositions of 3 tiny mass eigenstates (oscillating in flight).",
    },
    {
      id: "vmu", symbol: "ν<sub>μ</sub>", name: "Muon Neutrino", category: "lepton", catLabel: "Lepton • Generation II",
      mass: "tiny, nonzero (Σm_ν < 0.12 eV/c²)", shortMass: "<0.12 eV*", charge: "0", spin: "1/2", color: "None",
      forces: ["Weak", "Gravity"], higgs: false,
      row: 3, col: 1,
      role: "Partner of the muon in weak interactions. Oscillates into electron and tau neutrinos as it travels across space! (*Cosmological sum Σm_ν < 0.12 eV/c².)",
    },
    {
      id: "vtau", symbol: "ν<sub>τ</sub>", name: "Tau Neutrino", category: "lepton", catLabel: "Lepton • Generation III",
      mass: "tiny, nonzero (Σm_ν < 0.12 eV/c²)", shortMass: "<0.12 eV*", charge: "0", spin: "1/2", color: "None",
      forces: ["Weak", "Gravity"], higgs: false,
      row: 3, col: 2,
      role: "Partner of the tau lepton. Directly detected in 2000; exact origin of neutrino masses remains an exciting open mystery beyond the minimal Standard Model! (*Cosmological sum Σm_ν < 0.12 eV/c².)",
    },
    {
      id: "W", symbol: "W<sup>±</sup>", name: "W Boson", category: "gauge", catLabel: "Gauge Boson • Weak Force",
      mass: "80.37 GeV/c²", shortMass: "80.4 GeV", charge: "±1 e", spin: "1", color: "None",
      forces: ["Electromagnetic", "Weak", "Gravity"], higgs: true,
      row: 3, col: 3,
      role: "Charged carrier of the Weak Force — the ONLY force carrier that changes particle flavor (turning an up quark into a down quark so the Sun can fuse hydrogen into helium!).",
    },
  ];

  const COMPOSITE_RECIPES = {
    proton: {
      title: "Proton (p⁺) = 2 Up Quarks + 1 Down Quark + Gluon Sea",
      counts: { u: "×2", d: "×1", g: "glue" },
      summary:
        "Electric Charge: (+2/3) + (+2/3) + (−1/3) = +1 e.  " +
        "Mass Surprise: The 3 valence quarks have bare masses adding to only ~9 MeV/c² (~1%), while a real proton weighs 938.27 MeV/c²! " +
        "~99% of a proton's mass — and YOUR mass — comes from the intense kinetic & binding energy (E = mc²) of gluons and quark–antiquark fluctuations inside!",
    },
    neutron: {
      title: "Neutron (n⁰) = 1 Up Quark + 2 Down Quarks + Gluon Sea",
      counts: { u: "×1", d: "×2", g: "glue" },
      summary:
        "Electric Charge: (+2/3) + (−1/3) + (−1/3) = 0.  " +
        "Mass: 939.57 MeV/c² (slightly heavier than a proton!). Outside an atomic nucleus, a free neutron undergoes beta decay via a virtual W⁻ boson into p⁺ + e⁻ + ν̄ₑ in ~14.6 minutes.",
    },
    hydrogen: {
      title: "Hydrogen Atom (¹H) = Proton (uud + g) + Electron (e⁻) + Photon (γ)",
      counts: { u: "×2", d: "×1", g: "strong", e: "×1", gamma: "EM" },
      summary:
        "Electric Charge: Proton (+1 e) + Electron (−1 e) = 0 (electrically neutral!). " +
        "Gluons bind the quarks into a tiny 10⁻¹⁵ m nucleus, while the electromagnetic field (photons) holds the electron in a quantized standing wave ~10⁻¹⁰ m wide — 100,000× larger than the nucleus!",
    },
  };

  function mountStandardModelLab(container, meta) {
    let selectedId = "u";
    let activeRecipe = null;
    let activeForceFilter = "all";

    container.innerHTML =
      '<div class="lab-card">' +
        '<div class="lab-card-top">' +
          '<div>' +
            '<h2>' + meta.title + '</h2>' +
            '<p>' + meta.description + '</p>' +
          '</div>' +
        '</div>' +
        '<div class="sm-toolbar">' +
          '<div class="sm-builder-group">' +
            '<span class="sm-group-label">Build Matter:</span>' +
            '<button class="lab-btn" data-recipe="proton" type="button">Proton (p⁺)</button>' +
            '<button class="lab-btn" data-recipe="neutron" type="button">Neutron (n⁰)</button>' +
            '<button class="lab-btn" data-recipe="hydrogen" type="button">Hydrogen Atom (¹H)</button>' +
            '<button class="lab-btn" data-recipe="clear" type="button">Clear</button>' +
          '</div>' +
          '<div class="sm-filter-group">' +
            '<span class="sm-group-label">Force Filter:</span>' +
            '<button class="lab-btn active" data-force="all" type="button">All (17)</button>' +
            '<button class="lab-btn" data-force="Strong" type="button">Strong</button>' +
            '<button class="lab-btn" data-force="Electromagnetic" type="button">EM</button>' +
            '<button class="lab-btn" data-force="Weak" type="button">Weak</button>' +
            '<button class="lab-btn" data-force="Higgs" type="button">Higgs Mass</button>' +
          '</div>' +
        '</div>' +
        '<div id="sm-recipe-banner" class="sm-composite-banner hidden"></div>' +
        '<div class="sm-layout">' +
          '<div id="sm-grid" class="sm-table"></div>' +
          '<div id="sm-detail" class="sm-detail-panel"></div>' +
        '</div>' +
        '<div class="lab-explainer">' +
          '<strong>The Physics:</strong> Every atom in your body, every star, and every flash of light is built from just Generation I matter (<strong>u, d, e⁻, νₑ</strong>) interacting via the 4 gauge bosons (<strong>g, γ, Z⁰, W±</strong>) and the <strong>Higgs field</strong>! ' +
          'Generations II and III are heavier, short-lived copies whose reason for existing is still one of physics\'s great puzzles. Gravity (the hypothetical spin-2 graviton) is not yet part of the Standard Model.' +
        '</div>' +
      '</div>';

    const gridEl = container.querySelector("#sm-grid");
    const detailEl = container.querySelector("#sm-detail");
    const bannerEl = container.querySelector("#sm-recipe-banner");

    function matchesFilter(p) {
      if (activeForceFilter === "all") return true;
      if (activeForceFilter === "Higgs") return !!p.higgs;
      return p.forces.indexOf(activeForceFilter) !== -1;
    }

    function renderGrid() {
      const headers = ["Gen I", "Gen II", "Gen III", "Force Carriers", "Scalar"];
      let html = "";
      for (let c = 0; c < headers.length; c++) {
        html += '<div class="sm-col-header">' + headers[c] + "</div>";
      }

      const recipeObj = activeRecipe ? COMPOSITE_RECIPES[activeRecipe] : null;
      if (recipeObj) {
        bannerEl.classList.remove("hidden");
        bannerEl.innerHTML = "<strong>" + recipeObj.title + "</strong><br/>" + recipeObj.summary;
      } else {
        bannerEl.classList.add("hidden");
      }

      // Build 4x5 layout
      const lookup = {};
      for (let i = 0; i < STANDARD_MODEL_PARTICLES.length; i++) {
        const p = STANDARD_MODEL_PARTICLES[i];
        lookup[p.row + "," + p.col] = p;
      }

      for (let r = 0; r < 4; r++) {
        for (let c = 0; c < 5; c++) {
          const p = lookup[r + "," + c];
          if (!p) {
            const label = r === 1 ? "Quarks (Top 2 Rows)" : r === 2 ? "Leptons (Bottom 2 Rows)" : "17 Fundamental Fields";
            html += '<div class="sm-empty-cell">' + label + "</div>";
            continue;
          }
          const isSelected = p.id === selectedId;
          const badge = recipeObj && recipeObj.counts[p.id] ? recipeObj.counts[p.id] : null;
          let stateClass = "";
          if (recipeObj) {
            stateClass = badge ? " highlighted" : " dimmed";
          } else if (!matchesFilter(p)) {
            stateClass = " dimmed";
          }
          html +=
            '<button type="button" class="sm-tile ' + p.category + (isSelected ? " selected" : "") + stateClass + '" data-pid="' + p.id + '">' +
              (badge ? '<span class="sm-count-badge">' + badge + "</span>" : "") +
              '<div class="sm-tile-top"><span>' + p.charge + '</span><span>s=' + p.spin + "</span></div>" +
              '<div class="sm-symbol">' + p.symbol + "</div>" +
              '<div class="sm-name">' + p.name + "</div>" +
              '<div class="sm-mass">' + p.shortMass + "</div>" +
            "</button>";
        }
      }

      gridEl.innerHTML = html;
      gridEl.querySelectorAll("[data-pid]").forEach(function (tile) {
        tile.addEventListener("click", function () {
          selectedId = tile.getAttribute("data-pid");
          renderGrid();
          renderDetail();
        });
      });
    }

    function renderDetail() {
      let p = STANDARD_MODEL_PARTICLES[0];
      for (let i = 0; i < STANDARD_MODEL_PARTICLES.length; i++) {
        if (STANDARD_MODEL_PARTICLES[i].id === selectedId) {
          p = STANDARD_MODEL_PARTICLES[i];
          break;
        }
      }
      const forcePills = p.forces.map(function (f) {
        return '<span class="force-pill">' + f + "</span>";
      }).join("");

      detailEl.innerHTML =
        '<div class="sm-detail-head">' +
          '<div class="sm-detail-orb ' + p.category + '">' + p.symbol + "</div>" +
          "<div>" +
            '<h3 class="sm-detail-title">' + p.name + "</h3>" +
            '<div class="sm-detail-cat">' + p.catLabel + "</div>" +
          "</div>" +
        "</div>" +
        '<div class="sm-props-grid">' +
          '<div class="sm-prop"><div class="sm-prop-k">Invariant Mass</div><div class="sm-prop-v">' + p.mass + "</div></div>" +
          '<div class="sm-prop"><div class="sm-prop-k">Electric Charge</div><div class="sm-prop-v">' + p.charge + "</div></div>" +
          '<div class="sm-prop"><div class="sm-prop-k">Intrinsic Spin</div><div class="sm-prop-v">' + p.spin + (p.spin === "1/2" ? " (Fermion)" : " (Boson)") + "</div></div>" +
          '<div class="sm-prop"><div class="sm-prop-k">Color Charge</div><div class="sm-prop-v">' + p.color + "</div></div>" +
        "</div>" +
        "<div>" +
          '<div class="sm-prop-k" style="margin-bottom:5px;">Interactions / Forces Felt</div>' +
          "<div>" + forcePills + "</div>" +
        "</div>" +
        '<p style="margin:4px 0 0; font-size:13.8px; line-height:1.58; color:var(--text-secondary);">' +
          p.role +
        "</p>";
    }

    container.querySelectorAll("[data-recipe]").forEach(function (btn) {
      btn.addEventListener("click", function () {
        const r = btn.getAttribute("data-recipe");
        activeRecipe = r === "clear" ? null : r;
        container.querySelectorAll("[data-recipe]").forEach(function (b) {
          b.classList.toggle("active", b.getAttribute("data-recipe") === activeRecipe);
        });
        if (activeRecipe) {
          activeForceFilter = "all";
          container.querySelectorAll("[data-force]").forEach(function (b) {
            b.classList.toggle("active", b.getAttribute("data-force") === "all");
          });
        }
        renderGrid();
      });
    });

    container.querySelectorAll("[data-force]").forEach(function (btn) {
      btn.addEventListener("click", function () {
        activeForceFilter = btn.getAttribute("data-force");
        activeRecipe = null;
        container.querySelectorAll("[data-recipe]").forEach(function (b) {
          b.classList.remove("active");
        });
        container.querySelectorAll("[data-force]").forEach(function (b) {
          b.classList.toggle("active", b === btn);
        });
        renderGrid();
      });
    });

    renderGrid();
    renderDetail();

    return function cleanup() {
      // No RAF loop needed for Standard Model Explorer
    };
  }

  /* ========================================================================
     Public Mount Dispatcher
     ======================================================================== */
  const MOUNTERS = {
    cannonball: mountCannonballLab,
    "light-clock": mountLightClockLab,
    lensing: mountLensingLab,
    entropy: mountEntropyLab,
    "double-slit": mountDoubleSlitLab,
    "standard-model": mountStandardModelLab,
  };

  function mount(labId, container) {
    stopActive();
    let meta = LAB_CATALOG[0];
    for (let i = 0; i < LAB_CATALOG.length; i++) {
      if (LAB_CATALOG[i].id === labId) {
        meta = LAB_CATALOG[i];
        break;
      }
    }
    activeLabId = meta.id;
    const mounter = MOUNTERS[meta.id] || mountCannonballLab;
    activeCleanup = mounter(container, meta);
    return meta;
  }

  global.PhysicsLabs = {
    catalog: LAB_CATALOG,
    mount: mount,
    stopActive: stopActive,
    getActiveId: function () { return activeLabId; },
    // Exported pure helpers for automated physics testing
    _testHelpers: {
      integrateSchwarzschildRay: integrateSchwarzschildRay,
      STANDARD_MODEL_PARTICLES: STANDARD_MODEL_PARTICLES,
    },
  };
})(window);
