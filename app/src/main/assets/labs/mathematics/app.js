/* ==========================================================================
   Complete Mathematics Atlas for Ryan — Application & Markdown/LaTeX Engine
   Works directly via file:// (zero fetch, zero external runtime dependencies).
   ========================================================================== */

(function () {
  "use strict";

  const STORAGE_KEY = "ryan_math_atlas_state_v1";

  const LAB_META = {
    lab1: { title: "Prime Sieve & Modular Clock Lab", vols: "Vol 01 & 09" },
    lab2: { title: "Function, Derivative & Integral Lab", vols: "Vol 02 & 05" },
    lab3: { title: "Unit Circle & Fourier Wave Builder", vols: "Vol 03 & 08" },
    lab4: { title: "2D Matrix Space Transformer", vols: "Vol 06" },
    lab5: { title: "Probability & Central Limit Theorem Simulator", vols: "Vol 07" },
    lab6: { title: "Chaos (Logistic Map) & Graph Euler Explorer", vols: "Vol 04, 08 & 09" },
  };

  const STUDY_PATHS = {
    all: {
      label: "Complete Atlas",
      note: "All 10 volumes from arithmetic to modern frontiers. Move sequentially or follow curiosity—every prerequisite is mapped above.",
      vols: ["vol01", "vol02", "vol03", "vol04", "vol05", "vol06", "vol07", "vol08", "vol09", "vol10"],
    },
    "junior-high": {
      label: "Junior High Foundation",
      note: "Start right here! Numbers, Algebra, Geometry, and Proof/Discrete Math build an unshakable foundation for everything else.",
      vols: ["vol01", "vol02", "vol03", "vol04"],
    },
    "high-school": {
      label: "High School Bridge",
      note: "Algebra, Trig, Logic, Calculus, Linear Algebra, and Probability—the core toolkit behind science, engineering, and AI.",
      vols: ["vol02", "vol03", "vol04", "vol05", "vol06", "vol07"],
    },
    university: {
      label: "University Core",
      note: "Single & Multivariable Calculus, Linear Algebra, Probability, Differential Equations, Abstract Algebra, and Topology.",
      vols: ["vol05", "vol06", "vol07", "vol08", "vol09", "vol10"],
    },
    explorer: {
      label: "Curiosity Explorer",
      note: "Big conceptual leaps: Prime numbers, Logic & Graphs, Linear Transformations, Chance & Information, Symmetry & Topology, and Gödel/Computation.",
      vols: ["vol01", "vol04", "vol06", "vol07", "vol09", "vol10"],
    },
  };

  const FALLBACK_SYMBOLS = [
    { symbol: "$\\mathbb{N}, \\mathbb{Z}, \\mathbb{Q}, \\mathbb{R}, \\mathbb{C}$", name: "Number Systems", meaning: "Natural, Integer, Rational, Real, and Complex number sets.", example: "$-3 \\in \\mathbb{Z},\\; \\sqrt{2} \\in \\mathbb{R}$", volumeId: "vol01" },
    { symbol: "$a \\equiv b \\pmod{m}$", name: "Congruent Modulo m", meaning: "a and b leave the exact same remainder when divided by m.", example: "$14 \\equiv 2 \\pmod{12}$", volumeId: "vol01" },
    { symbol: "$\\sum_{i=1}^{n} a_i$", name: "Sigma Summation", meaning: "Add up all terms a_i as i steps from 1 to n.", example: "$\\sum_{i=1}^{4} i = 1+2+3+4 = 10$", volumeId: "vol02" },
    { symbol: "$\\forall, \\; \\exists$", name: "For All / There Exists", meaning: "Universal quantifier (every element) and existential quantifier (at least one).", example: "$\\forall n \\in \\mathbb{Z}, \\exists m > n$", volumeId: "vol04" },
    { symbol: "$\\in, \\; \\subset, \\; \\cup, \\; \\cap$", name: "Set Relations & Operations", meaning: "Element of, subset, union (OR), and intersection (AND).", example: "$2 \\in \\{1,2\\} \\subset \\mathbb{N}$", volumeId: "vol04" },
    { symbol: "$\\lim_{x \\to a} f(x)$", name: "Limit", meaning: "The value f(x) approaches as x gets arbitrarily close to a.", example: "$\\lim_{h \\to 0} \\frac{\\sin h}{h} = 1$", volumeId: "vol05" },
    { symbol: "$\\frac{dy}{dx}, \\; f'(x)$", name: "Derivative", meaning: "Instantaneous rate of change (slope of the tangent line) at x.", example: "$\\frac{d}{dx}(x^3) = 3x^2$", volumeId: "vol05" },
    { symbol: "$\\int_a^b f(x)\\,dx$", name: "Definite Integral", meaning: "Signed accumulated area under f(x) from x = a to x = b.", example: "$\\int_0^1 x^2\\,dx = \\frac{1}{3}$", volumeId: "vol05" },
    { symbol: "$\\det(A), \\; A\\mathbf{v} = \\lambda \\mathbf{v}$", name: "Determinant & Eigenvalue", meaning: "Area/volume scale factor of matrix A; special direction v stretched by λ.", example: "$\\det(I) = 1$", volumeId: "vol06" },
    { symbol: "$P(A \\mid B), \\; \\mathbb{E}[X]$", name: "Conditional Probability & Expected Value", meaning: "Probability of A given B occurred; long-run average of random variable X.", example: "$\\mathbb{E}[\\text{die}] = 3.5$", volumeId: "vol07" },
    { symbol: "$\\nabla f, \\; \\frac{\\partial f}{\\partial x}$", name: "Gradient & Partial Derivative", meaning: "Direction of steepest ascent; derivative holding other variables constant.", example: "$\\nabla(x^2+y^2) = (2x, 2y)$", volumeId: "vol08" },
    { symbol: "$G \\cong H, \\; \\chi = V - E + F$", name: "Isomorphism & Euler Characteristic", meaning: "Two structures have identical shape; topological invariant of a surface.", example: "$\\chi(\\text{sphere}) = 2$", volumeId: "vol09" },
  ];

  /* ========================================================================
     1. Offline-Resilient LaTeX Renderer & Full Markdown Parser
     ======================================================================== */

  function escapeHtml(str) {
    return String(str)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;");
  }

  const LATEX_SYMBOLS = {
    alpha: "α", beta: "β", gamma: "γ", delta: "δ", epsilon: "ϵ", varepsilon: "ε",
    zeta: "ζ", eta: "η", theta: "θ", vartheta: "ϑ", iota: "ι", kappa: "κ",
    lambda: "λ", mu: "μ", nu: "ν", xi: "ξ", pi: "π", varpi: "ϖ", rho: "ρ",
    varrho: "ϱ", sigma: "σ", varsigma: "ς", tau: "τ", upsilon: "υ", phi: "ϕ",
    varphi: "φ", chi: "χ", psi: "ψ", omega: "ω",
    Gamma: "Γ", Delta: "Δ", Theta: "Θ", Lambda: "Λ", Xi: "Ξ", Pi: "Π",
    Sigma: "Σ", Upsilon: "Υ", Phi: "Φ", Psi: "Ψ", Omega: "Ω",
    times: "×", cdot: "·", div: "÷", pm: "±", mp: "∓", ast: "∗", star: "⋆",
    circ: "∘", bullet: "•", oplus: "⊕", otimes: "⊗", odot: "⊙",
    le: "≤", leq: "≤", ge: "≥", geq: "≥", ne: "≠", neq: "≠", approx: "≈",
    equiv: "≡", sim: "∼", simeq: "≃", cong: "≅", propto: "∝", ll: "≪", gg: "≫",
    infty: "∞", partial: "∂", nabla: "∇", hbar: "ℏ", ell: "ℓ", aleph: "ℵ",
    Re: "ℜ", Im: "ℑ", wp: "℘",
    sum: "∑", prod: "∏", coprod: "∐", int: "∫", iint: "∬", iiint: "∭", oint: "∮",
    to: "→", rightarrow: "→", leftarrow: "←", leftrightarrow: "↔", mapsto: "↦",
    longrightarrow: "⟶", longleftarrow: "⟵", longleftrightarrow: "⟷", longmapsto: "⟼",
    Rightarrow: "⇒", Leftarrow: "⇐", Leftrightarrow: "⇔", iff: "⟺", implies: "⟹",
    Longrightarrow: "⟹", Longleftarrow: "⟸", Longleftrightarrow: "⟺",
    uparrow: "↑", downarrow: "↓", nearrow: "↗", searrow: "↘",
    in: "∈", notin: "∉", ni: "∋", subset: "⊂", subseteq: "⊆", supset: "⊃",
    supseteq: "⊇", cup: "∪", cap: "∩", bigcup: "⋃", bigcap: "⋂",
    emptyset: "∅", varnothing: "∅", setminus: "∖", backslash: "\\",
    forall: "∀", exists: "∃", nexists: "∄", neg: "¬", lnot: "¬",
    land: "∧", wedge: "∧", lor: "∨", vee: "∨", top: "⊤", bot: "⊥",
    vdash: "⊢", models: "⊨", therefore: "∴", because: "∵",
    perp: "⊥", parallel: "∥", angle: "∠", triangle: "△", square: "□",
    triangleleft: "◁", triangleright: "▷", trianglelefteq: "⊴", trianglerighteq: "⊵",
    vartriangleleft: "⊲", vartriangleright: "⊳",
    ulcorner: "⌜", urcorner: "⌝", llcorner: "⌞", lrcorner: "⌟",
    blacksquare: "■", qed: "∎",
    dots: "…", ldots: "…", cdots: "⋯", vdots: "⋮", ddots: "⋱",
    langle: "⟨", rangle: "⟩", lfloor: "⌊", rfloor: "⌋", lceil: "⌈", rceil: "⌉",
    mid: "∣", nmid: "∤", prime: "′", degree: "°",
    sin: "sin", cos: "cos", tan: "tan", cot: "cot", sec: "sec", csc: "csc",
    arcsin: "arcsin", arccos: "arccos", arctan: "arctan",
    sinh: "sinh", cosh: "cosh", tanh: "tanh",
    log: "log", ln: "ln", exp: "exp", lim: "lim", limsup: "lim sup", liminf: "lim inf",
    max: "max", min: "min", sup: "sup", inf: "inf", arg: "arg", det: "det",
    dim: "dim", ker: "ker", gcd: "gcd", lcm: "lcm", mod: "mod", bmod: "&#8201;mod&#8201;", deg: "deg",
    Pr: "Pr", Var: "Var", Cov: "Cov",
  };

  const BLACKBOARD_MAP = {
    N: "ℕ", Z: "ℤ", Q: "ℚ", R: "ℝ", C: "ℂ", F: "𝔽", P: "ℙ", E: "𝔼", H: "ℍ",
  };

  function readLatexGroup(src, idx) {
    while (idx < src.length && /\s/.test(src[idx])) idx++;
    if (idx >= src.length) return { content: "", next: idx };
    if (src[idx] === "{") {
      let depth = 1;
      let j = idx + 1;
      while (j < src.length && depth > 0) {
        if (src[j] === "\\" && j + 1 < src.length) {
          j += 2;
          continue;
        }
        if (src[j] === "{") depth++;
        else if (src[j] === "}") depth--;
        j++;
      }
      return { content: src.slice(idx + 1, j - 1), next: j };
    }
    if (src[idx] === "\\") {
      const m = src.slice(idx).match(/^\\[A-Za-z]+|^\\./);
      if (m) return { content: m[0], next: idx + m[0].length };
    }
    return { content: src[idx], next: idx + 1 };
  }

  function convertLatexTokens(tex) {
    let out = "";
    let i = 0;
    const len = tex.length;

    while (i < len) {
      const ch = tex[i];

      // Environments: \begin{...}...\end{...}
      if (tex.startsWith("\\begin{", i)) {
        const endName = tex.indexOf("}", i + 7);
        if (endName !== -1) {
          const env = tex.slice(i + 7, endName).trim();
          const closeTag = "\\end{" + env + "}";
          const closeIdx = tex.indexOf(closeTag, endName + 1);
          if (closeIdx !== -1) {
            let body = tex.slice(endName + 1, closeIdx).trim();
            // Skip column spec for array environment
            if (env === "array" && body.startsWith("{")) {
              const colSpec = readLatexGroup(body, 0);
              body = body.slice(colSpec.next).trim();
            }
            const cls =
              env === "pmatrix" ? "paren" :
              env === "bmatrix" ? "bracket" :
              env === "vmatrix" || env === "Vmatrix" ? "vbar" :
              env === "cases" ? "cases" : "plain";
            const rows = body.split(/\\\\/);
            const rowsHtml = rows
              .map((row) => {
                const cells = row.split("&").map((c) => "<td>" + convertLatexTokens(c.trim()) + "</td>");
                return "<tr>" + cells.join("") + "</tr>";
              })
              .join("");
            out += '<table class="m-matrix ' + cls + '"><tbody>' + rowsHtml + "</tbody></table>";
            i = closeIdx + closeTag.length;
            continue;
          }
        }
      }

      if (ch === "\\") {
        // Escaped special chars
        const nextCh = tex[i + 1];
        if (nextCh && !/[A-Za-z]/.test(nextCh)) {
          if (nextCh === "," || nextCh === ";" || nextCh === ":" || nextCh === " ") {
            out += "&#8201;";
          } else if (nextCh === "!") {
            // negative thin space -> omit
          } else if (nextCh === "\\") {
            out += "<br/>";
          } else if (nextCh === "|") {
            out += "‖";
          } else {
            out += escapeHtml(nextCh);
          }
          i += 2;
          continue;
        }

        const cmdMatch = tex.slice(i + 1).match(/^[A-Za-z]+/);
        if (!cmdMatch) {
          i++;
          continue;
        }
        const cmd = cmdMatch[0];
        i += 1 + cmd.length;

        // Sizing/formatting no-ops (\left. and \right. consume invisible delimiter '.')
        if (cmd === "left" || cmd === "right") {
          let cur = i;
          while (cur < len && /\s/.test(tex[cur])) cur++;
          if (tex[cur] === ".") {
            i = cur + 1;
          }
          continue;
        }
        if (
          cmd === "displaystyle" || cmd === "textstyle" || cmd === "big" ||
          cmd === "Big" || cmd === "bigg" || cmd === "Bigg" || cmd === "limits" || cmd === "nolimits"
        ) {
          continue;
        }
        if (cmd === "quad") { out += "&emsp;"; continue; }
        if (cmd === "qquad") { out += "&emsp;&emsp;"; continue; }
        if (cmd === "not") {
          const nextCmd = tex.slice(i).match(/^\s*\\([A-Za-z]+)/);
          if (nextCmd && nextCmd[1] === "in") {
            out += "∉";
            i += nextCmd[0].length;
            continue;
          }
          if (nextCmd && nextCmd[1] === "equiv") {
            out += "≢";
            i += nextCmd[0].length;
            continue;
          }
          out += "̸";
          continue;
        }

        if (cmd === "frac" || cmd === "dfrac" || cmd === "tfrac") {
          const num = readLatexGroup(tex, i);
          const den = readLatexGroup(tex, num.next);
          i = den.next;
          out +=
            '<span class="m-frac"><span class="m-num">' +
            convertLatexTokens(num.content) +
            '</span><span class="m-den">' +
            convertLatexTokens(den.content) +
            "</span></span>";
          continue;
        }

        if (cmd === "binom" || cmd === "dbinom") {
          const top = readLatexGroup(tex, i);
          const bot = readLatexGroup(tex, top.next);
          i = bot.next;
          out +=
            '(<span class="m-frac"><span class="m-num" style="border:none">' +
            convertLatexTokens(top.content) +
            '</span><span class="m-den">' +
            convertLatexTokens(bot.content) +
            "</span></span>)";
          continue;
        }

        if (cmd === "sqrt") {
          let rootHtml = "";
          let cur = i;
          while (cur < len && /\s/.test(tex[cur])) cur++;
          if (tex[cur] === "[") {
            const closeBr = tex.indexOf("]", cur + 1);
            if (closeBr !== -1) {
              rootHtml = "<sup>" + convertLatexTokens(tex.slice(cur + 1, closeBr)) + "</sup>";
              cur = closeBr + 1;
            }
          }
          const arg = readLatexGroup(tex, cur);
          i = arg.next;
          out += rootHtml + '√<span class="m-sqrt">' + convertLatexTokens(arg.content) + "</span>";
          continue;
        }

        if (cmd === "text" || cmd === "textrm" || cmd === "mathrm" || cmd === "operatorname" || cmd === "mathsf") {
          const arg = readLatexGroup(tex, i);
          i = arg.next;
          out += "<span>" + escapeHtml(arg.content) + "</span>";
          continue;
        }

        if (cmd === "textbf" || cmd === "mathbf" || cmd === "boldsymbol" || cmd === "bm") {
          const arg = readLatexGroup(tex, i);
          i = arg.next;
          out += "<strong>" + convertLatexTokens(arg.content) + "</strong>";
          continue;
        }

        if (cmd === "mathbb") {
          const arg = readLatexGroup(tex, i);
          i = arg.next;
          const mapped = arg.content
            .split("")
            .map((c) => BLACKBOARD_MAP[c] || escapeHtml(c))
            .join("");
          out += "<span>" + mapped + "</span>";
          continue;
        }

        if (cmd === "mathcal" || cmd === "mathfrak") {
          const arg = readLatexGroup(tex, i);
          i = arg.next;
          out += "<em>" + escapeHtml(arg.content) + "</em>";
          continue;
        }

        if (cmd === "pmod") {
          const arg = readLatexGroup(tex, i);
          i = arg.next;
          out += " (mod " + convertLatexTokens(arg.content) + ")";
          continue;
        }

        if (cmd === "overline" || cmd === "bar") {
          const arg = readLatexGroup(tex, i);
          i = arg.next;
          out += '<span class="m-over">' + convertLatexTokens(arg.content) + "</span>";
          continue;
        }

        if (cmd === "hat" || cmd === "widehat") {
          const arg = readLatexGroup(tex, i);
          i = arg.next;
          out += convertLatexTokens(arg.content) + "&#770;";
          continue;
        }

        if (cmd === "vec") {
          const arg = readLatexGroup(tex, i);
          i = arg.next;
          out += "<strong>" + convertLatexTokens(arg.content) + "</strong>&#8407;";
          continue;
        }

        if (cmd === "tilde" || cmd === "widetilde") {
          const arg = readLatexGroup(tex, i);
          i = arg.next;
          out += convertLatexTokens(arg.content) + "&#771;";
          continue;
        }

        if (cmd === "dot") {
          const arg = readLatexGroup(tex, i);
          i = arg.next;
          out += convertLatexTokens(arg.content) + "&#775;";
          continue;
        }

        if (cmd === "ddot") {
          const arg = readLatexGroup(tex, i);
          i = arg.next;
          out += convertLatexTokens(arg.content) + "&#776;";
          continue;
        }

        if (cmd === "phantom" || cmd === "hphantom") {
          const arg = readLatexGroup(tex, i);
          i = arg.next;
          out += '<span style="visibility:hidden">' + convertLatexTokens(arg.content) + "</span>";
          continue;
        }

        if (cmd === "xrightarrow" || cmd === "xleftarrow") {
          let cur = i;
          while (cur < len && /\s/.test(tex[cur])) cur++;
          if (tex[cur] === "[") {
            const closeBr = tex.indexOf("]", cur + 1);
            if (closeBr !== -1) cur = closeBr + 1;
          }
          const lbl = readLatexGroup(tex, cur);
          i = lbl.next;
          const arrowChar = cmd === "xrightarrow" ? "⟶" : "⟵";
          out +=
            '<span class="m-xarrow"><span class="m-xarrow-lbl">' +
            convertLatexTokens(lbl.content) +
            '</span><span>' + arrowChar + "</span></span>";
          continue;
        }

        if (cmd === "stackrel" || cmd === "overset") {
          const top = readLatexGroup(tex, i);
          const bot = readLatexGroup(tex, top.next);
          i = bot.next;
          out +=
            '<span class="m-stack"><span class="m-stack-top">' +
            convertLatexTokens(top.content) +
            '</span><span class="m-stack-bot">' +
            convertLatexTokens(bot.content) +
            "</span></span>";
          continue;
        }

        if (cmd === "underbrace") {
          const arg = readLatexGroup(tex, i);
          i = arg.next;
          out += '<span class="m-underbrace">' + convertLatexTokens(arg.content) + "</span>";
          continue;
        }

        if (cmd === "overbrace") {
          const arg = readLatexGroup(tex, i);
          i = arg.next;
          out += '<span class="m-overbrace">' + convertLatexTokens(arg.content) + "</span>";
          continue;
        }

        if (cmd === "boxed") {
          const arg = readLatexGroup(tex, i);
          i = arg.next;
          out +=
            '<span style="border:1px solid currentColor;padding:0.08em 0.3em;border-radius:4px">' +
            convertLatexTokens(arg.content) +
            "</span>";
          continue;
        }

        if (Object.prototype.hasOwnProperty.call(LATEX_SYMBOLS, cmd)) {
          out += LATEX_SYMBOLS[cmd];
        } else {
          out += escapeHtml(cmd);
        }
        continue;
      }

      if (ch === "^") {
        const arg = readLatexGroup(tex, i + 1);
        i = arg.next;
        out += "<sup>" + convertLatexTokens(arg.content) + "</sup>";
        continue;
      }

      if (ch === "_") {
        const arg = readLatexGroup(tex, i + 1);
        i = arg.next;
        out += "<sub>" + convertLatexTokens(arg.content) + "</sub>";
        continue;
      }

      if (ch === "{") {
        const arg = readLatexGroup(tex, i);
        i = arg.next;
        out += convertLatexTokens(arg.content);
        continue;
      }

      if (ch === "}") {
        i++;
        continue;
      }

      if (ch === "~") {
        out += "&nbsp;";
        i++;
        continue;
      }

      if (ch === "-") {
        out += "−";
        i++;
        continue;
      }

      if (/[A-Za-z]/.test(ch)) {
        out += '<span class="m-var">' + ch + "</span>";
        i++;
        continue;
      }

      out += escapeHtml(ch);
      i++;
    }

    return out;
  }

  function renderLatexFallback(tex, displayMode) {
    const html = convertLatexTokens(tex.trim());
    if (displayMode) {
      return '<span class="math-fallback display">' + html + "</span>";
    }
    return '<span class="math-fallback">' + html + "</span>";
  }

  function renderMath(tex, displayMode) {
    if (typeof window.katex !== "undefined" && typeof window.katex.renderToString === "function") {
      try {
        return window.katex.renderToString(tex, {
          displayMode: Boolean(displayMode),
          throwOnError: false,
          strict: false,
          trust: false,
        });
      } catch (_err) {
        return renderLatexFallback(tex, displayMode);
      }
    }
    return renderLatexFallback(tex, displayMode);
  }

  // Compute character ranges covered by fenced code blocks so <details> extraction ignores fences
  function findFenceRanges(text) {
    const ranges = [];
    let pos = 0;
    let inFence = false;
    let fenceChar = "";
    let fenceLen = 0;
    let startPos = 0;
    const lines = text.split("\n");
    for (let idx = 0; idx < lines.length; idx++) {
      const line = lines[idx];
      const lineEnd = pos + line.length;
      const fm = line.match(/^[ \t]*(`{3,}|~{3,})/);
      if (!inFence && fm) {
        inFence = true;
        fenceChar = fm[1][0];
        fenceLen = fm[1].length;
        startPos = pos;
      } else if (inFence) {
        const closeRe = new RegExp("^[ \\t]*" + fenceChar + "{" + fenceLen + ",}[ \\t]*$");
        if (closeRe.test(line)) {
          ranges.push([startPos, lineEnd]);
          inFence = false;
        }
      }
      pos = lineEnd + 1;
    }
    if (inFence) ranges.push([startPos, text.length]);
    return ranges;
  }

  function isInRanges(idx, ranges) {
    for (let r = 0; r < ranges.length; r++) {
      if (idx >= ranges[r][0] && idx < ranges[r][1]) return true;
    }
    return false;
  }

  // Extract <details>...</details> blocks cleanly (fence-aware, supports nesting)
  function extractDetailsBlocks(text, detailsStore) {
    const fenceRanges = findFenceRanges(text);
    let out = "";
    let i = 0;
    const lower = text.toLowerCase();
    const len = text.length;

    while (i < len) {
      let openIdx = lower.indexOf("<details", i);
      while (openIdx !== -1 && isInRanges(openIdx, fenceRanges)) {
        openIdx = lower.indexOf("<details", openIdx + 8);
      }
      if (openIdx === -1) {
        out += text.slice(i);
        break;
      }
      const openEnd = text.indexOf(">", openIdx);
      if (openEnd === -1) {
        out += text.slice(i);
        break;
      }
      out += text.slice(i, openIdx);

      // Find matching </details> accounting for nested <details> (skipping fenced code)
      let depth = 1;
      let cursor = openEnd + 1;
      let closeIdx = -1;
      while (cursor < len && depth > 0) {
        let nextOpen = lower.indexOf("<details", cursor);
        while (nextOpen !== -1 && isInRanges(nextOpen, fenceRanges)) {
          nextOpen = lower.indexOf("<details", nextOpen + 8);
        }
        let nextClose = lower.indexOf("</details>", cursor);
        while (nextClose !== -1 && isInRanges(nextClose, fenceRanges)) {
          nextClose = lower.indexOf("</details>", nextClose + 10);
        }
        if (nextClose === -1) break;
        if (nextOpen !== -1 && nextOpen < nextClose) {
          depth++;
          cursor = nextOpen + 8;
        } else {
          depth--;
          if (depth === 0) {
            closeIdx = nextClose;
          } else {
            cursor = nextClose + 10;
          }
        }
      }

      if (closeIdx === -1) {
        out += text.slice(openIdx);
        break;
      }

      const innerRaw = text.slice(openEnd + 1, closeIdx);
      let summaryText = "Show details";
      let bodyMd = innerRaw;
      const sumMatch = innerRaw.match(/<summary[^>]*>([\s\S]*?)<\/summary>/i);
      if (sumMatch) {
        summaryText = sumMatch[1].trim();
        bodyMd = innerRaw.slice(sumMatch.index + sumMatch[0].length).trim();
      }

      const id = detailsStore.length;
      detailsStore.push({ summary: summaryText, body: bodyMd });
      out += "\n\n@@DETAILS" + id + "@@\n\n";
      i = closeIdx + 10;
    }

    return out;
  }

  // Extract fenced code blocks line-by-line
  function extractFencedCode(text, codeStore) {
    const lines = text.split("\n");
    const outLines = [];
    let inFence = false;
    let fenceChar = "";
    let fenceLen = 0;
    let lang = "";
    let buf = [];

    for (let idx = 0; idx < lines.length; idx++) {
      const line = lines[idx];
      const fm = line.match(/^[ \t]*(`{3,}|~{3,})(.*)$/);
      if (!inFence && fm) {
        inFence = true;
        fenceChar = fm[1][0];
        fenceLen = fm[1].length;
        lang = fm[2].trim().split(/\s+/)[0] || "";
        buf = [];
        continue;
      }
      if (inFence) {
        const closeRe = new RegExp("^[ \\t]*" + fenceChar + "{" + fenceLen + ",}[ \\t]*$");
        if (closeRe.test(line)) {
          const id = codeStore.length;
          codeStore.push({ lang: lang, code: buf.join("\n") });
          outLines.push("@@CODEBLOCK" + id + "@@");
          inFence = false;
          buf = [];
          continue;
        }
        buf.push(line);
      } else {
        outLines.push(line);
      }
    }

    if (inFence) {
      const id = codeStore.length;
      codeStore.push({ lang: lang, code: buf.join("\n") });
      outLines.push("@@CODEBLOCK" + id + "@@");
    }

    return outLines.join("\n");
  }

  // Extract inline code (`...` and ``...``)
  function extractInlineCode(text, inlineCodeStore) {
    let out = "";
    let i = 0;
    const len = text.length;
    while (i < len) {
      if (text[i] === "`") {
        let ticks = 0;
        while (i + ticks < len && text[i + ticks] === "`") ticks++;
        const delim = "`".repeat(ticks);
        const endIdx = text.indexOf(delim, i + ticks);
        if (endIdx !== -1 && text.slice(i + ticks, endIdx).indexOf("\n\n") === -1) {
          let code = text.slice(i + ticks, endIdx);
          if (code.length >= 2 && code[0] === " " && code[code.length - 1] === " " && /[^ ]/.test(code)) {
            code = code.slice(1, -1);
          }
          const id = inlineCodeStore.length;
          inlineCodeStore.push(code);
          out += "@@INLINECODE" + id + "@@";
          i = endIdx + ticks;
          continue;
        }
      }
      out += text[i];
      i++;
    }
    return out;
  }

  // Single-pass math extractor: protects all LaTeX BEFORE markdown parsing
  function extractMath(text, mathStore) {
    let out = "";
    let i = 0;
    const len = text.length;

    function isEscaped(str, pos) {
      let backslashes = 0;
      let k = pos - 1;
      while (k >= 0 && str[k] === "\\") {
        backslashes++;
        k--;
      }
      return backslashes % 2 === 1;
    }

    while (i < len) {
      // Escaped dollar sign outside math -> literal $
      if (text[i] === "\\" && text[i + 1] === "$") {
        out += "@@ESCDOLLAR@@";
        i += 2;
        continue;
      }

      // Display math \[ ... \]
      if (text[i] === "\\" && text[i + 1] === "[") {
        const closeIdx = text.indexOf("\\]", i + 2);
        if (closeIdx !== -1) {
          const id = mathStore.length;
          mathStore.push({ display: true, tex: text.slice(i + 2, closeIdx).trim() });
          out += "@@MATH" + id + "@@";
          i = closeIdx + 2;
          continue;
        }
      }

      // Inline math \( ... \)
      if (text[i] === "\\" && text[i + 1] === "(") {
        const closeIdx = text.indexOf("\\)", i + 2);
        if (closeIdx !== -1 && text.slice(i + 2, closeIdx).indexOf("\n\n") === -1) {
          const id = mathStore.length;
          mathStore.push({ display: false, tex: text.slice(i + 2, closeIdx).trim() });
          out += "@@MATH" + id + "@@";
          i = closeIdx + 2;
          continue;
        }
      }

      // Display math $$ ... $$
      if (text[i] === "$" && text[i + 1] === "$") {
        let j = i + 2;
        let found = -1;
        while (j < len - 1) {
          if (text[j] === "$" && text[j + 1] === "$" && !isEscaped(text, j)) {
            found = j;
            break;
          }
          j++;
        }
        if (found !== -1) {
          const id = mathStore.length;
          mathStore.push({ display: true, tex: text.slice(i + 2, found).trim() });
          out += "@@MATH" + id + "@@";
          i = found + 2;
          continue;
        }
      }

      // Inline math $ ... $
      if (text[i] === "$" && text[i + 1] !== "$" && text[i + 1] !== "\n") {
        let j = i + 1;
        let found = -1;
        while (j < len) {
          if (text[j] === "\n" && text[j + 1] === "\n") break;
          if (text[j] === "$" && !isEscaped(text, j)) {
            if (text[j + 1] !== "$") {
              found = j;
              break;
            }
          }
          j++;
        }
        if (found !== -1) {
          const inner = text.slice(i + 1, found);
          const charAfter = text[found + 1] || "";
          // Guard against accidental unescaped currency like "$5 and $10"
          const looksLikeCurrencyPair =
            /^\d/.test(inner) &&
            /\s$/.test(inner) &&
            /\d/.test(charAfter);
          if (inner.trim().length > 0 && !looksLikeCurrencyPair) {
            const id = mathStore.length;
            mathStore.push({ display: false, tex: inner.trim() });
            out += "@@MATH" + id + "@@";
            i = found + 1;
            continue;
          }
        }
      }

      out += text[i];
      i++;
    }

    return out;
  }

  function applyInlineFormatting(str) {
    // Allow harmless inline tags like <br>, <sup>, <sub> before escaping everything else
    let s = str
      .replace(/<br\s*\/?>/gi, "@@BRTAG@@")
      .replace(/<sup>/gi, "@@SUPOPEN@@")
      .replace(/<\/sup>/gi, "@@SUPCLOSE@@")
      .replace(/<sub>/gi, "@@SUBOPEN@@")
      .replace(/<\/sub>/gi, "@@SUBCLOSE@@");

    s = escapeHtml(s);

    // Links: [label](url)
    s = s.replace(/\[([^\]]+)\]\(([^)\s]+)(?:\s+"([^"]*)")?\)/g, function (_m, label, url, title) {
      const cleanUrl = url.trim();
      if (/^javascript:/i.test(cleanUrl)) return label;
      const titleAttr = title ? ' title="' + escapeHtml(title) + '"' : "";
      if (/\.md(#.*)?$/i.test(cleanUrl)) {
        return '<a href="#" class="md-internal-link" data-md-target="' + escapeHtml(cleanUrl) + '"' + titleAttr + ">" + label + "</a>";
      }
      const external = /^https?:\/\//i.test(cleanUrl) ? ' target="_blank" rel="noopener noreferrer"' : "";
      return '<a href="' + escapeHtml(cleanUrl) + '"' + external + titleAttr + ">" + label + "</a>";
    });

    // Bold + Italic ***text*** (standalone, no nested *)
    s = s.replace(/(^|[^*])\*\*\*([^\s*](?:[^*]*?[^\s*])?)\*\*\*(?!\*)/g, "$1<strong><em>$2</em></strong>");
    // Bold **text** — supports nested *italic* inside bold, including trailing *** (e.g. **Title — *OPEN***)
    s = s.replace(/\*\*(\S(?:(?!\*\*).)*?\S|\S)\*\*(\*?)/g, function (_m, inner, extraStar) {
      if (extraStar === "*") {
        const starCount = (inner.match(/\*/g) || []).length;
        if (starCount % 2 === 1) {
          return "<strong>" + inner + "*</strong>";
        }
        return "<strong>" + inner + "</strong>*";
      }
      return "<strong>" + inner + "</strong>";
    });
    // Bold __text__ (word-boundary safe)
    s = s.replace(/(^|[\s([{"'])__([^_\s][^_]*?[^_\s]|[^_\s])__(?=[\s.,;:!?)\]}"']|$)/g, "$1<strong>$2</strong>");
    // Italic *text*
    s = s.replace(/(^|[^*])\*([^*\s](?:[^*]*?[^*\s])?)\*(?!\*)/g, "$1<em>$2</em>");
    // Italic _text_ (word-boundary safe so snake_case is never italicized)
    s = s.replace(/(^|[\s([{"'])_([^_\s](?:[^_]*?[^_\s])?)_(?=[\s.,;:!?)\]}"']|$)/g, "$1<em>$2</em>");
    // Strikethrough ~~text~~
    s = s.replace(/~~([^~]+?)~~/g, "<del>$1</del>");

    s = s
      .replace(/@@BRTAG@@/g, "<br/>")
      .replace(/@@SUPOPEN@@/g, "<sup>")
      .replace(/@@SUPCLOSE@@/g, "</sup>")
      .replace(/@@SUBOPEN@@/g, "<sub>")
      .replace(/@@SUBCLOSE@@/g, "</sub>");

    return s;
  }

  function splitTableRowCells(line) {
    let s = line.trim();
    if (s.startsWith("|")) s = s.slice(1);
    if (s.endsWith("|")) s = s.slice(0, -1);
    const cells = [];
    let buf = "";
    for (let i = 0; i < s.length; i++) {
      if (s[i] === "\\" && s[i + 1] === "|") {
        buf += "|";
        i++;
      } else if (s[i] === "|") {
        cells.push(buf.trim());
        buf = "";
      } else {
        buf += s[i];
      }
    }
    cells.push(buf.trim());
    return cells;
  }

  function isTableSeparator(line) {
    return /^\s*\|?\s*:?-+:?\s*(\|\s*:?-+:?\s*)+\|?\s*$/.test(line);
  }

  function parseTableAlignments(line) {
    return splitTableRowCells(line).map(function (cell) {
      const c = cell.trim();
      const left = c.startsWith(":");
      const right = c.endsWith(":");
      if (left && right) return "center";
      if (right) return "right";
      return "left";
    });
  }

  function renderBlocks(text, mathStore) {
    const lines = text.split("\n");
    const html = [];
    let i = 0;
    const n = lines.length;

    function isSpecialBlockStart(idx) {
      if (idx >= n) return true;
      const line = lines[idx];
      const trimmed = line.trim();
      if (trimmed === "") return true;
      if (/^@@(?:CODEBLOCK|DETAILS)\d+@@$/.test(trimmed)) return true;
      if (/^@@MATH(\d+)@@$/.test(trimmed)) {
        const mId = parseInt(trimmed.slice(6, -2), 10);
        if (mathStore[mId] && mathStore[mId].display) return true;
      }
      if (/^#{1,6}\s+/.test(line)) return true;
      if (/^\s*(?:---+|\*\*\*+|___+)\s*$/.test(line)) return true;
      if (/^\s*>\s?/.test(line)) return true;
      if (/^\s*[-*+]\s+/.test(line) || /^\s*\d+[.)]\s+/.test(line)) return true;
      if (line.indexOf("|") !== -1 && idx + 1 < n && isTableSeparator(lines[idx + 1])) return true;
      return false;
    }

    function parseList(startIdx) {
      const firstLine = lines[startIdx];
      const baseIndent = firstLine.match(/^(\s*)/)[1].length;
      const orderedMatch = firstLine.match(/^\s*(\d+)[.)]\s+/);
      const isOrdered = Boolean(orderedMatch);
      const startNum = isOrdered ? parseInt(orderedMatch[1], 10) : 1;
      const startAttr = isOrdered && startNum !== 1 ? ' start="' + startNum + '"' : "";
      const tag = isOrdered ? "ol" : "ul";
      const items = [];
      let idx = startIdx;

      while (idx < n) {
        const line = lines[idx];
        if (line.trim() === "") {
          // Check if the list continues after a single blank line
          if (idx + 1 < n) {
            const nextLine = lines[idx + 1];
            const nextIndent = nextLine.match(/^(\s*)/)[1].length;
            const nextMatch = isOrdered
              ? /^\s*\d+[.)]\s+/.test(nextLine)
              : /^\s*[-*+]\s+/.test(nextLine);
            if (nextMatch && nextIndent === baseIndent) {
              idx++;
              continue;
            }
          }
          break;
        }

        const indent = line.match(/^(\s*)/)[1].length;
        const itemMatch = isOrdered
          ? line.match(/^\s*\d+[.)]\s+(.*)$/)
          : line.match(/^\s*[-*+]\s+(.*)$/);

        if (itemMatch && indent === baseIndent) {
          const itemParts = [applyInlineFormatting(itemMatch[1])];
          idx++;

          // Gather continuation lines or nested lists for this item
          while (idx < n) {
            const sub = lines[idx];
            if (sub.trim() === "") break;
            const subIndent = sub.match(/^(\s*)/)[1].length;
            const isNestedList =
              subIndent > baseIndent &&
              (/^\s*[-*+]\s+/.test(sub) || /^\s*\d+[.)]\s+/.test(sub));
            if (isNestedList) {
              const nested = parseList(idx);
              itemParts.push(nested.html);
              idx = nested.nextIdx;
              continue;
            }
            const isSibling =
              subIndent <= baseIndent &&
              (/^\s*[-*+]\s+/.test(sub) || /^\s*\d+[.)]\s+/.test(sub));
            if (isSibling) break;
            if (subIndent <= baseIndent && isSpecialBlockStart(idx)) break;
            itemParts.push(" " + applyInlineFormatting(sub.trim()));
            idx++;
          }

          items.push("<li>" + itemParts.join("") + "</li>");
        } else if (indent > baseIndent && (/^\s*[-*+]\s+/.test(line) || /^\s*\d+[.)]\s+/.test(line))) {
          const nested = parseList(idx);
          if (items.length > 0) {
            items[items.length - 1] = items[items.length - 1].replace(/<\/li>$/, nested.html + "</li>");
          } else {
            items.push("<li>" + nested.html + "</li>");
          }
          idx = nested.nextIdx;
        } else {
          break;
        }
      }

      return { html: "<" + tag + startAttr + ">" + items.join("") + "</" + tag + ">", nextIdx: idx };
    }

    while (i < n) {
      const line = lines[i];
      const trimmed = line.trim();

      if (trimmed === "") {
        i++;
        continue;
      }

      // Standalone block placeholders
      if (/^@@(?:CODEBLOCK|DETAILS)\d+@@$/.test(trimmed)) {
        html.push(trimmed);
        i++;
        continue;
      }

      if (/^@@MATH(\d+)@@$/.test(trimmed)) {
        const mId = parseInt(trimmed.slice(6, -2), 10);
        if (mathStore[mId] && mathStore[mId].display) {
          html.push('<div class="math-display-wrap">@@MATH' + mId + "@@</div>");
          i++;
          continue;
        }
      }

      // Headings
      const hMatch = line.match(/^(#{1,6})\s+(.*)$/);
      if (hMatch) {
        const level = hMatch[1].length;
        html.push("<h" + level + ">" + applyInlineFormatting(hMatch[2].trim()) + "</h" + level + ">");
        i++;
        continue;
      }

      // Horizontal rule
      if (/^\s*(?:---+|\*\*\*+|___+)\s*$/.test(line)) {
        html.push("<hr/>");
        i++;
        continue;
      }

      // Blockquote
      if (/^\s*>\s?/.test(line)) {
        const qLines = [];
        while (i < n && /^\s*>\s?/.test(lines[i])) {
          qLines.push(lines[i].replace(/^\s*>\s?/, ""));
          i++;
        }
        html.push("<blockquote>" + renderBlocks(qLines.join("\n"), mathStore) + "</blockquote>");
        continue;
      }

      // Table
      if (line.indexOf("|") !== -1 && i + 1 < n && isTableSeparator(lines[i + 1])) {
        const headers = splitTableRowCells(line);
        const aligns = parseTableAlignments(lines[i + 1]);
        i += 2;
        const bodyRows = [];
        while (i < n && lines[i].indexOf("|") !== -1 && lines[i].trim() !== "") {
          bodyRows.push(splitTableRowCells(lines[i]));
          i++;
        }
        const ths = headers
          .map(function (h, idx) {
            const al = aligns[idx] ? ' style="text-align:' + aligns[idx] + '"' : "";
            return "<th" + al + ">" + applyInlineFormatting(h) + "</th>";
          })
          .join("");
        const trs = bodyRows
          .map(function (row) {
            const tds = headers
              .map(function (_h, idx) {
                const al = aligns[idx] ? ' style="text-align:' + aligns[idx] + '"' : "";
                return "<td" + al + ">" + applyInlineFormatting(row[idx] || "") + "</td>";
              })
              .join("");
            return "<tr>" + tds + "</tr>";
          })
          .join("");
        html.push(
          '<div class="md-table-wrap"><table><thead><tr>' +
            ths +
            "</tr></thead><tbody>" +
            trs +
            "</tbody></table></div>"
        );
        continue;
      }

      // Lists
      if (/^\s*[-*+]\s+/.test(line) || /^\s*\d+[.)]\s+/.test(line)) {
        const parsed = parseList(i);
        html.push(parsed.html);
        i = parsed.nextIdx;
        continue;
      }

      // Paragraph
      const pLines = [trimmed];
      i++;
      while (i < n && !isSpecialBlockStart(i)) {
        pLines.push(lines[i].trim());
        i++;
      }
      html.push("<p>" + applyInlineFormatting(pLines.join(" ")) + "</p>");
    }

    return html.join("\n");
  }

  function renderMarkdown(rawMd) {
    if (!rawMd) return "";
    const normalized = String(rawMd).replace(/\r\n/g, "\n").replace(/\r/g, "\n");

    const codeStore = [];
    const detailsStore = [];
    const inlineCodeStore = [];
    const mathStore = [];

    let text = extractDetailsBlocks(normalized, detailsStore);
    text = extractFencedCode(text, codeStore);
    text = extractInlineCode(text, inlineCodeStore);
    text = extractMath(text, mathStore);

    let html = renderBlocks(text, mathStore);

    // Restore details (recursively rendered)
    html = html.replace(/@@DETAILS(\d+)@@/g, function (_m, idStr) {
      const item = detailsStore[parseInt(idStr, 10)];
      if (!item) return "";
      const sumLower = item.summary.toLowerCase();
      const extraClass = sumLower.indexOf("hint") !== -1
        ? " details-hint"
        : sumLower.indexOf("solution") !== -1
        ? " details-solution"
        : "";
      return (
        '<details class="md-details' + extraClass + '"><summary>' +
        renderInline(item.summary) +
        '</summary><div class="md-details-body">' +
        renderMarkdown(item.body) +
        "</div></details>"
      );
    });

    // Restore fenced code blocks
    html = html.replace(/@@CODEBLOCK(\d+)@@/g, function (_m, idStr) {
      const item = codeStore[parseInt(idStr, 10)];
      if (!item) return "";
      const cls = item.lang ? ' class="lang-' + escapeHtml(item.lang) + '"' : "";
      return '<pre class="code-block"><code' + cls + ">" + escapeHtml(item.code) + "</code></pre>";
    });

    // Restore inline code
    html = html.replace(/@@INLINECODE(\d+)@@/g, function (_m, idStr) {
      const code = inlineCodeStore[parseInt(idStr, 10)];
      return "<code>" + escapeHtml(code || "") + "</code>";
    });

    // Restore standalone display math wrappers without double margins
    html = html.replace(/<div class="math-display-wrap">@@MATH(\d+)@@<\/div>/g, function (_m, idStr) {
      const item = mathStore[parseInt(idStr, 10)];
      if (!item) return "";
      return '<div class="math-display-wrap">' + renderMath(item.tex, true) + "</div>";
    });

    // Restore remaining math expressions
    html = html.replace(/@@MATH(\d+)@@/g, function (_m, idStr) {
      const item = mathStore[parseInt(idStr, 10)];
      if (!item) return "";
      const rendered = renderMath(item.tex, item.display);
      return item.display
        ? '<span class="math-display-inline" style="display:block;text-align:center;margin:0.65rem 0;overflow-x:auto">' + rendered + "</span>"
        : rendered;
    });

    // Restore escaped dollar signs
    html = html.replace(/@@ESCDOLLAR@@/g, "$");

    return html;
  }

  function renderInline(rawText) {
    if (!rawText) return "";
    const inlineCodeStore = [];
    const mathStore = [];
    let text = extractInlineCode(String(rawText), inlineCodeStore);
    text = extractMath(text, mathStore);
    let html = applyInlineFormatting(text);

    html = html.replace(/@@INLINECODE(\d+)@@/g, function (_m, idStr) {
      return "<code>" + escapeHtml(inlineCodeStore[parseInt(idStr, 10)] || "") + "</code>";
    });
    html = html.replace(/@@MATH(\d+)@@/g, function (_m, idStr) {
      const item = mathStore[parseInt(idStr, 10)];
      return item ? renderMath(item.tex, item.display) : "";
    });
    html = html.replace(/@@ESCDOLLAR@@/g, "$");
    return html;
  }

  // Export renderer so labs.js & test harnesses can use it directly
  window.MathAtlasMarkdown = {
    renderMarkdown: renderMarkdown,
    renderInline: renderInline,
    renderMath: renderMath,
    renderLatexFallback: renderLatexFallback,
  };

  /* ========================================================================
     2. Application State & Persistence
     ======================================================================== */

  const DATA = window.MATH_ATLAS_DATA || { volumes: [], glossary: { sections: [], symbols: [], terms: [] }, stats: {} };

  function loadPersistedState() {
    try {
      const raw = window.localStorage.getItem(STORAGE_KEY);
      if (raw) return JSON.parse(raw);
    } catch (_err) {
      // Ignore storage errors under restricted file:// contexts
    }
    return {};
  }

  const saved = loadPersistedState();

  const state = {
    view: "map",
    theme: saved.theme === "dark" ? "dark" : "light",
    mastered: saved.mastered && typeof saved.mastered === "object" ? saved.mastered : {},
    currentVolId: (saved.lastLocation && saved.lastLocation.volId) || (DATA.volumes[0] && DATA.volumes[0].id) || "vol01",
    currentChId: (saved.lastLocation && saved.lastLocation.chId) || null,
    stepperMode: Boolean(saved.stepperMode),
    stepperIndex: 0,
    fontSize: typeof saved.fontSize === "number" ? Math.min(1.35, Math.max(0.88, saved.fontSize)) : 1.05,
    studyPath: "all",
    pillarFilter: "all",
    activeLab: "lab1",
    searchQuery: "",
    searchScope: "all",
    sidebarCollapsed: false,
    openSidebarVols: {},
  };

  function persistState() {
    try {
      window.localStorage.setItem(
        STORAGE_KEY,
        JSON.stringify({
          theme: state.theme,
          mastered: state.mastered,
          lastLocation: { volId: state.currentVolId, chId: state.currentChId },
          stepperMode: state.stepperMode,
          fontSize: state.fontSize,
        })
      );
    } catch (_err) {
      // Safe no-op
    }
  }

  function getVolume(volId) {
    return DATA.volumes.find(function (v) { return v.id === volId; }) || DATA.volumes[0];
  }

  function getAllChaptersFlat() {
    const list = [];
    DATA.volumes.forEach(function (vol) {
      vol.chapters.forEach(function (ch) {
        list.push({ vol: vol, ch: ch });
      });
    });
    return list;
  }

  function ensureValidSelection() {
    const vol = getVolume(state.currentVolId);
    if (!vol) return;
    state.currentVolId = vol.id;
    const found = vol.chapters.find(function (c) { return c.id === state.currentChId; });
    if (!found && vol.chapters.length > 0) {
      state.currentChId = vol.chapters[0].id;
    }
    state.openSidebarVols[vol.id] = true;
  }

  /* ========================================================================
     3. Theme, Header Progress & View Switching
     ======================================================================== */

  function applyTheme() {
    document.documentElement.setAttribute("data-theme", state.theme);
    const icon = document.getElementById("themeIcon");
    if (icon) icon.textContent = state.theme === "dark" ? "☀" : "☾";
    if (window.MathAtlasLabs && typeof window.MathAtlasLabs.onThemeChange === "function") {
      window.MathAtlasLabs.onThemeChange();
    }
  }

  function applyFontSize() {
    document.documentElement.style.setProperty("--reader-font-size", state.fontSize.toFixed(2) + "rem");
  }

  function updateMathEngineStatus() {
    const el = document.getElementById("mathEngineStatus");
    if (!el) return;
    const hasKatex = typeof window.katex !== "undefined";
    el.textContent = hasKatex
      ? "Math engine: KaTeX (live)"
      : "Math engine: Built-in Offline Renderer";
  }

  function updateGlobalProgress() {
    const flat = getAllChaptersFlat();
    const total = flat.length;
    const done = flat.filter(function (item) { return Boolean(state.mastered[item.ch.id]); }).length;
    const pct = total > 0 ? Math.round((done / total) * 100) : 0;

    const headerText = document.getElementById("headerProgressText");
    if (headerText) headerText.textContent = done + " / " + total + " mastered";

    const pctEl = document.getElementById("mapProgressPct");
    const fillEl = document.getElementById("mapProgressFill");
    const trackEl = document.getElementById("mapProgressTrack");
    const capEl = document.getElementById("mapProgressCaption");
    if (pctEl) pctEl.textContent = pct + "%";
    if (fillEl) fillEl.style.width = pct + "%";
    if (trackEl) trackEl.setAttribute("aria-valuenow", String(pct));
    if (capEl) {
      capEl.textContent =
        done + " of " + total + " chapters mastered · Progress saves automatically on this device.";
    }

    // Update Continue button label
    const contBtn = document.getElementById("continueBtn");
    if (contBtn) {
      const vol = getVolume(state.currentVolId);
      if (saved.lastLocation && vol) {
        contBtn.textContent = "Continue " + vol.shortTitle;
      } else {
        contBtn.textContent = "Start Volume 01";
      }
    }
  }

  function switchView(viewName) {
    if (state.view === "labs" && viewName !== "labs") {
      if (window.MathAtlasLabs && typeof window.MathAtlasLabs.cleanup === "function") {
        window.MathAtlasLabs.cleanup();
      }
    }
    state.view = viewName;
    document.querySelectorAll(".view").forEach(function (sec) {
      sec.classList.toggle("active", sec.id === "view-" + viewName);
    });
    document.querySelectorAll(".nav-tab").forEach(function (btn) {
      btn.classList.toggle("active", btn.getAttribute("data-view") === viewName);
    });

    if (viewName === "map") {
      renderMapView();
    } else if (viewName === "reader") {
      ensureValidSelection();
      renderSidebar();
      renderReaderArticle();
    } else if (viewName === "labs") {
      activateLab(state.activeLab);
    } else if (viewName === "search") {
      renderSearchView();
      const inp = document.getElementById("globalSearchInput");
      if (inp) inp.focus();
    }
    window.scrollTo({ top: 0, behavior: "instant" });
  }

  function openVolumeChapter(volId, chId) {
    const vol = getVolume(volId);
    if (!vol) return;
    state.currentVolId = vol.id;
    state.openSidebarVols[vol.id] = true;
    if (chId && vol.chapters.some(function (c) { return c.id === chId; })) {
      state.currentChId = chId;
    } else if (vol.chapters.length > 0) {
      state.currentChId = vol.chapters[0].id;
    }
    state.stepperIndex = 0;
    persistState();
    switchView("reader");
  }

  function openLab(labId) {
    state.activeLab = labId || "lab1";
    switchView("labs");
  }

  /* ========================================================================
     4. View 1: Grand Map (Interactive SVG Dependency Graph + Volume Grid)
     ======================================================================== */

  const MAP_NODE_POS = {
    vol01: { x: 40,  y: 215, tier: 1 },
    vol02: { x: 255, y: 75,  tier: 2 },
    vol03: { x: 255, y: 215, tier: 2 },
    vol04: { x: 255, y: 355, tier: 2 },
    vol05: { x: 475, y: 75,  tier: 3 },
    vol06: { x: 475, y: 215, tier: 3 },
    vol07: { x: 475, y: 355, tier: 3 },
    vol08: { x: 695, y: 135, tier: 4 },
    vol09: { x: 695, y: 295, tier: 4 },
    vol10: { x: 900, y: 215, tier: 5 },
  };

  const NODE_W = 162;
  const NODE_H = 84;

  function pillarColorVar(pillar) {
    if (pillar === "foundations") return "var(--pillar-foundations)";
    if (pillar === "geometry") return "var(--pillar-geometry)";
    if (pillar === "analysis") return "var(--pillar-analysis)";
    return "var(--pillar-logic)";
  }

  function renderDependencyMap() {
    const container = document.getElementById("dependencyMapContainer");
    if (!container) return;

    const pathInfo = STUDY_PATHS[state.studyPath] || STUDY_PATHS.all;
    const activeSet = new Set(pathInfo.vols);

    const edges = [];
    DATA.volumes.forEach(function (vol) {
      (vol.prerequisites || []).forEach(function (preId) {
        if (MAP_NODE_POS[preId] && MAP_NODE_POS[vol.id]) {
          edges.push({ from: preId, to: vol.id });
        }
      });
    });

    const tiers = [
      { x: 121, label: "1. Roots" },
      { x: 336, label: "2. Core Tools" },
      { x: 556, label: "3. Power Engines" },
      { x: 776, label: "4. Synthesis" },
      { x: 981, label: "5. Horizon" },
    ];

    let svg = '<svg viewBox="0 0 1090 475" role="img" aria-label="Dependency map of all 10 mathematics volumes">';
    svg +=
      "<defs>" +
      '<marker id="arrow-muted" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse">' +
      '<path d="M 0 1.5 L 10 5 L 0 8.5 z" fill="var(--border-strong)"/></marker>' +
      '<marker id="arrow-active" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse">' +
      '<path d="M 0 1.5 L 10 5 L 0 8.5 z" fill="var(--accent)"/></marker>' +
      "</defs>";

    tiers.forEach(function (t) {
      svg += '<text x="' + t.x + '" y="30" text-anchor="middle" class="map-tier-label">' + t.label + "</text>";
    });

    // Edges
    edges.forEach(function (e) {
      const p1 = MAP_NODE_POS[e.from];
      const p2 = MAP_NODE_POS[e.to];
      const x1 = p1.x + NODE_W;
      const y1 = p1.y + NODE_H / 2;
      const x2 = p2.x - 4;
      const y2 = p2.y + NODE_H / 2;
      const dx = (x2 - x1) * 0.48;
      const d = "M " + x1 + " " + y1 + " C " + (x1 + dx) + " " + y1 + ", " + (x2 - dx) + " " + y2 + ", " + x2 + " " + y2;
      const dimmed = !(activeSet.has(e.from) && activeSet.has(e.to)) ? " dimmed" : "";
      svg +=
        '<path class="map-edge' + dimmed + '" data-from="' + e.from + '" data-to="' + e.to + '" d="' + d + '" marker-end="url(#arrow-muted)"/>';
    });

    // Nodes
    DATA.volumes.forEach(function (vol) {
      const pos = MAP_NODE_POS[vol.id];
      if (!pos) return;
      const totalCh = vol.chapters.length;
      const doneCh = vol.chapters.filter(function (c) { return Boolean(state.mastered[c.id]); }).length;
      const ratio = totalCh > 0 ? doneCh / totalCh : 0;
      const color = pillarColorVar(vol.pillar);
      const dimmed = !activeSet.has(vol.id) ? " dimmed" : "";
      const volNum = String(vol.number).padStart(2, "0");

      svg += '<g class="map-node' + dimmed + '" data-vol="' + vol.id + '" tabindex="0" role="button" aria-label="Open ' + escapeHtml(vol.title) + '">';
      svg += '<rect class="map-node-rect" x="' + pos.x + '" y="' + pos.y + '" width="' + NODE_W + '" height="' + NODE_H + '" rx="12"/>';
      // Top pillar color stripe
      svg += '<rect x="' + pos.x + '" y="' + pos.y + '" width="' + NODE_W + '" height="6" rx="3" fill="' + color + '"/>';
      svg += '<text x="' + (pos.x + 12) + '" y="' + (pos.y + 24) + '" font-size="11" font-weight="700" fill="' + color + '">VOL ' + volNum + "</text>";
      svg += '<text x="' + (pos.x + NODE_W - 12) + '" y="' + (pos.y + 24) + '" text-anchor="end" font-size="10.5" fill="var(--ink-muted)">' + doneCh + "/" + totalCh + "</text>";

      // Split short title across 2 lines cleanly if needed
      const words = vol.shortTitle.split(" ");
      let line1 = "";
      let line2 = "";
      words.forEach(function (w) {
        if ((line1 + " " + w).trim().length <= 18) {
          line1 = (line1 + " " + w).trim();
        } else {
          line2 = (line2 + " " + w).trim();
        }
      });

      svg += '<text x="' + (pos.x + 12) + '" y="' + (pos.y + 44) + '" font-size="12.5" font-weight="700" fill="var(--ink)">' + escapeHtml(line1) + "</text>";
      if (line2) {
        svg += '<text x="' + (pos.x + 12) + '" y="' + (pos.y + 60) + '" font-size="12" font-weight="600" fill="var(--ink-secondary)">' + escapeHtml(line2) + "</text>";
      }

      // Progress track inside node
      const barW = NODE_W - 24;
      svg += '<rect x="' + (pos.x + 12) + '" y="' + (pos.y + NODE_H - 12) + '" width="' + barW + '" height="4" rx="2" fill="var(--border)"/>';
      if (ratio > 0) {
        svg += '<rect x="' + (pos.x + 12) + '" y="' + (pos.y + NODE_H - 12) + '" width="' + Math.max(6, Math.round(barW * ratio)) + '" height="4" rx="2" fill="' + color + '"/>';
      }

      svg += "</g>";
    });

    svg += "</svg>";
    container.innerHTML = svg;

    // Hover & click interactivity
    const nodeEls = container.querySelectorAll(".map-node");
    const edgeEls = container.querySelectorAll(".map-edge");

    function clearHover() {
      nodeEls.forEach(function (n) {
        n.classList.remove("highlighted");
        const id = n.getAttribute("data-vol");
        n.classList.toggle("dimmed", !activeSet.has(id));
      });
      edgeEls.forEach(function (e) {
        e.classList.remove("highlighted");
        e.setAttribute("marker-end", "url(#arrow-muted)");
        const f = e.getAttribute("data-from");
        const t = e.getAttribute("data-to");
        e.classList.toggle("dimmed", !(activeSet.has(f) && activeSet.has(t)));
      });
    }

    function highlightNeighbors(volId) {
      const vol = getVolume(volId);
      const related = new Set([volId]);
      (vol.prerequisites || []).forEach(function (p) { related.add(p); });
      DATA.volumes.forEach(function (other) {
        if ((other.prerequisites || []).indexOf(volId) !== -1) related.add(other.id);
      });

      nodeEls.forEach(function (n) {
        const id = n.getAttribute("data-vol");
        const isRel = related.has(id);
        n.classList.toggle("highlighted", isRel);
        n.classList.toggle("dimmed", !isRel);
      });

      edgeEls.forEach(function (e) {
        const f = e.getAttribute("data-from");
        const t = e.getAttribute("data-to");
        const isHit = f === volId || t === volId;
        e.classList.toggle("highlighted", isHit);
        e.classList.toggle("dimmed", !isHit);
        e.setAttribute("marker-end", isHit ? "url(#arrow-active)" : "url(#arrow-muted)");
      });
    }

    nodeEls.forEach(function (node) {
      const volId = node.getAttribute("data-vol");
      node.addEventListener("mouseenter", function () { highlightNeighbors(volId); });
      node.addEventListener("mouseleave", clearHover);
      node.addEventListener("click", function () { openVolumeChapter(volId); });
      node.addEventListener("keydown", function (ev) {
        if (ev.key === "Enter" || ev.key === " ") {
          ev.preventDefault();
          openVolumeChapter(volId);
        }
      });
    });
  }

  function renderVolumeGrid() {
    const grid = document.getElementById("volumeGrid");
    if (!grid) return;

    const pathSet = new Set((STUDY_PATHS[state.studyPath] || STUDY_PATHS.all).vols);

    const visible = DATA.volumes.filter(function (v) {
      return state.pillarFilter === "all" || v.pillar === state.pillarFilter;
    });

    grid.innerHTML = visible
      .map(function (vol) {
        const total = vol.chapters.length;
        const done = vol.chapters.filter(function (c) { return Boolean(state.mastered[c.id]); }).length;
        const pct = total > 0 ? Math.round((done / total) * 100) : 0;
        const dimmed = state.studyPath !== "all" && !pathSet.has(vol.id) ? " dimmed-path" : "";
        const firstLab = vol.relatedLabs && vol.relatedLabs[0];
        const labBtn = firstLab
          ? '<button class="btn btn-ghost small" data-open-lab="' + firstLab + '" type="button">⌬ Lab</button>'
          : "";
        const bigIdeaHtml = vol.bigIdea
          ? renderInline(vol.bigIdea)
          : "Explore " + escapeHtml(vol.shortTitle) + " chapter by chapter.";
        const paceLine = vol.estimatedPace ? "<span><strong>Pace:</strong> " + renderInline(vol.estimatedPace) + "</span>" : "";
        const prereqLine = vol.prerequisitesText
          ? "<span><strong>Prerequisites:</strong> " + renderInline(vol.prerequisitesText) + "</span>"
          : vol.prerequisites.length > 0
          ? "<span><strong>Builds on:</strong> " + vol.prerequisites.map(function (p) { return p.toUpperCase(); }).join(", ") + "</span>"
          : "<span><strong>Prerequisites:</strong> None — start here!</span>";

        return (
          '<div class="vol-card' + dimmed + '" data-pillar="' + vol.pillar + '">' +
            '<div class="vol-card-top">' +
              '<span class="pillar-tag ' + vol.pillar + '">' + escapeHtml(vol.pillarLabel) + "</span>" +
              '<span class="vol-card-count">' + done + " / " + total + " chapters</span>" +
            "</div>" +
            "<h3>" + escapeHtml(vol.title) + "</h3>" +
            '<p class="vol-card-idea">' + bigIdeaHtml + "</p>" +
            '<div class="vol-card-meta">' + prereqLine + paceLine + "</div>" +
            '<div class="vol-card-progress"><div style="width:' + pct + '%"></div></div>' +
            '<div class="vol-card-actions">' +
              '<button class="btn btn-primary small" data-open-vol="' + vol.id + '" type="button">' +
                (done > 0 && done < total ? "Continue Volume" : done === total && total > 0 ? "Review Volume" : "Open Volume") +
              "</button>" +
              labBtn +
            "</div>" +
          "</div>"
        );
      })
      .join("");

    grid.querySelectorAll("[data-open-vol]").forEach(function (btn) {
      btn.addEventListener("click", function () {
        openVolumeChapter(btn.getAttribute("data-open-vol"));
      });
    });
    grid.querySelectorAll("[data-open-lab]").forEach(function (btn) {
      btn.addEventListener("click", function () {
        openLab(btn.getAttribute("data-open-lab"));
      });
    });
  }

  function renderMapView() {
    updateGlobalProgress();
    const pathInfo = STUDY_PATHS[state.studyPath] || STUDY_PATHS.all;
    const noteEl = document.getElementById("studyPathNote");
    if (noteEl) {
      noteEl.innerHTML = "<strong>" + escapeHtml(pathInfo.label) + ":</strong> " + escapeHtml(pathInfo.note);
    }
    renderDependencyMap();
    renderVolumeGrid();
  }

  /* ========================================================================
     5. View 2: Bite-Sized Reader
     ======================================================================== */

  function renderSidebar() {
    const container = document.getElementById("sidebarContent");
    if (!container) return;

    let html = "";
    DATA.volumes.forEach(function (vol) {
      const isOpen = Boolean(state.openSidebarVols[vol.id]);
      const doneCount = vol.chapters.filter(function (c) { return Boolean(state.mastered[c.id]); }).length;
      const color = pillarColorVar(vol.pillar);
      const volNum = String(vol.number).padStart(2, "0");

      html += '<div class="sidebar-vol' + (isOpen ? " open" : "") + '">';
      html +=
        '<button class="sidebar-vol-btn" data-toggle-vol="' + vol.id + '" type="button">' +
          '<span class="sidebar-vol-dot" style="background:' + color + '"></span>' +
          '<span class="sidebar-vol-label">' + volNum + ". " + escapeHtml(vol.shortTitle) + "</span>" +
          '<span class="sidebar-vol-ratio">' + doneCount + "/" + vol.chapters.length + "</span>" +
        "</button>";
      html += '<div class="sidebar-chapters">';
      vol.chapters.forEach(function (ch) {
        const isActive = vol.id === state.currentVolId && ch.id === state.currentChId;
        const isDone = Boolean(state.mastered[ch.id]);
        html +=
          '<button class="sidebar-ch-btn' + (isActive ? " active" : "") + '" data-vol="' + vol.id + '" data-ch="' + ch.id + '" type="button">' +
            '<span class="ch-check' + (isDone ? " done" : "") + '">' + (isDone ? "✓" : "○") + "</span>" +
            "<span>" + escapeHtml(ch.code + " · ") + renderInline(ch.shortTitle) + "</span>" +
          "</button>";
      });
      html += "</div></div>";
    });

    html +=
      '<div style="margin-top:0.85rem;padding-top:0.75rem;border-top:1px solid var(--border)">' +
      '<button class="btn btn-secondary small" style="width:100%" id="sidebarGlossaryBtn" type="button">Open Symbol Decoder &amp; Glossary</button>' +
      "</div>";

    container.innerHTML = html;

    container.querySelectorAll("[data-toggle-vol]").forEach(function (btn) {
      btn.addEventListener("click", function () {
        const vid = btn.getAttribute("data-toggle-vol");
        state.openSidebarVols[vid] = !state.openSidebarVols[vid];
        renderSidebar();
      });
    });

    container.querySelectorAll(".sidebar-ch-btn").forEach(function (btn) {
      btn.addEventListener("click", function () {
        state.currentVolId = btn.getAttribute("data-vol");
        state.currentChId = btn.getAttribute("data-ch");
        state.stepperIndex = 0;
        persistState();
        document.getElementById("readerLayout").classList.remove("mobile-sidebar-open");
        renderSidebar();
        renderReaderArticle();
        window.scrollTo({ top: 0, behavior: "smooth" });
      });
    });

    const glossBtn = document.getElementById("sidebarGlossaryBtn");
    if (glossBtn) {
      glossBtn.addEventListener("click", function () {
        state.searchScope = "cheatsheet";
        switchView("search");
      });
    }
  }

  function bindInternalMdLinks(rootEl) {
    if (!rootEl) return;
    rootEl.querySelectorAll(".md-internal-link").forEach(function (link) {
      link.addEventListener("click", function (ev) {
        ev.preventDefault();
        const target = (link.getAttribute("data-md-target") || "").toLowerCase();
        if (target.indexOf("glossary") !== -1) {
          state.searchScope = "cheatsheet";
          switchView("search");
          return;
        }
        const matchedVol = DATA.volumes.find(function (v) {
          return target.indexOf(v.filename.toLowerCase()) !== -1 || target.indexOf(v.id) !== -1;
        });
        if (matchedVol) {
          openVolumeChapter(matchedVol.id);
        }
      });
    });
  }

  function renderReaderArticle() {
    const article = document.getElementById("readerArticle");
    const crumb = document.getElementById("readerBreadcrumb");
    if (!article) return;

    const vol = getVolume(state.currentVolId);
    if (!vol) {
      article.innerHTML = '<div class="section-card"><p>No curriculum data loaded. Run <code>python scripts/build_atlas_data.py</code>.</p></div>';
      return;
    }

    const ch = vol.chapters.find(function (c) { return c.id === state.currentChId; }) || vol.chapters[0];
    if (!ch) {
      article.innerHTML = '<div class="section-card"><p>This volume has no chapters yet.</p></div>';
      return;
    }

    state.currentChId = ch.id;
    if (crumb) {
      crumb.textContent = "Volume " + String(vol.number).padStart(2, "0") + " · " + vol.shortTitle + " · Ch " + ch.code;
    }

    const flat = getAllChaptersFlat();
    const flatIdx = flat.findIndex(function (item) { return item.ch.id === ch.id; });
    const prevItem = flatIdx > 0 ? flat[flatIdx - 1] : null;
    const nextItem = flatIdx >= 0 && flatIdx < flat.length - 1 ? flat[flatIdx + 1] : null;

    const isMastered = Boolean(state.mastered[ch.id]);

    // Related lab banner
    let labBannerHtml = "";
    if (vol.relatedLabs && vol.relatedLabs.length > 0) {
      const labBtns = vol.relatedLabs
        .map(function (lid) {
          const info = LAB_META[lid];
          if (!info) return "";
          return '<button class="btn btn-primary small" data-jump-lab="' + lid + '" type="button">⌬ Open ' + escapeHtml(info.title) + "</button>";
        })
        .join(" ");
      labBannerHtml =
        '<div class="chapter-lab-banner">' +
          "<span><strong>Visual Playground:</strong> Try the interactive lab paired with this volume.</span>" +
          "<div>" + labBtns + "</div>" +
        "</div>";
    }

    // Chapter Header Card
    let html =
      '<div class="chapter-header-card">' +
        '<div class="chapter-header-meta">' +
          '<span class="pillar-tag ' + vol.pillar + '">' + escapeHtml(vol.pillarLabel) + "</span>" +
          "<span>Volume " + String(vol.number).padStart(2, "0") + "</span>" +
          "<span>·</span>" +
          "<span>~" + ch.readingMinutes + " min calm read</span>" +
        "</div>" +
        "<h1>" + renderInline(ch.title) + "</h1>" +
        (vol.bigIdea && ch.index === 1 ? '<p style="color:var(--ink-secondary);margin-bottom:0">' + renderInline(vol.bigIdea) + "</p>" : "") +
        labBannerHtml +
      "</div>";

    // Volume intro notice on first chapter if present
    if (ch.index === 1 && vol.introMarkdown && vol.introMarkdown.trim().length > 0) {
      html +=
        '<details class="md-details" style="margin-bottom:1.25rem"><summary>Volume ' +
        String(vol.number).padStart(2, "0") +
        ' Introduction &amp; Roadmap</summary><div class="md-details-body md-body">' +
        renderMarkdown(vol.introMarkdown) +
        "</div></details>";
    }

    const sections = ch.sections && ch.sections.length > 0 ? ch.sections : [{ id: ch.id + "-full", title: ch.shortTitle, kind: "general", markdown: ch.markdown }];

    if (state.stepperMode) {
      if (state.stepperIndex >= sections.length) state.stepperIndex = 0;
      if (state.stepperIndex < 0) state.stepperIndex = 0;
      const curSec = sections[state.stepperIndex];

      const pillsHtml = sections
        .map(function (s, idx) {
          return (
            '<button class="stepper-pill' + (idx === state.stepperIndex ? " active" : "") + '" data-step-idx="' + idx + '" type="button">' +
              (idx + 1) + ". " + escapeHtml(s.title) +
            "</button>"
          );
        })
        .join("");

      html +=
        '<div class="stepper-bar">' +
          '<div class="stepper-bar-top">' +
            "<strong>Bite-Size Stepper Mode</strong>" +
            "<span>Card " + (state.stepperIndex + 1) + " of " + sections.length + "</span>" +
          "</div>" +
          '<div class="stepper-pills">' + pillsHtml + "</div>" +
        "</div>";

      html +=
        '<section class="section-card kind-' + escapeHtml(curSec.kind) + '">' +
          '<h2 class="section-card-title">' + escapeHtml(curSec.title) + "</h2>" +
          '<div class="md-body">' + renderMarkdown(curSec.markdown) + "</div>" +
          '<div class="stepper-nav-row">' +
            '<button class="btn btn-secondary small" id="stepPrevBtn" type="button"' + (state.stepperIndex === 0 ? " disabled" : "") + ">← Previous Card</button>" +
            '<span style="font-size:0.84rem;color:var(--ink-muted)">' + (state.stepperIndex + 1) + " / " + sections.length + "</span>" +
            '<button class="btn btn-primary small" id="stepNextBtn" type="button"' + (state.stepperIndex >= sections.length - 1 ? " disabled" : "") + ">Next Card →</button>" +
          "</div>" +
        "</section>";
    } else {
      // Quick jump pills for full chapter mode
      if (sections.length > 1) {
        const jumpPills = sections
          .map(function (s, idx) {
            return '<a class="stepper-pill" href="#sec-' + idx + '">' + (idx + 1) + ". " + escapeHtml(s.title) + "</a>";
          })
          .join("");
        html +=
          '<div class="stepper-bar" style="padding:0.7rem 1rem">' +
            '<div class="stepper-pills">' + jumpPills + "</div>" +
          "</div>";
      }

      sections.forEach(function (s, idx) {
        html +=
          '<section class="section-card kind-' + escapeHtml(s.kind) + '" id="sec-' + idx + '">' +
            '<h2 class="section-card-title">' + escapeHtml(s.title) + "</h2>" +
            '<div class="md-body">' + renderMarkdown(s.markdown) + "</div>" +
          "</section>";
      });
    }

    // Chapter Footer (Mastery + Prev/Next)
    html +=
      '<div class="chapter-footer">' +
        '<label class="mastery-toggle' + (isMastered ? " mastered" : "") + '" id="masteryLabel">' +
          '<input type="checkbox" id="masteryCheckbox"' + (isMastered ? " checked" : "") + " />" +
          "<div>" +
            "<strong>" + (isMastered ? "Chapter Mastered!" : "Mark Chapter Mastered") + "</strong>" +
            '<div style="font-size:0.84rem;color:var(--ink-secondary)">Check this off whenever you feel comfortable with the big idea and exercises.</div>' +
          "</div>" +
        "</label>" +
        '<div class="chapter-nav-buttons">' +
          (prevItem
            ? '<button class="btn btn-secondary" id="prevChapterBtn" type="button">← ' + escapeHtml("Ch " + prevItem.ch.code + ": ") + renderInline(prevItem.ch.shortTitle) + "</button>"
            : '<button class="btn btn-secondary" disabled type="button">← First Chapter</button>') +
          (nextItem
            ? '<button class="btn btn-primary" id="nextChapterBtn" type="button">' + escapeHtml("Ch " + nextItem.ch.code + ": ") + renderInline(nextItem.ch.shortTitle) + " →</button>"
            : '<button class="btn btn-primary" id="finishAtlasBtn" type="button">Back to Grand Map ◈</button>') +
        "</div>" +
      "</div>";

    article.innerHTML = html;
    bindInternalMdLinks(article);

    // Wire events
    article.querySelectorAll("[data-jump-lab]").forEach(function (btn) {
      btn.addEventListener("click", function () {
        openLab(btn.getAttribute("data-jump-lab"));
      });
    });

    article.querySelectorAll("[data-step-idx]").forEach(function (btn) {
      btn.addEventListener("click", function () {
        state.stepperIndex = parseInt(btn.getAttribute("data-step-idx"), 10);
        renderReaderArticle();
        window.scrollTo({ top: 0, behavior: "smooth" });
      });
    });

    const stepPrev = document.getElementById("stepPrevBtn");
    const stepNext = document.getElementById("stepNextBtn");
    if (stepPrev) {
      stepPrev.addEventListener("click", function () {
        if (state.stepperIndex > 0) {
          state.stepperIndex--;
          renderReaderArticle();
          window.scrollTo({ top: 0, behavior: "smooth" });
        }
      });
    }
    if (stepNext) {
      stepNext.addEventListener("click", function () {
        if (state.stepperIndex < sections.length - 1) {
          state.stepperIndex++;
          renderReaderArticle();
          window.scrollTo({ top: 0, behavior: "smooth" });
        }
      });
    }

    const masteryCb = document.getElementById("masteryCheckbox");
    if (masteryCb) {
      masteryCb.addEventListener("change", function () {
        if (masteryCb.checked) {
          state.mastered[ch.id] = true;
        } else {
          delete state.mastered[ch.id];
        }
        persistState();
        updateGlobalProgress();
        renderSidebar();
        renderReaderArticle();
      });
    }

    const prevBtn = document.getElementById("prevChapterBtn");
    if (prevBtn && prevItem) {
      prevBtn.addEventListener("click", function () {
        openVolumeChapter(prevItem.vol.id, prevItem.ch.id);
      });
    }

    const nextBtn = document.getElementById("nextChapterBtn");
    if (nextBtn && nextItem) {
      nextBtn.addEventListener("click", function () {
        openVolumeChapter(nextItem.vol.id, nextItem.ch.id);
      });
    }

    const finBtn = document.getElementById("finishAtlasBtn");
    if (finBtn) {
      finBtn.addEventListener("click", function () { switchView("map"); });
    }
  }

  /* ========================================================================
     6. View 3: Interactive Labs Controller
     ======================================================================== */

  function activateLab(labId) {
    state.activeLab = labId || "lab1";
    document.querySelectorAll(".lab-tab").forEach(function (tab) {
      tab.classList.toggle("active", tab.getAttribute("data-lab") === state.activeLab);
    });
    const stage = document.getElementById("labStage");
    if (stage && window.MathAtlasLabs && typeof window.MathAtlasLabs.mount === "function") {
      window.MathAtlasLabs.mount(state.activeLab, stage);
    }
  }

  /* ========================================================================
     7. View 4: Symbol Decoder & Instant Search
     ======================================================================== */

  function getActiveSymbols() {
    if (DATA.glossary && Array.isArray(DATA.glossary.symbols) && DATA.glossary.symbols.length > 0) {
      return DATA.glossary.symbols;
    }
    return FALLBACK_SYMBOLS;
  }

  function highlightMatch(text, query) {
    const clean = escapeHtml(text);
    if (!query) return clean;
    const escapedQ = query.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
    return clean.replace(new RegExp("(" + escapedQ + ")", "ig"), "<mark>$1</mark>");
  }

  function makeSnippet(markdown, query) {
    const plain = markdown
      .replace(/```[\s\S]*?```/g, " ")
      .replace(/<\/?details[^>]*>|<\/?summary[^>]*>/gi, " ")
      .replace(/[#>*_`]/g, " ")
      .replace(/\s+/g, " ")
      .trim();
    if (!query) return plain.slice(0, 175) + (plain.length > 175 ? "…" : "");
    const idx = plain.toLowerCase().indexOf(query.toLowerCase());
    if (idx === -1) return plain.slice(0, 175) + (plain.length > 175 ? "…" : "");
    const start = Math.max(0, idx - 65);
    const end = Math.min(plain.length, idx + query.length + 115);
    const prefix = start > 0 ? "…" : "";
    const suffix = end < plain.length ? "…" : "";
    return prefix + plain.slice(start, end) + suffix;
  }

  function renderSymbolCards(symbols) {
    if (!symbols.length) return '<p class="section-sub">No matching symbols found.</p>';
    return (
      '<div class="symbol-grid">' +
      symbols
        .map(function (sym) {
          const volBtn = sym.volumeId
            ? '<button class="pill-btn" data-jump-vol="' + sym.volumeId + '" type="button" style="font-size:0.74rem;padding:0.18rem 0.55rem">' + sym.volumeId.toUpperCase() + "</button>"
            : "";
          return (
            '<div class="symbol-card">' +
              '<div class="symbol-card-head">' +
                '<div class="symbol-glyph">' + renderInline(sym.symbol) + "</div>" +
                volBtn +
              "</div>" +
              (sym.name ? '<div class="symbol-name">' + renderInline(sym.name) + "</div>" : "") +
              '<div class="symbol-meaning">' + renderInline(sym.meaning) + "</div>" +
              (sym.example ? '<div class="symbol-example">' + renderInline(sym.example) + "</div>" : "") +
            "</div>"
          );
        })
        .join("") +
      "</div>"
    );
  }

  function renderSearchView() {
    const area = document.getElementById("searchResultsArea");
    const clearBtn = document.getElementById("clearSearchBtn");
    if (!area) return;

    const q = state.searchQuery.trim();
    if (clearBtn) clearBtn.hidden = q.length === 0;

    document.querySelectorAll("#searchFilters .pill-btn").forEach(function (btn) {
      btn.classList.toggle("active", btn.getAttribute("data-scope") === state.searchScope);
    });

    // Full Glossary & Cheatsheet View
    if (state.searchScope === "cheatsheet") {
      const gloss = DATA.glossary || {};
      const secs = gloss.sections || [];
      let gHtml = '<div class="section-card"><h2 class="section-card-title">' + escapeHtml(gloss.title || "Glossary & Cheatsheet") + "</h2>";
      if (secs.length > 0) {
        gHtml += '<div class="stepper-pills" style="margin-bottom:1.1rem">';
        secs.forEach(function (s, idx) {
          gHtml += '<a class="stepper-pill" href="#gloss-sec-' + idx + '">' + escapeHtml(s.title) + "</a>";
        });
        gHtml += "</div>";
        secs.forEach(function (s, idx) {
          gHtml += '<div id="gloss-sec-' + idx + '" style="margin-top:1.4rem;padding-top:1rem;border-top:1px solid var(--border)"><h3>' + escapeHtml(s.title) + '</h3><div class="md-body">' + renderMarkdown(s.markdown) + "</div></div>";
        });
      } else {
        gHtml += '<div class="md-body">' + renderMarkdown(gloss.markdown || "") + "</div>";
      }
      gHtml += "</div>";
      area.innerHTML = gHtml;
      bindInternalMdLinks(area);
      return;
    }

    const qLower = q.toLowerCase();
    const allSymbols = getActiveSymbols();
    const allTerms = (DATA.glossary && DATA.glossary.terms) || [];

    const matchedSymbols = allSymbols.filter(function (s) {
      if (!qLower) return true;
      return (
        (s.symbol || "").toLowerCase().indexOf(qLower) !== -1 ||
        (s.name || "").toLowerCase().indexOf(qLower) !== -1 ||
        (s.meaning || "").toLowerCase().indexOf(qLower) !== -1 ||
        (s.example || "").toLowerCase().indexOf(qLower) !== -1
      );
    });

    const matchedTerms = allTerms.filter(function (t) {
      if (!qLower) return true;
      return (
        (t.term || "").toLowerCase().indexOf(qLower) !== -1 ||
        (t.definition || "").toLowerCase().indexOf(qLower) !== -1
      );
    });

    const matchedChapters = [];
    if (qLower || state.searchScope === "chapters") {
      DATA.volumes.forEach(function (vol) {
        vol.chapters.forEach(function (ch) {
          if (!qLower) {
            matchedChapters.push({ vol: vol, ch: ch, score: 1 });
            return;
          }
          const inTitle = ch.title.toLowerCase().indexOf(qLower) !== -1;
          const inVol = vol.title.toLowerCase().indexOf(qLower) !== -1;
          const inBody = ch.markdown.toLowerCase().indexOf(qLower) !== -1;
          if (inTitle || inVol || inBody) {
            matchedChapters.push({ vol: vol, ch: ch, score: (inTitle ? 10 : 0) + (inVol ? 4 : 0) + (inBody ? 1 : 0) });
          }
        });
      });
      matchedChapters.sort(function (a, b) { return b.score - a.score; });
    }

    let html = "";

    if (state.searchScope === "all" || state.searchScope === "symbols") {
      const shownSyms = qLower ? matchedSymbols.slice(0, 36) : matchedSymbols.slice(0, 24);
      html +=
        '<div class="section-bar"><h2>Symbol Decoder (' + matchedSymbols.length + ')</h2>' +
        (!qLower && matchedSymbols.length > 24 ? '<span class="section-sub">Showing 24 of ' + matchedSymbols.length + ' · Type to filter</span>' : "") +
        "</div>";
      html += renderSymbolCards(shownSyms);
    }

    if ((state.searchScope === "all" || state.searchScope === "terms") && (matchedTerms.length > 0 || state.searchScope === "terms")) {
      const shownTerms = qLower ? matchedTerms.slice(0, 30) : matchedTerms.slice(0, 18);
      html += '<div class="section-bar"><h2>Glossary Terms (' + matchedTerms.length + ")</h2></div>";
      if (shownTerms.length === 0) {
        html += '<p class="section-sub" style="margin-bottom:1.5rem">No matching glossary terms found.</p>';
      } else {
        html += '<div class="result-list">';
        shownTerms.forEach(function (t) {
          html +=
            '<div class="result-card" style="cursor:' + (t.volumeId ? "pointer" : "default") + '"' +
            (t.volumeId ? ' data-jump-vol="' + t.volumeId + '"' : "") + ">" +
              (t.volumeId ? '<div class="result-meta">' + t.volumeId.toUpperCase() + (t.category ? " · " + escapeHtml(t.category) : "") + "</div>" : "") +
              '<div class="result-title">' + renderInline(t.term) + "</div>" +
              '<div class="result-snippet">' + renderInline(t.definition) + "</div>" +
            "</div>";
        });
        html += "</div>";
      }
    }

    if (state.searchScope === "all" || state.searchScope === "chapters") {
      if (qLower || state.searchScope === "chapters") {
        const shownCh = matchedChapters.slice(0, 25);
        html += '<div class="section-bar"><h2>Matching Chapters (' + matchedChapters.length + ")</h2></div>";
        if (shownCh.length === 0) {
          html += '<p class="section-sub">No chapters matched "' + escapeHtml(q) + '". Try a broader keyword.</p>';
        } else {
          html += '<div class="result-list">';
          shownCh.forEach(function (item) {
            const snippet = makeSnippet(item.ch.markdown, q);
            html +=
              '<button class="result-card" data-jump-vol="' + item.vol.id + '" data-jump-ch="' + item.ch.id + '" type="button">' +
                '<div class="result-meta">Volume ' + String(item.vol.number).padStart(2, "0") + " · " + escapeHtml(item.vol.shortTitle) + " · ~" + item.ch.readingMinutes + " min</div>" +
                '<div class="result-title">' + (item.ch.title.indexOf("$") !== -1 ? renderInline(item.ch.title) : highlightMatch(item.ch.title, q)) + "</div>" +
                '<div class="result-snippet">' + highlightMatch(snippet, q) + "</div>" +
              "</button>";
          });
          html += "</div>";
        }
      }
    }

    area.innerHTML = html;

    area.querySelectorAll("[data-jump-vol]").forEach(function (el) {
      el.addEventListener("click", function () {
        openVolumeChapter(el.getAttribute("data-jump-vol"), el.getAttribute("data-jump-ch") || null);
      });
    });
  }

  /* ========================================================================
     8. Initialization & Global Wiring
     ======================================================================== */

  window.onKatexLoaded = function () {
    updateMathEngineStatus();
    if (state.view === "reader") {
      renderSidebar();
      renderReaderArticle();
    } else if (state.view === "search") {
      renderSearchView();
    } else if (state.view === "map") {
      renderVolumeGrid();
    }
  };

  function init() {
    ensureValidSelection();
    applyTheme();
    applyFontSize();
    updateMathEngineStatus();
    updateGlobalProgress();

    // Sync stepper checkbox
    const stepperCb = document.getElementById("stepperModeToggle");
    if (stepperCb) {
      stepperCb.checked = state.stepperMode;
      stepperCb.addEventListener("change", function () {
        state.stepperMode = stepperCb.checked;
        state.stepperIndex = 0;
        persistState();
        renderReaderArticle();
      });
    }

    // Navigation tabs
    document.querySelectorAll(".nav-tab").forEach(function (btn) {
      btn.addEventListener("click", function () {
        switchView(btn.getAttribute("data-view"));
      });
    });

    const brandBtn = document.getElementById("brandHomeBtn");
    if (brandBtn) brandBtn.addEventListener("click", function () { switchView("map"); });

    const themeBtn = document.getElementById("themeToggleBtn");
    if (themeBtn) {
      themeBtn.addEventListener("click", function () {
        state.theme = state.theme === "dark" ? "light" : "dark";
        applyTheme();
        persistState();
      });
    }

    // Hero buttons
    const contBtn = document.getElementById("continueBtn");
    if (contBtn) contBtn.addEventListener("click", function () { openVolumeChapter(state.currentVolId, state.currentChId); });

    const labsHero = document.getElementById("openLabsHeroBtn");
    if (labsHero) labsHero.addEventListener("click", function () { switchView("labs"); });

    const glossHero = document.getElementById("openGlossaryHeroBtn");
    if (glossHero) {
      glossHero.addEventListener("click", function () {
        state.searchScope = "all";
        switchView("search");
      });
    }

    // Study path pills
    document.querySelectorAll("#studyPathSelector .pill-btn").forEach(function (btn) {
      btn.addEventListener("click", function () {
        state.studyPath = btn.getAttribute("data-path");
        document.querySelectorAll("#studyPathSelector .pill-btn").forEach(function (b) {
          b.classList.toggle("active", b === btn);
        });
        renderMapView();
      });
    });

    // Pillar filter pills
    document.querySelectorAll("#pillarFilter .pill-btn").forEach(function (btn) {
      btn.addEventListener("click", function () {
        state.pillarFilter = btn.getAttribute("data-pillar");
        document.querySelectorAll("#pillarFilter .pill-btn").forEach(function (b) {
          b.classList.toggle("active", b === btn);
        });
        renderVolumeGrid();
      });
    });

    // Reader sidebar toggle + font size
    const layout = document.getElementById("readerLayout");
    const toggleSidebarBtn = document.getElementById("toggleSidebarBtn");
    const closeSidebarBtn = document.getElementById("closeSidebarBtn");
    if (toggleSidebarBtn && layout) {
      toggleSidebarBtn.addEventListener("click", function () {
        if (window.innerWidth <= 960) {
          layout.classList.toggle("mobile-sidebar-open");
        } else {
          state.sidebarCollapsed = !state.sidebarCollapsed;
          layout.classList.toggle("sidebar-collapsed", state.sidebarCollapsed);
        }
      });
    }
    if (closeSidebarBtn && layout) {
      closeSidebarBtn.addEventListener("click", function () {
        layout.classList.remove("mobile-sidebar-open");
        if (window.innerWidth > 960) {
          state.sidebarCollapsed = true;
          layout.classList.add("sidebar-collapsed");
        }
      });
    }

    const smallerBtn = document.getElementById("fontSmallerBtn");
    const largerBtn = document.getElementById("fontLargerBtn");
    if (smallerBtn) {
      smallerBtn.addEventListener("click", function () {
        state.fontSize = Math.max(0.88, +(state.fontSize - 0.08).toFixed(2));
        applyFontSize();
        persistState();
      });
    }
    if (largerBtn) {
      largerBtn.addEventListener("click", function () {
        state.fontSize = Math.min(1.36, +(state.fontSize + 0.08).toFixed(2));
        applyFontSize();
        persistState();
      });
    }

    // Lab tabs
    document.querySelectorAll(".lab-tab").forEach(function (tab) {
      tab.addEventListener("click", function () {
        activateLab(tab.getAttribute("data-lab"));
      });
    });

    // Search input & filters
    const searchInput = document.getElementById("globalSearchInput");
    if (searchInput) {
      searchInput.addEventListener("input", function () {
        state.searchQuery = searchInput.value;
        if (state.searchScope === "cheatsheet" && state.searchQuery.trim().length > 0) {
          state.searchScope = "all";
        }
        renderSearchView();
      });
    }

    const clearBtn = document.getElementById("clearSearchBtn");
    if (clearBtn && searchInput) {
      clearBtn.addEventListener("click", function () {
        searchInput.value = "";
        state.searchQuery = "";
        renderSearchView();
        searchInput.focus();
      });
    }

    document.querySelectorAll("#searchFilters .pill-btn").forEach(function (btn) {
      btn.addEventListener("click", function () {
        state.searchScope = btn.getAttribute("data-scope");
        renderSearchView();
      });
    });

    // Keyboard shortcut: '/' jumps to search
    document.addEventListener("keydown", function (ev) {
      const tag = (ev.target && ev.target.tagName) || "";
      if (ev.key === "/" && tag !== "INPUT" && tag !== "TEXTAREA" && tag !== "SELECT") {
        ev.preventDefault();
        switchView("search");
      }
    });

    // Initial render
    renderMapView();
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", init);
  } else {
    init();
  }
})();
