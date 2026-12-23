/* ==========================================================================
   Material Science Explorer — Interactive UI & 6 Physics Simulators
   100% offline-friendly vanilla JS, DPR-scaled HTML5 Canvas, zero externals.
   ========================================================================== */
(function () {
  'use strict';

  const DATA = window.MSE_DATA;
  if (!DATA) {
    return;
  }

  /* ------------------------------------------------------------------------
     Safe Persistence & App State
     ------------------------------------------------------------------------ */
  const STORAGE_KEY = 'ryan_mse_explorer_v1';

  function loadState() {
    const defaults = {
      theme: 'light',
      activeUnitId: 'unit-1',
      activeView: 'curriculum',
      activeLabId: 'lab-bonding',
      completedUnits: [],
      solvedMissions: [],
      masteredCards: []
    };
    try {
      const raw = window.localStorage.getItem(STORAGE_KEY);
      if (!raw) return defaults;
      const parsed = JSON.parse(raw);
      return Object.assign({}, defaults, parsed, {
        completedUnits: Array.isArray(parsed.completedUnits) ? parsed.completedUnits : [],
        solvedMissions: Array.isArray(parsed.solvedMissions) ? parsed.solvedMissions : [],
        masteredCards: Array.isArray(parsed.masteredCards) ? parsed.masteredCards : []
      });
    } catch (_e) {
      return defaults;
    }
  }

  function saveState() {
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify({
        theme: appState.theme,
        activeUnitId: appState.activeUnitId,
        completedUnits: appState.completedUnits,
        solvedMissions: appState.solvedMissions,
        masteredCards: appState.masteredCards
      }));
    } catch (_e) {
      // Ignore storage errors in restricted offline browser profiles
    }
  }

  const appState = loadState();
  const prefersReducedMotion = Boolean(
    window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches
  );

  /* ------------------------------------------------------------------------
     Canvas Helpers & Theme Palette
     ------------------------------------------------------------------------ */
  function isDark() {
    return document.documentElement.getAttribute('data-theme') === 'dark';
  }

  function palette() {
    if (isDark()) {
      return {
        bg: '#141b24',
        grid: '#263344',
        axis: '#6d8098',
        text: '#e6edf5',
        muted: '#9fb0c4',
        accent: '#54bccb',
        warm: '#e69b5c',
        coral: '#e07a5f',
        green: '#63c78d',
        purple: '#b993df',
        metalBg: '#1c2633'
      };
    }
    return {
      bg: '#ffffff',
      grid: '#e6e3db',
      axis: '#667587',
      text: '#1c2632',
      muted: '#586779',
      accent: '#1b6b78',
      warm: '#c47129',
      coral: '#c8553d',
      green: '#2a7a52',
      purple: '#6b498c',
      metalBg: '#f3f1ec'
    };
  }

  function prepCanvas(canvas, fallbackW, fallbackH) {
    if (!canvas) return null;
    const rect = canvas.getBoundingClientRect();
    const w = Math.max(160, Math.round(rect.width || fallbackW || 440));
    const h = Math.max(140, Math.round(rect.height || fallbackH || 300));
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const targetW = Math.round(w * dpr);
    const targetH = Math.round(h * dpr);
    if (canvas.width !== targetW || canvas.height !== targetH) {
      canvas.width = targetW;
      canvas.height = targetH;
    }
    const ctx = canvas.getContext('2d');
    if (!ctx) return null;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    return { ctx: ctx, w: w, h: h };
  }

  function drawSphere(ctx, x, y, r, baseColor, highlightColor) {
    const grad = ctx.createRadialGradient(x - r * 0.32, y - r * 0.32, r * 0.1, x, y, r);
    grad.addColorStop(0, highlightColor || '#ffffff');
    grad.addColorStop(0.55, baseColor);
    grad.addColorStop(1, 'rgba(15, 23, 34, 0.55)');
    ctx.beginPath();
    ctx.arc(x, y, Math.max(2, r), 0, Math.PI * 2);
    ctx.fillStyle = grad;
    ctx.fill();
  }

  function clamp(v, lo, hi) {
    return Math.max(lo, Math.min(hi, v));
  }

  /* ------------------------------------------------------------------------
     Theme & Global Header Updates
     ------------------------------------------------------------------------ */
  function applyTheme(theme) {
    appState.theme = theme === 'dark' ? 'dark' : 'light';
    document.documentElement.setAttribute('data-theme', appState.theme);
    const btn = document.getElementById('theme-toggle');
    if (btn) {
      const label = btn.querySelector('.theme-label');
      const nextIsDark = appState.theme === 'light';
      if (label) label.textContent = nextIsDark ? 'Dark Mode' : 'Light Mode';
      btn.setAttribute('aria-label', nextIsDark ? 'Switch to dark mode' : 'Switch to light mode');
    }
    saveState();
    redrawActiveLab();
  }

  function updateGlobalProgress() {
    const uCount = appState.completedUnits.length;
    const mCount = appState.solvedMissions.length;
    const pill = document.getElementById('progress-pill');
    if (pill) {
      pill.textContent = uCount + ' / 7 Units • ' + mCount + ' / 5 Missions';
    }
    const uText = document.getElementById('unit-progress-text');
    const uFill = document.getElementById('unit-progress-fill');
    const uBar = document.getElementById('unit-progress-bar');
    if (uText) uText.textContent = uCount + ' of 7 units completed';
    if (uFill) uFill.style.width = Math.round((uCount / 7) * 100) + '%';
    if (uBar) uBar.setAttribute('aria-valuenow', String(uCount));

    const mScore = document.getElementById('ashby-mission-score');
    if (mScore) {
      mScore.textContent = mCount + ' / 5 Missions Solved';
    }
  }

  /* ------------------------------------------------------------------------
     Navigation: Primary Views & Lab Switcher
     ------------------------------------------------------------------------ */
  function switchView(viewName) {
    appState.activeView = viewName;
    const tabs = document.querySelectorAll('.nav-tab[data-view]');
    tabs.forEach(function (tab) {
      const active = tab.getAttribute('data-view') === viewName;
      tab.classList.toggle('is-active', active);
      tab.setAttribute('aria-selected', active ? 'true' : 'false');
    });
    const views = {
      curriculum: document.getElementById('view-curriculum'),
      labs: document.getElementById('view-labs'),
      study: document.getElementById('view-study')
    };
    Object.keys(views).forEach(function (k) {
      if (!views[k]) return;
      const active = k === viewName;
      views[k].hidden = !active;
      views[k].classList.toggle('is-active', active);
    });
    if (viewName === 'labs') {
      window.requestAnimationFrame(redrawActiveLab);
    }
  }

  function switchLab(labId) {
    appState.activeLabId = labId;
    const pills = document.querySelectorAll('.lab-pill[data-lab]');
    pills.forEach(function (pill) {
      const active = pill.getAttribute('data-lab') === labId;
      pill.classList.toggle('is-active', active);
      pill.setAttribute('aria-selected', active ? 'true' : 'false');
    });
    const stages = document.querySelectorAll('.lab-stage');
    stages.forEach(function (stage) {
      const active = stage.id === labId;
      stage.hidden = !active;
      stage.classList.toggle('is-active', active);
    });
    window.requestAnimationFrame(redrawActiveLab);
  }

  function jumpToLab(labId) {
    switchView('labs');
    switchLab(labId);
    window.scrollTo({ top: 0, behavior: prefersReducedMotion ? 'auto' : 'smooth' });
  }

  /* ------------------------------------------------------------------------
     VIEW 1: Guided Curriculum Navigator
     ------------------------------------------------------------------------ */
  function renderCompanionLinks() {
    const grid = document.getElementById('companion-links-grid');
    if (!grid) return;
    grid.innerHTML = '';
    DATA.COMPANION_LINKS.forEach(function (item) {
      const a = document.createElement('a');
      a.className = 'companion-link-card';
      a.href = item.path;
      a.innerHTML = '<strong>' + escapeHtml(item.label) + ' →</strong><span>' + escapeHtml(item.desc) + '</span>';
      grid.appendChild(a);
    });
  }

  function escapeHtml(str) {
    return String(str)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  function renderUnitSelector() {
    const strip = document.getElementById('unit-selector-list');
    if (!strip) return;
    strip.innerHTML = '';
    DATA.UNITS.forEach(function (unit) {
      const isDone = appState.completedUnits.indexOf(unit.id) !== -1;
      const isActive = appState.activeUnitId === unit.id;
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'unit-pill' + (isActive ? ' is-active' : '') + (isDone ? ' is-done' : '');
      btn.setAttribute('role', 'tab');
      btn.setAttribute('aria-selected', isActive ? 'true' : 'false');
      btn.innerHTML =
        '<span class="unit-pill-top"><span>Unit ' + unit.number + '</span>' +
        '<span class="unit-check-dot" aria-hidden="true">✓</span></span>' +
        '<span class="unit-pill-title">' + escapeHtml(unit.shortTitle) + '</span>';
      btn.addEventListener('click', function () {
        appState.activeUnitId = unit.id;
        saveState();
        renderUnitSelector();
        renderActiveUnit();
      });
      strip.appendChild(btn);
    });
  }

  function renderActiveUnit() {
    const container = document.getElementById('unit-detail-panel');
    if (!container) return;
    const unit = DATA.UNITS.find(function (u) { return u.id === appState.activeUnitId; }) || DATA.UNITS[0];
    const isDone = appState.completedUnits.indexOf(unit.id) !== -1;

    const lessonsHtml = unit.lessons.map(function (lesson, idx) {
      const open = idx === 0;
      return (
        '<div class="lesson-card' + (open ? ' is-open' : '') + '">' +
          '<button type="button" class="lesson-trigger" aria-expanded="' + (open ? 'true' : 'false') + '" aria-controls="body-' + lesson.id + '">' +
            '<span class="lesson-trigger-left">' +
              '<span class="lesson-tag-row">' +
                '<span class="lesson-tag">' + escapeHtml(lesson.tag) + '</span>' +
                '<span class="lesson-title">' + escapeHtml(lesson.title) + '</span>' +
              '</span>' +
              '<span class="lesson-summary">' + escapeHtml(lesson.summary) + '</span>' +
            '</span>' +
            '<span class="lesson-chevron" aria-hidden="true">▾</span>' +
          '</button>' +
          '<div id="body-' + lesson.id + '" class="lesson-body"' + (open ? '' : ' hidden') + '>' +
            lesson.body +
          '</div>' +
        '</div>'
      );
    }).join('');

    const analogiesHtml = unit.analogies.map(function (a) {
      return '<div class="analogy-item"><strong>' + escapeHtml(a.concept) + ':</strong> ' + escapeHtml(a.text) + '</div>';
    }).join('');

    const quizHtml = unit.quiz.map(function (q, qIdx) {
      const opts = q.options.map(function (opt, oIdx) {
        return '<button type="button" class="quiz-opt-btn" data-q="' + qIdx + '" data-opt="' + oIdx + '">' + escapeHtml(opt) + '</button>';
      }).join('');
      return (
        '<div class="quiz-item" data-quiz-idx="' + qIdx + '">' +
          '<p class="quiz-q">' + (qIdx + 1) + '. ' + escapeHtml(q.question) + '</p>' +
          '<div class="quiz-options">' + opts + '</div>' +
          '<div class="quiz-feedback" id="quiz-fb-' + unit.id + '-' + qIdx + '" hidden aria-live="polite"></div>' +
        '</div>'
      );
    }).join('');

    container.innerHTML =
      '<div class="unit-hero">' +
        '<div>' +
          '<span class="unit-badge ' + unit.accent + '">Unit ' + unit.number + ' • ' + escapeHtml(unit.readingTime) + '</span>' +
          '<h2>' + escapeHtml(unit.title) + '</h2>' +
          '<p>' + escapeHtml(unit.subtitle) + '</p>' +
        '</div>' +
        '<div class="unit-hero-actions">' +
          '<label class="complete-toggle" for="unit-complete-toggle">' +
            '<input type="checkbox" id="unit-complete-toggle"' + (isDone ? ' checked' : '') + '>' +
            '<span>' + (isDone ? 'Unit Explored ✓' : 'Mark Unit Explored') + '</span>' +
          '</label>' +
          '<div class="btn-row wrap">' +
            '<a class="btn-secondary" href="' + unit.chapterPath + '">Read Deep Chapter (.md)</a>' +
            '<button type="button" class="btn-primary" id="unit-launch-lab-btn">Open ' + escapeHtml(unit.linkedLabTitle.split(':')[0]) + ' →</button>' +
          '</div>' +
        '</div>' +
      '</div>' +
      '<div class="big-idea-banner"><strong>The Big Idea:</strong> ' + escapeHtml(unit.bigIdea) + '</div>' +
      '<h3 class="section-subhead">Bite-Sized Lessons (click any card to expand)</h3>' +
      '<div class="lesson-list">' + lessonsHtml + '</div>' +
      '<div class="unit-extras-grid">' +
        '<div class="extra-box"><h3>Everyday Analogies</h3>' + analogiesHtml + '</div>' +
        '<div class="extra-box myth-box">' +
          '<div class="myth-label">Misconception Buster</div>' +
          '<p class="myth-quote">“' + escapeHtml(unit.misconception.myth) + '”</p>' +
          '<p class="myth-truth"><strong>Actually:</strong> ' + escapeHtml(unit.misconception.truth) + '</p>' +
        '</div>' +
      '</div>' +
      '<div class="mini-quiz-box">' +
        '<h3>Quick Check-In (Zero Pressure!)</h3>' +
        '<p class="quiz-sub">Test your intuition—instant gentle feedback with zero grades.</p>' +
        quizHtml +
      '</div>';

    // Wire completion toggle
    const toggle = document.getElementById('unit-complete-toggle');
    if (toggle) {
      toggle.addEventListener('change', function () {
        const idx = appState.completedUnits.indexOf(unit.id);
        if (toggle.checked && idx === -1) {
          appState.completedUnits.push(unit.id);
        } else if (!toggle.checked && idx !== -1) {
          appState.completedUnits.splice(idx, 1);
        }
        saveState();
        updateGlobalProgress();
        renderUnitSelector();
        const span = toggle.parentElement.querySelector('span');
        if (span) span.textContent = toggle.checked ? 'Unit Explored ✓' : 'Mark Unit Explored';
      });
    }

    // Wire launch lab button
    const labBtn = document.getElementById('unit-launch-lab-btn');
    if (labBtn) {
      labBtn.addEventListener('click', function () {
        jumpToLab(unit.linkedLabId);
      });
    }

    // Wire lesson accordions
    container.querySelectorAll('.lesson-trigger').forEach(function (trigger) {
      trigger.addEventListener('click', function () {
        const card = trigger.closest('.lesson-card');
        const bodyId = trigger.getAttribute('aria-controls');
        const bodyEl = bodyId ? document.getElementById(bodyId) : null;
        if (!card || !bodyEl) return;
        const willOpen = bodyEl.hidden;
        bodyEl.hidden = !willOpen;
        card.classList.toggle('is-open', willOpen);
        trigger.setAttribute('aria-expanded', willOpen ? 'true' : 'false');
      });
    });

    // Wire inline quiz
    container.querySelectorAll('.quiz-opt-btn').forEach(function (optBtn) {
      optBtn.addEventListener('click', function () {
        const qIdx = Number(optBtn.getAttribute('data-q'));
        const oIdx = Number(optBtn.getAttribute('data-opt'));
        const qData = unit.quiz[qIdx];
        if (!qData) return;
        const wrap = optBtn.closest('.quiz-item');
        wrap.querySelectorAll('.quiz-opt-btn').forEach(function (b) {
          b.classList.remove('is-correct', 'is-wrong');
        });
        const fb = document.getElementById('quiz-fb-' + unit.id + '-' + qIdx);
        if (oIdx === qData.correctIndex) {
          optBtn.classList.add('is-correct');
          if (fb) {
            fb.hidden = false;
            fb.className = 'quiz-feedback ok';
            fb.textContent = '✓ ' + qData.explanation;
          }
        } else {
          optBtn.classList.add('is-wrong');
          if (fb) {
            fb.hidden = false;
            fb.className = 'quiz-feedback try';
            fb.textContent = 'Good try! Give another option a click—hint: think about the atomic mechanism above.';
          }
        }
      });
    });
  }

  /* ========================================================================
     LAB 1: ATOMIC BONDING & PROPERTY PREDICTOR
     ======================================================================== */
  const bondState = {
    mode: 'ionic',
    deltaEN: 2.2,
    strength: 410,
    animate: !prefersReducedMotion,
    t: 0
  };

  const BOND_PRESETS = {
    ionic: { mode: 'ionic', deltaEN: 2.2, strength: 410 },
    covalent: { mode: 'covalent', deltaEN: 0.0, strength: 710 },
    metallic: { mode: 'metallic', deltaEN: 0.0, strength: 340 },
    secondary: { mode: 'secondary', deltaEN: 0.4, strength: 25 }
  };

  function classifyBond() {
    const en = bondState.deltaEN;
    const eb = bondState.strength;
    if (eb <= 65) {
      return {
        kind: 'secondary',
        badge: 'Secondary / Polymer Chains',
        tm: Math.round(60 + eb * 2.2) + ' °C (Low)',
        stiff: 'Low (0.5–3 GPa)',
        cond: 'Electrical Insulator',
        duct: 'Flexible / Softens Easily',
        explain: 'Inside each polyethylene chain, strong covalent C–C bonds lock atoms together, but between neighboring chains only weak secondary van der Waals bonds (15–50 kJ/mol) hold them like gentle Velcro. A little heat shakes chains apart, explaining low melting points and easy flexibility.'
      };
    }
    if (en >= 1.7) {
      const tm = Math.round(280 + eb * 1.27);
      return {
        kind: 'ionic',
        badge: 'Ionic Crystal (Transfer)',
        tm: '~' + tm + ' °C (High)',
        stiff: eb > 500 ? 'High (150–300 GPa)' : 'Medium-High (40–100 GPa)',
        cond: 'Insulator (Solid) • Conducts Molten',
        duct: 'Brittle Cleavage',
        explain: 'Large electronegativity difference (ΔEN ≥ 1.7) causes one atom to transfer an electron to its partner, creating + and − ions locked in a checkerboard. Electrons are trapped tightly on ions (insulator when solid!), and sliding one row aligns like charges (+ next to +), causing sudden brittle cleavage.'
      };
    }
    if (bondState.mode === 'metallic' && en <= 1.0) {
      const tm = Math.round(320 + eb * 2.35);
      return {
        kind: 'metallic',
        badge: 'Metallic Bond (Electron Sea)',
        tm: '~' + tm + ' °C (' + (tm > 1000 ? 'High' : 'Moderate') + ')',
        stiff: eb > 450 ? 'High (180–350 GPa)' : 'Medium-High (70–140 GPa)',
        cond: 'High Conductor (Free e⁻)',
        duct: 'Ductile & Bendable',
        explain: 'Metal atoms pool their outer valence electrons into a shared, freely moving "electron sea." Those mobile electrons carry electricity and heat effortlessly, and because the bonding isn’t locked to rigid angles, rows of metal ions can glide past each other without shattering!'
      };
    }
    const polar = en >= 0.5;
    const tm = Math.round(700 + eb * 4.0);
    return {
      kind: 'covalent',
      badge: polar ? 'Polar Covalent Network' : 'Covalent Network (Shared)',
      tm: '~' + Math.min(3800, tm) + ' °C (Very High)',
      stiff: eb > 550 ? 'Ultra-Stiff (500–1050 GPa)' : 'High (120–400 GPa)',
      cond: eb > 500 ? 'Insulator (Wide Gap)' : 'Semiconductor / Insulator',
      duct: 'Hard & Brittle',
      explain: 'Atoms lock together by sharing valence electron pairs along fixed 3D directions (like diamond’s tetrahedral network). The deep, steep potential energy well creates extreme melting temperatures and stiffness, while rigid directional angles resist sliding—making covalent networks ultra-hard yet brittle.'
    };
  }

  function updateBondReadouts() {
    const info = classifyBond();
    const setText = function (id, txt) {
      const el = document.getElementById(id);
      if (el) el.textContent = txt;
    };
    setText('bond-en-val', bondState.deltaEN.toFixed(1));
    setText('bond-strength-val', Math.round(bondState.strength) + ' kJ/mol');
    setText('bond-type-badge', info.badge);
    setText('bond-tm-val', info.tm);
    setText('bond-stiff-val', info.stiff);
    setText('bond-cond-val', info.cond);
    setText('bond-duct-val', info.duct);
    setText('bond-explain-text', info.explain);
    return info;
  }

  function drawBondAtoms(info) {
    const c = prepCanvas(document.getElementById('canvas-bond-atoms'), 440, 320);
    if (!c) return;
    const ctx = c.ctx, w = c.w, h = c.h;
    const pal = palette();
    const t = bondState.t;

    ctx.fillStyle = pal.bg;
    ctx.fillRect(0, 0, w, h);

    if (info.kind === 'ionic') {
      const cols = 4, rows = 3;
      const sx = w / (cols + 1.3), sy = h / (rows + 1.1);
      const ox = (w - (cols - 1) * sx) / 2;
      const oy = (h - (rows - 1) * sy) / 2;

      // Electrostatic lattice lines
      ctx.strokeStyle = pal.grid;
      ctx.lineWidth = 2;
      for (let r = 0; r < rows; r++) {
        for (let col = 0; col < cols; col++) {
          const x = ox + col * sx;
          const y = oy + r * sy;
          if (col < cols - 1) {
            ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x + sx, y); ctx.stroke();
          }
          if (r < rows - 1) {
            ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x, y + sy); ctx.stroke();
          }
        }
      }

      // Animated electron transfer pulse between center pair
      const pFrac = (Math.sin(t * 2.2) + 1) / 2;
      const ex = ox + sx + sx * pFrac;
      const ey = oy + sy - Math.sin(pFrac * Math.PI) * 20;
      ctx.beginPath();
      ctx.arc(ex, ey, 4.5, 0, Math.PI * 2);
      ctx.fillStyle = pal.accent;
      ctx.fill();

      for (let r = 0; r < rows; r++) {
        for (let col = 0; col < cols; col++) {
          const isCation = (r + col) % 2 === 0;
          const jitX = Math.sin(t * 3 + r * 2 + col) * 1.4;
          const jitY = Math.cos(t * 2.6 + col * 2) * 1.4;
          const x = ox + col * sx + jitX;
          const y = oy + r * sy + jitY;
          const rad = isCation ? 16 : 23;
          drawSphere(ctx, x, y, rad, isCation ? pal.accent : pal.warm, '#ffffff');
          ctx.fillStyle = '#ffffff';
          ctx.font = '700 12px sans-serif';
          ctx.textAlign = 'center';
          ctx.textBaseline = 'middle';
          ctx.fillText(isCation ? 'Na+' : 'Cl-', x, y);
        }
      }
      ctx.fillStyle = pal.muted;
      ctx.font = '600 12px sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('Alternating + / − ions: shifting a row causes like-charge repulsion!', w / 2, h - 14);
    } else if (info.kind === 'covalent') {
      // Tetrahedral-style 2D projection of rigid diamond/covalent network
      const pts = [
        [0.5, 0.48], [0.28, 0.28], [0.72, 0.28], [0.28, 0.72], [0.72, 0.72],
        [0.12, 0.48], [0.88, 0.48], [0.5, 0.14], [0.5, 0.84]
      ];
      const edges = [
        [0, 1], [0, 2], [0, 3], [0, 4],
        [1, 5], [1, 7], [2, 6], [2, 7], [3, 5], [3, 8], [4, 6], [4, 8]
      ];

      edges.forEach(function (e, i) {
        const a = pts[e[0]], b = pts[e[1]];
        const ax = a[0] * w, ay = a[1] * h;
        const bx = b[0] * w, by = b[1] * h;
        ctx.strokeStyle = pal.axis;
        ctx.lineWidth = 4;
        ctx.beginPath(); ctx.moveTo(ax, ay); ctx.lineTo(bx, by); ctx.stroke();

        // Shared electron pair orbiting along the bond midpoint
        const mx = (ax + bx) / 2, my = (ay + by) / 2;
        const dx = bx - ax, dy = by - ay;
        const len = Math.hypot(dx, dy) || 1;
        const nx = -dy / len, ny = dx / len;
        const phase = t * 3.4 + i * 0.9;
        for (let s = -1; s <= 1; s += 2) {
          const ex = mx + Math.cos(phase) * dx * 0.16 + Math.sin(phase) * nx * 7 * s;
          const ey = my + Math.cos(phase) * dy * 0.16 + Math.sin(phase) * ny * 7 * s;
          ctx.beginPath();
          ctx.arc(ex, ey, 3.6, 0, Math.PI * 2);
          ctx.fillStyle = pal.accent;
          ctx.fill();
        }
      });

      pts.forEach(function (p, i) {
        const x = p[0] * w + Math.sin(t * 2.5 + i) * 0.8;
        const y = p[1] * h + Math.cos(t * 2.5 + i) * 0.8;
        drawSphere(ctx, x, y, 16, pal.purple, '#f6eeff');
        ctx.fillStyle = '#ffffff';
        ctx.font = '700 12px sans-serif';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText('C', x, y);
      });
      ctx.fillStyle = pal.muted;
      ctx.font = '600 12px sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('Directional shared e⁻ pairs: ultra-stiff, localized, locked angles', w / 2, h - 14);
    } else if (info.kind === 'metallic') {
      // Soft sea of electrons background glow
      const seaGrad = ctx.createRadialGradient(w / 2, h / 2, 20, w / 2, h / 2, w * 0.52);
      seaGrad.addColorStop(0, isDark() ? 'rgba(84,188,203,0.22)' : 'rgba(27,107,120,0.16)');
      seaGrad.addColorStop(1, 'rgba(27,107,120,0.02)');
      ctx.fillStyle = seaGrad;
      ctx.fillRect(16, 16, w - 32, h - 42);

      // Freely drifting delocalized electrons
      for (let i = 0; i < 28; i++) {
        const speed = 28 + (i % 5) * 11;
        const ex = 24 + ((i * 47 + t * speed) % (w - 48));
        const ey = 28 + ((i * 31) % (h - 72)) + Math.sin(t * 3 + i) * 10;
        ctx.beginPath();
        ctx.arc(ex, ey, 3.6, 0, Math.PI * 2);
        ctx.fillStyle = pal.accent;
        ctx.fill();
      }

      // Close-packed metal ion cores
      const cols = 4, rows = 3;
      const sx = w / 5.2, sy = (h - 46) / 3.8;
      for (let r = 0; r < rows; r++) {
        const offset = (r % 2) * (sx * 0.45);
        for (let col = 0; col < cols; col++) {
          const x = w * 0.17 + col * sx + offset + Math.sin(t * 2.8 + r + col) * 1.6;
          const y = h * 0.22 + r * sy + Math.cos(t * 2.4 + col) * 1.6;
          drawSphere(ctx, x, y, 19, pal.coral, '#ffe8df');
          ctx.fillStyle = '#ffffff';
          ctx.font = '700 11px sans-serif';
          ctx.textAlign = 'center';
          ctx.textBaseline = 'middle';
          ctx.fillText('Cu+', x, y);
        }
      }
      ctx.fillStyle = pal.muted;
      ctx.font = '600 12px sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('Mobile "electron sea" carries current & cushions sliding layers', w / 2, h - 14);
    } else {
      // Secondary / Polymer chains
      const chains = [0.24, 0.50, 0.76];
      const nodes = 8;

      // Dashed weak van der Waals links between chains
      ctx.save();
      ctx.setLineDash([4, 5]);
      ctx.strokeStyle = pal.accent;
      ctx.lineWidth = 1.6;
      for (let cIdx = 0; cIdx < chains.length - 1; cIdx++) {
        for (let n = 1; n < nodes - 1; n += 2) {
          const x = (w * 0.1) + (w * 0.8) * (n / (nodes - 1));
          const y1 = h * chains[cIdx] + Math.sin(t * 2 + n + cIdx) * 4 + (n % 2 ? -8 : 8);
          const y2 = h * chains[cIdx + 1] + Math.sin(t * 2 + n + cIdx + 1) * 4 + (n % 2 ? -8 : 8);
          ctx.beginPath(); ctx.moveTo(x, y1); ctx.lineTo(x, y2); ctx.stroke();
        }
      }
      ctx.restore();

      // Strong covalent chains
      chains.forEach(function (cy, cIdx) {
        const pts = [];
        for (let n = 0; n < nodes; n++) {
          const x = (w * 0.1) + (w * 0.8) * (n / (nodes - 1));
          const y = h * cy + (n % 2 ? -9 : 9) + Math.sin(t * 2 + n * 0.8 + cIdx) * 4;
          pts.push([x, y]);
        }
        ctx.strokeStyle = pal.text;
        ctx.lineWidth = 4;
        ctx.beginPath();
        pts.forEach(function (p, i) { if (i === 0) ctx.moveTo(p[0], p[1]); else ctx.lineTo(p[0], p[1]); });
        ctx.stroke();

        pts.forEach(function (p) {
          drawSphere(ctx, p[0], p[1], 10, pal.green, '#e6fff1');
        });
      });
      ctx.fillStyle = pal.muted;
      ctx.font = '600 12px sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('Strong chains (solid) linked by weak van der Waals "Velcro" (dashed)', w / 2, h - 14);
    }
  }

  function drawBondWell() {
    const c = prepCanvas(document.getElementById('canvas-bond-well'), 440, 320);
    if (!c) return;
    const ctx = c.ctx, w = c.w, h = c.h;
    const pal = palette();
    const pad = { l: 48, r: 22, t: 24, b: 38 };
    const pw = w - pad.l - pad.r;
    const ph = h - pad.t - pad.b;

    ctx.fillStyle = pal.bg;
    ctx.fillRect(0, 0, w, h);

    // Zero energy horizontal line at 32% from top
    const zeroY = pad.t + ph * 0.30;
    ctx.strokeStyle = pal.grid;
    ctx.lineWidth = 1;
    ctx.beginPath(); ctx.moveTo(pad.l, zeroY); ctx.lineTo(w - pad.r, zeroY); ctx.stroke();

    // Axes
    ctx.strokeStyle = pal.axis;
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.moveTo(pad.l, pad.t);
    ctx.lineTo(pad.l, h - pad.b);
    ctx.lineTo(w - pad.r, h - pad.b);
    ctx.stroke();

    // Morse-like potential U(r) normalized to max well depth = 750 kJ/mol
    const De = bondState.strength; // 15..720
    const depthPx = (De / 760) * (ph * 0.64);
    const r0Frac = 0.34;
    const aParam = 4.2 + (De / 720) * 2.4; // steeper well for stronger bonds

    function evalMorseY(frac) {
      const dr = frac - r0Frac;
      const eTerm = Math.exp(-aParam * dr);
      const uNorm = Math.pow(1 - eTerm, 2) - 1; // -1 at r0, 0 at inf, +large at small r
      const y = zeroY - uNorm * depthPx;
      return clamp(y, pad.t + 2, h - pad.b - 2);
    }

    // Draw curve
    ctx.strokeStyle = pal.accent;
    ctx.lineWidth = 3;
    ctx.beginPath();
    let started = false;
    for (let i = 0; i <= 140; i++) {
      const f = 0.08 + (i / 140) * 0.90;
      const x = pad.l + f * pw;
      const y = evalMorseY(f);
      if (!started) { ctx.moveTo(x, y); started = true; } else { ctx.lineTo(x, y); }
    }
    ctx.stroke();

    // Mark r0 and well depth Eb
    const r0X = pad.l + r0Frac * pw;
    const minY = zeroY + depthPx;
    ctx.save();
    ctx.setLineDash([4, 4]);
    ctx.strokeStyle = pal.coral;
    ctx.lineWidth = 1.6;
    ctx.beginPath(); ctx.moveTo(r0X, zeroY); ctx.lineTo(r0X, minY); ctx.stroke();
    ctx.restore();

    // Thermal oscillating atom marble inside the well
    const amp = 0.055 - (De / 760) * 0.032;
    const oscFrac = r0Frac + Math.sin(bondState.t * (2.5 + De / 240)) * amp;
    const ballX = pad.l + oscFrac * pw;
    const ballY = evalMorseY(oscFrac);
    drawSphere(ctx, ballX, ballY, 7, pal.coral, '#fff3ed');

    // Labels
    ctx.fillStyle = pal.text;
    ctx.font = '600 12px sans-serif';
    ctx.textAlign = 'left';
    ctx.fillText('U = 0', pad.l + 6, zeroY - 6);
    ctx.fillStyle = pal.coral;
    ctx.fillText('Depth Eb = ' + Math.round(De) + ' kJ/mol', r0X + 8, (zeroY + minY) / 2 + 4);

    ctx.fillStyle = pal.muted;
    ctx.textAlign = 'center';
    ctx.fillText('Interatomic Distance (r)', pad.l + pw / 2, h - 10);
    ctx.fillText('r₀', r0X, h - pad.b + 14);

    ctx.save();
    ctx.translate(15, pad.t + ph / 2);
    ctx.rotate(-Math.PI / 2);
    ctx.fillText('Potential Energy U(r)', 0, 0);
    ctx.restore();
  }

  /* ========================================================================
     LAB 2: CRYSTAL LATTICE & DISLOCATION "RUG WRINKLE" EXPLORER
     ======================================================================== */
  const crystalState = {
    lattice: 'fcc',
    yaw: 28 * Math.PI / 180,
    pitch: 22 * Math.PI / 180,
    radiusPct: 62,
    autoSpin: !prefersReducedMotion,
    dragging: false,
    lastX: 0,
    lastY: 0,
    dislocProgress: 0,
    dislocPlaying: false
  };

  function buildLatticeGeometry(type) {
    const atoms = [];
    const boxEdges = [];
    const bonds = [];

    function addCubeBox() {
      const c = [
        [-0.5, -0.5, -0.5], [0.5, -0.5, -0.5], [0.5, 0.5, -0.5], [-0.5, 0.5, -0.5],
        [-0.5, -0.5, 0.5], [0.5, -0.5, 0.5], [0.5, 0.5, 0.5], [-0.5, 0.5, 0.5]
      ];
      const idx = [
        [0, 1], [1, 2], [2, 3], [3, 0],
        [4, 5], [5, 6], [6, 7], [7, 4],
        [0, 4], [1, 5], [2, 6], [3, 7]
      ];
      idx.forEach(function (pair) { boxEdges.push([c[pair[0]], c[pair[1]]]); });
      return c;
    }

    if (type === 'sc') {
      const corners = addCubeBox();
      corners.forEach(function (p) { atoms.push({ p: p, role: 'corner', r: 0.48 }); });
    } else if (type === 'bcc') {
      const corners = addCubeBox();
      corners.forEach(function (p) { atoms.push({ p: p, role: 'corner', r: 0.42 }); });
      atoms.push({ p: [0, 0, 0], role: 'inner', r: 0.42 });
    } else if (type === 'fcc') {
      const corners = addCubeBox();
      corners.forEach(function (p) { atoms.push({ p: p, role: 'corner', r: 0.35 }); });
      const faces = [
        [0, 0, -0.5], [0, 0, 0.5], [0, -0.5, 0], [0, 0.5, 0], [-0.5, 0, 0], [0.5, 0, 0]
      ];
      faces.forEach(function (p) { atoms.push({ p: p, role: 'face', r: 0.35 }); });
    } else if (type === 'hcp') {
      const R = 0.62;
      const hz = 0.52;
      const top = [], bot = [];
      for (let i = 0; i < 6; i++) {
        const ang = (i * Math.PI) / 3;
        const x = R * Math.cos(ang), y = R * Math.sin(ang);
        bot.push([x, y, -hz]);
        top.push([x, y, hz]);
        atoms.push({ p: [x, y, -hz], role: 'corner', r: 0.30 });
        atoms.push({ p: [x, y, hz], role: 'corner', r: 0.30 });
      }
      atoms.push({ p: [0, 0, -hz], role: 'corner', r: 0.30 });
      atoms.push({ p: [0, 0, hz], role: 'corner', r: 0.30 });
      for (let i = 0; i < 6; i++) {
        const nxt = (i + 1) % 6;
        boxEdges.push([bot[i], bot[nxt]]);
        boxEdges.push([top[i], top[nxt]]);
        boxEdges.push([bot[i], top[i]]);
      }
      // 3 interior B-layer atoms at z = 0
      for (let k = 0; k < 3; k++) {
        const ang = (k * 2 * Math.PI) / 3 + Math.PI / 6;
        const mr = R / Math.sqrt(3);
        atoms.push({ p: [mr * Math.cos(ang), mr * Math.sin(ang), 0], role: 'inner', r: 0.30 });
      }
    } else if (type === 'diamond') {
      const corners = addCubeBox();
      corners.forEach(function (p) { atoms.push({ p: p, role: 'corner', r: 0.21 }); });
      const faces = [
        [0, 0, -0.5], [0, 0, 0.5], [0, -0.5, 0], [0, 0.5, 0], [-0.5, 0, 0], [0.5, 0, 0]
      ];
      faces.forEach(function (p) { atoms.push({ p: p, role: 'face', r: 0.21 }); });
      const tet = [
        [-0.25, -0.25, -0.25], [0.25, 0.25, -0.25], [0.25, -0.25, 0.25], [-0.25, 0.25, 0.25]
      ];
      tet.forEach(function (p) { atoms.push({ p: p, role: 'inner', r: 0.21 }); });
      // Add true tetrahedral covalent bonds (distance sqrt(3)/4 = 0.433)
      for (let i = 0; i < atoms.length; i++) {
        for (let j = i + 1; j < atoms.length; j++) {
          const a = atoms[i].p, b = atoms[j].p;
          const d = Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]);
          if (d < 0.47) bonds.push([a, b]);
        }
      }
    } else {
      // Deterministic amorphous glass cluster (short-range order, no repeating grid)
      const pts = [
        [-0.48, -0.32, -0.25], [-0.10, -0.45, -0.30], [0.35, -0.36, -0.18],
        [-0.52, 0.14, -0.28], [-0.08, 0.02, -0.35], [0.42, 0.08, -0.22],
        [-0.30, 0.48, -0.15], [0.18, 0.44, -0.26], [-0.36, -0.22, 0.24],
        [0.06, -0.30, 0.28], [0.46, -0.14, 0.26], [-0.44, 0.28, 0.22],
        [-0.02, 0.20, 0.25], [0.34, 0.36, 0.18], [0.02, -0.05, 0.02],
        [-0.24, 0.08, -0.04], [0.22, -0.16, 0.04]
      ];
      pts.forEach(function (p, idx) {
        atoms.push({ p: p, role: idx % 3 === 0 ? 'inner' : 'corner', r: 0.24 });
      });
      for (let i = 0; i < pts.length; i++) {
        for (let j = i + 1; j < pts.length; j++) {
          const a = pts[i], b = pts[j];
          const d = Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]);
          if (d < 0.47) bonds.push([a, b]);
        }
      }
    }

    return { atoms: atoms, boxEdges: boxEdges, bonds: bonds };
  }

  const LATTICE_META = {
    sc: {
      name: 'Simple Cubic (SC)',
      apf: '52% (0.52)',
      cn: '6 nearest neighbors',
      atoms: '1 atom / unit cell',
      examples: 'α-Polonium (rare in pure metals)',
      note: 'Atoms sit only at the 8 corners (each shared by 8 cells = 1 full atom). Almost half the cell is empty space, making SC rare in nature.'
    },
    bcc: {
      name: 'Body-Centered Cubic (BCC)',
      apf: '68% (0.68)',
      cn: '8 nearest neighbors',
      atoms: '2 atoms / unit cell',
      examples: 'Room-temp Iron (α-Fe), Cr, W',
      note: 'Adds 1 central atom touching all 8 corners along the cube diagonal. BCC metals like iron and tungsten tend to be strong and less easily bent at very cold temperatures.'
    },
    fcc: {
      name: 'Face-Centered Cubic (FCC)',
      apf: '74% (0.74 — max!)',
      cn: '12 nearest neighbors',
      atoms: '4 atoms / unit cell',
      examples: 'Copper, Aluminum, Gold, γ-Fe',
      note: 'Ties for the densest possible sphere packing (ABCABC layers) with many easy slip planes—which is why copper, gold, and aluminum bend so smoothly!'
    },
    hcp: {
      name: 'Hexagonal Close-Packed (HCP)',
      apf: '74% (0.74 — max!)',
      cn: '12 nearest neighbors',
      atoms: '6 atoms / hex prism',
      examples: 'Titanium, Magnesium, Zinc',
      note: 'Matches FCC’s 74% density and 12 neighbors using ABAB hexagonal stacking, but has fewer easy slip planes—making HCP metals generally less ductile than FCC metals.'
    },
    diamond: {
      name: 'Diamond Cubic',
      apf: '34% (0.34 — open!)',
      cn: '4 tetrahedral neighbors',
      atoms: '8 atoms / unit cell',
      examples: 'Diamond, Silicon, Germanium',
      note: 'Very open (only 34% filled!) because directional sp³ covalent bonds insist on exact 109.5° tetrahedral angles—yet those ultra-strong bonds make diamond the hardest natural material!'
    },
    amorphous: {
      name: 'Amorphous Glass (Frozen Network)',
      apf: '~55–64% (random)',
      cn: 'Local short-range only',
      atoms: 'No repeating unit cell',
      examples: 'Silica Window Glass (SiO₂), Metallic Glass',
      note: 'Remember our Myth Buster: Glass is a TRUE rigid amorphous solid, NOT a slow-flowing liquid! Atoms have tidy local neighbors without a long-range crystal pattern.'
    }
  };

  function updateCrystalMeta() {
    const m = LATTICE_META[crystalState.lattice];
    if (!m) return;
    const set = function (id, val) { const el = document.getElementById(id); if (el) el.textContent = val; };
    set('crystal-name-val', m.name);
    set('crystal-apf-val', m.apf);
    set('crystal-cn-val', m.cn);
    set('crystal-atoms-val', m.atoms);
    set('crystal-examples-val', m.examples);
    set('crystal-note-text', m.note);
  }

  function project3D(pt, yaw, pitch, scale, cx, cy) {
    const x = pt[0], y = pt[1], z = pt[2];
    const cosY = Math.cos(yaw), sinY = Math.sin(yaw);
    const x1 = x * cosY - z * sinY;
    const z1 = x * sinY + z * cosY;
    const cosP = Math.cos(pitch), sinP = Math.sin(pitch);
    const y2 = y * cosP - z1 * sinP;
    const z2 = y * sinP + z1 * cosP;
    const persp = 3.2 / (3.2 - z2 * 0.6);
    return {
      x: cx + x1 * scale * persp,
      y: cy - y2 * scale * persp,
      z: z2,
      persp: persp
    };
  }

  function drawCrystal3D() {
    const c = prepCanvas(document.getElementById('canvas-crystal-3d'), 360, 360);
    if (!c) return;
    const ctx = c.ctx, w = c.w, h = c.h;
    const pal = palette();
    ctx.fillStyle = pal.bg;
    ctx.fillRect(0, 0, w, h);

    const geom = buildLatticeGeometry(crystalState.lattice);
    const scale = Math.min(w, h) * 0.44;
    const cx = w / 2, cy = h / 2;
    const radScale = crystalState.radiusPct / 100;

    // Draw unit-cell wireframe
    ctx.strokeStyle = pal.grid;
    ctx.lineWidth = 1.6;
    geom.boxEdges.forEach(function (edge) {
      const a = project3D(edge[0], crystalState.yaw, crystalState.pitch, scale, cx, cy);
      const b = project3D(edge[1], crystalState.yaw, crystalState.pitch, scale, cx, cy);
      ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(b.x, b.y); ctx.stroke();
    });

    // Draw covalent/local bonds
    ctx.strokeStyle = pal.axis;
    ctx.lineWidth = 2.6;
    geom.bonds.forEach(function (bond) {
      const a = project3D(bond[0], crystalState.yaw, crystalState.pitch, scale, cx, cy);
      const b = project3D(bond[1], crystalState.yaw, crystalState.pitch, scale, cx, cy);
      ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(b.x, b.y); ctx.stroke();
    });

    // Depth-sorted spheres
    const projected = geom.atoms.map(function (atom) {
      const pr = project3D(atom.p, crystalState.yaw, crystalState.pitch, scale, cx, cy);
      return { x: pr.x, y: pr.y, z: pr.z, r: atom.r * scale * radScale * pr.persp, role: atom.role };
    });
    projected.sort(function (a, b) { return a.z - b.z; });

    projected.forEach(function (a) {
      let col = pal.accent;
      let hi = '#e5fbff';
      if (a.role === 'inner') { col = pal.coral; hi = '#fff0ea'; }
      else if (a.role === 'face') { col = pal.warm; hi = '#fff5e6'; }
      drawSphere(ctx, a.x, a.y, a.r, col, hi);
    });
  }

  function drawDislocation() {
    const c = prepCanvas(document.getElementById('canvas-dislocation'), 760, 230);
    if (!c) return;
    const ctx = c.ctx, w = c.w, h = c.h;
    const pal = palette();
    ctx.fillStyle = pal.bg;
    ctx.fillRect(0, 0, w, h);

    const prog = crystalState.dislocProgress / 100; // 0..1
    const colsTop = 10;
    const colsBot = 9;
    const stepX = Math.min((w - 110) / (colsTop + 0.5), 62);
    const stepY = Math.min((h - 68) / 4.2, 36);
    const startX = (w - (colsTop - 1) * stepX) / 2;
    const slipY = h * 0.58;

    // Dislocation core position moves from column 1 to column 9
    const coreIdx = 1 + prog * 8; // 1.0 -> 9.0
    const activeCol = Math.round(coreIdx);

    // Slip plane dashed line
    ctx.save();
    ctx.setLineDash([7, 5]);
    ctx.strokeStyle = pal.warm;
    ctx.lineWidth = 1.8;
    ctx.beginPath(); ctx.moveTo(22, slipY); ctx.lineTo(w - 22, slipY); ctx.stroke();
    ctx.restore();

    ctx.fillStyle = pal.warm;
    ctx.font = '700 11px sans-serif';
    ctx.textAlign = 'left';
    ctx.fillText('SLIP PLANE', 24, slipY - 6);

    // Compute positions of top 3 rows (10 cols) and bottom 2 rows (9 cols)
    const topGrid = [];
    for (let r = 0; r < 3; r++) {
      const row = [];
      const yBase = slipY - (2.5 - r) * stepY;
      for (let col = 0; col < colsTop; col++) {
        // As dislocation passes column col, atoms smoothly compress slightly around core
        const dist = col - coreIdx;
        const squeeze = -Math.tanh(dist * 1.15) * (stepX * 0.28);
        const shiftFromPassed = prog * stepX * 0.15;
        const x = startX + col * stepX + squeeze + shiftFromPassed;
        const arch = Math.exp(-dist * dist * 0.55) * (r === 2 ? -5 : -2);
        row.push({ x: x, y: yBase + arch, isExtra: col === activeCol });
      }
      topGrid.push(row);
    }

    const botGrid = [];
    for (let r = 0; r < 2; r++) {
      const row = [];
      const yBase = slipY + (0.65 + r) * stepY;
      for (let col = 0; col < colsBot; col++) {
        const x = startX + (col + 0.45) * stepX;
        const dist = (col + 0.5) - coreIdx;
        const dip = Math.exp(-dist * dist * 0.45) * 4;
        row.push({ x: x, y: yBase + dip });
      }
      botGrid.push(row);
    }

    // Draw vertical & horizontal bonds inside top half
    ctx.strokeStyle = pal.grid;
    ctx.lineWidth = 2;
    for (let r = 0; r < 3; r++) {
      for (let col = 0; col < colsTop; col++) {
        const a = topGrid[r][col];
        if (col < colsTop - 1) {
          const b = topGrid[r][col + 1];
          ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(b.x, b.y); ctx.stroke();
        }
        if (r < 2) {
          const d = topGrid[r + 1][col];
          ctx.strokeStyle = a.isExtra ? pal.coral : pal.grid;
          ctx.lineWidth = a.isExtra ? 3.2 : 2;
          ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(d.x, d.y); ctx.stroke();
          ctx.strokeStyle = pal.grid;
          ctx.lineWidth = 2;
        }
      }
    }

    // Draw bonds inside bottom half
    for (let r = 0; r < 2; r++) {
      for (let col = 0; col < colsBot; col++) {
        const a = botGrid[r][col];
        if (col < colsBot - 1) {
          const b = botGrid[r][col + 1];
          ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(b.x, b.y); ctx.stroke();
        }
        if (r < 1) {
          const d = botGrid[r + 1][col];
          ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(d.x, d.y); ctx.stroke();
        }
      }
    }

    // Cross-slip-plane bonds: every top column EXCEPT the extra half-plane bonds to its matched bottom column
    for (let col = 0; col < colsTop; col++) {
      if (col === activeCol) continue;
      const bCol = col < activeCol ? col : col - 1;
      if (bCol >= 0 && bCol < colsBot) {
        const tAtom = topGrid[2][col];
        const bAtom = botGrid[0][bCol];
        const isSwitching = Math.abs(col - coreIdx) < 1.25;
        ctx.strokeStyle = isSwitching ? pal.warm : pal.grid;
        ctx.lineWidth = isSwitching ? 2.6 : 1.8;
        ctx.beginPath(); ctx.moveTo(tAtom.x, tAtom.y); ctx.lineTo(bAtom.x, bAtom.y); ctx.stroke();
      }
    }

    // Draw atoms
    const atomR = Math.min(10.5, stepX * 0.23);
    for (let r = 0; r < 3; r++) {
      for (let col = 0; col < colsTop; col++) {
        const a = topGrid[r][col];
        drawSphere(ctx, a.x, a.y, atomR, a.isExtra ? pal.coral : pal.accent, '#ffffff');
      }
    }
    for (let r = 0; r < 2; r++) {
      for (let col = 0; col < colsBot; col++) {
        const a = botGrid[r][col];
        drawSphere(ctx, a.x, a.y, atomR, pal.axis, '#eef4f8');
      }
    }

    // Draw inverted-T symbol ⊥ at dislocation core
    const coreAtom = topGrid[2][clamp(activeCol, 0, colsTop - 1)];
    if (coreAtom) {
      const tx = coreAtom.x, ty = slipY + 1;
      ctx.strokeStyle = pal.coral;
      ctx.lineWidth = 2.6;
      ctx.beginPath();
      ctx.moveTo(tx - 8, ty); ctx.lineTo(tx + 8, ty);
      ctx.moveTo(tx, ty); ctx.lineTo(tx, ty - 11);
      ctx.stroke();
    }

    // Shear arrows (top right ->, bottom left <-)
    ctx.fillStyle = pal.muted;
    ctx.font = '700 11px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('Shear Push ⟶', w / 2, 16);
    ctx.fillText('⟵ Opposite Shear', w / 2, h - 8);

    // Update explanation text
    const status = document.getElementById('disloc-status-text');
    const valEl = document.getElementById('disloc-val');
    if (valEl) valEl.textContent = Math.round(crystalState.dislocProgress) + '%';
    if (status) {
      if (prog < 0.05) {
        status.textContent = 'Ready to glide! The coral column is an extra half-plane of atoms ending at the ⊥ edge dislocation. Drag the slider to push this "rug wrinkle" right.';
      } else if (prog < 0.94) {
        status.textContent = 'Gliding! Notice how ONLY ONE bond column snaps and reconnects at a time right ahead of ⊥—taking 100–1,000× less force than sliding the entire crystal simultaneously.';
      } else {
        status.textContent = 'Permanent slip step created! The extra half-plane popped out at the right edge, permanently shifting the top half by 1 atomic step—this is how metals bend!';
      }
    }
  }

  /* ========================================================================
     LAB 3: STRESS-STRAIN & FRACTURE TENSILE TESTER
     ======================================================================== */
  const TENSILE_MATS = {
    steel: {
      name: 'Mild Steel (A36)',
      modulusGPa: 200,
      yieldMPa: 250,
      utsMPa: 420,
      maxStrain: 0.28,
      maxPlotStress: 480,
      ductile: true,
      necks: true,
      note: 'Classic ductile structural metal: steep elastic slope (E = 200 GPa), clear yield plateau at 250 MPa, strong strain hardening to 420 MPa (UTS), visible necking, and huge toughness (~100 MJ/m³) before cup-and-cone fracture!',
      evalStress: function (eps) {
        const ey = 250 / 200000; // 0.00125
        if (eps <= ey) return 200000 * eps;
        if (eps <= 0.015) return 250 + (eps - ey) * 400;
        if (eps <= 0.18) {
          const u = (eps - 0.015) / (0.18 - 0.015);
          return 255 + 165 * Math.sin(u * Math.PI * 0.5);
        }
        const u = (eps - 0.18) / (0.28 - 0.18);
        return 420 - 88 * u * u;
      }
    },
    glass: {
      name: 'Window Glass (Soda-Lime)',
      modulusGPa: 70,
      yieldMPa: null,
      utsMPa: 65,
      maxStrain: 0.00093,
      maxPlotStress: 90,
      ductile: false,
      necks: false,
      note: 'Purely brittle amorphous ceramic! Stiff linear elastic climb (E = 70 GPa), ZERO plastic bending, ZERO necking, and sudden cleavage fracture around ~65 MPa (limited by microscopic surface flaws). Tiny shaded toughness (~0.03 MJ/m³)!',
      evalStress: function (eps) {
        return 70000 * eps;
      }
    },
    aluminum: {
      name: 'Aluminum 6061-T6',
      modulusGPa: 69,
      yieldMPa: 276,
      utsMPa: 310,
      maxStrain: 0.12,
      maxPlotStress: 380,
      ductile: true,
      necks: true,
      note: 'Precipitation-hardened aerospace & bike alloy! About 1/3 the stiffness of steel (E = 69 GPa) and 1/3 the density, with high yield strength (276 MPa) and smooth moderate ductility (12%).',
      evalStress: function (eps) {
        const ey = 276 / 69000; // 0.004
        if (eps <= ey) return 69000 * eps;
        if (eps <= 0.08) {
          const u = (eps - ey) / (0.08 - ey);
          return 276 + 34 * Math.sin(u * Math.PI * 0.5);
        }
        const u = (eps - 0.08) / (0.12 - 0.08);
        return 310 - 46 * u * u;
      }
    },
    rubber: {
      name: 'Natural Rubber (Vulcanized)',
      modulusGPa: 0.005,
      yieldMPa: null,
      utsMPa: 25,
      maxStrain: 5.0,
      maxPlotStress: 32,
      ductile: true,
      necks: false,
      entropic: true,
      note: 'Entropic hyperelastic J-curve! Very low initial stiffness (~0.005 GPa) as tangled polymer chains uncoil up to 300% strain, then chains pull taut and stiffen rapidly to 25 MPa at 500% stretch. Release before rupture and it snaps all the way back!',
      evalStress: function (eps) {
        const u = eps / 5.0;
        return 3.5 * u + 21.5 * Math.pow(u, 3.2);
      }
    },
    silk: {
      name: 'Dragline Spider Silk',
      modulusGPa: 10,
      yieldMPa: 250,
      utsMPa: 1100,
      maxStrain: 0.30,
      maxPlotStress: 1250,
      ductile: true,
      necks: false,
      note: 'Nature’s toughness champion! Far less stiff than steel (E = 10 GPa), yet stretches 30% while climbing to an astonishing 1,100 MPa—absorbing ~175 MJ/m³ of impact energy to catch flying insects without snapping!',
      evalStress: function (eps) {
        const ey = 250 / 10000; // 0.025
        if (eps <= ey) return 10000 * eps;
        const u = (eps - ey) / (0.30 - ey);
        return 250 + 850 * Math.pow(u, 1.18);
      }
    }
  };

  const tensileState = {
    matKey: 'steel',
    progress: 0, // 0..100
    autoPulling: false,
    unloadedPermanentStrain: null,
    unloadedFromStrain: null,
    unloadedFromStress: null
  };

  function computeToughness(mat, targetStrain) {
    const steps = 120;
    let area = 0;
    const dEps = targetStrain / steps;
    for (let i = 0; i < steps; i++) {
      const s1 = mat.evalStress(i * dEps);
      const s2 = mat.evalStress((i + 1) * dEps);
      area += 0.5 * (s1 + s2) * dEps; // MPa * (m/m) = MJ/m^3
    }
    return area;
  }

  function getTensileStatus() {
    const mat = TENSILE_MATS[tensileState.matKey];
    const frac = tensileState.progress / 100;
    const broken = frac >= 0.999;
    const unloaded = tensileState.unloadedPermanentStrain !== null;
    const eps = unloaded ? tensileState.unloadedPermanentStrain : frac * mat.maxStrain;
    const sigma = (broken || unloaded) ? 0 : mat.evalStress(eps);
    let toughness = computeToughness(mat, eps);
    if (unloaded) {
      if (eps <= 0) {
        toughness = 0;
      } else {
        const loadedArea = computeToughness(mat, tensileState.unloadedFromStrain || eps);
        const recoveredArea = 0.5 * (tensileState.unloadedFromStress || 0) * Math.max(0, (tensileState.unloadedFromStrain || eps) - eps);
        toughness = Math.max(0, loadedArea - recoveredArea);
      }
    }

    let region = 'Unloaded';
    if (unloaded) {
      region = tensileState.unloadedPermanentStrain > 0.0001
        ? 'Unloaded (Permanent Plastic Set!)'
        : 'Unloaded (Sprang Back Elastically!)';
    } else if (broken) {
      region = mat.ductile ? 'Ductile Fracture!' : 'Brittle Shatter!';
    } else if (frac === 0) {
      region = 'Unloaded';
    } else if (mat.entropic) {
      region = frac < 0.55 ? 'Entropic Uncoiling' : 'Chain-Locking Stiffening';
    } else if (!mat.yieldMPa || eps <= mat.yieldMPa / (mat.modulusGPa * 1000)) {
      region = 'Elastic Region (Reversible)';
    } else if (mat.necks && frac > 0.65) {
      region = 'Necking (Localized Thinning)';
    } else {
      region = 'Plastic Strain Hardening';
    }

    return {
      matKey: tensileState.matKey,
      mat: mat,
      frac: frac,
      broken: broken,
      unloaded: unloaded,
      eps: eps,
      sigma: sigma,
      toughness: toughness,
      region: region
    };
  }

  function drawTensileSpecimen(st) {
    const c = prepCanvas(document.getElementById('canvas-tensile-specimen'), 440, 320);
    if (!c) return;
    const ctx = c.ctx, w = c.w, h = c.h;
    const pal = palette();
    ctx.fillStyle = pal.bg;
    ctx.fillRect(0, 0, w, h);

    const cy = h * 0.52;
    const stretchVisual = st.mat.entropic ? st.frac * 0.48 : st.frac * (st.mat.ductile ? 0.30 : 0.03);
    const gaugeHalfLen = w * (0.21 + stretchVisual * 0.36);
    const gripW = 40;
    const leftGripX = w / 2 - gaugeHalfLen - gripW;
    const rightGripX = w / 2 + gaugeHalfLen;
    const barHalfH = 16;

    // Stress color glow
    const stressRatio = clamp(st.sigma / st.mat.utsMPa, 0, 1);
    const barColor = st.matKey === 'glass'
      ? (isDark() ? 'rgba(130, 210, 235, 0.55)' : 'rgba(115, 190, 215, 0.55)')
      : st.matKey === 'rubber'
        ? '#5b524d'
        : st.matKey === 'silk'
          ? '#d6c99b'
          : (stressRatio > 0.7 ? pal.coral : pal.accent);

    // Draw Dog-bone Specimen
    const neckAmt = (st.mat.necks && st.frac > 0.62) ? ((st.frac - 0.62) / 0.38) * 9 : 0;

    if (!st.broken) {
      ctx.fillStyle = barColor;
      ctx.strokeStyle = pal.text;
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.moveTo(w / 2 - gaugeHalfLen, cy - barHalfH);
      ctx.quadraticCurveTo(w / 2, cy - barHalfH + neckAmt, w / 2 + gaugeHalfLen, cy - barHalfH);
      ctx.lineTo(w / 2 + gaugeHalfLen, cy + barHalfH);
      ctx.quadraticCurveTo(w / 2, cy + barHalfH - neckAmt, w / 2 - gaugeHalfLen, cy + barHalfH);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      // Subtle coiled polymer lines for rubber
      if (st.mat.entropic) {
        ctx.strokeStyle = '#ffffff';
        ctx.lineWidth = 1.4;
        ctx.beginPath();
        const coils = 10;
        const amp = (1 - st.frac * 0.8) * 9;
        for (let i = 0; i <= 60; i++) {
          const x = (w / 2 - gaugeHalfLen + 6) + (gaugeHalfLen * 2 - 12) * (i / 60);
          const y = cy + Math.sin(i / 60 * coils * Math.PI * 2) * amp;
          if (i === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
        }
        ctx.stroke();
      }
    } else {
      // Fractured two halves
      const gap = 16;
      ctx.fillStyle = barColor;
      ctx.strokeStyle = pal.text;
      ctx.lineWidth = 1.6;

      // Left piece
      ctx.beginPath();
      ctx.moveTo(w / 2 - gaugeHalfLen, cy - barHalfH);
      ctx.lineTo(w / 2 - gap, cy - barHalfH + neckAmt);
      if (st.mat.ductile) {
        ctx.lineTo(w / 2 - gap + 6, cy);
      } else {
        ctx.lineTo(w / 2 - gap - 3, cy - 3);
        ctx.lineTo(w / 2 - gap + 3, cy + 4);
      }
      ctx.lineTo(w / 2 - gap, cy + barHalfH - neckAmt);
      ctx.lineTo(w / 2 - gaugeHalfLen, cy + barHalfH);
      ctx.closePath();
      ctx.fill(); ctx.stroke();

      // Right piece
      ctx.beginPath();
      ctx.moveTo(w / 2 + gaugeHalfLen, cy - barHalfH);
      ctx.lineTo(w / 2 + gap, cy - barHalfH + neckAmt);
      if (st.mat.ductile) {
        ctx.lineTo(w / 2 + gap - 6, cy);
      } else {
        ctx.lineTo(w / 2 + gap - 2, cy - 3);
        ctx.lineTo(w / 2 + gap + 3, cy + 4);
      }
      ctx.lineTo(w / 2 + gap, cy + barHalfH - neckAmt);
      ctx.lineTo(w / 2 + gaugeHalfLen, cy + barHalfH);
      ctx.closePath();
      ctx.fill(); ctx.stroke();

      ctx.fillStyle = pal.coral;
      ctx.font = '700 13px sans-serif';
      ctx.textAlign = 'center';
      const fracLabel = st.mat.necks
        ? 'SNAP! (Ductile Cup-and-Cone)'
        : (st.mat.ductile ? 'SNAP! (Elastomer / Fiber Rupture)' : 'SHATTER! (Brittle Cleavage)');
      ctx.fillText(fracLabel, w / 2, cy - 36);
    }

    // Hydraulic grips
    ctx.fillStyle = pal.axis;
    ctx.fillRect(Math.max(8, leftGripX), cy - 34, gripW, 68);
    ctx.fillRect(Math.min(w - gripW - 8, rightGripX), cy - 34, gripW, 68);

    // Pull Force Arrows
    if (st.frac > 0 && !st.broken && !st.unloaded) {
      ctx.fillStyle = pal.coral;
      ctx.font = '700 12px sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('⟵ Pull Force (F)', Math.max(58, leftGripX + 20), cy - 44);
      ctx.fillText('Pull Force (F) ⟶', Math.min(w - 58, rightGripX + 20), cy - 44);
    }

    ctx.fillStyle = pal.muted;
    ctx.font = '600 12px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(st.mat.name + '  •  Max Stretch: ' + (st.mat.maxStrain * 100).toFixed(st.mat.maxStrain < 0.01 ? 2 : 0) + '%', w / 2, h - 14);
  }

  function drawTensileCurve(st) {
    const c = prepCanvas(document.getElementById('canvas-tensile-curve'), 440, 320);
    if (!c) return;
    const ctx = c.ctx, w = c.w, h = c.h;
    const pal = palette();
    const pad = { l: 54, r: 22, t: 22, b: 40 };
    const pw = w - pad.l - pad.r;
    const ph = h - pad.t - pad.b;

    ctx.fillStyle = pal.bg;
    ctx.fillRect(0, 0, w, h);

    // Subtle horizontal gridlines
    ctx.strokeStyle = pal.grid;
    ctx.lineWidth = 1;
    for (let g = 1; g <= 4; g++) {
      const gy = pad.t + ph * (1 - g / 4);
      ctx.beginPath(); ctx.moveTo(pad.l, gy); ctx.lineTo(w - pad.r, gy); ctx.stroke();
    }

    // Axes
    ctx.strokeStyle = pal.axis;
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.moveTo(pad.l, pad.t);
    ctx.lineTo(pad.l, h - pad.b);
    ctx.lineTo(w - pad.r, h - pad.b);
    ctx.stroke();

    const maxEps = st.mat.maxStrain * 1.12;
    const maxSig = st.mat.maxPlotStress;
    function toX(eps) { return pad.l + (eps / maxEps) * pw; }
    function toY(sig) { return pad.t + ph * (1 - sig / maxSig); }

    // Faint reference guide of full curve
    ctx.strokeStyle = pal.grid;
    ctx.lineWidth = 2;
    ctx.beginPath();
    for (let i = 0; i <= 100; i++) {
      const e = (i / 100) * st.mat.maxStrain;
      const x = toX(e), y = toY(st.mat.evalStress(e));
      if (i === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
    }
    ctx.stroke();

    // Shaded Toughness area & active loading curve
    const loadedEps = st.unloaded ? (tensileState.unloadedFromStrain || st.eps) : st.eps;
    if (loadedEps > 0) {
      if (!st.unloaded || st.eps > 0) {
        ctx.fillStyle = isDark() ? 'rgba(84, 188, 203, 0.22)' : 'rgba(27, 107, 120, 0.16)';
        ctx.beginPath();
        ctx.moveTo(toX(0), toY(0));
        for (let i = 0; i <= 80; i++) {
          const e = (i / 80) * loadedEps;
          ctx.lineTo(toX(e), toY(st.mat.evalStress(e)));
        }
        ctx.lineTo(toX(st.unloaded ? st.eps : loadedEps), toY(0));
        ctx.closePath();
        ctx.fill();
      }

      // Bold active curve
      ctx.strokeStyle = pal.accent;
      ctx.lineWidth = 3;
      ctx.beginPath();
      for (let i = 0; i <= 80; i++) {
        const e = (i / 80) * loadedEps;
        const x = toX(e), y = toY(st.mat.evalStress(e));
        if (i === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
      }
      ctx.stroke();
    }

    // Unloading springback line if Release Load was clicked
    if (st.unloaded && tensileState.unloadedFromStrain > 0) {
      ctx.save();
      ctx.setLineDash([5, 4]);
      ctx.strokeStyle = pal.warm;
      ctx.lineWidth = 2.2;
      ctx.beginPath();
      ctx.moveTo(toX(tensileState.unloadedFromStrain), toY(tensileState.unloadedFromStress));
      ctx.lineTo(toX(tensileState.unloadedPermanentStrain), toY(0));
      ctx.stroke();
      ctx.restore();
    }

    // Yield marker
    if (st.mat.yieldMPa) {
      const ey = st.mat.yieldMPa / (st.mat.modulusGPa * 1000);
      if (loadedEps >= ey) {
        const yx = toX(ey), yy = toY(st.mat.yieldMPa);
        ctx.fillStyle = pal.warm;
        ctx.beginPath(); ctx.arc(yx, yy, 4.5, 0, Math.PI * 2); ctx.fill();
        ctx.font = '700 11px sans-serif';
        ctx.textAlign = 'left';
        ctx.fillText('Yield σy', yx + 6, yy - 6);
      }
    }

    // Current dot or Fracture X
    const curX = toX(st.eps);
    const curY = st.unloaded ? toY(0) : toY(st.mat.evalStress(st.eps));
    if (st.broken) {
      ctx.strokeStyle = pal.coral;
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(curX - 6, curY - 6); ctx.lineTo(curX + 6, curY + 6);
      ctx.moveTo(curX + 6, curY - 6); ctx.lineTo(curX - 6, curY + 6);
      ctx.stroke();
      ctx.fillStyle = pal.coral;
      ctx.font = '700 11px sans-serif';
      ctx.textAlign = 'right';
      ctx.fillText('Fracture', curX - 8, curY - 8);
    } else if (st.unloaded || st.eps > 0) {
      drawSphere(ctx, curX, curY, 6, st.unloaded ? pal.warm : pal.coral, '#ffffff');
    }

    // Axis ticks & labels
    ctx.fillStyle = pal.muted;
    ctx.font = '600 11px sans-serif';
    ctx.textAlign = 'right';
    ctx.fillText(String(maxSig), pad.l - 6, pad.t + 6);
    ctx.fillText(String(Math.round(maxSig / 2)), pad.l - 6, pad.t + ph / 2 + 4);
    ctx.fillText('0', pad.l - 6, h - pad.b + 4);

    ctx.textAlign = 'center';
    ctx.fillText('Engineering Strain ε (%)', pad.l + pw / 2, h - 10);
    ctx.fillText((st.mat.maxStrain * 100).toFixed(st.mat.maxStrain < 0.01 ? 2 : 0) + '%', toX(st.mat.maxStrain), h - pad.b + 15);

    ctx.save();
    ctx.translate(15, pad.t + ph / 2);
    ctx.rotate(-Math.PI / 2);
    ctx.fillText('Stress σ (MPa)', 0, 0);
    ctx.restore();
  }

  function updateTensileLab() {
    const st = getTensileStatus();
    const set = function (id, txt) { const el = document.getElementById(id); if (el) el.textContent = txt; };
    set('tensile-pull-val', Math.round(tensileState.progress) + '% of test');
    set('tensile-region-badge', st.region);
    set('tensile-stress-val', st.broken ? '0 MPa (Broken)' : (st.unloaded ? '0 MPa (Unloaded)' : st.sigma.toFixed(st.mat.maxPlotStress < 50 ? 1 : 0) + ' MPa'));
    set('tensile-strain-val', (st.eps * 100).toFixed(st.mat.maxStrain < 0.01 ? 3 : 1) + '%');
    set('tensile-modulus-val', st.mat.modulusGPa < 0.1 ? (st.mat.modulusGPa * 1000).toFixed(0) + ' MPa (Soft)' : st.mat.modulusGPa + ' GPa');
    set('tensile-toughness-val', st.toughness < 1 ? st.toughness.toFixed(3) + ' MJ/m³' : st.toughness.toFixed(1) + ' MJ/m³');
    set('tensile-note-text', st.mat.note);
    drawTensileSpecimen(st);
    drawTensileCurve(st);
  }

  /* ========================================================================
     LAB 4: BLACKSMITH'S HEAT-TREATMENT & FE-C SANDBOX
     ======================================================================== */
  const heatState = {
    carbon: 0.77,
    path: 'anneal', // anneal | normalize | quench | temper
    heated: false,
    tempC: 25,
    targetTempC: 25,
    grainSeed: []
  };

  // Precompute deterministic Voronoi grain centers for crisp optical microstructure
  for (let i = 0; i < 24; i++) {
    const gx = ((i * 73 + 19) % 100) / 100;
    const gy = ((i * 41 + 37) % 100) / 100;
    const angle = ((i * 53) % 180) * Math.PI / 180;
    heatState.grainSeed.push({ x: gx, y: gy, angle: angle });
  }

  function a3OrAcmTemp(c) {
    if (c <= 0.77) {
      return 912 - ((912 - 727) / 0.77) * c;
    }
    return 727 + ((1147 - 727) / (2.14 - 0.77)) * (c - 0.77);
  }

  function computeHeatOutcome() {
    const c = heatState.carbon;
    const path = heatState.path;
    const austTemp = Math.round(clamp(a3OrAcmTemp(c) + 55, 830, 1080));

    if (heatState.heated) {
      return {
        austTemp: austTemp,
        phaseBadge: 'Glowing FCC Austenite (γ) — ' + austTemp + '°C',
        microName: 'Single-Phase FCC Austenite Grains',
        hardnessHRC: 12,
        hardnessPct: 18,
        toughnessLabel: 'Very Soft (Hot)',
        toughnessPct: 85,
        ductilityLabel: 'Forgeable!',
        ductilityPct: 95,
        useCase: 'Ready to Forge or Quench!',
        explain: 'Above the critical line (' + Math.round(a3OrAcmTemp(c)) + '°C for ' + c.toFixed(2) + '% C), iron transforms to FCC γ-Austenite and dissolves all the carbon evenly. Now pick a cooling path to lock in your microstructure!'
      };
    }

    const lowC = c < 0.25;
    const highC = c > 0.85;
    if (path === 'anneal') {
      const hrc = Math.round(clamp(8 + c * 17, 10, 28));
      const micro = lowC ? 'Mostly Soft α-Ferrite + Pearlite Islands' : (highC ? 'Coarse Pearlite + Fe₃C Cementite' : 'Coarse Zebra-Striped Pearlite');
      return {
        austTemp: austTemp,
        phaseBadge: 'Annealed Equilibrium (25°C)',
        microName: micro,
        hardnessHRC: hrc,
        hardnessPct: clamp(hrc * 1.4, 15, 45),
        toughnessLabel: highC ? 'Moderate' : 'High',
        toughnessPct: highC ? 56 : 78,
        ductilityLabel: lowC ? 'Very High' : 'Good',
        ductilityPct: lowC ? 90 : (highC ? 48 : 68),
        useCase: lowC ? 'Car Body Panels & Bendable Wire' : 'Easy-to-Machine Steel Stock',
        explain: 'Slow furnace cooling through 727°C gives carbon plenty of time to diffuse into alternating layers of soft α-ferrite and hard Fe₃C cementite (Coarse Pearlite)—ideal for stamping or machining before final hardening.'
      };
    }
    if (path === 'normalize') {
      const hrc = Math.round(clamp(14 + c * 22, 15, 38));
      return {
        austTemp: austTemp,
        phaseBadge: 'Normalized Fine Pearlite (25°C)',
        microName: lowC ? 'Fine Ferrite + Fine Pearlite' : 'Fine Lamellar Pearlite',
        hardnessHRC: hrc,
        hardnessPct: clamp(hrc * 1.45, 22, 58),
        toughnessLabel: 'High',
        toughnessPct: 75,
        ductilityLabel: 'Moderate-Good',
        ductilityPct: lowC ? 78 : 56,
        useCase: lowC ? 'Structural I-Beams & Bridges' : 'Railroad Tracks & Heavy Gears',
        explain: 'Air cooling moves faster through 727°C, so carbon diffuses shorter distances—creating finer, tighter Pearlite layers with more phase boundaries to block dislocations for stronger, tougher steel.'
      };
    }
    if (path === 'quench') {
      const hrc = lowC ? Math.round(24 + c * 40) : Math.round(clamp(44 + c * 25, 48, 66));
      return {
        austTemp: austTemp,
        phaseBadge: 'As-Quenched BCT Martensite',
        microName: lowC ? 'Low-Carbon Lath Martensite' : 'Needle-Like BCT Martensite',
        hardnessHRC: hrc,
        hardnessPct: clamp(hrc * 1.45, 38, 98),
        toughnessLabel: lowC ? 'Moderate' : 'Very Low (Brittle!)',
        toughnessPct: lowC ? 45 : 14,
        ductilityLabel: lowC ? 'Low-Moderate' : 'Glass-Brittle',
        ductilityPct: lowC ? 36 : 8,
        useCase: lowC ? 'Modest Hardening (Needs >0.3% C for Full Quench)' : (highC ? 'Hardened Metal File / Bearing Race' : 'Too Brittle Yet — Temper Before Use!'),
        explain: lowC
          ? 'Even rapid quenching only raises hardness modestly below ~0.25% C because there aren’t enough trapped carbon atoms to strongly distort the iron lattice.'
          : 'Plunging hot austenite into water traps carbon before it can diffuse! Iron snaps into strained, needle-like BCT Martensite—incredibly hard (~' + hrc + ' HRC) so dislocations barely budge, but brittle like glass if dropped!'
      };
    }
    // Quench + Temper
    const hrc = lowC ? Math.round(22 + c * 32) : Math.round(clamp(38 + c * 22, 42, 59));
    return {
      austTemp: austTemp,
      phaseBadge: 'Tempered Martensite (25°C)',
      microName: 'Tempered Martensite (Fine Carbides)',
      hardnessHRC: hrc,
      hardnessPct: clamp(hrc * 1.45, 34, 86),
      toughnessLabel: 'Very High!',
      toughnessPct: 86,
      ductilityLabel: 'Balanced & Resilient',
      ductilityPct: 60,
      useCase: lowC ? 'Tough High-Strength Bolts' : (c < 0.60 ? 'Car Axles & Hammer Heads' : 'Chef’s Knife / Samurai Blade / Coil Spring'),
      explain: 'The blacksmith’s ultimate trick! Gently reheating quenched martensite (~300–450°C) lets trapped carbon precipitate as tiny nano-carbide specks inside relaxed iron—keeping high hardness (' + hrc + ' HRC) while restoring huge toughness!'
    };
  }

  function drawFeCDiagram(out) {
    const c = prepCanvas(document.getElementById('canvas-fec-diagram'), 440, 320);
    if (!c) return;
    const ctx = c.ctx, w = c.w, h = c.h;
    const pal = palette();
    const pad = { l: 52, r: 18, t: 20, b: 42 };
    const pw = w - pad.l - pad.r;
    const ph = h - pad.t - pad.b;

    ctx.fillStyle = pal.bg;
    ctx.fillRect(0, 0, w, h);

    const maxC = 2.25;
    const minT = 200, maxT = 1220;
    function toX(wt) { return pad.l + (wt / maxC) * pw; }
    function toY(tc) { return pad.t + ph * (1 - (tc - minT) / (maxT - minT)); }

    // Shade Austenite region subtly
    ctx.fillStyle = isDark() ? 'rgba(230, 155, 92, 0.14)' : 'rgba(220, 125, 45, 0.12)';
    ctx.beginPath();
    ctx.moveTo(toX(0), toY(912));
    ctx.lineTo(toX(0.77), toY(727));
    ctx.lineTo(toX(2.14), toY(1147));
    ctx.lineTo(toX(0), toY(1147));
    ctx.closePath();
    ctx.fill();

    // Critical phase lines
    ctx.strokeStyle = pal.axis;
    ctx.lineWidth = 2;
    // A1 line at 727 C
    ctx.beginPath(); ctx.moveTo(toX(0.02), toY(727)); ctx.lineTo(toX(2.14), toY(727)); ctx.stroke();
    // A3 line 0% 912 -> 0.77% 727
    ctx.beginPath(); ctx.moveTo(toX(0), toY(912)); ctx.lineTo(toX(0.77), toY(727)); ctx.stroke();
    // Acm line 0.77% 727 -> 2.14% 1147
    ctx.beginPath(); ctx.moveTo(toX(0.77), toY(727)); ctx.lineTo(toX(2.14), toY(1147)); ctx.stroke();
    // Steel limit vertical line at 2.14% C
    ctx.save();
    ctx.setLineDash([4, 4]);
    ctx.strokeStyle = pal.muted;
    ctx.beginPath(); ctx.moveTo(toX(2.14), toY(200)); ctx.lineTo(toX(2.14), toY(1180)); ctx.stroke();
    ctx.restore();

    // Axes
    ctx.strokeStyle = pal.text;
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.moveTo(pad.l, pad.t);
    ctx.lineTo(pad.l, h - pad.b);
    ctx.lineTo(w - pad.r, h - pad.b);
    ctx.stroke();

    // Region labels
    ctx.fillStyle = pal.text;
    ctx.font = '700 12px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('γ Austenite (FCC)', toX(0.78), toY(1020));
    ctx.fillStyle = pal.muted;
    ctx.font = '600 11px sans-serif';
    ctx.fillText('α + Pearlite', toX(0.38), toY(490));
    ctx.fillText('Pearlite + Fe₃C', toX(1.45), toY(490));
    ctx.fillText('α + γ', toX(0.24), toY(785));
    ctx.fillText('γ + Fe₃C', toX(1.70), toY(840));

    // Eutectoid dot
    ctx.fillStyle = pal.coral;
    ctx.beginPath(); ctx.arc(toX(0.77), toY(727), 4.5, 0, Math.PI * 2); ctx.fill();
    ctx.textAlign = 'left';
    ctx.fillText('Eutectoid 0.77%, 727°C', toX(0.81), toY(727) - 7);

    // Current Alloy vertical composition line + thermal path
    const cx = toX(heatState.carbon);
    const hotY = toY(out.austTemp);
    const coolY = toY(240);

    ctx.strokeStyle = heatState.heated ? pal.warm : pal.accent;
    ctx.lineWidth = 2.8;
    ctx.beginPath();
    ctx.moveTo(cx, coolY);
    ctx.lineTo(cx, hotY);
    ctx.stroke();

    // If tempered, draw small reheat loop to ~380°C
    if (!heatState.heated && heatState.path === 'temper') {
      ctx.strokeStyle = pal.coral;
      ctx.lineWidth = 2.2;
      ctx.beginPath();
      ctx.moveTo(cx, coolY);
      ctx.quadraticCurveTo(cx + 22, toY(400), cx + 10, coolY);
      ctx.stroke();
    }

    // Current state glowing marker
    const curY = heatState.heated ? hotY : coolY;
    drawSphere(ctx, cx, curY, 7, heatState.heated ? '#ff7b29' : pal.accent, '#ffffff');

    // Axis captions
    ctx.fillStyle = pal.muted;
    ctx.font = '600 10.5px sans-serif';
    ctx.textAlign = 'right';
    [300, 727, 912, 1147].forEach(function (tv) {
      ctx.fillText(tv + '°', pad.l - 6, toY(tv) + 4);
    });
    ctx.textAlign = 'center';
    [0, 0.77, 1.4, 2.14].forEach(function (cv) {
      ctx.fillText(cv + '%', toX(cv), h - pad.b + 14);
    });
    ctx.fillText(
      w < 390
        ? 'Carbon (wt% C) — Steel ≤ 2.14%'
        : 'Carbon (wt% C) — Steel ≤ 2.14% • Eutectic 4.3% • Fe₃C 6.7%',
      pad.l + pw / 2,
      h - 8
    );
  }

  function drawMicrostructure() {
    const c = prepCanvas(document.getElementById('canvas-microstructure'), 440, 320);
    if (!c) return;
    const ctx = c.ctx, w = c.w, h = c.h;
    const pal = palette();
    const cx = w / 2, cy = h / 2;
    const rad = Math.min(w, h) * 0.44;

    ctx.fillStyle = pal.bg;
    ctx.fillRect(0, 0, w, h);

    // Circular microscope viewport clip
    ctx.save();
    ctx.beginPath();
    ctx.arc(cx, cy, rad, 0, Math.PI * 2);
    ctx.clip();

    if (heatState.heated) {
      // Glowing polygonal FCC austenite grains
      ctx.fillStyle = '#d46024';
      ctx.fillRect(cx - rad, cy - rad, rad * 2, rad * 2);
      heatState.grainSeed.forEach(function (g, i) {
        const gx = cx - rad + g.x * rad * 2;
        const gy = cy - rad + g.y * rad * 2;
        const gr = 32 + (i % 4) * 9;
        ctx.beginPath();
        for (let k = 0; k < 6; k++) {
          const a = g.angle + (k * Math.PI) / 3;
          const px = gx + Math.cos(a) * gr;
          const py = gy + Math.sin(a) * gr;
          if (k === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
        }
        ctx.closePath();
        ctx.fillStyle = i % 2 ? '#e37732' : '#cf5c20';
        ctx.fill();
        ctx.strokeStyle = '#ffbe73';
        ctx.lineWidth = 1.6;
        ctx.stroke();
      });
    } else if (heatState.path === 'quench') {
      // Crisp criss-crossing needle-like Martensite laths
      ctx.fillStyle = isDark() ? '#283340' : '#d8dde3';
      ctx.fillRect(cx - rad, cy - rad, rad * 2, rad * 2);
      const needleCount = Math.round(45 + heatState.carbon * 55);
      for (let i = 0; i < needleCount; i++) {
        const nx = cx - rad + ((i * 67 + 13) % 100) / 100 * rad * 2;
        const ny = cy - rad + ((i * 39 + 29) % 100) / 100 * rad * 2;
        const ang = ((i * 53) % 180) * Math.PI / 180;
        const len = 18 + (i % 5) * 8;
        ctx.strokeStyle = i % 3 === 0 ? '#2b3948' : (i % 3 === 1 ? '#5c6b7c' : '#8e9bab');
        ctx.lineWidth = i % 2 ? 2.4 : 1.5;
        ctx.beginPath();
        ctx.moveTo(nx - Math.cos(ang) * len, ny - Math.sin(ang) * len);
        ctx.lineTo(nx + Math.cos(ang) * len, ny + Math.sin(ang) * len);
        ctx.stroke();
      }
    } else if (heatState.path === 'temper') {
      // Tempered Martensite: softer slate background with fine dispersed dark nano-carbide dots
      ctx.fillStyle = isDark() ? '#344150' : '#cbd3dc';
      ctx.fillRect(cx - rad, cy - rad, rad * 2, rad * 2);
      // Faint relaxed laths
      for (let i = 0; i < 36; i++) {
        const nx = cx - rad + ((i * 61 + 17) % 100) / 100 * rad * 2;
        const ny = cy - rad + ((i * 43 + 11) % 100) / 100 * rad * 2;
        const ang = ((i * 47) % 180) * Math.PI / 180;
        ctx.strokeStyle = 'rgba(70, 86, 102, 0.35)';
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.moveTo(nx - Math.cos(ang) * 20, ny - Math.sin(ang) * 20);
        ctx.lineTo(nx + Math.cos(ang) * 20, ny + Math.sin(ang) * 20);
        ctx.stroke();
      }
      // Dispersed fine carbide spheres
      const dotCount = Math.round(70 + heatState.carbon * 90);
      ctx.fillStyle = isDark() ? '#0e1318' : '#26313d';
      for (let i = 0; i < dotCount; i++) {
        const dx = cx - rad + ((i * 79 + 7) % 100) / 100 * rad * 2;
        const dy = cy - rad + ((i * 53 + 23) % 100) / 100 * rad * 2;
        ctx.beginPath();
        ctx.arc(dx, dy, 1.8 + (i % 2) * 0.8, 0, Math.PI * 2);
        ctx.fill();
      }
    } else {
      // Anneal (coarse pearlite) or Normalize (fine pearlite) + proeutectoid ferrite if low C
      const pearliteFrac = clamp(heatState.carbon / 0.77, 0.15, 1.0);
      const stripeGap = heatState.path === 'normalize' ? 4.2 : 7.8;
      ctx.fillStyle = isDark() ? '#3a4654' : '#e8e4da';
      ctx.fillRect(cx - rad, cy - rad, rad * 2, rad * 2);

      heatState.grainSeed.forEach(function (g, i) {
        const gx = cx - rad + g.x * rad * 2;
        const gy = cy - rad + g.y * rad * 2;
        const gr = 34 + (i % 3) * 10;
        const isPearlite = ((i * 17) % 100) / 100 < pearliteFrac;

        ctx.save();
        ctx.beginPath();
        for (let k = 0; k < 6; k++) {
          const a = g.angle + (k * Math.PI) / 3;
          const px = gx + Math.cos(a) * gr;
          const py = gy + Math.sin(a) * gr;
          if (k === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
        }
        ctx.closePath();
        ctx.fillStyle = isPearlite ? (isDark() ? '#465464' : '#dedbd2') : (isDark() ? '#63758a' : '#f7f5f0');
        ctx.fill();

        if (isPearlite) {
          ctx.clip();
          ctx.translate(gx, gy);
          ctx.rotate(g.angle);
          ctx.strokeStyle = isDark() ? '#1b232c' : '#3d4a58';
          ctx.lineWidth = heatState.path === 'normalize' ? 1.4 : 2.3;
          for (let s = -gr; s <= gr; s += stripeGap) {
            ctx.beginPath(); ctx.moveTo(-gr, s); ctx.lineTo(gr, s); ctx.stroke();
          }
        }
        ctx.restore();

        // Grain boundary
        ctx.beginPath();
        for (let k = 0; k < 6; k++) {
          const a = g.angle + (k * Math.PI) / 3;
          const px = gx + Math.cos(a) * gr;
          const py = gy + Math.sin(a) * gr;
          if (k === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
        }
        ctx.closePath();
        ctx.strokeStyle = heatState.carbon > 0.85 ? pal.coral : pal.axis;
        ctx.lineWidth = heatState.carbon > 0.85 ? 2.2 : 1.1;
        ctx.stroke();
      });
    }
    ctx.restore();

    // Microscope ring frame & scale bar
    ctx.strokeStyle = pal.axis;
    ctx.lineWidth = 3;
    ctx.beginPath(); ctx.arc(cx, cy, rad, 0, Math.PI * 2); ctx.stroke();

    ctx.fillStyle = pal.muted;
    ctx.font = '600 11px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('Simulated 500× Optical Micrograph (Scale: 20 μm)', cx, h - 10);
  }

  function updateHeatLab() {
    const out = computeHeatOutcome();
    const set = function (id, txt) { const el = document.getElementById(id); if (el) el.textContent = txt; };
    const setW = function (id, pct) { const el = document.getElementById(id); if (el) el.style.width = pct + '%'; };

    set('heat-carbon-val', heatState.carbon.toFixed(2) + ' wt% C');
    set('heat-phase-badge', out.phaseBadge);
    set('heat-micro-name', out.microName);
    set('heat-hardness-val', '~' + out.hardnessHRC + ' HRC');
    set('heat-toughness-val', out.toughnessLabel);
    set('heat-ductility-val', out.ductilityLabel);
    set('heat-use-val', out.useCase);
    set('heat-explain-text', out.explain);
    setW('heat-hardness-bar', out.hardnessPct);
    setW('heat-toughness-bar', out.toughnessPct);
    setW('heat-ductility-bar', out.ductilityPct);

    drawFeCDiagram(out);
    drawMicrostructure();
  }

  /* ========================================================================
     LAB 5: BAND GAP, COLOR & SEMICONDUCTOR STUDIO
     ======================================================================== */
  const bgState = {
    eg: 1.12,
    tempK: 300,
    doping: 'intrinsic',
    t: 0
  };

  const PHOTONS = [
    { name: 'Red', nm: 660, eV: 1.88, hex: '#e0473c' },
    { name: 'Orange', nm: 605, eV: 2.05, hex: '#e8832a' },
    { name: 'Yellow', nm: 575, eV: 2.16, hex: '#e2bc28' },
    { name: 'Green', nm: 525, eV: 2.36, hex: '#3ca35c' },
    { name: 'Blue', nm: 465, eV: 2.67, hex: '#3578d4' },
    { name: 'Violet', nm: 405, eV: 3.06, hex: '#7a49b8' }
  ];

  function analyzeBandGap() {
    const eg = bgState.eg;
    const T = bgState.tempK;
    const isMetal = eg < 0.08;
    const isInsulator = eg > 3.5;

    let cls = 'Semiconductor';
    if (isMetal) cls = 'Metal (Conductor)';
    else if (isInsulator) cls = 'Wide-Gap Insulator';

    // Cutoff wavelength lambda = 1240 / Eg
    let lambdaText = 'All wavelengths (Free e⁻)';
    if (!isMetal) {
      const nm = Math.round(1240 / eg);
      const band = nm > 700 ? 'Infrared' : (nm < 380 ? 'Ultraviolet' : 'Visible');
      lambdaText = nm + ' nm (' + band + ')';
    }

    // Optical appearance from exact band-edge physics
    let colorName = 'Opaque Dark Silvery-Gray';
    let swatchStyle = 'linear-gradient(135deg, #4b5563, #1f2937)';
    let optExplain = '';

    if (isMetal) {
      colorName = 'Shiny Silvery-Metallic (Opaque)';
      swatchStyle = 'linear-gradient(135deg, #e5e9ef 0%, #96a3b3 48%, #d7dfe8 100%)';
      optExplain = 'Zero band gap (overlapping bands)! Free electrons absorb and immediately re-emit all visible photons, creating metallic shine. Heating vibrates atoms harder (more phonons), scattering electrons so conductivity DECREASES!';
    } else if (eg < 1.78) {
      colorName = 'Opaque Dark Silvery-Gray (like Silicon)';
      swatchStyle = 'linear-gradient(135deg, #525d6b, #232a34)';
      optExplain = 'Because Eg (' + eg.toFixed(2) + ' eV) is smaller than even red light (~1.8 eV), ALL visible photons get absorbed—making Silicon dark and opaque. Heating excites more electrons across Eg so intrinsic conductivity INCREASES!';
    } else if (eg < 2.04) {
      colorName = 'Deep Red (like Cu₂O / Cinnabar)';
      swatchStyle = 'linear-gradient(135deg, #c93b2b, #871f14)';
      optExplain = 'Only the lowest-energy RED photons (< ' + eg.toFixed(2) + ' eV) sneak through unabsorbed while orange through violet photons are absorbed—giving a rich red color!';
    } else if (eg < 2.26) {
      colorName = 'Vivid Red-Orange (like GaP / CdSSe Pigment)';
      swatchStyle = 'linear-gradient(135deg, #e86a24, #b54512)';
      optExplain = 'High-energy green, blue, and violet photons are absorbed across the ' + eg.toFixed(2) + ' eV gap, while red and orange photons pass through or reflect—making the crystal vivid orange!';
    } else if (eg < 2.58) {
      colorName = 'Bright Yellow (like CdS, 2.42 eV)';
      swatchStyle = 'linear-gradient(135deg, #f2cf3d, #cf9f17)';
      optExplain = 'Blue and violet photons (> ' + eg.toFixed(2) + ' eV) are absorbed, leaving red + orange + yellow + green light—which your eye perceives as bright golden yellow!';
    } else if (eg <= 3.10) {
      colorName = 'Pale Lemon / Cream Tint';
      swatchStyle = 'linear-gradient(135deg, #f7efc2, #e5d996)';
      optExplain = 'Only the highest-energy violet photons are clipped off by the ' + eg.toFixed(2) + ' eV gap, leaving almost all white light with a gentle pale-yellow tint.';
    } else {
      colorName = 'Colorless & Transparent (like Diamond / Quartz)';
      swatchStyle = 'repeating-conic-gradient(#d8dee6 0% 25%, #ffffff 0% 50%) 50% / 14px 14px';
      optExplain = 'No visible photon (1.8–3.1 eV) has enough energy to leap across Eg = ' + eg.toFixed(2) + ' eV! All visible colors sail straight through untouched, making diamond (5.5 eV) and quartz glass crystal-clear and electrically insulating.';
    }

    // Electrical conductivity readout including doping & temperature
    let condText = 'Ultra-High';
    let tempEffect = isMetal ? 'Conductivity Decreases ↓ (Phonons)' : 'Conductivity Increases ↑ (More Carriers)';
    if (isMetal) {
      condText = T > 420 ? 'High (Slightly Lowered by Heat)' : (T < 200 ? 'Very High (Cold, Low Scattering)' : 'Very High (Free Electron Sea)');
    } else if (isInsulator) {
      condText = 'Near Zero (Electrical Insulator)';
      tempEffect = 'Remains Insulating (Gap Too Wide)';
    } else if (bgState.doping === 'ntype') {
      condText = 'High n-type (Extra Phosphorus e⁻)';
    } else if (bgState.doping === 'ptype') {
      condText = 'High p-type (Extra Boron Holes h⁺)';
    } else {
      condText = T >= 450 ? 'Rising (Thermal Excitation!)' : (T <= 180 ? 'Very Low (Frozen Carriers)' : 'Moderate Intrinsic');
    }

    return {
      isMetal: isMetal,
      isInsulator: isInsulator,
      cls: cls,
      lambdaText: lambdaText,
      colorName: colorName,
      swatchStyle: swatchStyle,
      condText: condText,
      tempEffect: tempEffect,
      optExplain: optExplain
    };
  }

  function drawBandDiagram(info) {
    const c = prepCanvas(document.getElementById('canvas-bandgap-bands'), 440, 320);
    if (!c) return;
    const ctx = c.ctx, w = c.w, h = c.h;
    const pal = palette();
    ctx.fillStyle = pal.bg;
    ctx.fillRect(0, 0, w, h);

    const bx = 42, bw = w - 84;
    const maxGapPx = h * 0.44;
    const gapPx = info.isMetal ? 0 : clamp((bgState.eg / 6.5) * maxGapPx, 16, maxGapPx);
    const midY = h * 0.50;
    const cbBottom = midY - gapPx / 2;
    const vbTop = midY + gapPx / 2;
    const cbTop = 22;
    const vbBottom = h - 28;

    // Conduction Band box
    ctx.fillStyle = isDark() ? 'rgba(84, 188, 203, 0.16)' : 'rgba(27, 107, 120, 0.12)';
    ctx.strokeStyle = pal.accent;
    ctx.lineWidth = 1.6;
    ctx.fillRect(bx, cbTop, bw, Math.max(26, cbBottom - cbTop));
    ctx.strokeRect(bx, cbTop, bw, Math.max(26, cbBottom - cbTop));

    // Valence Band box
    ctx.fillStyle = isDark() ? 'rgba(185, 147, 223, 0.22)' : 'rgba(107, 73, 140, 0.16)';
    ctx.strokeStyle = pal.purple;
    ctx.fillRect(bx, vbTop, bw, Math.max(26, vbBottom - vbTop));
    ctx.strokeRect(bx, vbTop, bw, Math.max(26, vbBottom - vbTop));

    // Band Labels
    ctx.fillStyle = pal.text;
    ctx.font = '700 12px sans-serif';
    ctx.textAlign = 'left';
    ctx.fillText('Conduction Band (Free Track)', bx + 10, cbTop + 17);
    ctx.fillText('Valence Band (Bound Electrons)', bx + 10, vbBottom - 10);

    // Band Gap Arrow & Label
    if (info.isMetal) {
      ctx.fillStyle = pal.warm;
      ctx.textAlign = 'center';
      ctx.fillText('Bands Overlap — Eg = 0 eV (Free Electron Sea!)', w / 2, midY + 4);
    } else {
      ctx.strokeStyle = pal.coral;
      ctx.lineWidth = 2;
      const ax = w - 26;
      ctx.beginPath(); ctx.moveTo(ax, cbBottom + 2); ctx.lineTo(ax, vbTop - 2); ctx.stroke();
      ctx.fillStyle = pal.coral;
      ctx.font = '700 11px sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('Eg = ' + bgState.eg.toFixed(2) + ' eV', w / 2, midY + 4);
    }

    // Doping level dashed lines in semiconductor mode
    const dopingActive = !info.isMetal && !info.isInsulator;
    if (dopingActive && bgState.doping === 'ntype') {
      const dy = cbBottom + Math.min(14, gapPx * 0.28);
      ctx.save(); ctx.setLineDash([5, 4]); ctx.strokeStyle = pal.accent;
      ctx.beginPath(); ctx.moveTo(bx + 12, dy); ctx.lineTo(bx + bw - 12, dy); ctx.stroke();
      ctx.restore();
      ctx.fillStyle = pal.accent; ctx.font = '600 10px sans-serif'; ctx.textAlign = 'left';
      ctx.fillText('Donor level (P)', bx + 12, dy - 3);
    } else if (dopingActive && bgState.doping === 'ptype') {
      const ay = vbTop - Math.min(12, gapPx * 0.28);
      ctx.save(); ctx.setLineDash([5, 4]); ctx.strokeStyle = pal.coral;
      ctx.beginPath(); ctx.moveTo(bx + 12, ay); ctx.lineTo(bx + bw - 12, ay); ctx.stroke();
      ctx.restore();
      ctx.fillStyle = pal.coral; ctx.font = '600 10px sans-serif'; ctx.textAlign = 'left';
      ctx.fillText('Acceptor level (B)', bx + 12, ay - 3);
    }

    // Animated electrons & holes
    const t = bgState.t;
    const thermalBoost = clamp((bgState.tempK - 100) / 500, 0, 1);
    const jitterAmp = thermalBoost * 4.5;

    let nElectrons = 0;
    let nHoles = 0;
    if (info.isMetal) {
      nElectrons = 14;
    } else if (info.isInsulator) {
      nElectrons = 0;
    } else {
      const thermalPairs = Math.round(clamp((1.8 / Math.max(0.5, bgState.eg)) * (0.5 + thermalBoost * 3.5), 1, 5));
      nElectrons = thermalPairs + (bgState.doping === 'ntype' ? 7 : 0);
      nHoles = thermalPairs + (bgState.doping === 'ptype' ? 7 : 0);
    }

    // Electrons in Conduction Band
    const speedFactor = info.isMetal ? (1.4 - thermalBoost * 0.7) : 1.0;
    for (let i = 0; i < nElectrons; i++) {
      const ex = bx + 16 + ((i * 53 + t * 44 * speedFactor) % (bw - 32));
      const ey = cbBottom - 12 - (i % 3) * 11 + Math.sin(t * 7 + i) * jitterAmp;
      ctx.beginPath(); ctx.arc(ex, clamp(ey, cbTop + 22, cbBottom - 7), 5.5, 0, Math.PI * 2);
      ctx.fillStyle = pal.accent; ctx.fill();
      ctx.fillStyle = '#ffffff'; ctx.font = '700 9px sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.fillText('-', ex, clamp(ey, cbTop + 22, cbBottom - 7));
    }

    // Holes in Valence Band (moving opposite direction!)
    for (let i = 0; i < nHoles; i++) {
      const hx = bx + bw - 16 - ((i * 61 + t * 30) % (bw - 32));
      const hy = vbTop + 14 + (i % 3) * 12 + Math.cos(t * 6 + i) * jitterAmp * 0.7;
      ctx.beginPath(); ctx.arc(hx, clamp(hy, vbTop + 10, vbBottom - 22), 6, 0, Math.PI * 2);
      ctx.strokeStyle = pal.coral; ctx.lineWidth = 2.2; ctx.stroke();
      ctx.fillStyle = pal.coral; ctx.font = '700 9px sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.fillText('+', hx, clamp(hy, vbTop + 10, vbBottom - 22));
    }
    ctx.textBaseline = 'alphabetic';
  }

  function drawBandPhotons(info) {
    const c = prepCanvas(document.getElementById('canvas-bandgap-photons'), 440, 320);
    if (!c) return;
    const ctx = c.ctx, w = c.w, h = c.h;
    const pal = palette();
    ctx.fillStyle = pal.bg;
    ctx.fillRect(0, 0, w, h);

    const slabX = w * 0.46;
    const slabW = w * 0.16;
    const slabTop = 26;
    const slabH = h - 56;

    // Draw crystal slab
    ctx.fillStyle = info.isMetal
      ? (isDark() ? '#687687' : '#aeb9c7')
      : (bgState.eg > 3.1
        ? (isDark() ? 'rgba(180, 220, 240, 0.16)' : 'rgba(130, 195, 225, 0.22)')
        : (isDark() ? '#2c3745' : '#dad5ca'));
    ctx.strokeStyle = pal.axis;
    ctx.lineWidth = 2;
    ctx.fillRect(slabX, slabTop, slabW, slabH);
    ctx.strokeRect(slabX, slabTop, slabW, slabH);

    ctx.fillStyle = pal.text;
    ctx.font = '700 11px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('Sample', slabX + slabW / 2, slabTop - 8);

    // 6 Colored Photon Waves
    const t = bgState.t;
    PHOTONS.forEach(function (ph, i) {
      const y = slabTop + 26 + i * ((slabH - 52) / (PHOTONS.length - 1));
      const absorbed = info.isMetal || ph.eV >= bgState.eg;
      const endX = absorbed ? (slabX + slabW * 0.42) : (w - 22);

      // Wave path
      ctx.strokeStyle = ph.hex;
      ctx.lineWidth = 2.6;
      ctx.beginPath();
      const freq = 0.08 + i * 0.018;
      for (let x = 22; x <= endX; x += 3) {
        const wy = y + Math.sin(x * freq - t * 6.5) * 6;
        if (x === 22) ctx.moveTo(x, wy); else ctx.lineTo(x, wy);
      }
      ctx.stroke();

      // Label energy on left
      ctx.fillStyle = pal.muted;
      ctx.font = '600 10px sans-serif';
      ctx.textAlign = 'left';
      ctx.fillText(ph.eV.toFixed(1) + ' eV', 22, y - 10);

      if (absorbed) {
        // Absorption burst spark inside slab
        const pulse = 5 + Math.sin(t * 7 + i) * 2.5;
        ctx.beginPath(); ctx.arc(endX, y, pulse, 0, Math.PI * 2);
        ctx.fillStyle = ph.hex; ctx.globalAlpha = 0.35; ctx.fill(); ctx.globalAlpha = 1;
        ctx.fillStyle = pal.muted;
        ctx.font = '600 10px sans-serif';
        ctx.textAlign = 'left';
        ctx.fillText(info.isMetal ? 'Reflected' : 'Absorbed', slabX + slabW + 8, y + 3);
      } else {
        // Transmitted arrow tip on right
        ctx.fillStyle = ph.hex;
        ctx.beginPath();
        ctx.moveTo(endX + 6, y);
        ctx.lineTo(endX - 3, y - 5);
        ctx.lineTo(endX - 3, y + 5);
        ctx.closePath();
        ctx.fill();
      }
    });

    ctx.fillStyle = pal.muted;
    ctx.font = '600 11px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('Photons with E ≥ Eg get absorbed; lower-energy light passes through!', w / 2, h - 10);
  }

  function updateBandGapLab() {
    const info = analyzeBandGap();
    const set = function (id, txt) { const el = document.getElementById(id); if (el) el.textContent = txt; };
    set('bg-eg-val', bgState.eg.toFixed(2) + ' eV');
    set('bg-temp-val', bgState.tempK + ' K' + (bgState.tempK === 300 ? ' (Room)' : (bgState.tempK < 220 ? ' (Cold)' : (bgState.tempK > 420 ? ' (Hot)' : ''))));
    set('bg-class-badge', info.cls);
    set('bg-color-name', info.colorName);
    set('bg-lambda-val', info.lambdaText);
    set('bg-cond-val', info.condText);
    set('bg-temp-effect-val', info.tempEffect);
    set('bg-explain-text', info.optExplain);
    const sw = document.getElementById('bg-swatch');
    if (sw) sw.style.background = info.swatchStyle;
    drawBandDiagram(info);
    drawBandPhotons(info);
  }

  /* ========================================================================
     LAB 6: ASHBY ENGINEERING SELECTOR & MISSION CHALLENGE
     ======================================================================== */
  const ASHBY_FAMILIES = [
    { id: 'metals', name: 'Metals & Alloys', color: '#3b6ea5', fill: 'rgba(59, 110, 165, 0.17)' },
    { id: 'ceramics', name: 'Ceramics & Glasses', color: '#b85d3b', fill: 'rgba(184, 93, 59, 0.17)' },
    { id: 'polymers', name: 'Polymers & Elastomers', color: '#8a55a3', fill: 'rgba(138, 85, 163, 0.17)' },
    { id: 'composites', name: 'Composites', color: '#1b7a78', fill: 'rgba(27, 122, 120, 0.22)' },
    { id: 'foams', name: 'Foams', color: '#c48f29', fill: 'rgba(196, 143, 41, 0.20)' },
    { id: 'natural', name: 'Natural Materials', color: '#2e7d52', fill: 'rgba(46, 125, 82, 0.18)' }
  ];

  const ASHBY_MATERIALS = [
    { id: 'cfrp', name: 'Carbon Fiber Composite (CFRP)', family: 'composites', rho: 1550, E: 140, sigma: 1200, maxT: 180, cost: 'High', desc: 'Ultra-lightweight carbon fibers in epoxy resin—unbeatable specific stiffness (E¹/²/ρ) for racing bikes, aircraft, and rockets.' },
    { id: 'gfrp', name: 'Fiberglass (GFRP)', family: 'composites', rho: 1900, E: 26, sigma: 400, maxT: 150, cost: 'Low-Med', desc: 'Glass fibers in polymer matrix—tough, corrosion-proof, affordable choice for boat hulls, surfboards, and wind blades.' },
    { id: 'al6061', name: 'Aluminum 6061-T6', family: 'metals', rho: 2700, E: 69, sigma: 276, maxT: 200, cost: 'Low-Med', desc: 'Lightweight, precipitation-hardened metal—great strength-to-weight and 95% energy savings when recycled!' },
    { id: 'ti64', name: 'Titanium Alloy (Ti-6Al-4V)', family: 'metals', rho: 4430, E: 114, sigma: 880, maxT: 450, cost: 'High', desc: 'Biocompatible, corrosion-proof (passive TiO₂ skin), high fatigue strength, and modulus closer to bone than steel!' },
    { id: 'steel', name: 'Mild Structural Steel', family: 'metals', rho: 7850, E: 200, sigma: 250, maxT: 500, cost: 'Very Low', desc: 'Backbone of bridges, cars, and buildings—stiff, tough, weldable, and extraordinarily cheap per ton.' },
    { id: 'inconel', name: 'Nickel Superalloy (Inconel)', family: 'metals', rho: 8200, E: 205, sigma: 1050, maxT: 1150, cost: 'Very High', desc: 'Single-crystal jet-engine champion—resists high-temperature creep and oxidation even glowing red-hot above 1,100°C!' },
    { id: 'copper', name: 'Copper', family: 'metals', rho: 8960, E: 117, sigma: 220, maxT: 300, cost: 'Medium', desc: 'Champion electrical and thermal conductor thanks to its dense, free-flowing metallic electron sea.' },
    { id: 'alumina', name: 'Alumina Ceramic (Al₂O₃)', family: 'ceramics', rho: 3900, E: 370, sigma: 300, maxT: 1500, cost: 'Medium', desc: 'Ultra-stiff, super-hard, wear-resistant engineering ceramic—used in spark plugs, armor plates, and furnace tubes.' },
    { id: 'glass', name: 'Laminated Safety Glass', family: 'ceramics', rho: 2500, E: 70, sigma: 65, maxT: 120, cost: 'Low', desc: 'Transparent, scratch-hard soda-lime glass bonded to a tough PVB polymer film so shards stay safely glued on impact!' },
    { id: 'pet', name: 'PET Polymer', family: 'polymers', rho: 1380, E: 3.0, sigma: 55, maxT: 70, cost: 'Very Low', desc: 'Clear, lightweight, gas-tight, recyclable thermoplastic—blow-molded for pennies into soda & water bottles.' },
    { id: 'hdpe', name: 'Polyethylene (HDPE)', family: 'polymers', rho: 960, E: 1.1, sigma: 28, maxT: 80, cost: 'Very Low', desc: 'Tough, waxy, chemically inert plastic used in milk jugs, cutting boards, and water pipes.' },
    { id: 'rubber', name: 'Natural Rubber', family: 'polymers', rho: 930, E: 0.005, sigma: 25, maxT: 85, cost: 'Low', desc: 'Elastomer with entropic snap-back stretching up to 500%—ideal for tires, seals, and shock absorbers.' },
    { id: 'foam', name: 'Rigid Polymer Foam', family: 'foams', rho: 150, E: 0.04, sigma: 2.5, maxT: 80, cost: 'Very Low', desc: 'Mostly trapped air bubbles! Feather-light thermal insulator and impact cushion for bike helmets and packaging.' },
    { id: 'wood', name: 'Spruce Wood (Along Grain)', family: 'natural', rho: 450, E: 11, sigma: 60, maxT: 100, cost: 'Very Low', desc: 'Nature’s cellular composite—remarkably high E¹/²/ρ beam efficiency, used in guitars, historic aircraft, and timber.' },
    { id: 'silk', name: 'Spider Silk', family: 'natural', rho: 1300, E: 10, sigma: 1100, maxT: 150, cost: 'Rare', desc: 'Lightweight natural protein fiber combining giant tensile strength with extraordinary impact toughness.' }
  ];

  const ASHBY_MISSIONS = [
    {
      id: 'bike',
      short: '1. Racing Bike',
      title: 'Lightest Stiff Racing Bike Frame',
      brief: 'Design a Tour-de-France bicycle frame that resists pedaling flex while weighing as little as possible. Hint: toggle the Beam guide line (E¹/²/ρ) and look toward the top-left!',
      best: 'cfrp',
      good: ['al6061', 'ti64'],
      winMsg: 'Bullseye! Carbon Fiber Composite (CFRP) wins the E¹/²/ρ beam index hands down—super stiff (140 GPa) at just 1,550 kg/m³, shaving kilograms off a racing bike!',
      goodMsg: 'Solid real-world runner-up! Aluminum 6061 and Titanium both make great bikes, but check the E¹/²/ρ beam line—one composite sits even higher and farther left for the absolute lightest stiff frame!'
    },
    {
      id: 'windshield',
      short: '2. Windshield',
      title: 'Safe Car Windshield',
      brief: 'Must stay crystal-clear for years against wiper scratches and highway pebbles—and NEVER explode into flying daggers during a crash!',
      best: 'glass',
      good: ['pet'],
      winMsg: 'Spot on! Laminated Safety Glass combines hard, transparent silica glass (wide band gap!) with an inner PVB polymer layer that catches cracks and holds fragments safely together.',
      goodMsg: 'Close thinking on transparency and safety, but PET scratches way too easily under windshield wipers and clouds in sunlight. Look for a transparent ceramic-polymer laminate!'
    },
    {
      id: 'turbine',
      short: '3. Jet Blade',
      title: 'Jet Engine Turbine Blade at 1,100°C',
      brief: 'Spinning at 10,000 RPM inside burning jet exhaust at 1,100°C! Needs extreme high-temperature strength, creep resistance, and toughness so it never shatters.',
      best: 'inconel',
      good: ['alumina', 'ti64'],
      winMsg: 'Mission accomplished! Single-crystal Nickel Superalloys (Inconel) keep huge strength and resist creep above 1,100°C where aluminum melts (660°C) and composites burn!',
      goodMsg: 'Good instinct checking high-temp materials—Alumina survives the heat but is too brittle for spinning blades, and Titanium tops out near ~450–600°C. Look in Metals for a true 1,100°C superalloy!'
    },
    {
      id: 'bottle',
      short: '4. Soda Bottle',
      title: 'Ultra-Cheap Recyclable Soda Bottle',
      brief: 'Must cost pennies, weigh almost nothing, hold fizzy CO₂ pressure safely if dropped, stay clear, and melt easily for recycling.',
      best: 'pet',
      good: ['hdpe', 'glass'],
      winMsg: 'Nailed it! PET thermoplastic is feather-light, clear, shatter-proof, cheap to blow-mold by the billion, blocks CO₂ escape, and recycles smoothly!',
      goodMsg: 'Reasonable alternative—HDPE works for milk jugs (though cloudy and lets CO₂ leak faster) and glass is heavier & breakable. Pick the ultra-cheap clear fizz-holding polymer!'
    },
    {
      id: 'hip',
      short: '5. Hip Implant',
      title: 'Biocompatible Artificial Hip Joint',
      brief: 'Must live inside warm, salty human body fluid for 20+ years without corroding, survive millions of walking fatigue cycles, and avoid being way stiffer than natural bone.',
      best: 'ti64',
      good: ['steel', 'alumina'],
      winMsg: 'Outstanding! Titanium Alloy (Ti-6Al-4V) grows a self-healing biocompatible TiO₂ passive skin, resists fatigue, and has lower stiffness (114 GPa) than steel—protecting surrounding bone!',
      goodMsg: 'Interesting choice—Alumina is used in hip ball heads (for wear) and special stainless steels are sometimes used, but one lightweight passive metal alloy is the gold standard for hip stems!'
    }
  ];

  const ashbyState = {
    axis: 'modulus', // modulus | strength
    slope: 'beam', // none | linear | beam | panel
    selectedId: 'cfrp',
    hoverId: null,
    activeMissionIdx: 0,
    dotCoords: []
  };

  function getAshbyBounds() {
    return {
      minRho: 100,
      maxRho: 20000,
      minY: ashbyState.axis === 'modulus' ? 0.002 : 1,
      maxY: ashbyState.axis === 'modulus' ? 1000 : 3000
    };
  }

  function drawAshbyChart() {
    const c = prepCanvas(document.getElementById('canvas-ashby-chart'), 560, 420);
    if (!c) return;
    const ctx = c.ctx, w = c.w, h = c.h;
    const pal = palette();
    const pad = { l: 58, r: 20, t: 20, b: 44 };
    const pw = w - pad.l - pad.r;
    const ph = h - pad.t - pad.b;

    ctx.fillStyle = pal.bg;
    ctx.fillRect(0, 0, w, h);

    const b = getAshbyBounds();
    const logMinX = Math.log10(b.minRho), logMaxX = Math.log10(b.maxRho);
    const logMinY = Math.log10(b.minY), logMaxY = Math.log10(b.maxY);

    function toX(rho) {
      return pad.l + ((Math.log10(rho) - logMinX) / (logMaxX - logMinX)) * pw;
    }
    function toY(val) {
      return pad.t + ph * (1 - (Math.log10(val) - logMinY) / (logMaxY - logMinY));
    }

    // Log grid lines
    ctx.strokeStyle = pal.grid;
    ctx.lineWidth = 1;
    [100, 300, 1000, 3000, 10000].forEach(function (rv) {
      const x = toX(rv);
      ctx.beginPath(); ctx.moveTo(x, pad.t); ctx.lineTo(x, h - pad.b); ctx.stroke();
    });
    const yTicks = ashbyState.axis === 'modulus'
      ? [0.01, 0.1, 1, 10, 100, 1000]
      : [1, 10, 100, 1000];
    yTicks.forEach(function (yv) {
      const y = toY(yv);
      ctx.beginPath(); ctx.moveTo(pad.l, y); ctx.lineTo(w - pad.r, y); ctx.stroke();
    });

    // Guide Slope Lines (straight lines in log-log space!)
    if (ashbyState.slope !== 'none') {
      let slope = 1;
      let label = ashbyState.axis === 'modulus' ? 'E / ρ (Slope 1)' : 'σ / ρ (Slope 1)';
      if (ashbyState.slope === 'beam') {
        slope = ashbyState.axis === 'modulus' ? 2 : 1.5;
        label = ashbyState.axis === 'modulus' ? 'E¹/² / ρ (Slope 2 — Light Stiff Beam)' : 'σ²/³ / ρ (Slope 1.5 — Light Strong Beam)';
      } else if (ashbyState.slope === 'panel') {
        slope = ashbyState.axis === 'modulus' ? 3 : 2;
        label = ashbyState.axis === 'modulus' ? 'E¹/³ / ρ (Slope 3 — Light Stiff Panel)' : 'σ¹/² / ρ (Slope 2 — Light Strong Panel)';
      }

      ctx.save();
      ctx.beginPath();
      ctx.rect(pad.l, pad.t, pw, ph);
      ctx.clip();
      ctx.setLineDash([6, 5]);
      ctx.strokeStyle = pal.accent;
      ctx.lineWidth = 1.5;

      const anchors = ashbyState.axis === 'modulus' ? [0.2, 2.5, 30] : [15, 120, 900];
      anchors.forEach(function (yAt1000) {
        const y1 = yAt1000 * Math.pow(b.minRho / 1000, slope);
        const y2 = yAt1000 * Math.pow(b.maxRho / 1000, slope);
        ctx.beginPath();
        ctx.moveTo(toX(b.minRho), toY(y1));
        ctx.lineTo(toX(b.maxRho), toY(y2));
        ctx.stroke();
      });
      ctx.restore();

      ctx.fillStyle = pal.accent;
      ctx.font = '700 11px sans-serif';
      ctx.textAlign = 'left';
      ctx.fillText('↖ Better: ' + label, pad.l + 8, pad.t + 15);
    }

    // Draw family envelope bubbles clipped cleanly inside plot box
    ctx.save();
    ctx.beginPath();
    ctx.rect(pad.l, pad.t, pw, ph);
    ctx.clip();
    ASHBY_FAMILIES.forEach(function (fam) {
      const members = ASHBY_MATERIALS.filter(function (m) { return m.family === fam.id; });
      if (!members.length) return;
      let minX = Infinity, maxX = -Infinity, minY = Infinity, maxY = -Infinity;
      members.forEach(function (m) {
        const x = toX(m.rho);
        const y = toY(ashbyState.axis === 'modulus' ? m.E : m.sigma);
        minX = Math.min(minX, x); maxX = Math.max(maxX, x);
        minY = Math.min(minY, y); maxY = Math.max(maxY, y);
      });
      const cx = (minX + maxX) / 2;
      const cy = (minY + maxY) / 2;
      const rx = Math.max(28, (maxX - minX) / 2 + 26);
      const ry = Math.max(22, (maxY - minY) / 2 + 22);

      ctx.fillStyle = fam.fill;
      ctx.strokeStyle = fam.color;
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.ellipse(cx, cy, rx, ry, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = fam.color;
      ctx.font = '700 10.5px sans-serif';
      ctx.textAlign = 'center';
      const labelX = clamp(cx, pad.l + 32, w - pad.r - 36);
      ctx.fillText(fam.name, labelX, Math.max(pad.t + 14, cy - ry + 13));
    });
    ctx.restore();

    // Axes
    ctx.strokeStyle = pal.axis;
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.moveTo(pad.l, pad.t);
    ctx.lineTo(pad.l, h - pad.b);
    ctx.lineTo(w - pad.r, h - pad.b);
    ctx.stroke();

    // Material dots + hit targets
    ashbyState.dotCoords = [];
    ASHBY_MATERIALS.forEach(function (m) {
      const fam = ASHBY_FAMILIES.find(function (f) { return f.id === m.family; });
      const x = toX(m.rho);
      const y = toY(ashbyState.axis === 'modulus' ? m.E : m.sigma);
      const isSel = m.id === ashbyState.selectedId;
      const isHov = m.id === ashbyState.hoverId;
      ashbyState.dotCoords.push({ id: m.id, x: x, y: y });

      if (isSel || isHov) {
        ctx.beginPath();
        ctx.arc(x, y, isSel ? 11 : 9, 0, Math.PI * 2);
        ctx.strokeStyle = isSel ? pal.text : fam.color;
        ctx.lineWidth = 2.2;
        ctx.stroke();
      }
      ctx.beginPath();
      ctx.arc(x, y, isSel ? 6.5 : 5, 0, Math.PI * 2);
      ctx.fillStyle = fam.color;
      ctx.fill();
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 1.2;
      ctx.stroke();

      if (isSel || isHov) {
        ctx.fillStyle = pal.text;
        ctx.font = '700 11px sans-serif';
        ctx.textAlign = x > w * 0.7 ? 'right' : 'left';
        ctx.fillText(m.name.split(' (')[0], x + (x > w * 0.7 ? -12 : 12), y + 4);
      }
    });

    // Tick Labels
    ctx.fillStyle = pal.muted;
    ctx.font = '600 10.5px sans-serif';
    ctx.textAlign = 'center';
    [100, 1000, 10000].forEach(function (rv) {
      ctx.fillText(String(rv), toX(rv), h - pad.b + 15);
    });
    ctx.fillText('Density ρ (kg/m³) — Log Scale', pad.l + pw / 2, h - 10);

    ctx.textAlign = 'right';
    yTicks.forEach(function (yv) {
      ctx.fillText(String(yv), pad.l - 7, toY(yv) + 4);
    });

    ctx.save();
    ctx.translate(15, pad.t + ph / 2);
    ctx.rotate(-Math.PI / 2);
    ctx.textAlign = 'center';
    ctx.fillText(ashbyState.axis === 'modulus' ? 'Young’s Modulus E (GPa) — Log Scale' : 'Strength σ (MPa) — Log Scale', 0, 0);
    ctx.restore();
  }

  function updateAshbyInspector() {
    const mat = ASHBY_MATERIALS.find(function (m) { return m.id === ashbyState.selectedId; }) || ASHBY_MATERIALS[0];
    const fam = ASHBY_FAMILIES.find(function (f) { return f.id === mat.family; });
    const set = function (id, txt) { const el = document.getElementById(id); if (el) el.textContent = txt; };
    set('ashby-mat-name', mat.name);
    set('ashby-mat-family', fam ? fam.name : '');
    set('ashby-mat-desc', mat.desc);

    const stats = document.getElementById('ashby-mat-stats');
    if (stats) {
      stats.innerHTML =
        '<div class="mini-spec"><span>Density ρ</span><strong>' + mat.rho + ' kg/m³</strong></div>' +
        '<div class="mini-spec"><span>Stiffness E</span><strong>' + mat.E + ' GPa</strong></div>' +
        '<div class="mini-spec"><span>Strength σ</span><strong>' + mat.sigma + ' MPa</strong></div>' +
        '<div class="mini-spec"><span>Max Temp / Cost</span><strong>' + mat.maxT + '°C • ' + mat.cost + '</strong></div>';
    }

    const picker = document.getElementById('ashby-mission-picker');
    if (picker && picker.value !== mat.id) {
      picker.value = mat.id;
    }
    drawAshbyChart();
  }

  function renderAshbyMissions() {
    const tabs = document.getElementById('ashby-mission-tabs');
    const prompt = document.getElementById('ashby-mission-prompt');
    const fb = document.getElementById('ashby-mission-feedback');
    if (!tabs || !prompt) return;

    tabs.innerHTML = '';
    ASHBY_MISSIONS.forEach(function (ms, idx) {
      const solved = appState.solvedMissions.indexOf(ms.id) !== -1;
      const active = idx === ashbyState.activeMissionIdx;
      const b = document.createElement('button');
      b.type = 'button';
      b.className = 'mission-tab' + (active ? ' is-active' : '') + (solved ? ' is-solved' : '');
      b.setAttribute('role', 'tab');
      b.setAttribute('aria-selected', active ? 'true' : 'false');
      b.textContent = ms.short + (solved ? ' ✓' : '');
      b.addEventListener('click', function () {
        ashbyState.activeMissionIdx = idx;
        if (fb) { fb.textContent = ''; fb.className = 'mission-feedback'; }
        renderAshbyMissions();
      });
      tabs.appendChild(b);
    });

    const cur = ASHBY_MISSIONS[ashbyState.activeMissionIdx];
    prompt.innerHTML = '<strong>' + escapeHtml(cur.title) + ':</strong> ' + escapeHtml(cur.brief);
  }

  function populateAshbyPicker() {
    const picker = document.getElementById('ashby-mission-picker');
    if (!picker) return;
    picker.innerHTML = '';
    ASHBY_MATERIALS.forEach(function (m) {
      const opt = document.createElement('option');
      opt.value = m.id;
      opt.textContent = m.name;
      picker.appendChild(opt);
    });
    picker.value = ashbyState.selectedId;
  }

  function evaluateAshbyMission() {
    const ms = ASHBY_MISSIONS[ashbyState.activeMissionIdx];
    const picker = document.getElementById('ashby-mission-picker');
    const fb = document.getElementById('ashby-mission-feedback');
    if (!ms || !picker || !fb) return;

    const chosenId = picker.value;
    const mat = ASHBY_MATERIALS.find(function (m) { return m.id === chosenId; });
    ashbyState.selectedId = chosenId;
    updateAshbyInspector();

    if (chosenId === ms.best) {
      fb.className = 'mission-feedback is-win';
      fb.textContent = '★ ' + ms.winMsg;
      if (appState.solvedMissions.indexOf(ms.id) === -1) {
        appState.solvedMissions.push(ms.id);
        saveState();
        updateGlobalProgress();
        renderAshbyMissions();
      }
    } else if (ms.good.indexOf(chosenId) !== -1) {
      fb.className = 'mission-feedback is-close';
      fb.textContent = 'Almost! ' + ms.goodMsg;
    } else {
      fb.className = 'mission-feedback is-miss';
      let reason = mat.name + ' isn’t the best match here—check its density (' + mat.rho + ' kg/m³), stiffness (' + mat.E + ' GPa), and max temperature (' + mat.maxT + '°C), then test another dot on the chart!';
      if (ms.id === 'turbine' && mat.maxT < 250) {
        reason = 'Whoops! ' + mat.name + ' melts or burns above ' + mat.maxT + '°C—at 1,100°C inside a jet engine it would vanish instantly! Look for a super-high-temperature metal.';
      } else if (ms.id === 'windshield' && mat.id !== 'glass') {
        reason = 'You wouldn’t be able to see clearly through ' + mat.name + ' (or it would scratch fast)! Look for a hard, transparent safety glass.';
      } else if (ms.id === 'bottle' && (mat.cost === 'High' || mat.cost === 'Very High' || mat.cost === 'Rare')) {
        reason = 'That would be a $500 soda bottle! ' + mat.name + ' is way too expensive—check the low-cost Polymers bubble.';
      }
      fb.textContent = reason;
    }
  }

  /* ========================================================================
     VIEW 3: FLASHCARDS & SEARCHABLE MINI-GLOSSARY
     ======================================================================== */
  const studyState = {
    unitFilter: 'all',
    deck: DATA.FLASHCARDS.slice(),
    index: 0,
    flipped: false
  };

  function filterDeck() {
    const val = studyState.unitFilter;
    studyState.deck = val === 'all'
      ? DATA.FLASHCARDS.slice()
      : DATA.FLASHCARDS.filter(function (c) { return String(c.unit) === val; });
    studyState.index = 0;
    studyState.flipped = false;
    renderFlashcard();
  }

  function renderFlashcard() {
    const cardBtn = document.getElementById('fc-card-btn');
    const prog = document.getElementById('fc-progress-text');
    const fUnit = document.getElementById('fc-front-unit');
    const fTerm = document.getElementById('fc-front-term');
    const bDef = document.getElementById('fc-back-def');
    const bEx = document.getElementById('fc-back-example');
    const masterBtn = document.getElementById('fc-mastered-btn');
    if (!cardBtn || !studyState.deck.length) return;

    const card = studyState.deck[studyState.index];
    const isMastered = appState.masteredCards.indexOf(card.id) !== -1;
    const masteredInDeck = studyState.deck.filter(function (c) {
      return appState.masteredCards.indexOf(c.id) !== -1;
    }).length;

    cardBtn.classList.toggle('is-flipped', studyState.flipped);
    cardBtn.setAttribute('aria-pressed', studyState.flipped ? 'true' : 'false');
    if (prog) prog.textContent = 'Card ' + (studyState.index + 1) + ' of ' + studyState.deck.length + ' • ' + masteredInDeck + ' mastered';
    if (fUnit) {
      fUnit.className = 'unit-badge unit-' + card.unit;
      fUnit.textContent = 'Unit ' + card.unit + (isMastered ? ' • Got It ✓' : '');
    }
    if (fTerm) fTerm.textContent = card.term;
    if (bDef) bDef.textContent = card.definition;
    if (bEx) bEx.textContent = 'Example: ' + card.example;
    if (masterBtn) masterBtn.textContent = isMastered ? 'Mastered ✓ (Undo)' : 'Mark “Got It”';
  }

  function renderGlossary() {
    const list = document.getElementById('glossary-list');
    const countEl = document.getElementById('glossary-count');
    const searchEl = document.getElementById('glossary-search');
    const unitEl = document.getElementById('glossary-unit-filter');
    if (!list) return;

    const q = (searchEl ? searchEl.value : '').trim().toLowerCase();
    const uf = unitEl ? unitEl.value : 'all';
    const matches = DATA.GLOSSARY.filter(function (g) {
      if (uf !== 'all' && String(g.unit) !== uf) return false;
      if (!q) return true;
      return g.term.toLowerCase().indexOf(q) !== -1 || g.def.toLowerCase().indexOf(q) !== -1;
    });

    if (countEl) countEl.textContent = matches.length + (matches.length === 1 ? ' term' : ' terms');
    list.innerHTML = '';
    if (!matches.length) {
      list.innerHTML = '<p class="muted-copy">No matching terms—try clearing your search or switching to All Units.</p>';
      return;
    }
    matches.forEach(function (item) {
      const div = document.createElement('div');
      div.className = 'glossary-item';
      div.innerHTML =
        '<div class="glossary-item-head">' +
          '<strong>' + escapeHtml(item.term) + '</strong>' +
          '<span class="unit-badge unit-' + item.unit + '">Unit ' + item.unit + '</span>' +
        '</div>' +
        '<p>' + escapeHtml(item.def) + '</p>';
      list.appendChild(div);
    });
  }

  /* ========================================================================
     Master Redraw & Gentle Animation Loop (only animates active lab!)
     ======================================================================== */
  function redrawActiveLab() {
    if (appState.activeView !== 'labs') return;
    if (appState.activeLabId === 'lab-bonding') {
      const info = updateBondReadouts();
      drawBondAtoms(info);
      drawBondWell();
    } else if (appState.activeLabId === 'lab-crystal') {
      updateCrystalMeta();
      drawCrystal3D();
      drawDislocation();
    } else if (appState.activeLabId === 'lab-tensile') {
      updateTensileLab();
    } else if (appState.activeLabId === 'lab-heat') {
      updateHeatLab();
    } else if (appState.activeLabId === 'lab-bandgap') {
      updateBandGapLab();
    } else if (appState.activeLabId === 'lab-ashby') {
      updateAshbyInspector();
    }
  }

  let lastFrame = 0;
  function tick(ts) {
    const dt = lastFrame ? Math.min(0.05, (ts - lastFrame) / 1000) : 0.016;
    lastFrame = ts;

    if (appState.activeView === 'labs') {
      if (appState.activeLabId === 'lab-bonding' && bondState.animate) {
        bondState.t += dt;
        const info = classifyBond();
        drawBondAtoms(info);
        drawBondWell();
      } else if (appState.activeLabId === 'lab-crystal') {
        let dirty3d = false;
        if (crystalState.autoSpin && !crystalState.dragging) {
          crystalState.yaw = (crystalState.yaw + dt * 0.45) % (Math.PI * 2);
          const deg = Math.round(((crystalState.yaw * 180 / Math.PI) % 360 + 360) % 360);
          const rotSlider = document.getElementById('crystal-rot-slider');
          const rotVal = document.getElementById('crystal-rot-val');
          if (rotSlider) rotSlider.value = String(deg);
          if (rotVal) rotVal.textContent = deg + '°';
          dirty3d = true;
        }
        if (dirty3d) drawCrystal3D();

        if (crystalState.dislocPlaying) {
          crystalState.dislocProgress += dt * 32;
          if (crystalState.dislocProgress >= 100) {
            crystalState.dislocProgress = 100;
            crystalState.dislocPlaying = false;
            const pb = document.getElementById('disloc-play-btn');
            if (pb) pb.textContent = 'Replay Glide';
          }
          const ds = document.getElementById('disloc-slider');
          if (ds) ds.value = String(Math.round(crystalState.dislocProgress));
          drawDislocation();
        }
      } else if (appState.activeLabId === 'lab-tensile' && tensileState.autoPulling) {
        tensileState.unloadedPermanentStrain = null;
        tensileState.progress += dt * 28;
        if (tensileState.progress >= 100) {
          tensileState.progress = 100;
          tensileState.autoPulling = false;
          const ab = document.getElementById('tensile-auto-btn');
          if (ab) ab.textContent = 'Auto-Pull';
        }
        const sl = document.getElementById('tensile-pull-slider');
        if (sl) sl.value = String(tensileState.progress);
        updateTensileLab();
      } else if (appState.activeLabId === 'lab-bandgap' && !prefersReducedMotion) {
        bgState.t += dt;
        const info = analyzeBandGap();
        drawBandDiagram(info);
        drawBandPhotons(info);
      }
    }

    window.requestAnimationFrame(tick);
  }

  /* ========================================================================
     Event Wiring & Initialization
     ======================================================================== */
  function wireControls() {
    // Theme Toggle
    const themeBtn = document.getElementById('theme-toggle');
    if (themeBtn) {
      themeBtn.addEventListener('click', function () {
        applyTheme(appState.theme === 'light' ? 'dark' : 'light');
      });
    }

    // Primary View Tabs
    document.querySelectorAll('.nav-tab[data-view]').forEach(function (tab) {
      tab.addEventListener('click', function () {
        switchView(tab.getAttribute('data-view'));
      });
    });

    // Lab Selector Pills
    document.querySelectorAll('.lab-pill[data-lab]').forEach(function (pill) {
      pill.addEventListener('click', function () {
        switchLab(pill.getAttribute('data-lab'));
      });
    });

    // --- Lab 1 Controls ---
    document.querySelectorAll('[data-bond-preset]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        const key = btn.getAttribute('data-bond-preset');
        const p = BOND_PRESETS[key];
        if (!p) return;
        bondState.mode = p.mode;
        bondState.deltaEN = p.deltaEN;
        bondState.strength = p.strength;
        document.querySelectorAll('[data-bond-preset]').forEach(function (b) {
          b.classList.toggle('is-active', b === btn);
        });
        const enS = document.getElementById('bond-en-slider');
        const ebS = document.getElementById('bond-strength-slider');
        if (enS) enS.value = String(p.deltaEN);
        if (ebS) ebS.value = String(p.strength);
        redrawActiveLab();
      });
    });

    const enSlider = document.getElementById('bond-en-slider');
    if (enSlider) {
      enSlider.addEventListener('input', function () {
        bondState.deltaEN = parseFloat(enSlider.value);
        if (bondState.deltaEN >= 1.7) bondState.mode = 'ionic';
        else if (bondState.mode === 'ionic') bondState.mode = 'covalent';
        document.querySelectorAll('[data-bond-preset]').forEach(function (b) { b.classList.remove('is-active'); });
        redrawActiveLab();
      });
    }
    const ebSlider = document.getElementById('bond-strength-slider');
    if (ebSlider) {
      ebSlider.addEventListener('input', function () {
        bondState.strength = parseFloat(ebSlider.value);
        document.querySelectorAll('[data-bond-preset]').forEach(function (b) { b.classList.remove('is-active'); });
        redrawActiveLab();
      });
    }
    const bondAnimBtn = document.getElementById('bond-anim-toggle');
    if (bondAnimBtn) {
      bondAnimBtn.textContent = bondState.animate ? 'Pause Motion' : 'Resume Motion';
      bondAnimBtn.setAttribute('aria-pressed', bondState.animate ? 'true' : 'false');
      bondAnimBtn.addEventListener('click', function () {
        bondState.animate = !bondState.animate;
        bondAnimBtn.textContent = bondState.animate ? 'Pause Motion' : 'Resume Motion';
        bondAnimBtn.setAttribute('aria-pressed', bondState.animate ? 'true' : 'false');
      });
    }

    // --- Lab 2 Controls ---
    document.querySelectorAll('[data-lattice]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        crystalState.lattice = btn.getAttribute('data-lattice');
        document.querySelectorAll('[data-lattice]').forEach(function (b) {
          b.classList.toggle('is-active', b === btn);
        });
        updateCrystalMeta();
        drawCrystal3D();
      });
    });

    const rotSlider = document.getElementById('crystal-rot-slider');
    if (rotSlider) {
      rotSlider.addEventListener('input', function () {
        const deg = parseFloat(rotSlider.value);
        crystalState.yaw = (deg * Math.PI) / 180;
        const rv = document.getElementById('crystal-rot-val');
        if (rv) rv.textContent = Math.round(deg) + '°';
        drawCrystal3D();
      });
    }
    const radSlider = document.getElementById('crystal-radius-slider');
    if (radSlider) {
      radSlider.addEventListener('input', function () {
        crystalState.radiusPct = parseFloat(radSlider.value);
        const rv = document.getElementById('crystal-radius-val');
        if (rv) rv.textContent = Math.round(crystalState.radiusPct) + '%';
        drawCrystal3D();
      });
    }
    const spinBtn = document.getElementById('crystal-spin-toggle');
    if (spinBtn) {
      spinBtn.textContent = crystalState.autoSpin ? 'Pause Spin' : 'Auto-Spin';
      spinBtn.setAttribute('aria-pressed', crystalState.autoSpin ? 'true' : 'false');
      spinBtn.addEventListener('click', function () {
        crystalState.autoSpin = !crystalState.autoSpin;
        spinBtn.textContent = crystalState.autoSpin ? 'Pause Spin' : 'Auto-Spin';
        spinBtn.setAttribute('aria-pressed', crystalState.autoSpin ? 'true' : 'false');
      });
    }

    // Drag to rotate 3D crystal
    const c3d = document.getElementById('canvas-crystal-3d');
    if (c3d) {
      c3d.addEventListener('pointerdown', function (e) {
        crystalState.dragging = true;
        crystalState.lastX = e.clientX;
        crystalState.lastY = e.clientY;
        if (c3d.setPointerCapture) {
          try { c3d.setPointerCapture(e.pointerId); } catch (_e) {}
        }
      });
      c3d.addEventListener('pointermove', function (e) {
        if (!crystalState.dragging) return;
        const dx = e.clientX - crystalState.lastX;
        const dy = e.clientY - crystalState.lastY;
        crystalState.lastX = e.clientX;
        crystalState.lastY = e.clientY;
        crystalState.yaw += dx * 0.012;
        crystalState.pitch = clamp(crystalState.pitch + dy * 0.012, -1.2, 1.2);
        const deg = Math.round(((crystalState.yaw * 180 / Math.PI) % 360 + 360) % 360);
        if (rotSlider) rotSlider.value = String(deg);
        const rv = document.getElementById('crystal-rot-val');
        if (rv) rv.textContent = deg + '°';
        drawCrystal3D();
      });
      const stopDrag = function () { crystalState.dragging = false; };
      c3d.addEventListener('pointerup', stopDrag);
      c3d.addEventListener('pointercancel', stopDrag);
    }

    // Dislocation slider & play
    const dislocSlider = document.getElementById('disloc-slider');
    if (dislocSlider) {
      dislocSlider.addEventListener('input', function () {
        crystalState.dislocPlaying = false;
        crystalState.dislocProgress = parseFloat(dislocSlider.value);
        drawDislocation();
      });
    }
    const dislocPlay = document.getElementById('disloc-play-btn');
    if (dislocPlay) {
      dislocPlay.addEventListener('click', function () {
        if (crystalState.dislocProgress >= 99) crystalState.dislocProgress = 0;
        crystalState.dislocPlaying = !crystalState.dislocPlaying;
        dislocPlay.textContent = crystalState.dislocPlaying ? 'Pause Glide' : 'Animate Glide';
      });
    }
    const dislocReset = document.getElementById('disloc-reset-btn');
    if (dislocReset) {
      dislocReset.addEventListener('click', function () {
        crystalState.dislocPlaying = false;
        crystalState.dislocProgress = 0;
        if (dislocSlider) dislocSlider.value = '0';
        if (dislocPlay) dislocPlay.textContent = 'Animate Glide';
        drawDislocation();
      });
    }

    // --- Lab 3 Controls ---
    const autoPullBtn = document.getElementById('tensile-auto-btn');
    document.querySelectorAll('[data-tensile-mat]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        tensileState.matKey = btn.getAttribute('data-tensile-mat');
        tensileState.progress = 0;
        tensileState.autoPulling = false;
        tensileState.unloadedPermanentStrain = null;
        document.querySelectorAll('[data-tensile-mat]').forEach(function (b) {
          b.classList.toggle('is-active', b === btn);
        });
        const sl = document.getElementById('tensile-pull-slider');
        if (sl) sl.value = '0';
        if (autoPullBtn) autoPullBtn.textContent = 'Auto-Pull';
        updateTensileLab();
      });
    });

    const pullSlider = document.getElementById('tensile-pull-slider');
    if (pullSlider) {
      pullSlider.addEventListener('input', function () {
        tensileState.autoPulling = false;
        tensileState.unloadedPermanentStrain = null;
        tensileState.progress = parseFloat(pullSlider.value);
        if (autoPullBtn) autoPullBtn.textContent = 'Auto-Pull';
        updateTensileLab();
      });
    }
    if (autoPullBtn) {
      autoPullBtn.addEventListener('click', function () {
        if (tensileState.progress >= 99) tensileState.progress = 0;
        tensileState.autoPulling = !tensileState.autoPulling;
        autoPullBtn.textContent = tensileState.autoPulling ? 'Pause Pull' : 'Auto-Pull';
      });
    }
    const unloadBtn = document.getElementById('tensile-unload-btn');
    if (unloadBtn) {
      unloadBtn.addEventListener('click', function () {
        tensileState.autoPulling = false;
        if (autoPullBtn) autoPullBtn.textContent = 'Auto-Pull';
        const st = getTensileStatus();
        if (st.broken || st.eps <= 0) return;
        const mat = st.mat;
        tensileState.unloadedFromStrain = st.eps;
        tensileState.unloadedFromStress = st.sigma;
        if (mat.entropic || !mat.yieldMPa || st.eps <= mat.yieldMPa / (mat.modulusGPa * 1000)) {
          tensileState.unloadedPermanentStrain = 0;
          tensileState.progress = 0;
        } else {
          const elasticRecovery = st.sigma / (mat.modulusGPa * 1000);
          const perm = Math.max(0, st.eps - elasticRecovery);
          tensileState.unloadedPermanentStrain = perm;
          tensileState.progress = (perm / mat.maxStrain) * 100;
        }
        if (pullSlider) pullSlider.value = String(tensileState.progress);
        updateTensileLab();
      });
    }
    const tensileReset = document.getElementById('tensile-reset-btn');
    if (tensileReset) {
      tensileReset.addEventListener('click', function () {
        tensileState.autoPulling = false;
        tensileState.progress = 0;
        tensileState.unloadedPermanentStrain = null;
        if (pullSlider) pullSlider.value = '0';
        if (autoPullBtn) autoPullBtn.textContent = 'Auto-Pull';
        updateTensileLab();
      });
    }

    // --- Lab 4 Controls ---
    const carbonSlider = document.getElementById('heat-carbon-slider');
    document.querySelectorAll('[data-carbon-preset]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        heatState.carbon = parseFloat(btn.getAttribute('data-carbon-preset'));
        if (carbonSlider) carbonSlider.value = String(heatState.carbon);
        document.querySelectorAll('[data-carbon-preset]').forEach(function (b) {
          b.classList.toggle('is-active', b === btn);
        });
        updateHeatLab();
      });
    });
    if (carbonSlider) {
      carbonSlider.addEventListener('input', function () {
        heatState.carbon = parseFloat(carbonSlider.value);
        document.querySelectorAll('[data-carbon-preset]').forEach(function (b) { b.classList.remove('is-active'); });
        updateHeatLab();
      });
    }
    const furnaceBtn = document.getElementById('heat-furnace-btn');
    if (furnaceBtn) {
      furnaceBtn.addEventListener('click', function () {
        heatState.heated = true;
        updateHeatLab();
      });
    }
    document.querySelectorAll('[data-cool-path]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        heatState.heated = false;
        heatState.path = btn.getAttribute('data-cool-path');
        document.querySelectorAll('[data-cool-path]').forEach(function (b) {
          b.classList.toggle('is-active', b === btn);
        });
        updateHeatLab();
      });
    });

    // --- Lab 5 Controls ---
    const bgPresets = { metal: 0.0, si: 1.12, red: 2.0, yellow: 2.42, quartz: 5.5 };
    const egSlider = document.getElementById('bg-eg-slider');
    document.querySelectorAll('[data-bg-preset]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        const key = btn.getAttribute('data-bg-preset');
        bgState.eg = bgPresets[key];
        if (egSlider) egSlider.value = String(bgState.eg);
        document.querySelectorAll('[data-bg-preset]').forEach(function (b) {
          b.classList.toggle('is-active', b === btn);
        });
        updateBandGapLab();
      });
    });
    if (egSlider) {
      egSlider.addEventListener('input', function () {
        bgState.eg = parseFloat(egSlider.value);
        document.querySelectorAll('[data-bg-preset]').forEach(function (b) { b.classList.remove('is-active'); });
        updateBandGapLab();
      });
    }
    const tempSlider = document.getElementById('bg-temp-slider');
    if (tempSlider) {
      tempSlider.addEventListener('input', function () {
        bgState.tempK = parseInt(tempSlider.value, 10);
        updateBandGapLab();
      });
    }
    document.querySelectorAll('[data-doping]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        bgState.doping = btn.getAttribute('data-doping');
        if (bgState.doping !== 'intrinsic' && (bgState.eg < 0.2 || bgState.eg > 3.5)) {
          bgState.eg = 1.12;
          if (egSlider) egSlider.value = '1.12';
          document.querySelectorAll('[data-bg-preset]').forEach(function (b) {
            b.classList.toggle('is-active', b.getAttribute('data-bg-preset') === 'si');
          });
        }
        document.querySelectorAll('[data-doping]').forEach(function (b) {
          b.classList.toggle('is-active', b === btn);
        });
        updateBandGapLab();
      });
    });

    // --- Lab 6 Controls ---
    function syncAshbySlopeLabels() {
      const isMod = ashbyState.axis === 'modulus';
      document.querySelectorAll('[data-ashby-slope]').forEach(function (b) {
        const s = b.getAttribute('data-ashby-slope');
        if (s === 'linear') b.textContent = isMod ? 'Tie: E/ρ (Slope 1)' : 'Tie: σ/ρ (Slope 1)';
        else if (s === 'beam') b.textContent = isMod ? 'Beam: E¹/²/ρ (Slope 2)' : 'Beam: σ²/³/ρ (Slope 1.5)';
        else if (s === 'panel') b.textContent = isMod ? 'Panel: E¹/³/ρ (Slope 3)' : 'Panel: σ¹/²/ρ (Slope 2)';
      });
    }
    document.querySelectorAll('[data-ashby-axis]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        ashbyState.axis = btn.getAttribute('data-ashby-axis');
        document.querySelectorAll('[data-ashby-axis]').forEach(function (b) {
          b.classList.toggle('is-active', b === btn);
        });
        syncAshbySlopeLabels();
        drawAshbyChart();
      });
    });
    document.querySelectorAll('[data-ashby-slope]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        ashbyState.slope = btn.getAttribute('data-ashby-slope');
        document.querySelectorAll('[data-ashby-slope]').forEach(function (b) {
          b.classList.toggle('is-active', b === btn);
        });
        drawAshbyChart();
      });
    });

    const ashbyCanvas = document.getElementById('canvas-ashby-chart');
    if (ashbyCanvas) {
      function findClosestDot(clientX, clientY) {
        const rect = ashbyCanvas.getBoundingClientRect();
        const x = clientX - rect.left;
        const y = clientY - rect.top;
        let best = null, bestD = 24;
        ashbyState.dotCoords.forEach(function (d) {
          const dist = Math.hypot(d.x - x, d.y - y);
          if (dist < bestD) { bestD = dist; best = d.id; }
        });
        return best;
      }
      ashbyCanvas.addEventListener('mousemove', function (e) {
        const hit = findClosestDot(e.clientX, e.clientY);
        if (hit !== ashbyState.hoverId) {
          ashbyState.hoverId = hit;
          ashbyCanvas.style.cursor = hit ? 'pointer' : 'crosshair';
          drawAshbyChart();
        }
      });
      ashbyCanvas.addEventListener('click', function (e) {
        const hit = findClosestDot(e.clientX, e.clientY);
        if (hit) {
          ashbyState.selectedId = hit;
          updateAshbyInspector();
        }
      });
    }

    const picker = document.getElementById('ashby-mission-picker');
    if (picker) {
      picker.addEventListener('change', function () {
        ashbyState.selectedId = picker.value;
        updateAshbyInspector();
      });
    }
    const submitBtn = document.getElementById('ashby-mission-submit');
    if (submitBtn) {
      submitBtn.addEventListener('click', evaluateAshbyMission);
    }

    // --- Study View Controls (Flashcards & Glossary) ---
    const fcFilter = document.getElementById('fc-unit-filter');
    if (fcFilter) {
      fcFilter.addEventListener('change', function () {
        studyState.unitFilter = fcFilter.value;
        filterDeck();
      });
    }
    const flipAction = function () {
      studyState.flipped = !studyState.flipped;
      renderFlashcard();
    };
    const fcCard = document.getElementById('fc-card-btn');
    const fcFlip = document.getElementById('fc-flip-btn');
    if (fcCard) fcCard.addEventListener('click', flipAction);
    if (fcFlip) fcFlip.addEventListener('click', flipAction);

    const fcPrev = document.getElementById('fc-prev-btn');
    if (fcPrev) {
      fcPrev.addEventListener('click', function () {
        studyState.index = (studyState.index - 1 + studyState.deck.length) % studyState.deck.length;
        studyState.flipped = false;
        renderFlashcard();
      });
    }
    const fcNext = document.getElementById('fc-next-btn');
    if (fcNext) {
      fcNext.addEventListener('click', function () {
        studyState.index = (studyState.index + 1) % studyState.deck.length;
        studyState.flipped = false;
        renderFlashcard();
      });
    }
    const fcShuffle = document.getElementById('fc-shuffle-btn');
    if (fcShuffle) {
      fcShuffle.addEventListener('click', function () {
        for (let i = studyState.deck.length - 1; i > 0; i--) {
          const j = Math.floor(Math.random() * (i + 1));
          const tmp = studyState.deck[i];
          studyState.deck[i] = studyState.deck[j];
          studyState.deck[j] = tmp;
        }
        studyState.index = 0;
        studyState.flipped = false;
        renderFlashcard();
      });
    }
    const fcMaster = document.getElementById('fc-mastered-btn');
    if (fcMaster) {
      fcMaster.addEventListener('click', function () {
        const card = studyState.deck[studyState.index];
        if (!card) return;
        const idx = appState.masteredCards.indexOf(card.id);
        if (idx === -1) appState.masteredCards.push(card.id);
        else appState.masteredCards.splice(idx, 1);
        saveState();
        renderFlashcard();
      });
    }

    const gSearch = document.getElementById('glossary-search');
    const gUnit = document.getElementById('glossary-unit-filter');
    if (gSearch) gSearch.addEventListener('input', renderGlossary);
    if (gUnit) gUnit.addEventListener('change', renderGlossary);

    // Keyboard arrow support for all tablists
    document.querySelectorAll('[role="tablist"]').forEach(function (list) {
      list.addEventListener('keydown', function (e) {
        if (e.key !== 'ArrowRight' && e.key !== 'ArrowLeft') return;
        const tabs = Array.prototype.slice.call(list.querySelectorAll('[role="tab"]'));
        const idx = tabs.indexOf(document.activeElement);
        if (idx === -1 || !tabs.length) return;
        e.preventDefault();
        const nextIdx = (idx + (e.key === 'ArrowRight' ? 1 : -1) + tabs.length) % tabs.length;
        tabs[nextIdx].focus();
        tabs[nextIdx].click();
      });
    });

    // Responsive redraw on resize
    let resizeTimer = null;
    window.addEventListener('resize', function () {
      window.clearTimeout(resizeTimer);
      resizeTimer = window.setTimeout(redrawActiveLab, 80);
    });
  }

  /* ------------------------------------------------------------------------
     Bootstrap
     ------------------------------------------------------------------------ */
  function init() {
    applyTheme(appState.theme);
    updateGlobalProgress();
    renderCompanionLinks();
    renderUnitSelector();
    renderActiveUnit();
    populateAshbyPicker();
    renderAshbyMissions();
    renderFlashcard();
    renderGlossary();
    wireControls();
    window.requestAnimationFrame(tick);
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();
