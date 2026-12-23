/* ==========================================================================
   Complete Chemistry for Ryan — Interactive Study Studio Core (app.js)
   100% offline, zero CDN dependencies.
   ========================================================================== */

(function (global) {
  "use strict";

  const STORAGE = {
    COMPLETED: "ryanChem_completedChapters_v1",
    THEME: "ryanChem_theme_v1",
    FOCUS_MODE: "ryanChem_focusMode_v1",
    FONT_SIZE: "ryanChem_fontSize_v1",
    LAST_VIEW: "ryanChem_lastView_v1",
    COLLAPSED_PARTS: "ryanChem_collapsedParts_v1",
  };

  function readStorage(key, fallback) {
    try {
      const v = localStorage.getItem(key);
      return v !== null ? JSON.parse(v) : fallback;
    } catch (_e) {
      return fallback;
    }
  }

  function writeStorage(key, val) {
    try {
      localStorage.setItem(key, JSON.stringify(val));
    } catch (_e) {
      // Ignore storage errors in restricted contexts
    }
  }

  function escHtml(str) {
    return String(str)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;");
  }

  function slugify(str) {
    return String(str)
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-|-$/g, "");
  }

  // =========================================================================
  // OFFLINE LaTeX-TO-HTML MATH PRETTIFIER
  // =========================================================================
  const LATEX_SYMBOLS = {
    // Arrows
    rightarrow: "→",
    to: "→",
    longrightarrow: "⟶",
    leftarrow: "←",
    longleftarrow: "⟵",
    leftrightarrow: "↔",
    longleftrightarrow: "⟷",
    rightleftharpoons: "⇌",
    leftrightharpoons: "⇋",
    Rightarrow: "⇒",
    Longrightarrow: "⟹",
    implies: "⇒",
    Leftarrow: "⇐",
    Longleftarrow: "⟸",
    Leftrightarrow: "⇔",
    Longleftrightarrow: "⟺",
    iff: "⇔",
    uparrow: "↑",
    downarrow: "↓",
    // Operators & relations
    times: "×",
    cdot: "·",
    div: "÷",
    pm: "±",
    mp: "∓",
    approx: "≈",
    neq: "≠",
    ne: "≠",
    le: "≤",
    leq: "≤",
    ge: "≥",
    geq: "≥",
    ll: "≪",
    gg: "≫",
    equiv: "≡",
    propto: "∝",
    infty: "∞",
    sim: "~",
    circ: "°",
    degree: "°",
    partial: "∂",
    nabla: "∇",
    dots: "…",
    ldots: "…",
    cdots: "⋯",
    langle: "⟨",
    rangle: "⟩",
    lvert: "|",
    rvert: "|",
    lVert: "‖",
    rVert: "‖",
    mid: "|",
    sum: "∑",
    prime: "′",
    checkmark: "✓",
    // Greek letters
    alpha: "α",
    beta: "β",
    gamma: "γ",
    delta: "δ",
    Delta: "Δ",
    epsilon: "ε",
    varepsilon: "ε",
    zeta: "ζ",
    eta: "η",
    theta: "θ",
    Theta: "Θ",
    iota: "ι",
    kappa: "κ",
    lambda: "λ",
    Lambda: "Λ",
    mu: "μ",
    nu: "ν",
    xi: "ξ",
    pi: "π",
    Pi: "Π",
    rho: "ρ",
    sigma: "σ",
    Sigma: "Σ",
    tau: "τ",
    upsilon: "υ",
    phi: "φ",
    varphi: "φ",
    Phi: "Φ",
    chi: "χ",
    psi: "ψ",
    Psi: "Ψ",
    omega: "ω",
    Omega: "Ω",
    // Spacing
    quad: "\u2003",
    qquad: "\u2003\u2003",
  };

  const LATEX_FUNCS = new Set(["log", "ln", "sin", "cos", "tan", "exp", "lim", "max", "min", "pH", "pOH"]);

  function readBracedGroup(src, startIdx) {
    let i = startIdx;
    while (i < src.length && src[i] === " ") i++;
    if (i >= src.length) return { content: "", next: i };
    if (src[i] === "{") {
      let depth = 0;
      let start = i + 1;
      for (let j = i; j < src.length; j++) {
        if (src[j] === "\\" && j + 1 < src.length) {
          j++;
          continue;
        }
        if (src[j] === "{") depth++;
        else if (src[j] === "}") {
          depth--;
          if (depth === 0) {
            return { content: src.slice(start, j), next: j + 1 };
          }
        }
      }
      return { content: src.slice(start), next: src.length };
    }
    // Single command or single char
    if (src[i] === "\\") {
      const m = src.slice(i).match(/^\\[A-Za-z]+|^\\./);
      if (m) return { content: m[0], next: i + m[0].length };
    }
    return { content: src[i], next: i + 1 };
  }

  function formatChemExpr(ceText) {
    let s = escHtml(ceText.trim());
    s = s.replace(/<=>|<->/g, " ⇌ ").replace(/->/g, " → ").replace(/<-/g, " ← ");
    // Charge superscripts like Fe^2+, SO4^2-, Cl^-
    s = s.replace(/\^(\d*[+-])/g, "<sup>$1</sup>");
    // Numeric subscripts after letters or closing parens
    s = s.replace(/([A-Za-z\)])(\d+)/g, "$1<sub>$2</sub>");
    return `<span class="math-rm">${s}</span>`;
  }

  function renderLatexToHtml(tex) {
    let src = String(tex).trim();
    // Handle aligned / align environments cleanly
    src = src
      .replace(/\\begin\{aligned\*?\}|\\begin\{align\*?\}|\\begin\{array\}\{[^}]*\}/g, "")
      .replace(/\\end\{aligned\*?\}|\\end\{align\*?\}|\\end\{array\}/g, "")
      .replace(/(^|[^\\])&/g, "$1 ");

    let out = "";
    let i = 0;

    while (i < src.length) {
      const ch = src[i];

      // Handle explicit line breaks \\
      if (ch === "\\" && src[i + 1] === "\\") {
        out += "<br/>";
        i += 2;
        continue;
      }

      // Escaped single-char commands (\, \; \: \! \  \{ \} \% \_ \& \$)
      if (ch === "\\" && i + 1 < src.length && !/[A-Za-z]/.test(src[i + 1])) {
        const nxt = src[i + 1];
        if (nxt === "," || nxt === ":" || nxt === ";" || nxt === " ") out += "\u2009";
        else if (nxt === "!") out += "";
        else out += escHtml(nxt);
        i += 2;
        continue;
      }

      // Named LaTeX command
      if (ch === "\\") {
        const m = src.slice(i).match(/^\\([A-Za-z]+)/);
        if (m) {
          const cmd = m[1];
          i += m[0].length;

          if (cmd === "frac" || cmd === "dfrac" || cmd === "tfrac") {
            const num = readBracedGroup(src, i);
            const den = readBracedGroup(src, num.next);
            i = den.next;
            out += `<span class="math-frac"><span class="math-num">${renderLatexToHtml(num.content)}</span><span class="math-den">${renderLatexToHtml(den.content)}</span></span>`;
            continue;
          }
          if (cmd === "sqrt") {
            const grp = readBracedGroup(src, i);
            i = grp.next;
            out += `√<span class="math-sqrt">${renderLatexToHtml(grp.content)}</span>`;
            continue;
          }
          if (cmd === "text" || cmd === "operatorname") {
            const grp = readBracedGroup(src, i);
            i = grp.next;
            // Handle simple escaped chars inside \text{...} like \% or \_
            const cleanText = grp.content.replace(/\\([%_{}&$])/g, "$1");
            out += `<span class="math-rm">${escHtml(cleanText)}</span>`;
            continue;
          }
          if (cmd === "mathrm" || cmd === "mathit") {
            const grp = readBracedGroup(src, i);
            i = grp.next;
            out += `<span class="${cmd === "mathrm" ? "math-rm" : "math-var"}">${renderLatexToHtml(grp.content)}</span>`;
            continue;
          }
          if (cmd === "textbf" || cmd === "mathbf" || cmd === "boldsymbol" || cmd === "bm") {
            const grp = readBracedGroup(src, i);
            i = grp.next;
            out += `<strong class="math-rm">${renderLatexToHtml(grp.content)}</strong>`;
            continue;
          }
          if (cmd === "boxed") {
            const grp = readBracedGroup(src, i);
            i = grp.next;
            out += `<span style="display:inline-block;padding:2px 7px;border:1.5px solid currentColor;border-radius:5px;">${renderLatexToHtml(grp.content)}</span>`;
            continue;
          }
          if (cmd === "cancel") {
            const grp = readBracedGroup(src, i);
            i = grp.next;
            out += `<del style="opacity:0.65;">${renderLatexToHtml(grp.content)}</del>`;
            continue;
          }
          if (cmd === "ce") {
            const grp = readBracedGroup(src, i);
            i = grp.next;
            out += formatChemExpr(grp.content);
            continue;
          }
          if (cmd === "xrightarrow" || cmd === "xleftarrow" || cmd === "xrightleftharpoons") {
            // Skip optional [below]
            while (i < src.length && src[i] === " ") i++;
            if (src[i] === "[") {
              const closeB = src.indexOf("]", i);
              if (closeB !== -1) i = closeB + 1;
            }
            const grp = readBracedGroup(src, i);
            i = grp.next;
            const sym = cmd === "xleftarrow" ? "⟵" : cmd === "xrightleftharpoons" ? "⇌" : "⟶";
            out += `<span class="math-arrow-wrap"><span class="math-arrow-label">${renderLatexToHtml(grp.content)}</span><span>${sym}</span></span>`;
            continue;
          }
          if (cmd === "left" || cmd === "right" || cmd === "big" || cmd === "Big" || cmd === "displaystyle") {
            continue;
          }
          if (cmd === "overline" || cmd === "bar") {
            const grp = readBracedGroup(src, i);
            i = grp.next;
            out += `<span style="text-decoration:overline;">${renderLatexToHtml(grp.content)}</span>`;
            continue;
          }
          if (LATEX_FUNCS.has(cmd)) {
            out += `<span class="math-rm">${escHtml(cmd)}</span>`;
            continue;
          }
          if (Object.prototype.hasOwnProperty.call(LATEX_SYMBOLS, cmd)) {
            out += LATEX_SYMBOLS[cmd];
            continue;
          }
          // Unknown command fallback: show readable text
          out += escHtml(cmd);
          continue;
        }
      }

      // Superscript ^
      if (ch === "^") {
        const grp = readBracedGroup(src, i + 1);
        i = grp.next;
        const inner = grp.content.trim();
        if (inner === "\\circ" || inner === "\\degree") {
          out += "°";
        } else if (inner === "\\prime") {
          out += "′";
        } else {
          out += `<sup>${renderLatexToHtml(inner)}</sup>`;
        }
        continue;
      }

      // Subscript _
      if (ch === "_") {
        const grp = readBracedGroup(src, i + 1);
        i = grp.next;
        out += `<sub>${renderLatexToHtml(grp.content)}</sub>`;
        continue;
      }

      // Bare grouping braces { ... } — unwrap cleanly (handles 1{,}000 -> 1,000)
      if (ch === "{") {
        const grp = readBracedGroup(src, i);
        i = grp.next;
        out += renderLatexToHtml(grp.content);
        continue;
      }

      if (ch === "}") {
        i++;
        continue;
      }

      if (ch === "-") {
        out += "−";
        i++;
        continue;
      }

      if (ch === "~") {
        out += "&nbsp;";
        i++;
        continue;
      }

      // Italicize single isolated Latin variable letters unless part of a multi-letter word
      if (/[A-Za-z]/.test(ch)) {
        let j = i;
        while (j < src.length && /[A-Za-z]/.test(src[j])) j++;
        const word = src.slice(i, j);
        i = j;
        if (word.length === 1) {
          out += `<span class="math-var">${escHtml(word)}</span>`;
        } else {
          out += `<span class="math-rm">${escHtml(word)}</span>`;
        }
        continue;
      }

      out += escHtml(ch);
      i++;
    }

    return out;
  }

  // =========================================================================
  // OFFLINE MERMAID DIAGRAM VISUALIZER
  // =========================================================================
  function cleanMermaidLabel(raw) {
    let s = raw.trim();
    if ((s.startsWith('"') && s.endsWith('"')) || (s.startsWith("'") && s.endsWith("'"))) {
      s = s.slice(1, -1);
    }
    return escHtml(s).replace(/&lt;br\s*\/?&gt;/gi, "<br/>");
  }

  function renderMermaidOffline(code) {
    const lines = code
      .split("\n")
      .map((l) => l.trim())
      .filter((l) => l && !l.startsWith("%%"));

    const first = (lines[0] || "").toLowerCase();
    const isFlow = first.startsWith("flowchart") || first.startsWith("graph");
    const isHoriz = /\b(lr|rl)\b/i.test(lines[0] || "");

    if (!isFlow) {
      return `
        <div class="mermaid-card">
          <div class="mermaid-card-head"><span>Concept Diagram</span><span>Offline Diagram View</span></div>
          <pre style="margin:0;"><code>${escHtml(code)}</code></pre>
        </div>
      `;
    }

    const nodes = new Map(); // id -> { label, isDecision }
    const mainEdges = [];
    const dashedEdges = [];

    function parseNodeToken(tok) {
      const t = tok.trim();
      const m = t.match(/^([A-Za-z0-9_]+)\s*(?:(\[)\s*([\s\S]+?)\s*\]|(\()\s*([\s\S]+?)\s*\)|(\{)\s*([\s\S]+?)\s*\})?$/);
      if (!m) return null;
      const id = m[1];
      const lbl = m[3] || m[5] || m[7];
      const isDecision = Boolean(m[6]);
      if (lbl) {
        nodes.set(id, { label: cleanMermaidLabel(lbl), isDecision });
      } else if (!nodes.has(id)) {
        nodes.set(id, { label: escHtml(id), isDecision: false });
      }
      return id;
    }

    for (let k = 1; k < lines.length; k++) {
      const line = lines[k];
      if (/^(subgraph|end|style|classDef|class|linkStyle|direction)\b/i.test(line)) continue;

      // Dashed labeled edge: A -. "label" .-> B  or A -.-> B
      let m = line.match(/^(.+?)\s*-\.\s*"?([^".]*)"?\s*\.->\s*(.+)$/);
      if (m) {
        const from = parseNodeToken(m[1]);
        const to = parseNodeToken(m[3]);
        if (from && to) dashedEdges.push({ from, to, label: m[2].trim() });
        continue;
      }

      // Solid edge with |label| or -- label --> or simple -->
      m = line.match(/^(.+?)\s*(?:-->\|([^|]+)\||--\s*"?([^"-]+?)"?\s*-->|-->|==>)\s*(.+)$/);
      if (m) {
        const from = parseNodeToken(m[1]);
        const to = parseNodeToken(m[4]);
        const label = (m[2] || m[3] || "").trim();
        if (from && to) mainEdges.push({ from, to, label });
        continue;
      }

      // Standalone node definition
      parseNodeToken(line);
    }

    if (nodes.size === 0) {
      return `
        <div class="mermaid-card">
          <div class="mermaid-card-head"><span>Visual Diagram</span><span>Offline View</span></div>
          <pre style="margin:0;"><code>${escHtml(code)}</code></pre>
        </div>
      `;
    }

    const nodeHtml = (id, extraCls = "") => {
      const info = nodes.get(id) || { label: escHtml(id), isDecision: false };
      return `<div class="mermaid-node ${info.isDecision ? "decision-node" : ""} ${extraCls}">${info.label}</div>`;
    };

    // Build adjacency structures for solid edges
    const mainNodeSet = new Set();
    const outMap = new Map();
    const inCount = new Map();
    mainEdges.forEach((e) => {
      mainNodeSet.add(e.from);
      mainNodeSet.add(e.to);
      if (!outMap.has(e.from)) outMap.set(e.from, []);
      outMap.get(e.from).push(e);
      inCount.set(e.to, (inCount.get(e.to) || 0) + 1);
      if (!inCount.has(e.from)) inCount.set(e.from, 0);
    });

    const mainIds = mainNodeSet.size ? Array.from(mainNodeSet) : Array.from(nodes.keys());
    const sideNodeIds = new Set();
    dashedEdges.forEach((e) => {
      if (!mainNodeSet.has(e.from)) sideNodeIds.add(e.from);
    });

    // Detect graph topology: bidirectional hub, pure linear chain, pure tree, or multi-parent DAG
    const hasReverseEdge = mainEdges.some((e) => mainEdges.some((e2) => e2.from === e.to && e2.to === e.from));
    const maxOut = Math.max(0, ...mainIds.map((id) => (outMap.get(id) || []).length));
    const maxIn = Math.max(0, ...mainIds.map((id) => inCount.get(id) || 0));
    const roots = mainIds.filter((id) => (inCount.get(id) || 0) === 0);

    let diagramBody = "";

    if (hasReverseEdge) {
      // Archetype 3: Bidirectional Hub-and-Spoke (e.g., Ch 9 Mole Map)
      const deg = new Map();
      mainEdges.forEach((e) => {
        deg.set(e.from, (deg.get(e.from) || 0) + 1);
        deg.set(e.to, (deg.get(e.to) || 0) + 1);
      });
      const hubId = mainIds.slice().sort((a, b) => (deg.get(b) || 0) - (deg.get(a) || 0))[0];
      const spokeIds = mainIds.filter((id) => id !== hubId);
      const hubLabel = (nodes.get(hubId) || { label: hubId }).label;

      const spokesHtml = spokeIds
        .map((sid) => {
          const sLabel = (nodes.get(sid) || { label: sid }).label;
          const fromHub = mainEdges.filter((e) => e.from === hubId && e.to === sid);
          const toHub = mainEdges.filter((e) => e.from === sid && e.to === hubId);
          const dirLines = [
            ...fromHub.map((e) => `<div class="mermaid-spoke-dir"><strong>From center:</strong> ${e.label ? escHtml(e.label) + " →" : "→"}</div>`),
            ...toHub.map((e) => `<div class="mermaid-spoke-dir"><strong>Back to center:</strong> ${e.label ? escHtml(e.label) + " →" : "→"}</div>`),
          ].join("");
          return `
            <div class="mermaid-spoke-card">
              <div style="font-weight:800;font-size:0.9rem;color:var(--accent-text);">${sLabel}</div>
              ${dirLines}
            </div>
          `;
        })
        .join("");

      diagramBody = `
        <div class="mermaid-tree">
          <div class="mermaid-node decision-node" style="font-size:0.96rem;">${hubLabel}</div>
          <div class="mermaid-hub-grid">${spokesHtml}</div>
        </div>
      `;
    } else if (maxOut <= 1 && maxIn <= 1 && roots.length === 1) {
      // Archetype 1: True Linear Chain (follow real outgoing edges only!)
      const chain = [];
      const seen = new Set();
      let cur = roots[0];
      while (cur && !seen.has(cur)) {
        seen.add(cur);
        chain.push(cur);
        const outs = outMap.get(cur) || [];
        cur = outs.length ? outs[0].to : null;
      }
      let flowHtml = "";
      chain.forEach((id, idx) => {
        flowHtml += nodeHtml(id);
        if (idx < chain.length - 1) {
          const edge = (outMap.get(id) || []).find((e) => e.to === chain[idx + 1]);
          const edgeLbl = edge && edge.label ? `<span class="mermaid-edge-label">${escHtml(edge.label)}</span>` : "";
          flowHtml += `<div class="mermaid-edge">${edgeLbl}<span>${isHoriz ? "→" : "↓"}</span></div>`;
        }
      });
      diagramBody = `<div class="mermaid-flow ${isHoriz ? "horizontal" : ""}">${flowHtml}</div>`;
    } else if (maxIn <= 1 && roots.length >= 1) {
      // Archetype 2: Pure Branching Tree / Decision Tree (never draws fake sibling arrows!)
      function renderTreeNode(id, visited) {
        if (visited.has(id)) return nodeHtml(id);
        const nextVisited = new Set(visited);
        nextVisited.add(id);
        const children = outMap.get(id) || [];
        if (children.length === 0) return nodeHtml(id);

        if (children.length === 1) {
          const e = children[0];
          const edgeLbl = e.label ? `<span class="mermaid-edge-label">${escHtml(e.label)}</span>` : "";
          return `
            <div class="mermaid-tree">
              ${nodeHtml(id)}
              <div class="mermaid-edge">${edgeLbl}<span>↓</span></div>
              ${renderTreeNode(e.to, nextVisited)}
            </div>
          `;
        }

        const branchesHtml = children
          .map((e) => {
            const edgeLbl = e.label ? `<span class="mermaid-edge-label">${escHtml(e.label)}</span>` : "";
            return `
              <div class="mermaid-branch">
                <div class="mermaid-edge">${edgeLbl}<span>↓</span></div>
                ${renderTreeNode(e.to, nextVisited)}
              </div>
            `;
          })
          .join("");

        return `
          <div class="mermaid-tree">
            ${nodeHtml(id)}
            <div class="mermaid-branches">${branchesHtml}</div>
          </div>
        `;
      }

      diagramBody = roots.map((r) => renderTreeNode(r, new Set())).join("");
    } else {
      // Archetype 4: Converging / Multi-Parent Layered DAG (Ch 11 Stoichiometry, Ch 24 Grand Map)
      const depth = new Map();
      mainIds.forEach((id) => depth.set(id, 0));
      for (let pass = 0; pass < mainIds.length; pass++) {
        let changed = false;
        mainEdges.forEach((e) => {
          const nextD = (depth.get(e.from) || 0) + 1;
          if (nextD > (depth.get(e.to) || 0)) {
            depth.set(e.to, nextD);
            changed = true;
          }
        });
        if (!changed) break;
      }

      const maxLayer = Math.max(0, ...Array.from(depth.values()));
      const layersHtml = [];
      for (let lvl = 0; lvl <= maxLayer; lvl++) {
        const layerNodes = mainIds.filter((id) => (depth.get(id) || 0) === lvl);
        if (!layerNodes.length) continue;
        const cards = layerNodes
          .map((id) => {
            const info = nodes.get(id) || { label: escHtml(id) };
            const outs = outMap.get(id) || [];
            const linksHtml = outs.length
              ? `<div class="mermaid-dag-edges">${outs
                  .map((e) => {
                    const targetTitle = ((nodes.get(e.to) || { label: e.to }).label).replace(/<br\s*\/?>/gi, " ");
                    const shortTarget = targetTitle.split(" - ")[0];
                    const lbl = e.label ? `<strong>${escHtml(e.label)}</strong> ` : "";
                    return `<div>→ ${lbl}${shortTarget}</div>`;
                  })
                  .join("")}</div>`
              : "";
            return `
              <div class="mermaid-dag-node-card">
                <div class="mermaid-dag-title">${info.label}</div>
                ${linksHtml}
              </div>
            `;
          })
          .join("");
        layersHtml.push(`<div class="mermaid-dag-row">${cards}</div>`);
        if (lvl < maxLayer) {
          layersHtml.push(`<div class="mermaid-edge"><span>↓</span></div>`);
        }
      }
      diagramBody = `<div class="mermaid-dag-layers">${layersHtml.join("")}</div>`;
    }

    let sideHtml = "";
    if (sideNodeIds.size > 0) {
      const cards = Array.from(sideNodeIds)
        .map((sid) => {
          const edge = dashedEdges.find((e) => e.from === sid);
          const tag = edge && edge.label ? `<div style="font-size:0.72rem;color:var(--blue);margin-bottom:3px;">✦ ${escHtml(edge.label)}</div>` : "";
          return `<div class="mermaid-node side-node">${tag}${(nodes.get(sid) || { label: sid }).label}</div>`;
        })
        .join("");
      sideHtml = `<div class="mermaid-side-links">${cards}</div>`;
    }

    return `
      <div class="mermaid-card">
        <div class="mermaid-card-head">
          <span>Visual Concept Map</span>
          <span>Offline Diagram Renderer</span>
        </div>
        ${diagramBody}
        ${sideHtml}
        <details class="mermaid-source-toggle">
          <summary>View raw diagram source</summary>
          <div class="details-body"><pre style="margin:0;"><code>${escHtml(code)}</code></pre></div>
        </details>
      </div>
    `;
  }

  // =========================================================================
  // ROCK-SOLID OFFLINE MARKDOWN RENDERER
  // Supports headings, callout blockquotes, tables, nested lists, <details>,
  // code/ASCII blocks, Mermaid cards, $$...$$ display math, $...$ inline math
  // =========================================================================
  function renderInline(text) {
    if (!text) return "";

    const tokens = [];
    function stash(html) {
      const id = `\u0001TK${tokens.length}\u0001`;
      tokens.push(html);
      return id;
    }

    let s = String(text);

    // 1. Protect escaped currency \$ before math parsing
    s = s.replace(/\\\$/g, "\u0002ESC_DOLLAR\u0002");

    // 2. Protect inline code `...` FIRST
    s = s.replace(/`([^`\n]+)`/g, (_m, code) => stash(`<code>${escHtml(code.replace(/\u0002ESC_DOLLAR\u0002/g, "$"))}</code>`));

    // 3. Protect inline display math $$...$$ if embedded in a paragraph/list item
    s = s.replace(/\$\$([\s\S]+?)\$\$/g, (_m, tex) =>
      stash(`<div class="math-display">${renderLatexToHtml(tex.replace(/\u0002ESC_DOLLAR\u0002/g, "$"))}</div>`)
    );

    // 4. Protect inline math $...$ (must not start/end with space unless single char, no newlines)
    s = s.replace(/\$(?!\s)([^$\n]+?)(?<!\s)\$/g, (_m, tex) =>
      stash(`<span class="math-inline">${renderLatexToHtml(tex.replace(/\u0002ESC_DOLLAR\u0002/g, "$"))}</span>`)
    );

    // 5. Preserve safe inline HTML tags (<br>, <sup>, <sub>) before escaping
    s = s.replace(/<br\s*\/?>/gi, () => stash("<br/>"));
    s = s.replace(/<sup>([\s\S]*?)<\/sup>/gi, (_m, inner) => stash(`<sup>${escHtml(inner)}</sup>`));
    s = s.replace(/<sub>([\s\S]*?)<\/sub>/gi, (_m, inner) => stash(`<sub>${escHtml(inner)}</sub>`));

    // 6. Escape remaining HTML safely (zero XSS!)
    s = escHtml(s);

    // 7. Markdown links [label](href)
    s = s.replace(/\[([^\]]+)\]\(([^)\s]+)\)/g, (_m, label, href) => {
      const cleanHref = href.replace(/&amp;/g, "&");
      const renderedLabel = label; // already escaped, inline formatting below applies
      if (/(^|\/)interactive-app\/index\.html(#.*)?$/i.test(cleanHref) && !/^https?:\/\//i.test(cleanHref)) {
        return stash(`<a href="#studio-home" data-app-link="home">${renderInlineFormattingOnly(renderedLabel, tokens)}</a>`);
      }
      if (/\.md(#.*)?$/i.test(cleanHref) && !/^https?:\/\//i.test(cleanHref)) {
        return stash(`<a href="#chapter-link" data-md-link="${escHtml(cleanHref)}">${renderInlineFormattingOnly(renderedLabel, tokens)}</a>`);
      }
      if (/^https?:\/\//i.test(cleanHref)) {
        return stash(`<a href="${escHtml(cleanHref)}" target="_blank" rel="noopener noreferrer">${renderInlineFormattingOnly(renderedLabel, tokens)}</a>`);
      }
      return stash(`<a href="${escHtml(cleanHref)}">${renderInlineFormattingOnly(renderedLabel, tokens)}</a>`);
    });

    // 8. Emphasis & strikethrough
    s = renderInlineFormattingOnly(s, tokens);

    // 9. Restore escaped literal $
    s = s.replace(/\u0002ESC_DOLLAR\u0002/g, "$");

    // 10. Restore stashed HTML tokens (multi-pass in case nested inside links)
    let guard = 0;
    while (s.includes("\u0001TK") && guard < 6) {
      s = s.replace(/\u0001TK(\d+)\u0001/g, (_m, idx) => tokens[Number(idx)] || "");
      guard++;
    }

    return s;
  }

  function renderInlineFormattingOnly(s, _tokens) {
    let out = s;
    out = out.replace(/\*\*\*((?:(?!\*\*\*).)+?)\*\*\*/g, "<strong><em>$1</em></strong>");
    out = out.replace(/\*\*((?:(?!\*\*).)+?)\*\*/g, "<strong>$1</strong>");
    out = out.replace(/~~([^~]+)~~/g, "<del>$1</del>");
    out = out.replace(/(^|[^*])\*([^*\n]+)\*(?!\*)/g, "$1<em>$2</em>");
    // Underscore italics only at word boundaries so snake_case or Z_eff stays intact
    out = out.replace(/(^|[\s(\[])_([^_\n]+)_(?=$|[\s).,!?:;\]])/g, "$1<em>$2</em>");
    return out;
  }

  function isTableSeparator(line) {
    return /^\s*\|?\s*:?-+:?\s*(\|\s*:?-+:?\s*)+\|?\s*$/.test(line);
  }

  function splitTableRow(line) {
    let trimmed = line.trim();
    if (trimmed.startsWith("|")) trimmed = trimmed.slice(1);
    if (trimmed.endsWith("|")) trimmed = trimmed.slice(0, -1);
    // Split on unescaped pipes that are NOT inside inline code `...` or inline math $...$
    const cells = [];
    let cur = "";
    let inCode = false;
    let inMath = false;
    for (let i = 0; i < trimmed.length; i++) {
      const ch = trimmed[i];
      if (ch === "\\" && i + 1 < trimmed.length) {
        if (trimmed[i + 1] === "|") {
          cur += "|";
          i++;
          continue;
        }
        cur += ch + trimmed[i + 1];
        i++;
        continue;
      }
      if (ch === "`" && !inMath) {
        inCode = !inCode;
        cur += ch;
        continue;
      }
      if (ch === "$" && !inCode) {
        inMath = !inMath;
        cur += ch;
        continue;
      }
      if (ch === "|" && !inCode && !inMath) {
        cells.push(cur.trim());
        cur = "";
      } else {
        cur += ch;
      }
    }
    cells.push(cur.trim());
    return cells;
  }

  function renderMarkdown(mdText) {
    if (!mdText) return "";
    const text = String(mdText).replace(/\r\n/g, "\n").replace(/\r/g, "\n");
    const lines = text.split("\n");
    const htmlParts = [];
    let i = 0;

    while (i < lines.length) {
      const line = lines[i];
      const trimmed = line.trim();

      // Blank line
      if (!trimmed) {
        i++;
        continue;
      }

      // 1. Fenced code block (``` or ~~~)
      const fenceMatch = line.match(/^\s*(```|~~~)\s*([A-Za-z0-9_-]*)\s*$/);
      if (fenceMatch) {
        const fence = fenceMatch[1];
        const lang = (fenceMatch[2] || "").toLowerCase();
        const buf = [];
        i++;
        while (i < lines.length && !new RegExp(`^\\s*${fence}\\s*$`).test(lines[i])) {
          buf.push(lines[i]);
          i++;
        }
        if (i < lines.length) i++; // consume closing fence
        const codeStr = buf.join("\n");
        if (lang === "mermaid") {
          htmlParts.push(renderMermaidOffline(codeStr));
        } else {
          htmlParts.push(`<pre><code class="lang-${escHtml(lang || "text")}">${escHtml(codeStr)}</code></pre>`);
        }
        continue;
      }

      // 2. <details> ... </details> spoiler block with recursive Markdown inside!
      if (/^<details\b[^>]*>/i.test(trimmed)) {
        const detailLines = [];
        let depth = 0;
        while (i < lines.length) {
          const cur = lines[i];
          const opens = (cur.match(/<details\b[^>]*>/gi) || []).length;
          const closes = (cur.match(/<\/details>/gi) || []).length;
          depth += opens - closes;
          detailLines.push(cur);
          i++;
          if (depth <= 0) break;
        }
        const rawBlock = detailLines.join("\n");
        const inner = rawBlock
          .replace(/^[\s\S]*?<details\b[^>]*>/i, "")
          .replace(/<\/details>\s*$/i, "");

        let summaryHtml = "Click to reveal details";
        let bodyMd = inner;
        const sumMatch = inner.match(/<summary\b[^>]*>([\s\S]*?)<\/summary>/i);
        if (sumMatch) {
          summaryHtml = renderInline(sumMatch[1].trim());
          bodyMd = inner.slice(sumMatch.index + sumMatch[0].length);
        }
        htmlParts.push(
          `<details><summary>${summaryHtml}</summary><div class="details-body">${renderMarkdown(bodyMd.trim())}</div></details>`
        );
        continue;
      }

      // 3. Display Math Block $$...$$ (single line or multi-line)
      if (trimmed.startsWith("$$")) {
        if (trimmed.length > 4 && trimmed.endsWith("$$")) {
          const tex = trimmed.slice(2, -2).trim();
          htmlParts.push(`<div class="math-display">${renderLatexToHtml(tex)}</div>`);
          i++;
          continue;
        }
        const buf = [trimmed.slice(2)];
        i++;
        while (i < lines.length) {
          const curT = lines[i].trim();
          if (curT.endsWith("$$")) {
            buf.push(curT.slice(0, -2));
            i++;
            break;
          }
          buf.push(lines[i]);
          i++;
        }
        htmlParts.push(`<div class="math-display">${renderLatexToHtml(buf.join("\n").trim())}</div>`);
        continue;
      }

      // 4. Horizontal rule
      if (/^(\*{3,}|-{3,}|_{3,})\s*$/.test(trimmed)) {
        htmlParts.push("<hr/>");
        i++;
        continue;
      }

      // 5. Headings # .. ######
      const hMatch = trimmed.match(/^(#{1,6})\s+(.+?)\s*#*$/);
      if (hMatch) {
        const lvl = hMatch[1].length;
        const hText = hMatch[2].trim();
        htmlParts.push(`<h${lvl} id="${slugify(hText)}">${renderInline(hText)}</h${lvl}>`);
        i++;
        continue;
      }

      // 6. Blockquote (> ...) styled as smart callout card
      if (/^>\s?/.test(trimmed)) {
        const bqLines = [];
        while (i < lines.length && /^\s*>\s?/.test(lines[i])) {
          bqLines.push(lines[i].replace(/^\s*>\s?/, ""));
          i++;
        }
        const bqRaw = bqLines.join("\n");
        let cls = "callout";
        if (/big idea|one big secret|core principle|master key/i.test(bqRaw)) cls = "callout callout-idea";
        else if (/watch out|trap|warning|misconception|caution|careful|never /i.test(bqRaw)) cls = "callout callout-trap";
        else if (/tip|shortcut|lifesaver|remember|pro tip|trick|exact numbers/i.test(bqRaw)) cls = "callout callout-tip";
        htmlParts.push(`<blockquote class="${cls}">${renderMarkdown(bqRaw)}</blockquote>`);
        continue;
      }

      // 7. GFM Table
      if (trimmed.includes("|") && i + 1 < lines.length && isTableSeparator(lines[i + 1])) {
        const headers = splitTableRow(lines[i]);
        const aligns = splitTableRow(lines[i + 1]).map((cell) => {
          const c = cell.trim();
          if (c.startsWith(":") && c.endsWith(":")) return "center";
          if (c.endsWith(":")) return "right";
          return "left";
        });
        i += 2;
        const rows = [];
        while (i < lines.length && lines[i].trim() && lines[i].includes("|")) {
          rows.push(splitTableRow(lines[i]));
          i++;
        }
        const thHtml = headers
          .map((h, idx) => `<th style="text-align:${aligns[idx] || "left"}">${renderInline(h)}</th>`)
          .join("");
        const bodyHtml = rows
          .map(
            (r) =>
              `<tr>${headers
                .map((_, idx) => `<td style="text-align:${aligns[idx] || "left"}">${renderInline(r[idx] || "")}</td>`)
                .join("")}</tr>`
          )
          .join("");
        htmlParts.push(`<div class="table-wrap"><table><thead><tr>${thHtml}</tr></thead><tbody>${bodyHtml}</tbody></table></div>`);
        continue;
      }

      // 8. Lists (unordered & ordered with nesting + indented continuation lines)
      const listStart = line.match(/^(\s*)([-*+]|\d+\.)\s+(.*)$/);
      if (listStart) {
        const listResult = parseListBlock(lines, i);
        htmlParts.push(listResult.html);
        i = listResult.nextIndex;
        continue;
      }

      // 9. Paragraph (collect consecutive plain text lines)
      const pLines = [];
      while (i < lines.length) {
        const cur = lines[i];
        const curT = cur.trim();
        if (
          !curT ||
          /^\s*(```|~~~)/.test(cur) ||
          /^<details\b/i.test(curT) ||
          curT.startsWith("$$") ||
          /^#{1,6}\s+/.test(curT) ||
          /^>\s?/.test(curT) ||
          /^(\*{3,}|-{3,}|_{3,})\s*$/.test(curT) ||
          /^\s*([-*+]|\d+\.)\s+/.test(cur) ||
          (curT.includes("|") && i + 1 < lines.length && isTableSeparator(lines[i + 1]))
        ) {
          break;
        }
        pLines.push(curT);
        i++;
      }
      htmlParts.push(`<p>${renderInline(pLines.join(" "))}</p>`);
    }

    return htmlParts.join("\n");
  }

  function parseListBlock(lines, startIdx) {
    const firstMatch = lines[startIdx].match(/^(\s*)([-*+]|\d+\.)\s+(.*)$/);
    const baseIndent = firstMatch[1].length;
    const isOrdered = /\d+\./.test(firstMatch[2]);
    const tag = isOrdered ? "ol" : "ul";
    const items = [];
    let i = startIdx;

    while (i < lines.length) {
      const m = lines[i].match(/^(\s*)([-*+]|\d+\.)\s+(.*)$/);
      if (!m) break;
      const indent = m[1].length;
      const orderedHere = /\d+\./.test(m[2]);

      if (indent < baseIndent) break;
      if (indent === baseIndent && orderedHere !== isOrdered) break;
      if (indent > baseIndent) {
        // Nested list belongs to previous item
        if (items.length > 0) {
          const sub = parseListBlock(lines, i);
          items[items.length - 1].subHtml += sub.html;
          i = sub.nextIndex;
          continue;
        }
        break;
      }

      // Start new item at baseIndent
      let itemContent = m[3];
      let subHtml = "";
      let hasBlockChild = false;
      i++;

      // Collect continuation lines, indented code fences, indented tables, & nested lists
      while (i < lines.length) {
        const nextLine = lines[i];
        const nextT = nextLine.trim();
        if (!nextT) {
          // Check if next non-empty line is deeply indented continuation
          let peek = i + 1;
          while (peek < lines.length && !lines[peek].trim()) peek++;
          if (peek < lines.length) {
            const peekSpaces = lines[peek].match(/^(\s*)/)[1].length;
            if (peekSpaces >= baseIndent + 2) {
              i = peek;
              continue;
            }
          }
          break;
        }
        const nextListM = nextLine.match(/^(\s*)([-*+]|\d+\.)\s+(.*)$/);
        if (nextListM) {
          if (nextListM[1].length > baseIndent) {
            const sub = parseListBlock(lines, i);
            subHtml += sub.html;
            hasBlockChild = true;
            i = sub.nextIndex;
            continue;
          }
          break;
        }
        const leadingSpaces = nextLine.match(/^(\s*)/)[1].length;
        if (leadingSpaces >= baseIndent + 2) {
          // Indented fenced code block (``` or ~~~) inside list item
          const subFence = nextLine.match(/^(\s*)(```|~~~)\s*([A-Za-z0-9_-]*)\s*$/);
          if (subFence) {
            const fenceIndent = subFence[1].length;
            const fenceTok = subFence[2];
            const lang = (subFence[3] || "").toLowerCase();
            const codeBuf = [];
            i++;
            while (i < lines.length && !new RegExp(`^\\s*${fenceTok}\\s*$`).test(lines[i])) {
              // Strip leading list indentation while preserving relative ASCII diagram spacing
              const raw = lines[i];
              const stripped = raw.startsWith(" ".repeat(fenceIndent)) ? raw.slice(fenceIndent) : raw.replace(/^\s+/, "");
              codeBuf.push(stripped);
              i++;
            }
            if (i < lines.length) i++;
            const codeStr = codeBuf.join("\n");
            if (lang === "mermaid") {
              subHtml += renderMermaidOffline(codeStr);
            } else {
              subHtml += `<pre><code class="lang-${escHtml(lang || "text")}">${escHtml(codeStr)}</code></pre>`;
            }
            hasBlockChild = true;
            continue;
          }

          // Indented GFM table inside list item
          if (nextT.includes("|") && i + 1 < lines.length && isTableSeparator(lines[i + 1])) {
            const headers = splitTableRow(lines[i]);
            const aligns = splitTableRow(lines[i + 1]).map((cell) => {
              const c = cell.trim();
              if (c.startsWith(":") && c.endsWith(":")) return "center";
              if (c.endsWith(":")) return "right";
              return "left";
            });
            i += 2;
            const rows = [];
            while (i < lines.length && lines[i].trim() && lines[i].includes("|")) {
              rows.push(splitTableRow(lines[i]));
              i++;
            }
            const thHtml = headers
              .map((h, idx) => `<th style="text-align:${aligns[idx] || "left"}">${renderInline(h)}</th>`)
              .join("");
            const bodyHtml = rows
              .map(
                (r) =>
                  `<tr>${headers
                    .map((_, idx) => `<td style="text-align:${aligns[idx] || "left"}">${renderInline(r[idx] || "")}</td>`)
                    .join("")}</tr>`
              )
              .join("");
            subHtml += `<div class="table-wrap"><table><thead><tr>${thHtml}</tr></thead><tbody>${bodyHtml}</tbody></table></div>`;
            hasBlockChild = true;
            continue;
          }

          // Indented display math $$...$$ (single-line or multi-line)
          if (nextT.startsWith("$$")) {
            if (nextT.length > 4 && nextT.endsWith("$$")) {
              subHtml += `<div class="math-display">${renderLatexToHtml(nextT.slice(2, -2).trim())}</div>`;
              hasBlockChild = true;
              i++;
              continue;
            }
            const mBuf = [nextT.slice(2)];
            i++;
            while (i < lines.length) {
              const curT = lines[i].trim();
              if (curT.endsWith("$$")) {
                mBuf.push(curT.slice(0, -2));
                i++;
                break;
              }
              mBuf.push(lines[i]);
              i++;
            }
            subHtml += `<div class="math-display">${renderLatexToHtml(mBuf.join("\n").trim())}</div>`;
            hasBlockChild = true;
            continue;
          }

          if (hasBlockChild) {
            subHtml += `<p>${renderInline(nextT)}</p>`;
          } else {
            itemContent += " " + nextT;
          }
          i++;
          continue;
        }
        break;
      }

      // Checkbox syntax - [x] / - [ ]
      itemContent = itemContent.replace(/^\[([ xX])\]\s+/, (_cm, mark) =>
        mark.toLowerCase() === "x" ? "☑ " : "☐ "
      );

      items.push({ text: itemContent, subHtml });
    }

    const liHtml = items
      .map((it) => `<li>${renderInline(it.text)}${it.subHtml}</li>`)
      .join("");
    return { html: `<${tag}>${liHtml}</${tag}>`, nextIndex: i };
  }

  // =========================================================================
  // CHAPTER SECTION SPLITTER FOR BITE-SIZE FOCUS MODE
  // =========================================================================
  function stripDuplicateHeader(md, hasBigIdea, hasPrereq) {
    const lines = md.replace(/\r\n/g, "\n").split("\n");
    let removedH1 = false;
    let removedIdea = !hasBigIdea;
    let removedPrereq = !hasPrereq;
    const kept = [];

    for (let i = 0; i < lines.length; i++) {
      const t = lines[i].trim();
      if (!removedH1 && /^#\s+/.test(t)) {
        removedH1 = true;
        continue;
      }
      if (i < 12 && !removedIdea && /^>\s*\*{0,2}Big Idea/i.test(t)) {
        removedIdea = true;
        continue;
      }
      if (i < 14 && !removedPrereq && /^>\s*\*{0,2}Prerequisites?/i.test(t)) {
        removedPrereq = true;
        continue;
      }
      kept.push(lines[i]);
    }
    return kept.join("\n").trim();
  }

  function splitIntoBiteSections(cleanMd) {
    const lines = cleanMd.split("\n");
    const sections = [];
    let currentTitle = "Overview";
    let buf = [];
    let inFence = false;

    for (let i = 0; i < lines.length; i++) {
      const line = lines[i];
      if (/^\s*(```|~~~)/.test(line)) {
        inFence = !inFence;
      }
      if (!inFence && /^##\s+(.+)$/.test(line.trim())) {
        const prevText = buf.join("\n").trim();
        if (prevText && prevText !== "---") {
          sections.push({ title: currentTitle, markdown: prevText });
        }
        currentTitle = line.trim().replace(/^##\s+/, "").replace(/\s+#+$/, "").trim();
        buf = [line];
      } else {
        buf.push(line);
      }
    }

    const lastText = buf.join("\n").trim();
    if (lastText && lastText !== "---") {
      sections.push({ title: currentTitle, markdown: lastText });
    }

    return sections.length ? sections : [{ title: "Full Lesson", markdown: cleanMd }];
  }

  // =========================================================================
  // APPLICATION STATE & NAVIGATION
  // =========================================================================
  const courseData = global.CHEMISTRY_COURSE_DATA || {
    totalExpected: 28,
    bundledCount: 0,
    parts: [],
    manifest: [],
    chapters: [],
  };

  const chapterMap = new Map();
  const relPathMap = new Map();
  (courseData.chapters || []).forEach((ch) => {
    chapterMap.set(ch.id, ch);
    relPathMap.set(ch.relPath.replace(/\\/g, "/").toLowerCase(), ch.id);
  });

  const manifestList =
    courseData.manifest && courseData.manifest.length
      ? courseData.manifest
      : (courseData.chapters || []).map((c) => ({
          id: c.id,
          order: c.order,
          partId: c.partId,
          badge: c.badge,
          relPath: c.relPath,
          fallbackTitle: c.title,
        }));

  const state = {
    view: readStorage(STORAGE.LAST_VIEW, { type: "home", id: null }),
    completed: readStorage(STORAGE.COMPLETED, {}),
    theme: readStorage(STORAGE.THEME, "light"),
    focusMode: readStorage(STORAGE.FOCUS_MODE, false),
    fontSize: readStorage(STORAGE.FONT_SIZE, 16.5),
    collapsedParts: readStorage(STORAGE.COLLAPSED_PARTS, {}),
    sectionIdx: 0,
  };

  // DOM References
  const dom = {
    shell: document.getElementById("app-shell"),
    sidebarToggle: document.getElementById("sidebar-toggle"),
    sidebarBackdrop: document.getElementById("sidebar-backdrop"),
    brandHomeBtn: document.getElementById("brand-home-btn"),
    navHomeLink: document.getElementById("nav-home-link"),
    topbarContext: document.getElementById("topbar-context"),
    fontDecBtn: document.getElementById("font-dec-btn"),
    fontIncBtn: document.getElementById("font-inc-btn"),
    themeToggle: document.getElementById("theme-toggle"),
    themeIcon: document.getElementById("theme-icon"),
    themeLabel: document.getElementById("theme-label"),
    progressCount: document.getElementById("progress-count"),
    progressFill: document.getElementById("progress-fill"),
    progressPct: document.getElementById("progress-pct"),
    progressBarRole: document.getElementById("progress-bar-role"),
    searchInput: document.getElementById("search-input"),
    searchClear: document.getElementById("search-clear"),
    searchResults: document.getElementById("search-results"),
    labsNavList: document.getElementById("labs-nav-list"),
    curriculumTree: document.getElementById("curriculum-tree"),
    collapseAllBtn: document.getElementById("collapse-all-btn"),
    mainStage: document.getElementById("main-stage"),
    stageInner: document.getElementById("stage-inner"),
  };

  // Theme & Font helpers
  function applyTheme() {
    document.documentElement.setAttribute("data-theme", state.theme);
    dom.themeIcon.textContent = state.theme === "dark" ? "☀️" : "🌙";
    dom.themeLabel.textContent = state.theme === "dark" ? "Light" : "Dark";
  }

  function applyFontSize() {
    const clamped = Math.max(14, Math.min(22, Number(state.fontSize) || 16.5));
    state.fontSize = clamped;
    document.documentElement.style.setProperty("--reader-font-size", `${clamped}px`);
  }

  function closeMobileSidebar() {
    dom.shell.classList.remove("sidebar-open");
  }

  // Progress bar updater
  function updateProgressUI() {
    const total = courseData.totalExpected || manifestList.length || 28;
    const validIds = new Set(manifestList.map((m) => m.id));
    const done = Object.keys(state.completed).filter((id) => state.completed[id] && validIds.has(id)).length;
    const pct = total > 0 ? Math.round((done / total) * 100) : 0;

    dom.progressCount.textContent = `${done} / ${total} completed`;
    dom.progressFill.style.width = `${pct}%`;
    dom.progressPct.textContent = `${pct}% mastered`;
    dom.progressBarRole.setAttribute("aria-valuemax", String(total));
    dom.progressBarRole.setAttribute("aria-valuenow", String(done));
  }

  function toggleCompleted(chId, explicitVal) {
    const nextVal = explicitVal !== undefined ? Boolean(explicitVal) : !state.completed[chId];
    if (nextVal) state.completed[chId] = true;
    else delete state.completed[chId];
    writeStorage(STORAGE.COMPLETED, state.completed);
    updateProgressUI();
    renderCurriculumTree();
  }

  // =========================================================================
  // SIDEBAR: LABS NAV & COLLAPSIBLE 7-PART CURRICULUM TREE
  // =========================================================================
  function renderLabsNav() {
    const labs = (global.ChemistryLabs && global.ChemistryLabs.LAB_LIST) || [];
    dom.labsNavList.innerHTML = labs
      .map((lab) => {
        const active = state.view.type === "lab" && state.view.id === lab.id;
        return `
          <button type="button" class="lab-nav-btn ${active ? "active" : ""}" data-open-lab="${escHtml(lab.id)}">
            <span class="lab-nav-icon" aria-hidden="true">${lab.icon}</span>
            <span class="lab-nav-text">
              <span class="lab-nav-name">${escHtml(lab.name)}</span>
              <span class="lab-nav-tag">${escHtml(lab.shortTag)}</span>
            </span>
          </button>
        `;
      })
      .join("");

    dom.labsNavList.querySelectorAll("[data-open-lab]").forEach((btn) => {
      btn.addEventListener("click", () => {
        navigateTo({ type: "lab", id: btn.getAttribute("data-open-lab") });
        closeMobileSidebar();
      });
    });
  }

  function renderCurriculumTree() {
    const parts = courseData.parts || [];
    dom.curriculumTree.innerHTML = parts
      .map((part) => {
        const items = manifestList.filter((m) => m.partId === part.id);
        const doneCount = items.filter((m) => state.completed[m.id]).length;
        const allDone = items.length > 0 && doneCount === items.length;
        const isCollapsed = Boolean(state.collapsedParts[part.id]);

        const rowsHtml = items
          .map((m) => {
            const bundled = chapterMap.get(m.id);
            const active = state.view.type === "chapter" && state.view.id === m.id;
            const checked = Boolean(state.completed[m.id]);
            const displayTitle = bundled ? bundled.shortTitle : m.fallbackTitle.replace(/^Chapter\s+\d+:\s*/i, "");
            return `
              <div class="chapter-nav-row ${active ? "active" : ""} ${bundled ? "" : "is-missing"}">
                <input
                  type="checkbox"
                  class="chapter-check"
                  data-check-ch="${escHtml(m.id)}"
                  ${checked ? "checked" : ""}
                  aria-label="Mark ${escHtml(displayTitle)} as completed"
                />
                <button type="button" class="chapter-nav-link" data-open-ch="${escHtml(m.id)}" title="${escHtml(bundled ? bundled.title : m.fallbackTitle + " (not yet bundled)")}">
                  <span class="chapter-badge-mini">${escHtml(m.badge)}</span>
                  <span class="chapter-title-mini">${escHtml(displayTitle)}</span>
                </button>
              </div>
            `;
          })
          .join("");

        return `
          <div class="part-group ${isCollapsed ? "collapsed" : ""}" data-part-id="${escHtml(part.id)}">
            <button type="button" class="part-header-btn" data-toggle-part="${escHtml(part.id)}" aria-expanded="${!isCollapsed}">
              <span class="part-header-left">
                <span class="part-dot" style="background:${escHtml(part.accent || "#0d9488")}"></span>
                <span class="part-title-text">${escHtml(part.shortTitle || part.title)}</span>
              </span>
              <span class="part-header-right">
                <span class="part-count-pill ${allDone ? "all-done" : ""}">${doneCount}/${items.length}</span>
                <span class="part-chevron" aria-hidden="true">▾</span>
              </span>
            </button>
            <div class="part-chapters">${rowsHtml}</div>
          </div>
        `;
      })
      .join("");

    // Wire part collapse buttons
    dom.curriculumTree.querySelectorAll("[data-toggle-part]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const pid = btn.getAttribute("data-toggle-part");
        state.collapsedParts[pid] = !state.collapsedParts[pid];
        writeStorage(STORAGE.COLLAPSED_PARTS, state.collapsedParts);
        renderCurriculumTree();
      });
    });

    // Wire completion checkboxes (without opening chapter)
    dom.curriculumTree.querySelectorAll("[data-check-ch]").forEach((cb) => {
      cb.addEventListener("change", (e) => {
        e.stopPropagation();
        const chId = cb.getAttribute("data-check-ch");
        toggleCompleted(chId, cb.checked);
        // Update footer complete button if viewing this chapter
        if (state.view.type === "chapter" && state.view.id === chId) {
          renderMainStage();
        }
      });
    });

    // Wire chapter links
    dom.curriculumTree.querySelectorAll("[data-open-ch]").forEach((btn) => {
      btn.addEventListener("click", () => {
        navigateTo({ type: "chapter", id: btn.getAttribute("data-open-ch") });
        closeMobileSidebar();
      });
    });

    // Update Collapse/Expand all label
    const allCollapsed = parts.length > 0 && parts.every((p) => state.collapsedParts[p.id]);
    dom.collapseAllBtn.textContent = allCollapsed ? "Expand All" : "Collapse";
  }

  // =========================================================================
  // FULL-TEXT SEARCH ACROSS ALL CHAPTERS & LABS
  // =========================================================================
  function runSearch(rawQuery) {
    const q = rawQuery.trim();
    dom.searchClear.hidden = !q;

    if (q.length < 2) {
      dom.searchResults.hidden = true;
      dom.searchResults.innerHTML = "";
      return;
    }

    const qLower = q.toLowerCase();
    const hits = [];

    // Search Labs first
    const labs = (global.ChemistryLabs && global.ChemistryLabs.LAB_LIST) || [];
    labs.forEach((lab) => {
      const hay = `${lab.name} ${lab.shortTag} ${lab.description}`.toLowerCase();
      if (hay.includes(qLower)) {
        hits.push({
          type: "lab",
          id: lab.id,
          badge: "Lab",
          title: `${lab.icon} ${lab.name}`,
          snippet: lab.description,
          score: 100,
        });
      }
    });

    // Search Chapters (title, headings, big idea, full markdown body)
    (courseData.chapters || []).forEach((ch) => {
      const titleHit = ch.title.toLowerCase().includes(qLower);
      const bodyLower = ch.markdown.toLowerCase();
      const idx = bodyLower.indexOf(qLower);

      if (titleHit || idx !== -1) {
        let snippet = ch.bigIdea || "";
        if (idx !== -1) {
          const start = Math.max(0, idx - 55);
          const end = Math.min(ch.markdown.length, idx + q.length + 85);
          snippet = ch.markdown
            .slice(start, end)
            .replace(/[#*`>$]/g, " ")
            .replace(/\s+/g, " ")
            .trim();
          if (start > 0) snippet = "…" + snippet;
          if (end < ch.markdown.length) snippet += "…";
        }
        hits.push({
          type: "chapter",
          id: ch.id,
          badge: ch.badge,
          title: ch.shortTitle,
          snippet,
          score: titleHit ? 90 : 50,
        });
      }
    });

    hits.sort((a, b) => b.score - a.score);
    const top = hits.slice(0, 12);

    if (!top.length) {
      dom.searchResults.innerHTML = `<div class="search-empty">No matches for "${escHtml(q)}" yet.</div>`;
      dom.searchResults.hidden = false;
      return;
    }

    const safeReg = new RegExp(`(${q.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")})`, "ig");
    const highlightEscaped = (raw) =>
      String(raw)
        .split(safeReg)
        .map((part, idx) => (idx % 2 === 1 ? `<mark>${escHtml(part)}</mark>` : escHtml(part)))
        .join("");

    dom.searchResults.innerHTML = top
      .map((h) => {
        const highlighted = highlightEscaped(h.snippet);
        return `
          <button type="button" class="search-result-item" data-sr-type="${h.type}" data-sr-id="${escHtml(h.id)}">
            <div class="search-result-title">
              <span class="meta-chip accent" style="padding:1px 7px;font-size:0.68rem;">${escHtml(h.badge)}</span>
              <span>${escHtml(h.title)}</span>
            </div>
            <div class="search-result-snippet">${highlighted}</div>
          </button>
        `;
      })
      .join("");

    dom.searchResults.hidden = false;

    dom.searchResults.querySelectorAll(".search-result-item").forEach((btn) => {
      btn.addEventListener("click", () => {
        navigateTo({
          type: btn.getAttribute("data-sr-type"),
          id: btn.getAttribute("data-sr-id"),
        });
        dom.searchResults.hidden = true;
        closeMobileSidebar();
      });
    });
  }

  // =========================================================================
  // INTERNAL RELATIVE .MD LINK RESOLVER
  // =========================================================================
  function resolveInternalMdLink(href, currentRelPath) {
    const clean = href.split("#")[0].replace(/\\/g, "/");
    // Direct lookup first
    if (relPathMap.has(clean.toLowerCase())) {
      return relPathMap.get(clean.toLowerCase());
    }
    // Resolve relative to current chapter's directory
    const baseParts = (currentRelPath || "").split("/");
    baseParts.pop();
    const relParts = clean.split("/");
    const stack = [...baseParts];
    for (const seg of relParts) {
      if (!seg || seg === ".") continue;
      if (seg === "..") stack.pop();
      else stack.push(seg);
    }
    const resolved = stack.join("/").toLowerCase();
    if (relPathMap.has(resolved)) {
      return relPathMap.get(resolved);
    }
    // Fallback by filename basename
    const fileName = clean.split("/").pop().toLowerCase();
    for (const [key, id] of relPathMap.entries()) {
      if (key.endsWith("/" + fileName) || key === fileName) return id;
    }
    // Check manifest even if not bundled yet
    const mf = manifestList.find((m) => m.relPath.toLowerCase().endsWith(fileName));
    return mf ? mf.id : null;
  }

  // =========================================================================
  // MAIN STAGE VIEWS: STUDIO HOME, CHAPTER READER, INTERACTIVE LAB
  // =========================================================================
  function renderTopbarContext() {
    if (state.view.type === "chapter") {
      const ch = chapterMap.get(state.view.id);
      const mf = manifestList.find((m) => m.id === state.view.id);
      const badge = (ch && ch.badge) || (mf && mf.badge) || "Chapter";
      const label = (ch && ch.shortTitle) || (mf && mf.fallbackTitle) || "";
      dom.topbarContext.innerHTML = `
        <span class="meta-chip accent">${escHtml(badge)}</span>
        <span style="font-size:0.86rem;font-weight:700;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;max-width:340px;">${escHtml(label)}</span>
      `;
    } else if (state.view.type === "lab") {
      const labs = (global.ChemistryLabs && global.ChemistryLabs.LAB_LIST) || [];
      const lab = labs.find((l) => l.id === state.view.id);
      dom.topbarContext.innerHTML = lab
        ? `<span class="meta-chip accent">Interactive Lab</span><span style="font-size:0.88rem;font-weight:700;">${lab.icon} ${escHtml(lab.name)}</span>`
        : "";
    } else {
      dom.topbarContext.innerHTML = `<span class="meta-chip">Offline Study Studio · ${courseData.bundledCount} / ${courseData.totalExpected} Lessons Ready</span>`;
    }
  }

  function renderHomeView() {
    dom.stageInner.classList.remove("wide-stage");
    const labs = (global.ChemistryLabs && global.ChemistryLabs.LAB_LIST) || [];
    const parts = courseData.parts || [];

    // Find next uncompleted bundled chapter
    const nextUnfinished =
      manifestList.find((m) => chapterMap.has(m.id) && !state.completed[m.id]) ||
      manifestList.find((m) => chapterMap.has(m.id));

    dom.stageInner.innerHTML = `
      <section class="hero-card">
        <span class="hero-eyebrow">100% Offline Interactive Study Studio</span>
        <h1>Welcome to Complete Chemistry, Ryan!</h1>
        <p>Chemistry isn't a wall of random facts to memorize — it is one connected story about tiny electrical charges finding lower energy and greater freedom. Take it one calm bite at a time, explore all 6 hands-on labs, and track your mastery as you go.</p>
        <div class="hero-actions">
          ${
            nextUnfinished
              ? `<button type="button" class="btn-primary" id="home-continue-btn">Continue: ${escHtml(nextUnfinished.badge)} →</button>`
              : ""
          }
          <button type="button" class="btn-secondary" data-home-lab="periodic-table">🧪 Open Periodic Table (118)</button>
          <button type="button" class="btn-secondary" data-home-lab="atom-builder">⚛️ Build an Atom</button>
        </div>
      </section>

      <div class="dashboard-section-title">
        <span>Hands-On Interactive Chemistry Labs</span>
        <span class="meta-chip accent">6 Live Simulators</span>
      </div>
      <div class="labs-grid-home">
        ${labs
          .map(
            (lab) => `
          <button type="button" class="home-lab-card" data-home-lab="${escHtml(lab.id)}">
            <div class="home-lab-card-top">
              <span class="home-lab-icon">${lab.icon}</span>
              <h3>${escHtml(lab.name)}</h3>
            </div>
            <p>${escHtml(lab.description)}</p>
          </button>
        `
          )
          .join("")}
      </div>

      <div class="dashboard-section-title">
        <span>Complete Curriculum Map</span>
        <span class="meta-chip">${courseData.bundledCount} / ${courseData.totalExpected} chapters bundled</span>
      </div>
      <div class="parts-grid-home">
        ${parts
          .map((part) => {
            const items = manifestList.filter((m) => m.partId === part.id);
            return `
              <div class="home-part-card" style="border-top-color:${escHtml(part.accent || "#0d9488")}">
                <h3>${escHtml(part.title)}</h3>
                <p>${escHtml(part.subtitle)}</p>
                <div class="home-part-links">
                  ${items
                    .map((m) => {
                      const ch = chapterMap.get(m.id);
                      const done = Boolean(state.completed[m.id]);
                      const name = ch ? ch.shortTitle : m.fallbackTitle.replace(/^Chapter\s+\d+:\s*/i, "");
                      return `
                        <button type="button" class="home-ch-btn" data-home-ch="${escHtml(m.id)}" ${ch ? "" : 'style="opacity:0.55;"'}>
                          <span><strong>${escHtml(m.badge)}</strong> · ${escHtml(name)}</span>
                          <span>${done ? "✓" : ch ? "→" : "…"}</span>
                        </button>
                      `;
                    })
                    .join("")}
                </div>
              </div>
            `;
          })
          .join("")}
      </div>
    `;

    const contBtn = dom.stageInner.querySelector("#home-continue-btn");
    if (contBtn && nextUnfinished) {
      contBtn.addEventListener("click", () => navigateTo({ type: "chapter", id: nextUnfinished.id }));
    }

    dom.stageInner.querySelectorAll("[data-home-lab]").forEach((btn) => {
      btn.addEventListener("click", () => navigateTo({ type: "lab", id: btn.getAttribute("data-home-lab") }));
    });

    dom.stageInner.querySelectorAll("[data-home-ch]").forEach((btn) => {
      btn.addEventListener("click", () => navigateTo({ type: "chapter", id: btn.getAttribute("data-home-ch") }));
    });
  }

  function renderChapterView(chId) {
    dom.stageInner.classList.remove("wide-stage");
    const ch = chapterMap.get(chId);
    const idxInManifest = manifestList.findIndex((m) => m.id === chId);
    const prevItem = idxInManifest > 0 ? manifestList[idxInManifest - 1] : null;
    const nextItem = idxInManifest >= 0 && idxInManifest < manifestList.length - 1 ? manifestList[idxInManifest + 1] : null;

    if (!ch) {
      const mf = manifestList[idxInManifest] || { badge: "Chapter", fallbackTitle: chId, relPath: "" };
      dom.stageInner.innerHTML = `
        <div class="chapter-header-card">
          <span class="meta-chip accent">${escHtml(mf.badge)}</span>
          <h1>${escHtml(mf.fallbackTitle)}</h1>
          <div class="callout callout-note" style="margin-top:14px;">
            <strong>Coming right up!</strong> This lesson (<code>${escHtml(mf.relPath)}</code>) has not been bundled into <code>content-data.js</code> yet. Once it is written, re-run <code>python scripts/build_app_data.py</code> and refresh this page!
          </div>
          <div style="margin-top:16px;display:flex;gap:10px;">
            <button type="button" class="btn-primary" id="missing-home-btn">← Back to Studio Home</button>
            <button type="button" class="btn-secondary" id="missing-lab-btn">Explore Interactive Labs</button>
          </div>
        </div>
      `;
      dom.stageInner.querySelector("#missing-home-btn").addEventListener("click", () => navigateTo({ type: "home" }));
      dom.stageInner.querySelector("#missing-lab-btn").addEventListener("click", () => navigateTo({ type: "lab", id: "periodic-table" }));
      return;
    }

    const isDone = Boolean(state.completed[ch.id]);
    const bodyClean = stripDuplicateHeader(ch.markdown, Boolean(ch.bigIdea), Boolean(ch.prerequisites));
    const biteSections = splitIntoBiteSections(bodyClean);
    if (state.sectionIdx >= biteSections.length) state.sectionIdx = 0;

    let renderedBodyHtml = "";
    let focusControlsHtml = "";

    if (state.focusMode && biteSections.length > 1) {
      const curSec = biteSections[state.sectionIdx];
      renderedBodyHtml = renderMarkdown(curSec.markdown);
      focusControlsHtml = `
        <div class="focus-nav-controls">
          <button type="button" class="btn-secondary" id="sec-prev-btn" ${state.sectionIdx === 0 ? "disabled" : ""}>← Previous Section</button>
          <span style="font-size:0.84rem;font-weight:700;color:var(--text-muted);">Bite ${state.sectionIdx + 1} of ${biteSections.length}</span>
          <button type="button" class="btn-primary" id="sec-next-btn" ${state.sectionIdx >= biteSections.length - 1 ? "disabled" : ""}>Next Section →</button>
        </div>
      `;
    } else {
      renderedBodyHtml = renderMarkdown(bodyClean);
    }

    const focusDotsHtml =
      state.focusMode && biteSections.length > 1
        ? `
      <div class="focus-dots" role="tablist" aria-label="Chapter bite-size sections">
        ${biteSections
          .map((sec, idx) => {
            const pillLabel = /^\d+\./.test(sec.title) ? sec.title : `${idx + 1}. ${sec.title}`;
            return `<button type="button" class="focus-dot-pill ${idx === state.sectionIdx ? "active" : ""}" data-sec-jump="${idx}" title="${escHtml(sec.title)}">${escHtml(pillLabel)}</button>`;
          })
          .join("")}
      </div>
    `
        : "";

    dom.stageInner.innerHTML = `
      <article>
        <header class="chapter-header-card">
          <div class="chapter-meta-row">
            <span class="meta-chip accent">${escHtml(ch.badge)}</span>
            <span class="meta-chip">${escHtml(ch.partTitle)}</span>
            <span class="meta-chip">⏱ ~${ch.readingMinutes} min read</span>
            <span class="meta-chip">${ch.wordCount.toLocaleString()} words</span>
            ${isDone ? `<span class="status-pill good">✓ Completed</span>` : ""}
          </div>
          <h1>${escHtml(ch.title)}</h1>
          ${
            ch.bigIdea
              ? `<div class="big-idea-banner"><strong>Big Idea in One Sentence:</strong> ${renderInline(ch.bigIdea)}</div>`
              : ""
          }
          ${
            ch.prerequisites
              ? `<div class="prereq-line"><strong>Prerequisites:</strong> ${renderInline(ch.prerequisites)}</div>`
              : ""
          }
        </header>

        <div class="focus-bar" aria-label="Reading pace controls">
          <div class="focus-toggle-group" role="group" aria-label="Choose continuous or bite-size focus reading mode">
            <button type="button" class="focus-mode-btn ${!state.focusMode ? "active" : ""}" id="mode-full-btn">Full Chapter</button>
            <button type="button" class="focus-mode-btn ${state.focusMode ? "active" : ""}" id="mode-bite-btn">Bite-Size Focus Mode</button>
          </div>
          <span class="focus-stepper-info">
            ${
              state.focusMode && biteSections.length > 1
                ? `Showing section ${state.sectionIdx + 1} of ${biteSections.length} (zero-overwhelm pace)`
                : `${biteSections.length} sections · Read continuously or switch to Bite-Size Focus`
            }
          </span>
          ${focusDotsHtml}
        </div>

        <section class="reader-card" id="reader-prose">
          ${renderedBodyHtml}
          ${focusControlsHtml}
        </section>

        <footer class="chapter-footer">
          <div class="chapter-complete-bar">
            <div>
              <strong>${isDone ? "Nice work! You marked this lesson complete." : "Finished reading & checking yourself?"}</strong>
              <div style="font-size:0.82rem;color:var(--text-muted);">Your progress saves automatically right on this device.</div>
            </div>
            <button type="button" class="btn-primary ${isDone ? "btn-done" : ""}" id="mark-complete-btn">
              ${isDone ? "✓ Completed (Click to Undo)" : "Mark Chapter Complete ✓"}
            </button>
          </div>

          <div class="chapter-nav-pair">
            ${
              prevItem
                ? `<button type="button" class="btn-secondary" id="ch-prev-btn">← ${escHtml(prevItem.badge)}: ${escHtml(prevItem.fallbackTitle.replace(/^Chapter\s+\d+:\s*/i, ""))}</button>`
                : `<span></span>`
            }
            ${
              nextItem
                ? `<button type="button" class="btn-primary" id="ch-next-btn">${escHtml(nextItem.badge)}: ${escHtml(nextItem.fallbackTitle.replace(/^Chapter\s+\d+:\s*/i, ""))} →</button>`
                : `<button type="button" class="btn-primary" id="ch-finish-quiz-btn">🎯 Launch Mastery Quiz Arena →</button>`
            }
          </div>
        </footer>
      </article>
    `;

    // Wire reading mode toggles
    dom.stageInner.querySelector("#mode-full-btn").addEventListener("click", () => {
      state.focusMode = false;
      writeStorage(STORAGE.FOCUS_MODE, false);
      renderChapterView(chId);
    });
    dom.stageInner.querySelector("#mode-bite-btn").addEventListener("click", () => {
      state.focusMode = true;
      writeStorage(STORAGE.FOCUS_MODE, true);
      renderChapterView(chId);
    });

    // Wire Focus Mode section controls
    dom.stageInner.querySelectorAll("[data-sec-jump]").forEach((btn) => {
      btn.addEventListener("click", () => {
        state.sectionIdx = Number(btn.getAttribute("data-sec-jump"));
        renderChapterView(chId);
        dom.mainStage.scrollIntoView({ behavior: "smooth", block: "start" });
      });
    });

    const secPrev = dom.stageInner.querySelector("#sec-prev-btn");
    const secNext = dom.stageInner.querySelector("#sec-next-btn");
    if (secPrev) {
      secPrev.addEventListener("click", () => {
        if (state.sectionIdx > 0) {
          state.sectionIdx--;
          renderChapterView(chId);
          window.scrollTo({ top: 0, behavior: "smooth" });
        }
      });
    }
    if (secNext) {
      secNext.addEventListener("click", () => {
        if (state.sectionIdx < biteSections.length - 1) {
          state.sectionIdx++;
          renderChapterView(chId);
          window.scrollTo({ top: 0, behavior: "smooth" });
        }
      });
    }

    // Wire internal cross-chapter .md links and Studio Home links
    dom.stageInner.querySelectorAll("[data-md-link]").forEach((link) => {
      link.addEventListener("click", (e) => {
        e.preventDefault();
        const href = link.getAttribute("data-md-link");
        const targetId = resolveInternalMdLink(href, ch.relPath);
        if (targetId) {
          navigateTo({ type: "chapter", id: targetId });
        }
      });
    });

    dom.stageInner.querySelectorAll("[data-app-link]").forEach((link) => {
      link.addEventListener("click", (e) => {
        e.preventDefault();
        navigateTo({ type: "home", id: null });
      });
    });

    // Wire Complete + Prev/Next Chapter
    dom.stageInner.querySelector("#mark-complete-btn").addEventListener("click", () => {
      toggleCompleted(ch.id);
      renderChapterView(ch.id);
    });

    const prevBtn = dom.stageInner.querySelector("#ch-prev-btn");
    if (prevBtn && prevItem) prevBtn.addEventListener("click", () => navigateTo({ type: "chapter", id: prevItem.id }));

    const nextBtn = dom.stageInner.querySelector("#ch-next-btn");
    if (nextBtn && nextItem) nextBtn.addEventListener("click", () => navigateTo({ type: "chapter", id: nextItem.id }));

    const finishQuiz = dom.stageInner.querySelector("#ch-finish-quiz-btn");
    if (finishQuiz) finishQuiz.addEventListener("click", () => navigateTo({ type: "lab", id: "mastery-quiz" }));
  }

  function renderLabView(labId) {
    const labs = (global.ChemistryLabs && global.ChemistryLabs.LAB_LIST) || [];
    const lab = labs.find((l) => l.id === labId) || labs[0];
    if (!lab) {
      renderHomeView();
      return;
    }
    dom.stageInner.classList.toggle("wide-stage", Boolean(lab.wide));
    global.ChemistryLabs.renderLab(lab.id, dom.stageInner);
  }

  function renderMainStage() {
    renderTopbarContext();
    renderLabsNav();
    renderCurriculumTree();

    if (state.view.type === "chapter" && state.view.id) {
      renderChapterView(state.view.id);
    } else if (state.view.type === "lab" && state.view.id) {
      renderLabView(state.view.id);
    } else {
      renderHomeView();
    }
  }

  function navigateTo(nextView) {
    state.view = nextView;
    state.sectionIdx = 0;
    writeStorage(STORAGE.LAST_VIEW, nextView);
    renderMainStage();
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  // =========================================================================
  // INITIALIZATION & EVENT WIRING
  // =========================================================================
  function init() {
    applyTheme();
    applyFontSize();
    updateProgressUI();

    // Sidebar toggle (desktop collapse vs mobile slide-over)
    dom.sidebarToggle.addEventListener("click", () => {
      if (window.innerWidth <= 960) {
        dom.shell.classList.toggle("sidebar-open");
      } else {
        dom.shell.classList.toggle("sidebar-collapsed");
      }
    });

    dom.sidebarBackdrop.addEventListener("click", closeMobileSidebar);

    dom.brandHomeBtn.addEventListener("click", () => {
      navigateTo({ type: "home", id: null });
      closeMobileSidebar();
    });

    dom.navHomeLink.addEventListener("click", () => {
      navigateTo({ type: "home", id: null });
      closeMobileSidebar();
    });

    dom.themeToggle.addEventListener("click", () => {
      state.theme = state.theme === "dark" ? "light" : "dark";
      writeStorage(STORAGE.THEME, state.theme);
      applyTheme();
    });

    dom.fontDecBtn.addEventListener("click", () => {
      state.fontSize = Math.max(14, state.fontSize - 1);
      writeStorage(STORAGE.FONT_SIZE, state.fontSize);
      applyFontSize();
    });

    dom.fontIncBtn.addEventListener("click", () => {
      state.fontSize = Math.min(22, state.fontSize + 1);
      writeStorage(STORAGE.FONT_SIZE, state.fontSize);
      applyFontSize();
    });

    dom.collapseAllBtn.addEventListener("click", () => {
      const parts = courseData.parts || [];
      const allCollapsed = parts.every((p) => state.collapsedParts[p.id]);
      parts.forEach((p) => {
        state.collapsedParts[p.id] = !allCollapsed;
      });
      writeStorage(STORAGE.COLLAPSED_PARTS, state.collapsedParts);
      renderCurriculumTree();
    });

    dom.searchInput.addEventListener("input", (e) => runSearch(e.target.value));
    dom.searchClear.addEventListener("click", () => {
      dom.searchInput.value = "";
      runSearch("");
      dom.searchInput.focus();
    });

    // Keyboard shortcuts for Bite-Size Focus Mode
    document.addEventListener("keydown", (e) => {
      const tag = (document.activeElement && document.activeElement.tagName) || "";
      if (tag === "INPUT" || tag === "TEXTAREA" || tag === "SELECT") return;
      if (state.view.type === "chapter" && state.focusMode) {
        if (e.key === "ArrowRight") {
          const next = dom.stageInner.querySelector("#sec-next-btn");
          if (next && !next.disabled) next.click();
        } else if (e.key === "ArrowLeft") {
          const prev = dom.stageInner.querySelector("#sec-prev-btn");
          if (prev && !prev.disabled) prev.click();
        }
      }
    });

    // Expose renderer helpers for automated verification/testing
    global.ChemistryStudio = {
      renderMarkdown,
      renderLatexToHtml,
      splitIntoBiteSections,
      navigateTo,
    };

    renderMainStage();
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", init);
  } else {
    init();
  }
})(window);
