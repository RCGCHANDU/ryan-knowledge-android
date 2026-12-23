(function () {
  var root = document.getElementById("card-root");
  var currentTheme = "light";
  var mermaidLoading = null;
  var mermaidSeq = 0;

  function postHeight() {
    var h = Math.ceil(root ? root.scrollHeight : document.body.scrollHeight);
    var msg = JSON.stringify({ type: "height", px: Math.max(120, h) });
    if (window.RkrBridge && typeof window.RkrBridge.postMessage === "function") {
      try { window.RkrBridge.postMessage(msg); } catch (e) {}
    }
    if (window.rkrNativeHeight && typeof window.rkrNativeHeight.onHeightChanged === "function") {
      try { window.rkrNativeHeight.onHeightChanged(Math.max(120, h)); } catch (e) {}
    }
  }

  function postNavigate(href) {
    if (!href) return;
    var msg = JSON.stringify({ type: "navigate", href: href });
    if (window.RkrBridge && typeof window.RkrBridge.postMessage === "function") {
      try {
        window.RkrBridge.postMessage(msg);
        return;
      } catch (e) {}
    }
    if (window.rkrNativeHeight && typeof window.rkrNativeHeight.onNavigate === "function") {
      try {
        window.rkrNativeHeight.onNavigate(href);
        return;
      } catch (e) {}
    }
    window.location.hash = href;
  }

  function applyTheme(themeKey, fontScalePct) {
    currentTheme = themeKey || "light";
    document.documentElement.dataset.theme = currentTheme;
    if (typeof fontScalePct === "number" && !isNaN(fontScalePct)) {
      var clamped = Math.max(85, Math.min(140, fontScalePct));
      var px = (17 * clamped) / 100;
      document.documentElement.style.setProperty("--reader-size", px.toFixed(1) + "px");
    }
    renderMermaidBlocks();
    setTimeout(postHeight, 40);
  }

  function renderMath() {
    if (!root || typeof window.renderMathInElement !== "function") return;
    try {
      window.renderMathInElement(root, {
        delimiters: [
          { left: "$$", right: "$$", display: true },
          { left: "$", right: "$", display: false }
        ],
        throwOnError: false,
        strict: "ignore"
      });
    } catch (e) {}
  }

  function ensureMermaidLoaded() {
    if (window.mermaid) return Promise.resolve(window.mermaid);
    if (mermaidLoading) return mermaidLoading;
    mermaidLoading = new Promise(function (resolve, reject) {
      var s = document.createElement("script");
      s.src = "/site/vendor/mermaid/mermaid.min.js";
      s.onload = function () { resolve(window.mermaid); };
      s.onerror = function (err) { mermaidLoading = null; reject(err); };
      document.head.appendChild(s);
    });
    return mermaidLoading;
  }

  function renderMermaidBlocks() {
    if (!root) return;
    var blocks = root.querySelectorAll("pre.mermaid");
    if (!blocks || blocks.length === 0) return;

    ensureMermaidLoaded().then(function (mermaid) {
      var isDark = currentTheme === "amoled";
      var isSepia = currentTheme === "sepia";
      mermaid.initialize({
        startOnLoad: false,
        securityLevel: "loose",
        theme: isDark ? "dark" : "neutral",
        themeVariables: isSepia ? {
          background: "#fbf6ea",
          primaryColor: "#ebe0ca",
          primaryTextColor: "#2b2118",
          lineColor: "#6b5947"
        } : undefined
      });
      blocks.forEach(function (pre) {
        var src = pre.getAttribute("data-mermaid-src");
        if (!src) {
          src = pre.textContent || "";
          pre.setAttribute("data-mermaid-src", src);
        }
        var id = "rkr-mmd-" + (++mermaidSeq);
        mermaid.render(id, src).then(function (out) {
          pre.innerHTML = out.svg;
          postHeight();
        }).catch(function () {
          pre.textContent = src;
        });
      });
    }).catch(function () {});
  }

  function findNextFeedback(listEl) {
    var sib = listEl.nextElementSibling;
    while (sib) {
      if (sib.classList && sib.classList.contains("rkr-quiz-feedback")) return sib;
      if (sib.tagName === "H2" || sib.tagName === "H3" || (sib.classList && sib.classList.contains("rkr-quiz-options"))) {
        return null;
      }
      sib = sib.nextElementSibling;
    }
    return null;
  }

  document.addEventListener("click", function (e) {
    // 1. Intercept same-document hash routes (#/course/... and #/labs/...)
    var link = e.target && e.target.closest ? e.target.closest("a[href]") : null;
    if (link) {
      var href = link.getAttribute("href") || "";
      if (href.indexOf("#/course/") === 0 || href.indexOf("#/labs/") === 0 ||
          href.indexOf("#/course/") !== -1 || href.indexOf("#/labs/") !== -1) {
        e.preventDefault();
        postNavigate(href);
        return;
      }
    }

    // 2. Interactive quiz option selection
    var optBtn = e.target && e.target.closest ? e.target.closest(".rkr-quiz-option") : null;
    if (optBtn) {
      var listEl = optBtn.closest(".rkr-quiz-options");
      if (!listEl) return;
      var allBtns = listEl.querySelectorAll(".rkr-quiz-option");
      var isCorrect = optBtn.getAttribute("data-correct") === "true";
      allBtns.forEach(function (btn) {
        btn.classList.remove("is-selected", "is-correct", "is-wrong");
        if (btn === optBtn) {
          btn.classList.add("is-selected", isCorrect ? "is-correct" : "is-wrong");
        } else if (!isCorrect && btn.getAttribute("data-correct") === "true") {
          btn.classList.add("is-correct");
        }
      });
      var feedback = findNextFeedback(listEl);
      if (feedback) {
        feedback.removeAttribute("hidden");
      }
      postHeight();
    }
  });

  window.__rkrApplyAppearance = applyTheme;

  window.__rkrRenderCard = function (payloadJson) {
    var payload = typeof payloadJson === "string" ? JSON.parse(payloadJson) : payloadJson;
    if (!root || !payload) return;
    currentTheme = payload.theme || currentTheme;
    document.documentElement.dataset.theme = currentTheme;
    if (typeof payload.fontScalePct === "number") {
      var px = (17 * Math.max(85, Math.min(140, payload.fontScalePct))) / 100;
      document.documentElement.style.setProperty("--reader-size", px.toFixed(1) + "px");
    }
    root.innerHTML = payload.html || "";
    if (payload.hasMath) {
      renderMath();
    }
    if (payload.hasMermaid || root.querySelector("pre.mermaid")) {
      renderMermaidBlocks();
    }
    if (payload.anchor) {
      var el = document.getElementById(payload.anchor);
      if (el && el.scrollIntoView) el.scrollIntoView({ behavior: "smooth", block: "start" });
    } else {
      window.scrollTo(0, 0);
    }
    postHeight();
    setTimeout(postHeight, 120);
  };

  if (typeof ResizeObserver === "function" && root) {
    var ro = new ResizeObserver(function () { postHeight(); });
    ro.observe(root);
  }
  window.addEventListener("load", function () {
    renderMath();
    renderMermaidBlocks();
    postHeight();
  });
})();
