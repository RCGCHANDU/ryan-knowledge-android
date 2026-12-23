/* ==========================================================================
   app.js — Offline-First Markdown, LaTeX Math, Mermaid SVG & Reader Engine
   For Ryan's "The Complete Guide to Theoretical Physics"
   Zero CORS, zero required internet, 100% file:// compatible.
   ========================================================================== */

(function (global) {
  "use strict";

  /* ========================================================================
     1. Safe Storage & HTML Escaping Utilities
     ======================================================================== */
  const STORAGE_KEY = "ryan_physics_reader_v1";

  function loadPrefs() {
    const defaults = {
      theme: "light",
      fontSize: 17,
      zenMode: false,
      completed: [],
      lastChapter: 0,
      openVolumes: [1, 2, 3, 4, 5, 6],
    };
    try {
      const raw = global.localStorage.getItem(STORAGE_KEY);
      if (!raw) return defaults;
      const parsed = JSON.parse(raw);
      return Object.assign({}, defaults, parsed);
    } catch (e) {
      return defaults;
    }
  }

  function savePrefs(prefs) {
    try {
      global.localStorage.setItem(STORAGE_KEY, JSON.stringify(prefs));
    } catch (e) {
      // Ignore restricted file:// storage policies gracefully
    }
  }

  function escapeHtml(str) {
    return String(str)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;");
  }

  function slugify(text) {
    return String(text)
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-+|-+$/g, "");
  }

  /* ========================================================================
     2. Rich Offline Recursive-Descent LaTeX-to-HTML Math Renderer
     ======================================================================== */
  const LATEX_SYMBOLS = {
    // Lowercase Greek
    alpha: "α", beta: "β", gamma: "γ", delta: "δ", epsilon: "ϵ", varepsilon: "ε",
    zeta: "ζ", eta: "η", theta: "θ", vartheta: "ϑ", iota: "ι", kappa: "κ",
    lambda: "λ", mu: "μ", nu: "ν", xi: "ξ", pi: "π", varpi: "ϖ", rho: "ρ",
    varrho: "ϱ", sigma: "σ", varsigma: "ς", tau: "τ", upsilon: "υ", phi: "ϕ",
    varphi: "φ", chi: "χ", psi: "ψ", omega: "ω",
    // Uppercase Greek
    Gamma: "Γ", Delta: "Δ", Theta: "Θ", Lambda: "Λ", Xi: "Ξ", Pi: "Π",
    Sigma: "Σ", Upsilon: "Υ", Phi: "Φ", Psi: "Ψ", Omega: "Ω",
    // Physics & math special constants/symbols
    hbar: "ℏ", hslash: "ℏ", ell: "ℓ", infty: "∞", partial: "∂", nabla: "∇",
    aleph: "ℵ", wp: "℘", Re: "Re", Im: "Im", emptyset: "∅", varnothing: "∅",
    // Operators & relations
    times: "×", cdot: "·", div: "÷", pm: "±", mp: "∓", ast: "∗", star: "⋆",
    circ: "∘", bullet: "•", otimes: "⊗", oplus: "⊕", odot: "⊙", wedge: "∧",
    vee: "∨", cup: "∪", cap: "∩", setminus: "∖",
    approx: "≈", sim: "∼", simeq: "≃", cong: "≅", equiv: "≡", propto: "∝",
    neq: "≠", ne: "≠", le: "≤", leq: "≤", ge: "≥", geq: "≥", ll: "≪", gg: "≫",
    lesssim: "≲", gtrsim: "≳", doteq: "≐",
    to: "→", rightarrow: "→", gets: "←", leftarrow: "←", leftrightarrow: "↔",
    Rightarrow: "⇒", Leftarrow: "⇐", Leftrightarrow: "⇔", implies: "⇒",
    iff: "⇔", mapsto: "↦", longrightarrow: "⟶", longleftarrow: "⟵",
    longleftrightarrow: "⟷", Longrightarrow: "⟹", Longleftarrow: "⟸", Longleftrightarrow: "⟺",
    uparrow: "↑", downarrow: "↓", updownarrow: "↕",
    in: "∈", notin: "∉", ni: "∋", subset: "⊂", subseteq: "⊆", supset: "⊃", supseteq: "⊇",
    forall: "∀", exists: "∃", nexists: "∄", neg: "¬", lnot: "¬", land: "∧", lor: "∨",
    dagger: "†", ddagger: "‡", perp: "⊥", parallel: "∥", angle: "∠",
    triangle: "△", triangledown: "▽", square: "□", Box: "□", diamond: "◇",
    degree: "°", prime: "′", backprime: "‵", therefore: "∴", because: "∵",
    ldots: "…", cdots: "⋯", dots: "…", vdots: "⋮", ddots: "⋱",
    langle: "⟨", rangle: "⟩", lvert: "|", rvert: "|", lVert: "‖", rVert: "‖",
    lfloor: "⌊", rfloor: "⌋", lceil: "⌈", rceil: "⌉", mid: "∣", colon: ":",
    // Spaces
    quad: "\u2001", qquad: "\u2001\u2001", ",": "\u2009", ";": "\u2005",
    ":": "\u2005", "!": "", " ": "\u00A0", ensapce: "\u2002", enspace: "\u2002",
    thinspace: "\u2009", medspace: "\u2005", thickspace: "\u2004",
    // Escaped literal punctuation
    "{": "{", "}": "}", "%": "%", "$": "$", "_": "_", "&": "&", "#": "#", "|": "‖",
  };

  const SPACED_OPS = new Set([
    "times", "cdot", "div", "pm", "mp", "approx", "sim", "simeq", "cong", "equiv",
    "propto", "neq", "ne", "le", "leq", "ge", "geq", "ll", "gg", "to", "rightarrow",
    "leftarrow", "leftrightarrow", "Rightarrow", "Leftarrow", "Leftrightarrow",
    "implies", "iff", "mapsto", "longrightarrow", "longleftarrow", "longleftrightarrow",
    "Longrightarrow", "Longleftarrow", "Longleftrightarrow", "in", "notin", "subset", "subseteq",
    "cup", "cap", "otimes", "oplus", "mid", "lesssim", "gtrsim", "doteq",
  ]);

  const BIG_OPS = {
    int: "∫", iint: "∬", iiint: "∭", oint: "∮", sum: "∑", prod: "∏",
    bigcup: "⋃", bigcap: "⋂", bigoplus: "⨁", bigotimes: "⨂",
  };

  const MATH_FUNCS = new Set([
    "sin", "cos", "tan", "cot", "sec", "csc", "arcsin", "arccos", "arctan",
    "sinh", "cosh", "tanh", "coth", "ln", "log", "exp", "det", "tr", "Tr",
    "max", "min", "sup", "inf", "lim", "arg", "deg", "gcd", "mod", "bmod",
    "ker", "dim", "Pr", "sgn", "diag",
  ]);

  const BLACKBOARD = {
    R: "ℝ", C: "ℂ", Z: "ℤ", N: "ℕ", Q: "ℚ", H: "ℍ", P: "ℙ", E: "𝔼", F: "𝔽",
  };

  const ACCENT_MARKS = {
    vec: "→", overrightarrow: "→", hat: "^", widehat: "^",
    tilde: "~", widetilde: "~", dot: "˙", ddot: "¨", bar: "¯",
  };

  const SIZE_PREFIXES = new Set([
    "big", "Big", "bigg", "Bigg", "bigl", "bigr", "Bigl", "Bigr",
    "biggl", "biggr", "Biggl", "Biggr", "bigm", "Bigm",
  ]);

  const IGNORED_COMMANDS = new Set([
    "displaystyle", "textstyle", "scriptstyle", "scriptscriptstyle",
    "limits", "nolimits", "nonumber", "notag", "allowbreak", "mathstrut",
    "phantom", "vphantom", "hphantom",
  ]);

  function renderLatex(rawLatex, isDisplay) {
    const src = String(rawLatex || "").trim();
    const len = src.length;
    let pos = 0;

    function skipSpaces() {
      while (pos < len && /\s/.test(src[pos])) pos++;
    }

    function readCommandName() {
      // Assumes src[pos] === '\\'
      pos++;
      if (pos >= len) return "";
      const ch = src[pos];
      if (!/[A-Za-z]/.test(ch)) {
        pos++;
        return ch;
      }
      const start = pos;
      while (pos < len && /[A-Za-z]/.test(src[pos])) pos++;
      return src.slice(start, pos);
    }

    function readRawGroup() {
      skipSpaces();
      if (pos >= len) return "";
      if (src[pos] !== "{") {
        if (src[pos] === "\\") {
          const start = pos;
          readCommandName();
          return src.slice(start, pos);
        }
        return src[pos++];
      }
      pos++; // skip '{'
      let depth = 1;
      const start = pos;
      while (pos < len && depth > 0) {
        if (src[pos] === "\\" && pos + 1 < len) {
          pos += 2;
          continue;
        }
        if (src[pos] === "{") depth++;
        else if (src[pos] === "}") depth--;
        if (depth > 0) pos++;
      }
      const content = src.slice(start, pos);
      if (pos < len && src[pos] === "}") pos++;
      return content;
    }

    function readOptionalBracket() {
      skipSpaces();
      if (pos >= len || src[pos] !== "[") return null;
      pos++;
      let depth = 1;
      const start = pos;
      while (pos < len && depth > 0) {
        if (src[pos] === "[") depth++;
        else if (src[pos] === "]") depth--;
        if (depth > 0) pos++;
      }
      const content = src.slice(start, pos);
      if (pos < len && src[pos] === "]") pos++;
      return content;
    }

    function readDelimToken() {
      skipSpaces();
      if (pos >= len) return "";
      if (src[pos] === ".") {
        pos++;
        return "";
      }
      if (src[pos] === "\\") {
        const cmd = readCommandName();
        return LATEX_SYMBOLS[cmd] !== undefined ? LATEX_SYMBOLS[cmd] : cmd;
      }
      return src[pos++];
    }

    function renderSubExpr(subStr, displayFlag) {
      return renderLatexInner(subStr, displayFlag);
    }

    function parseEnvironment(envName) {
      const endMarker = "\\end{" + envName + "}";
      const endIdx = src.indexOf(endMarker, pos);
      let body;
      if (endIdx === -1) {
        body = src.slice(pos);
        pos = len;
      } else {
        body = src.slice(pos, endIdx);
        pos = endIdx + endMarker.length;
      }

      const rows = splitEnvRows(body);

      if (envName === "aligned" || envName === "align" || envName === "align*" || envName === "gather" || envName === "gather*" || envName === "split" || envName === "eqnarray") {
        const htmlRows = rows.map(function (row) {
          const cells = splitEnvCols(row).map(function (c) {
            return "<td>" + renderSubExpr(c, false) + "</td>";
          });
          return "<tr>" + cells.join("") + "</tr>";
        });
        return '<table class="math-aligned">' + htmlRows.join("") + "</table>";
      }

      if (envName === "cases") {
        const htmlRows = rows.map(function (row) {
          const cells = splitEnvCols(row).map(function (c) {
            return "<td>" + renderSubExpr(c, false) + "</td>";
          });
          return "<tr>" + cells.join("") + "</tr>";
        });
        return (
          '<span class="math-matrix-wrap">' +
          '<span class="math-matrix-brace">{</span>' +
          '<table class="math-matrix" style="text-align:left;">' + htmlRows.join("") + "</table>" +
          "</span>"
        );
      }

      const delims = {
        pmatrix: ["(", ")"],
        bmatrix: ["[", "]"],
        Bmatrix: ["{", "}"],
        vmatrix: ["|", "|"],
        Vmatrix: ["‖", "‖"],
        matrix: ["", ""],
      }[envName] || ["(", ")"];

      const htmlRows = rows.map(function (row) {
        const cells = splitEnvCols(row).map(function (c) {
          return "<td>" + renderSubExpr(c, false) + "</td>";
        });
        return "<tr>" + cells.join("") + "</tr>";
      });
      return (
        '<span class="math-matrix-wrap">' +
        (delims[0] ? '<span class="math-matrix-brace">' + delims[0] + "</span>" : "") +
        '<table class="math-matrix">' + htmlRows.join("") + "</table>" +
        (delims[1] ? '<span class="math-matrix-brace">' + delims[1] + "</span>" : "") +
        "</span>"
      );
    }

    function parseAtom() {
      skipSpaces();
      if (pos >= len) return "";

      const ch = src[pos];

      if (ch === "{") {
        const group = readRawGroup();
        return renderSubExpr(group, false);
      }

      if (ch === "}") {
        pos++;
        return "";
      }

      if (ch === "\\") {
        const cmd = readCommandName();
        if (!cmd) return "";

        if (cmd === "\\") {
          return "<br/>";
        }
        if (IGNORED_COMMANDS.has(cmd)) {
          if (cmd === "phantom" || cmd === "vphantom" || cmd === "hphantom") {
            readRawGroup();
          }
          return "";
        }
        if (cmd === "tag") {
          const tagText = readRawGroup();
          return '<span class="math-rm" style="margin-left:1.2em;">(' + escapeHtml(tagText) + ")</span>";
        }
        if (SIZE_PREFIXES.has(cmd)) {
          const d = readDelimToken();
          return d ? '<span class="math-delim">' + escapeHtml(d) + "</span>" : "";
        }
        if (cmd === "left" || cmd === "right" || cmd === "middle") {
          const d = readDelimToken();
          return d ? '<span class="math-delim">' + escapeHtml(d) + "</span>" : "";
        }
        if (cmd === "begin") {
          const env = readRawGroup().trim();
          return parseEnvironment(env);
        }
        if (cmd === "frac" || cmd === "dfrac" || cmd === "tfrac" || cmd === "cfrac") {
          const num = readRawGroup();
          const den = readRawGroup();
          return (
            '<span class="math-frac">' +
            '<span class="math-frac-num">' + renderSubExpr(num, false) + "</span>" +
            '<span class="math-frac-den">' + renderSubExpr(den, false) + "</span>" +
            "</span>"
          );
        }
        if (cmd === "binom" || cmd === "dbinom" || cmd === "tbinom") {
          const top = readRawGroup();
          const bot = readRawGroup();
          return (
            '<span class="math-binom">' +
            '<span class="math-delim">(</span>' +
            '<span class="math-binom-inner"><span>' + renderSubExpr(top, false) + "</span><span>" + renderSubExpr(bot, false) + "</span></span>" +
            '<span class="math-delim">)</span>' +
            "</span>"
          );
        }
        if (cmd === "sqrt") {
          const root = readOptionalBracket();
          const body = readRawGroup();
          return (
            '<span class="math-sqrt">' +
            (root ? '<span class="math-sqrt-root">' + renderSubExpr(root, false) + "</span>" : "") +
            '<span class="math-sqrt-sign">√</span>' +
            '<span class="math-sqrt-body">' + renderSubExpr(body, false) + "</span>" +
            "</span>"
          );
        }
        if (cmd === "text" || cmd === "textrm" || cmd === "mathrm" || cmd === "operatorname" || cmd === "rm" || cmd === "mathsf" || cmd === "texttt") {
          const inner = readRawGroup();
          if (cmd === "text" || cmd === "textrm" || cmd === "texttt") {
            return '<span class="math-rm">' + escapeHtml(inner).replace(/ /g, "\u00A0") + "</span>";
          }
          return '<span class="math-rm">' + renderTextLikeMath(inner) + "</span>";
        }
        if (cmd === "mathbf" || cmd === "boldsymbol" || cmd === "bm" || cmd === "textbf" || cmd === "bf") {
          const inner = readRawGroup();
          return '<span class="math-bf">' + renderSubExpr(inner, false) + "</span>";
        }
        if (cmd === "mathit" || cmd === "textit" || cmd === "it") {
          const inner = readRawGroup();
          return '<span class="math-var">' + renderSubExpr(inner, false) + "</span>";
        }
        if (cmd === "mathcal" || cmd === "mathscr") {
          const inner = readRawGroup();
          return '<span class="math-cal">' + escapeHtml(inner) + "</span>";
        }
        if (cmd === "mathbb") {
          const inner = readRawGroup().trim();
          const mapped = inner.split("").map(function (c) { return BLACKBOARD[c] || c; }).join("");
          return '<span class="math-bf">' + escapeHtml(mapped) + "</span>";
        }
        if (cmd === "overline") {
          const inner = readRawGroup();
          return '<span class="math-overline">' + renderSubExpr(inner, false) + "</span>";
        }
        if (cmd === "underline") {
          const inner = readRawGroup();
          return '<span style="text-decoration:underline;">' + renderSubExpr(inner, false) + "</span>";
        }
        if (cmd === "boxed") {
          const inner = readRawGroup();
          return '<span style="border:1.5px solid currentColor; padding:0.15em 0.35em; border-radius:4px; display:inline-block;">' + renderSubExpr(inner, false) + "</span>";
        }
        if (cmd === "color" || cmd === "textcolor") {
          const col = readRawGroup();
          const body = cmd === "textcolor" ? readRawGroup() : "";
          if (cmd === "textcolor") {
            return '<span style="color:' + escapeHtml(col) + ';">' + renderSubExpr(body, false) + "</span>";
          }
          return "";
        }
        if (ACCENT_MARKS[cmd]) {
          const inner = readRawGroup();
          return (
            '<span class="math-accent">' +
            '<span class="math-accent-mark">' + ACCENT_MARKS[cmd] + "</span>" +
            renderSubExpr(inner, false) +
            "</span>"
          );
        }
        if (cmd === "ket") {
          const inner = readRawGroup();
          return "|" + renderSubExpr(inner, false) + "⟩";
        }
        if (cmd === "bra") {
          const inner = readRawGroup();
          return "⟨" + renderSubExpr(inner, false) + "|";
        }
        if (cmd === "braket") {
          const inner = readRawGroup();
          return "⟨" + renderSubExpr(inner, false) + "⟩";
        }
        if (cmd === "not") {
          const nextSym = parseAtom();
          if (nextSym.indexOf("=") !== -1) return '<span class="math-op">≠</span>';
          if (nextSym.indexOf("∈") !== -1) return '<span class="math-op">∉</span>';
          return "¬" + nextSym;
        }
        if (BIG_OPS[cmd]) {
          return parseBigOp(BIG_OPS[cmd], isDisplay);
        }
        if (MATH_FUNCS.has(cmd)) {
          if (cmd === "lim") {
            return parseBigOp("lim", isDisplay);
          }
          return '<span class="math-fn">' + escapeHtml(cmd) + "</span>";
        }
        if (LATEX_SYMBOLS[cmd] !== undefined) {
          const sym = LATEX_SYMBOLS[cmd];
          if (SPACED_OPS.has(cmd)) {
            return '<span class="math-op">' + escapeHtml(sym) + "</span>";
          }
          return '<span class="math-rm">' + escapeHtml(sym) + "</span>";
        }
        // Fallback: render unknown macro name upright without raw backslash
        return '<span class="math-rm">' + escapeHtml(cmd) + "</span>";
      }

      // Single characters
      pos++;
      if (ch === "-") return '<span class="math-op">−</span>';
      if (ch === "+" || ch === "=" || ch === "<" || ch === ">") {
        return '<span class="math-op">' + escapeHtml(ch) + "</span>";
      }
      if (ch === "*") return '<span class="math-op">∗</span>';
      if (ch === "'") return "′";
      if (ch === "~") return "\u00A0";
      if (/[A-Za-z]/.test(ch)) {
        return '<span class="math-var">' + ch + "</span>";
      }
      if (/[0-9.,;:()[\]|/!]/.test(ch)) {
        return '<span class="math-rm">' + escapeHtml(ch) + "</span>";
      }
      return escapeHtml(ch);
    }

    function parseBigOp(sym, displayMode) {
      let sub = null;
      let sup = null;
      for (let k = 0; k < 2; k++) {
        skipSpaces();
        if (pos < len && src[pos] === "_" && sub === null) {
          pos++;
          sub = renderSubExpr(readRawGroup(), false);
        } else if (pos < len && src[pos] === "^" && sup === null) {
          pos++;
          sup = renderSubExpr(readRawGroup(), false);
        } else {
          break;
        }
      }
      if (displayMode && (sub || sup)) {
        return (
          '<span class="math-bigop">' +
          (sup ? '<span class="math-bigop-lim">' + sup + "</span>" : "") +
          '<span class="math-bigop-sym">' + escapeHtml(sym) + "</span>" +
          (sub ? '<span class="math-bigop-lim">' + sub + "</span>" : "") +
          "</span>"
        );
      }
      let out = '<span class="math-bigop-sym" style="font-size:1.15em;">' + escapeHtml(sym) + "</span>";
      if (sub && sup) {
        out += '<span class="math-supsub"><span>' + sup + "</span><span>" + sub + "</span></span>";
      } else if (sup) {
        out += '<sup class="math-sup">' + sup + "</sup>";
      } else if (sub) {
        out += '<sub class="math-sub">' + sub + "</sub>";
      }
      return out;
    }

    function renderTextLikeMath(inner) {
      // Allows subscripts/Greek inside \mathrm{...} cleanly while keeping letters upright
      const rendered = renderLatexInner(inner, false);
      return rendered.replace(/class="math-var"/g, 'class="math-rm"');
    }

    function parseSequence() {
      let out = "";
      while (pos < len) {
        skipSpaces();
        if (pos >= len) break;
        if (src[pos] === "}") break;

        // Handle prescripts like {^2\text{H}} or {_1^2\text{H}} with empty base atom
        let atom = (src[pos] === "^" || src[pos] === "_") ? "" : parseAtom();

        // Check for trailing subscripts / superscripts (in either order)
        let sub = null;
        let sup = null;
        for (let k = 0; k < 2; k++) {
          skipSpaces();
          if (pos < len && src[pos] === "_" && sub === null) {
            pos++;
            sub = renderSubExpr(readRawGroup(), false);
          } else if (pos < len && src[pos] === "^" && sup === null) {
            pos++;
            sup = renderSubExpr(readRawGroup(), false);
          } else {
            break;
          }
        }

        if (sub !== null && sup !== null) {
          atom += '<span class="math-supsub"><span>' + sup + "</span><span>" + sub + "</span></span>";
        } else if (sup !== null) {
          atom += '<sup class="math-sup">' + sup + "</sup>";
        } else if (sub !== null) {
          atom += '<sub class="math-sub">' + sub + "</sub>";
        }

        out += atom;
      }
      return out;
    }

    const html = parseSequence();
    if (isDisplay) {
      return '<div class="math-display">' + html + "</div>";
    }
    return '<span class="math-inline">' + html + "</span>";
  }

  function renderLatexInner(str, isDisplay) {
    // Same parser without outer wrapper
    const wrapped = renderLatex(str, false);
    return wrapped.replace(/^<span class="math-inline">/, "").replace(/<\/span>$/, "");
  }

  function splitEnvRows(body) {
    // Split on \\ outside nested braces
    const rows = [];
    let cur = "";
    let depth = 0;
    for (let i = 0; i < body.length; i++) {
      if (body[i] === "{") depth++;
      else if (body[i] === "}") depth = Math.max(0, depth - 1);
      if (depth === 0 && body[i] === "\\" && body[i + 1] === "\\") {
        rows.push(cur.trim());
        cur = "";
        i++;
        continue;
      }
      cur += body[i];
    }
    if (cur.trim()) rows.push(cur.trim());
    return rows;
  }

  function splitEnvCols(row) {
    const cols = [];
    let cur = "";
    let depth = 0;
    for (let i = 0; i < row.length; i++) {
      if (row[i] === "\\" && row[i + 1] === "&") {
        cur += "\\&";
        i++;
        continue;
      }
      if (row[i] === "{") depth++;
      else if (row[i] === "}") depth = Math.max(0, depth - 1);
      if (depth === 0 && row[i] === "&") {
        cols.push(cur.trim());
        cur = "";
        continue;
      }
      cur += row[i];
    }
    cols.push(cur.trim());
    return cols;
  }

  /* ========================================================================
     3. Offline Mermaid Flowchart-to-SVG Renderer
     ======================================================================== */
  function parseMermaidNodeToken(raw) {
    const s = raw.trim();
    if (!s) return null;

    // Match id followed by optional shape delimiters: ["..."], [...], ("..."), ((...)), {...}, [[...]], ([...])
    const m = s.match(/^([A-Za-z0-9_]+)\s*(?:(\[\[|\(\(|\(\[|\[|\{|\()([\s\S]*?)(\]\]|\)\)|\]\)|\]|\}|\)))?$/);
    if (!m) return null;

    const id = m[1];
    let shape = "rect";
    let label = id;
    if (m[2]) {
      if (m[2] === "(" || m[2] === "([") shape = "round";
      else if (m[2] === "((") shape = "circle";
      else if (m[2] === "{") shape = "diamond";
      label = m[3].trim();
      if ((label.startsWith('"') && label.endsWith('"')) || (label.startsWith("'") && label.endsWith("'"))) {
        label = label.slice(1, -1);
      }
    }
    return { id: id, label: label, shape: shape, explicit: !!m[2] };
  }

  function wrapSvgText(text, maxChars) {
    const clean = String(text).replace(/<br\s*\/?>/gi, "\n").replace(/\\n/g, "\n");
    const paragraphs = clean.split("\n");
    const lines = [];
    paragraphs.forEach(function (para) {
      const words = para.trim().split(/\s+/);
      let line = "";
      words.forEach(function (w) {
        if (!line) {
          line = w;
        } else if (line.length + 1 + w.length <= maxChars) {
          line += " " + w;
        } else {
          lines.push(line);
          line = w;
        }
      });
      if (line) lines.push(line);
    });
    return lines.length ? lines : [""];
  }

  function splitOutsideDelimiters(str, sepChar) {
    const out = [];
    let cur = "";
    let inDouble = false;
    let inSingle = false;
    let depth = 0;
    for (let i = 0; i < str.length; i++) {
      const ch = str[i];
      if (ch === '"' && !inSingle) {
        inDouble = !inDouble;
        cur += ch;
      } else if (ch === "'" && !inDouble) {
        inSingle = !inSingle;
        cur += ch;
      } else if (!inDouble && !inSingle && (ch === "[" || ch === "(" || ch === "{")) {
        depth++;
        cur += ch;
      } else if (!inDouble && !inSingle && (ch === "]" || ch === ")" || ch === "}")) {
        depth = Math.max(0, depth - 1);
        cur += ch;
      } else if (!inDouble && !inSingle && depth === 0 && ch === sepChar) {
        out.push(cur.trim());
        cur = "";
      } else {
        cur += ch;
      }
    }
    if (cur.trim()) out.push(cur.trim());
    return out;
  }

  function stripQuotes(s) {
    const t = String(s || "").trim();
    if ((t.startsWith('"') && t.endsWith('"')) || (t.startsWith("'") && t.endsWith("'"))) {
      return t.slice(1, -1);
    }
    return t;
  }

  function splitMermaidChain(line) {
    // Tokenize chained Mermaid edges strictly outside quoted strings and bracketed node labels
    const parts = [];
    const edgesMeta = [];
    let cur = "";
    let inDouble = false;
    let inSingle = false;
    let depth = 0;
    let i = 0;

    while (i < line.length) {
      const ch = line[i];
      if (ch === '"' && !inSingle) {
        inDouble = !inDouble;
        cur += ch;
        i++;
        continue;
      }
      if (ch === "'" && !inDouble) {
        inSingle = !inSingle;
        cur += ch;
        i++;
        continue;
      }
      if (!inDouble && !inSingle) {
        if (ch === "[" || ch === "(" || ch === "{") {
          depth++;
          cur += ch;
          i++;
          continue;
        }
        if (ch === "]" || ch === ")" || ch === "}") {
          depth = Math.max(0, depth - 1);
          cur += ch;
          i++;
          continue;
        }
        if (depth === 0) {
          const rest = line.slice(i);
          const arrowM =
            rest.match(/^(<-->|-->|==>|-\.->|---)(?:\|([^|]*)\|)?/) ||
            rest.match(/^--\s+(?:"([^"]+)"|([^-\n]+?))\s+(-->|==>)/);
          if (arrowM) {
            parts.push(cur.trim());
            cur = "";
            if (arrowM[0].startsWith("-- ")) {
              edgesMeta.push({
                label: stripQuotes(arrowM[1] || arrowM[2] || ""),
                dashed: false,
              });
            } else {
              edgesMeta.push({
                label: stripQuotes(arrowM[2] || ""),
                dashed: arrowM[1] === "-.->",
              });
            }
            i += arrowM[0].length;
            continue;
          }
        }
      }
      cur += ch;
      i++;
    }
    if (parts.length > 0) {
      parts.push(cur.trim());
    }
    return { parts: parts, edgesMeta: edgesMeta };
  }

  function renderMermaidOffline(code) {
    const rawLines = code.replace(/\r\n/g, "\n").split("\n").map(function (l) { return l.trim(); });
    const headerLine = rawLines.find(function (l) { return l && !l.startsWith("%%"); }) || "";
    const headerMatch = headerLine.match(/^(?:flowchart|graph)\s+(TD|TB|LR|RL|BT)\b/i);

    if (!headerMatch) {
      return (
        '<div class="mermaid-card">' +
        '<div class="mermaid-card-label">Concept Diagram</div>' +
        '<pre class="mermaid-fallback">' + escapeHtml(code.trim()) + "</pre>" +
        "</div>"
      );
    }

    const dir = headerMatch[1].toUpperCase();
    const isHorizontal = dir === "LR" || dir === "RL";
    const nodesMap = new Map();
    const edges = [];

    function upsertNode(parsed) {
      if (!parsed) return null;
      if (!nodesMap.has(parsed.id)) {
        nodesMap.set(parsed.id, { id: parsed.id, label: parsed.label, shape: parsed.shape, order: nodesMap.size });
      } else if (parsed.explicit) {
        const existing = nodesMap.get(parsed.id);
        existing.label = parsed.label;
        existing.shape = parsed.shape;
      }
      return nodesMap.get(parsed.id);
    }

    // Parse lines using delimiter-aware edge & `&` splitting
    for (let i = 0; i < rawLines.length; i++) {
      const line = rawLines[i];
      if (!line || line === headerLine || line.startsWith("%%")) continue;

      const chain = splitMermaidChain(line);
      if (chain.parts.length <= 1 && /^(?:subgraph\b|end\b|style\b|classDef\b|class\b|linkStyle\b|click\b|direction\b)/.test(line)) {
        continue;
      }
      if (chain.parts.length > 1) {
        for (let k = 0; k < chain.parts.length - 1; k++) {
          const leftTokens = splitOutsideDelimiters(chain.parts[k], "&");
          const rightTokens = splitOutsideDelimiters(chain.parts[k + 1], "&");
          leftTokens.forEach(function (lt) {
            const fromN = upsertNode(parseMermaidNodeToken(lt.replace(/;$/, "")));
            rightTokens.forEach(function (rt) {
              const toN = upsertNode(parseMermaidNodeToken(rt.replace(/;$/, "")));
              if (fromN && toN) {
                edges.push({
                  from: fromN.id,
                  to: toN.id,
                  label: chain.edgesMeta[k].label || "",
                  dashed: !!chain.edgesMeta[k].dashed,
                  isBackEdge: false,
                });
              }
            });
          });
        }
      } else {
        const parsed = parseMermaidNodeToken(line.replace(/;$/, ""));
        if (parsed && parsed.explicit) upsertNode(parsed);
      }
    }

    const nodes = Array.from(nodesMap.values());
    if (nodes.length < 2) {
      return (
        '<div class="mermaid-card">' +
        '<div class="mermaid-card-label">Concept Diagram</div>' +
        '<pre class="mermaid-fallback">' + escapeHtml(code.trim()) + "</pre>" +
        "</div>"
      );
    }

    // Step A: Detect cycle back-edges via DFS so layering runs on a guaranteed DAG
    const outEdges = new Map();
    const inDegRaw = new Map();
    nodes.forEach(function (n) {
      outEdges.set(n.id, []);
      inDegRaw.set(n.id, 0);
    });
    edges.forEach(function (e) {
      outEdges.get(e.from).push(e);
      inDegRaw.set(e.to, inDegRaw.get(e.to) + 1);
    });

    const visited = new Set();
    const onStack = new Set();
    function dfs(id) {
      visited.add(id);
      onStack.add(id);
      const list = outEdges.get(id) || [];
      for (let idx = 0; idx < list.length; idx++) {
        const e = list[idx];
        if (onStack.has(e.to)) {
          e.isBackEdge = true;
        } else if (!visited.has(e.to)) {
          dfs(e.to);
        }
      }
      onStack.delete(id);
    }

    // Start DFS from natural roots (inDeg == 0) first, then remaining cycle components
    nodes.forEach(function (n) {
      if (inDegRaw.get(n.id) === 0 && !visited.has(n.id)) dfs(n.id);
    });
    nodes.forEach(function (n) {
      if (!visited.has(n.id)) dfs(n.id);
    });

    // Step B: Assign longest-path DAG layers over non-back-edges (guaranteed finite, cycle-safe)
    const dagInDeg = new Map();
    const dagAdj = new Map();
    nodes.forEach(function (n) {
      dagInDeg.set(n.id, 0);
      dagAdj.set(n.id, []);
    });
    edges.forEach(function (e) {
      if (e.isBackEdge) return;
      dagAdj.get(e.from).push(e.to);
      dagInDeg.set(e.to, dagInDeg.get(e.to) + 1);
    });

    const layer = new Map();
    const queue = [];
    nodes.forEach(function (n) {
      if (dagInDeg.get(n.id) === 0) {
        layer.set(n.id, 0);
        queue.push(n.id);
      }
    });

    while (queue.length > 0) {
      const cur = queue.shift();
      const curL = layer.get(cur) || 0;
      const nbrs = dagAdj.get(cur) || [];
      for (let j = 0; j < nbrs.length; j++) {
        const nxt = nbrs[j];
        const prevL = layer.has(nxt) ? layer.get(nxt) : -1;
        if (curL + 1 > prevL) layer.set(nxt, curL + 1);
        dagInDeg.set(nxt, dagInDeg.get(nxt) - 1);
        if (dagInDeg.get(nxt) === 0) queue.push(nxt);
      }
    }
    nodes.forEach(function (n) {
      if (!layer.has(n.id)) layer.set(n.id, 0);
    });

    // Group & compact layers so empty slots can never cause NaN
    const rawLayers = [];
    nodes.forEach(function (n) {
      const l = layer.get(n.id);
      if (!rawLayers[l]) rawLayers[l] = [];
      rawLayers[l].push(n);
    });
    const layers = rawLayers.filter(function (grp) { return grp && grp.length > 0; });

    // Measure each node
    const padX = 16, padY = 10, lineH = 16;
    nodes.forEach(function (n) {
      n.lines = wrapSvgText(n.label, isHorizontal ? 22 : 28);
      const maxLen = Math.max.apply(null, n.lines.map(function (s) { return s.length; }));
      n.w = Math.max(108, Math.min(240, maxLen * 7.4 + padX * 2));
      n.h = Math.max(42, n.lines.length * lineH + padY * 2);
    });

    const hasBackEdges = edges.some(function (e) { return e.isBackEdge; });
    const gapLayer = isHorizontal ? 86 : 60;
    const gapSibling = isHorizontal ? 24 : 24;
    const margin = 28;
    const backEdgePad = hasBackEdges ? 58 : 0;

    // Position nodes
    let totalW = 0;
    let totalH = 0;
    if (!isHorizontal) {
      const layerWidths = layers.map(function (grp) {
        return grp.reduce(function (s, n) { return s + n.w; }, 0) + Math.max(0, grp.length - 1) * gapSibling;
      });
      const maxRowW = Math.max.apply(null, layerWidths.concat([320]));
      let curY = margin;
      layers.forEach(function (grp, idx) {
        const rowH = Math.max.apply(null, grp.map(function (n) { return n.h; }));
        let curX = margin + (maxRowW - layerWidths[idx]) / 2;
        grp.forEach(function (n) {
          n.cx = curX + n.w / 2;
          n.cy = curY + rowH / 2;
          curX += n.w + gapSibling;
        });
        curY += rowH + gapLayer;
      });
      totalW = maxRowW + margin * 2 + backEdgePad;
      totalH = curY - gapLayer + margin;
    } else {
      const layerHeights = layers.map(function (grp) {
        return grp.reduce(function (s, n) { return s + n.h; }, 0) + Math.max(0, grp.length - 1) * gapSibling;
      });
      const maxColH = Math.max.apply(null, layerHeights.concat([110]));
      let curX = margin;
      layers.forEach(function (grp, idx) {
        const colW = Math.max.apply(null, grp.map(function (n) { return n.w; }));
        let curY = margin + (maxColH - layerHeights[idx]) / 2;
        grp.forEach(function (n) {
          n.cx = curX + colW / 2;
          n.cy = curY + n.h / 2;
          curY += n.h + gapSibling;
        });
        curX += colW + gapLayer;
      });
      totalW = curX - gapLayer + margin;
      totalH = maxColH + margin * 2 + backEdgePad;
    }

    const markerId = "arrow-" + Math.random().toString(36).slice(2, 8);
    let svg =
      '<svg class="mermaid-svg" viewBox="0 0 ' + Math.ceil(totalW) + " " + Math.ceil(totalH) + '" width="' + Math.ceil(totalW) + '" height="' + Math.ceil(totalH) + '" xmlns="http://www.w3.org/2000/svg">' +
      "<defs>" +
      '<marker id="' + markerId + '" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6.5" markerHeight="6.5" orient="auto-start-reverse">' +
      '<path d="M 0 1 L 10 5 L 0 9 z" fill="var(--accent)"></path>' +
      "</marker>" +
      "</defs>";

    // Draw edges first
    edges.forEach(function (e) {
      const a = nodesMap.get(e.from);
      const b = nodesMap.get(e.to);
      if (!a || !b) return;
      let x1, y1, x2, y2, cx1, cy1, cx2, cy2, lx, ly;
      const dashAttr = e.dashed ? ' stroke-dasharray="5,4"' : "";

      if (e.isBackEdge && isHorizontal) {
        // Clean smooth return loop underneath the horizontal flow
        x1 = a.cx;
        y1 = a.cy + a.h / 2;
        x2 = b.cx;
        y2 = b.cy + b.h / 2 + 2;
        const loopY = totalH - 22;
        cx1 = x1; cy1 = loopY;
        cx2 = x2; cy2 = loopY;
        lx = (x1 + x2) / 2;
        ly = 0.25 * y1 + 0.75 * loopY;
      } else if (e.isBackEdge && !isHorizontal) {
        // Clean smooth return loop around the right side of the vertical flow
        x1 = a.cx + a.w / 2;
        y1 = a.cy;
        x2 = b.cx + b.w / 2 + 2;
        y2 = b.cy;
        const loopX = totalW - 22;
        cx1 = loopX; cy1 = y1;
        cx2 = loopX; cy2 = y2;
        lx = 0.25 * x1 + 0.75 * loopX;
        ly = (y1 + y2) / 2;
      } else if (!isHorizontal) {
        const down = b.cy >= a.cy;
        x1 = a.cx;
        y1 = down ? a.cy + a.h / 2 : a.cy - a.h / 2;
        x2 = b.cx;
        y2 = down ? b.cy - b.h / 2 - 2 : b.cy + b.h / 2 + 2;
        const midY = (y1 + y2) / 2;
        cx1 = x1; cy1 = midY;
        cx2 = x2; cy2 = midY;
        lx = (x1 + x2) / 2;
        ly = (y1 + y2) / 2;
      } else {
        const right = b.cx >= a.cx;
        x1 = right ? a.cx + a.w / 2 : a.cx - a.w / 2;
        y1 = a.cy;
        x2 = right ? b.cx - b.w / 2 - 2 : b.cx + b.w / 2 + 2;
        y2 = b.cy;
        const midX = (x1 + x2) / 2;
        cx1 = midX; cy1 = y1;
        cx2 = midX; cy2 = y2;
        lx = (x1 + x2) / 2;
        ly = (y1 + y2) / 2;
      }

      svg +=
        '<path d="M ' + x1.toFixed(1) + " " + y1.toFixed(1) + " C " + cx1.toFixed(1) + " " + cy1.toFixed(1) + ", " + cx2.toFixed(1) + " " + cy2.toFixed(1) + ", " + x2.toFixed(1) + " " + y2.toFixed(1) +
        '" fill="none" stroke="var(--accent)" stroke-width="1.8" stroke-opacity="0.80"' + dashAttr + ' marker-end="url(#' + markerId + ')" />';

      if (e.label) {
        const lw = Math.min(220, e.label.length * 6.4 + 16);
        svg +=
          '<rect x="' + (lx - lw / 2).toFixed(1) + '" y="' + (ly - 10).toFixed(1) + '" width="' + lw.toFixed(1) + '" height="20" rx="6" fill="var(--bg-surface)" stroke="var(--border-strong)" stroke-width="1" />' +
          '<text x="' + lx.toFixed(1) + '" y="' + (ly + 4).toFixed(1) + '" text-anchor="middle" font-size="11" font-weight="600" fill="var(--text-secondary)" font-family="Segoe UI, sans-serif">' +
          escapeHtml(e.label) +
          "</text>";
      }
    });

    // Draw nodes
    nodes.forEach(function (n, idx) {
      const x = n.cx - n.w / 2;
      const y = n.cy - n.h / 2;
      const isRoot = idx === 0;
      const fill = isRoot ? "var(--accent-soft)" : "var(--bg-surface)";
      const stroke = isRoot ? "var(--accent)" : "var(--border-strong)";

      if (n.shape === "diamond") {
        const pts = [
          n.cx + "," + (y - 4),
          (x + n.w + 6) + "," + n.cy,
          n.cx + "," + (y + n.h + 4),
          (x - 6) + "," + n.cy,
        ].join(" ");
        svg += '<polygon points="' + pts + '" fill="' + fill + '" stroke="' + stroke + '" stroke-width="1.8" />';
      } else {
        const rx = n.shape === "round" || n.shape === "circle" ? "18" : "10";
        svg +=
          '<rect x="' + x.toFixed(1) + '" y="' + y.toFixed(1) + '" width="' + n.w.toFixed(1) + '" height="' + n.h.toFixed(1) +
          '" rx="' + rx + '" fill="' + fill + '" stroke="' + stroke + '" stroke-width="1.8" />';
      }

      const startY = n.cy - ((n.lines.length - 1) * lineH) / 2 + 4;
      svg += '<text text-anchor="middle" font-size="12.5" font-weight="650" fill="var(--text-primary)" font-family="Segoe UI, sans-serif">';
      n.lines.forEach(function (ln, li) {
        svg += '<tspan x="' + n.cx.toFixed(1) + '" y="' + (startY + li * lineH).toFixed(1) + '">' + escapeHtml(ln) + "</tspan>";
      });
      svg += "</text>";
    });

    svg += "</svg>";
    return '<div class="mermaid-card"><div class="mermaid-card-label">Visual Map</div>' + svg + "</div>";
  }

  /* ========================================================================
     4. Offline Markdown + Math + Callout + Details Parser
     ======================================================================== */
  function renderMarkdown(markdownText) {
    const placeholders = [];
    function stash(html) {
      const token = "@@BLOCK_" + placeholders.length + "@@";
      placeholders.push(html);
      return token;
    }

    let text = String(markdownText || "").replace(/\r\n/g, "\n");

    // Step 1: Extract fenced code blocks (```mermaid or ```text/ascii/code)
    text = text.replace(/```([a-zA-Z0-9_-]*)\n([\s\S]*?)```/g, function (_, lang, code) {
      const cleanLang = (lang || "").trim().toLowerCase();
      if (cleanLang === "mermaid") {
        return "\n\n" + stash(renderMermaidOffline(code)) + "\n\n";
      }
      const isAsciiDiagram =
        !cleanLang || cleanLang === "text" || cleanLang === "ascii"
          ? /[┌┐└┘─│┼├┤┬┴▼▲◄►]|\+---|--->|<---/.test(code)
          : false;
      const cls = isAsciiDiagram ? ' class="diagram-pre"' : "";
      return "\n\n" + stash("<pre" + cls + "><code>" + escapeHtml(code.replace(/\n$/, "")) + "</code></pre>") + "\n\n";
    });

    // Step 2: Extract <details><summary>...</summary>...</details> and render body recursively!
    text = text.replace(
      /<details\b[^>]*>\s*<summary\b[^>]*>([\s\S]*?)<\/summary>([\s\S]*?)<\/details>/gi,
      function (_, summaryRaw, bodyRaw) {
        const renderedSummary = renderInline(summaryRaw.trim());
        const renderedBody = renderMarkdown(bodyRaw.trim());
        return (
          "\n\n" +
          stash(
            "<details><summary>" +
              renderedSummary +
              '</summary><div class="details-body">' +
              renderedBody +
              "</div></details>"
          ) +
          "\n\n"
        );
      }
    );

    // Step 3: Parse block-level Markdown line by line (keeping blockquotes & lists intact around $$...$$!)
    const lines = text.split("\n");
    const htmlBlocks = [];
    let i = 0;

    function consumeDisplayMath(linesArr, startIdx) {
      const firstTrim = linesArr[startIdx].trim();
      // Single-line $$...$$
      const single = firstTrim.match(/^\$\$([\s\S]+?)\$\$$/);
      if (single) {
        return { html: renderLatex(single[1], true), nextIndex: startIdx + 1 };
      }
      // Multi-line $$ ... $$
      const exprLines = [firstTrim.replace(/^\$\$/, "")];
      let j = startIdx + 1;
      while (j < linesArr.length) {
        const t = linesArr[j].trim();
        if (t.endsWith("$$")) {
          exprLines.push(t.slice(0, -2));
          j++;
          break;
        }
        exprLines.push(t);
        j++;
      }
      return { html: renderLatex(exprLines.join("\n"), true), nextIndex: j };
    }

    function isTableSeparator(line) {
      return /^\s*\|?\s*:?-+:?\s*(?:\|\s*:?-+:?\s*)+\|?\s*$/.test(line);
    }

    function splitTableRow(line) {
      const trimmed = line.trim().replace(/^\|/, "").replace(/\|$/, "");
      // Respect escaped pipes \| AND pipes inside inline math $...$ or backticks `...`
      const cells = [];
      let cur = "";
      let inMath = false;
      let inCode = false;
      for (let k = 0; k < trimmed.length; k++) {
        const ch = trimmed[k];
        if (ch === "\\" && trimmed[k + 1] === "|") {
          cur += inMath ? "\\|" : "|";
          k++;
        } else if (ch === "`") {
          inCode = !inCode;
          cur += ch;
        } else if (ch === "$" && !inCode && trimmed[k - 1] !== "\\") {
          inMath = !inMath;
          cur += ch;
        } else if (ch === "|" && !inMath && !inCode) {
          cells.push(cur.trim());
          cur = "";
        } else {
          cur += ch;
        }
      }
      cells.push(cur.trim());
      return cells;
    }

    while (i < lines.length) {
      const line = lines[i];
      const trimmed = line.trim();

      // Blank line
      if (!trimmed) {
        i++;
        continue;
      }

      // Standalone stashed block placeholder
      if (/^@@BLOCK_\d+@@$/.test(trimmed)) {
        htmlBlocks.push(trimmed);
        i++;
        continue;
      }

      // Horizontal rule
      if (/^(?:-{3,}|\*{3,}|_{3,})$/.test(trimmed)) {
        htmlBlocks.push("<hr />");
        i++;
        continue;
      }

      // Headings (# to ####)
      const hMatch = trimmed.match(/^(#{1,4})\s+(.+)$/);
      if (hMatch) {
        const level = hMatch[1].length;
        const content = hMatch[2].replace(/\s+#+$/, "").trim();
        const id = slugify(content.replace(/\$[^$]*\$/g, ""));
        htmlBlocks.push("<h" + level + ' id="' + id + '">' + renderInline(content) + "</h" + level + ">");
        i++;
        continue;
      }

      // Tables
      if (trimmed.indexOf("|") !== -1 && i + 1 < lines.length && isTableSeparator(lines[i + 1])) {
        const headers = splitTableRow(lines[i]);
        i += 2;
        const rows = [];
        while (i < lines.length && lines[i].trim() && lines[i].indexOf("|") !== -1) {
          rows.push(splitTableRow(lines[i]));
          i++;
        }
        let tbl = '<div class="table-wrap"><table><thead><tr>';
        headers.forEach(function (h) {
          tbl += "<th>" + renderInline(h) + "</th>";
        });
        tbl += "</tr></thead><tbody>";
        rows.forEach(function (r) {
          tbl += "<tr>";
          for (let c = 0; c < headers.length; c++) {
            tbl += "<td>" + renderInline(r[c] || "") + "</td>";
          }
          tbl += "</tr>";
        });
        tbl += "</tbody></table></div>";
        htmlBlocks.push(tbl);
        continue;
      }

      // Standalone Display Math $$...$$ (single-line or multi-line)
      if (trimmed.startsWith("$$")) {
        const dm = consumeDisplayMath(lines, i);
        htmlBlocks.push(dm.html);
        i = dm.nextIndex;
        continue;
      }

      // Blockquotes & Special Callout Boxes (Math Unlocked / Myth vs. Reality / Worked Example)
      if (/^>\s?/.test(trimmed)) {
        const quoteLines = [];
        while (i < lines.length && /^>\s?/.test(lines[i].trim())) {
          quoteLines.push(lines[i].trim().replace(/^>\s?/, ""));
          i++;
        }
        htmlBlocks.push(renderCalloutOrQuote(quoteLines.join("\n")));
        continue;
      }

      // Unordered or Ordered Lists
      if (/^\s*(?:[-*+]|\d+\.)\s+/.test(line)) {
        const listResult = parseList(lines, i, consumeDisplayMath);
        htmlBlocks.push(listResult.html);
        i = listResult.nextIndex;
        continue;
      }

      // Paragraph
      const paraLines = [];
      while (
        i < lines.length &&
        lines[i].trim() &&
        !/^@@BLOCK_\d+@@$/.test(lines[i].trim()) &&
        !lines[i].trim().startsWith("$$") &&
        !/^#{1,4}\s+/.test(lines[i].trim()) &&
        !/^>\s?/.test(lines[i].trim()) &&
        !/^(?:-{3,}|\*{3,}|_{3,})$/.test(lines[i].trim()) &&
        !/^\s*(?:[-*+]|\d+\.)\s+/.test(lines[i]) &&
        !(lines[i].indexOf("|") !== -1 && i + 1 < lines.length && isTableSeparator(lines[i + 1]))
      ) {
        paraLines.push(lines[i].trim());
        i++;
      }
      if (paraLines.length) {
        htmlBlocks.push("<p>" + renderInline(paraLines.join(" ")) + "</p>");
      }
    }

    // Restore all stashed blocks (recursively in case a block was inside a quote/list)
    let finalHtml = htmlBlocks.join("\n");
    for (let pass = 0; pass < 3; pass++) {
      finalHtml = finalHtml.replace(/@@BLOCK_(\d+)@@/g, function (_, idx) {
        return placeholders[parseInt(idx, 10)] || "";
      });
    }
    return finalHtml;
  }

  function renderCalloutOrQuote(innerMd) {
    const firstLine = innerMd.split("\n")[0].trim();

    // Detect "Math Unlocked"
    const mathMatch = firstLine.match(/^\*\*(Math\s+Unlocked[^*]*)\*\*:?\s*(.*)$/i);
    if (mathMatch) {
      const rest = innerMd.split("\n").slice(1).join("\n");
      const title = mathMatch[1].replace(/:$/, "").trim();
      const bodyMd = (mathMatch[2] ? mathMatch[2] + "\n" : "") + rest;
      return (
        '<div class="callout callout-math">' +
        '<div class="callout-header">&#128275; ' + renderInline(title) + "</div>" +
        renderMarkdown(bodyMd.trim()) +
        "</div>"
      );
    }

    // Detect "Myth vs. Reality"
    const mythMatch = firstLine.match(/^\*\*(Myth\s+vs\.?\s+Reality[^*]*)\*\*:?\s*(.*)$/i);
    if (mythMatch) {
      const rest = innerMd.split("\n").slice(1).join("\n");
      const title = mythMatch[1].replace(/:$/, "").trim();
      const bodyMd = (mythMatch[2] ? mythMatch[2] + "\n" : "") + rest;
      return (
        '<div class="callout callout-myth">' +
        '<div class="callout-header">&#9889; ' + renderInline(title) + "</div>" +
        renderMarkdown(bodyMd.trim()) +
        "</div>"
      );
    }

    // Detect "Worked Example"
    const exMatch = firstLine.match(/^\*\*(Worked\s+Example[^*]*)\*\*:?\s*(.*)$/i);
    if (exMatch) {
      const rest = innerMd.split("\n").slice(1).join("\n");
      const title = exMatch[1].replace(/:$/, "").trim();
      const bodyMd = (exMatch[2] ? exMatch[2] + "\n" : "") + rest;
      return (
        '<div class="callout callout-example">' +
        '<div class="callout-header">&#129518; ' + renderInline(title) + "</div>" +
        renderMarkdown(bodyMd.trim()) +
        "</div>"
      );
    }

    // Detect "Key Insight" / "Pause & Think" / "Note"
    const tipMatch = firstLine.match(/^\*\*((?:Key\s+Insight|Big\s+Idea|Pause\s*&?\s*Think|Mental\s+Picture|Remember)[^*]*)\*\*:?\s*(.*)$/i);
    if (tipMatch) {
      const rest = innerMd.split("\n").slice(1).join("\n");
      const title = tipMatch[1].replace(/:$/, "").trim();
      const bodyMd = (tipMatch[2] ? tipMatch[2] + "\n" : "") + rest;
      return (
        '<div class="callout callout-tip">' +
        '<div class="callout-header">&#128161; ' + renderInline(title) + "</div>" +
        renderMarkdown(bodyMd.trim()) +
        "</div>"
      );
    }

    return '<blockquote class="prose-quote">' + renderMarkdown(innerMd) + "</blockquote>";
  }

  function parseList(lines, startIdx, consumeDisplayMath) {
    const firstMatch = lines[startIdx].match(/^(\s*)(?:([-*+])|(\d+)\.)\s+(.*)$/);
    const isOrdered = !!firstMatch[3];
    const baseIndent = firstMatch[1].length;
    const tag = isOrdered ? "ol" : "ul";
    const items = [];
    let i = startIdx;

    function nextNonBlankIndex(fromIdx) {
      let k = fromIdx;
      while (k < lines.length && !lines[k].trim()) k++;
      return k;
    }

    function appendItemText(item, txt) {
      const last = item.parts[item.parts.length - 1];
      if (last && (last.type === "lead" || last.type === "para")) {
        last.text += " " + txt;
      } else {
        item.parts.push({ type: "para", text: txt });
      }
    }

    while (i < lines.length) {
      const line = lines[i];
      const trimmed = line.trim();

      if (!trimmed) {
        // Peek past blank lines to see if the list continues (with another item, indented continuation, or display math between items)
        const nxtIdx = nextNonBlankIndex(i + 1);
        if (nxtIdx < lines.length) {
          const nxtLine = lines[nxtIdx];
          const nxtTrim = nxtLine.trim();
          const nxtList = nxtLine.match(/^(\s*)(?:([-*+])|(\d+)\.)\s+/);
          if (nxtList && nxtList[1].length >= baseIndent && (nxtList[1].length > baseIndent || !!nxtList[3] === isOrdered)) {
            i = nxtIdx;
            continue;
          }
          // Indented continuation or display math belonging to current item
          const nxtIndent = (nxtLine.match(/^(\s*)/) || ["", ""])[1].length;
          if (items.length > 0 && nxtIndent > baseIndent && (nxtTrim.startsWith("$$") || /^@@BLOCK_\d+@@$/.test(nxtTrim))) {
            i = nxtIdx;
            continue;
          }
          // Unindented display math between two items of the same list
          if (items.length > 0 && nxtTrim.startsWith("$$")) {
            const dmPeek = consumeDisplayMath(lines, nxtIdx);
            const afterDm = nextNonBlankIndex(dmPeek.nextIndex);
            if (afterDm < lines.length) {
              const afterList = lines[afterDm].match(/^(\s*)(?:([-*+])|(\d+)\.)\s+/);
              if (afterList && afterList[1].length === baseIndent && !!afterList[3] === isOrdered) {
                i = nxtIdx;
                continue;
              }
            }
          }
        }
        break;
      }

      // Display math block inside a list item (indented OR bridging two items of the same list)
      if (trimmed.startsWith("$$") && items.length > 0) {
        const lineIndent = (line.match(/^(\s*)/) || ["", ""])[1].length;
        const dm = consumeDisplayMath(lines, i);
        let belongsToList = lineIndent > baseIndent;
        if (!belongsToList) {
          const afterDm = nextNonBlankIndex(dm.nextIndex);
          if (afterDm < lines.length) {
            const afterList = lines[afterDm].match(/^(\s*)(?:([-*+])|(\d+)\.)\s+/);
            if (afterList && afterList[1].length === baseIndent && !!afterList[3] === isOrdered) {
              belongsToList = true;
            }
          }
        }
        if (belongsToList) {
          items[items.length - 1].parts.push({ type: "html", html: dm.html });
          i = dm.nextIndex;
          continue;
        }
        break;
      }

      // Stashed block (e.g., indented code/details) inside a list item
      if (/^@@BLOCK_\d+@@$/.test(trimmed) && items.length > 0 && /^\s{2,}/.test(line)) {
        items[items.length - 1].parts.push({ type: "html", html: trimmed });
        i++;
        continue;
      }

      const m = line.match(/^(\s*)(?:([-*+])|(\d+)\.)\s+(.*)$/);
      if (!m) {
        // Continuation line indented inside previous item
        const lineIndent = (line.match(/^(\s*)/) || ["", ""])[1].length;
        if (items.length > 0 && lineIndent > baseIndent) {
          appendItemText(items[items.length - 1], trimmed);
          i++;
          continue;
        }
        break;
      }

      const indent = m[1].length;
      if (indent < baseIndent) break;

      if (indent > baseIndent && items.length > 0) {
        const sub = parseList(lines, i, consumeDisplayMath);
        items[items.length - 1].parts.push({ type: "html", html: sub.html });
        i = sub.nextIndex;
        continue;
      }

      if (!!m[3] !== isOrdered) break;

      items.push({ parts: [{ type: "lead", text: m[4].trim() }] });
      i++;
    }

    const html =
      "<" + tag + ">" +
      items.map(function (it) {
        const inner = it.parts.map(function (p) {
          if (p.type === "lead") return renderInline(p.text);
          if (p.type === "para") return "<p>" + renderInline(p.text) + "</p>";
          return p.html;
        }).join("");
        return "<li>" + inner + "</li>";
      }).join("") +
      "</" + tag + ">";

    return { html: html, nextIndex: i };
  }

  function renderInline(str) {
    if (!str) return "";
    const inlineTokens = [];
    function stashInline(html) {
      const key = "@@INL_" + inlineTokens.length + "@@";
      inlineTokens.push(html);
      return key;
    }

    let s = String(str);

    // 1. Protect inline code `...`
    s = s.replace(/`([^`\n]+)`/g, function (_, code) {
      return stashInline("<code>" + escapeHtml(code) + "</code>");
    });

    // 2. Replace escaped literal punctuation (\$, \*, \_) before math/markdown scanning
    s = s.replace(/\\([\$*_#])/g, function (_, ch) {
      return stashInline(escapeHtml(ch));
    });

    // 3. Protect inline display-style $$...$$ (if used inline inside a table/list)
    s = s.replace(/\$\$([^$\n]+?)\$\$/g, function (_, expr) {
      return stashInline(renderLatex(expr, false));
    });

    // 4. Protect inline math $...$ (must not start/end with space inside $)
    s = s.replace(/\$([^\s$](?:[^$\n]*?[^\s$])?)\$/g, function (_, expr) {
      return stashInline(renderLatex(expr, false));
    });

    // 5. Escape remaining raw HTML safely
    s = escapeHtml(s);

    // 6. Links [label](href) — intercept internal chapter links cleanly!
    s = s.replace(/\[([^\]]+)\]\(([^)]+)\)/g, function (_, label, href) {
      const chMatch = href.match(/(?:^|\/)(\d{2})-[^/]+\.md(?:#.*)?$/i) || href.match(/^#ch-(\d{2})$/i);
      if (chMatch) {
        const num = parseInt(chMatch[1], 10);
        return '<a href="#ch-' + String(num).padStart(2, "0") + '" data-jump-chapter="' + num + '">' + label + "</a>";
      }
      const safeHref = /^(https?:|mailto:|#)/i.test(href) ? href : "#";
      const extAttr = /^https?:/i.test(safeHref) ? ' target="_blank" rel="noopener noreferrer"' : "";
      return '<a href="' + escapeHtml(safeHref) + '"' + extAttr + ">" + label + "</a>";
    });

    // 7. Bold + Italic, Bold (supporting nested *italic*), Italic, Strikethrough
    s = s.replace(/\*\*\*([^*]+?)\*\*\*/g, "<strong><em>$1</em></strong>");
    s = s.replace(/\*\*((?:(?!\*\*).)+?)\*\*/g, "<strong>$1</strong>");
    s = s.replace(/(^|[\s(—–\-\/])\*([^*\s](?:[^*]*?[^*\s])?)\*(?=[\s).,;:!?—–\-]|$)/g, "$1<em>$2</em>");
    s = s.replace(/~~([^~]+?)~~/g, "<del>$1</del>");

    // 8. Restore inline tokens (code + rendered math + literal $)
    s = s.replace(/@@INL_(\d+)@@/g, function (_, idx) {
      return inlineTokens[parseInt(idx, 10)] || "";
    });

    return s;
  }

  /* ========================================================================
     5. Interactive Reader App Controller
     ======================================================================== */
  function initApp() {
    if (typeof document === "undefined") return;

    const chapters = Array.isArray(global.PHYSICS_CHAPTERS) ? global.PHYSICS_CHAPTERS : [];
    const meta = global.PHYSICS_BOOK_META || {
      bookTitle: "The Complete Guide to Theoretical Physics",
      volumes: [],
      chapterCount: chapters.length,
      expectedChapters: 18,
      totalWords: 0,
    };

    const chapterByNum = new Map();
    chapters.forEach(function (ch) {
      chapterByNum.set(ch.num, ch);
    });

    const prefs = loadPrefs();
    const completedSet = new Set(Array.isArray(prefs.completed) ? prefs.completed : []);
    const openVolumesSet = new Set(Array.isArray(prefs.openVolumes) ? prefs.openVolumes : [1, 2, 3, 4, 5, 6]);

    let currentView = "reader"; // 'home' | 'reader' | 'labs'
    let currentChapterNum = chapterByNum.has(prefs.lastChapter)
      ? prefs.lastChapter
      : (chapters.length ? chapters[0].num : 0);
    let currentLabId = "cannonball";

    // DOM refs
    const htmlEl = document.documentElement;
    const bodyEl = document.body;
    const sidebarBackdrop = document.getElementById("sidebar-backdrop");
    const volumeNavEl = document.getElementById("volume-nav");
    const progressTextEl = document.getElementById("sidebar-progress-text");
    const progressFillEl = document.getElementById("sidebar-progress-fill");
    const progressAriaEl = document.getElementById("sidebar-progress-aria");
    const progressHintEl = document.getElementById("sidebar-progress-hint");
    const readProgressFillEl = document.getElementById("read-progress-fill");

    const viewHome = document.getElementById("view-home");
    const viewReader = document.getElementById("view-reader");
    const viewLabs = document.getElementById("view-labs");

    const tabButtons = document.querySelectorAll(".mode-tab");
    const searchInput = document.getElementById("global-search");
    const searchDropdown = document.getElementById("search-results");

    // Reader DOM
    const breadcrumbEl = document.getElementById("reader-breadcrumb");
    const badgesEl = document.getElementById("reader-badges");
    const labBannerEl = document.getElementById("chapter-lab-banner");
    const labBannerTitleEl = document.getElementById("lab-banner-title");
    const labBannerDescEl = document.getElementById("lab-banner-desc");
    const btnChapterOpenLab = document.getElementById("btn-chapter-open-lab");
    const btnFooterLab = document.getElementById("btn-footer-lab");
    const articleEl = document.getElementById("chapter-article");
    const btnMarkMastered = document.getElementById("btn-mark-mastered");
    const masteryBtnLabel = document.getElementById("mastery-btn-label");
    const btnPrev = document.getElementById("btn-prev-chapter");
    const btnNext = document.getElementById("btn-next-chapter");
    const prevTitleEl = document.getElementById("prev-chapter-title");
    const nextTitleEl = document.getElementById("next-chapter-title");

    // Labs DOM
    const labSelectorBar = document.getElementById("lab-selector-bar");
    const labWorkspace = document.getElementById("lab-workspace");
    const btnLabBack = document.getElementById("btn-lab-back-chapter");

    // Comfort controls
    function applyComfort() {
      htmlEl.setAttribute("data-theme", prefs.theme);
      htmlEl.style.setProperty("--reader-font-size", prefs.fontSize + "px");
      bodyEl.classList.toggle("zen-mode", !!prefs.zenMode);

      document.querySelectorAll(".theme-btn").forEach(function (btn) {
        btn.classList.toggle("active", btn.getAttribute("data-theme-choice") === prefs.theme);
      });
      const zenBtn = document.getElementById("btn-zen");
      zenBtn.classList.toggle("active", !!prefs.zenMode);
      zenBtn.setAttribute("aria-pressed", String(!!prefs.zenMode));
    }

    function persist() {
      prefs.completed = Array.from(completedSet);
      prefs.openVolumes = Array.from(openVolumesSet);
      prefs.lastChapter = currentChapterNum;
      savePrefs(prefs);
    }

    function updateProgressUI() {
      const total = meta.expectedChapters || 18;
      const done = completedSet.size;
      const pct = Math.round((done / total) * 100);
      progressTextEl.textContent = done + " / " + total;
      progressFillEl.style.width = pct + "%";
      progressAriaEl.setAttribute("aria-valuenow", String(done));

      if (done === 0) {
        progressHintEl.textContent = "Take it one chapter at a time — no rush!";
      } else if (done < 6) {
        progressHintEl.textContent = "Awesome start, Ryan! (" + pct + "% mastered)";
      } else if (done < 12) {
        progressHintEl.textContent = "Momentum building — you're into modern physics! (" + pct + "%)";
      } else if (done < total) {
        progressHintEl.textContent = "Almost at the frontier of physics! (" + pct + "%)";
      } else {
        progressHintEl.textContent = "All 18 chapters mastered! True theoretical physicist!";
      }
    }

    function renderSidebar() {
      const volumes = meta.volumes || [];
      let html = "";
      volumes.forEach(function (vol) {
        const isOpen = openVolumesSet.has(vol.index);
        html += '<div class="volume-group' + (isOpen ? " open" : "") + '" data-vol="' + vol.index + '">';
        html +=
          '<button type="button" class="volume-toggle" data-vol-toggle="' + vol.index + '">' +
          '<span class="volume-toggle-left">' +
          '<span class="volume-kicker">Volume ' + vol.roman + "</span>" +
          '<span class="volume-name">' + escapeHtml(vol.title) + "</span>" +
          "</span>" +
          '<span class="volume-chevron" aria-hidden="true">&#9654;</span>' +
          "</button>";
        html += '<div class="volume-chapters">';

        vol.chapters.forEach(function (num) {
          const ch = chapterByNum.get(num);
          const isActive = currentView === "reader" && currentChapterNum === num;
          const isDone = completedSet.has(num);
          const numStr = String(num).padStart(2, "0");
          const title = ch ? ch.title : "Chapter " + numStr + " (Coming Soon)";
          const hasLab = ch && ch.labId;

          html +=
            '<div class="chapter-nav-row' + (isActive ? " active" : "") + (!ch ? " pending" : "") + '">' +
            '<button type="button" class="chapter-check-btn' + (isDone ? " checked" : "") + '" data-toggle-done="' + num + '" aria-label="Mark chapter ' + numStr + ' mastered" title="Toggle mastered">' +
            "&#10003;</button>" +
            '<button type="button" class="chapter-link-btn" data-open-chapter="' + num + '">' +
            '<span class="chapter-num-pill">' + numStr + "</span>" +
            '<span class="chapter-title-text">' + escapeHtml(title) + "</span>" +
            (hasLab ? '<span class="chapter-lab-dot" title="Interactive Physics Lab">&#9883;</span>' : "") +
            "</button>" +
            "</div>";
        });

        html += "</div></div>";
      });

      volumeNavEl.innerHTML = html;

      volumeNavEl.querySelectorAll("[data-vol-toggle]").forEach(function (btn) {
        btn.addEventListener("click", function () {
          const vIdx = parseInt(btn.getAttribute("data-vol-toggle"), 10);
          if (openVolumesSet.has(vIdx)) openVolumesSet.delete(vIdx);
          else openVolumesSet.add(vIdx);
          persist();
          const group = btn.closest(".volume-group");
          if (group) group.classList.toggle("open", openVolumesSet.has(vIdx));
        });
      });

      volumeNavEl.querySelectorAll("[data-open-chapter]").forEach(function (btn) {
        btn.addEventListener("click", function () {
          const num = parseInt(btn.getAttribute("data-open-chapter"), 10);
          openChapter(num);
          closeMobileSidebar();
        });
      });

      volumeNavEl.querySelectorAll("[data-toggle-done]").forEach(function (btn) {
        btn.addEventListener("click", function (ev) {
          ev.stopPropagation();
          const num = parseInt(btn.getAttribute("data-toggle-done"), 10);
          toggleMastered(num);
        });
      });
    }

    function toggleMastered(num) {
      if (completedSet.has(num)) completedSet.delete(num);
      else completedSet.add(num);
      persist();
      updateProgressUI();
      renderSidebar();
      if (currentView === "reader" && currentChapterNum === num) {
        updateMasteryButton(num);
      }
      if (currentView === "home") {
        renderHomeView();
      }
    }

    function updateMasteryButton(num) {
      const done = completedSet.has(num);
      btnMarkMastered.classList.toggle("mastered", done);
      btnMarkMastered.setAttribute("aria-pressed", String(done));
      masteryBtnLabel.textContent = done ? "Chapter Mastered!" : "Mark Chapter Mastered";

      const ch = chapterByNum.get(num);
      if (ch) {
        badgesEl.innerHTML =
          '<span class="meta-pill">~' + ch.readMinutes + " min read</span>" +
          '<span class="meta-pill">' + ch.wordCount.toLocaleString() + " words</span>" +
          (done ? '<span class="meta-pill mastered">&#10003; Mastered</span>' : "");
      }
    }

    function switchView(viewName) {
      if (currentView === "labs" && viewName !== "labs" && global.PhysicsLabs) {
        global.PhysicsLabs.stopActive();
      }
      currentView = viewName;

      viewHome.classList.toggle("hidden", viewName !== "home");
      viewReader.classList.toggle("hidden", viewName !== "reader");
      viewLabs.classList.toggle("hidden", viewName !== "labs");

      tabButtons.forEach(function (btn) {
        btn.classList.toggle("active", btn.getAttribute("data-view") === viewName);
      });

      if (viewName !== "reader") {
        readProgressFillEl.style.width = "0%";
      }

      if (viewName === "home") {
        renderHomeView();
      } else if (viewName === "labs") {
        renderLabSelector();
        mountActiveLab(currentLabId);
      }
      renderSidebar();
      global.scrollTo({ top: 0, behavior: "instant" });
    }

    function openChapter(num) {
      const ch = chapterByNum.get(num);
      currentChapterNum = num;
      persist();
      switchView("reader");

      if (!ch) {
        breadcrumbEl.textContent = "Chapter " + String(num).padStart(2, "0");
        badgesEl.innerHTML = "";
        labBannerEl.classList.add("hidden");
        btnFooterLab.classList.add("hidden");
        articleEl.innerHTML =
          '<div class="empty-state">' +
          "<h2>Chapter " + String(num).padStart(2, "0") + " is not bundled yet</h2>" +
          "<p>Once the chapter file is placed in <code>chapters/</code>, run <code>python build_reader.py</code> and refresh this page.</p>" +
          "</div>";
        updatePager(num);
        return;
      }

      // Ensure its volume is open in the sidebar
      openVolumesSet.add(ch.volumeIndex);
      persist();
      renderSidebar();

      breadcrumbEl.textContent = "Volume " + ch.volumeRoman + ": " + ch.volumeTitle + "  ›  Chapter " + ch.numStr;
      updateMasteryButton(num);

      // Show or hide matching Interactive Lab banner
      if (ch.labId) {
        labBannerEl.classList.remove("hidden");
        labBannerTitleEl.textContent = "Try the Interactive Lab: " + ch.labTitle;
        labBannerDescEl.textContent = ch.labTeaser || "Launch the interactive simulation for this chapter.";
        btnChapterOpenLab.onclick = function () { openLab(ch.labId); };
        btnFooterLab.classList.remove("hidden");
        btnFooterLab.textContent = "⚛ Open " + ch.labTitle;
        btnFooterLab.onclick = function () { openLab(ch.labId); };
      } else {
        labBannerEl.classList.add("hidden");
        btnFooterLab.classList.add("hidden");
      }

      // Render Markdown + Math + Diagrams
      articleEl.innerHTML = renderMarkdown(ch.markdown);

      // Wire internal chapter jump links inside rendered article
      articleEl.querySelectorAll("[data-jump-chapter]").forEach(function (link) {
        link.addEventListener("click", function (ev) {
          ev.preventDefault();
          const targetNum = parseInt(link.getAttribute("data-jump-chapter"), 10);
          openChapter(targetNum);
        });
      });

      updatePager(num);
      updateScrollProgress();
    }

    function updatePager(num) {
      const prevCh = chapterByNum.get(num - 1);
      const nextCh = chapterByNum.get(num + 1);

      if (prevCh) {
        btnPrev.disabled = false;
        prevTitleEl.textContent = "Ch " + prevCh.numStr + ": " + prevCh.title;
        btnPrev.onclick = function () { openChapter(prevCh.num); };
      } else {
        btnPrev.disabled = true;
        prevTitleEl.textContent = "Start of Book";
        btnPrev.onclick = null;
      }

      if (nextCh) {
        btnNext.disabled = false;
        nextTitleEl.textContent = "Ch " + nextCh.numStr + ": " + nextCh.title;
        btnNext.onclick = function () { openChapter(nextCh.num); };
      } else {
        btnNext.disabled = true;
        nextTitleEl.textContent = "End of Book";
        btnNext.onclick = null;
      }
    }

    function renderHomeView() {
      const statsEl = document.getElementById("home-stats");
      const volsGrid = document.getElementById("home-volumes-grid");
      const labsGrid = document.getElementById("home-labs-grid");
      const continueBtn = document.getElementById("btn-continue-reading");

      const currentCh = chapterByNum.get(currentChapterNum);
      continueBtn.textContent = currentCh
        ? "Continue Ch " + currentCh.numStr + ": " + currentCh.title + " →"
        : "Start Reading →";

      const totalMinutes = chapters.reduce(function (acc, c) { return acc + (c.readMinutes || 0); }, 0);
      statsEl.innerHTML =
        '<div class="stat-tile"><div class="stat-value">' + chapters.length + " / " + (meta.expectedChapters || 18) + '</div><div class="stat-label">Chapters Bundled</div></div>' +
        '<div class="stat-tile"><div class="stat-value">' + completedSet.size + " / " + (meta.expectedChapters || 18) + '</div><div class="stat-label">Chapters Mastered</div></div>' +
        '<div class="stat-tile"><div class="stat-value">6</div><div class="stat-label">Interactive Physics Labs</div></div>' +
        '<div class="stat-tile"><div class="stat-value">' + (totalMinutes > 60 ? (totalMinutes / 60).toFixed(1) + " hrs" : totalMinutes + " min") + '</div><div class="stat-label">Estimated Study Time</div></div>';

      let volHtml = "";
      (meta.volumes || []).forEach(function (vol) {
        volHtml += '<div class="volume-card">';
        volHtml += '<div class="volume-card-kicker">Volume ' + vol.roman + "</div>";
        volHtml += "<h3>" + escapeHtml(vol.title) + "</h3>";
        volHtml += '<p class="volume-card-sub">' + escapeHtml(vol.subtitle || "") + "</p>";
        volHtml += '<div class="volume-card-list">';
        vol.chapters.forEach(function (num) {
          const ch = chapterByNum.get(num);
          const done = completedSet.has(num);
          const numStr = String(num).padStart(2, "0");
          volHtml +=
            '<button type="button" class="volume-card-ch-btn' + (done ? " done" : "") + '" data-home-ch="' + num + '">' +
            "<span><strong>" + numStr + "</strong> &nbsp;" + escapeHtml(ch ? ch.title : "Coming soon") + "</span>" +
            "<span>" + (done ? "&#10003;" : ch && ch.labId ? "&#9883;" : "&rarr;") + "</span>" +
            "</button>";
        });
        volHtml += "</div></div>";
      });
      volsGrid.innerHTML = volHtml;
      volsGrid.querySelectorAll("[data-home-ch]").forEach(function (btn) {
        btn.addEventListener("click", function () {
          openChapter(parseInt(btn.getAttribute("data-home-ch"), 10));
        });
      });

      const catalog = global.PhysicsLabs ? global.PhysicsLabs.catalog : [];
      labsGrid.innerHTML = catalog.map(function (lab) {
        return (
          '<button type="button" class="home-lab-card" data-home-lab="' + lab.id + '">' +
          "<div>" +
          '<span class="home-lab-tag">' + escapeHtml(lab.chapterLabel) + "</span>" +
          "<h3>" + escapeHtml(lab.title) + "</h3>" +
          "<p>" + escapeHtml(lab.description) + "</p>" +
          "</div>" +
          '<span class="home-lab-cta">Launch Interactive Lab &rarr;</span>' +
          "</button>"
        );
      }).join("");
      labsGrid.querySelectorAll("[data-home-lab]").forEach(function (btn) {
        btn.addEventListener("click", function () {
          openLab(btn.getAttribute("data-home-lab"));
        });
      });
    }

    function renderLabSelector() {
      const catalog = global.PhysicsLabs ? global.PhysicsLabs.catalog : [];
      labSelectorBar.innerHTML = catalog.map(function (lab) {
        const active = lab.id === currentLabId ? " active" : "";
        return (
          '<button type="button" class="lab-pill' + active + '" role="tab" aria-selected="' + (lab.id === currentLabId) + '" data-lab-id="' + lab.id + '">' +
          '<span class="lab-pill-ch">' + escapeHtml(lab.chapterLabel) + "</span>" +
          "<span>" + escapeHtml(lab.shortTitle) + "</span>" +
          "</button>"
        );
      }).join("");

      labSelectorBar.querySelectorAll("[data-lab-id]").forEach(function (btn) {
        btn.addEventListener("click", function () {
          openLab(btn.getAttribute("data-lab-id"));
        });
      });
    }

    function mountActiveLab(labId) {
      if (!global.PhysicsLabs) return;
      const metaLab = global.PhysicsLabs.mount(labId, labWorkspace);
      currentLabId = metaLab.id;
      const targetCh = chapterByNum.get(metaLab.chapterNum) ? metaLab.chapterNum : currentChapterNum;
      btnLabBack.textContent = "← Back to Chapter " + String(targetCh).padStart(2, "0");
      btnLabBack.onclick = function () { openChapter(targetCh); };
    }

    function openLab(labId) {
      currentLabId = labId;
      switchView("labs");
      closeMobileSidebar();
    }

    /* Search across all chapters */
    function runSearch(query) {
      const q = query.trim().toLowerCase();
      if (q.length < 2) {
        searchDropdown.classList.add("hidden");
        searchDropdown.innerHTML = "";
        return;
      }

      const matches = [];
      chapters.forEach(function (ch) {
        const titleHit = ch.fullTitle.toLowerCase().indexOf(q);
        const bodyLower = ch.markdown.toLowerCase();
        const bodyHit = bodyLower.indexOf(q);
        if (titleHit !== -1 || bodyHit !== -1) {
          let snippet = ch.summary || "";
          if (bodyHit !== -1) {
            const start = Math.max(0, bodyHit - 55);
            const end = Math.min(ch.markdown.length, bodyHit + q.length + 85);
            snippet = ch.markdown.slice(start, end).replace(/\s+/g, " ").replace(/[#*`>]/g, "");
            if (start > 0) snippet = "..." + snippet;
            if (end < ch.markdown.length) snippet += "...";
          }
          matches.push({ ch: ch, score: titleHit !== -1 ? 2 : 1, snippet: snippet });
        }
      });

      matches.sort(function (a, b) { return b.score - a.score || a.ch.num - b.ch.num; });

      if (matches.length === 0) {
        searchDropdown.innerHTML = '<div class="search-empty">No matches for "' + escapeHtml(query) + '". Try terms like gravity, entropy, quark, or photon!</div>';
      } else {
        const safeRegex = new RegExp("(" + query.trim().replace(/[.*+?^${}()|[\]\\]/g, "\\$&") + ")", "gi");
        searchDropdown.innerHTML = matches.slice(0, 8).map(function (m) {
          const highlighted = escapeHtml(m.snippet).replace(safeRegex, "<mark>$1</mark>");
          return (
            '<button type="button" class="search-item" data-search-ch="' + m.ch.num + '">' +
            '<div class="search-item-title"><span class="search-item-badge">Ch ' + m.ch.numStr + "</span> " + escapeHtml(m.ch.title) + "</div>" +
            '<div class="search-item-snippet">' + highlighted + "</div>" +
            "</button>"
          );
        }).join("");

        searchDropdown.querySelectorAll("[data-search-ch]").forEach(function (item) {
          item.addEventListener("click", function () {
            const num = parseInt(item.getAttribute("data-search-ch"), 10);
            searchDropdown.classList.add("hidden");
            searchInput.value = "";
            openChapter(num);
          });
        });
      }
      searchDropdown.classList.remove("hidden");
    }

    function openMobileSidebar() {
      bodyEl.classList.add("sidebar-open");
      sidebarBackdrop.classList.remove("hidden");
    }

    function closeMobileSidebar() {
      bodyEl.classList.remove("sidebar-open");
      sidebarBackdrop.classList.add("hidden");
    }

    function updateScrollProgress() {
      if (currentView !== "reader") {
        readProgressFillEl.style.width = "0%";
        return;
      }
      const scrollTop = global.scrollY || htmlEl.scrollTop;
      const scrollH = htmlEl.scrollHeight - global.innerHeight;
      const pct = scrollH > 0 ? Math.min(100, Math.max(0, (scrollTop / scrollH) * 100)) : 0;
      readProgressFillEl.style.width = pct.toFixed(1) + "%";
    }

    /* Event Wiring */
    document.getElementById("btn-sidebar-toggle").addEventListener("click", function () {
      if (bodyEl.classList.contains("sidebar-open")) closeMobileSidebar();
      else openMobileSidebar();
    });
    sidebarBackdrop.addEventListener("click", closeMobileSidebar);

    document.getElementById("btn-brand-home").addEventListener("click", function () { switchView("home"); });
    document.getElementById("btn-sidebar-labs").addEventListener("click", function () { openLab(currentLabId); });
    document.getElementById("btn-continue-reading").addEventListener("click", function () { openChapter(currentChapterNum); });
    document.getElementById("btn-home-labs").addEventListener("click", function () { openLab(currentLabId); });

    tabButtons.forEach(function (btn) {
      btn.addEventListener("click", function () {
        const target = btn.getAttribute("data-view");
        if (target === "reader") openChapter(currentChapterNum);
        else switchView(target);
      });
    });

    document.querySelectorAll(".theme-btn").forEach(function (btn) {
      btn.addEventListener("click", function () {
        prefs.theme = btn.getAttribute("data-theme-choice");
        applyComfort();
        persist();
      });
    });

    document.getElementById("btn-font-dec").addEventListener("click", function () {
      prefs.fontSize = Math.max(14, prefs.fontSize - 1);
      applyComfort();
      persist();
    });

    document.getElementById("btn-font-inc").addEventListener("click", function () {
      prefs.fontSize = Math.min(23, prefs.fontSize + 1);
      applyComfort();
      persist();
    });

    document.getElementById("btn-zen").addEventListener("click", function () {
      prefs.zenMode = !prefs.zenMode;
      applyComfort();
      persist();
    });

    btnMarkMastered.addEventListener("click", function () {
      toggleMastered(currentChapterNum);
    });

    searchInput.addEventListener("input", function () {
      runSearch(searchInput.value);
    });

    document.addEventListener("click", function (ev) {
      if (!ev.target.closest(".search-box")) {
        searchDropdown.classList.add("hidden");
      }
    });

    document.addEventListener("keydown", function (ev) {
      if (ev.key === "Escape") {
        searchDropdown.classList.add("hidden");
        closeMobileSidebar();
      } else if (currentView === "reader" && ev.altKey && ev.key === "ArrowLeft" && chapterByNum.has(currentChapterNum - 1)) {
        openChapter(currentChapterNum - 1);
      } else if (currentView === "reader" && ev.altKey && ev.key === "ArrowRight" && chapterByNum.has(currentChapterNum + 1)) {
        openChapter(currentChapterNum + 1);
      }
    });

    global.addEventListener("scroll", updateScrollProgress, { passive: true });

    /* Initial Boot */
    applyComfort();
    updateProgressUI();
    renderSidebar();
    if (chapters.length > 0) {
      openChapter(currentChapterNum);
    } else {
      switchView("home");
    }
  }

  // Export testable rendering primitives cleanly
  global.PhysicsReaderEngine = {
    renderLatex: renderLatex,
    renderMarkdown: renderMarkdown,
    renderMermaidOffline: renderMermaidOffline,
  };

  if (typeof document !== "undefined") {
    if (document.readyState === "loading") {
      document.addEventListener("DOMContentLoaded", initApp);
    } else {
      initApp();
    }
  }
})(typeof window !== "undefined" ? window : globalThis);
