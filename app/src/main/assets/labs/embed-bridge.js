(function () {
  "use strict";

  var params = new URLSearchParams(window.location.search || "");
  var hashStr = window.location.hash || "";
  var isEmbedded = params.get("embed") === "labs" || hashStr.indexOf("embed=labs") !== -1;
  if (!isEmbedded) {
    return;
  }

  var scriptEl =
    document.currentScript ||
    document.querySelector("script[data-rkr-lab]");
  var labSlug = (scriptEl && scriptEl.getAttribute("data-rkr-lab")) || "";

  var CONFIGS = {
    "theoretical-physics": {
      hide: "header.topbar, #sidebar, .sidebar, #sidebar-backdrop, .read-progress-track",
      css: ".app-shell { padding-top: 0 !important; } .main-stage { margin-left: 0 !important; padding-top: 18px !important; }",
      activate: "#tab-labs",
      themes: { light: "light", sepia: "sepia", dark: "dark" },
    },
    "psychology": {
      hide: "header.topbar",
      css: ".app-main { padding-top: 16px !important; }",
      activate: '[data-nav-tab="labs"]',
      pills: [
        { label: "Interactive Labs", selector: '[data-nav-tab="labs"]' },
        { label: "Practice Arena", selector: '[data-nav-tab="practice"]' },
      ],
      themes: { light: "daylight", sepia: "sepia", dark: "midnight" },
    },
    "mathematics": {
      hide: "header.topbar",
      css: ".app-main { padding-top: 16px !important; }",
      activate: '[data-view="labs"]',
      themes: { light: "light", sepia: "light", dark: "dark" },
    },
    "computation-info": {
      hide: "header.topbar, aside.sidebar, #sidebar-backdrop, .read-progress-track",
      css: ".app-shell { min-height: 100vh !important; } .main-content { padding-top: 18px !important; }",
      activate: "#nav-labs-link",
      themes: { light: "light", sepia: "light", dark: "dark" },
    },
    "cognitive-epistemology": {
      hide: "header.topbar, aside.sidebar, #sidebar-backdrop",
      css: ".main-area { margin-left: 0 !important; } .content-container { padding-top: 18px !important; }",
      activate: '[data-route="labs"]',
      themes: { light: "light", sepia: "light", dark: "dark" },
    },
    "probability-causality-decisions": {
      hide: "header.topbar, aside.sidebar, #sidebar-backdrop",
      css: ".main-column { margin-left: 0 !important; } .main-content { padding-top: 18px !important; }",
      activate: '[data-view="labs"]',
      pills: [
        { label: "Interactive Labs", selector: '[data-view="labs"]' },
        { label: "Mastery Quiz", selector: '[data-view="quiz"]' },
      ],
      bodyDarkClass: true,
    },
    "empirical-data-craft": {
      hide: "header.topbar, nav#sidebar, #scrim, aside#toc, .read-progress",
      css: ".layout, .layout.no-toc { display: block !important; min-height: 100vh !important; } .main { padding: 18px 24px 64px !important; } .view, .view.wide { max-width: 1120px !important; }",
      initialHash: "#/lab/1",
      pills: [
        { label: "Lab 1: Dartboard of Truth", hash: "#/lab/1" },
        { label: "Lab 2: Confounder Buster", hash: "#/lab/2" },
        { label: "Lab 3: P-Hacking Casino", hash: "#/lab/3" },
        { label: "Lab 4: Chart Lie Detector", hash: "#/lab/4" },
        { label: "Lab 5: Replication Simulator", hash: "#/lab/5" },
        { label: "Mastery Quiz", hash: "#/quiz" },
      ],
      themes: { light: "light", sepia: "light", dark: "dark" },
      dispatchThemeEvent: "edc-theme",
    },
    "neuroscience": {
      hide: "header.topbar, aside.sidebar, #sidebarBackdrop",
      css: ".main-column { margin-left: 0 !important; } .main-content { padding-top: 18px !important; }",
      activate: '[data-nav="lab1"]',
      pills: [
        { label: "Lab 1: Neuron Firing", selector: '[data-nav="lab1"]' },
        { label: "Lab 2: Brain Regions", selector: '[data-nav="lab2"]' },
        { label: "Lab 3: Circuits & Memory", selector: '[data-nav="lab3"]' },
        { label: "Lab 4: Quiz Arena", selector: '[data-nav="lab4"]' },
      ],
      themes: { light: "light", sepia: "light", dark: "dark" },
    },
    "world-history": {
      hide: "header.topbar, aside.sidebar, #sidebarBackdrop",
      css: ".main-wrap { margin-left: 0 !important; } .content-area { padding-top: 18px !important; }",
      activate: '[data-nav="timeline"]',
      pills: [
        { label: "Interactive Timeline", selector: '[data-nav="timeline"]' },
        { label: "Mastery Quiz", selector: '[data-nav="quiz"]' },
      ],
      themes: { light: "light", sepia: "sepia", dark: "dark" },
    },
    "philosophy": {
      standalone: true,
      themes: { light: "light", sepia: "light", dark: "dark" },
    },
    "institutional-history": {
      standalone: true,
      themes: { light: "light", sepia: "light", dark: "dark" },
    },
    "systems-dynamics": {
      standalone: true,
      cssVarsTheme: true,
      css: 'nav[aria-label="Lab Modules"] { overflow-x: visible !important; white-space: normal !important; } nav[aria-label="Lab Modules"] [role="tablist"] { display: flex !important; flex-wrap: wrap !important; }',
    },
    "rhetoric-writing-negotiation": {
      standalone: true,
      themes: { light: "light", sepia: "light", dark: "dark" },
    },
    "game-theory": {
      standalone: true,
      htmlDarkClass: true,
      css: 'nav[aria-label="Game Theory Labs"] { flex-wrap: wrap !important; overflow-x: visible !important; white-space: normal !important; }',
      themes: { light: "light", sepia: "light", dark: "dark" },
    },
    "applied-computing-ai": {
      standalone: true,
      css: '.tab-nav { flex-wrap: wrap !important; }',
      themes: { light: "light", sepia: "light", dark: "dark" },
    },
    "chemistry": {
      hide: "header.topbar, aside#sidebar, .sidebar-backdrop",
      css: ".workspace { min-height: 100vh !important; } .main-stage { padding-top: 16px !important; }",
      dynamicPillsFrom: "#labs-nav-list button",
      themes: { light: "light", sepia: "light", dark: "dark" },
    },
    "material-science": {
      hide: "header.site-header",
      css: ".main-content { padding-top: 14px !important; }",
      activate: "#nav-tab-labs",
      pills: [
        { label: "Interactive Labs", selector: "#nav-tab-labs" },
        { label: "Study & Quizzes", selector: "#nav-tab-study" },
      ],
      themes: { light: "light", sepia: "light", dark: "dark" },
    },
    "earth-energy-systems": {
      standalone: true,
      cssVarsTheme: true,
      css: 'nav.tab-strip { flex-wrap: wrap !important; overflow-x: visible !important; white-space: normal !important; }',
    },
    "genetics": {
      standalone: true,
      cssVarsTheme: true,
      css: 'nav[aria-label="Genetics Lab Modules"] [role="tablist"], nav[aria-label="Genetics Lab Modules"] > div { flex-wrap: wrap !important; overflow-x: visible !important; white-space: normal !important; }',
    },
    "evolutionary-biology": {
      standalone: true,
      themes: { light: "light", sepia: "light", dark: "dark" },
    },
    "ecology": {
      standalone: true,
      cssVarsTheme: true,
      css: '.tab-nav { flex-wrap: wrap !important; }',
    },
    "economics": {
      hide: "header.topbar, aside#sidebar, .sidebar-backdrop",
      css: ".workspace { margin-left: 0 !important; } .main-content { padding-top: 16px !important; }",
      activate: '[data-view="labs"]',
      pills: [
        { label: "Interactive Simulators", selector: '[data-view="labs"]' },
        { label: "Mastery Quiz", selector: '[data-view="quiz"]' },
      ],
      themes: { light: "light", sepia: "light", dark: "dark" },
    },
    "multimodal-representation-learning": {
      standalone: true,
      cssVarsTheme: true,
      dispatchThemeEvent: "themechange",
      css: 'nav[aria-label="Lab sections"] { overflow-x: visible !important; white-space: normal !important; } nav[aria-label="Lab sections"] [role="tablist"] { display: flex !important; flex-wrap: wrap !important; }',
    },
    "information-retrieval": {
      standalone: true,
      hide: "header.topbar .topbar-inner",
      css: '.tabs-wrap { padding-top: 8px !important; } .tabs-nav { flex-wrap: wrap !important; overflow-x: visible !important; }',
      themes: { light: "light", sepia: "light", dark: "dark" },
    },
    "academic-research-english": {
      standalone: true,
      hide: "header.site-header .header-top",
      css: ".header-inner { padding-top: 8px !important; } nav.tab-bar { flex-wrap: wrap !important; overflow-x: visible !important; }",
      themes: { light: "light", sepia: "light", dark: "dark" },
    },
  };

  var cfg = CONFIGS[labSlug] || {};

  function applyTheme(rawTheme) {
    var theme = rawTheme === "dark" || rawTheme === "sepia" ? rawTheme : "light";
    var html = document.documentElement;

    if (cfg.cssVarsTheme) {
      var varKeys = [
        "--background", "--foreground", "--card", "--card-border", "--border",
        "--secondary", "--secondary-foreground", "--muted-foreground", "--content",
        "--link", "--code-foreground", "--primary", "--primary-foreground",
        "--success", "--warning", "--error",
        "--chart-1", "--chart-2", "--chart-3", "--chart-4", "--chart-5", "--chart-6"
      ];
      if (theme === "dark") {
        html.style.setProperty("--background", "#111318");
        html.style.setProperty("--foreground", "#e6e8ec");
        html.style.setProperty("--card", "#1a1d24");
        html.style.setProperty("--card-border", "#2c313d");
        html.style.setProperty("--border", "#2c313d");
        html.style.setProperty("--secondary", "#222631");
        html.style.setProperty("--secondary-foreground", "#e2e8f0");
        html.style.setProperty("--muted-foreground", "#a0a8b8");
        html.style.setProperty("--content", "#151820");
        html.style.setProperty("--link", "#60a5fa");
        html.style.setProperty("--code-foreground", "#f1f5f9");
        html.style.setProperty("--primary", "#60a5fa");
        html.style.setProperty("--primary-foreground", "#0b1120");
        html.style.setProperty("--success", "#22c55e");
        html.style.setProperty("--warning", "#f59e0b");
        html.style.setProperty("--error", "#f87171");
        html.style.setProperty("--chart-1", "#60a5fa");
        html.style.setProperty("--chart-2", "#2dd4bf");
        html.style.setProperty("--chart-3", "#a78bfa");
        html.style.setProperty("--chart-4", "#fbbf24");
        html.style.setProperty("--chart-5", "#4ade80");
        html.style.setProperty("--chart-6", "#f472b6");
      } else if (theme === "sepia") {
        html.style.setProperty("--background", "#f4ecd8");
        html.style.setProperty("--foreground", "#2b2118");
        html.style.setProperty("--card", "#fbf6ea");
        html.style.setProperty("--card-border", "#d9cbb3");
        html.style.setProperty("--border", "#dfd2ba");
        html.style.setProperty("--secondary", "#ebe0ca");
        html.style.setProperty("--secondary-foreground", "#2b2118");
        html.style.setProperty("--muted-foreground", "#6b5947");
        html.style.setProperty("--content", "#efe6d2");
        html.style.setProperty("--link", "#1d4ed8");
        html.style.setProperty("--code-foreground", "#2b2118");
        html.style.setProperty("--primary", "#1d4ed8");
        html.style.setProperty("--primary-foreground", "#ffffff");
        html.style.setProperty("--success", "#15803d");
        html.style.setProperty("--warning", "#b45309");
        html.style.setProperty("--error", "#b91c1c");
        html.style.setProperty("--chart-1", "#1d4ed8");
        html.style.setProperty("--chart-2", "#0f766e");
        html.style.setProperty("--chart-3", "#6d28d9");
        html.style.setProperty("--chart-4", "#b45309");
        html.style.setProperty("--chart-5", "#15803d");
        html.style.setProperty("--chart-6", "#be185d");
      } else {
        varKeys.forEach(function (v) {
          html.style.removeProperty(v);
        });
      }
    } else if (cfg.bodyDarkClass) {
      if (document.body) {
        document.body.classList.toggle("dark", theme === "dark");
      }
      html.setAttribute("data-theme", theme === "dark" ? "dark" : "light");
    } else if (cfg.htmlDarkClass) {
      var mappedGt = (cfg.themes && cfg.themes[theme]) || "light";
      html.setAttribute("data-theme", mappedGt);
      html.classList.toggle("dark", mappedGt === "dark");
      html.classList.toggle("light", mappedGt !== "dark");
    } else if (cfg.themes) {
      var mapped = cfg.themes[theme] || cfg.themes.light || "light";
      html.setAttribute("data-theme", mapped);
    }

    if (cfg.dispatchThemeEvent) {
      try {
        window.dispatchEvent(new CustomEvent(cfg.dispatchThemeEvent, { detail: { theme: theme } }));
      } catch (err) {
        // ignore
      }
    }
  }

  function injectEmbedStyles() {
    var rules = [];
    if (cfg.hide) {
      rules.push(cfg.hide + " { display: none !important; }");
    }
    if (cfg.css) {
      rules.push(cfg.css);
    }
    rules.push(
      ".rkr-embed-pills { display: flex; flex-wrap: wrap; gap: 8px; padding: 10px 18px; border-bottom: 1px solid rgba(128,128,128,0.2); background: rgba(128,128,128,0.05); position: sticky; top: 0; z-index: 900; backdrop-filter: blur(8px); }" +
        ".rkr-embed-pill { appearance: none; border: 1px solid rgba(128,128,128,0.28); background: transparent; color: inherit; font: 600 13px/1.2 system-ui, -apple-system, sans-serif; padding: 6px 13px; border-radius: 999px; cursor: pointer; transition: all 0.15s ease; }" +
        ".rkr-embed-pill:hover { border-color: #2563eb; }" +
        ".rkr-embed-pill.active { background: #2563eb; border-color: #2563eb; color: #ffffff; }"
    );
    var style = document.createElement("style");
    style.id = "rkr-embed-bridge-style";
    style.textContent = rules.join("\n");
    (document.head || document.documentElement).appendChild(style);
  }

  function injectPillBar() {
    if (!cfg.pills || !cfg.pills.length || !document.body) return;
    if (document.getElementById("rkr-embed-pills")) return;

    var bar = document.createElement("div");
    bar.id = "rkr-embed-pills";
    bar.className = "rkr-embed-pills";

    var buttons = [];
    var hasHashPills = false;
    function syncHashPills() {
      var h = window.location.hash || "";
      cfg.pills.forEach(function (pill, idx) {
        if (!pill.hash) return;
        buttons[idx].classList.toggle("active", h === pill.hash);
      });
    }

    cfg.pills.forEach(function (pill, idx) {
      var btn = document.createElement("button");
      btn.type = "button";
      btn.className = "rkr-embed-pill" + (idx === 0 ? " active" : "");
      btn.textContent = pill.label;
      if (pill.hash) hasHashPills = true;
      btn.addEventListener("click", function () {
        if (pill.hash) {
          window.location.hash = pill.hash;
        } else if (pill.selector) {
          var target = document.querySelector(pill.selector);
          if (target) target.click();
        }
        buttons.forEach(function (b) { b.classList.remove("active"); });
        btn.classList.add("active");
      });
      buttons.push(btn);
      bar.appendChild(btn);
    });

    if (hasHashPills) {
      window.addEventListener("hashchange", syncHashPills);
      syncHashPills();
    }

    document.body.insertBefore(bar, document.body.firstChild);
  }

  function injectDynamicPills() {
    if (!cfg.dynamicPillsFrom || !document.body) return;
    var attempts = 0;
    var timer = setInterval(function () {
      attempts += 1;
      var sources = document.querySelectorAll(cfg.dynamicPillsFrom);
      if (sources && sources.length) {
        clearInterval(timer);
        if (document.getElementById("rkr-embed-pills")) return;
        var bar = document.createElement("div");
        bar.id = "rkr-embed-pills";
        bar.className = "rkr-embed-pills";
        var btns = [];
        sources.forEach(function (srcBtn, idx) {
          var btn = document.createElement("button");
          btn.type = "button";
          btn.className = "rkr-embed-pill" + (idx === 0 ? " active" : "");
          btn.textContent = (srcBtn.textContent || ("Lab " + (idx + 1))).replace(/\s+/g, " ").trim();
          btn.addEventListener("click", function () {
            srcBtn.click();
            btns.forEach(function (b) { b.classList.remove("active"); });
            btn.classList.add("active");
          });
          btns.push(btn);
          bar.appendChild(btn);
        });
        document.body.insertBefore(bar, document.body.firstChild);
        try {
          sources[0].click();
        } catch (err) {
          // ignore
        }
      } else if (attempts >= 35) {
        clearInterval(timer);
      }
    }, 60);
  }

  function activateLabView() {
    if (cfg.standalone || !cfg.activate) return;
    var attempts = 0;
    var maxAttempts = 30;
    var timer = setInterval(function () {
      attempts += 1;
      var target = document.querySelector(cfg.activate);
      if (target) {
        try {
          target.click();
        } catch (err) {
          // ignore
        }
        clearInterval(timer);
      } else if (attempts >= maxAttempts) {
        clearInterval(timer);
      }
    }, 60);
  }

  function bindMarkdownLinkForwarding() {
    document.addEventListener("click", function (ev) {
      var a = ev.target && ev.target.closest ? ev.target.closest("a[href]") : null;
      if (!a) return;
      var href = a.getAttribute("href") || "";
      if (!href || /^(?:https?:|mailto:|#)/i.test(href)) return;
      var clean = href.split("#")[0].split("?")[0];
      if (!/\.md$/i.test(clean)) return;
      var base = clean.split("/").pop().replace(/\.md$/i, "").toLowerCase();
      if (!base || !labSlug) return;
      ev.preventDefault();
      var targetHash = "#/course/" + labSlug + "/" + base;
      try {
        if (window.top && window.top !== window) {
          window.top.location.hash = targetHash;
        } else {
          window.location.href = "../../index.html" + targetHash;
        }
      } catch (err) {
        window.location.href = "../../index.html" + targetHash;
      }
    });
  }

  function init() {
    injectEmbedStyles();
    applyTheme(params.get("theme") || "light");
    if (cfg.initialHash && (!window.location.hash || window.location.hash === "#/home" || window.location.hash === "#")) {
      window.location.hash = cfg.initialHash;
    }
    injectPillBar();
    injectDynamicPills();
    activateLabView();
    bindMarkdownLinkForwarding();
  }

  window.addEventListener("message", function (ev) {
    if (ev && ev.data && ev.data.type === "rkr-theme" && ev.data.theme) {
      applyTheme(ev.data.theme);
    }
  });

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", init);
  } else {
    init();
  }
})();
