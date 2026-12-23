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
