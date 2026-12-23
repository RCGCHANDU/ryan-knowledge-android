/* ==========================================================================
   app.js — Interactive Offline Learning Hub Controller
   100% file:// compatible (no fetch, no ES modules, graceful localStorage)
   ========================================================================== */
(function () {
  "use strict";

  var STORAGE_KEY = "cit_ryan_guide_state_v1";
  var FONT_SCALES = [0.92, 1.0, 1.1, 1.22];
  var OPTION_LETTERS = ["A", "B", "C", "D", "E", "F"];

  var BOOK = window.CIT_BOOK_DATA || {
    title: "Computation & Information Theory",
    subtitle: "A Complete, Zero-Overwhelm Guide for Ryan",
    parts: [],
    labsCatalog: [],
    chapters: []
  };

  var CHAPTERS = Array.isArray(BOOK.chapters) ? BOOK.chapters : [];
  var PARTS = Array.isArray(BOOK.parts) ? BOOK.parts : [];
  var LABS_CATALOG = Array.isArray(BOOK.labsCatalog) ? BOOK.labsCatalog : [];

  var chaptersById = {};
  var chaptersByNum = {};
  for (var ci = 0; ci < CHAPTERS.length; ci++) {
    chaptersById[CHAPTERS[ci].id] = CHAPTERS[ci];
    chaptersByNum[CHAPTERS[ci].number] = CHAPTERS[ci];
  }

  // ------------------------------------------------------------------------
  // Safe Storage Layer (works even if file:// blocks localStorage)
  // ------------------------------------------------------------------------
  var defaultState = {
    theme: "light",
    fontIndex: 1,
    focusMode: false,
    sidebarCollapsed: false,
    completed: {},
    quizSolved: {},
    lastChapterId: null
  };

  function loadState() {
    try {
      var raw = window.localStorage.getItem(STORAGE_KEY);
      if (!raw) return cloneObj(defaultState);
      var parsed = JSON.parse(raw);
      return {
        theme: parsed.theme === "dark" ? "dark" : "light",
        fontIndex: typeof parsed.fontIndex === "number" && parsed.fontIndex >= 0 && parsed.fontIndex < FONT_SCALES.length ? parsed.fontIndex : 1,
        focusMode: Boolean(parsed.focusMode),
        sidebarCollapsed: Boolean(parsed.sidebarCollapsed),
        completed: parsed.completed && typeof parsed.completed === "object" ? parsed.completed : {},
        quizSolved: parsed.quizSolved && typeof parsed.quizSolved === "object" ? parsed.quizSolved : {},
        lastChapterId: typeof parsed.lastChapterId === "string" ? parsed.lastChapterId : null
      };
    } catch (_err) {
      return cloneObj(defaultState);
    }
  }

  function saveState() {
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch (_err) {
      // Gracefully continue in-memory when storage is restricted under file://
    }
  }

  function cloneObj(o) {
    return JSON.parse(JSON.stringify(o));
  }

  var state = loadState();
  var currentRoute = { view: "home", chapterId: null, anchor: null };
  var activeLabCleanups = [];
  var modalLabCleanup = null;
  var modalLabChapterId = null;
  var modalLabId = null;

  // ------------------------------------------------------------------------
  // DOM References
  // ------------------------------------------------------------------------
  var elViewRoot = document.getElementById("view-root");
  var elSidebarNav = document.getElementById("sidebar-nav");
  var elSidebarFilter = document.getElementById("sidebar-filter");
  var elSidebarPct = document.getElementById("sidebar-pct");
  var elSidebarBarFill = document.getElementById("sidebar-bar-fill");
  var elSidebarMeta = document.getElementById("sidebar-progress-meta");
  var elTopbarPill = document.getElementById("topbar-progress-pill");
  var elReadProgressBar = document.getElementById("read-progress-bar");
  var elNavHomeLink = document.getElementById("nav-home-link");
  var elNavLabsLink = document.getElementById("nav-labs-link");
  var elBtnSidebar = document.getElementById("btn-sidebar");
  var elBtnHome = document.getElementById("btn-home");
  var elBtnSearch = document.getElementById("btn-search");
  var elBtnFontDec = document.getElementById("btn-font-dec");
  var elBtnFontInc = document.getElementById("btn-font-inc");
  var elBtnFocus = document.getElementById("btn-focus");
  var elFocusLabel = document.getElementById("focus-label");
  var elBtnTheme = document.getElementById("btn-theme");
  var elThemeIcon = document.getElementById("theme-icon");
  var elThemeLabel = document.getElementById("theme-label");
  var elSidebarBackdrop = document.getElementById("sidebar-backdrop");

  // Search Modal
  var elSearchModal = document.getElementById("search-modal");
  var elSearchInput = document.getElementById("search-modal-input");
  var elSearchResults = document.getElementById("search-results");
  var elBtnSearchClose = document.getElementById("btn-search-close");

  // Lab Modal
  var elLabModal = document.getElementById("lab-modal");
  var elLabModalBadge = document.getElementById("lab-modal-badge");
  var elLabModalTitle = document.getElementById("lab-modal-title");
  var elLabModalMount = document.getElementById("lab-modal-mount");
  var elBtnLabClose = document.getElementById("btn-lab-close");
  var elBtnLabOpenChapter = document.getElementById("btn-lab-open-chapter");

  // ------------------------------------------------------------------------
  // Utilities
  // ------------------------------------------------------------------------
  function escapeHtml(str) {
    return String(str || "")
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;");
  }

  function pad2(num) {
    return num < 10 ? "0" + num : String(num);
  }

  function isNarrowScreen() {
    return window.innerWidth <= 960;
  }

  function countCompletedChapters() {
    var count = 0;
    for (var i = 0; i < CHAPTERS.length; i++) {
      if (state.completed[CHAPTERS[i].id]) count++;
    }
    return count;
  }

  function countQuizStats() {
    var total = 0;
    var solved = 0;
    for (var i = 0; i < CHAPTERS.length; i++) {
      var ch = CHAPTERS[i];
      var qs = ch.quizzes || [];
      total += qs.length;
      var chMap = state.quizSolved[ch.id] || {};
      for (var j = 0; j < qs.length; j++) {
        if (chMap[qs[j].id]) solved++;
      }
    }
    return { solved: solved, total: total };
  }

  function countChapterQuizSolved(ch) {
    var qs = ch.quizzes || [];
    var chMap = state.quizSolved[ch.id] || {};
    var solved = 0;
    for (var i = 0; i < qs.length; i++) {
      if (chMap[qs[i].id]) solved++;
    }
    return { solved: solved, total: qs.length };
  }

  function runLabCleanups() {
    for (var i = 0; i < activeLabCleanups.length; i++) {
      try {
        activeLabCleanups[i]();
      } catch (_err) {
        // Never allow a lab cleanup error to block navigation
      }
    }
    activeLabCleanups = [];
  }

  function cleanupModalLab() {
    if (typeof modalLabCleanup === "function") {
      try {
        modalLabCleanup();
      } catch (_err) {
        // Ignore cleanup errors
      }
    }
    modalLabCleanup = null;
    if (elLabModalMount) elLabModalMount.innerHTML = "";
  }

  function mountLabInto(container, labId, isModal) {
    container.innerHTML = "";
    var registry = window.CIT_LABS || {};
    var factory = registry[labId];
    if (typeof factory === "function") {
      try {
        var cleanup = factory(container);
        if (typeof cleanup === "function") {
          if (isModal) {
            modalLabCleanup = cleanup;
          } else {
            activeLabCleanups.push(cleanup);
          }
        }
        return true;
      } catch (err) {
        container.innerHTML =
          '<div class="lab-card lab-fallback">' +
          "<p><strong>Interactive Lab (" + escapeHtml(labId) + ")</strong> ran into a hiccup while loading.</p>" +
          "<p><small>" + escapeHtml(err && err.message ? err.message : String(err)) + "</small></p>" +
          "</div>";
        return false;
      }
    }
    // Friendly fallback if lab script hasn't registered this ID yet
    var meta = findLabMeta(labId);
    container.innerHTML =
      '<div class="lab-card lab-fallback">' +
      '<div class="lab-badge">Interactive Lab</div>' +
      "<h3>" + escapeHtml(meta ? meta.title : labId) + "</h3>" +
      "<p>" + escapeHtml(meta ? meta.tagline : "This interactive lab will appear here once its lab script is loaded.") + "</p>" +
      "</div>";
    return false;
  }

  function findLabMeta(labId) {
    for (var i = 0; i < LABS_CATALOG.length; i++) {
      if (LABS_CATALOG[i].id === labId) return LABS_CATALOG[i];
    }
    return null;
  }

  // ------------------------------------------------------------------------
  // Theme, Font Scale, Sidebar, & Calm Focus Mode
  // ------------------------------------------------------------------------
  function applyPreferences() {
    document.documentElement.setAttribute("data-theme", state.theme);
    var isDark = state.theme === "dark";
    elThemeIcon.innerHTML = isDark ? "&#9728;" : "&#9790;";
    elThemeLabel.textContent = isDark ? "Paper" : "Midnight";
    elBtnTheme.setAttribute("aria-label", isDark ? "Switch to Warm Paper light theme" : "Switch to Midnight Study dark theme");

    var scale = FONT_SCALES[state.fontIndex] || 1.0;
    document.documentElement.style.setProperty("--read-scale", String(scale));
    elBtnFontDec.disabled = state.fontIndex <= 0;
    elBtnFontInc.disabled = state.fontIndex >= FONT_SCALES.length - 1;

    document.body.classList.toggle("focus-mode", state.focusMode);
    elBtnFocus.classList.toggle("is-active", state.focusMode);
    elBtnFocus.setAttribute("aria-pressed", state.focusMode ? "true" : "false");
    elFocusLabel.textContent = state.focusMode ? "Exit Focus" : "Focus";

    document.body.classList.toggle("sidebar-collapsed", state.sidebarCollapsed && !state.focusMode);
  }

  function closeMobileSidebar() {
    document.body.classList.remove("sidebar-mobile-open");
  }

  function toggleSidebar() {
    if (isNarrowScreen()) {
      document.body.classList.toggle("sidebar-mobile-open");
      return;
    }
    if (state.focusMode) {
      state.focusMode = false;
      state.sidebarCollapsed = false;
    } else {
      state.sidebarCollapsed = !state.sidebarCollapsed;
    }
    saveState();
    applyPreferences();
  }

  // ------------------------------------------------------------------------
  // Sidebar & Overall Progress Rendering
  // ------------------------------------------------------------------------
  function updateProgressWidgets() {
    var totalCh = CHAPTERS.length;
    var doneCh = countCompletedChapters();
    var pct = totalCh > 0 ? Math.round((doneCh / totalCh) * 100) : 0;
    var qStats = countQuizStats();

    elSidebarPct.textContent = pct + "%";
    elSidebarBarFill.style.width = pct + "%";
    elSidebarMeta.textContent =
      doneCh + " / " + totalCh + " chapters \u00B7 " + qStats.solved + " / " + qStats.total + " quiz stars";

    if (currentRoute.view === "chapter" && chaptersById[currentRoute.chapterId]) {
      var ch = chaptersById[currentRoute.chapterId];
      elTopbarPill.textContent =
        "Ch " + ch.number + " of " + totalCh + " \u00B7 " + pct + "% complete";
    } else if (currentRoute.view === "labs") {
      elTopbarPill.textContent = "Interactive Labs Gallery (" + LABS_CATALOG.length + ")";
    } else {
      elTopbarPill.textContent =
        totalCh > 0 ? doneCh + " / " + totalCh + " Chapters Completed" : "Welcome, Ryan!";
    }
  }

  function renderSidebar() {
    var query = (elSidebarFilter.value || "").trim().toLowerCase();

    elNavHomeLink.classList.toggle("is-active", currentRoute.view === "home");
    elNavLabsLink.classList.toggle("is-active", currentRoute.view === "labs");

    // Group chapters by partNumber
    var byPart = {};
    for (var i = 0; i < CHAPTERS.length; i++) {
      var ch = CHAPTERS[i];
      if (query) {
        var hay = (
          "chapter " + ch.number + " " + ch.title + " " + ch.part + " " + (ch.bigIdea || "")
        ).toLowerCase();
        if (hay.indexOf(query) === -1) continue;
      }
      var pn = ch.partNumber || 0;
      if (!byPart[pn]) byPart[pn] = [];
      byPart[pn].push(ch);
    }

    var html = [];
    for (var p = 0; p < PARTS.length; p++) {
      var part = PARTS[p];
      var list = byPart[part.number];
      if (!list || list.length === 0) continue;

      html.push('<div class="sidebar-part-group">');
      html.push(
        '<div class="sidebar-part-label">' +
        '<span class="part-dot" style="background:' + escapeHtml(part.accent || "var(--accent)") + '"></span>' +
        "<span>Part " + escapeHtml(part.roman) + " \u00B7 " + escapeHtml(part.shortTitle) + "</span>" +
        "</div>"
      );

      for (var k = 0; k < list.length; k++) {
        var c = list[k];
        var isActive = currentRoute.view === "chapter" && currentRoute.chapterId === c.id;
        var isDone = Boolean(state.completed[c.id]);
        var qStat = countChapterQuizSolved(c);

        var badges = [];
        if (c.labs && c.labs.length > 0) {
          badges.push('<span class="mini-badge mini-badge-lab">Lab</span>');
        }
        if (qStat.total > 0 && qStat.solved > 0) {
          var perfCls = qStat.solved === qStat.total ? " is-perfect" : "";
          badges.push(
            '<span class="mini-badge mini-badge-quiz' + perfCls + '">' +
            qStat.solved + "/" + qStat.total + " \u2605</span>"
          );
        }

        html.push(
          '<button type="button" class="sidebar-ch-btn' + (isActive ? " is-active" : "") + '" data-open-chapter="' + escapeHtml(c.id) + '">' +
          '<span class="sidebar-ch-num">' + pad2(c.number) + "</span>" +
          '<span class="sidebar-ch-info">' +
          '<span class="sidebar-ch-title">' + escapeHtml(c.title) + "</span>" +
          (badges.length ? '<span class="sidebar-ch-badges">' + badges.join("") + "</span>" : "") +
          "</span>" +
          '<span class="sidebar-ch-check' + (isDone ? " is-done" : "") + '" aria-label="' + (isDone ? "Completed" : "Not completed") + '">' +
          (isDone ? "\u2713" : "") +
          "</span>" +
          "</button>"
        );
      }
      html.push("</div>");
    }

    if (html.length === 0) {
      html.push(
        '<div style="padding:14px 8px;font-size:0.84rem;color:var(--text-muted);text-align:center;">' +
        (CHAPTERS.length === 0 ? "No chapters built yet. Run <code>python build_book.py</code>." : "No chapters match that filter.") +
        "</div>"
      );
    }

    elSidebarNav.innerHTML = html.join("");
    updateProgressWidgets();
  }

  // ------------------------------------------------------------------------
  // Home / Journey Map View
  // ------------------------------------------------------------------------
  function renderHomeView() {
    runLabCleanups();
    elReadProgressBar.style.width = "0%";

    var totalCh = CHAPTERS.length;
    var doneCh = countCompletedChapters();
    var qStats = countQuizStats();
    var resumeCh =
      (state.lastChapterId && chaptersById[state.lastChapterId]) ||
      findFirstUnfinishedChapter() ||
      CHAPTERS[0] ||
      null;

    var ctaLabel = "Start Chapter 01";
    if (resumeCh) {
      if (state.lastChapterId && chaptersById[state.lastChapterId]) {
        ctaLabel = "Continue: Ch " + pad2(resumeCh.number) + " \u2014 " + resumeCh.title;
      } else if (doneCh > 0 && doneCh < totalCh) {
        ctaLabel = "Next Up: Ch " + pad2(resumeCh.number) + " \u2014 " + resumeCh.title;
      } else {
        ctaLabel = "Start Ch " + pad2(resumeCh.number) + ": " + resumeCh.title;
      }
    }

    var partsHtml = [];
    for (var p = 0; p < PARTS.length; p++) {
      var part = PARTS[p];
      var partChs = [];
      for (var c = 0; c < CHAPTERS.length; c++) {
        if (CHAPTERS[c].partNumber === part.number) partChs.push(CHAPTERS[c]);
      }
      var partDone = 0;
      for (var d = 0; d < partChs.length; d++) {
        if (state.completed[partChs[d].id]) partDone++;
      }

      var chItems = [];
      for (var k = 0; k < partChs.length; k++) {
        var ch = partChs[k];
        var isDone = Boolean(state.completed[ch.id]);
        var labTag = ch.labs && ch.labs.length ? ' <span class="mini-badge mini-badge-lab">Lab</span>' : "";
        chItems.push(
          '<li><button type="button" class="part-ch-btn" data-open-chapter="' + escapeHtml(ch.id) + '">' +
          '<span class="part-ch-num">' + pad2(ch.number) + "</span>" +
          '<span class="part-ch-name">' + escapeHtml(ch.title) + labTag + "</span>" +
          (isDone ? '<span class="part-ch-status">\u2713</span>' : "") +
          "</button></li>"
        );
      }

      if (chItems.length === 0) {
        chItems.push('<li style="font-size:0.83rem;color:var(--text-muted);padding:6px 4px;">Chapters arriving soon...</li>');
      }

      partsHtml.push(
        '<section class="part-card" style="--part-color:' + escapeHtml(part.accent) + '">' +
        '<div class="part-card-top">' +
        '<span class="part-roman-badge">Part ' + escapeHtml(part.roman) + "</span>" +
        '<span class="part-progress-count">' + partDone + " / " + partChs.length + " done</span>" +
        "</div>" +
        '<h3 class="part-card-title">' + escapeHtml(part.shortTitle) + "</h3>" +
        '<p class="part-card-sub">' + escapeHtml(part.subtitle) + "</p>" +
        '<ul class="part-ch-list">' + chItems.join("") + "</ul>" +
        "</section>"
      );
    }

    elViewRoot.innerHTML =
      '<section class="hero-card">' +
      '<div class="hero-kicker">Interactive Self-Paced Guide</div>' +
      '<h1 class="hero-title">Computation &amp; Information Theory</h1>' +
      '<p class="hero-lead">Welcome, Ryan! Explore how bits carry surprise, how tiny switches build brains, what computers can and can never solve, and where information meets physics and quantum mechanics \u2014 plain English first, optional deep math inside collapsible boxes, and 10 interactive labs to play with along the way.</p>' +
      '<div class="hero-actions">' +
      (resumeCh
        ? '<button type="button" class="btn-primary" data-open-chapter="' + escapeHtml(resumeCh.id) + '">' + escapeHtml(ctaLabel) + " &rarr;</button>"
        : "") +
      '<button type="button" class="btn-secondary" id="home-open-labs">Jump to Any Interactive Lab (' + LABS_CATALOG.length + ")</button>" +
      "</div>" +
      "</section>" +

      '<div class="stats-strip">' +
      '<div class="stat-card"><div class="stat-value">' + doneCh + " / " + totalCh + '</div><div class="stat-label">Chapters Completed</div></div>' +
      '<div class="stat-card"><div class="stat-value">' + qStats.solved + " / " + qStats.total + '</div><div class="stat-label">Quiz Questions Mastered</div></div>' +
      '<div class="stat-card"><div class="stat-value">' + LABS_CATALOG.length + '</div><div class="stat-label">Hands-On Visual Labs</div></div>' +
      '<div class="stat-card"><div class="stat-value">100%</div><div class="stat-label">Offline &amp; Distraction-Free</div></div>' +
      "</div>" +

      '<div class="section-header-row">' +
      '<h2 class="section-header-title">The 7-Part Journey Map</h2>' +
      '<p class="section-header-sub">Go in order from Chapter 01, or hop straight into any topic that sparks your curiosity.</p>' +
      "</div>" +
      '<div class="parts-grid">' + partsHtml.join("") + "</div>" +

      '<div class="section-header-row">' +
      '<h2 class="section-header-title">Interactive Labs Gallery</h2>' +
      '<p class="section-header-sub">Play with a lab right here in a quick sandbox, or jump into its chapter.</p>' +
      "</div>" +
      '<div class="labs-grid">' + buildLabsGalleryCardsHtml() + "</div>";

    var btnLabs = document.getElementById("home-open-labs");
    if (btnLabs) {
      btnLabs.addEventListener("click", function () {
        navigateTo("#labs");
      });
    }
  }

  function findFirstUnfinishedChapter() {
    for (var i = 0; i < CHAPTERS.length; i++) {
      if (!state.completed[CHAPTERS[i].id]) return CHAPTERS[i];
    }
    return CHAPTERS[0] || null;
  }

  // ------------------------------------------------------------------------
  // Dedicated Interactive Labs Gallery View
  // ------------------------------------------------------------------------
  function buildLabsGalleryCardsHtml() {
    var cards = [];
    for (var i = 0; i < LABS_CATALOG.length; i++) {
      var lab = LABS_CATALOG[i];
      var ch = chaptersByNum[lab.chapterNumber];
      var chBtn = ch
        ? '<button type="button" class="btn-secondary" data-open-chapter-lab="' + escapeHtml(ch.id) + '" data-lab-target="' + escapeHtml(lab.id) + '">Open in Ch ' + pad2(lab.chapterNumber) + "</button>"
        : '<button type="button" class="btn-secondary" disabled>Ch ' + pad2(lab.chapterNumber) + "</button>";
      cards.push(
        '<article class="lab-gallery-card">' +
        '<div class="lab-gallery-top">' +
        '<span class="lab-badge">Ch ' + pad2(lab.chapterNumber) + " \u00B7 " + escapeHtml(lab.category) + "</span>" +
        "</div>" +
        '<h3 class="lab-gallery-title">' + escapeHtml(lab.title) + "</h3>" +
        '<p class="lab-gallery-desc">' + escapeHtml(lab.tagline) + "</p>" +
        '<div class="lab-gallery-actions">' +
        '<button type="button" class="btn-primary" data-launch-lab-modal="' + escapeHtml(lab.id) + '">Launch Lab</button>' +
        chBtn +
        "</div>" +
        "</article>"
      );
    }
    return cards.join("");
  }

  function renderLabsGalleryView() {
    runLabCleanups();
    elReadProgressBar.style.width = "0%";
    elViewRoot.innerHTML =
      '<section class="hero-card" style="margin-bottom:24px;">' +
      '<div class="hero-kicker">Hands-On Playground</div>' +
      '<h1 class="hero-title">All 10 Interactive Labs</h1>' +
      '<p class="hero-lead">Flip bits, bend Shannon entropy curves, build Huffman trees, zap Hamming codes with cosmic rays, watch Turing machines run, and race Big-O curves. Every lab runs 100% offline right here.</p>' +
      '<div class="hero-actions">' +
      '<button type="button" class="btn-secondary" id="labs-back-home">&larr; Back to Journey Map</button>' +
      "</div>" +
      "</section>" +
      '<div class="labs-grid">' + buildLabsGalleryCardsHtml() + "</div>";

    var backBtn = document.getElementById("labs-back-home");
    if (backBtn) {
      backBtn.addEventListener("click", function () {
        navigateTo("#home");
      });
    }
  }

  // ------------------------------------------------------------------------
  // Chapter Reading View + Lab Mount + Interactive Quiz
  // ------------------------------------------------------------------------
  function renderChapterView(chapterId, anchor) {
    runLabCleanups();

    var ch = chaptersById[chapterId];
    if (!ch) {
      elViewRoot.innerHTML =
        '<div class="empty-state">' +
        "<h2>Chapter Not Found</h2>" +
        "<p>That chapter isn't available yet. Return to the Journey Map to pick an available chapter.</p>" +
        '<button type="button" class="btn-primary" id="err-go-home">Back to Journey Map</button>' +
        "</div>";
      var btn = document.getElementById("err-go-home");
      if (btn) btn.addEventListener("click", function () { navigateTo("#home"); });
      return;
    }

    state.lastChapterId = ch.id;
    saveState();

    // Find prev / next chapters
    var chIdx = -1;
    for (var i = 0; i < CHAPTERS.length; i++) {
      if (CHAPTERS[i].id === ch.id) {
        chIdx = i;
        break;
      }
    }
    var prevCh = chIdx > 0 ? CHAPTERS[chIdx - 1] : null;
    var nextCh = chIdx >= 0 && chIdx < CHAPTERS.length - 1 ? CHAPTERS[chIdx + 1] : null;
    var isDone = Boolean(state.completed[ch.id]);

    // Meta pills
    var metaPills = [];
    if (ch.readingTime) {
      metaPills.push('<span class="meta-pill"><strong>Reading Time:</strong> ' + escapeHtml(ch.readingTime) + "</span>");
    }
    if (ch.prerequisites) {
      metaPills.push('<span class="meta-pill"><strong>Prerequisites:</strong> ' + escapeHtml(ch.prerequisites) + "</span>");
    }
    if (ch.wordCount) {
      metaPills.push('<span class="meta-pill">' + ch.wordCount.toLocaleString() + " words</span>");
    }
    if (ch.labs && ch.labs.length > 0) {
      var labMeta = findLabMeta(ch.labs[0]);
      metaPills.push(
        '<button type="button" class="meta-pill meta-pill-lab" id="jump-to-ch-lab">Interactive Lab: ' +
        escapeHtml(labMeta ? labMeta.title : ch.labs[0]) + " &darr;</button>"
      );
    }

    // Collapsible In-Chapter TOC
    var tocHtml = "";
    var headings = ch.headings || [];
    if (headings.length > 0) {
      var tocItems = [];
      for (var h = 0; h < headings.length; h++) {
        var hd = headings[h];
        var cls = hd.level === 3 ? ' class="chapter-toc-sub"' : "";
        tocItems.push(
          "<li><a href=\"#" + escapeHtml(hd.id) + '"' + cls + ' data-scroll-id="' + escapeHtml(hd.id) + '">' + escapeHtml(hd.text) + "</a></li>"
        );
      }
      tocHtml =
        '<details class="chapter-toc">' +
        "<summary>On This Page (" + headings.length + " sections)</summary>" +
        '<ul class="chapter-toc-list">' + tocItems.join("") + "</ul>" +
        "</details>";
    }

    // Prev / Next footer cards
    var prevCardHtml = prevCh
      ? '<button type="button" class="nav-card-btn" data-open-chapter="' + escapeHtml(prevCh.id) + '">' +
        '<span class="nav-card-dir">&larr; Previous Chapter</span>' +
        '<span class="nav-card-title">Ch ' + pad2(prevCh.number) + ": " + escapeHtml(prevCh.title) + "</span>" +
        "</button>"
      : '<button type="button" class="nav-card-btn" data-go-home="1">' +
        '<span class="nav-card-dir">&larr; Start</span>' +
        '<span class="nav-card-title">Back to Journey Map</span>' +
        "</button>";

    var nextCardHtml = nextCh
      ? '<button type="button" class="nav-card-btn is-next" data-open-chapter="' + escapeHtml(nextCh.id) + '">' +
        '<span class="nav-card-dir">Next Chapter &rarr;</span>' +
        '<span class="nav-card-title">Ch ' + pad2(nextCh.number) + ": " + escapeHtml(nextCh.title) + "</span>" +
        "</button>"
      : '<button type="button" class="nav-card-btn is-next" data-go-home="1">' +
        '<span class="nav-card-dir">Finish Line &rarr;</span>' +
        '<span class="nav-card-title">Return to Journey Map</span>' +
        "</button>";

    elViewRoot.innerHTML =
      '<article class="chapter-wrap">' +
      '<header class="chapter-hero">' +
      '<div class="chapter-breadcrumb">' +
      '<span class="part-pill">' + escapeHtml(ch.part) + "</span>" +
      '<span class="ch-num-label">Chapter ' + pad2(ch.number) + "</span>" +
      "</div>" +
      '<h1 class="chapter-h1">' + escapeHtml(ch.title) + "</h1>" +
      (metaPills.length ? '<div class="chapter-meta-pills">' + metaPills.join("") + "</div>" : "") +
      (ch.bigIdeaHtml
        ? '<div class="big-idea-banner">' +
          '<span class="big-idea-label">Big Idea in One Sentence</span>' +
          '<div class="big-idea-text">' + ch.bigIdeaHtml + "</div>" +
          "</div>"
        : "") +
      "</header>" +

      tocHtml +

      '<div class="chapter-body" id="chapter-body">' + ch.bodyHtml + "</div>" +

      '<footer class="chapter-footer">' +
      '<div class="complete-row">' +
      '<div class="complete-prompt">' +
      (isDone
        ? "<strong>Chapter completed!</strong> Nice work, Ryan. You can revisit anytime."
        : "<strong>Finished reading this chapter?</strong> Mark it complete to track your journey.") +
      "</div>" +
      '<button type="button" class="btn-complete' + (isDone ? " is-done" : "") + '" id="btn-toggle-complete">' +
      (isDone ? "\u2713 Completed" : "Mark Chapter Complete") +
      "</button>" +
      "</div>" +
      '<div class="prev-next-grid">' + prevCardHtml + nextCardHtml + "</div>" +
      "</footer>" +
      "</article>";

    // Wire up interactive labs inside the chapter
    var labMounts = elViewRoot.querySelectorAll(".lab-mount[data-lab]");
    for (var lm = 0; lm < labMounts.length; lm++) {
      var mountEl = labMounts[lm];
      var labId = mountEl.getAttribute("data-lab");
      mountLabInto(mountEl, labId, false);
    }

    // Wire up interactive quizzes inside the chapter
    var quizMount = elViewRoot.querySelector(".quiz-mount");
    if (ch.quizzes && ch.quizzes.length > 0) {
      if (!quizMount) {
        quizMount = document.createElement("div");
        quizMount.className = "quiz-mount";
        var bodyEl = document.getElementById("chapter-body");
        if (bodyEl) bodyEl.appendChild(quizMount);
      }
      renderQuizInto(quizMount, ch);
    }

    // Wire Jump-to-Lab pill
    var jumpLabBtn = document.getElementById("jump-to-ch-lab");
    if (jumpLabBtn) {
      jumpLabBtn.addEventListener("click", function () {
        var targetLab = elViewRoot.querySelector(".lab-mount");
        if (targetLab) targetLab.scrollIntoView({ behavior: "smooth", block: "start" });
      });
    }

    // Wire TOC smooth scroll links
    var tocLinks = elViewRoot.querySelectorAll("a[data-scroll-id]");
    for (var tl = 0; tl < tocLinks.length; tl++) {
      tocLinks[tl].addEventListener("click", function (ev) {
        ev.preventDefault();
        var sid = this.getAttribute("data-scroll-id");
        var target = document.getElementById(sid);
        if (target) target.scrollIntoView({ behavior: "smooth", block: "start" });
      });
    }

    // Wire Mark Complete toggle
    var completeBtn = document.getElementById("btn-toggle-complete");
    if (completeBtn) {
      completeBtn.addEventListener("click", function () {
        if (state.completed[ch.id]) {
          delete state.completed[ch.id];
        } else {
          state.completed[ch.id] = true;
        }
        saveState();
        var nowDone = Boolean(state.completed[ch.id]);
        completeBtn.classList.toggle("is-done", nowDone);
        completeBtn.textContent = nowDone ? "\u2713 Completed" : "Mark Chapter Complete";
        var promptEl = completeBtn.parentNode.querySelector(".complete-prompt");
        if (promptEl) {
          promptEl.innerHTML = nowDone
            ? "<strong>Chapter completed!</strong> Nice work, Ryan. You can revisit anytime."
            : "<strong>Finished reading this chapter?</strong> Mark it complete to track your journey.";
        }
        renderSidebar();
      });
    }

    // Scroll handling: jump to specific anchor/lab or top of chapter
    if (anchor) {
      setTimeout(function () {
        var target = null;
        if (anchor.indexOf("lab:") === 0) {
          var lid = anchor.slice(4);
          target = elViewRoot.querySelector('.lab-mount[data-lab="' + lid + '"]') || elViewRoot.querySelector(".lab-mount");
        } else {
          target = document.getElementById(anchor);
        }
        if (target) {
          target.scrollIntoView({ behavior: "smooth", block: "start" });
        } else {
          window.scrollTo({ top: 0, behavior: "auto" });
        }
      }, 40);
    } else {
      window.scrollTo({ top: 0, behavior: "auto" });
    }

    updateScrollProgress();
  }

  // ------------------------------------------------------------------------
  // Interactive Quiz Engine
  // ------------------------------------------------------------------------
  function renderQuizInto(container, ch) {
    var quizzes = ch.quizzes || [];
    if (!state.quizSolved[ch.id]) state.quizSolved[ch.id] = {};

    // Per-render local session state (hint visibility, revealed, wrong attempts)
    var localQ = {};
    for (var i = 0; i < quizzes.length; i++) {
      var qid = quizzes[i].id;
      localQ[qid] = {
        showHint: false,
        wrongPicks: {},
        solved: Boolean(state.quizSolved[ch.id][qid]),
        revealed: false
      };
    }

    function draw() {
      var solvedCount = 0;
      for (var s = 0; s < quizzes.length; s++) {
        if (localQ[quizzes[s].id].solved) solvedCount++;
      }

      var cardsHtml = ['<div class="quiz-stack">'];

      for (var i = 0; i < quizzes.length; i++) {
        var q = quizzes[i];
        var st = localQ[q.id];
        var isSolved = st.solved;
        var isRevealed = st.revealed;

        cardsHtml.push('<div class="quiz-card' + (isSolved ? " is-solved" : "") + '" data-qid="' + escapeHtml(q.id) + '">');
        cardsHtml.push(
          '<div class="quiz-card-header">' +
          '<span class="quiz-q-num">Question ' + q.number + " of " + quizzes.length + "</span>" +
          (isSolved ? '<span class="quiz-status-badge">\u2605 Solved</span>' : "") +
          "</div>"
        );
        cardsHtml.push('<div class="quiz-question">' + q.question + "</div>");
        cardsHtml.push('<div class="quiz-options">');

        var opts = q.options || [];
        for (var o = 0; o < opts.length; o++) {
          var cls = "quiz-option";
          var isRightOpt = o === q.correctIndex;
          if ((isSolved || isRevealed) && isRightOpt) {
            cls += " is-correct";
          } else if (st.wrongPicks[o]) {
            cls += " is-wrong";
          }
          var letter = OPTION_LETTERS[o] || String(o + 1);
          cardsHtml.push(
            '<button type="button" class="' + cls + '" data-quiz-pick="' + escapeHtml(q.id) + '" data-opt-idx="' + o + '"' +
            ((isSolved || isRevealed) ? " disabled" : "") + ">" +
            '<span class="quiz-opt-letter">' + letter + "</span>" +
            "<span>" + opts[o] + "</span>" +
            "</button>"
          );
        }
        cardsHtml.push("</div>");

        // Hint & Reveal controls
        if (!isSolved && !isRevealed) {
          cardsHtml.push('<div class="quiz-actions-row">');
          if (q.hint) {
            cardsHtml.push(
              '<button type="button" class="quiz-hint-btn" data-quiz-hint="' + escapeHtml(q.id) + '">' +
              (st.showHint ? "Hide Hint" : "Show Hint") +
              "</button>"
            );
          }
          if (Object.keys(st.wrongPicks).length > 0) {
            cardsHtml.push(
              '<button type="button" class="quiz-hint-btn" data-quiz-reveal="' + escapeHtml(q.id) + '">Reveal Answer &amp; Explanation</button>'
            );
          }
          cardsHtml.push("</div>");
        }

        if (st.showHint && q.hint && !isSolved && !isRevealed) {
          cardsHtml.push('<div class="quiz-feedback is-hint"><strong>Hint:</strong> ' + q.hint + "</div>");
        }

        if (!isSolved && !isRevealed && Object.keys(st.wrongPicks).length > 0) {
          cardsHtml.push(
            '<div class="quiz-feedback is-tryagain"><strong>Not quite \u2014 good try!</strong> Give another option a shot, or peek at the hint above.</div>'
          );
        }

        if (isSolved || isRevealed) {
          var lead = isSolved
            ? "<strong>Nice! You nailed it.</strong> "
            : "<strong>Here is how it works:</strong> ";
          cardsHtml.push(
            '<div class="quiz-feedback is-correct">' + lead + (q.explanation || "") + "</div>"
          );
        }

        cardsHtml.push("</div>");
      }

      // Chapter Quiz Mastery Banner
      var allMastered = quizzes.length > 0 && solvedCount === quizzes.length;
      cardsHtml.push(
        '<div class="quiz-mastery-banner' + (allMastered ? " is-mastered" : "") + '">' +
        '<div class="quiz-mastery-text">' +
        (allMastered
          ? "\u2605 Chapter Quiz Mastered! (" + solvedCount + " / " + quizzes.length + " solved)"
          : "Quiz Progress: " + solvedCount + " / " + quizzes.length + " mastered") +
        "</div>" +
        '<button type="button" class="quiz-hint-btn" data-quiz-reset="1">Reset Chapter Quiz</button>' +
        "</div>"
      );

      cardsHtml.push("</div>");
      container.innerHTML = cardsHtml.join("");
    }

    container.onclick = function (ev) {
      var pickBtn = ev.target.closest("[data-quiz-pick]");
      if (pickBtn) {
        var qid = pickBtn.getAttribute("data-quiz-pick");
        var optIdx = parseInt(pickBtn.getAttribute("data-opt-idx"), 10);
        var qObj = null;
        for (var i = 0; i < quizzes.length; i++) {
          if (quizzes[i].id === qid) { qObj = quizzes[i]; break; }
        }
        if (!qObj) return;
        if (optIdx === qObj.correctIndex) {
          localQ[qid].solved = true;
          state.quizSolved[ch.id][qid] = true;
          saveState();
          renderSidebar();
        } else {
          localQ[qid].wrongPicks[optIdx] = true;
        }
        draw();
        return;
      }

      var hintBtn = ev.target.closest("[data-quiz-hint]");
      if (hintBtn) {
        var hqid = hintBtn.getAttribute("data-quiz-hint");
        if (localQ[hqid]) {
          localQ[hqid].showHint = !localQ[hqid].showHint;
          draw();
        }
        return;
      }

      var revBtn = ev.target.closest("[data-quiz-reveal]");
      if (revBtn) {
        var rqid = revBtn.getAttribute("data-quiz-reveal");
        if (localQ[rqid]) {
          localQ[rqid].revealed = true;
          draw();
        }
        return;
      }

      var resetBtn = ev.target.closest("[data-quiz-reset]");
      if (resetBtn) {
        state.quizSolved[ch.id] = {};
        saveState();
        for (var r = 0; r < quizzes.length; r++) {
          var id = quizzes[r].id;
          localQ[id] = { showHint: false, wrongPicks: {}, solved: false, revealed: false };
        }
        renderSidebar();
        draw();
      }
    };

    draw();
  }

  // ------------------------------------------------------------------------
  // Quick Search Modal
  // ------------------------------------------------------------------------
  function openSearchModal() {
    elSearchModal.hidden = false;
    elSearchInput.value = "";
    renderSearchResults("");
    setTimeout(function () { elSearchInput.focus(); }, 20);
  }

  function closeSearchModal() {
    elSearchModal.hidden = true;
  }

  function renderSearchResults(rawQuery) {
    var q = (rawQuery || "").trim().toLowerCase();
    var matches = [];

    if (!q) {
      // Show quick browse list of chapters
      for (var i = 0; i < CHAPTERS.length; i++) {
        var c = CHAPTERS[i];
        matches.push({
          type: "chapter",
          chapterId: c.id,
          title: "Ch " + pad2(c.number) + ": " + c.title,
          badge: c.partShort || c.part,
          snippet: escapeHtml(c.bigIdea || "")
        });
      }
    } else {
      // Search interactive labs
      for (var l = 0; l < LABS_CATALOG.length; l++) {
        var lab = LABS_CATALOG[l];
        var labHay = (lab.title + " " + lab.tagline + " " + lab.category + " " + lab.id).toLowerCase();
        if (labHay.indexOf(q) !== -1) {
          matches.push({
            type: "lab",
            labId: lab.id,
            title: "Lab: " + lab.title,
            badge: "Ch " + pad2(lab.chapterNumber),
            snippet: highlightMatch(lab.tagline, q)
          });
        }
      }

      // Search chapters (title, bigIdea, headings, full searchText)
      for (var j = 0; j < CHAPTERS.length; j++) {
        var ch = CHAPTERS[j];
        var titleHit = (ch.title + " " + ch.fullTitle).toLowerCase().indexOf(q) !== -1;
        var bigHit = (ch.bigIdea || "").toLowerCase().indexOf(q) !== -1;
        var bodyText = ch.searchText || "";
        var bodyPos = bodyText.toLowerCase().indexOf(q);

        if (titleHit || bigHit || bodyPos !== -1) {
          var snip = "";
          if (bigHit || titleHit) {
            snip = highlightMatch(ch.bigIdea || bodyText.slice(0, 150), q);
          } else {
            var start = Math.max(0, bodyPos - 55);
            var end = Math.min(bodyText.length, bodyPos + q.length + 105);
            var chunk = (start > 0 ? "..." : "") + bodyText.slice(start, end) + (end < bodyText.length ? "..." : "");
            snip = highlightMatch(chunk, q);
          }
          matches.push({
            type: "chapter",
            chapterId: ch.id,
            title: "Ch " + pad2(ch.number) + ": " + ch.title,
            badge: ch.partShort || ch.part,
            snippet: snip
          });
        }
      }
    }

    if (matches.length === 0) {
      elSearchResults.innerHTML =
        '<div style="padding:24px;text-align:center;color:var(--text-muted);">No matches for <strong>' +
        escapeHtml(rawQuery) + "</strong>. Try terms like <em>entropy</em>, <em>Hamming</em>, <em>DFA</em>, <em>Turing</em>, or <em>NP</em>.</div>";
      return;
    }

    var out = [];
    var cap = Math.min(matches.length, 24);
    for (var m = 0; m < cap; m++) {
      var item = matches[m];
      var attrs =
        item.type === "lab"
          ? 'data-search-lab="' + escapeHtml(item.labId) + '"'
          : 'data-search-chapter="' + escapeHtml(item.chapterId) + '"';
      out.push(
        '<button type="button" class="search-result-btn" ' + attrs + ">" +
        '<div class="search-result-top">' +
        '<span class="lab-badge">' + escapeHtml(item.badge) + "</span>" +
        "<span>" + escapeHtml(item.title) + "</span>" +
        "</div>" +
        '<div class="search-result-snippet">' + item.snippet + "</div>" +
        "</button>"
      );
    }
    elSearchResults.innerHTML = out.join("");
  }

  function highlightMatch(text, query) {
    var raw = String(text || "");
    if (!query) return escapeHtml(raw);
    var escapedQ = query.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
    var re;
    try {
      re = new RegExp(escapedQ, "gi");
    } catch (_err) {
      return escapeHtml(raw);
    }
    var out = [];
    var lastIdx = 0;
    var m;
    while ((m = re.exec(raw)) !== null) {
      if (m[0].length === 0) break;
      if (m.index > lastIdx) {
        out.push(escapeHtml(raw.slice(lastIdx, m.index)));
      }
      out.push("<mark>" + escapeHtml(m[0]) + "</mark>");
      lastIdx = m.index + m[0].length;
    }
    if (lastIdx < raw.length) {
      out.push(escapeHtml(raw.slice(lastIdx)));
    }
    return out.join("");
  }

  // ------------------------------------------------------------------------
  // Quick Lab Sandbox Modal
  // ------------------------------------------------------------------------
  function openLabModal(labId) {
    cleanupModalLab();
    var meta = findLabMeta(labId);
    modalLabId = labId;
    var ch = meta ? chaptersByNum[meta.chapterNumber] : null;
    modalLabChapterId = ch ? ch.id : null;

    elLabModalBadge.textContent = meta
      ? "Ch " + pad2(meta.chapterNumber) + " \u00B7 " + meta.category
      : "Interactive Lab";
    elLabModalTitle.textContent = meta ? meta.title : labId;
    elBtnLabOpenChapter.hidden = !modalLabChapterId;

    elLabModal.hidden = false;
    mountLabInto(elLabModalMount, labId, true);
  }

  function closeLabModal() {
    cleanupModalLab();
    elLabModal.hidden = true;
    modalLabId = null;
    modalLabChapterId = null;
  }

  // ------------------------------------------------------------------------
  // Hash Routing
  // ------------------------------------------------------------------------
  function parseHash() {
    var raw = (window.location.hash || "").replace(/^#/, "");
    if (!raw || raw === "home") {
      return { view: "home", chapterId: null, anchor: null };
    }
    if (raw === "labs") {
      return { view: "labs", chapterId: null, anchor: null };
    }
    if (raw.indexOf("chapter/") === 0) {
      var rest = raw.slice("chapter/".length);
      var slash = rest.indexOf("/");
      if (slash !== -1) {
        return {
          view: "chapter",
          chapterId: decodeURIComponent(rest.slice(0, slash)),
          anchor: decodeURIComponent(rest.slice(slash + 1))
        };
      }
      return { view: "chapter", chapterId: decodeURIComponent(rest), anchor: null };
    }
    // Check if hash directly matches a chapter ID
    if (chaptersById[raw]) {
      return { view: "chapter", chapterId: raw, anchor: null };
    }
    return { view: "home", chapterId: null, anchor: null };
  }

  function navigateTo(hash) {
    closeMobileSidebar();
    if (window.location.hash === hash) {
      applyRoute();
    } else {
      window.location.hash = hash;
    }
  }

  function applyRoute() {
    closeLabModal();
    closeSearchModal();
    currentRoute = parseHash();

    if (currentRoute.view === "chapter") {
      renderChapterView(currentRoute.chapterId, currentRoute.anchor);
    } else if (currentRoute.view === "labs") {
      renderLabsGalleryView();
      window.scrollTo({ top: 0, behavior: "auto" });
    } else {
      renderHomeView();
      window.scrollTo({ top: 0, behavior: "auto" });
    }

    renderSidebar();
  }

  function updateScrollProgress() {
    if (currentRoute.view !== "chapter") {
      elReadProgressBar.style.width = "0%";
      return;
    }
    var doc = document.documentElement;
    var scrollTop = window.pageYOffset || doc.scrollTop || 0;
    var maxScroll = Math.max(1, doc.scrollHeight - window.innerHeight);
    var pct = Math.min(100, Math.max(0, (scrollTop / maxScroll) * 100));
    elReadProgressBar.style.width = pct.toFixed(1) + "%";
  }

  // ------------------------------------------------------------------------
  // Global Event Wiring
  // ------------------------------------------------------------------------
  elBtnSidebar.addEventListener("click", toggleSidebar);
  elSidebarBackdrop.addEventListener("click", closeMobileSidebar);

  elBtnHome.addEventListener("click", function () { navigateTo("#home"); });
  elNavHomeLink.addEventListener("click", function () { navigateTo("#home"); });
  elNavLabsLink.addEventListener("click", function () { navigateTo("#labs"); });

  elSidebarFilter.addEventListener("input", renderSidebar);

  elBtnTheme.addEventListener("click", function () {
    state.theme = state.theme === "dark" ? "light" : "dark";
    saveState();
    applyPreferences();
  });

  elBtnFontDec.addEventListener("click", function () {
    if (state.fontIndex > 0) {
      state.fontIndex--;
      saveState();
      applyPreferences();
    }
  });

  elBtnFontInc.addEventListener("click", function () {
    if (state.fontIndex < FONT_SCALES.length - 1) {
      state.fontIndex++;
      saveState();
      applyPreferences();
    }
  });

  elBtnFocus.addEventListener("click", function () {
    state.focusMode = !state.focusMode;
    saveState();
    applyPreferences();
  });

  // Search Modal listeners
  elBtnSearch.addEventListener("click", openSearchModal);
  elBtnSearchClose.addEventListener("click", closeSearchModal);
  elSearchModal.addEventListener("click", function (ev) {
    if (ev.target === elSearchModal) closeSearchModal();
  });
  elSearchInput.addEventListener("input", function () {
    renderSearchResults(elSearchInput.value);
  });
  elSearchResults.addEventListener("click", function (ev) {
    var chBtn = ev.target.closest("[data-search-chapter]");
    if (chBtn) {
      var cid = chBtn.getAttribute("data-search-chapter");
      closeSearchModal();
      navigateTo("#chapter/" + encodeURIComponent(cid));
      return;
    }
    var labBtn = ev.target.closest("[data-search-lab]");
    if (labBtn) {
      var lid = labBtn.getAttribute("data-search-lab");
      closeSearchModal();
      openLabModal(lid);
    }
  });

  // Lab Modal listeners
  elBtnLabClose.addEventListener("click", closeLabModal);
  elLabModal.addEventListener("click", function (ev) {
    if (ev.target === elLabModal) closeLabModal();
  });
  elBtnLabOpenChapter.addEventListener("click", function () {
    if (modalLabChapterId) {
      var targetHash = "#chapter/" + encodeURIComponent(modalLabChapterId) + (modalLabId ? "/lab:" + encodeURIComponent(modalLabId) : "");
      closeLabModal();
      navigateTo(targetHash);
    }
  });

  // Delegated navigation clicks in sidebar and main content
  document.addEventListener("click", function (ev) {
    var openCh = ev.target.closest("[data-open-chapter]");
    if (openCh) {
      navigateTo("#chapter/" + encodeURIComponent(openCh.getAttribute("data-open-chapter")));
      return;
    }

    var openChLab = ev.target.closest("[data-open-chapter-lab]");
    if (openChLab) {
      var cid = openChLab.getAttribute("data-open-chapter-lab");
      var lid = openChLab.getAttribute("data-lab-target") || "";
      navigateTo("#chapter/" + encodeURIComponent(cid) + (lid ? "/lab:" + encodeURIComponent(lid) : ""));
      return;
    }

    var launchLab = ev.target.closest("[data-launch-lab-modal]");
    if (launchLab) {
      openLabModal(launchLab.getAttribute("data-launch-lab-modal"));
      return;
    }

    var navChLink = ev.target.closest("a[data-nav-chapter]");
    if (navChLink) {
      ev.preventDefault();
      navigateTo("#chapter/" + encodeURIComponent(navChLink.getAttribute("data-nav-chapter")));
      return;
    }

    var goHome = ev.target.closest("[data-go-home]");
    if (goHome) {
      navigateTo("#home");
    }
  });

  // Keyboard shortcuts
  document.addEventListener("keydown", function (ev) {
    var tag = (ev.target && ev.target.tagName || "").toLowerCase();
    var inInput = tag === "input" || tag === "textarea" || (ev.target && ev.target.isContentEditable);

    if ((ev.ctrlKey || ev.metaKey) && ev.key.toLowerCase() === "k") {
      ev.preventDefault();
      if (elSearchModal.hidden) openSearchModal();
      else closeSearchModal();
      return;
    }

    if (ev.key === "Escape") {
      if (!elSearchModal.hidden) closeSearchModal();
      else if (!elLabModal.hidden) closeLabModal();
      else closeMobileSidebar();
      return;
    }

    if (!inInput && ev.key === "/") {
      ev.preventDefault();
      openSearchModal();
      return;
    }

    if (!inInput && !ev.ctrlKey && !ev.metaKey && !ev.altKey && ev.key.toLowerCase() === "b") {
      toggleSidebar();
    }
  });

  window.addEventListener("hashchange", applyRoute);
  window.addEventListener("scroll", updateScrollProgress, { passive: true });
  window.addEventListener("beforeunload", function () {
    runLabCleanups();
    cleanupModalLab();
  });

  // ------------------------------------------------------------------------
  // Boot Application
  // ------------------------------------------------------------------------
  applyPreferences();
  applyRoute();
})();
