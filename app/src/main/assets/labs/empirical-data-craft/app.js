/* ==========================================================================
   Empirical Data Craft - Ryan's Lab Notebook  |  app.js
   Offline chapter reader + router + Markdown/TeX/Mermaid renderer + quiz.
   No dependencies, no network requests: works straight from file://
   ========================================================================== */
(function () {
  'use strict';

  /* ------------------------------------------------------------------ *
   * 1. Small utilities
   * ------------------------------------------------------------------ */
  function $(sel, root) { return (root || document).querySelector(sel); }
  function $$(sel, root) { return Array.prototype.slice.call((root || document).querySelectorAll(sel)); }
  function esc(s) {
    return String(s == null ? '' : s)
      .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;').replace(/'/g, '&#39;');
  }
  function slugify(text) {
    return String(text || '').trim().toLowerCase().replace(/<[^>]+>/g, '')
      .replace(/[^\p{L}\p{N}\s_-]/gu, '').replace(/\s/g, '-');
  }
  function stripTags(html) {
    var d = document.createElement('div');
    d.innerHTML = html;
    return (d.textContent || '').replace(/\s+/g, ' ').trim();
  }

  var store = {
    get: function (k, fallback) {
      try { var v = window.localStorage.getItem(k); return v == null ? fallback : JSON.parse(v); }
      catch (e) { return fallback; }
    },
    set: function (k, v) {
      try { window.localStorage.setItem(k, JSON.stringify(v)); return true; } catch (e) { return false; }
    }
  };

  /* ------------------------------------------------------------------ *
   * 2. Course data (from chapters-data.js) merged with a fallback map
   * ------------------------------------------------------------------ */
  var PARTS = {
    1: 'Part I: Turning Reality Into Numbers',
    2: 'Part II: Designing Fair Tests',
    3: 'Part III: Data Craft \u2014 Wrangling & Exploring Honestly',
    4: 'Part IV: From Data to Trustworthy Knowledge'
  };
  var FALLBACK = [
    { id: 'start', path: '00-START-HERE.md', group: 'overview', short: 'Course Overview', title: 'Start Here: Your Empirical Data Craft Roadmap' },
    { id: 'unit-01', path: 'units/unit-01-questions-and-operationalization.md', group: 'unit', unit: 1, partNumber: 1, short: 'Sharp Questions & Operationalization', title: 'Unit 1: Asking Sharp Empirical Questions & Operationalization' },
    { id: 'unit-02', path: 'units/unit-02-measurement-error-and-uncertainty.md', group: 'unit', unit: 2, partNumber: 1, short: 'Measurement, Error & Uncertainty', title: 'Unit 2: Measurement Craft, Error, Calibration & Uncertainty' },
    { id: 'unit-03', path: 'units/unit-03-experimental-design-core.md', group: 'unit', unit: 3, partNumber: 2, short: 'Designing Clean Experiments', title: 'Unit 3: Designing Clean Experiments \u2014 Controls, Randomization & Blinding' },
    { id: 'unit-04', path: 'units/unit-04-sampling-field-and-ethics.md', group: 'unit', unit: 4, partNumber: 2, short: 'Sampling, Field Reality & Ethics', title: 'Unit 4: Sampling, Field Reality, Quasi-Experiments & Ethics' },
    { id: 'unit-05', path: 'units/unit-05-data-hygiene-and-tidy-craft.md', group: 'unit', unit: 5, partNumber: 3, short: 'Data Hygiene & Tidy Craft', title: 'Unit 5: Data Architecture, Provenance, Tidy Data & Hygiene' },
    { id: 'unit-06', path: 'units/unit-06-eda-and-honest-visualization.md', group: 'unit', unit: 6, partNumber: 3, short: 'EDA & Honest Visualization', title: 'Unit 6: Exploratory Data Analysis (EDA) & Honest Visualization' },
    { id: 'unit-07', path: 'units/unit-07-inference-pitfalls-and-stress-testing.md', group: 'unit', unit: 7, partNumber: 4, short: 'Inference Pitfalls & Stress-Testing', title: 'Unit 7: Statistical Inference in Practice, Pitfalls & Stress-Testing' },
    { id: 'unit-08', path: 'units/unit-08-reproducibility-and-scientific-craft.md', group: 'unit', unit: 8, partNumber: 4, short: 'Reproducibility & Scientific Craft', title: 'Unit 8: Reproducibility, Lab Notebooks, Replication & Scientific Craft' },
    { id: 'glossary', path: 'reference/glossary-and-cheat-sheet.md', group: 'reference', short: 'Glossary & Cheat Sheets', title: 'Glossary & Cheat Sheets', icon: '\uD83D\uDCD6' },
    { id: 'experiments', path: 'reference/hands-on-experiments.md', group: 'reference', short: 'Hands-On Experiments', title: "Ryan's Home & School Empirical Lab Kit", icon: '\uD83E\uDDEA' },
    { id: 'workbook', path: 'reference/mastery-workbook-and-solutions.md', group: 'reference', short: 'Mastery Workbook', title: 'Mastery Workbook & Solutions', icon: '\u270D\uFE0F' }
  ];
  var LAB_FALLBACK = [
    { id: 1, short: 'Dartboard of Truth', icon: '\uD83C\uDFAF', units: [2] },
    { id: 2, short: 'Confounder Buster', icon: '\uD83C\uDF31', units: [3, 4] },
    { id: 3, short: 'P-Hacking Casino', icon: '\uD83C\uDFB0', units: [7] },
    { id: 4, short: 'Chart Lie Detector', icon: '\uD83D\uDD75\uFE0F', units: [5, 6] },
    { id: 5, short: 'Replication Simulator', icon: '\uD83D\uDDC4\uFE0F', units: [4, 8] }
  ];

  var RAW = window.COURSE_DATA;
  var HAS_DATA = !!(RAW && Array.isArray(RAW.docs));
  var DOCS = [];
  var DOC_BY_ID = {};
  (function initDocs() {
    var src = HAS_DATA ? RAW.docs : [];
    var byId = {};
    src.forEach(function (d) { if (d && d.id) byId[d.id] = d; });
    FALLBACK.forEach(function (f) {
      var d = byId[f.id];
      var merged = {};
      Object.keys(f).forEach(function (k) { merged[k] = f[k]; });
      if (d) {
        Object.keys(d).forEach(function (k) { if (d[k] != null) merged[k] = d[k]; });
        delete byId[f.id];
      } else {
        merged.missing = true;
        merged.markdown = '# ' + f.title + '\n\n> [!NOTE]\n> This chapter has not been bundled yet. Run `python interactive/build_bundle.py` in the course folder, then refresh this page.\n';
      }
      if (merged.partNumber && !merged.part) merged.part = PARTS[merged.partNumber];
      DOCS.push(merged);
    });
    src.forEach(function (d) { if (d && byId[d.id]) { d.group = d.group || 'reference'; DOCS.push(d); } });
    DOCS.forEach(function (d) { DOC_BY_ID[d.id] = d; });
  })();
  function labList() { return (window.Labs && Array.isArray(window.Labs.list)) ? window.Labs.list : LAB_FALLBACK; }
  function unitDocId(u) { return 'unit-0' + u; }
  function shortTitle(doc) { return String(doc.title || doc.short || '').replace(/^Unit\s*\d+\s*[:.\-\u2013\u2014]\s*/i, ''); }

  /* ------------------------------------------------------------------ *
   * 3. TeX-lite: crisp offline math typography (no KaTeX needed)
   * ------------------------------------------------------------------ */
  var TeX = (function () {
    var GREEK = { alpha: '\u03B1', beta: '\u03B2', gamma: '\u03B3', delta: '\u03B4', epsilon: '\u03F5', varepsilon: '\u03B5', zeta: '\u03B6', eta: '\u03B7', theta: '\u03B8', vartheta: '\u03D1', iota: '\u03B9', kappa: '\u03BA', lambda: '\u03BB', mu: '\u03BC', nu: '\u03BD', xi: '\u03BE', pi: '\u03C0', varpi: '\u03D6', rho: '\u03C1', varrho: '\u03F1', sigma: '\u03C3', varsigma: '\u03C2', tau: '\u03C4', upsilon: '\u03C5', phi: '\u03D5', varphi: '\u03C6', chi: '\u03C7', psi: '\u03C8', omega: '\u03C9' };
    var GREEK_UP = { Gamma: '\u0393', Delta: '\u0394', Theta: '\u0398', Lambda: '\u039B', Xi: '\u039E', Pi: '\u03A0', Sigma: '\u03A3', Upsilon: '\u03A5', Phi: '\u03A6', Psi: '\u03A8', Omega: '\u03A9' };
    var REL = { le: '\u2264', leq: '\u2264', ge: '\u2265', geq: '\u2265', ne: '\u2260', neq: '\u2260', approx: '\u2248', sim: '\u223C', simeq: '\u2243', cong: '\u2245', equiv: '\u2261', propto: '\u221D', ll: '\u226A', gg: '\u226B', to: '\u2192', rightarrow: '\u2192', leftarrow: '\u2190', gets: '\u2190', Rightarrow: '\u21D2', Leftarrow: '\u21D0', Leftrightarrow: '\u21D4', leftrightarrow: '\u2194', longrightarrow: '\u27F6', Longrightarrow: '\u27F9', implies: '\u27F9', iff: '\u27FA', mapsto: '\u21A6', 'in': '\u2208', notin: '\u2209', ni: '\u220B', subset: '\u2282', subseteq: '\u2286', supset: '\u2283', supseteq: '\u2287', mid: '\u2223', parallel: '\u2225', perp: '\u22A5', uparrow: '\u2191', downarrow: '\u2193', coloneqq: '\u2254', lesssim: '\u2272', gtrsim: '\u2273', nearrow: '\u2197', searrow: '\u2198', leqslant: '\u2A7D', geqslant: '\u2A7E' };
    var BIN = { pm: '\u00B1', mp: '\u2213', times: '\u00D7', cdot: '\u22C5', div: '\u00F7', ast: '\u2217', star: '\u22C6', circ: '\u2218', bullet: '\u2022', cup: '\u222A', cap: '\u2229', setminus: '\u2216', land: '\u2227', lor: '\u2228', wedge: '\u2227', vee: '\u2228', oplus: '\u2295', otimes: '\u2297' };
    var ORD = { infty: '\u221E', partial: '\u2202', nabla: '\u2207', forall: '\u2200', exists: '\u2203', emptyset: '\u2205', varnothing: '\u2205', neg: '\u00AC', lnot: '\u00AC', ldots: '\u2026', cdots: '\u22EF', dots: '\u2026', dotsc: '\u2026', dotsb: '\u22EF', vdots: '\u22EE', ddots: '\u22F1', prime: '\u2032', degree: '\u00B0', checkmark: '\u2713', angle: '\u2220', triangle: '\u25B3', square: '\u25A1', hbar: '\u210F', ell: '\u2113', Re: '\u211C', Im: '\u2111', aleph: '\u2135', langle: '\u27E8', rangle: '\u27E9', lvert: '|', rvert: '|', vert: '|', Vert: '\u2016', lVert: '\u2016', rVert: '\u2016', lfloor: '\u230A', rfloor: '\u230B', lceil: '\u2308', rceil: '\u2309', lbrace: '{', rbrace: '}', backslash: '\\', dagger: '\u2020', S: '\u00A7', copyright: '\u00A9', textdegree: '\u00B0', bigstar: '\u2605', top: '\u22A4', bot: '\u22A5', therefore: '\u2234', because: '\u2235', surd: '\u221A', textasciitilde: '~' };
    var BIGOP = { sum: '\u2211', prod: '\u220F', coprod: '\u2210', 'int': '\u222B', iint: '\u222C', oint: '\u222E', bigcup: '\u22C3', bigcap: '\u22C2', bigoplus: '\u2A01', bigotimes: '\u2A02' };
    var FUNCS = 'log ln lg exp sin cos tan cot sec csc arcsin arccos arctan sinh cosh tanh max min sup inf lim liminf limsup arg det dim gcd deg hom ker Pr var Var Cov cov corr Corr argmax argmin sgn SE SD'.split(' ');
    var LITERAL = { '%': '%', '$': '$', '&': '&amp;', '#': '#', '_': '_', '{': '{', '}': '}', '|': '\u2016' };
    var SPACES = { ',': '0.17em', ':': '0.22em', '>': '0.22em', ';': '0.28em', ' ': '0.25em', quad: '1em', qquad: '2em', enspace: '0.5em', thinspace: '0.17em', medspace: '0.22em', thickspace: '0.28em', '!': '0' };
    var ACCENTS = { hat: '\u02C6', widehat: '\u02C6', tilde: '\u02DC', widetilde: '\u02DC', vec: '\u2192', overrightarrow: '\u2192', dot: '\u02D9', ddot: '\u00A8', check: '\u02C7', acute: '\u02CA', grave: '\u02CB', breve: '\u02D8', mathring: '\u02DA' };
    var BB = { R: '\u211D', N: '\u2115', Z: '\u2124', Q: '\u211A', C: '\u2102', P: '\u2119', E: '\uD835\uDD3C', '1': '\uD835\uDFD9' };
    var DELIMS = { '(': '(', ')': ')', '[': '[', ']': ']', '|': '|', '/': '/', '<': '\u27E8', '>': '\u27E9', '.': '' };

    function P(src) { this.s = src; this.i = 0; }
    P.prototype.peek = function () { return this.s.charAt(this.i); };
    P.prototype.eof = function () { return this.i >= this.s.length; };
    P.prototype.ws = function () { while (this.i < this.s.length && /\s/.test(this.s.charAt(this.i))) this.i++; };
    P.prototype.cmdName = function () {
      this.i++; // skip the backslash
      var st = this.i;
      if (/[a-zA-Z]/.test(this.s.charAt(this.i))) {
        while (this.i < this.s.length && /[a-zA-Z]/.test(this.s.charAt(this.i))) this.i++;
        var nm = this.s.slice(st, this.i);
        if (this.s.charAt(this.i) === '*') this.i++;
        return nm;
      }
      if (this.i < this.s.length) { this.i++; return this.s.charAt(this.i - 1); }
      return '';
    };
    P.prototype.rawGroup = function () {
      this.ws();
      var c = this.peek();
      if (c === '{') {
        var depth = 0, st = this.i + 1;
        for (; this.i < this.s.length; this.i++) {
          var ch = this.s.charAt(this.i);
          if (ch === '\\') { this.i++; continue; }
          if (ch === '{') depth++;
          else if (ch === '}') { depth--; if (depth === 0) { this.i++; return this.s.slice(st, this.i - 1); } }
        }
        return this.s.slice(st);
      }
      if (c === '\\') { var st2 = this.i; this.cmdName(); return this.s.slice(st2, this.i); }
      this.i++;
      return c;
    };
    P.prototype.optArg = function () {
      this.ws();
      if (this.peek() !== '[') return null;
      var depth = 0, st = this.i + 1;
      for (; this.i < this.s.length; this.i++) {
        var c = this.s.charAt(this.i);
        if (c === '[') depth++;
        else if (c === ']') { depth--; if (depth === 0) { this.i++; return this.s.slice(st, this.i - 1); } }
      }
      return this.s.slice(st);
    };
    P.prototype.arg = function () { return sub(this.rawGroup()); };
    P.prototype.delim = function () {
      this.ws();
      var c = this.peek();
      if (c === '\\') {
        var nm = this.cmdName();
        if (nm === '{' || nm === 'lbrace') return '{';
        if (nm === '}' || nm === 'rbrace') return '}';
        if (nm === '|') return '\u2016';
        return ORD[nm] || REL[nm] || '';
      }
      this.i++;
      return Object.prototype.hasOwnProperty.call(DELIMS, c) ? DELIMS[c] : esc(c);
    };
    P.prototype.expr = function () {
      var atoms = [];
      var guard = 0;
      while (!this.eof() && guard++ < 20000) {
        var c = this.peek();
        if (/\s/.test(c)) { this.i++; continue; }
        if (c === '}') { this.i++; continue; }
        if (c === '^' || c === '_') { this.i++; this.scripts(atoms, c); continue; }
        if (c === "'") {
          var pr = '';
          while (this.peek() === "'") { this.i++; pr += '\u2032'; }
          if (atoms.length) atoms[atoms.length - 1].h += pr; else atoms.push({ h: pr, t: 'ord' });
          continue;
        }
        var a = this.atom();
        if (a) atoms.push(a);
      }
      return join(atoms);
    };
    P.prototype.scriptArg = function () {
      this.ws();
      var c = this.peek();
      if (c === '{') return sub(this.rawGroup());
      if (/[0-9]/.test(c)) { this.i++; return '<span class="m-num">' + c + '</span>'; }
      var a = this.atom();
      return a ? a.h : '';
    };
    P.prototype.scripts = function (atoms, first) {
      var base = atoms.length ? atoms.pop() : { h: '', t: 'ord' };
      var sup = null, sb = null;
      var v = this.scriptArg();
      if (first === '^') sup = v; else sb = v;
      this.ws();
      var nx = this.peek();
      if ((nx === '^' && sup === null) || (nx === '_' && sb === null)) {
        this.i++;
        var v2 = this.scriptArg();
        if (nx === '^') sup = v2; else sb = v2;
      }
      var h = base.h;
      if (sup !== null && sb !== null) h += '<span class="m-ss"><span>' + sup + '</span><span>' + sb + '</span></span>';
      else if (sup !== null) h += '<span class="m-sup1">' + sup + '</span>';
      else h += '<span class="m-sub1">' + sb + '</span>';
      atoms.push({ h: h, t: base.t === 'op' ? 'op' : 'ord' });
    };
    P.prototype.atom = function () {
      var c = this.peek();
      if (c === '{') return { h: sub(this.rawGroup()), t: 'ord' };
      if (c === '\\') return this.command();
      this.i++;
      if (/[0-9]/.test(c)) {
        var num = c;
        while (/[0-9]/.test(this.peek()) || ((this.peek() === '.') && /[0-9]/.test(this.s.charAt(this.i + 1)))) { num += this.peek(); this.i++; }
        return { h: '<span class="m-num">' + num + '</span>', t: 'ord' };
      }
      if (/[a-zA-Z]/.test(c)) return { h: '<i class="m-var">' + c + '</i>', t: 'ord' };
      switch (c) {
        case '+': return { h: '+', t: 'bin' };
        case '-': return { h: '\u2212', t: 'bin' };
        case '*': return { h: '\u2217', t: 'bin' };
        case '=': return { h: '=', t: 'rel' };
        case '<': return { h: '&lt;', t: 'rel' };
        case '>': return { h: '&gt;', t: 'rel' };
        case ':': return { h: ':', t: 'rel' };
        case ',': return { h: ',', t: 'punct' };
        case ';': return { h: ';', t: 'punct' };
        case '(': case '[': return { h: c, t: 'open' };
        case ')': case ']': return { h: c, t: 'close' };
        case '&': return { h: '<span style="display:inline-block;width:.5em"></span>', t: 'space' };
        case '~': return { h: '&nbsp;', t: 'space' };
        default:
          return { h: esc(c), t: /[\u2264\u2265\u2260\u2248\u2192\u2190\u21D2\u2261\u221D]/.test(c) ? 'rel' : (/[\u00B1\u00D7\u00F7\u22C5]/.test(c) ? 'bin' : 'ord') };
      }
    };
    P.prototype.command = function () {
      var name = this.cmdName();
      if (!name) return null;
      var has = function (o) { return Object.prototype.hasOwnProperty.call(o, name); };
      if (has(GREEK)) return { h: '<i class="m-var">' + GREEK[name] + '</i>', t: 'ord' };
      if (has(GREEK_UP)) return { h: GREEK_UP[name], t: 'ord' };
      if (has(REL)) return { h: REL[name], t: 'rel' };
      if (has(BIN)) return { h: BIN[name], t: 'bin' };
      if (has(ORD)) return { h: ORD[name], t: 'ord' };
      if (has(BIGOP)) return { h: '<span class="m-bigop">' + BIGOP[name] + '</span>', t: 'op' };
      if (FUNCS.indexOf(name) >= 0) return { h: '<span class="m-fn">' + name + '</span>', t: 'op' };
      if (has(LITERAL)) return { h: LITERAL[name], t: 'ord' };
      if (has(SPACES)) return { h: '<span style="display:inline-block;width:' + SPACES[name] + '"></span>', t: 'space' };
      var a, b, top, base;
      switch (name) {
        case 'frac': case 'dfrac': case 'tfrac': case 'cfrac':
          a = this.arg(); b = this.arg();
          return { h: frac(a, b, false), t: 'ord' };
        case 'binom': case 'dbinom': case 'tbinom':
          a = this.arg(); b = this.arg();
          return { h: '<span class="m-delim">(</span>' + frac(a, b, true) + '<span class="m-delim">)</span>', t: 'ord' };
        case 'sqrt': {
          var idx = this.optArg();
          var rad = this.arg();
          return { h: '<span class="m-sqrt">' + (idx ? '<span class="m-root-index">' + sub(idx) + '</span>' : '') + '<span class="m-radical">\u221A</span><span class="m-radicand">' + rad + '</span></span>', t: 'ord' };
        }
        case 'bar': case 'overline':
          return { h: '<span class="m-over">' + this.arg() + '</span>', t: 'ord' };
        case 'underline':
          return { h: '<span class="m-under">' + this.arg() + '</span>', t: 'ord' };
        case 'text': case 'textrm': case 'textnormal': case 'mbox': case 'textup': case 'hbox': case 'textsf': case 'texttt':
          return { h: '<span class="m-text">' + textArg(this.rawGroup()) + '</span>', t: 'ord' };
        case 'textbf':
          return { h: '<span class="m-text" style="font-weight:700">' + textArg(this.rawGroup()) + '</span>', t: 'ord' };
        case 'textit': case 'emph':
          return { h: '<span class="m-text" style="font-style:italic">' + textArg(this.rawGroup()) + '</span>', t: 'ord' };
        case 'mathrm': case 'operatorname': case 'mathup': case 'mathsf': case 'mathtt': case 'rm':
          return { h: '<span class="m-rm">' + this.arg() + '</span>', t: name === 'operatorname' ? 'op' : 'ord' };
        case 'mathbf': case 'boldsymbol': case 'bm': case 'pmb':
          return { h: '<span class="m-bf">' + this.arg() + '</span>', t: 'ord' };
        case 'mathit': case 'mathcal': case 'mathscr': case 'mathfrak':
          return { h: '<span class="m-cal">' + this.arg() + '</span>', t: 'ord' };
        case 'mathbb': {
          var r = this.rawGroup(), o = '';
          for (var q = 0; q < r.length; q++) o += BB[r.charAt(q)] || esc(r.charAt(q));
          return { h: o, t: 'ord' };
        }
        case 'left': case 'right': case 'middle': case 'big': case 'Big': case 'bigg': case 'Bigg':
        case 'bigl': case 'bigr': case 'Bigl': case 'Bigr': case 'biggl': case 'biggr': case 'Biggl': case 'Biggr': case 'bigm': case 'Bigm':
          return { h: '<span class="m-delim">' + this.delim() + '</span>', t: /^left$|l$/.test(name) ? 'open' : (/^right$|r$/.test(name) ? 'close' : 'ord') };
        case '\\': case 'newline': case 'cr':
          return { h: '<br>', t: 'space' };
        case 'begin':
          return this.env();
        case 'end':
          this.rawGroup(); return null;
        case 'displaystyle': case 'textstyle': case 'scriptstyle': case 'limits': case 'nolimits': case 'nonumber': case 'notag':
        case 'hline': case 'centering': case 'protect': case 'relax': case 'strut': case 'normalsize': case 'small': case 'large': case 'Large': case 'qedhere':
          return null;
        case 'label': case 'phantom': case 'hphantom': case 'vphantom': case 'color':
          this.rawGroup(); return null;
        case 'textcolor': case 'colorbox':
          this.rawGroup(); return { h: this.arg(), t: 'ord' };
        case 'boxed': case 'fbox':
          return { h: '<span class="m-boxed">' + this.arg() + '</span>', t: 'ord' };
        case 'cancel': case 'bcancel': case 'xcancel': case 'sout':
          return { h: '<span class="m-cancel">' + this.arg() + '</span>', t: 'ord' };
        case 'overset': case 'stackrel':
          top = this.arg(); base = this.arg();
          return { h: stack(top, base, null), t: name === 'stackrel' ? 'rel' : 'ord' };
        case 'underset':
          b = this.arg(); base = this.arg();
          return { h: stack(null, base, b), t: 'ord' };
        case 'overbrace':
          return { h: '<span class="m-over">' + this.arg() + '</span>', t: 'ord' };
        case 'underbrace':
          return { h: '<span class="m-under">' + this.arg() + '</span>', t: 'ord' };
        case 'not': {
          var nx = this.atom();
          if (!nx) return null;
          if (nx.h === '=') return { h: '\u2260', t: 'rel' };
          if (nx.h === '\u2208') return { h: '\u2209', t: 'rel' };
          return { h: nx.h + '\u0338', t: nx.t };
        }
        case 'tag':
          return { h: '<span class="m-tag">(' + textArg(this.rawGroup()) + ')</span>', t: 'space' };
        case 'pmod':
          return { h: '<span class="m-delim">(</span><span class="m-fn">mod</span>' + this.arg() + '<span class="m-delim">)</span>', t: 'ord' };
        case 'bmod': case 'mod':
          return { h: '<span class="m-fn">mod</span>', t: 'bin' };
      }
      if (has(ACCENTS)) return { h: '<span class="m-accent"><span class="m-accent-mark">' + ACCENTS[name] + '</span>' + this.arg() + '</span>', t: 'ord' };
      return { h: '<span class="m-fn">' + esc(name) + '</span>', t: 'ord' };
    };
    P.prototype.env = function () {
      var name = this.rawGroup().replace(/\*$/, '').replace(/^d(?=cases)/, '');
      var depth = 1, st = this.i, re = /\\(begin|end)\s*\{([^}]*)\}/g, m, body = null;
      re.lastIndex = this.i;
      while ((m = re.exec(this.s))) {
        if (m[1] === 'begin') depth++;
        else { depth--; if (depth === 0) { body = this.s.slice(st, m.index); this.i = re.lastIndex; break; } }
      }
      if (body === null) { body = this.s.slice(st); this.i = this.s.length; }
      if (name === 'array' || name === 'tabular') { var bp = new P(body); bp.rawGroup(); body = body.slice(bp.i); }
      var rows = splitTop(body, '\\\\').map(function (r) { return splitTop(r.replace(/^\s*\[[^\]]*\]/, ''), '&'); });
      if (rows.length > 1 && rows[rows.length - 1].join('').trim() === '') rows.pop();
      var tbl = '<span class="m-table">' + rows.map(function (cells) {
        return '<span class="m-row">' + cells.map(function (c) {
          return '<span class="m-cell">' + sub(c.replace(/\\hline/g, '')) + '</span>';
        }).join('') + '</span>';
      }).join('') + '</span>';
      var L = '', R = '';
      if (name === 'pmatrix') { L = '('; R = ')'; }
      else if (name === 'bmatrix') { L = '['; R = ']'; }
      else if (name === 'vmatrix') { L = '|'; R = '|'; }
      else if (name === 'Bmatrix') { L = '{'; R = '}'; }
      else if (name === 'cases') { L = '{'; }
      var d = function (x) { return x ? '<span class="m-bigdelim">' + x + '</span>' : ''; };
      return { h: '<span class="m-env m-env-' + esc(name) + '">' + d(L) + tbl + d(R) + '</span>', t: 'ord' };
    };

    function splitTop(s, sep) {
      var out = [], depth = 0, cur = '', i = 0;
      while (i < s.length) {
        if (s.substr(i, 6) === '\\begin') { depth++; cur += '\\begin'; i += 6; continue; }
        if (s.substr(i, 4) === '\\end') { depth--; cur += '\\end'; i += 4; continue; }
        if (depth === 0 && s.substr(i, sep.length) === sep) { out.push(cur); cur = ''; i += sep.length; continue; }
        var c = s.charAt(i);
        if (c === '\\') { cur += s.substr(i, 2); i += 2; continue; }
        if (c === '{') depth++; else if (c === '}') depth--;
        cur += c; i++;
      }
      out.push(cur);
      return out;
    }
    function join(atoms) {
      var out = '', prevT = null;
      for (var k = 0; k < atoms.length; k++) {
        var a = atoms[k], t = a.t;
        if (t === 'space') { out += a.h; continue; }
        if (t === 'bin' && (prevT === null || prevT === 'bin' || prevT === 'rel' || prevT === 'open' || prevT === 'punct' || prevT === 'op')) t = 'ord';
        if (t === 'bin') out += '<span class="m-bin">' + a.h + '</span>';
        else if (t === 'rel') out += '<span class="m-rel">' + a.h + '</span>';
        else if (t === 'punct') out += '<span class="m-punct">' + a.h + '</span>';
        else out += a.h;
        prevT = t;
      }
      return out;
    }
    function frac(a, b, nobar) {
      return '<span class="m-frac' + (nobar ? ' m-nobar' : '') + '"><span class="m-num-part">' + a + '</span><span class="m-den-part">' + b + '</span></span>';
    }
    function stack(top, base, bot) {
      return '<span class="m-stack">' + (top ? '<span class="m-stack-small">' + top + '</span>' : '') + '<span>' + base + '</span>' + (bot ? '<span class="m-stack-small">' + bot + '</span>' : '') + '</span>';
    }
    function textArg(raw) {
      var parts = String(raw).split(/(?<!\\)\$/);
      var o = '';
      for (var k = 0; k < parts.length; k++) {
        if (k % 2) o += sub(parts[k]);
        else o += esc(parts[k].replace(/\\([%&$#_{}])/g, '$1').replace(/\\[,;: ]/g, ' ').replace(/~/g, '\u00A0'));
      }
      return o;
    }
    function sub(raw) { return new P(String(raw)).expr(); }
    function render(src, display) {
      try {
        var h = sub(String(src).trim());
        return display
          ? '<div class="math-display"><span class="math display">' + h + '</span></div>'
          : '<span class="math">' + h + '</span>';
      } catch (e) {
        return '<code class="math-fallback">' + esc(src) + '</code>';
      }
    }
    return { render: render };
  })();

  /* ------------------------------------------------------------------ *
   * 4. Mermaid -> clean diagram cards (layered step blocks, no library)
   * ------------------------------------------------------------------ */
  var Mermaid = (function () {
    var SHAPES = [['([', '])', 'round'], ['[[', ']]', 'box'], ['[(', ')]', 'db'], ['((', '))', 'round'], ['{{', '}}', 'decision'],
      ['[/', '/]', 'box'], ['[\\', '\\]', 'box'], ['[/', '\\]', 'box'], ['[\\', '/]', 'box'], ['>', ']', 'box'],
      ['[', ']', 'box'], ['(', ')', 'round'], ['{', '}', 'decision']];
    var ID_RE = /^[A-Za-z0-9_\u00C0-\uFFFF]+(?:-(?![-.>])[A-Za-z0-9_\u00C0-\uFFFF]+)*/;
    var EDGE_LABELED = /^\s*(<)?(--|==|-\.)\s*([^-=.>|\s][^>]*?)\s*(-{2,}>|-{3,}|={2,}>|={3,}|\.-+>|\.-+)\s*/;
    var EDGE_PLAIN = /^\s*(<)?(-{2,}>|-{3,}|={2,}>|={3,}|-\.+->|-\.+-|--o|--x|~~~)\s*(?:\|([^|]*)\|\s*)?/;

    function cleanLabel(t) {
      t = String(t || '').trim();
      if (t.length > 1 && t.charAt(0) === '"' && t.charAt(t.length - 1) === '"') t = t.slice(1, -1);
      if (t.length > 1 && t.charAt(0) === '`' && t.charAt(t.length - 1) === '`') t = t.slice(1, -1);
      return t.replace(/#quot;/g, '"').replace(/#amp;/g, '&').replace(/#lt;/g, '<').replace(/#gt;/g, '>')
        .replace(/#(\d+);/g, function (m, n) { return String.fromCharCode(+n); });
    }
    function labelHtml(t) {
      return String(t).split(/<br\s*\/?>|\\n/i).map(function (p) { return renderInline(p.replace(/<\/?[a-z][^>]*>/gi, '')); }).join('<br>');
    }
    function parseNode(s, i) {
      while (s.charAt(i) === ' ') i++;
      var m = ID_RE.exec(s.slice(i));
      if (!m) return null;
      var id = m[0], label = null, shape = 'box';
      i += id.length;
      for (var k = 0; k < SHAPES.length; k++) {
        var op = SHAPES[k][0], cl = SHAPES[k][1];
        if (s.substr(i, op.length) !== op) continue;
        var j = i + op.length, txt = null, rest = s.slice(j);
        var q = /^\s*"([^"]*)"\s*/.exec(rest);
        if (q && rest.slice(q[0].length).substr(0, cl.length) === cl) { txt = q[1]; j += q[0].length + cl.length; }
        else { var e = s.indexOf(cl, j); if (e < 0) continue; txt = s.slice(j, e); j = e + cl.length; }
        label = cleanLabel(txt); shape = SHAPES[k][2]; i = j;
        break;
      }
      var cm = /^:::[\w-]+/.exec(s.slice(i));
      if (cm) i += cm[0].length;
      return { id: id, label: label, shape: shape, end: i };
    }
    function addNode(g, n, group) {
      var ex = g.nodes[n.id];
      if (!ex) { ex = g.nodes[n.id] = { id: n.id, label: n.label != null ? n.label : n.id, shape: n.shape, group: group }; g.order.push(n.id); }
      else if (n.label != null) { ex.label = n.label; ex.shape = n.shape; }
      if (group && !ex.group) ex.group = group;
    }
    function parseStatement(s, g, group) {
      var i = 0, pending = null, guard = 0;
      while (i < s.length && guard++ < 200) {
        var n = parseNode(s, i);
        if (!n) return;
        addNode(g, n, group);
        var ids = [n.id];
        i = n.end;
        var amp;
        while ((amp = /^\s*&\s*/.exec(s.slice(i)))) {
          var n2 = parseNode(s, i + amp[0].length);
          if (!n2) break;
          addNode(g, n2, group); ids.push(n2.id); i = n2.end;
        }
        if (pending) {
          pending.from.forEach(function (a) { ids.forEach(function (b) { g.edges.push({ from: a, to: b, label: pending.label }); }); });
          pending = null;
        }
        var rest = s.slice(i), em;
        if ((em = EDGE_LABELED.exec(rest))) { pending = { from: ids, label: cleanLabel(em[3]) }; i += em[0].length; continue; }
        if ((em = EDGE_PLAIN.exec(rest))) { pending = { from: ids, label: cleanLabel(em[3] || '') }; i += em[0].length; continue; }
        return;
      }
    }
    function parseFlow(lines, dir) {
      var g = { dir: dir, nodes: {}, order: [], edges: [] }, groups = [];
      lines.forEach(function (raw) {
        raw = raw.replace(/%%.*$/, '').trim();
        if (!raw) return;
        raw.split(/;\s*(?=(?:[^"]*"[^"]*")*[^"]*$)/).forEach(function (st) {
          st = st.trim();
          if (!st) return;
          var sg = /^subgraph\s+(.*)$/i.exec(st);
          if (sg) {
            var t = sg[1].trim(), mm = /^[\w-]+\s*\[\s*"?([^"\]]*)"?\s*\]$/.exec(t);
            groups.push(cleanLabel(mm ? mm[1] : t));
            return;
          }
          if (/^end$/i.test(st)) { groups.pop(); return; }
          if (/^(classDef|class|style|linkStyle|click|direction|accTitle|accDescr)\b/i.test(st)) return;
          parseStatement(st, g, groups.length ? groups[groups.length - 1] : null);
        });
      });
      return g;
    }
    function layout(g) {
      var ids = g.order, out = {}, indeg = {}, state = {}, level = {};
      ids.forEach(function (id) { out[id] = []; indeg[id] = 0; level[id] = 0; });
      g.edges.forEach(function (e) { if (out[e.from] && out[e.to]) { out[e.from].push(e); indeg[e.to]++; } });
      function dfs(u) {
        state[u] = 1;
        out[u].forEach(function (e) {
          if (state[e.to] === 1) e.back = true;
          else if (!state[e.to]) dfs(e.to);
        });
        state[u] = 2;
      }
      ids.forEach(function (id) { if (!indeg[id] && !state[id]) dfs(id); });
      ids.forEach(function (id) { if (!state[id]) dfs(id); });
      var fwd = g.edges.filter(function (e) { return !e.back && out[e.from] && out[e.to]; });
      var deg2 = {};
      ids.forEach(function (id) { deg2[id] = 0; });
      fwd.forEach(function (e) { deg2[e.to]++; });
      var queue = ids.filter(function (id) { return deg2[id] === 0; });
      while (queue.length) {
        var u = queue.shift();
        fwd.forEach(function (e) {
          if (e.from !== u) return;
          level[e.to] = Math.max(level[e.to], level[u] + 1);
          if (--deg2[e.to] === 0) queue.push(e.to);
        });
      }
      return { level: level, fwd: fwd, back: g.edges.filter(function (e) { return e.back; }) };
    }
    function nodeHtml(g, id, outs) {
      var n = g.nodes[id];
      var h = '<div class="dg-node ' + esc(n.shape) + '">' + (n.group ? '<span class="dg-group">' + esc(n.group) + '</span>' : '') + labelHtml(n.label);
      if (outs && outs.length) {
        h += '<span class="dg-out">' + outs.map(function (e) {
          return '<span>\u2192 ' + (e.label ? '<em>' + renderInline(e.label) + ':</em> ' : '') + labelHtml(g.nodes[e.to].label) + '</span>';
        }).join('') + '</span>';
      }
      return h + '</div>';
    }
    function renderFlow(g) {
      if (!g.order.length) return null;
      var L = layout(g), byFrom = {};
      L.fwd.forEach(function (e) { (byFrom[e.from] = byFrom[e.from] || []).push(e); });
      var maxOut = 0, maxIn = 0, inCount = {}, labeled = false;
      L.fwd.forEach(function (e) { inCount[e.to] = (inCount[e.to] || 0) + 1; if (e.label) labeled = true; });
      g.order.forEach(function (id) { maxOut = Math.max(maxOut, (byFrom[id] || []).length); maxIn = Math.max(maxIn, inCount[id] || 0); });
      var roots = g.order.filter(function (id) { return !inCount[id]; });
      var body = '';
      if (maxOut <= 1 && maxIn <= 1 && roots.length === 1 && !labeled) {
        // a simple chain: render as a horizontal, wrapping flow of chips
        var seq = [], cur = roots[0], seen = {};
        while (cur && !seen[cur]) { seen[cur] = 1; seq.push(cur); cur = byFrom[cur] && byFrom[cur][0] ? byFrom[cur][0].to : null; }
        g.order.forEach(function (id) { if (!seen[id]) seq.push(id); });
        body = '<div class="dg-chain">' + seq.map(function (id) { return nodeHtml(g, id, null); }).join('<span class="dg-arrow" aria-hidden="true">\u2192</span>') + '</div>';
      } else {
        var levels = [];
        g.order.forEach(function (id) { var l = L.level[id]; (levels[l] = levels[l] || []).push(id); });
        body = '<div class="dg-levels">' + levels.filter(Boolean).map(function (row) {
          return '<div class="dg-level">' + row.map(function (id) {
            var outs = byFrom[id] || [];
            var show = outs.length > 1 || outs.some(function (e) { return e.label || L.level[e.to] !== L.level[id] + 1; });
            return nodeHtml(g, id, show ? outs : null);
          }).join('') + '</div>';
        }).join('<div class="dg-down" aria-hidden="true">\u2193</div>') + '</div>';
      }
      if (L.back.length) {
        body += '<div class="dg-loops">' + L.back.map(function (e) {
          return '<span class="dg-loop">\u21BA ' + labelHtml(g.nodes[e.from].label) + ' \u2192 ' + labelHtml(g.nodes[e.to].label) + (e.label ? ' (' + renderInline(e.label) + ')' : '') + '</span>';
        }).join('') + '</div>';
      }
      return body;
    }
    function renderSequence(lines) {
      var alias = {}, steps = [];
      lines.forEach(function (l) {
        l = l.trim();
        var m;
        if ((m = /^(?:participant|actor)\s+(\S+)(?:\s+as\s+(.+))?$/i.exec(l))) { alias[m[1]] = m[2] || m[1]; return; }
        if ((m = /^([^\s\-+>]+)\s*(--?>>?|--?x|--?\))\s*[+-]?([^\s:]+)\s*:\s*(.*)$/.exec(l))) {
          steps.push('<div class="dg-seq-step"><b>' + esc(alias[m[1]] || m[1]) + ' \u2192 ' + esc(alias[m[3]] || m[3]) + '</b><span>' + renderInline(m[4]) + '</span></div>');
          return;
        }
        if ((m = /^note\s+(?:over|left of|right of)\s+([^:]+):\s*(.*)$/i.exec(l))) {
          steps.push('<div class="dg-seq-step"><b>Note (' + esc(m[1].trim()) + ')</b><span>' + renderInline(m[2]) + '</span></div>');
        }
      });
      return steps.length ? '<div class="dg-seq">' + steps.join('') + '</div>' : null;
    }
    function renderPie(lines) {
      var items = [], total = 0;
      lines.forEach(function (l) {
        var m = /^\s*"([^"]+)"\s*:\s*([\d.]+)/.exec(l);
        if (m) { items.push({ k: m[1], v: +m[2] }); total += +m[2]; }
      });
      if (!items.length || !total) return null;
      return '<div class="cmp">' + items.map(function (it) {
        var pct = 100 * it.v / total;
        return '<div class="cmp-row"><span>' + renderInline(it.k) + '</span><div class="cmp-track"><div class="cmp-fill" style="width:' + pct.toFixed(1) + '%;background:var(--accent)"></div></div><span class="num">' + pct.toFixed(1) + '%</span></div>';
      }).join('') + '</div>';
    }
    function renderOutline(lines) {
      var items = lines.filter(function (l) { return l.trim(); }).map(function (l) {
        var ind = /^\s*/.exec(l)[0].length;
        var t = l.trim().replace(/^[\w-]*\s*(\(\(|\(|\[|\{\{|\)\)|\))/, '').replace(/(\)\)|\)|\]|\}\})$/, '').replace(/^::icon\(.*\)$/, '');
        return { ind: ind, t: cleanLabel(t) };
      }).filter(function (it) { return it.t; });
      if (!items.length) return null;
      var min = Math.min.apply(null, items.map(function (it) { return it.ind; }));
      return '<div class="dg-seq">' + items.map(function (it) {
        return '<div style="padding-left:' + Math.min(6, Math.round((it.ind - min) / 2)) * 16 + 'px" class="dg-seq-step"><b>\u2022</b><span>' + labelHtml(it.t) + '</span></div>';
      }).join('') + '</div>';
    }
    function render(code) {
      var lines = String(code).replace(/\r/g, '').split('\n');
      var k = 0;
      while (k < lines.length && (!lines[k].trim() || /^\s*%%/.test(lines[k]))) k++;
      if (k < lines.length && /^\s*---\s*$/.test(lines[k])) { k++; while (k < lines.length && !/^\s*---\s*$/.test(lines[k])) k++; k++; }
      while (k < lines.length && (!lines[k].trim() || /^\s*%%/.test(lines[k]))) k++;
      var head = (lines[k] || '').trim();
      var rest = lines.slice(k + 1);
      var kind = (head.split(/\s+/)[0] || 'diagram');
      var body = null, label = 'Diagram';
      try {
        var fm = /^(flowchart|graph)\b\s*(TB|TD|BT|RL|LR)?\s*;?\s*(.*)$/i.exec(head);
        if (fm) {
          if (fm[3]) rest.unshift(fm[3]);
          body = renderFlow(parseFlow(rest, (fm[2] || 'TD').toUpperCase()));
          label = 'Flow diagram';
        } else if (/^sequenceDiagram/i.test(head)) { body = renderSequence(rest); label = 'Sequence'; }
        else if (/^pie\b/i.test(head)) {
          body = renderPie(rest);
          var pt = /title\s+(.*)$/i.exec(head) || null;
          label = pt ? 'Chart \u00B7 ' + pt[1] : 'Pie chart';
        } else if (/^(mindmap|timeline)/i.test(head)) { body = renderOutline(rest); label = kind.charAt(0).toUpperCase() + kind.slice(1); }
      } catch (e) { body = null; }
      if (!body) body = '<pre class="dg-raw">' + esc(lines.slice(k).join('\n')) + '</pre>';
      return '<figure class="diagram" role="group" aria-label="' + esc(label) + '"><div class="diagram-head"><span class="dot"></span>' + esc(label) + '</div>' + body + '</figure>';
    }
    return { render: render };
  })();

  /* ------------------------------------------------------------------ *
   * 5. Markdown renderer (GitHub-flavoured subset, tuned for the course)
   * ------------------------------------------------------------------ */
  var INLINE_CTX = { resolve: null };
  function resolveLink(href) {
    if (INLINE_CTX.resolve) return INLINE_CTX.resolve(href);
    if (/^(https?:|mailto:)/i.test(href)) return { href: href, external: true };
    return { href: href, external: false };
  }
  function renderInline(src) {
    var store2 = [];
    function ph(html) { store2.push(html); return '\u0001' + (store2.length - 1) + '\u0002'; }
    var s = inlineRaw(String(src == null ? '' : src), ph);
    for (var guard = 0; guard < 8 && /\u0001\d+\u0002/.test(s); guard++) {
      s = s.replace(/\u0001(\d+)\u0002/g, function (m, k) { return store2[+k]; });
    }
    return s;
  }
  function anchorHtml(href, inner, title) {
    var r = resolveLink(href);
    return '<a href="' + esc(r.href) + '"' + (r.external ? ' class="ext" target="_blank" rel="noopener"' : '') + (title ? ' title="' + esc(title) + '"' : '') + '>' + inner + '</a>';
  }
  function inlineRaw(s, ph) {
    s = s.replace(/[\u0001\u0002]/g, '');
    // hard line breaks
    s = s.replace(/(?: {2,}|\\)\n/g, function () { return ph('<br>'); });
    // code spans
    s = s.replace(/(`+)([^`]|[^`][\s\S]*?[^`])\1(?!`)/g, function (m, t, code) {
      return ph('<code>' + esc(code.replace(/^ ([\s\S]*) $/, '$1')) + '</code>');
    });
    // escaped dollar signs are literal currency
    s = s.replace(/\\\$/g, function () { return ph('$'); });
    // math: $$...$$, \( ... \), $...$
    s = s.replace(/\$\$([\s\S]+?)\$\$/g, function (m, tex) { return ph(TeX.render(tex, true)); });
    s = s.replace(/\\\(([\s\S]+?)\\\)/g, function (m, tex) { return ph(TeX.render(tex, false)); });
    s = s.replace(/\$(?=\S)((?:[^$\\\n]|\\[\s\S])+?)(?<=\S)\$(?!\d)/g, function (m, tex) { return ph(TeX.render(tex, false)); });
    // backslash escapes
    s = s.replace(/\\([\\`*_{}\[\]()#+\-.!|<>~])/g, function (m, c) { return ph(esc(c)); });
    // html comments
    s = s.replace(/<!--[\s\S]*?-->/g, '');
    // images, then links
    s = s.replace(/!\[([^\]]*)\]\(\s*<?([^)\s>]+)>?(?:\s+"([^"]*)")?\s*\)/g, function (m, alt, href) {
      var r = resolveLink(href);
      return ph('<img src="' + esc(r.href) + '" alt="' + esc(alt) + '" loading="lazy">');
    });
    s = s.replace(/\[((?:[^\[\]]|\[[^\[\]]*\])*)\]\(\s*<?([^)\s>]*)>?(?:\s+"([^"]*)")?\s*\)/g, function (m, text, href, title) {
      return ph(anchorHtml(href, inlineRaw(text, ph), title));
    });
    // autolinks and bare URLs
    s = s.replace(/<(https?:\/\/[^>\s]+)>/g, function (m, u) { return ph(anchorHtml(u, esc(u))); });
    s = s.replace(/(^|[\s(])(https?:\/\/[^\s<>()]+[^\s<>().,;:!?'"])/g, function (m, pre, u) { return pre + ph(anchorHtml(u, esc(u))); });
    // whitelisted inline HTML
    s = s.replace(/<(\/?)(br|sub|sup|kbd|mark|b|i|em|strong|u|small|s|del|ins|abbr|span|code|q)(\s[^>]*)?\s*\/?>/gi, function (m, close, tag, attrs) {
      tag = tag.toLowerCase();
      if (tag === 'br') return ph('<br>');
      if (!close && (tag === 'abbr' || tag === 'span')) {
        var t = attrs && /title\s*=\s*"([^"]*)"/i.exec(attrs);
        return ph('<' + tag + (t ? ' title="' + esc(t[1]) + '"' : '') + '>');
      }
      return ph('<' + close + tag + '>');
    });
    // escape the rest
    s = esc(s);
    // emphasis
    s = s.replace(/\*\*\*(?=\S)([\s\S]*?\S)\*\*\*/g, '<strong><em>$1</em></strong>');
    s = s.replace(/\*\*(?=\S)([\s\S]*?\S)\*\*/g, '<strong>$1</strong>');
    s = s.replace(/(^|[^\w])__(?=\S)([\s\S]*?\S)__(?!\w)/g, '$1<strong>$2</strong>');
    s = s.replace(/(^|[^*\w])\*(?=[^\s*])([\s\S]*?[^\s*])\*(?!\*)/g, '$1<em>$2</em>');
    s = s.replace(/(^|[^\w])_(?=[^\s_])([\s\S]*?[^\s_])_(?!\w)/g, '$1<em>$2</em>');
    s = s.replace(/~~(?=\S)([\s\S]*?\S)~~/g, '<del>$1</del>');
    // gentle typography
    s = s.replace(/&lt;-+&gt;/g, '\u2194').replace(/-+&gt;/g, '\u2192').replace(/=+&gt;/g, '\u21D2');
    return s;
  }

  var LIST_RE = /^(\s*)([-*+]|\d{1,9}[.)])(\s+|$)(.*)$/;
  function isBlank(l) { return /^\s*$/.test(l); }
  function leadSpaces(l) { return /^ */.exec(l)[0].length; }
  function isFenceClose(line, fence) { return new RegExp('^\\s*' + (fence.charAt(0) === '`' ? '`' : '~') + '{' + fence.length + ',}\\s*$').test(line); }
  function isTableSep(l) { return l != null && l.indexOf('|') >= 0 && l.indexOf('-') >= 0 && /^\s*\|?\s*:?-+:?\s*(\|\s*:?-+:?\s*)*\|?\s*$/.test(l); }
  function isHr(l) { return /^\s{0,3}([-*_])(\s*\1){2,}\s*$/.test(l); }
  function startsBlock(l, next) {
    return /^\s{0,3}(#{1,6}(\s|$)|>|`{3,}|~{3,}|\$\$|\\\[\s*$)/.test(l) || isHr(l) ||
      (LIST_RE.test(l) && !/^\s*\d+[.)]\S/.test(l)) ||
      /^\s*<(\/?details|summary|!--)/i.test(l) ||
      (l.indexOf('|') >= 0 && isTableSep(next));
  }
  function stripInline(raw) {
    return String(raw).replace(/!?\[([^\]]*)\]\([^)]*\)/g, '$1').replace(/<[^>]+>/g, '')
      .replace(/[`*~]/g, '').replace(/(^|\W)_+|_+(?=\W|$)/g, '$1').replace(/\$/g, '').trim();
  }
  function uniqueSlug(base, used) {
    var s = base, k = 1;
    while (used[s]) s = base + '-' + (k++);
    used[s] = true;
    return s;
  }
  function splitHtmlTags(lines) {
    var out = [], fence = null;
    lines.forEach(function (line) {
      if (fence) { if (isFenceClose(line, fence)) fence = null; out.push(line); return; }
      var f = /^\s*(`{3,}|~{3,})/.exec(line);
      if (f) { fence = f[1]; out.push(line); return; }
      if (/<\/?details|<summary/i.test(line) && !/`[^`]*<\/?(details|summary)[^`]*`/i.test(line)) {
        var prefix = /^[\s>]*/.exec(line)[0];
        var bodyPart = line.slice(prefix.length);
        bodyPart.replace(/(<details[^>]*>|<\/details>|<summary[^>]*>[\s\S]*?<\/summary>)/gi, '\n$1\n').split('\n').forEach(function (p) {
          if (p.trim()) out.push(prefix + p.trim());
        });
        return;
      }
      out.push(line);
    });
    return out;
  }
  function codeBlock(code, lang) {
    if (lang === 'mermaid') return Mermaid.render(code);
    if (lang === 'math' || lang === 'katex') return TeX.render(code, true);
    return '<div class="code-block"><div class="code-head"><span>' + esc(lang || 'text') + '</span><button type="button" class="copy-btn" data-copy>Copy</button></div><pre><code' + (lang ? ' class="lang-' + esc(lang) + '"' : '') + '>' + esc(code) + '</code></pre></div>';
  }
  function splitRow(line) {
    var s = line.trim();
    if (s.charAt(0) === '|') s = s.slice(1);
    if (s.charAt(s.length - 1) === '|' && s.charAt(s.length - 2) !== '\\') s = s.slice(0, -1);
    function split(trackMath) {
      var cells = [], cur = '', code = false, math = false;
      for (var k = 0; k < s.length; k++) {
        var c = s.charAt(k);
        if (c === '\\' && k + 1 < s.length) {
          if (s.charAt(k + 1) === '|') { cur += (code || math) ? '|' : '\\|'; k++; continue; }
          cur += c + s.charAt(k + 1); k++; continue;
        }
        if (c === '`') code = !code;
        else if (c === '$' && trackMath && !code) math = !math;
        if (c === '|' && !code && !math) { cells.push(cur); cur = ''; continue; }
        cur += c;
      }
      cells.push(cur);
      return { cells: cells, ok: !math && !code };
    }
    var r = split(true);
    if (!r.ok) r = split(false);
    return r.cells.map(function (c) { return c.trim(); });
  }
  function tableBlock(lines, i) {
    var head = splitRow(lines[i]);
    var aligns = splitRow(lines[i + 1]).map(function (c) {
      var l = /^:/.test(c), r = /:$/.test(c);
      return l && r ? 'center' : r ? 'right' : '';
    });
    i += 2;
    var rows = [];
    while (i < lines.length && !isBlank(lines[i]) && lines[i].indexOf('|') >= 0) { rows.push(splitRow(lines[i])); i++; }
    var cols = head.length;
    function cell(tag, txt, k) {
      return '<' + tag + (aligns[k] ? ' style="text-align:' + aligns[k] + '"' : '') + '>' + renderInline(txt || '') + '</' + tag + '>';
    }
    var html = '<div class="table-wrap"><table><thead><tr>' + head.map(function (h, k) { return cell('th', h, k); }).join('') +
      '</tr></thead><tbody>' + rows.map(function (r) {
        var cells = [];
        for (var k = 0; k < cols; k++) cells.push(cell('td', r[k], k));
        return '<tr>' + cells.join('') + '</tr>';
      }).join('') + '</tbody></table></div>';
    return { html: html, next: i };
  }
  var CALLOUT_TITLES = { note: 'Note', tip: 'Tip', important: 'Important', warning: 'Warning', caution: 'Caution', info: 'Info', danger: 'Danger', success: 'Success', question: 'Question', example: 'Example' };
  var CALLOUT_MAP = { info: 'note', danger: 'caution', success: 'tip', question: 'note', example: 'important' };
  var CALLOUT_ICONS = { note: 'i', tip: '\u2713', important: '!', warning: '!', caution: '\u2715' };
  function quoteBlock(q, state) {
    var k = 0;
    while (k < q.length && isBlank(q[k])) k++;
    var m = k < q.length ? /^\s*\[!(NOTE|TIP|IMPORTANT|WARNING|CAUTION|INFO|DANGER|SUCCESS|QUESTION|EXAMPLE)\][+-]?\s*(.*)$/i.exec(q[k]) : null;
    if (m) {
      var type = m[1].toLowerCase(), cls = CALLOUT_MAP[type] || type;
      var rest = m[2].trim(), bodyLines = q.slice(k + 1), title = CALLOUT_TITLES[type];
      if (rest && rest.length <= 70) title = renderInline(rest);
      else if (rest) bodyLines.unshift(rest);
      return '<div class="callout ' + cls + '" role="note"><div class="callout-title"><span class="ci" aria-hidden="true">' + CALLOUT_ICONS[cls] + '</span>' + title + '</div><div class="callout-body">' + blocks(bodyLines, state) + '</div></div>';
    }
    return '<blockquote>' + blocks(q, state) + '</blockquote>';
  }
  function detailsBlock(lines, i, state) {
    var open = /\sopen\b/i.test(lines[i]), depth = 1, inner = [], fence = null;
    i++;
    while (i < lines.length) {
      var l = lines[i];
      if (fence) { if (isFenceClose(l, fence)) fence = null; inner.push(l); i++; continue; }
      var f = /^\s*(`{3,}|~{3,})/.exec(l);
      if (f) { fence = f[1]; inner.push(l); i++; continue; }
      if (/^\s*<details[\s>]/i.test(l)) depth++;
      else if (/^\s*<\/details>\s*$/i.test(l)) { depth--; if (depth === 0) { i++; break; } }
      inner.push(l); i++;
    }
    var summary = 'Details', k = 0;
    while (k < inner.length && isBlank(inner[k])) k++;
    if (k < inner.length && /^\s*<summary/i.test(inner[k])) {
      var sm = /^\s*<summary[^>]*>([\s\S]*?)<\/summary>\s*$/i.exec(inner[k]);
      if (sm) { summary = sm[1]; inner.splice(0, k + 1); }
      else {
        var buf = [inner[k].replace(/^\s*<summary[^>]*>/i, '')], e = k + 1;
        while (e < inner.length && !/<\/summary>/i.test(inner[e])) { buf.push(inner[e]); e++; }
        if (e < inner.length) buf.push(inner[e].replace(/<\/summary>[\s\S]*$/i, ''));
        summary = buf.join(' ');
        inner.splice(0, e + 1);
      }
    }
    var minInd = Infinity;
    inner.forEach(function (l) { if (!isBlank(l)) minInd = Math.min(minInd, leadSpaces(l)); });
    if (minInd !== Infinity && minInd > 0) inner = inner.map(function (l) { return l.slice(Math.min(minInd, leadSpaces(l))); });
    return {
      html: '<details class="md-details"' + (open ? ' open' : '') + '><summary>' + renderInline(summary.trim() || 'Details') + '</summary><div class="details-body">' + blocks(inner, state) + '</div></details>',
      next: i
    };
  }
  function listBlock(lines, i, state) {
    var first = LIST_RE.exec(lines[i]);
    var base = first[1].length, ordered = /\d/.test(first[2]);
    var start = ordered ? parseInt(first[2], 10) : 1;
    var items = [], cur = null, n = lines.length;
    while (i < n) {
      var line = lines[i], m = LIST_RE.exec(line);
      if (m && !(isHr(line) && !cur)) {
        var ind = m[1].length;
        if (!cur || ind < cur.ci) {
          if (ind < base) break;
          if (/\d/.test(m[2]) !== ordered) break;
          if (isHr(line)) break;
          cur = { lines: [m[4]], ci: ind + m[2].length + Math.max(1, Math.min(4, (m[3] || ' ').length)), loose: false };
          items.push(cur); i++;
          continue;
        }
        cur.lines.push(line.slice(Math.min(cur.ci, leadSpaces(line)))); i++;
        continue;
      }
      if (isBlank(line)) {
        var j = i + 1;
        while (j < n && isBlank(lines[j])) j++;
        if (j >= n) break;
        var nx = lines[j], nm = LIST_RE.exec(nx), nind = leadSpaces(nx);
        if (cur && nind >= cur.ci) { for (; i < j; i++) cur.lines.push(''); cur.loose = true; continue; }
        if (nm && nind >= base && (!cur || nind < cur.ci) && /\d/.test(nm[2]) === ordered && !isHr(nx)) { if (cur) cur.loose = true; i = j; continue; }
        break;
      }
      if (cur && leadSpaces(line) >= cur.ci) { cur.lines.push(line.slice(cur.ci)); i++; continue; }
      if (cur && leadSpaces(line) > base && !startsBlock(line.trim(), lines[i + 1])) { cur.lines.push(line.trim()); i++; continue; }
      if (cur && i > 0 && !isBlank(lines[i - 1]) && !startsBlock(line, lines[i + 1])) { cur.lines.push(line.trim()); i++; continue; }
      break;
    }
    var tag = ordered ? 'ol' : 'ul';
    var html = '<' + tag + (ordered && start !== 1 ? ' start="' + start + '"' : '') + '>' + items.map(function (it) {
      var task = null, tm = /^\[([ xX])\]\s+/.exec(it.lines[0] || '');
      if (tm) { task = tm[1] !== ' '; it.lines[0] = it.lines[0].slice(tm[0].length); }
      var inner = blocks(it.lines, state);
      if (!it.loose) inner = inner.replace(/^<p>([\s\S]*?)<\/p>/, '$1');
      return '<li' + (task !== null ? ' class="task"' : '') + '>' + (task !== null ? '<input type="checkbox" disabled' + (task ? ' checked' : '') + ' aria-hidden="true">' : '') + inner + '</li>';
    }).join('') + '</' + tag + '>';
    return { html: html, next: i };
  }
  function blocks(lines, state) {
    var out = [], i = 0, n = lines.length, m;
    while (i < n) {
      var line = lines[i];
      if (isBlank(line)) { i++; continue; }
      // fenced code
      if ((m = /^(\s*)(`{3,}|~{3,})\s*([\w+#.\-]*)[^`]*$/.exec(line))) {
        var fence = m[2], ind = m[1].length, lang = (m[3] || '').toLowerCase(), body = [];
        i++;
        while (i < n && !isFenceClose(lines[i], fence)) { body.push(lines[i].slice(Math.min(ind, leadSpaces(lines[i])))); i++; }
        i++;
        out.push(codeBlock(body.join('\n'), lang));
        continue;
      }
      // display math $$ ... $$
      if ((m = /^\s*\$\$(.*)$/.exec(line))) {
        var rest = m[1], close = rest.indexOf('$$');
        if (close >= 0) {
          i++;
          out.push(TeX.render(rest.slice(0, close), true));
          var after = rest.slice(close + 2).trim();
          if (after) out.push('<p>' + renderInline(after) + '</p>');
          continue;
        }
        var buf = [rest];
        i++;
        while (i < n && lines[i].indexOf('$$') < 0 && !isBlank(lines[i])) { buf.push(lines[i]); i++; }
        if (i < n && lines[i].indexOf('$$') >= 0) {
          var cl = lines[i].indexOf('$$');
          buf.push(lines[i].slice(0, cl));
          var tail = lines[i].slice(cl + 2).trim();
          i++;
          out.push(TeX.render(buf.join('\n'), true));
          if (tail) out.push('<p>' + renderInline(tail) + '</p>');
        } else {
          out.push(TeX.render(buf.join('\n'), true));
        }
        continue;
      }
      if (/^\s*\\\[\s*$/.test(line)) {
        var b2 = [];
        i++;
        while (i < n && !/^\s*\\\]\s*$/.test(lines[i])) { b2.push(lines[i]); i++; }
        i++;
        out.push(TeX.render(b2.join('\n'), true));
        continue;
      }
      // <details> collapsibles
      if (/^\s*<details[\s>]/i.test(line)) { var d = detailsBlock(lines, i, state); out.push(d.html); i = d.next; continue; }
      if (/^\s*<\/details>\s*$/i.test(line) || /^\s*<\/?summary/i.test(line)) { i++; continue; }
      // comments and harmless wrapper tags
      if (/^\s*<!--/.test(line)) { while (i < n && lines[i].indexOf('-->') < 0) i++; i++; continue; }
      if (/^\s*<\/?(div|center|section|article|figure|figcaption|picture|source|p|aside|nav|header|footer)\b[^>]*>\s*$/i.test(line)) { i++; continue; }
      if (/^\s*<hr\s*\/?>\s*$/i.test(line)) { out.push('<hr>'); i++; continue; }
      if (/^\s*<br\s*\/?>\s*$/i.test(line)) { i++; continue; }
      // headings
      if ((m = /^\s{0,3}(#{1,6})\s+(.*?)\s*(?:\s#+)?\s*$/.exec(line))) {
        var level = m[1].length, raw = m[2].trim();
        var id = uniqueSlug(slugify(stripInline(raw)) || 'section', state.slugs);
        state.headings.push({ level: level, id: id });
        out.push('<h' + level + ' id="' + esc(id) + '">' + renderInline(raw) + '</h' + level + '>');
        i++;
        continue;
      }
      if (isHr(line)) { out.push('<hr>'); i++; continue; }
      // tables
      if (line.indexOf('|') >= 0 && isTableSep(lines[i + 1])) { var t = tableBlock(lines, i); out.push(t.html); i = t.next; continue; }
      // blockquotes and callouts
      if (/^\s{0,3}>/.test(line)) {
        var q = [];
        while (i < n && /^\s{0,3}>/.test(lines[i])) { q.push(lines[i].replace(/^\s{0,3}> ?/, '')); i++; }
        out.push(quoteBlock(q, state));
        continue;
      }
      // lists
      if (LIST_RE.test(line)) { var L = listBlock(lines, i, state); out.push(L.html); i = L.next; continue; }
      // paragraph
      var para = [line];
      i++;
      while (i < n && !isBlank(lines[i]) && !startsBlock(lines[i], lines[i + 1])) { para.push(lines[i]); i++; }
      out.push('<p>' + renderInline(para.map(function (l) { return l.replace(/^\s+/, ''); }).join('\n')) + '</p>');
    }
    return out.join('\n');
  }
  function renderMarkdown(src, ctx) {
    var prev = INLINE_CTX.resolve;
    INLINE_CTX.resolve = (ctx && ctx.resolve) || null;
    var state = { slugs: {}, headings: [] };
    try {
      src = String(src || '').replace(/^\uFEFF/, '').replace(/\r\n?/g, '\n').replace(/\t/g, '    ');
      if (/^---\n[\w-]+\s*:[\s\S]*?\n---\n/.test(src)) src = src.replace(/^---\n[\s\S]*?\n---\n/, '');
      return { html: blocks(splitHtmlTags(src.split('\n')), state), headings: state.headings };
    } finally {
      INLINE_CTX.resolve = prev;
    }
  }

  /* ------------------------------------------------------------------ *
   * 6. Link resolution: chapter links navigate inside the app
   * ------------------------------------------------------------------ */
  function dirname(p) { var k = p.lastIndexOf('/'); return k < 0 ? '' : p.slice(0, k); }
  function normPath(p) {
    var parts = [];
    p.split('/').forEach(function (seg) {
      if (!seg || seg === '.') return;
      if (seg === '..') parts.pop(); else parts.push(seg);
    });
    return parts.join('/');
  }
  function docHref(id, anchor) { return '#/doc/' + encodeURIComponent(id) + (anchor ? '?s=' + encodeURIComponent(anchor) : ''); }
  function findDoc(path) {
    var lower = path.toLowerCase(), k;
    for (k = 0; k < DOCS.length; k++) if (String(DOCS[k].path || '').toLowerCase() === lower) return DOCS[k];
    var base = lower.split('/').pop();
    for (k = 0; k < DOCS.length; k++) if (String(DOCS[k].path || '').toLowerCase().split('/').pop() === base) return DOCS[k];
    var um = /unit-0?(\d)\b/.exec(base);
    if (um && DOC_BY_ID['unit-0' + um[1]]) return DOC_BY_ID['unit-0' + um[1]];
    if (/start-here/.test(base)) return DOC_BY_ID.start;
    if (/glossary|cheat/.test(base)) return DOC_BY_ID.glossary;
    if (/experiment/.test(base)) return DOC_BY_ID.experiments;
    if (/workbook|solution/.test(base)) return DOC_BY_ID.workbook;
    return null;
  }
  function labFromText(t) {
    t = String(t || '').toLowerCase();
    var m = /lab[-_ ]?(\d)/.exec(t);
    if (m && +m[1] >= 1 && +m[1] <= 5) return '#/lab/' + m[1];
    if (/quiz|mastery/.test(t)) return '#/quiz';
    if (/dart|bias|precision/.test(t)) return '#/lab/1';
    if (/confound|random|fertili/.test(t)) return '#/lab/2';
    if (/hack|casino|jelly|peek|stopping|multiple/.test(t)) return '#/lab/3';
    if (/chart|simpson|lie|visual/.test(t)) return '#/lab/4';
    if (/replic|drawer|funnel|publication/.test(t)) return '#/lab/5';
    return null;
  }
  function makeResolver(doc) {
    return function (href) {
      href = String(href || '').trim();
      if (!href) return { href: '#', external: false };
      if (/^(https?:|mailto:|tel:)/i.test(href)) return { href: href, external: true };
      if (/^[a-z]+:/i.test(href)) return { href: '#', external: false };
      if (/^#\//.test(href)) return { href: href, external: false };
      var h = href.indexOf('#');
      var pathPart = h >= 0 ? href.slice(0, h) : href;
      var anchor = h >= 0 ? href.slice(h + 1) : '';
      if (!pathPart) return { href: docHref(doc.id, anchor), external: false };
      var p;
      try { p = decodeURIComponent(pathPart); } catch (e) { p = pathPart; }
      var resolved = normPath(dirname(doc.path || '') + '/' + p);
      if (/(^|\/)index\.html?$/i.test(resolved) || /^interactive$/i.test(resolved)) return { href: labFromText(anchor) || '#/home', external: false };
      if (/\.md$/i.test(resolved)) { var d = findDoc(resolved); if (d) return { href: docHref(d.id, anchor), external: false }; }
      return { href: '../' + resolved + (anchor ? '#' + anchor : ''), external: true };
    };
  }

  /* ------------------------------------------------------------------ *
   * 7. Progress (finished chapters) and theme
   * ------------------------------------------------------------------ */
  var PROG_KEY = 'edc-progress-v1';
  function getProgress() {
    var p = store.get(PROG_KEY, null);
    if (!p || typeof p !== 'object') p = {};
    if (!p.done || typeof p.done !== 'object') p.done = {};
    return p;
  }
  function setDone(id, val) {
    var p = getProgress();
    if (val) p.done[id] = true; else delete p.done[id];
    store.set(PROG_KEY, p);
  }
  function setTheme(t) {
    document.documentElement.setAttribute('data-theme', t);
    try { window.localStorage.setItem('edc-theme', t); } catch (e) { /* storage blocked: theme still applies for this visit */ }
    try { window.dispatchEvent(new CustomEvent('edc-theme', { detail: t })); } catch (e) { /* very old browser */ }
  }

  /* ------------------------------------------------------------------ *
   * 8. Sidebar
   * ------------------------------------------------------------------ */
  function navLink(href, key, ico, label, extra) {
    return '<a class="nav-link" href="' + esc(href) + '" data-key="' + esc(key) + '">' + ico + '<span class="nav-label">' + esc(label) + '</span>' + (extra || '') + '</a>';
  }
  function buildSidebar() {
    var done = getProgress().done;
    var h = '<div class="nav-section">' +
      navLink('#/home', 'home', '<span class="nav-ico">\u2302</span>', 'Lab Home') +
      navLink(docHref('start'), 'doc:start', '<span class="nav-ico">\uD83E\uDDED</span>', 'Course Overview', done.start ? '<span class="nav-check" title="Finished">\u2713</span>' : '') +
      '</div>';
    var units = '', lastPart = null;
    DOCS.forEach(function (d) {
      if (d.group !== 'unit') return;
      if (d.part !== lastPart) { units += '<div class="nav-part">' + esc(String(d.part || '').replace(/:\s*/, ' \u00B7 ')) + '</div>'; lastPart = d.part; }
      units += navLink(docHref(d.id), 'doc:' + d.id, '<span class="nav-num">' + d.unit + '</span>', d.short || shortTitle(d),
        (done[d.id] ? '<span class="nav-check" title="Finished">\u2713</span>' : '') + (d.missing ? '<span class="nav-missing">soon</span>' : ''));
    });
    h += '<div class="nav-section"><div class="nav-heading">8 Units</div>' + units + '</div>';
    h += '<div class="nav-section"><div class="nav-heading">5 Interactive Labs</div>' + labList().map(function (L) {
      return navLink('#/lab/' + L.id, 'lab:' + L.id, '<span class="nav-ico">' + L.icon + '</span>', L.short);
    }).join('') + '</div>';
    h += '<div class="nav-section"><div class="nav-heading">3 Reference Guides</div>' + DOCS.filter(function (d) { return d.group === 'reference'; }).map(function (d) {
      return navLink(docHref(d.id), 'doc:' + d.id, '<span class="nav-ico">' + (d.icon || '\uD83D\uDCC4') + '</span>', d.short || d.title,
        (done[d.id] ? '<span class="nav-check">\u2713</span>' : '') + (d.missing ? '<span class="nav-missing">soon</span>' : ''));
    }).join('') + '</div>';
    h += '<div class="nav-section"><div class="nav-heading">Practice</div>' + navLink('#/quiz', 'quiz', '<span class="nav-ico">\uD83C\uDFC6</span>', 'Mastery Quiz Trainer') + '</div>';
    var total = DOCS.filter(function (d) { return d.group !== 'reference' || FALLBACK.some(function (f) { return f.id === d.id; }); }).length;
    var finished = DOCS.filter(function (d) { return done[d.id]; }).length;
    h += '<div class="nav-progress">Chapters finished: <b>' + finished + ' / ' + total + '</b><div class="bar"><span style="width:' + (total ? Math.round(100 * finished / total) : 0) + '%"></span></div></div>';
    $('#sidebar').innerHTML = h;
    updateNavActive();
  }
  function routeKey(r) {
    if (!r) return 'home';
    if (r.name === 'doc') return 'doc:' + r.id;
    if (r.name === 'lab') return 'lab:' + r.id;
    return r.name;
  }
  function updateNavActive() {
    var key = routeKey(current);
    $$('#sidebar .nav-link').forEach(function (a) {
      var on = a.getAttribute('data-key') === key;
      a.classList.toggle('active', on);
      if (on) a.setAttribute('aria-current', 'page'); else a.removeAttribute('aria-current');
    });
  }

  /* ------------------------------------------------------------------ *
   * 9. Views
   * ------------------------------------------------------------------ */
  var current = null, cleanupView = null, tocObserver = null;
  function view() { return $('#view'); }
  function setCrumb(t) { $('#crumb').textContent = t || ''; document.title = (t ? t + ' \u2014 ' : '') + 'Empirical Data Craft'; }
  function setToc(on) { $('.layout').classList.toggle('no-toc', !on); if (!on) $('#toc').innerHTML = ''; }

  function tile(href, ico, title, text, foot, extraCls) {
    return '<a class="card tile ' + (extraCls || '') + '" href="' + esc(href) + '"><div class="tile-top"><span class="tile-ico">' + ico + '</span>' + (foot && foot.badge ? foot.badge : '') + '</div><h3>' + title + '</h3><p>' + text + '</p>' + (foot && foot.text ? '<div class="tile-foot">' + foot.text + '</div>' : '') + '</a>';
  }

  function renderHome() {
    setCrumb('Lab Home');
    setToc(false);
    var prog = getProgress(), done = prog.done;
    var quiz = store.get(QUIZ_KEY, null);
    var mastered = 0;
    if (quiz && quiz.results) Object.keys(quiz.results).forEach(function (k) { if (quiz.results[k] && quiz.results[k].correct) mastered++; });
    var last = prog.last && DOC_BY_ID[prog.last] ? DOC_BY_ID[prog.last] : null;
    var finished = FALLBACK.filter(function (f) { return done[f.id]; }).length;
    var notice = '';
    if (!HAS_DATA) notice = '<div class="notice"><b>Chapters not bundled yet.</b> The labs and quiz work right now. To read the chapters offline, run <code>python interactive/build_bundle.py</code> in the course folder and refresh.</div>';
    else if (RAW.presentCount < RAW.expectedCount) notice = '<div class="notice"><b>' + RAW.presentCount + ' of ' + RAW.expectedCount + ' chapters bundled.</b> Missing chapters are marked \u201Csoon\u201D in the sidebar.</div>';
    var loop = ['Question', 'Operationalize', 'Design', 'Measure', 'Clean & Document', 'Explore & Analyze', 'Stress-Test', 'Replicate & Share'];
    var h = '<section class="card hero"><span class="pill accent">5. Empirical Data Craft &amp; Experimental Practice</span>' +
      '<h1>Welcome to your lab notebook, Ryan.</h1>' +
      '<p>This is where messy reality gets turned into trustworthy knowledge. Read a chapter in small bites, then jump into a lab and <em>break things on purpose</em> to see how evidence can fool us \u2014 and how good craft protects us.</p>' +
      '<div class="loop" aria-label="The Golden Loop of empirical craft">' + loop.map(function (s, k) { return '<span class="step">' + esc(s) + '</span>' + (k < loop.length - 1 ? '<span class="arrow">\u2192</span>' : '<span class="arrow">\u21BA</span>'); }).join('') + '</div>' +
      '<div class="btn-row"><a class="btn primary" href="' + docHref('start') + '">Start with the Course Overview</a>' +
      (last ? '<a class="btn" href="' + docHref(last.id) + '">Continue: ' + esc(last.short || shortTitle(last)) + '</a>' : '<a class="btn" href="#/lab/1">Try Lab 1 first \uD83C\uDFAF</a>') + '</div></section>' + notice +
      '<div class="stats-strip"><div class="card"><b>' + finished + ' / 12</b><span>chapters finished</span></div><div class="card"><b>5</b><span>interactive labs</span></div><div class="card"><b>' + mastered + ' / ' + QUESTIONS.length + '</b><span>quiz questions mastered</span></div><div class="card"><b>~15 min</b><span>per bite-sized session</span></div></div>';
    h += '<div class="section-title"><h2>The 8 Units</h2><span>4 parts \u00B7 read in order</span></div><div class="grid-cards">' +
      DOCS.filter(function (d) { return d.group === 'unit'; }).map(function (d) {
        var mins = d.stats && d.stats.minutes ? d.stats.minutes + ' min read' : '';
        return tile(docHref(d.id), '<b>' + d.unit + '</b>', esc(shortTitle(d)), esc(String(d.part || '').replace(/^Part [IV]+:\s*/, '')),
          { text: (mins ? '\u23F1 ' + mins : '') + (done[d.id] ? ' <span class="pill teal">\u2713 finished</span>' : '') + (d.missing ? ' <span class="pill">coming soon</span>' : '') }, done[d.id] ? 'done' : '');
      }).join('') + '</div>';
    h += '<div class="section-title"><h2>Interactive Labs</h2><span>sliders, simulations &amp; missions</span></div><div class="grid-cards">' +
      labList().map(function (L) {
        return tile('#/lab/' + L.id, L.icon, 'Lab ' + L.id + ': ' + esc(L.title || L.short), esc(L.blurb || ''), { text: 'Pairs with Unit ' + (L.units || []).join(' & ') });
      }).join('') + '</div>';
    h += '<div class="section-title"><h2>Reference &amp; Practice</h2><span>look things up, build things, test yourself</span></div><div class="grid-cards">' +
      DOCS.filter(function (d) { return d.group === 'reference'; }).map(function (d) {
        var blurbs = { glossary: 'Plain-English A\u2013Z terms, decision cheat sheets and mini-formulas.', experiments: '8 safe household experiments \u2014 one hands-on lab per unit.', workbook: 'Tiered practice from quick checks to full design challenges, with solutions.' };
        return tile(docHref(d.id), d.icon || '\uD83D\uDCC4', esc(d.short || d.title), esc(blurbs[d.id] || ''), { text: d.missing ? '<span class="pill">coming soon</span>' : '' });
      }).join('') +
      tile('#/quiz', '\uD83C\uDFC6', 'Mastery Quiz Trainer', QUESTIONS.length + ' questions and flaw hunts across all 8 units, with instant explanations.', { text: mastered + ' mastered so far' }) + '</div>';
    view().innerHTML = h;
  }

  function relatedLabsFor(docId) {
    var d = DOC_BY_ID[docId];
    if (!d) return [];
    if (docId === 'start') return labList();
    if (!d.unit) return [];
    return labList().filter(function (L) { return (L.units || []).indexOf(d.unit) >= 0; });
  }
  function readingOrder() { return DOCS.filter(function (d) { return FALLBACK.some(function (f) { return f.id === d.id; }); }); }

  function renderDoc(r) {
    var doc = DOC_BY_ID[r.id];
    setToc(false);
    if (!doc) {
      setCrumb('Not found');
      view().innerHTML = '<div class="card hero"><h1>Chapter not found</h1><p>That link points to a chapter this notebook does not know about.</p><div class="btn-row"><a class="btn primary" href="#/home">Back to Lab Home</a></div></div>';
      return;
    }
    var res;
    try { res = renderMarkdown(doc.markdown || '', { resolve: makeResolver(doc) }); }
    catch (e) {
      if (window.console) console.error('Markdown render failed', e);
      res = { html: '<pre class="dg-raw">' + esc(doc.markdown || '') + '</pre>' };
    }
    var done = getProgress().done;
    var meta = '<div class="doc-meta">' +
      (doc.part ? '<span class="pill accent">' + esc(String(doc.part).split(':')[0]) + '</span>' : (doc.group === 'reference' ? '<span class="pill teal">Reference guide</span>' : '<span class="pill accent">Overview</span>')) +
      (doc.stats && doc.stats.minutes ? '<span>\u23F1 ~' + doc.stats.minutes + ' min read</span>' : '') +
      (doc.stats && doc.stats.words ? '<span>\u00B7 ' + Number(doc.stats.words).toLocaleString() + ' words</span>' : '') +
      '</div>';
    var order = readingOrder(), idx = order.indexOf(doc);
    var prev = idx > 0 ? order[idx - 1] : null, next = idx >= 0 && idx < order.length - 1 ? order[idx + 1] : null;
    var labs = relatedLabsFor(doc.id);
    var footer = '<footer class="doc-footer">' +
      '<label class="complete-toggle' + (done[doc.id] ? ' is-done' : '') + '"><input type="checkbox" id="complete-box"' + (done[doc.id] ? ' checked' : '') + '> <span>' + (done[doc.id] ? 'Finished \u2014 nice work!' : 'Mark this chapter as finished') + '</span></label>' +
      (labs.length ? '<div class="related"><h3>Practice it in the lab</h3><div class="grid-cards">' + labs.map(function (L) {
        return tile('#/lab/' + L.id, L.icon, 'Lab ' + L.id + ': ' + esc(L.title || L.short), esc(L.blurb || ''), null);
      }).join('') + '</div></div>' : '') +
      '<nav class="pager" aria-label="Chapter navigation">' +
      (prev ? '<a class="card prev" href="' + docHref(prev.id) + '"><small>\u2190 Previous</small>' + esc(prev.short || shortTitle(prev)) + '</a>' : '') +
      (next ? '<a class="card next" href="' + docHref(next.id) + '"><small>Next \u2192</small>' + esc(next.short || shortTitle(next)) + '</a>' : '') +
      '</nav></footer>';
    view().innerHTML = '<article class="doc">' + meta + '<div class="md">' + res.html + '</div>' + footer + '</article>';
    setCrumb(doc.short || shortTitle(doc));
    var box = $('#complete-box');
    if (box) box.addEventListener('change', function () {
      setDone(doc.id, box.checked);
      var lab = box.parentNode;
      lab.classList.toggle('is-done', box.checked);
      lab.querySelector('span').textContent = box.checked ? 'Finished \u2014 nice work!' : 'Mark this chapter as finished';
      buildSidebar();
    });
    var p = getProgress(); p.last = doc.id; store.set(PROG_KEY, p);
    buildToc();
  }

  function buildToc() {
    if (tocObserver) { tocObserver.disconnect(); tocObserver = null; }
    var heads = $$('.md h2');
    if (heads.length < 2) { setToc(false); return; }
    setToc(true);
    var docId = current && current.id;
    $('#toc').innerHTML = '<div class="toc-title">On this page</div>' + heads.map(function (h) {
      return '<a href="' + docHref(docId, h.id) + '" data-target="' + esc(h.id) + '">' + esc(h.textContent) + '</a>';
    }).join('');
    if ('IntersectionObserver' in window) {
      tocObserver = new IntersectionObserver(function (entries) {
        entries.forEach(function (en) {
          if (!en.isIntersecting) return;
          $$('#toc a').forEach(function (a) { a.classList.toggle('active', a.getAttribute('data-target') === en.target.id); });
        });
      }, { rootMargin: '-15% 0px -70% 0px' });
      heads.forEach(function (h) { tocObserver.observe(h); });
    }
  }
  function scrollToAnchor(anchor) {
    if (!anchor) return;
    var trimmed = anchor.replace(/^-+|-+$/g, '');
    var el = document.getElementById(anchor) || document.getElementById(slugify(anchor)) ||
      (trimmed && document.getElementById(trimmed)) || document.getElementById('-' + trimmed);
    if (!el) return;
    var p = el.parentNode;
    while (p && p !== document.body) { if (p.tagName === 'DETAILS') p.open = true; p = p.parentNode; }
    el.scrollIntoView({ block: 'start' });
  }

  function renderLab(id) {
    var meta = labList().filter(function (L) { return L.id === id; })[0];
    setToc(false);
    view().className = 'view wide';
    if (!meta) { view().innerHTML = '<div class="card hero"><h1>Lab not found</h1><div class="btn-row"><a class="btn primary" href="#/home">Back home</a></div></div>'; return; }
    setCrumb('Lab ' + id + ': ' + meta.short);
    var units = (meta.units || []).map(function (u) { return DOC_BY_ID[unitDocId(u)]; }).filter(Boolean);
    var nextLab = labList().filter(function (L) { return L.id === id + 1; })[0];
    view().innerHTML = '<div id="lab-root"></div><div class="lab-footer"><div class="section-title"><h2>Read the theory behind this lab</h2><span>then come back and test it</span></div><div class="grid-cards">' +
      units.map(function (d) { return tile(docHref(d.id), '<b>' + d.unit + '</b>', esc(shortTitle(d)), esc(String(d.part || '')), null); }).join('') +
      (nextLab ? tile('#/lab/' + nextLab.id, nextLab.icon, 'Next: Lab ' + nextLab.id, esc(nextLab.title || nextLab.short), null) : tile('#/quiz', '\uD83C\uDFC6', 'Mastery Quiz Trainer', 'Check what stuck with ' + QUESTIONS.length + ' questions.', null)) +
      '</div></div>';
    if (!window.Labs || typeof window.Labs.mount !== 'function') {
      $('#lab-root').innerHTML = '<div class="notice">labs.js did not load, so this lab cannot start. Make sure <code>labs.js</code> sits next to <code>index.html</code>.</div>';
      return;
    }
    try { cleanupView = window.Labs.mount(id, $('#lab-root')) || null; }
    catch (e) {
      if (window.console) console.error(e);
      $('#lab-root').innerHTML = '<div class="notice">This lab hit an error while starting: ' + esc(e && e.message) + '</div>';
    }
  }

  /* ------------------------------------------------------------------ *
   * 10. Mastery Quiz Trainer
   * ------------------------------------------------------------------ */
  var QUIZ_KEY = 'edc-quiz-v1';
  var QUESTIONS = [
    { id: 'u1-sharp', unit: 1, topic: 'Sharp questions', type: 'mcq',
      q: 'Ryan wonders: \u201CDoes music help you study?\u201D Which version is the sharpest, most testable empirical question?',
      options: ['Is music good for your brain?',
        'Do students who study 20 vocabulary words while hearing lyric-free music score higher on a 20-word quiz the next day than students who study in silence?',
        'Does music make studying more fun?',
        'Is classical music the best kind of music for everyone?'],
      answer: 1,
      explain: 'A sharp question names **who** (students), the **treatment** (lyric-free music vs. silence), the **operational outcome** (score on a 20-word quiz) and **when** it is measured (the next day). The others are vague, about opinions, or impossible to measure.' },
    { id: 'u1-noir', unit: 1, topic: 'Levels of measurement', type: 'mcq',
      q: 'Today is 20\u00B0C and yesterday was 10\u00B0C. Why is it WRONG to say today is \u201Ctwice as hot\u201D?',
      options: ['Celsius is an interval scale: 0\u00B0C is not \u201Cno heat at all,\u201D so ratios are meaningless',
        'Thermometers are never accurate enough to compare days',
        'Temperature is a nominal (category) variable',
        'You would need a much bigger sample size'],
      answer: 0,
      explain: 'Ratios like \u201Ctwice as\u201D need a **true zero** (a ratio scale). 0\u00B0C is just where water freezes. In kelvin, 20\u00B0C = 293.15 K and 10\u00B0C = 283.15 K, which is only about 3.5% warmer.' },
    { id: 'u1-goodhart', unit: 1, topic: "Goodhart's Law", type: 'mcq',
      q: 'A school rewards classes only for the number of books students log as \u201Cread.\u201D Logs explode, but reading skill stays flat. This is a textbook case of\u2026',
      options: ["Goodhart's Law: when a measure becomes a target, it stops being a good measure", 'Regression to the mean', "Simpson's paradox", 'The placebo effect'],
      answer: 0,
      explain: 'The proxy (books logged) got gamed once it became the target \u2014 just like the cobra-bounty story. Good craft uses several measures and checks that the proxy still tracks the real construct (reading skill).' },
    { id: 'u2-scale', unit: 2, topic: 'Accuracy vs. precision', type: 'mcq',
      q: "Ryan's bathroom scale always reads exactly 1.5 kg too heavy, and gives the same number every time he steps on it. The scale is\u2026",
      options: ['Precise but biased (not accurate)', 'Accurate but imprecise', 'Both accurate and precise', 'Imprecise because of random noise'],
      answer: 0,
      explain: 'Same number every time = **high precision** (low noise). Always +1.5 kg off = **systematic bias** (low trueness). A tare/zero calibration fixes it.' },
    { id: 'u2-se', unit: 2, topic: 'SD vs. SE', type: 'mcq',
      q: 'Reaction-time trials have a standard deviation of $SD = 40$ ms with $n = 16$ trials. What is the standard error of the mean?',
      options: ['10 ms', '2.5 ms', '40 ms', '160 ms'],
      answer: 0,
      explain: '$SE = SD/\\sqrt{n} = 40/\\sqrt{16} = 40/4 = 10$ ms. The SD describes how spread out single trials are; the SE describes how uncertain the **average** is.' },
    { id: 'u2-sqrt', unit: 2, topic: 'The 1/\u221An law', type: 'mcq',
      q: 'To cut the standard error of his average in HALF, Ryan needs to collect\u2026',
      options: ['4\u00D7 as many measurements', '2\u00D7 as many measurements', 'Half as many measurements', 'Nothing \u2014 SE cannot change'],
      answer: 0,
      explain: 'Because $SE = SD/\\sqrt{n}$, halving SE needs $\\sqrt{n}$ to double, so $n$ must grow 4\u00D7. Shrinking SE 10\u00D7 needs 100\u00D7 the data!' },
    { id: 'u2-bias-n', unit: 2, topic: 'Bias vs. noise', type: 'mcq',
      q: 'A stopwatch app always starts 0.2 s late. Ryan averages 500 trials instead of 5. What happens to that 0.2 s error?',
      options: ['It stays: bigger $n$ shrinks random noise, not systematic bias', 'It shrinks to about 0.02 s', 'It disappears completely', 'It doubles'],
      answer: 0,
      explain: 'Averaging cancels **random** errors (they push both ways). A **systematic** offset pushes the same way every time, so the average inherits the full 0.2 s. Only calibration removes it. Try it in Lab 1!' },
    { id: 'u3-random', unit: 3, topic: 'Randomization', type: 'mcq',
      q: 'Why is randomly assigning plants to \u201Cfertilizer\u201D vs. \u201Cno fertilizer\u201D so powerful?',
      options: ['It balances both known AND unknown confounders between the groups, on average',
        'It guarantees the two groups are exactly identical',
        'It makes the fertilizer work better',
        'It means you no longer need a control group'],
      answer: 0,
      explain: 'A coin flip cannot \u201Cprefer\u201D sunny pots, so sunlight (and anything you never thought of) ends up balanced on average. It does not guarantee perfect balance in one small experiment \u2014 that is why blocking helps. See Lab 2.' },
    { id: 'u3-interaction', unit: 3, topic: '2\u00D72 interactions', type: 'mcq',
      q: 'Paper airplane distances (m): Plain fold, no clip = 5; Plain + clip = 6; Dart fold, no clip = 7; Dart + clip = 12. How much bigger is the clip\u2019s effect for the Dart fold than for the Plain fold (the \u201Cdifference of differences\u201D)?',
      options: ['4 m', '0 m', '5 m', '6 m'],
      answer: 0,
      explain: 'Clip effect with Plain fold: $6 - 5 = 1$ m. Clip effect with Dart fold: $12 - 7 = 5$ m. Difference of differences: $5 - 1 = 4$ m. The clip and fold work together (synergy) \u2014 something one-factor-at-a-time testing would miss.' },
    { id: 'u3-hans', unit: 3, topic: 'Blinding', type: 'mcq',
      q: 'Clever Hans the horse seemed to do arithmetic, but was really reading tiny body-language cues from his questioner. Which design feature exposes this fastest?',
      options: ['Blinding: the questioner must not know the correct answer', 'A bigger sample of math problems', 'Asking the questions faster', 'Using a horse of a different breed'],
      answer: 0,
      explain: 'When the questioner did not know the answer, Hans failed. Blinding removes **observer-expectancy** effects; more trials with the same unblinded setup would just repeat the same bias.' },
    { id: 'u4-wald', unit: 4, topic: 'Survivorship bias', type: 'mcq',
      q: 'In WWII, returning bombers had bullet holes mostly on the wings and tail. Abraham Wald advised armoring the engines instead. Why?',
      options: ['Survivorship bias: planes hit in the engines never came back to be counted',
        'Engines are cheaper to armor',
        'The wing data was an outlier',
        'Bullets are attracted to engines'],
      answer: 0,
      explain: 'The sample only contained **survivors**. Holes in returning planes show where a plane can be hit and still fly home; the missing planes were hit elsewhere \u2014 in the engines.' },
    { id: 'u4-power', unit: 4, topic: 'Statistical power', type: 'mcq',
      q: 'Which change does NOT increase statistical power (the chance of detecting a real effect)?',
      options: ['Using a stricter threshold, $\\alpha = 0.01$ instead of $0.05$', 'A larger true effect', 'A bigger sample size', 'A less noisy measurement'],
      answer: 0,
      explain: 'A stricter $\\alpha$ protects against false positives but makes it **harder** to call a real effect significant, so power drops. The other three are the classic levers that raise power.' },
    { id: 'u4-did', unit: 4, topic: 'Difference-in-differences', type: 'mcq',
      q: 'Town A builds a bike lane. Yearly accidents in A go 50 \u2192 40. Comparison Town B (no lane) goes 60 \u2192 55. What is the difference-in-differences estimate of the lane\u2019s effect?',
      options: ['\u22125 accidents', '\u221210 accidents', '\u221215 accidents', '+5 accidents'],
      answer: 0,
      explain: 'Change in A: $40 - 50 = -10$. Change in B (the background trend): $55 - 60 = -5$. DiD: $-10 - (-5) = -5$ accidents per year, assuming parallel trends.' },
    { id: 'u5-sentinel', unit: 5, topic: 'Missing data codes', type: 'mcq',
      q: 'In a rainfall dataset, missing days were coded as \u2212999 and someone averaged them in. What is the core lesson?',
      options: ['Sentinel codes must be converted to true missing values (NA) before any calculation',
        'Negative rainfall is physically possible',
        'Averages should never be used for rainfall',
        'Missing days should be replaced with 0 mm'],
      answer: 0,
      explain: 'A \u2212999 \u201Cflag\u201D is not a measurement; averaging it in wrecks the mean. And 0 is also wrong \u2014 0 mm means \u201Cmeasured, no rain,\u201D while NA means \u201Cwe do not know.\u201D' },
    { id: 'u5-mnar', unit: 5, topic: 'Missingness mechanisms', type: 'mcq',
      q: 'In a class survey, students with the lowest test scores are the most likely to leave the score question blank. These missing values are\u2026',
      options: ['MNAR \u2014 Missing Not At Random', 'MCAR \u2014 Missing Completely At Random', 'MAR \u2014 Missing At Random (explained by other recorded data)', 'Not a problem if we just delete those rows'],
      answer: 0,
      explain: 'Whether the value is missing depends on the **missing value itself** (low scores hide). Dropping those rows makes the class look smarter than it is \u2014 the very thing you needed to see disappears.' },
    { id: 'u5-tidy', unit: 5, topic: 'Tidy data', type: 'mcq',
      q: 'Which table layout is TIDY for weekly quiz scores?',
      options: ['Columns: student, week, score \u2014 one row per student per week',
        'Columns: student, week1_score, week2_score, week3_score',
        'A spreadsheet where cell colors mark which group each student is in',
        'One column with values like \u201CRyan-week1-87\u201D'],
      answer: 0,
      explain: 'Tidy rules: each **variable** is a column (student, week, score), each **observation** is a row (one student in one week). Week numbers hidden in column names, colors, or glued strings all break the rules.' },
    { id: 'u6-median', unit: 6, topic: 'Mean vs. median', type: 'mcq',
      q: 'Nine people in a coffee shop each earn \\$50,000 a year. A billionaire walks in. What happens?',
      options: ['The mean skyrockets, while the median stays at \\$50,000', 'Both mean and median skyrocket', 'The median skyrockets, the mean barely moves', 'Nothing changes'],
      answer: 0,
      explain: 'The mean adds everyone up, so one extreme value drags it to about \\$100 million. The median is the middle value of the 10 people \u2014 still \\$50,000. Median is **robust**; mean is **sensitive**.' },
    { id: 'u6-simpson', unit: 6, topic: "Simpson's paradox", type: 'mcq',
      q: 'Study Method A beats Method B in BOTH the easy-puzzle group and the hard-puzzle group, yet B wins overall. The most likely explanation is\u2026',
      options: ["A was used mostly on hard puzzles, so its overall rate is dragged down by the group mix (Simpson's paradox)",
        'Someone made an arithmetic mistake',
        'Method B is secretly better',
        'The sample size was too large'],
      answer: 0,
      explain: 'The overall rate is a **weighted** average. If A mostly faces hard puzzles, its overall number looks worse even though it wins inside each group. Compare like with like \u2014 try it in Lab 4!' },
    { id: 'u6-axis', unit: 6, topic: 'Visual lie detection', type: 'mcq',
      q: 'A bar chart shows Brand X battery life 10.2 h vs. Brand Y 10.6 h, but Y\u2019s bar looks 3\u00D7 taller. What trick was used?',
      options: ['A truncated y-axis (starting near 10 h instead of 0)', 'A log scale', 'Too many data points', 'Colorblind-safe colors'],
      answer: 0,
      explain: 'Bar length should be proportional to the value, so bars need a zero baseline. Starting the axis at 10.0 h turns a 3.9% difference into a giant-looking gap (Lie Factor \u2248 51).' },
    { id: 'u7-pvalue', unit: 7, topic: 'What a p-value means', type: 'mcq',
      q: 'A study reports $p = 0.03$. What does that actually mean?',
      options: ['If there were truly no effect, results at least this extreme would turn up about 3% of the time by chance',
        'There is a 3% chance the hypothesis is false',
        'There is a 97% chance the effect is real',
        'The effect is large and important'],
      answer: 0,
      explain: 'A p-value is computed **assuming** no effect. It is not the probability the hypothesis is true or false, and it says nothing about how big or important the effect is.' },
    { id: 'u7-jelly', unit: 7, topic: 'Multiple comparisons', type: 'mcq',
      q: 'You test 20 jelly-bean colors that truly do nothing, each at $\\alpha = 0.05$. What is the chance of at least one false \u201Cdiscovery\u201D?',
      options: ['About 64%', 'Exactly 5%', 'About 20%', '100%'],
      answer: 0,
      explain: '$1 - (1 - 0.05)^{20} = 1 - 0.95^{20} \\approx 1 - 0.358 = 0.642$, about 64%. A Bonferroni correction tests each color at $0.05/20 = 0.0025$ to bring the family-wise rate back near 5%. See Lab 3.' },
    { id: 'u7-risk', unit: 7, topic: 'Relative vs. absolute risk', type: 'mcq',
      q: 'A headline screams that a snack \u201CDOUBLES your risk!\u201D \u2014 from 0.1% to 0.2%. What is the absolute increase?',
      options: ['0.1 percentage points (1 extra case per 1,000 people)', '100 percentage points', '2 percentage points', '50%'],
      answer: 0,
      explain: 'Relative risk = $0.2/0.1 = 2$ (\u201Cdoubles\u201D). Absolute change = $0.2\\% - 0.1\\% = 0.1$ percentage points = 1 extra case per 1,000 people. Always ask for both.' },
    { id: 'u8-repro', unit: 8, topic: 'Reproducible vs. replicable', type: 'mcq',
      q: 'Same data + same analysis code \u2192 same result. In the Turing Way matrix this is called\u2026',
      options: ['Reproducible', 'Replicable', 'Robust', 'Generalizable'],
      answer: 0,
      explain: '**Reproducible** = same data, same analysis. **Replicable** = new data, same protocol. **Robust** = same data, different reasonable analysis. **Generalizable** = new data and new analysis/context.' },
    { id: 'u8-prereg', unit: 8, topic: 'Pre-registration', type: 'mcq',
      q: 'What does it mean to pre-register a study?',
      options: ['Writing down your hypothesis, metric, sample size, stopping rule and analysis plan BEFORE collecting data',
        'Signing up for a science fair before the deadline',
        'Promising never to do exploratory analysis',
        'Publishing only the results that worked'],
      answer: 0,
      explain: 'Pre-registration is \u201Ccalling your shot.\u201D Exploratory surprises are still allowed \u2014 you just label them as exploratory instead of pretending you predicted them.' },
    { id: 'u8-drawer', unit: 8, topic: 'File-drawer effect', type: 'mcq',
      q: 'If journals mostly publish studies with $p < 0.05$, the average effect size in published papers will tend to be\u2026',
      options: ["Bigger than the true effect (the winner's curse)", 'Exactly the true effect', 'Smaller than the true effect', 'Always zero'],
      answer: 0,
      explain: 'Small studies only reach $p < 0.05$ when chance pushed their estimate up. Publish only those and the literature is full of inflated effects. Watch it happen in Lab 5.' },
    { id: 'f-juice', unit: 3, topic: 'Flaw hunt: viral claim', type: 'multi',
      q: 'Viral post: \u201CKids who drank BrainBoost juice scored 15% higher! We tested 12 volunteers at our juice stand who already loved the juice, and stopped testing as soon as the results looked great.\u201D Select ALL real flaws.',
      options: ['Self-selected volunteers who already loved the juice (selection bias)', 'No control group to compare against', 'Stopping the moment results looked good (optional stopping)', 'The sample was far too large', 'Reporting a percentage is always dishonest'],
      answers: [0, 1, 2],
      explain: 'Three real flaws: biased volunteers, nothing to compare against, and peeking/stopping when lucky. Twelve people is far too **small**, not too large, and percentages are fine when the baseline is shown.' },
    { id: 'f-ml', unit: 5, topic: 'Flaw hunt: ML benchmark', type: 'multi',
      q: 'Benchmark claim: \u201C99% accuracy! We scaled and filled in missing values using the FULL dataset, then split into train/test, then tried 40 model settings and reported the best test score.\u201D Select ALL real flaws.',
      options: ['Preprocessing before the split leaks test information into training (data leakage)', 'Picking the best of 40 settings on the test set overfits to it (forking paths)', 'Scaling data is never allowed in science', 'Using a computer makes results unscientific'],
      answers: [0, 1],
      explain: 'Leakage and test-set tuning both inflate the score. Fix: split first, fit preprocessing on training data only, tune on a validation set, and touch the test set once.' },
    { id: 'f-poster', unit: 6, topic: 'Flaw hunt: science-fair poster', type: 'multi',
      q: 'Science-fair poster: plant heights reported as \u201C12.3847 cm\u201D from a school ruler; the bar chart\u2019s y-axis starts at 12 cm; two \u201Cweird\u201D plants were removed without saying why. Select ALL real flaws.',
      options: ['Fake precision \u2014 a ruler cannot resolve 0.0001 cm', 'A truncated y-axis exaggerates small differences', 'Undocumented outlier removal', 'Measuring in centimeters instead of inches'],
      answers: [0, 1, 2],
      explain: 'Report only the digits your instrument can support, give bars a zero baseline, and log every exclusion rule (and show results with and without). The unit system is fine.' },
    { id: 'f-chess', unit: 8, topic: 'Flaw hunt: press release', type: 'multi',
      q: 'Press release: \u201COne study of 14 students proves chess raises IQ by 20 points!\u201D Nine other studies that found nothing were never published. Select ALL real flaws.',
      options: ['File-drawer / publication bias hides the null results', 'A tiny study that \u201Cwins\u201D tends to exaggerate the effect (winner\u2019s curse)', 'One unreplicated study cannot \u201Cprove\u201D anything', 'IQ tests cannot measure anything at all'],
      answers: [0, 1, 2],
      explain: 'Counting all 10 studies tells a very different story. Small samples plus selective publishing inflate effects; a claim needs independent replication. IQ tests do measure something real, even if imperfectly.' }
  ];

  function renderQuiz() {
    setCrumb('Mastery Quiz Trainer');
    setToc(false);
    var saved = store.get(QUIZ_KEY, null);
    if (!saved || typeof saved !== 'object' || !saved.results) saved = { results: {} };
    var S = { filter: 'all', pool: [], pos: 0, picked: [], checked: false, perm: [], right: 0, answered: 0, streak: 0 };

    function save() { store.set(QUIZ_KEY, saved); }
    function shuffle(a) { a = a.slice(); for (var k = a.length - 1; k > 0; k--) { var j = Math.floor(Math.random() * (k + 1)); var t = a[k]; a[k] = a[j]; a[j] = t; } return a; }
    function buildPool() {
      var list = QUESTIONS.filter(function (q) {
        if (S.filter === 'all') return true;
        if (S.filter === 'flaw') return q.type === 'multi';
        if (S.filter === 'missed') return !(saved.results[q.id] && saved.results[q.id].correct);
        return q.unit === +S.filter;
      });
      S.pool = shuffle(list); S.pos = 0; S.right = 0; S.answered = 0; S.streak = 0;
      newQuestion();
    }
    function newQuestion() {
      S.picked = []; S.checked = false;
      var q = S.pool[S.pos];
      S.perm = q ? shuffle(q.options.map(function (o, k) { return k; })) : [];
    }
    function masteredCount() { return QUESTIONS.filter(function (q) { return saved.results[q.id] && saved.results[q.id].correct; }).length; }

    function shell() {
      var chips = [['all', 'All'], ['1', 'Unit 1'], ['2', 'Unit 2'], ['3', 'Unit 3'], ['4', 'Unit 4'], ['5', 'Unit 5'], ['6', 'Unit 6'], ['7', 'Unit 7'], ['8', 'Unit 8'], ['flaw', '\uD83D\uDD0E Flaw Hunts'], ['missed', '\u21BB Not yet mastered']];
      view().innerHTML = '<header class="lab-head"><div class="lab-kicker">Practice \u00B7 all 8 units</div><h1>Mastery Quiz Trainer</h1>' +
        '<p class="lab-lede">' + QUESTIONS.length + ' questions, including multi-answer flaw hunts. Pick an answer, check it, and read the explanation \u2014 that is where the learning happens. Keys: <kbd>1</kbd>\u2013<kbd>5</kbd> to choose, <kbd>Enter</kbd> to check / continue.</p></header>' +
        '<div class="quiz-top" id="q-stats"></div>' +
        '<div class="chips" role="group" aria-label="Question filter">' + chips.map(function (c) { return '<button type="button" class="chip' + (S.filter === c[0] ? ' on' : '') + '" data-filter="' + c[0] + '">' + c[1] + '</button>'; }).join('') + '</div>' +
        '<div class="card q-card" id="q-card" aria-live="polite"></div>' +
        '<section class="panel" style="margin-top:18px"><h3>Topic breakdown (mastered / total)</h3><div class="breakdown" id="q-breakdown"></div>' +
        '<div class="btn-row" style="margin-top:14px"><button type="button" class="btn small ghost" id="q-reset">Reset saved progress</button></div></section>';
    }
    function drawStats() {
      var acc = S.answered ? Math.round(100 * S.right / S.answered) + '%' : '\u2014';
      $('#q-stats').innerHTML =
        '<div class="stat accent"><div class="stat-label">Mastered overall</div><div class="stat-val">' + masteredCount() + ' / ' + QUESTIONS.length + '</div></div>' +
        '<div class="stat"><div class="stat-label">This round</div><div class="stat-val">' + S.right + ' / ' + S.answered + '</div></div>' +
        '<div class="stat"><div class="stat-label">Accuracy</div><div class="stat-val">' + acc + '</div></div>' +
        '<div class="stat ' + (S.streak >= 3 ? 'good' : '') + '"><div class="stat-label">Streak</div><div class="stat-val">' + S.streak + (S.streak >= 3 ? ' \uD83D\uDD25' : '') + '</div></div>';
    }
    function drawBreakdown() {
      var rows = [];
      for (var u = 1; u <= 8; u++) {
        var qs = QUESTIONS.filter(function (q) { return q.unit === u; });
        var m = qs.filter(function (q) { return saved.results[q.id] && saved.results[q.id].correct; }).length;
        var d = DOC_BY_ID[unitDocId(u)];
        rows.push('<div class="bd-row"><span class="lbl">Unit ' + u + ' \u00B7 ' + esc(d ? d.short : '') + '</span><div class="bd-track"><span style="width:' + (qs.length ? Math.round(100 * m / qs.length) : 0) + '%"></span></div><span class="val">' + m + '/' + qs.length + '</span></div>');
      }
      var fl = QUESTIONS.filter(function (q) { return q.type === 'multi'; });
      var fm = fl.filter(function (q) { return saved.results[q.id] && saved.results[q.id].correct; }).length;
      rows.push('<div class="bd-row"><span class="lbl">\uD83D\uDD0E Flaw hunts</span><div class="bd-track"><span style="width:' + Math.round(100 * fm / fl.length) + '%"></span></div><span class="val">' + fm + '/' + fl.length + '</span></div>');
      $('#q-breakdown').innerHTML = rows.join('');
    }
    function isCorrect(q) {
      if (q.type === 'multi') {
        var a = q.answers.slice().sort().join(','), b = S.picked.slice().sort().join(',');
        return a === b;
      }
      return S.picked[0] === q.answer;
    }
    function drawCard() {
      var card = $('#q-card');
      var q = S.pool[S.pos];
      if (!S.pool.length) {
        card.innerHTML = '<div class="quiz-done"><div class="big">\uD83C\uDF89</div><h2>Nothing left in this filter</h2><p class="muted">You have mastered every question here. Pick another filter above.</p></div>';
        return;
      }
      if (!q) {
        var pct = S.answered ? Math.round(100 * S.right / S.answered) : 0;
        card.innerHTML = '<div class="quiz-done"><div class="big">' + S.right + ' / ' + S.answered + '</div><h2>' + (pct >= 85 ? 'Outstanding craft! \uD83C\uDFC6' : pct >= 60 ? 'Solid work \u2014 keep sharpening! \uD83D\uDCAA' : 'Great start \u2014 every miss is a lesson. \uD83C\uDF31') + '</h2>' +
          '<p class="muted">Round accuracy: ' + pct + '%. Review the chapters for any topic below 100%, then retry.</p><div class="btn-row" style="justify-content:center;margin-top:14px"><button type="button" class="btn primary" id="q-again">Shuffle &amp; play again</button><button type="button" class="btn" id="q-missed">Retry not-yet-mastered</button></div></div>';
        $('#q-again').onclick = function () { buildPool(); drawAll(); };
        $('#q-missed').onclick = function () { S.filter = 'missed'; shell(); bindShell(); buildPool(); drawAll(); };
        return;
      }
      var multi = q.type === 'multi';
      var ok = S.checked ? isCorrect(q) : null;
      var correctSet = multi ? q.answers : [q.answer];
      var d = DOC_BY_ID[unitDocId(q.unit)];
      var h = '<div class="q-progress"><span style="width:' + Math.round(100 * S.pos / S.pool.length) + '%"></span></div>' +
        '<div class="q-meta"><span class="pill accent">Unit ' + q.unit + '</span><span class="pill">' + esc(q.topic) + '</span>' + (multi ? '<span class="pill amber">Select all that apply</span>' : '') + '<span>Question ' + (S.pos + 1) + ' of ' + S.pool.length + '</span></div>' +
        '<p class="q-text">' + renderInline(q.q) + '</p>' +
        (multi ? '<p class="q-hint">There may be more than one correct answer.</p>' : '') +
        '<div class="q-opts" role="' + (multi ? 'group' : 'radiogroup') + '">' + S.perm.map(function (orig, k) {
          var cls = 'q-opt';
          var sel = S.picked.indexOf(orig) >= 0;
          if (S.checked) {
            if (correctSet.indexOf(orig) >= 0) cls += ' correct';
            else if (sel) cls += ' wrong';
          } else if (sel) cls += ' sel';
          return '<button type="button" class="' + cls + '" data-opt="' + orig + '" role="' + (multi ? 'checkbox' : 'radio') + '" aria-checked="' + sel + '"' + (S.checked ? ' disabled' : '') + '><span class="q-key">' + String.fromCharCode(65 + k) + '</span><span>' + renderInline(q.options[orig]) + '</span></button>';
        }).join('') + '</div>' +
        (S.checked ? '<div class="q-feedback ' + (ok ? 'ok' : 'no') + '"><b class="v">' + (ok ? '\u2713 Correct!' : '\u2717 Not quite.') + '</b>' + renderInline(q.explain) +
          (d ? ' <a href="' + docHref(d.id) + '">Review Unit ' + q.unit + ' \u2192</a>' : '') + '</div>' : '') +
        '<div class="q-actions">' + (S.checked
          ? '<button type="button" class="btn primary" id="q-next">' + (S.pos < S.pool.length - 1 ? 'Next question \u2192' : 'See results') + '</button>'
          : '<button type="button" class="btn primary" id="q-check"' + (S.picked.length ? '' : ' disabled') + '>Check answer</button><button type="button" class="btn ghost" id="q-skip">Skip</button>') + '</div>';
      card.innerHTML = h;
      $$('.q-opt', card).forEach(function (b) {
        b.addEventListener('click', function () { pick(+b.getAttribute('data-opt')); });
      });
      var c = $('#q-check'); if (c) c.onclick = check;
      var nx = $('#q-next'); if (nx) nx.onclick = next;
      var sk = $('#q-skip'); if (sk) sk.onclick = function () { S.pool.push(S.pool.splice(S.pos, 1)[0]); newQuestion(); drawCard(); };
    }
    function pick(orig) {
      var q = S.pool[S.pos];
      if (!q || S.checked) return;
      if (q.type === 'multi') {
        var at = S.picked.indexOf(orig);
        if (at >= 0) S.picked.splice(at, 1); else S.picked.push(orig);
      } else S.picked = [orig];
      drawCard();
    }
    function check() {
      var q = S.pool[S.pos];
      if (!q || !S.picked.length || S.checked) return;
      S.checked = true;
      var ok = isCorrect(q);
      S.answered++;
      if (ok) { S.right++; S.streak++; } else S.streak = 0;
      var r = saved.results[q.id] || { tries: 0, correct: false };
      r.tries++; r.correct = ok; r.last = Date.now();
      saved.results[q.id] = r;
      save();
      drawAll();
      var nb = $('#q-next'); if (nb) { try { nb.focus({ preventScroll: true }); } catch (e) { nb.focus(); } }
    }
    function next() { S.pos++; newQuestion(); drawCard(); var card = $('#q-card'); if (card && card.getBoundingClientRect().top < 0) card.scrollIntoView({ block: 'start' }); }
    function drawAll() { drawStats(); drawCard(); drawBreakdown(); }
    function bindShell() {
      $$('.chip[data-filter]').forEach(function (b) {
        b.addEventListener('click', function () {
          S.filter = b.getAttribute('data-filter');
          $$('.chip[data-filter]').forEach(function (x) { x.classList.toggle('on', x === b); });
          buildPool(); drawAll();
        });
      });
      $('#q-reset').onclick = function () {
        if (!window.confirm('Reset all saved quiz progress?')) return;
        saved = { results: {} }; save(); buildPool(); drawAll();
      };
    }
    function onKey(e) {
      if (e.target && /input|textarea|select/i.test(e.target.tagName)) return;
      var q = S.pool[S.pos];
      if (!q) return;
      if (/^[1-5]$/.test(e.key) && !S.checked) {
        var k = +e.key - 1;
        if (k < S.perm.length) { pick(S.perm[k]); e.preventDefault(); }
      } else if (e.key === 'Enter') {
        if (e.target && e.target.tagName === 'BUTTON' && e.target.classList.contains('q-opt')) e.preventDefault();
        if (S.checked) { next(); e.preventDefault(); }
        else if (S.picked.length) { check(); e.preventDefault(); }
      }
    }
    shell(); bindShell(); buildPool(); drawAll();
    document.addEventListener('keydown', onKey);
    cleanupView = function () { document.removeEventListener('keydown', onKey); };
  }

  /* ------------------------------------------------------------------ *
   * 11. Router
   * ------------------------------------------------------------------ */
  function parseRoute() {
    var h = window.location.hash || '', m;
    if ((m = /^#\/doc\/([^?]+)(?:\?s=(.*))?$/.exec(h))) {
      var id, anchor = '';
      try { id = decodeURIComponent(m[1]); } catch (e) { id = m[1]; }
      try { anchor = m[2] ? decodeURIComponent(m[2]) : ''; } catch (e) { anchor = m[2] || ''; }
      return { name: 'doc', id: id, anchor: anchor };
    }
    if ((m = /^#\/lab\/(\d)/.exec(h))) return { name: 'lab', id: +m[1] };
    if (/^#\/quiz/.test(h)) return { name: 'quiz' };
    if ((m = /^#lab-?(\d)/i.exec(h))) return { name: 'lab', id: +m[1] };
    if (/^#quiz/i.test(h)) return { name: 'quiz' };
    return { name: 'home' };
  }
  function route() {
    var r = parseRoute();
    if (current && current.name === 'doc' && r.name === 'doc' && current.id === r.id && $('.md')) {
      current = r;
      closeNav();
      if (r.anchor) scrollToAnchor(r.anchor); else window.scrollTo(0, 0);
      return;
    }
    if (cleanupView) { try { cleanupView(); } catch (e) { /* ignore */ } cleanupView = null; }
    if (tocObserver) { tocObserver.disconnect(); tocObserver = null; }
    current = r;
    closeNav();
    view().className = 'view';
    if (r.name === 'doc') renderDoc(r);
    else if (r.name === 'lab') renderLab(r.id);
    else if (r.name === 'quiz') renderQuiz();
    else renderHome();
    updateNavActive();
    if (r.name === 'doc' && r.anchor) {
      var a = r.anchor;
      window.requestAnimationFrame(function () { scrollToAnchor(a); });
    } else window.scrollTo(0, 0);
    try { $('#main').focus({ preventScroll: true }); } catch (e) { /* ignore */ }
    onScroll();
  }

  /* ------------------------------------------------------------------ *
   * 12. Chrome: mobile nav, theme, reading progress, copy buttons
   * ------------------------------------------------------------------ */
  function openNav() { document.body.classList.add('nav-open'); $('#scrim').hidden = false; $('#menu-toggle').setAttribute('aria-expanded', 'true'); }
  function closeNav() { document.body.classList.remove('nav-open'); $('#scrim').hidden = true; $('#menu-toggle').setAttribute('aria-expanded', 'false'); }
  var scrollTick = false;
  function onScroll() {
    if (scrollTick) return;
    scrollTick = true;
    window.requestAnimationFrame(function () {
      scrollTick = false;
      var el = document.documentElement;
      var max = el.scrollHeight - window.innerHeight;
      var pct = (current && current.name === 'doc' && max > 0) ? Math.min(100, Math.max(0, 100 * window.scrollY / max)) : 0;
      $('#read-progress span').style.width = pct + '%';
    });
  }
  function copyText(text, btn) {
    function done(ok) { btn.textContent = ok ? 'Copied!' : 'Press Ctrl+C'; setTimeout(function () { btn.textContent = 'Copy'; }, 1400); }
    function fallback() {
      try {
        var ta = document.createElement('textarea');
        ta.value = text; ta.style.position = 'fixed'; ta.style.opacity = '0';
        document.body.appendChild(ta); ta.select();
        var ok = document.execCommand('copy');
        document.body.removeChild(ta); done(ok);
      } catch (e) { done(false); }
    }
    if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(text).then(function () { done(true); }, fallback);
    else fallback();
  }

  function init() {
    buildSidebar();
    $('#menu-toggle').addEventListener('click', function () { if (document.body.classList.contains('nav-open')) closeNav(); else openNav(); });
    $('#scrim').addEventListener('click', closeNav);
    $('#theme-toggle').addEventListener('click', function () {
      setTheme(document.documentElement.getAttribute('data-theme') === 'dark' ? 'light' : 'dark');
    });
    document.addEventListener('keydown', function (e) { if (e.key === 'Escape') closeNav(); });
    document.addEventListener('click', function (e) {
      var btn = e.target.closest && e.target.closest('[data-copy]');
      if (btn) {
        var pre = btn.closest('.code-block');
        var code = pre && pre.querySelector('code');
        if (code) copyText(code.textContent, btn);
      }
    });
    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('hashchange', route);
    window.addEventListener('storage', function (e) { if (e.key === PROG_KEY) buildSidebar(); });
    route();
  }

  // Expose the renderers for debugging / testing (harmless, read-only use).
  window.EDC = { renderMarkdown: renderMarkdown, renderInline: renderInline, renderMath: TeX.render, renderMermaid: Mermaid.render, questions: QUESTIONS };

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();
})();
