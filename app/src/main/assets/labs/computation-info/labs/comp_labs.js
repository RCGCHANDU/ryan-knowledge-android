/* ==========================================================================
   Ryan's Complete Computation & Information Theory Guide
   Theory of Computation Interactive Labs (labs/comp_labs.js)
   100% offline vanilla JS — registers on window.CIT_LABS:
     1. 'logic-gates'    (Ch 02)
     2. 'dfa-machine'    (Ch 06)
     3. 'turing-machine' (Ch 08)
     4. 'bigo-race'      (Ch 10)
     5. 'np-coloring'    (Ch 11)
   ========================================================================== */
(function () {
  'use strict';

  window.CIT_LABS = window.CIT_LABS || {};

  // --------------------------------------------------------------------------
  // Shared Styles (base + comp-specific, injected once; Light & Dark safe)
  // --------------------------------------------------------------------------
  function ensureCompLabStyles() {
    if (typeof document === 'undefined') return;
    if (!document.getElementById('cit-labs-style')) {
      var base = document.createElement('style');
      base.id = 'cit-labs-style';
      base.textContent = [
        '.cit-lab { background: var(--surface, #fff); color: var(--text, #1f2430); border: 1px solid var(--border, #d9d4cb); border-radius: var(--radius, 12px); padding: 1.25rem; margin: 1.5rem 0; font-family: var(--font-sans, system-ui, sans-serif); box-sizing: border-box; }',
        '.cit-lab *, .cit-lab *::before, .cit-lab *::after { box-sizing: border-box; }',
        '.cit-lab-head { display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between; gap: 0.6rem; margin-bottom: 0.65rem; }',
        '.cit-lab-title { margin: 0; font-size: 1.15rem; font-weight: 700; color: var(--text, #1f2430); display: flex; align-items: center; gap: 0.5rem; }',
        '.cit-lab-tag { display: inline-block; font-size: 0.72rem; font-weight: 700; text-transform: uppercase; letter-spacing: 0.06em; padding: 0.2rem 0.55rem; border-radius: 999px; background: var(--accent, #3b6cf6); color: #fff; }',
        '.cit-lab-try { background: var(--surface-2, #f1ede6); border-left: 4px solid var(--accent, #3b6cf6); border-radius: 0 calc(var(--radius, 12px) * 0.6) calc(var(--radius, 12px) * 0.6) 0; padding: 0.55rem 0.85rem; margin: 0 0 1rem 0; font-size: 0.92rem; line-height: 1.45; color: var(--text, #1f2430); }',
        '.cit-lab-try strong { color: var(--accent, #3b6cf6); }',
        '.cit-lab-section { background: var(--bg, #faf8f5); border: 1px solid var(--border, #d9d4cb); border-radius: calc(var(--radius, 12px) * 0.8); padding: 0.95rem; margin-top: 0.9rem; }',
        '.cit-lab-section-title { margin: 0 0 0.65rem 0; font-size: 0.96rem; font-weight: 700; color: var(--text, #1f2430); }',
        '.cit-lab-row { display: flex; flex-wrap: wrap; align-items: center; gap: 0.5rem; }',
        '.cit-lab-btn { appearance: none; border: 1px solid var(--border, #d9d4cb); background: var(--surface, #fff); color: var(--text, #1f2430); border-radius: calc(var(--radius, 12px) * 0.6); padding: 0.42rem 0.78rem; font-size: 0.86rem; font-weight: 600; font-family: inherit; cursor: pointer; transition: transform 0.08s ease, border-color 0.15s ease; }',
        '.cit-lab-btn:hover { border-color: var(--accent, #3b6cf6); }',
        '.cit-lab-btn:active { transform: translateY(1px); }',
        '.cit-lab-btn:disabled { opacity: 0.45; cursor: not-allowed; }',
        '.cit-lab-btn-primary { background: var(--accent, #3b6cf6); border-color: var(--accent, #3b6cf6); color: #fff; }',
        '.cit-lab-btn-success { background: var(--success, #16a34a); border-color: var(--success, #16a34a); color: #fff; }',
        '.cit-lab-btn-danger { background: var(--danger, #dc2626); border-color: var(--danger, #dc2626); color: #fff; }',
        '.cit-lab-btn-sm { padding: 0.28rem 0.58rem; font-size: 0.8rem; }',
        '.cit-lab-btn.is-active { background: var(--accent, #3b6cf6); border-color: var(--accent, #3b6cf6); color: #fff; }',
        '.cit-lab-tabs { display: flex; flex-wrap: wrap; gap: 0.45rem; margin-bottom: 0.85rem; border-bottom: 1px solid var(--border, #d9d4cb); padding-bottom: 0.65rem; }',
        '.cit-lab-input { background: var(--surface, #fff); color: var(--text, #1f2430); border: 1px solid var(--border, #d9d4cb); border-radius: calc(var(--radius, 12px) * 0.55); padding: 0.45rem 0.7rem; font-size: 0.94rem; font-family: var(--font-mono, monospace); min-width: 140px; }',
        '.cit-lab-slider { accent-color: var(--accent, #3b6cf6); cursor: pointer; width: 100%; }',
        '.cit-lab-mono { font-family: var(--font-mono, monospace); }',
        '.cit-lab-muted { color: var(--text-muted, #5a6275); font-size: 0.86rem; }',
        '.cit-lab-stats { display: grid; grid-template-columns: repeat(auto-fit, minmax(135px, 1fr)); gap: 0.65rem; margin-top: 0.75rem; }',
        '.cit-lab-stat { background: var(--surface, #fff); border: 1px solid var(--border, #d9d4cb); border-radius: calc(var(--radius, 12px) * 0.65); padding: 0.6rem 0.75rem; }',
        '.cit-lab-stat-label { font-size: 0.74rem; text-transform: uppercase; letter-spacing: 0.05em; color: var(--text-muted, #5a6275); margin-bottom: 0.2rem; }',
        '.cit-lab-stat-val { font-size: 1.15rem; font-weight: 700; font-family: var(--font-mono, monospace); color: var(--text, #1f2430); word-break: break-word; }',
        '.cit-lab-badge { display: inline-flex; align-items: center; gap: 0.3rem; padding: 0.24rem 0.62rem; border-radius: 999px; font-size: 0.8rem; font-weight: 700; background: var(--surface-2, #f1ede6); color: var(--text, #1f2430); border: 1px solid var(--border, #d9d4cb); }',
        '.cit-lab-badge-success { background: var(--success, #16a34a); color: #fff; border-color: transparent; }',
        '.cit-lab-badge-danger { background: var(--danger, #dc2626); color: #fff; border-color: transparent; }',
        '.cit-lab-badge-warning { background: var(--warning, #d97706); color: #fff; border-color: transparent; }',
        '.cit-lab-badge-accent { background: var(--accent, #3b6cf6); color: #fff; border-color: transparent; }',
        '.cit-lab-banner { padding: 0.7rem 0.9rem; border-radius: calc(var(--radius, 12px) * 0.65); border: 1px solid var(--border, #d9d4cb); background: var(--surface, #fff); font-size: 0.9rem; line-height: 1.45; margin-top: 0.75rem; }',
        '.cit-lab-banner-success { border-left: 4px solid var(--success, #16a34a); }',
        '.cit-lab-banner-danger { border-left: 4px solid var(--danger, #dc2626); }',
        '.cit-lab-banner-warning { border-left: 4px solid var(--warning, #d97706); }',
        '.cit-lab-banner-accent { border-left: 4px solid var(--accent, #3b6cf6); }',
        '.cit-lab-table-wrap { overflow-x: auto; margin-top: 0.65rem; }',
        '.cit-lab-table { width: 100%; border-collapse: collapse; font-size: 0.85rem; }',
        '.cit-lab-table th, .cit-lab-table td { padding: 0.42rem 0.6rem; border-bottom: 1px solid var(--border, #d9d4cb); text-align: left; }',
        '.cit-lab-table th { font-size: 0.76rem; text-transform: uppercase; letter-spacing: 0.04em; color: var(--text-muted, #5a6275); background: var(--surface-2, #f1ede6); }',
        '.cit-lab-table tr.is-hi td { background: var(--surface-2, #f1ede6); font-weight: 700; color: var(--accent, #3b6cf6); }',
        '.cit-lab-svg-box { width: 100%; overflow-x: auto; background: var(--surface, #fff); border: 1px solid var(--border, #d9d4cb); border-radius: calc(var(--radius, 12px) * 0.65); padding: 0.5rem; margin-top: 0.65rem; }',
        '.cit-lab-svg-box svg { display: block; margin: 0 auto; max-width: 100%; height: auto; }'
      ].join('\n');
      document.head.appendChild(base);
    }

    if (!document.getElementById('cit-comp-labs-style')) {
      var extra = document.createElement('style');
      extra.id = 'cit-comp-labs-style';
      extra.textContent = [
        '.cit-two-col {',
        '  display: grid;',
        '  grid-template-columns: minmax(260px, 1.35fr) minmax(200px, 0.9fr);',
        '  gap: 0.9rem;',
        '  align-items: start;',
        '}',
        '@media (max-width: 720px) { .cit-two-col { grid-template-columns: 1fr; } }',
        /* DFA tape */
        '.cit-dfa-tape {',
        '  display: flex;',
        '  flex-wrap: wrap;',
        '  gap: 4px;',
        '  margin: 0.6rem 0;',
        '  font-family: var(--font-mono, monospace);',
        '}',
        '.cit-dfa-cell {',
        '  width: 30px;',
        '  height: 32px;',
        '  display: inline-flex;',
        '  align-items: center;',
        '  justify-content: center;',
        '  border-radius: 6px;',
        '  border: 1px solid var(--border, #d9d4cb);',
        '  background: var(--surface, #fff);',
        '  font-weight: 700;',
        '  font-size: 0.92rem;',
        '}',
        '.cit-dfa-cell.is-done { opacity: 0.55; background: var(--surface-2, #f1ede6); }',
        '.cit-dfa-cell.is-cur { border: 2px solid var(--accent, #3b6cf6); background: var(--accent, #3b6cf6); color: #fff; transform: scale(1.06); }',
        /* Turing Machine tape */
        '.cit-tm-tape-wrap {',
        '  overflow-x: auto;',
        '  padding: 0.45rem 0.2rem;',
        '  margin: 0.65rem 0;',
        '  background: var(--surface, #fff);',
        '  border: 1px solid var(--border, #d9d4cb);',
        '  border-radius: calc(var(--radius, 12px) * 0.65);',
        '}',
        '.cit-tm-tape {',
        '  display: flex;',
        '  justify-content: center;',
        '  align-items: flex-end;',
        '  gap: 3px;',
        '  min-width: max-content;',
        '  padding: 0 0.5rem;',
        '}',
        '.cit-tm-cell-col {',
        '  display: flex;',
        '  flex-direction: column;',
        '  align-items: center;',
        '  width: 38px;',
        '}',
        '.cit-tm-head-ptr {',
        '  font-size: 0.72rem;',
        '  font-weight: 800;',
        '  color: var(--accent, #3b6cf6);',
        '  height: 18px;',
        '  line-height: 18px;',
        '}',
        '.cit-tm-cell {',
        '  width: 36px;',
        '  height: 40px;',
        '  display: flex;',
        '  align-items: center;',
        '  justify-content: center;',
        '  border-radius: 7px;',
        '  border: 2px solid var(--border, #d9d4cb);',
        '  background: var(--surface-2, #f1ede6);',
        '  color: var(--text, #1f2430);',
        '  font-family: var(--font-mono, monospace);',
        '  font-size: 1.05rem;',
        '  font-weight: 800;',
        '}',
        '.cit-tm-cell.is-blank { color: var(--text-muted, #5a6275); font-weight: 500; }',
        '.cit-tm-cell.is-head {',
        '  border-color: var(--accent, #3b6cf6);',
        '  background: var(--accent, #3b6cf6);',
        '  color: #ffffff;',
        '  box-shadow: 0 0 0 3px var(--surface-2, #f1ede6);',
        '}',
        '.cit-tm-idx {',
        '  font-size: 0.66rem;',
        '  font-family: var(--font-mono, monospace);',
        '  color: var(--text-muted, #5a6275);',
        '  margin-top: 2px;',
        '}',
        '.cit-tm-rules-scroll { max-height: 240px; overflow-y: auto; }',
        '.cit-lab-table tr.is-next td { background: var(--surface-2, #f1ede6); border-left: 3px solid var(--accent-2, #8b5cf6); }',
        /* Trace log */
        '.cit-trace-log {',
        '  margin-top: 0.6rem;',
        '  padding: 0.55rem 0.75rem;',
        '  background: var(--surface-2, #f1ede6);',
        '  border-radius: 8px;',
        '  font-family: var(--font-mono, monospace);',
        '  font-size: 0.8rem;',
        '  max-height: 110px;',
        '  overflow-y: auto;',
        '  line-height: 1.55;',
        '}',
        /* Edge checklist pills for NP coloring */
        '.cit-edge-pills {',
        '  display: flex;',
        '  flex-wrap: wrap;',
        '  gap: 0.35rem;',
        '  margin-top: 0.5rem;',
        '}',
        '.cit-edge-pill {',
        '  font-family: var(--font-mono, monospace);',
        '  font-size: 0.76rem;',
        '  font-weight: 700;',
        '  padding: 0.2rem 0.48rem;',
        '  border-radius: 6px;',
        '  border: 1px solid var(--border, #d9d4cb);',
        '  background: var(--surface, #fff);',
        '}',
        '.cit-edge-pill.is-ok { border-color: var(--success, #16a34a); color: var(--success, #16a34a); }',
        '.cit-edge-pill.is-clash { background: var(--danger, #dc2626); border-color: var(--danger, #dc2626); color: #fff; }',
        '.cit-edge-pill.is-open { color: var(--text-muted, #5a6275); }',
        '.cit-svg-on-solid { fill: #ffffff; }',
        '[data-theme="dark"] .cit-svg-on-solid { fill: #0f172a; }',
        '[data-theme="dark"] .cit-lab-tag,',
        '[data-theme="dark"] .cit-lab-btn-primary,',
        '[data-theme="dark"] .cit-lab-btn-success,',
        '[data-theme="dark"] .cit-lab-btn-danger,',
        '[data-theme="dark"] .cit-lab-btn.is-active,',
        '[data-theme="dark"] .cit-lab-badge-success,',
        '[data-theme="dark"] .cit-lab-badge-danger,',
        '[data-theme="dark"] .cit-lab-badge-warning,',
        '[data-theme="dark"] .cit-lab-badge-accent,',
        '[data-theme="dark"] .cit-dfa-cell.is-cur,',
        '[data-theme="dark"] .cit-tm-cell.is-head,',
        '[data-theme="dark"] .cit-edge-pill.is-clash { color: #0f172a; }'
      ].join('\n');
      document.head.appendChild(extra);
    }
  }

  function escHtml(str) {
    return String(str)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  // ==========================================================================
  // LAB 1: 'logic-gates' (Chapter 02)
  // ==========================================================================
  window.CIT_LABS['logic-gates'] = function (container) {
    ensureCompLabStyles();
    if (!container) return;

    var activeTab = 'gates'; // 'gates' | 'adder'
    var selectedGate = 'AND';
    var inA = 1;
    var inB = 0;

    var faA = 1;
    var faB = 1;
    var faCin = 1;

    var GATES = {
      AND: {
        unary: false,
        eval: function (a, b) { return (a & b) ? 1 : 0; },
        rule: 'Output is 1 ONLY when both A and B are 1.'
      },
      OR: {
        unary: false,
        eval: function (a, b) { return (a | b) ? 1 : 0; },
        rule: 'Output is 1 whenever at least one of A or B is 1.'
      },
      NOT: {
        unary: true,
        eval: function (a) { return a ? 0 : 1; },
        rule: 'Inverter: flips 0 into 1 and 1 into 0.'
      },
      XOR: {
        unary: false,
        eval: function (a, b) { return (a ^ b) ? 1 : 0; },
        rule: 'Exclusive OR: output is 1 when A and B are DIFFERENT.'
      },
      NAND: {
        unary: false,
        eval: function (a, b) { return (a & b) ? 0 : 1; },
        rule: 'NOT-AND (Universal Gate!): output is 0 ONLY when both A and B are 1.'
      }
    };

    container.innerHTML = [
      '<div class="cit-lab" data-lab-id="logic-gates">',
      '  <div class="cit-lab-head">',
      '    <h3 class="cit-lab-title"><span class="cit-lab-tag">Lab 2</span> Logic Gate Explorer &amp; 1-Bit Full Adder</h3>',
      '  </div>',
      '  <p class="cit-lab-try"><strong>Try this!</strong> Flip switches A and B across all 5 gates (watch <strong>NAND</strong> — the universal Lego brick!), then open the <strong>1-Bit Full Adder</strong> tab and add <strong>1 + 1 + 1 = 11₂ (3)</strong>!</p>',
      '  <div class="cit-lab-tabs">',
      '    <button type="button" class="cit-lab-btn is-active" data-tab="gates">1. Logic Gate Explorer</button>',
      '    <button type="button" class="cit-lab-btn" data-tab="adder">2. 1-Bit Full Adder Circuit</button>',
      '  </div>',
      '  <div data-role="body"></div>',
      '</div>'
    ].join('\n');

    var bodyEl = container.querySelector('[data-role="body"]');
    var tabBtns = container.querySelectorAll('[data-tab]');

    function wireColor(val) {
      return val ? 'var(--accent, #3b6cf6)' : 'var(--border, #d9d4cb)';
    }

    function gateShapeSvg(name) {
      if (name === 'AND') {
        return '<path d="M 118 45 L 165 45 A 40 40 0 0 1 165 125 L 118 125 Z" fill="var(--surface-2, #f1ede6)" stroke="var(--text, #1f2430)" stroke-width="2.5" />';
      }
      if (name === 'NAND') {
        return '<path d="M 114 45 L 160 45 A 40 40 0 0 1 160 125 L 114 125 Z" fill="var(--surface-2, #f1ede6)" stroke="var(--text, #1f2430)" stroke-width="2.5" />' +
          '<circle cx="208" cy="85" r="7.5" fill="var(--surface, #fff)" stroke="var(--text, #1f2430)" stroke-width="2.5" />';
      }
      if (name === 'OR') {
        return '<path d="M 114 45 Q 134 85 114 125 L 152 125 Q 186 122 206 85 Q 186 48 152 45 Z" fill="var(--surface-2, #f1ede6)" stroke="var(--text, #1f2430)" stroke-width="2.5" />';
      }
      if (name === 'XOR') {
        return '<path d="M 105 45 Q 125 85 105 125" fill="none" stroke="var(--text, #1f2430)" stroke-width="2.5" stroke-linecap="round" />' +
          '<path d="M 116 45 Q 136 85 116 125 L 154 125 Q 188 122 208 85 Q 188 48 154 45 Z" fill="var(--surface-2, #f1ede6)" stroke="var(--text, #1f2430)" stroke-width="2.5" />';
      }
      // NOT
      return '<polygon points="122,48 122,122 194,85" fill="var(--surface-2, #f1ede6)" stroke="var(--text, #1f2430)" stroke-width="2.5" stroke-linejoin="round" />' +
        '<circle cx="203" cy="85" r="7.5" fill="var(--surface, #fff)" stroke="var(--text, #1f2430)" stroke-width="2.5" />';
    }

    function renderGatesTab() {
      var g = GATES[selectedGate];
      var out = g.eval(inA, inB);

      var gateBtns = ['AND', 'OR', 'NOT', 'XOR', 'NAND'].map(function (gn) {
        return '<button type="button" class="cit-lab-btn cit-lab-btn-sm' + (selectedGate === gn ? ' is-active' : '') + '" data-gate="' + gn + '">' + gn + '</button>';
      }).join('');

      var wireASvg = g.unary
        ? '<line x1="56" y1="85" x2="122" y2="85" stroke="' + wireColor(inA) + '" stroke-width="' + (inA ? 4.5 : 3) + '" />'
        : '<line x1="56" y1="65" x2="124" y2="65" stroke="' + wireColor(inA) + '" stroke-width="' + (inA ? 4.5 : 3) + '" />';
      var wireBSvg = g.unary
        ? ''
        : '<line x1="56" y1="105" x2="124" y2="105" stroke="' + wireColor(inB) + '" stroke-width="' + (inB ? 4.5 : 3) + '" />';

      var switchA = '<g data-toggle="inA" style="cursor:pointer;">' +
        '<rect x="14" y="' + (g.unary ? 67 : 47) + '" width="44" height="36" rx="8" fill="' + (inA ? 'var(--accent, #3b6cf6)' : 'var(--surface-2, #f1ede6)') + '" stroke="var(--border, #d9d4cb)" stroke-width="2" />' +
        '<text x="36" y="' + (g.unary ? 83 : 63) + '" text-anchor="middle" font-size="10" font-weight="700" ' + (inA ? 'class="cit-svg-on-solid"' : 'fill="var(--text-muted, #5a6275)"') + '>A</text>' +
        '<text x="36" y="' + (g.unary ? 97 : 77) + '" text-anchor="middle" font-size="14" font-weight="800" font-family="var(--font-mono, monospace)" ' + (inA ? 'class="cit-svg-on-solid"' : 'fill="var(--text, #1f2430)"') + '>' + inA + '</text>' +
        '</g>';

      var switchB = g.unary ? '' : (
        '<g data-toggle="inB" style="cursor:pointer;">' +
        '<rect x="14" y="87" width="44" height="36" rx="8" fill="' + (inB ? 'var(--accent, #3b6cf6)' : 'var(--surface-2, #f1ede6)') + '" stroke="var(--border, #d9d4cb)" stroke-width="2" />' +
        '<text x="36" y="103" text-anchor="middle" font-size="10" font-weight="700" ' + (inB ? 'class="cit-svg-on-solid"' : 'fill="var(--text-muted, #5a6275)"') + '>B</text>' +
        '<text x="36" y="117" text-anchor="middle" font-size="14" font-weight="800" font-family="var(--font-mono, monospace)" ' + (inB ? 'class="cit-svg-on-solid"' : 'fill="var(--text, #1f2430)"') + '>' + inB + '</text>' +
        '</g>'
      );

      var bulbGlow = out
        ? '<circle cx="288" cy="85" r="28" fill="var(--warning, #d97706)" opacity="0.24" />'
        : '';

      var svgHtml = [
        '<svg viewBox="0 0 335 168" style="max-width:390px;" role="img" aria-label="' + selectedGate + ' logic gate diagram">',
        wireASvg,
        wireBSvg,
        '  <line x1="205" y1="85" x2="266" y2="85" stroke="' + wireColor(out) + '" stroke-width="' + (out ? 4.5 : 3) + '" />',
        gateShapeSvg(selectedGate),
        '  <text x="' + (selectedGate === 'NOT' ? 148 : 156) + '" y="90" text-anchor="middle" font-size="13" font-weight="800" fill="var(--text, #1f2430)">' + selectedGate + '</text>',
        switchA,
        switchB,
        bulbGlow,
        '  <circle cx="288" cy="85" r="20" fill="' + (out ? 'var(--warning, #d97706)' : 'var(--surface-2, #f1ede6)') + '" stroke="' + (out ? 'var(--warning, #d97706)' : 'var(--border, #d9d4cb)') + '" stroke-width="2.5" />',
        '  <text x="288" y="90" text-anchor="middle" font-size="15" font-weight="800" font-family="var(--font-mono, monospace)" ' + (out ? 'class="cit-svg-on-solid"' : 'fill="var(--text-muted, #5a6275)"') + '>' + out + '</text>',
        '  <text x="288" y="122" text-anchor="middle" font-size="11" font-weight="700" fill="var(--text-muted, #5a6275)">OUT = ' + (out ? 'ON (1)' : 'OFF (0)') + '</text>',
        '</svg>'
      ].join('\n');

      // Truth table rows
      var ttRows = '';
      if (g.unary) {
        [0, 1].forEach(function (a) {
          var o = g.eval(a, 0);
          var hi = a === inA;
          ttRows += '<tr class="' + (hi ? 'is-hi' : '') + '" data-set-ab="' + a + ',0" style="cursor:pointer;">' +
            '<td class="cit-lab-mono">' + a + '</td><td class="cit-lab-mono"><strong>' + o + '</strong></td></tr>';
        });
      } else {
        [[0, 0], [0, 1], [1, 0], [1, 1]].forEach(function (pair) {
          var o = g.eval(pair[0], pair[1]);
          var hi = pair[0] === inA && pair[1] === inB;
          ttRows += '<tr class="' + (hi ? 'is-hi' : '') + '" data-set-ab="' + pair[0] + ',' + pair[1] + '" style="cursor:pointer;">' +
            '<td class="cit-lab-mono">' + pair[0] + '</td><td class="cit-lab-mono">' + pair[1] + '</td><td class="cit-lab-mono"><strong>' + o + '</strong></td></tr>';
        });
      }

      bodyEl.innerHTML = [
        '<div class="cit-lab-section" style="margin-top:0;">',
        '  <div class="cit-lab-row" style="justify-content:space-between;margin-bottom:0.6rem;">',
        '    <div class="cit-lab-row">' + gateBtns + '</div>',
        '    <div class="cit-lab-row">',
        '      <button type="button" class="cit-lab-btn cit-lab-btn-sm' + (inA ? ' is-active' : '') + '" data-toggle="inA">Switch A = ' + inA + '</button>',
        g.unary ? '' : '      <button type="button" class="cit-lab-btn cit-lab-btn-sm' + (inB ? ' is-active' : '') + '" data-toggle="inB">Switch B = ' + inB + '</button>',
        '    </div>',
        '  </div>',
        '  <div class="cit-two-col">',
        '    <div>',
        '      <div class="cit-lab-svg-box" style="margin-top:0;">' + svgHtml + '</div>',
        '      <div class="cit-lab-banner cit-lab-banner-accent"><strong>' + selectedGate + ' Rule:</strong> ' + g.rule + '</div>',
        '    </div>',
        '    <div>',
        '      <div class="cit-lab-muted" style="font-weight:700;margin-bottom:0.35rem;">Truth Table (click any row!):</div>',
        '      <table class="cit-lab-table"><thead><tr><th>A</th>' + (g.unary ? '' : '<th>B</th>') + '<th>Out</th></tr></thead><tbody>' + ttRows + '</tbody></table>',
        '    </div>',
        '  </div>',
        '</div>'
      ].join('\n');
    }

    function renderAdderTab() {
      var xor1 = faA ^ faB;
      var and1 = faA & faB;
      var sum = xor1 ^ faCin;
      var and2 = xor1 & faCin;
      var cout = and1 | and2;
      var total = faA + faB + faCin;

      function w(v) { return wireColor(v); }
      function sw(v) { return v ? '3.5' : '2.2'; }

      var svgAdder = [
        '<svg viewBox="0 0 540 250" role="img" aria-label="1-bit Full Adder live circuit">',
        '  <!-- Input wires -->',
        '  <path d="M 62 55 L 146 55" fill="none" stroke="' + w(faA) + '" stroke-width="' + sw(faA) + '" />',
        '  <path d="M 96 55 L 96 155 L 146 155" fill="none" stroke="' + w(faA) + '" stroke-width="' + sw(faA) + '" />',
        '  <circle cx="96" cy="55" r="3.5" fill="' + w(faA) + '" />',
        '  <path d="M 62 85 L 146 85" fill="none" stroke="' + w(faB) + '" stroke-width="' + sw(faB) + '" />',
        '  <path d="M 80 85 L 80 183 L 146 183" fill="none" stroke="' + w(faB) + '" stroke-width="' + sw(faB) + '" />',
        '  <circle cx="80" cy="85" r="3.5" fill="' + w(faB) + '" />',
        '  <path d="M 62 215 L 258 215 L 258 88 L 286 88" fill="none" stroke="' + w(faCin) + '" stroke-width="' + sw(faCin) + '" />',
        '  <path d="M 258 145 L 286 145" fill="none" stroke="' + w(faCin) + '" stroke-width="' + sw(faCin) + '" />',
        '  <circle cx="258" cy="145" r="3.5" fill="' + w(faCin) + '" />',
        '  <!-- Internal wires -->',
        '  <path d="M 218 70 L 286 70" fill="none" stroke="' + w(xor1) + '" stroke-width="' + sw(xor1) + '" />',
        '  <path d="M 240 70 L 240 123 L 286 123" fill="none" stroke="' + w(xor1) + '" stroke-width="' + sw(xor1) + '" />',
        '  <circle cx="240" cy="70" r="3.5" fill="' + w(xor1) + '" />',
        '  <path d="M 218 169 L 382 169 L 382 183 L 404 183" fill="none" stroke="' + w(and1) + '" stroke-width="' + sw(and1) + '" />',
        '  <path d="M 358 134 L 382 134 L 382 160 L 404 160" fill="none" stroke="' + w(and2) + '" stroke-width="' + sw(and2) + '" />',
        '  <!-- Output wires -->',
        '  <path d="M 358 79 L 474 79" fill="none" stroke="' + w(sum) + '" stroke-width="' + sw(sum) + '" />',
        '  <path d="M 464 172 L 474 172" fill="none" stroke="' + w(cout) + '" stroke-width="' + sw(cout) + '" />',
        '  <!-- Gate boxes -->',
        '  <rect x="146" y="46" width="72" height="48" rx="10" fill="var(--surface-2, #f1ede6)" stroke="' + w(xor1) + '" stroke-width="2" />',
        '  <text x="182" y="67" text-anchor="middle" font-size="11" font-weight="800" fill="var(--text, #1f2430)">XOR₁</text>',
        '  <text x="182" y="83" text-anchor="middle" font-size="10" font-family="var(--font-mono, monospace)" fill="var(--text-muted, #5a6275)">out=' + xor1 + '</text>',
        '  <rect x="146" y="145" width="72" height="48" rx="10" fill="var(--surface-2, #f1ede6)" stroke="' + w(and1) + '" stroke-width="2" />',
        '  <text x="182" y="166" text-anchor="middle" font-size="11" font-weight="800" fill="var(--text, #1f2430)">AND₁</text>',
        '  <text x="182" y="182" text-anchor="middle" font-size="10" font-family="var(--font-mono, monospace)" fill="var(--text-muted, #5a6275)">out=' + and1 + '</text>',
        '  <rect x="286" y="55" width="72" height="48" rx="10" fill="var(--surface-2, #f1ede6)" stroke="' + w(sum) + '" stroke-width="2" />',
        '  <text x="322" y="76" text-anchor="middle" font-size="11" font-weight="800" fill="var(--text, #1f2430)">XOR₂</text>',
        '  <text x="322" y="92" text-anchor="middle" font-size="10" font-family="var(--font-mono, monospace)" fill="var(--text-muted, #5a6275)">out=' + sum + '</text>',
        '  <rect x="286" y="110" width="72" height="48" rx="10" fill="var(--surface-2, #f1ede6)" stroke="' + w(and2) + '" stroke-width="2" />',
        '  <text x="322" y="131" text-anchor="middle" font-size="11" font-weight="800" fill="var(--text, #1f2430)">AND₂</text>',
        '  <text x="322" y="147" text-anchor="middle" font-size="10" font-family="var(--font-mono, monospace)" fill="var(--text-muted, #5a6275)">out=' + and2 + '</text>',
        '  <rect x="404" y="148" width="60" height="48" rx="10" fill="var(--surface-2, #f1ede6)" stroke="' + w(cout) + '" stroke-width="2" />',
        '  <text x="434" y="169" text-anchor="middle" font-size="11" font-weight="800" fill="var(--text, #1f2430)">OR</text>',
        '  <text x="434" y="185" text-anchor="middle" font-size="10" font-family="var(--font-mono, monospace)" fill="var(--text-muted, #5a6275)">out=' + cout + '</text>',
        '  <!-- Clickable Input Switches -->',
        '  <g data-toggle="faA" style="cursor:pointer;"><rect x="10" y="38" width="52" height="34" rx="7" fill="' + (faA ? 'var(--accent, #3b6cf6)' : 'var(--surface-2, #f1ede6)') + '" stroke="var(--border, #d9d4cb)" stroke-width="2" /><text x="36" y="59" text-anchor="middle" font-size="12" font-weight="800" font-family="var(--font-mono, monospace)" ' + (faA ? 'class="cit-svg-on-solid"' : 'fill="var(--text, #1f2430)"') + '>A=' + faA + '</text></g>',
        '  <g data-toggle="faB" style="cursor:pointer;"><rect x="10" y="74" width="52" height="34" rx="7" fill="' + (faB ? 'var(--accent, #3b6cf6)' : 'var(--surface-2, #f1ede6)') + '" stroke="var(--border, #d9d4cb)" stroke-width="2" /><text x="36" y="95" text-anchor="middle" font-size="12" font-weight="800" font-family="var(--font-mono, monospace)" ' + (faB ? 'class="cit-svg-on-solid"' : 'fill="var(--text, #1f2430)"') + '>B=' + faB + '</text></g>',
        '  <g data-toggle="faCin" style="cursor:pointer;"><rect x="10" y="198" width="52" height="34" rx="7" fill="' + (faCin ? 'var(--accent, #3b6cf6)' : 'var(--surface-2, #f1ede6)') + '" stroke="var(--border, #d9d4cb)" stroke-width="2" /><text x="36" y="219" text-anchor="middle" font-size="11" font-weight="800" font-family="var(--font-mono, monospace)" ' + (faCin ? 'class="cit-svg-on-solid"' : 'fill="var(--text, #1f2430)"') + '>Cin=' + faCin + '</text></g>',
        '  <!-- Output LEDs -->',
        '  <circle cx="498" cy="79" r="20" fill="' + (sum ? 'var(--success, #16a34a)' : 'var(--surface-2, #f1ede6)') + '" stroke="' + (sum ? 'var(--success, #16a34a)' : 'var(--border, #d9d4cb)') + '" stroke-width="2.5" />',
        '  <text x="498" y="84" text-anchor="middle" font-size="14" font-weight="800" font-family="var(--font-mono, monospace)" ' + (sum ? 'class="cit-svg-on-solid"' : 'fill="var(--text-muted, #5a6275)"') + '>' + sum + '</text>',
        '  <text x="498" y="112" text-anchor="middle" font-size="11" font-weight="700" fill="var(--text, #1f2430)">Sum</text>',
        '  <circle cx="498" cy="172" r="20" fill="' + (cout ? 'var(--warning, #d97706)' : 'var(--surface-2, #f1ede6)') + '" stroke="' + (cout ? 'var(--warning, #d97706)' : 'var(--border, #d9d4cb)') + '" stroke-width="2.5" />',
        '  <text x="498" y="177" text-anchor="middle" font-size="14" font-weight="800" font-family="var(--font-mono, monospace)" ' + (cout ? 'class="cit-svg-on-solid"' : 'fill="var(--text-muted, #5a6275)"') + '>' + cout + '</text>',
        '  <text x="498" y="205" text-anchor="middle" font-size="11" font-weight="700" fill="var(--text, #1f2430)">Cout</text>',
        '</svg>'
      ].join('\n');

      var rows = '';
      for (var mask = 0; mask < 8; mask++) {
        var a = (mask >> 2) & 1;
        var b = (mask >> 1) & 1;
        var c = mask & 1;
        var s = a ^ b ^ c;
        var co = (a & b) | ((a ^ b) & c);
        var isHi = (a === faA && b === faB && c === faCin);
        rows += '<tr class="' + (isHi ? 'is-hi' : '') + '" data-set-fa="' + a + ',' + b + ',' + c + '" style="cursor:pointer;">' +
          '<td class="cit-lab-mono">' + a + '</td><td class="cit-lab-mono">' + b + '</td><td class="cit-lab-mono">' + c + '</td>' +
          '<td class="cit-lab-mono"><strong>' + co + '</strong></td><td class="cit-lab-mono"><strong>' + s + '</strong></td>' +
          '</tr>';
      }

      bodyEl.innerHTML = [
        '<div class="cit-lab-section" style="margin-top:0;">',
        '  <div class="cit-lab-row" style="justify-content:space-between;margin-bottom:0.5rem;">',
        '    <div class="cit-lab-row">',
        '      <button type="button" class="cit-lab-btn cit-lab-btn-sm' + (faA ? ' is-active' : '') + '" data-toggle="faA">A = ' + faA + '</button>',
        '      <button type="button" class="cit-lab-btn cit-lab-btn-sm' + (faB ? ' is-active' : '') + '" data-toggle="faB">B = ' + faB + '</button>',
        '      <button type="button" class="cit-lab-btn cit-lab-btn-sm' + (faCin ? ' is-active' : '') + '" data-toggle="faCin">C_in = ' + faCin + '</button>',
        '    </div>',
        '    <span class="cit-lab-badge cit-lab-badge-accent cit-lab-mono">' + faA + ' + ' + faB + ' + ' + faCin + ' = ' + total + ' (binary ' + cout + '' + sum + '₂)</span>',
        '  </div>',
        '  <div class="cit-lab-svg-box" style="margin-top:0;">' + svgAdder + '</div>',
        '  <div class="cit-lab-table-wrap"><table class="cit-lab-table"><thead><tr><th>A</th><th>B</th><th>C_in</th><th>C_out (2s)</th><th>Sum (1s)</th></tr></thead><tbody>' + rows + '</tbody></table></div>',
        '</div>'
      ].join('\n');
    }

    function render() {
      for (var i = 0; i < tabBtns.length; i++) {
        tabBtns[i].classList.toggle('is-active', tabBtns[i].getAttribute('data-tab') === activeTab);
      }
      if (activeTab === 'gates') renderGatesTab();
      else renderAdderTab();
    }

    var mounted = true;
    var labRoot = container.querySelector('.cit-lab');

    function onClick(e) {
      if (!mounted) return;
      if (labRoot && typeof container.contains === 'function' && !container.contains(labRoot)) {
        cleanup();
        return;
      }
      var tb = e.target.closest('[data-tab]');
      if (tb) { activeTab = tb.getAttribute('data-tab'); render(); return; }
      var gb = e.target.closest('[data-gate]');
      if (gb) { selectedGate = gb.getAttribute('data-gate'); render(); return; }
      var tg = e.target.closest('[data-toggle]');
      if (tg) {
        var which = tg.getAttribute('data-toggle');
        if (which === 'inA') inA ^= 1;
        else if (which === 'inB') inB ^= 1;
        else if (which === 'faA') faA ^= 1;
        else if (which === 'faB') faB ^= 1;
        else if (which === 'faCin') faCin ^= 1;
        render();
        return;
      }
      var ab = e.target.closest('[data-set-ab]');
      if (ab) {
        var p = ab.getAttribute('data-set-ab').split(',');
        inA = parseInt(p[0], 10);
        inB = parseInt(p[1], 10);
        render();
        return;
      }
      var faRow = e.target.closest('[data-set-fa]');
      if (faRow) {
        var f = faRow.getAttribute('data-set-fa').split(',');
        faA = parseInt(f[0], 10);
        faB = parseInt(f[1], 10);
        faCin = parseInt(f[2], 10);
        render();
      }
    }

    function cleanup() {
      if (!mounted) return;
      mounted = false;
      if (typeof container.removeEventListener === 'function') {
        container.removeEventListener('click', onClick);
      }
    }

    container.addEventListener('click', onClick);

    render();
    return cleanup;
  };

  // ==========================================================================
  // LAB 2: 'dfa-machine' (Chapter 06)
  // ==========================================================================
  window.CIT_LABS['dfa-machine'] = function (container) {
    ensureCompLabStyles();
    if (!container) return;

    var DFAS = {
      'even-zeros': {
        name: 'Even number of 0s',
        desc: 'Accepts strings containing 0, 2, 4, ... zeros (ignores 1s!).',
        start: 'q0',
        accept: { q0: true },
        defaultInput: '1010',
        samples: ['1010', '101', '0000', ''],
        states: [
          { id: 'q0', label: 'q0', sub: 'even 0s', x: 165, y: 120 },
          { id: 'q1', label: 'q1', sub: 'odd 0s', x: 375, y: 120 }
        ],
        transitions: {
          q0: { '0': 'q1', '1': 'q0' },
          q1: { '0': 'q0', '1': 'q1' }
        },
        edges: [
          { from: 'q0', to: 'q1', sym: '0', d: 'M 193 105 Q 270 62 347 105', lx: 270, ly: 76 },
          { from: 'q1', to: 'q0', sym: '0', d: 'M 347 135 Q 270 178 193 135', lx: 270, ly: 170 },
          { from: 'q0', to: 'q0', sym: '1', d: 'M 150 92 C 122 36, 208 36, 180 92', lx: 165, ly: 42 },
          { from: 'q1', to: 'q1', sym: '1', d: 'M 360 92 C 332 36, 418 36, 390 92', lx: 375, ly: 42 }
        ]
      },
      'ends-101': {
        name: 'Strings ending in 101',
        desc: 'Accepts any binary string whose last three symbols are "101".',
        start: 'q0',
        accept: { q3: true },
        defaultInput: '10101',
        samples: ['1101', '10101', '1010', '1011'],
        states: [
          { id: 'q0', label: 'q0', sub: '""', x: 85, y: 120 },
          { id: 'q1', label: 'q1', sub: '"1"', x: 210, y: 120 },
          { id: 'q2', label: 'q2', sub: '"10"', x: 335, y: 120 },
          { id: 'q3', label: 'q3', sub: '"101"', x: 460, y: 120 }
        ],
        transitions: {
          q0: { '0': 'q0', '1': 'q1' },
          q1: { '0': 'q2', '1': 'q1' },
          q2: { '0': 'q0', '1': 'q3' },
          q3: { '0': 'q2', '1': 'q1' }
        },
        edges: [
          { from: 'q0', to: 'q0', sym: '0', d: 'M 72 93 C 46 38, 124 38, 98 93', lx: 85, ly: 44 },
          { from: 'q0', to: 'q1', sym: '1', d: 'M 113 120 L 180 120', lx: 147, ly: 111 },
          { from: 'q1', to: 'q1', sym: '1', d: 'M 197 93 C 171 38, 249 38, 223 93', lx: 210, ly: 44 },
          { from: 'q1', to: 'q2', sym: '0', d: 'M 238 120 L 305 120', lx: 272, ly: 111 },
          { from: 'q2', to: 'q0', sym: '0', d: 'M 320 146 Q 210 218 100 146', lx: 210, ly: 197 },
          { from: 'q2', to: 'q3', sym: '1', d: 'M 363 111 Q 397 94 431 111', lx: 397, ly: 93 },
          { from: 'q3', to: 'q2', sym: '0', d: 'M 431 131 Q 397 148 363 131', lx: 397, ly: 155 },
          { from: 'q3', to: 'q1', sym: '1', d: 'M 446 146 Q 335 232 224 146', lx: 335, ly: 207 }
        ]
      },
      'div-by-3': {
        name: 'Binary divisible by 3',
        desc: 'Tracks value mod 3: reading bit b maps remainder r → (2r + b) mod 3!',
        start: 'r0',
        accept: { r0: true },
        defaultInput: '110',
        samples: ['110', '1001', '111', '1111'],
        states: [
          { id: 'r0', label: 'r0', sub: 'rem 0', x: 110, y: 120 },
          { id: 'r1', label: 'r1', sub: 'rem 1', x: 270, y: 120 },
          { id: 'r2', label: 'r2', sub: 'rem 2', x: 430, y: 120 }
        ],
        transitions: {
          r0: { '0': 'r0', '1': 'r1' },
          r1: { '0': 'r2', '1': 'r0' },
          r2: { '0': 'r1', '1': 'r2' }
        },
        edges: [
          { from: 'r0', to: 'r0', sym: '0', d: 'M 96 92 C 68 36, 152 36, 124 92', lx: 110, ly: 42 },
          { from: 'r0', to: 'r1', sym: '1', d: 'M 137 106 Q 190 72 243 106', lx: 190, ly: 82 },
          { from: 'r1', to: 'r0', sym: '1', d: 'M 243 134 Q 190 168 137 134', lx: 190, ly: 162 },
          { from: 'r1', to: 'r2', sym: '0', d: 'M 297 106 Q 350 72 403 106', lx: 350, ly: 82 },
          { from: 'r2', to: 'r1', sym: '0', d: 'M 403 134 Q 350 168 297 134', lx: 350, ly: 162 },
          { from: 'r2', to: 'r2', sym: '1', d: 'M 416 92 C 388 36, 472 36, 444 92', lx: 430, ly: 42 }
        ]
      }
    };

    var presetId = 'div-by-3';
    var inputStr = DFAS[presetId].defaultInput;
    var curState = DFAS[presetId].start;
    var pos = 0;
    var lastEdge = null; // {from, to, sym}
    var trace = ['Start in ' + curState];
    var playTimer = null;

    function stopPlay() {
      if (playTimer !== null) {
        clearInterval(playTimer);
        playTimer = null;
      }
    }

    function resetMachine(newStr) {
      stopPlay();
      if (typeof newStr === 'string') {
        inputStr = newStr.replace(/[^01]/g, '').slice(0, 32);
      }
      var dfa = DFAS[presetId];
      curState = dfa.start;
      pos = 0;
      lastEdge = null;
      trace = ['Start in ' + curState];
    }

    function stepOnce() {
      var dfa = DFAS[presetId];
      if (pos >= inputStr.length) {
        stopPlay();
        return false;
      }
      var sym = inputStr.charAt(pos);
      var next = dfa.transitions[curState][sym];
      lastEdge = { from: curState, to: next, sym: sym };
      trace.push('Step ' + (pos + 1) + ': ' + curState + ' —[' + sym + ']→ ' + next);
      curState = next;
      pos++;
      if (pos >= inputStr.length) stopPlay();
      return true;
    }

    container.innerHTML = [
      '<div class="cit-lab" data-lab-id="dfa-machine">',
      '  <div class="cit-lab-head">',
      '    <h3 class="cit-lab-title"><span class="cit-lab-tag">Lab 6</span> Visual DFA (Finite Automaton) Simulator</h3>',
      '  </div>',
      '  <p class="cit-lab-try"><strong>Try this!</strong> Pick <strong>"Binary divisible by 3"</strong>, enter <strong>"110"</strong> (6) vs <strong>"111"</strong> (7), and step symbol by symbol to see how 3 tiny states compute mod-3 division!</p>',
      '  <div class="cit-lab-section">',
      '    <div class="cit-lab-row" data-role="presets" style="margin-bottom:0.55rem;"></div>',
      '    <div class="cit-lab-muted" data-role="desc" style="margin-bottom:0.65rem;"></div>',
      '    <div class="cit-lab-row">',
      '      <label class="cit-lab-mono" style="font-weight:700;">Input (0/1):</label>',
      '      <input type="text" class="cit-lab-input" data-role="dfa-in" maxlength="32" value="110" aria-label="Binary string for DFA" style="width:170px;" />',
      '      <button type="button" class="cit-lab-btn cit-lab-btn-primary" data-action="step">Step</button>',
      '      <button type="button" class="cit-lab-btn" data-action="play" data-role="play-btn">Play</button>',
      '      <button type="button" class="cit-lab-btn" data-action="run">Run to End</button>',
      '      <button type="button" class="cit-lab-btn" data-action="reset">Reset</button>',
      '    </div>',
      '    <div class="cit-lab-row" data-role="samples" style="margin-top:0.45rem;"></div>',
      '    <div class="cit-dfa-tape" data-role="tape"></div>',
      '    <div class="cit-lab-svg-box" data-role="svg"></div>',
      '    <div data-role="status"></div>',
      '    <div class="cit-trace-log" data-role="trace"></div>',
      '  </div>',
      '</div>'
    ].join('\n');

    var presetsEl = container.querySelector('[data-role="presets"]');
    var descEl = container.querySelector('[data-role="desc"]');
    var dfaIn = container.querySelector('[data-role="dfa-in"]');
    var playBtn = container.querySelector('[data-role="play-btn"]');
    var samplesEl = container.querySelector('[data-role="samples"]');
    var tapeEl = container.querySelector('[data-role="tape"]');
    var svgEl = container.querySelector('[data-role="svg"]');
    var statusEl = container.querySelector('[data-role="status"]');
    var traceEl = container.querySelector('[data-role="trace"]');

    function render() {
      var dfa = DFAS[presetId];
      presetsEl.innerHTML = Object.keys(DFAS).map(function (id) {
        return '<button type="button" class="cit-lab-btn cit-lab-btn-sm' + (id === presetId ? ' is-active' : '') + '" data-preset="' + id + '">' + escHtml(DFAS[id].name) + '</button>';
      }).join('');
      descEl.textContent = dfa.desc;
      if (dfaIn.value !== inputStr) dfaIn.value = inputStr;
      playBtn.textContent = playTimer !== null ? 'Pause' : 'Play';

      samplesEl.innerHTML = '<span class="cit-lab-muted">Try:</span>' + dfa.samples.map(function (s) {
        var extra = (presetId === 'div-by-3' && s.length > 0) ? ' (=' + parseInt(s, 2) + ')' : '';
        return '<button type="button" class="cit-lab-btn cit-lab-btn-sm" data-sample="' + s + '">' + (s === '' ? 'ε (empty)' : s + extra) + '</button>';
      }).join('');

      // Input tape
      if (inputStr.length === 0) {
        tapeEl.innerHTML = '<span class="cit-lab-badge">ε (empty string — 0 symbols)</span>';
      } else {
        var th = '';
        for (var i = 0; i < inputStr.length; i++) {
          var cls = 'cit-dfa-cell' + (i < pos ? ' is-done' : (i === pos ? ' is-cur' : ''));
          th += '<span class="' + cls + '">' + inputStr.charAt(i) + '</span>';
        }
        tapeEl.innerHTML = th;
      }

      // SVG Diagram
      var markerId = 'dfa-arr-' + presetId;
      var markerHiId = 'dfa-arr-hi-' + presetId;
      var startSt = dfa.states[0];
      var edgesSvg = '<line x1="' + (startSt.x - 62) + '" y1="' + startSt.y + '" x2="' + (startSt.x - 32) + '" y2="' + startSt.y + '" stroke="var(--text-muted, #5a6275)" stroke-width="2.2" marker-end="url(#' + markerId + ')" />' +
        '<text x="' + (startSt.x - 50) + '" y="' + (startSt.y - 8) + '" text-anchor="middle" font-size="10" font-weight="700" fill="var(--text-muted, #5a6275)">start</text>';

      for (var ei = 0; ei < dfa.edges.length; ei++) {
        var ed = dfa.edges[ei];
        var isHi = lastEdge && lastEdge.from === ed.from && lastEdge.to === ed.to && lastEdge.sym === ed.sym;
        edgesSvg += '<path d="' + ed.d + '" fill="none" stroke="' + (isHi ? 'var(--accent, #3b6cf6)' : 'var(--text-muted, #5a6275)') + '" stroke-width="' + (isHi ? '3.2' : '2') + '" marker-end="url(#' + (isHi ? markerHiId : markerId) + ')" />';
        edgesSvg += '<circle cx="' + ed.lx + '" cy="' + ed.ly + '" r="10" fill="var(--surface, #fff)" stroke="' + (isHi ? 'var(--accent, #3b6cf6)' : 'var(--border, #d9d4cb)') + '" stroke-width="1.5" />';
        edgesSvg += '<text x="' + ed.lx + '" y="' + (ed.ly + 3.5) + '" text-anchor="middle" font-size="11" font-weight="800" font-family="var(--font-mono, monospace)" fill="' + (isHi ? 'var(--accent, #3b6cf6)' : 'var(--text, #1f2430)') + '">' + ed.sym + '</text>';
      }

      var statesSvg = '';
      for (var si = 0; si < dfa.states.length; si++) {
        var st = dfa.states[si];
        var isCur = st.id === curState;
        var isAcc = !!dfa.accept[st.id];
        if (isCur) {
          statesSvg += '<circle cx="' + st.x + '" cy="' + st.y + '" r="34" fill="var(--accent, #3b6cf6)" opacity="0.2" />';
        }
        statesSvg += '<circle cx="' + st.x + '" cy="' + st.y + '" r="27" fill="' + (isCur ? 'var(--accent, #3b6cf6)' : 'var(--surface-2, #f1ede6)') + '" stroke="' + (isCur ? 'var(--accent, #3b6cf6)' : 'var(--text, #1f2430)') + '" stroke-width="2.3" />';
        if (isAcc) {
          statesSvg += '<circle cx="' + st.x + '" cy="' + st.y + '" r="22" fill="none" stroke="' + (isCur ? 'var(--surface, #fff)' : 'var(--success, #16a34a)') + '" stroke-width="2" />';
        }
        statesSvg += '<text x="' + st.x + '" y="' + (st.y - 1) + '" text-anchor="middle" font-size="13" font-weight="800" font-family="var(--font-mono, monospace)" ' + (isCur ? 'class="cit-svg-on-solid"' : 'fill="var(--text, #1f2430)"') + '>' + st.label + '</text>';
        statesSvg += '<text x="' + st.x + '" y="' + (st.y + 12) + '" text-anchor="middle" font-size="9" ' + (isCur ? 'class="cit-svg-on-solid"' : 'fill="var(--text-muted, #5a6275)"') + '>' + st.sub + '</text>';
      }

      svgEl.innerHTML = [
        '<svg viewBox="0 0 540 235" role="img" aria-label="DFA state diagram">',
        '  <defs>',
        '    <marker id="' + markerId + '" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse"><path d="M 0 1 L 10 5 L 0 9 z" fill="var(--text-muted, #5a6275)" /></marker>',
        '    <marker id="' + markerHiId + '" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse"><path d="M 0 1 L 10 5 L 0 9 z" fill="var(--accent, #3b6cf6)" /></marker>',
        '  </defs>',
        edgesSvg,
        statesSvg,
        '</svg>'
      ].join('\n');

      // Status banner
      var finished = pos >= inputStr.length;
      if (finished) {
        var accepted = !!dfa.accept[curState];
        var decNote = (presetId === 'div-by-3' && inputStr.length > 0)
          ? ' (decimal ' + parseInt(inputStr, 2) + ', remainder ' + (parseInt(inputStr, 2) % 3) + ')'
          : '';
        statusEl.innerHTML = '<div class="cit-lab-banner ' + (accepted ? 'cit-lab-banner-success' : 'cit-lab-banner-danger') + '">' +
          '<span class="cit-lab-badge ' + (accepted ? 'cit-lab-badge-success' : 'cit-lab-badge-danger') + '">' + (accepted ? 'ACCEPTED ✓' : 'REJECTED ✗') + '</span> ' +
          'Ended in state <code>' + curState + '</code>' + decNote + ' — ' +
          (accepted ? 'double-ring accept state!' : 'not an accept state.') + '</div>';
      } else {
        statusEl.innerHTML = '<div class="cit-lab-banner cit-lab-banner-accent">' +
          'Currently in state <strong><code>' + curState + '</code></strong> · Next symbol to read: <strong><code>' + inputStr.charAt(pos) + '</code></strong> (' + (inputStr.length - pos) + ' left).</div>';
      }

      traceEl.innerHTML = trace.map(escHtml).join('<br />');
      traceEl.scrollTop = traceEl.scrollHeight;
    }

    var mounted = true;
    var labRoot = container.querySelector('.cit-lab');

    dfaIn.addEventListener('input', function () {
      if (!mounted) return;
      var clean = dfaIn.value.replace(/[^01]/g, '');
      resetMachine(clean);
      render();
    });

    function onClick(e) {
      if (!mounted) return;
      if (labRoot && typeof container.contains === 'function' && !container.contains(labRoot)) {
        cleanup();
        return;
      }
      var pBtn = e.target.closest('[data-preset]');
      if (pBtn) {
        presetId = pBtn.getAttribute('data-preset');
        resetMachine(DFAS[presetId].defaultInput);
        render();
        return;
      }
      var sBtn = e.target.closest('[data-sample]');
      if (sBtn) {
        resetMachine(sBtn.getAttribute('data-sample'));
        render();
        return;
      }
      var actBtn = e.target.closest('[data-action]');
      if (!actBtn) return;
      var act = actBtn.getAttribute('data-action');
      if (act === 'step') {
        stopPlay();
        stepOnce();
        render();
      } else if (act === 'play') {
        if (playTimer !== null) {
          stopPlay();
          render();
        } else {
          if (pos >= inputStr.length) resetMachine(inputStr);
          playTimer = setInterval(function () {
            if (!mounted) { stopPlay(); return; }
            stepOnce();
            render();
          }, 550);
          render();
        }
      } else if (act === 'run') {
        stopPlay();
        if (pos >= inputStr.length) resetMachine(inputStr);
        while (stepOnce()) {}
        render();
      } else if (act === 'reset') {
        resetMachine(inputStr);
        render();
      }
    }

    function cleanup() {
      if (!mounted) return;
      mounted = false;
      stopPlay();
      if (typeof container.removeEventListener === 'function') {
        container.removeEventListener('click', onClick);
      }
    }

    container.addEventListener('click', onClick);

    render();
    return cleanup;
  };

  // ==========================================================================
  // LAB 3: 'turing-machine' (Chapter 08)
  // ==========================================================================
  window.CIT_LABS['turing-machine'] = function (container) {
    ensureCompLabStyles();
    if (!container) return;

    var BLANK = '_';
    var MAX_STEPS = 4000;

    var TM_PRESETS = {
      'bin-inc': {
        name: 'Binary Incrementer (+1)',
        desc: 'Adds 1 to any binary number on the tape (handles full carries like 111 → 1000!).',
        allowedRegex: /[^01]/g,
        defaultInput: '1011',
        samples: ['1011', '111', '0', '1010'],
        start: 'q_right',
        rules: [
          { s: 'q_right', r: '0', ns: 'q_right', w: '0', d: 'R', note: 'Scan right to LSB' },
          { s: 'q_right', r: '1', ns: 'q_right', w: '1', d: 'R', note: 'Scan right to LSB' },
          { s: 'q_right', r: '_', ns: 'q_add',   w: '_', d: 'L', note: 'Reached end; step onto last bit' },
          { s: 'q_add',   r: '0', ns: 'q_back',  w: '1', d: 'L', note: '0 + 1 = 1 (carry done!)' },
          { s: 'q_add',   r: '1', ns: 'q_add',   w: '0', d: 'L', note: '1 + 1 = 0, carry 1 left' },
          { s: 'q_add',   r: '_', ns: 'ACCEPT',  w: '1', d: 'S', note: 'Overflow carry → write new leading 1 & halt' },
          { s: 'q_back',  r: '0', ns: 'q_back',  w: '0', d: 'L', note: 'Rewind to start of number' },
          { s: 'q_back',  r: '1', ns: 'q_back',  w: '1', d: 'L', note: 'Rewind to start of number' },
          { s: 'q_back',  r: '_', ns: 'ACCEPT',  w: '_', d: 'R', note: 'Back at start → halt!' }
        ]
      },
      'unary-add': {
        name: 'Unary Adder (111+11)',
        desc: 'Adds two unary tally numbers separated by "+" (replaces "+" with "1" and erases one trailing "1"!).',
        allowedRegex: /[^1+]/g,
        defaultInput: '111+11',
        samples: ['111+11', '1+1111', '11+', '+111'],
        start: 'q_find_plus',
        rules: [
          { s: 'q_find_plus', r: '1', ns: 'q_find_plus', w: '1', d: 'R', note: 'Skip left group of 1s' },
          { s: 'q_find_plus', r: '+', ns: 'q_to_end',    w: '1', d: 'R', note: 'Replace "+" with "1"' },
          { s: 'q_find_plus', r: '_', ns: 'ACCEPT',      w: '_', d: 'S', note: 'No "+" found; already summed' },
          { s: 'q_to_end',    r: '1', ns: 'q_to_end',    w: '1', d: 'R', note: 'Walk to right end of 1s' },
          { s: 'q_to_end',    r: '_', ns: 'q_erase_one', w: '_', d: 'L', note: 'Step back onto rightmost 1' },
          { s: 'q_erase_one', r: '1', ns: 'q_rewind',    w: '_', d: 'L', note: 'Erase extra 1 from replacing "+"' },
          { s: 'q_erase_one', r: '_', ns: 'ACCEPT',      w: '_', d: 'S', note: 'Nothing left to erase → halt' },
          { s: 'q_rewind',    r: '1', ns: 'q_rewind',    w: '1', d: 'L', note: 'Rewind head to leftmost 1' },
          { s: 'q_rewind',    r: '_', ns: 'ACCEPT',      w: '_', d: 'R', note: 'Done → halt!' }
        ]
      },
      'palindrome': {
        name: 'Palindrome Checker',
        desc: 'Matches & erases outer pairs from left to right. Halts in ACCEPT for palindromes, REJECT otherwise!',
        allowedRegex: /[^01]/g,
        defaultInput: '1001',
        samples: ['1001', '10101', '1010', '1101'],
        start: 'q_start',
        rules: [
          { s: 'q_start',  r: '_', ns: 'ACCEPT',  w: '_', d: 'S', note: 'All symbols matched → palindrome!' },
          { s: 'q_start',  r: '0', ns: 'q_seek0', w: '_', d: 'R', note: 'Erase left 0; go match 0 on right' },
          { s: 'q_start',  r: '1', ns: 'q_seek1', w: '_', d: 'R', note: 'Erase left 1; go match 1 on right' },
          { s: 'q_seek0',  r: '0', ns: 'q_seek0', w: '0', d: 'R', note: 'Scan right to end' },
          { s: 'q_seek0',  r: '1', ns: 'q_seek0', w: '1', d: 'R', note: 'Scan right to end' },
          { s: 'q_seek0',  r: '_', ns: 'q_match0',w: '_', d: 'L', note: 'Step left to check rightmost bit' },
          { s: 'q_match0', r: '0', ns: 'q_back',  w: '_', d: 'L', note: 'Matched 0! Erase & return left' },
          { s: 'q_match0', r: '_', ns: 'ACCEPT',  w: '_', d: 'S', note: 'Single middle 0 left → palindrome!' },
          { s: 'q_match0', r: '1', ns: 'REJECT',  w: '1', d: 'S', note: 'Mismatch (left 0 ≠ right 1) → REJECT' },
          { s: 'q_seek1',  r: '0', ns: 'q_seek1', w: '0', d: 'R', note: 'Scan right to end' },
          { s: 'q_seek1',  r: '1', ns: 'q_seek1', w: '1', d: 'R', note: 'Scan right to end' },
          { s: 'q_seek1',  r: '_', ns: 'q_match1',w: '_', d: 'L', note: 'Step left to check rightmost bit' },
          { s: 'q_match1', r: '1', ns: 'q_back',  w: '_', d: 'L', note: 'Matched 1! Erase & return left' },
          { s: 'q_match1', r: '_', ns: 'ACCEPT',  w: '_', d: 'S', note: 'Single middle 1 left → palindrome!' },
          { s: 'q_match1', r: '0', ns: 'REJECT',  w: '0', d: 'S', note: 'Mismatch (left 1 ≠ right 0) → REJECT' },
          { s: 'q_back',   r: '0', ns: 'q_back',  w: '0', d: 'L', note: 'Return to leftmost remaining symbol' },
          { s: 'q_back',   r: '1', ns: 'q_back',  w: '1', d: 'L', note: 'Return to leftmost remaining symbol' },
          { s: 'q_back',   r: '_', ns: 'q_start', w: '_', d: 'R', note: 'Start next outer-pair match' }
        ]
      }
    };

    var presetId = 'bin-inc';
    var inputStr = TM_PRESETS[presetId].defaultInput;
    var tape = {}; // sparse map index -> char
    var head = 0;
    var state = TM_PRESETS[presetId].start;
    var steps = 0;
    var lastRuleIdx = -1;
    var playTimer = null;
    var speedMs = 260;

    function stopPlay() {
      if (playTimer !== null) {
        clearInterval(playTimer);
        playTimer = null;
      }
    }

    function readCell(idx) {
      return tape.hasOwnProperty(idx) ? tape[idx] : BLANK;
    }

    function writeCell(idx, ch) {
      if (ch === BLANK) delete tape[idx];
      else tape[idx] = ch;
    }

    function tapeOutputString() {
      var keys = Object.keys(tape).map(Number).sort(function (a, b) { return a - b; });
      if (keys.length === 0) return '(blank tape)';
      var s = '';
      for (var i = keys[0]; i <= keys[keys.length - 1]; i++) {
        s += readCell(i) === BLANK ? '␣' : readCell(i);
      }
      return s;
    }

    function isHalted() {
      return state === 'ACCEPT' || state === 'REJECT' || steps >= MAX_STEPS;
    }

    function findRuleIndex(st, sym) {
      var rules = TM_PRESETS[presetId].rules;
      for (var i = 0; i < rules.length; i++) {
        if (rules[i].s === st && rules[i].r === sym) return i;
      }
      return -1;
    }

    function resetTM(newStr) {
      stopPlay();
      var p = TM_PRESETS[presetId];
      if (typeof newStr === 'string') {
        inputStr = newStr.replace(p.allowedRegex, '').slice(0, 20);
      }
      tape = {};
      for (var i = 0; i < inputStr.length; i++) {
        tape[i] = inputStr.charAt(i);
      }
      head = 0;
      state = p.start;
      steps = 0;
      lastRuleIdx = -1;
    }

    function stepTM() {
      if (isHalted()) {
        stopPlay();
        return false;
      }
      var sym = readCell(head);
      var idx = findRuleIndex(state, sym);
      if (idx === -1) {
        state = 'REJECT';
        stopPlay();
        return false;
      }
      var rule = TM_PRESETS[presetId].rules[idx];
      writeCell(head, rule.w);
      if (rule.d === 'L') head--;
      else if (rule.d === 'R') head++;
      state = rule.ns;
      steps++;
      lastRuleIdx = idx;
      if (isHalted()) stopPlay();
      return true;
    }

    container.innerHTML = [
      '<div class="cit-lab" data-lab-id="turing-machine">',
      '  <div class="cit-lab-head">',
      '    <h3 class="cit-lab-title"><span class="cit-lab-tag">Lab 7</span> Live Turing Machine Simulator</h3>',
      '  </div>',
      '  <p class="cit-lab-try"><strong>Try this!</strong> Run <strong>Binary Incrementer</strong> on <strong>"111"</strong> (watch the carry create a brand-new bit!), then test <strong>Palindrome Checker</strong> on <strong>"1001"</strong> vs <strong>"1010"</strong>!</p>',
      '  <div class="cit-lab-section">',
      '    <div class="cit-lab-row" data-role="presets" style="margin-bottom:0.5rem;"></div>',
      '    <div class="cit-lab-muted" data-role="desc" style="margin-bottom:0.65rem;"></div>',
      '    <div class="cit-lab-row">',
      '      <label class="cit-lab-mono" style="font-weight:700;">Tape Input:</label>',
      '      <input type="text" class="cit-lab-input" data-role="tm-in" maxlength="20" value="1011" aria-label="Initial Turing Machine tape input" style="width:155px;" />',
      '      <button type="button" class="cit-lab-btn cit-lab-btn-primary" data-action="step">Step</button>',
      '      <button type="button" class="cit-lab-btn" data-action="play" data-role="play-btn">Play</button>',
      '      <button type="button" class="cit-lab-btn" data-action="reset">Reset</button>',
      '      <label class="cit-lab-row cit-lab-muted" style="margin-left:auto;gap:0.35rem;">Speed <input type="range" class="cit-lab-slider" data-role="speed" min="40" max="600" step="20" value="380" style="width:95px;" aria-label="Simulation speed" /></label>',
      '    </div>',
      '    <div class="cit-lab-row" data-role="samples" style="margin-top:0.45rem;"></div>',
      '    <div class="cit-tm-tape-wrap"><div class="cit-tm-tape" data-role="tape"></div></div>',
      '    <div class="cit-lab-row" data-role="status-bar" style="justify-content:space-between;"></div>',
      '    <div data-role="halt-banner"></div>',
      '  </div>',
      '  <div class="cit-lab-section">',
      '    <h4 class="cit-lab-section-title">Transition Rulebook (highlighted = rule just fired)</h4>',
      '    <div class="cit-lab-table-wrap cit-tm-rules-scroll" data-role="rules"></div>',
      '  </div>',
      '</div>'
    ].join('\n');

    var presetsEl = container.querySelector('[data-role="presets"]');
    var descEl = container.querySelector('[data-role="desc"]');
    var tmIn = container.querySelector('[data-role="tm-in"]');
    var playBtn = container.querySelector('[data-role="play-btn"]');
    var speedSlider = container.querySelector('[data-role="speed"]');
    var samplesEl = container.querySelector('[data-role="samples"]');
    var tapeEl = container.querySelector('[data-role="tape"]');
    var statusBar = container.querySelector('[data-role="status-bar"]');
    var haltBanner = container.querySelector('[data-role="halt-banner"]');
    var rulesEl = container.querySelector('[data-role="rules"]');

    function render() {
      var p = TM_PRESETS[presetId];
      presetsEl.innerHTML = Object.keys(TM_PRESETS).map(function (id) {
        return '<button type="button" class="cit-lab-btn cit-lab-btn-sm' + (id === presetId ? ' is-active' : '') + '" data-preset="' + id + '">' + escHtml(TM_PRESETS[id].name) + '</button>';
      }).join('');
      descEl.textContent = p.desc;
      if (tmIn.value !== inputStr) tmIn.value = inputStr;
      playBtn.textContent = playTimer !== null ? 'Pause' : 'Play';

      samplesEl.innerHTML = '<span class="cit-lab-muted">Presets:</span>' + p.samples.map(function (s) {
        return '<button type="button" class="cit-lab-btn cit-lab-btn-sm" data-sample="' + s + '">' + escHtml(s) + '</button>';
      }).join('');

      // Sliding 15-cell window centered on head
      var cellsHtml = '';
      for (var idx = head - 7; idx <= head + 7; idx++) {
        var ch = readCell(idx);
        var isH = idx === head;
        var isB = ch === BLANK;
        cellsHtml += '<div class="cit-tm-cell-col">' +
          '<div class="cit-tm-head-ptr">' + (isH ? '▼' : '') + '</div>' +
          '<div class="cit-tm-cell' + (isH ? ' is-head' : '') + (isB && !isH ? ' is-blank' : '') + '">' + (isB ? '␣' : escHtml(ch)) + '</div>' +
          '<div class="cit-tm-idx">' + idx + '</div>' +
          '</div>';
      }
      tapeEl.innerHTML = cellsHtml;

      var stateCls = state === 'ACCEPT'
        ? 'cit-lab-badge-success'
        : (state === 'REJECT' ? 'cit-lab-badge-danger' : 'cit-lab-badge-accent');
      var lastTxt = lastRuleIdx >= 0
        ? ('(' + p.rules[lastRuleIdx].s + ', ' + (p.rules[lastRuleIdx].r === '_' ? '␣' : p.rules[lastRuleIdx].r) + ') → ' +
           (p.rules[lastRuleIdx].w === '_' ? '␣' : p.rules[lastRuleIdx].w) + ', ' + p.rules[lastRuleIdx].d + ', ' + p.rules[lastRuleIdx].ns)
        : 'Ready (not started)';

      statusBar.innerHTML =
        '<div class="cit-lab-row">' +
        '<span class="cit-lab-badge ' + stateCls + '">State: ' + escHtml(state) + '</span>' +
        '<span class="cit-lab-badge cit-lab-mono">Steps: ' + steps + '</span>' +
        '<span class="cit-lab-badge cit-lab-mono">Head: #' + head + '</span>' +
        '</div>' +
        '<span class="cit-lab-muted cit-lab-mono">Last rule: ' + escHtml(lastTxt) + '</span>';

      if (state === 'ACCEPT') {
        haltBanner.innerHTML = '<div class="cit-lab-banner cit-lab-banner-success"><strong>HALTED in ACCEPT!</strong> Finished in <strong>' + steps + '</strong> steps. Final tape contents: <code>' + escHtml(tapeOutputString()) + '</code></div>';
      } else if (state === 'REJECT') {
        haltBanner.innerHTML = '<div class="cit-lab-banner cit-lab-banner-danger"><strong>HALTED in REJECT!</strong> Finished in <strong>' + steps + '</strong> steps (input did not satisfy the condition).</div>';
      } else {
        haltBanner.innerHTML = '';
      }

      // Transition table
      var nextIdx = isHalted() ? -1 : findRuleIndex(state, readCell(head));
      var rowsHtml = '';
      for (var i = 0; i < p.rules.length; i++) {
        var r = p.rules[i];
        var rCls = i === lastRuleIdx ? 'is-hi' : (i === nextIdx ? 'is-next' : '');
        rowsHtml += '<tr class="' + rCls + '">' +
          '<td class="cit-lab-mono">' + escHtml(r.s) + '</td>' +
          '<td class="cit-lab-mono">' + (r.r === '_' ? '␣' : escHtml(r.r)) + '</td>' +
          '<td class="cit-lab-mono">' + (r.w === '_' ? '␣' : escHtml(r.w)) + '</td>' +
          '<td class="cit-lab-mono">' + r.d + '</td>' +
          '<td class="cit-lab-mono"><strong>' + escHtml(r.ns) + '</strong></td>' +
          '<td class="cit-lab-muted">' + escHtml(r.note) + '</td>' +
          '</tr>';
      }
      rulesEl.innerHTML = '<table class="cit-lab-table"><thead><tr><th>State</th><th>Read</th><th>Write</th><th>Move</th><th>Next</th><th>Meaning</th></tr></thead><tbody>' + rowsHtml + '</tbody></table>';
    }

    var mounted = true;
    var labRoot = container.querySelector('.cit-lab');

    function startPlayLoop() {
      stopPlay();
      if (!mounted) return;
      if (isHalted()) resetTM(inputStr);
      playTimer = setInterval(function () {
        if (!mounted) { stopPlay(); return; }
        stepTM();
        render();
      }, speedMs);
    }

    tmIn.addEventListener('input', function () {
      if (!mounted) return;
      resetTM(tmIn.value);
      render();
    });

    speedSlider.addEventListener('input', function () {
      if (!mounted) return;
      // Right = faster (smaller delay)
      var v = parseInt(speedSlider.value, 10) || 380;
      speedMs = Math.max(40, 640 - v);
      if (playTimer !== null) {
        startPlayLoop();
      }
    });

    function onClick(e) {
      if (!mounted) return;
      if (labRoot && typeof container.contains === 'function' && !container.contains(labRoot)) {
        cleanup();
        return;
      }
      var pBtn = e.target.closest('[data-preset]');
      if (pBtn) {
        presetId = pBtn.getAttribute('data-preset');
        resetTM(TM_PRESETS[presetId].defaultInput);
        render();
        return;
      }
      var sBtn = e.target.closest('[data-sample]');
      if (sBtn) {
        resetTM(sBtn.getAttribute('data-sample'));
        render();
        return;
      }
      var actBtn = e.target.closest('[data-action]');
      if (!actBtn) return;
      var act = actBtn.getAttribute('data-action');
      if (act === 'step') {
        stopPlay();
        stepTM();
        render();
      } else if (act === 'play') {
        if (playTimer !== null) {
          stopPlay();
          render();
        } else {
          startPlayLoop();
          render();
        }
      } else if (act === 'reset') {
        resetTM(inputStr);
        render();
      }
    }

    function cleanup() {
      if (!mounted) return;
      mounted = false;
      stopPlay();
      if (typeof container.removeEventListener === 'function') {
        container.removeEventListener('click', onClick);
      }
    }

    container.addEventListener('click', onClick);

    resetTM(inputStr);
    render();
    return cleanup;
  };

  // ==========================================================================
  // LAB 4: 'bigo-race' (Chapter 10)
  // ==========================================================================
  window.CIT_LABS['bigo-race'] = function (container) {
    ensureCompLabStyles();
    if (!container) return;

    var n = 20;
    var scaleMode = 'log'; // 'log' | 'linear'
    var extendedMax = false; // default slider 1..64; optional peek up to 96 (Age of Universe!)
    var OPS_PER_SEC = 1e9;
    var SEC_PER_YEAR = 31557600;
    var AGE_OF_UNIVERSE_YEARS = 13.8e9;

    var CLASSES = [
      { id: 'const',   label: 'O(1)',        name: 'Constant',     color: 'var(--success, #16a34a)',    example: 'Array index lookup',    calc: function () { return 1; } },
      { id: 'log',     label: 'O(log₂ n)',   name: 'Logarithmic',  color: '#0891b2',                    example: 'Binary search',         calc: function (x) { return x <= 1 ? 0 : Math.log2(x); } },
      { id: 'lin',     label: 'O(n)',        name: 'Linear',       color: 'var(--accent, #3b6cf6)',     example: 'Scan an unsorted list', calc: function (x) { return x; } },
      { id: 'nlogn',   label: 'O(n log₂ n)', name: 'Linearithmic', color: 'var(--accent-2, #8b5cf6)',   example: 'Merge Sort / Timsort',  calc: function (x) { return x <= 1 ? 0 : x * Math.log2(x); } },
      { id: 'quad',    label: 'O(n²)',       name: 'Quadratic',    color: 'var(--warning, #d97706)',    example: 'Check every pair',      calc: function (x) { return x * x; } },
      { id: 'exp',     label: 'O(2ⁿ)',       name: 'Exponential',  color: 'var(--danger, #dc2626)',     example: 'Try all subsets',       calc: function (x) { return Math.pow(2, x); } }
    ];

    function formatExactPow2(k) {
      if (typeof BigInt === 'function') {
        var val = BigInt(1) << BigInt(k);
        var s = val.toString();
        return s.replace(/\B(?=(\d{3})+(?!\d))/g, ',');
      }
      return Math.pow(2, k).toLocaleString();
    }

    function formatOps(clsId, val, x) {
      if (clsId === 'exp') {
        if (x <= 64) return formatExactPow2(x);
        return val.toExponential(2);
      }
      if (val === 0) return '0';
      if (Math.abs(val - Math.round(val)) < 1e-9) return Math.round(val).toLocaleString();
      return val.toFixed(1);
    }

    function formatDuration(ops) {
      if (ops <= 0) return '< 1 ns';
      var sec = ops / OPS_PER_SEC;
      if (sec < 1e-6) return (sec * 1e9).toFixed(sec * 1e9 < 10 ? 1 : 0) + ' ns';
      if (sec < 1e-3) return (sec * 1e6).toFixed(1) + ' µs';
      if (sec < 1) return (sec * 1e3).toFixed(1) + ' ms';
      if (sec < 60) return sec.toFixed(2) + ' sec';
      if (sec < 3600) return (sec / 60).toFixed(1) + ' min';
      if (sec < 86400) return (sec / 3600).toFixed(1) + ' hrs';
      if (sec < SEC_PER_YEAR) return (sec / 86400).toFixed(1) + ' days';
      var yrs = sec / SEC_PER_YEAR;
      if (yrs < 1e3) return yrs.toFixed(1) + ' years';
      if (yrs < 1e6) return (yrs / 1e3).toFixed(1) + ' thousand yrs';
      if (yrs < 1e9) return (yrs / 1e6).toFixed(1) + ' million yrs';
      var byrs = yrs / 1e9;
      if (yrs > AGE_OF_UNIVERSE_YEARS) {
        return byrs.toFixed(1) + ' billion yrs (' + (yrs / AGE_OF_UNIVERSE_YEARS).toFixed(1) + '× Age of Universe!)';
      }
      return byrs.toFixed(1) + ' billion yrs';
    }

    container.innerHTML = [
      '<div class="cit-lab" data-lab-id="bigo-race">',
      '  <div class="cit-lab-head">',
      '    <h3 class="cit-lab-title"><span class="cit-lab-tag">Lab 8</span> Big-O Complexity Race (at 1 Billion Ops/Sec)</h3>',
      '  </div>',
      '  <p class="cit-lab-try"><strong>Try this!</strong> Slide input size <em>n</em> from <strong>10</strong> up to <strong>64</strong> — watch <strong>O(n²)</strong> stay at 4 microseconds while <strong>O(2ⁿ)</strong> explodes to <strong>584 years</strong> (and toggle <em>Universe Scale</em> to see <em>n = 90</em> beat the age of the universe!).</p>',
      '  <div class="cit-lab-section">',
      '    <div class="cit-lab-row" style="justify-content:space-between;margin-bottom:0.45rem;">',
      '      <label class="cit-lab-mono" style="font-weight:800;font-size:1rem;">Input Size: n = <span data-role="n-val">20</span></label>',
      '      <div class="cit-lab-row">',
      '        <button type="button" class="cit-lab-btn cit-lab-btn-sm" data-n="8">n=8</button>',
      '        <button type="button" class="cit-lab-btn cit-lab-btn-sm" data-n="20">n=20</button>',
      '        <button type="button" class="cit-lab-btn cit-lab-btn-sm" data-n="32">n=32</button>',
      '        <button type="button" class="cit-lab-btn cit-lab-btn-sm" data-n="50">n=50</button>',
      '        <button type="button" class="cit-lab-btn cit-lab-btn-sm" data-n="64">n=64</button>',
      '        <button type="button" class="cit-lab-btn cit-lab-btn-sm" data-action="universe" data-role="uni-btn">Universe Scale (n≤96)</button>',
      '      </div>',
      '    </div>',
      '    <input type="range" class="cit-lab-slider" data-role="n-slider" min="1" max="64" step="1" value="20" aria-label="Input size n" />',
      '    <div class="cit-lab-row" style="justify-content:space-between;margin-top:0.65rem;">',
      '      <span class="cit-lab-muted">CPU Speed: <strong>1,000,000,000 ops/sec</strong> (1 nanosecond per operation)</span>',
      '      <div class="cit-lab-row">',
      '        <button type="button" class="cit-lab-btn cit-lab-btn-sm is-active" data-scale="log">Log-Scale Curves</button>',
      '        <button type="button" class="cit-lab-btn cit-lab-btn-sm" data-scale="linear">Linear-Scale Bars</button>',
      '      </div>',
      '    </div>',
      '    <div class="cit-lab-svg-box" data-role="chart"></div>',
      '    <div class="cit-lab-table-wrap" data-role="table"></div>',
      '    <div data-role="callout"></div>',
      '  </div>',
      '</div>'
    ].join('\n');

    var nValEl = container.querySelector('[data-role="n-val"]');
    var slider = container.querySelector('[data-role="n-slider"]');
    var uniBtn = container.querySelector('[data-role="uni-btn"]');
    var chartEl = container.querySelector('[data-role="chart"]');
    var tableEl = container.querySelector('[data-role="table"]');
    var calloutEl = container.querySelector('[data-role="callout"]');
    var scaleBtns = container.querySelectorAll('[data-scale]');

    function renderLogSvg() {
      var maxN = extendedMax ? 96 : 64;
      var maxLogY = extendedMax ? 30 : 28; // up to 10^30 ops so Age of Universe (4.35e26 ≈ 26.64) is ALWAYS visible!
      var W = 560, H = 260, pL = 56, pR = 115, pT = 20, pB = 34;
      var plotW = W - pL - pR;
      var plotH = H - pT - pB;

      function xOf(val) { return pL + ((val - 1) / Math.max(1, maxN - 1)) * plotW; }
      function yOfLog(lg) {
        var clamped = Math.max(0, Math.min(maxLogY, lg));
        return pT + (1 - clamped / maxLogY) * plotH;
      }

      // Reference time benchmark lines (log10(ops) = log10(sec * 1e9))
      var refs = [
        { lg: 0, label: '1 ns (1 op)' },
        { lg: 6, label: '1 ms (10⁶)' },
        { lg: 9, label: '1 sec (10⁹)' },
        { lg: 16.5, label: '1 yr (3×10¹⁶)' },
        { lg: 26.64, label: '🌌 Universe (13.8B yr)', special: true }
      ];
      var gridSvg = '';
      for (var ri = 0; ri < refs.length; ri++) {
        var rf = refs[ri];
        var yy = yOfLog(rf.lg);
        gridSvg += '<line x1="' + pL + '" y1="' + yy.toFixed(1) + '" x2="' + (W - pR) + '" y2="' + yy.toFixed(1) + '" stroke="' + (rf.special ? 'var(--danger, #dc2626)' : 'var(--border, #d9d4cb)') + '" stroke-dasharray="' + (rf.special ? '5,3' : '3,3') + '" stroke-width="' + (rf.special ? '1.6' : '1') + '" />';
        gridSvg += '<text x="' + (W - pR + 6) + '" y="' + (yy + 3.5).toFixed(1) + '" font-size="9.5" font-weight="' + (rf.special ? '700' : '500') + '" fill="' + (rf.special ? 'var(--danger, #dc2626)' : 'var(--text-muted, #5a6275)') + '">' + rf.label + '</text>';
      }

      // X-axis ticks
      var xStep = extendedMax ? 16 : 16;
      for (var xt = 1; xt <= maxN; xt += (xt === 1 ? xStep - 1 : xStep)) {
        var xx = xOf(xt);
        gridSvg += '<text x="' + xx.toFixed(1) + '" y="' + (H - 14) + '" text-anchor="middle" font-size="10" fill="var(--text-muted, #5a6275)">' + xt + '</text>';
      }
      gridSvg += '<text x="' + (pL + plotW / 2).toFixed(1) + '" y="' + (H - 2) + '" text-anchor="middle" font-size="11" font-weight="600" fill="var(--text-muted, #5a6275)">Input size n</text>';
      gridSvg += '<text x="14" y="' + (pT + plotH / 2).toFixed(1) + '" text-anchor="middle" font-size="11" font-weight="600" fill="var(--text-muted, #5a6275)" transform="rotate(-90 14 ' + (pT + plotH / 2).toFixed(1) + ')">log₁₀(operations)</text>';

      // Curves
      var curvesSvg = '';
      var dotsSvg = '';
      var curX = xOf(n);
      curvesSvg += '<line x1="' + curX.toFixed(1) + '" y1="' + pT + '" x2="' + curX.toFixed(1) + '" y2="' + (H - pB) + '" stroke="var(--text-muted, #5a6275)" stroke-dasharray="3,3" opacity="0.6" />';

      for (var ci = 0; ci < CLASSES.length; ci++) {
        var cls = CLASSES[ci];
        var pts = [];
        for (var x = 1; x <= maxN; x++) {
          var ops = cls.calc(x);
          var lg = ops <= 1 ? 0 : Math.log10(ops);
          if (lg <= maxLogY + 1) {
            pts.push(xOf(x).toFixed(1) + ',' + yOfLog(lg).toFixed(1));
          }
        }
        curvesSvg += '<path d="M ' + pts.join(' L ') + '" fill="none" stroke="' + cls.color + '" stroke-width="2.5" stroke-linecap="round" />';
        var curOps = cls.calc(n);
        var curLg = curOps <= 1 ? 0 : Math.log10(curOps);
        dotsSvg += '<circle cx="' + curX.toFixed(1) + '" cy="' + yOfLog(curLg).toFixed(1) + '" r="4.5" fill="' + cls.color + '" stroke="var(--surface, #fff)" stroke-width="1.5" />';
      }

      chartEl.innerHTML = '<svg viewBox="0 0 ' + W + ' ' + H + '" role="img" aria-label="Log-scale Big-O complexity curves">' + gridSvg + curvesSvg + dotsSvg + '</svg>';
    }

    function renderLinearSvg() {
      var W = 560, H = 225, padL = 94, padR = 115, rowH = 32, top = 16;
      var barW = W - padL - padR;
      var maxOps = Math.max(1, Math.pow(2, n));
      var barsSvg = '';
      for (var i = 0; i < CLASSES.length; i++) {
        var cls = CLASSES[i];
        var ops = cls.calc(n);
        var ratio = ops / maxOps;
        var w = Math.max(ops > 0 ? 2 : 0, ratio * barW);
        var y = top + i * rowH;
        barsSvg += '<text x="' + (padL - 8) + '" y="' + (y + 17) + '" text-anchor="end" font-size="11.5" font-weight="700" font-family="var(--font-mono, monospace)" fill="var(--text, #1f2430)">' + cls.label + '</text>';
        barsSvg += '<rect x="' + padL + '" y="' + (y + 3) + '" width="' + barW + '" height="20" rx="5" fill="var(--surface-2, #f1ede6)" />';
        barsSvg += '<rect x="' + padL + '" y="' + (y + 3) + '" width="' + w.toFixed(1) + '" height="20" rx="5" fill="' + cls.color + '" />';
        barsSvg += '<text x="' + (padL + barW + 8) + '" y="' + (y + 17) + '" font-size="10.5" font-family="var(--font-mono, monospace)" fill="var(--text-muted, #5a6275)">' + escHtml(formatDuration(ops)) + '</text>';
      }
      barsSvg += '<text x="' + (padL + barW / 2) + '" y="' + (H - 6) + '" text-anchor="middle" font-size="10.5" fill="var(--text-muted, #5a6275)">Linear scale at n = ' + n + ' — notice how O(2ⁿ) squashes every polynomial bar to a sliver!</text>';
      chartEl.innerHTML = '<svg viewBox="0 0 ' + W + ' ' + H + '" role="img" aria-label="Linear-scale Big-O race bars">' + barsSvg + '</svg>';
    }

    function render() {
      var maxN = extendedMax ? 96 : 64;
      if (n > maxN) n = maxN;
      slider.max = String(maxN);
      slider.value = String(n);
      nValEl.textContent = String(n);
      uniBtn.classList.toggle('is-active', extendedMax);

      for (var s = 0; s < scaleBtns.length; s++) {
        scaleBtns[s].classList.toggle('is-active', scaleBtns[s].getAttribute('data-scale') === scaleMode);
      }

      if (scaleMode === 'log') renderLogSvg();
      else renderLinearSvg();

      var rowsHtml = '';
      for (var i = 0; i < CLASSES.length; i++) {
        var cls = CLASSES[i];
        var ops = cls.calc(n);
        rowsHtml += '<tr>' +
          '<td class="cit-lab-mono" style="font-weight:800;color:' + cls.color + ';">' + cls.label + '</td>' +
          '<td>' + cls.name + ' <span class="cit-lab-muted">(' + cls.example + ')</span></td>' +
          '<td class="cit-lab-mono">' + escHtml(formatOps(cls.id, ops, n)) + '</td>' +
          '<td class="cit-lab-mono"><strong>' + escHtml(formatDuration(ops)) + '</strong></td>' +
          '</tr>';
      }
      tableEl.innerHTML = '<table class="cit-lab-table"><thead><tr><th>Class</th><th>Name</th><th>Operations at n=' + n + '</th><th>Time (10⁹ ops/sec)</th></tr></thead><tbody>' + rowsHtml + '</tbody></table>';

      var expSec = Math.pow(2, n) / OPS_PER_SEC;
      var expYrs = expSec / SEC_PER_YEAR;
      if (expYrs > AGE_OF_UNIVERSE_YEARS) {
        calloutEl.innerHTML = '<div class="cit-lab-banner cit-lab-banner-danger"><strong>Cosmic Wall Smashed!</strong> At <em>n = ' + n + '</em>, <code>O(2ⁿ)</code> takes <strong>' + escHtml(formatDuration(Math.pow(2, n))) + '</strong> — longer than the entire history of the universe — while <code>O(n²)</code> finishes in just <strong>' + escHtml(formatDuration(n * n)) + '</strong>!</div>';
      } else if (n >= 50) {
        calloutEl.innerHTML = '<div class="cit-lab-banner cit-lab-banner-warning"><strong>Exponential Takeoff!</strong> At <em>n = ' + n + '</em>, <code>O(2ⁿ)</code> takes <strong>' + escHtml(formatDuration(Math.pow(2, n))) + '</strong> (vs <strong>' + escHtml(formatDuration(n * n)) + '</strong> for <code>O(n²)</code>). Toggle <em>Universe Scale</em> and slide to <em>n = 89</em> to pass the 13.8-billion-year age of the universe!</div>';
      } else {
        calloutEl.innerHTML = '<div class="cit-lab-banner cit-lab-banner-accent">At small <em>n = ' + n + '</em>, exponential still looks tame — drag the slider past <strong>n = 35</strong> to feel the sudden cliff!</div>';
      }
    }

    var mounted = true;
    var labRoot = container.querySelector('.cit-lab');

    slider.addEventListener('input', function () {
      if (!mounted) return;
      n = parseInt(slider.value, 10) || 1;
      render();
    });

    function onClick(e) {
      if (!mounted) return;
      if (labRoot && typeof container.contains === 'function' && !container.contains(labRoot)) {
        cleanup();
        return;
      }
      var nBtn = e.target.closest('[data-n]');
      if (nBtn) {
        n = parseInt(nBtn.getAttribute('data-n'), 10);
        render();
        return;
      }
      var scBtn = e.target.closest('[data-scale]');
      if (scBtn) {
        scaleMode = scBtn.getAttribute('data-scale');
        render();
        return;
      }
      var actBtn = e.target.closest('[data-action="universe"]');
      if (actBtn) {
        extendedMax = !extendedMax;
        if (extendedMax && n < 89) n = 90;
        render();
      }
    }

    function cleanup() {
      if (!mounted) return;
      mounted = false;
      if (typeof container.removeEventListener === 'function') {
        container.removeEventListener('click', onClick);
      }
    }

    container.addEventListener('click', onClick);

    render();
    return cleanup;
  };

  // ==========================================================================
  // LAB 5: 'np-coloring' (Chapter 11)
  // ==========================================================================
  window.CIT_LABS['np-coloring'] = function (container) {
    ensureCompLabStyles();
    if (!container) return;

    var COLORS = [
      { id: 0, name: 'Uncolored', letter: '?', fill: 'var(--surface-2, #f1ede6)', text: 'var(--text-muted, #5a6275)', stroke: 'var(--border, #d9d4cb)' },
      { id: 1, name: 'Red',       letter: 'R', fill: '#ef4444',                   text: '#ffffff',                    stroke: '#b91c1c' },
      { id: 2, name: 'Blue',      letter: 'B', fill: '#3b82f6',                   text: '#ffffff',                    stroke: '#1d4ed8' },
      { id: 3, name: 'Green',     letter: 'G', fill: '#10b981',                   text: '#ffffff',                    stroke: '#047857' }
    ];

    // Build Petersen graph coordinates cleanly
    function buildPetersenNodes() {
      var pts = [];
      var cx = 230, cy = 165;
      var labels = ['A', 'B', 'C', 'D', 'E', 'F', 'G', 'H', 'I', 'J'];
      for (var i = 0; i < 5; i++) {
        var ang = (-90 + i * 72) * Math.PI / 180;
        pts.push({ id: i, label: labels[i], x: Math.round(cx + 128 * Math.cos(ang)), y: Math.round(cy + 128 * Math.sin(ang)) });
      }
      for (var j = 0; j < 5; j++) {
        var ang2 = (-90 + j * 72) * Math.PI / 180;
        pts.push({ id: j + 5, label: labels[j + 5], x: Math.round(cx + 62 * Math.cos(ang2)), y: Math.round(cy + 62 * Math.sin(ang2)) });
      }
      return pts;
    }

    var PUZZLES = {
      warmup: {
        name: 'Warmup: 6-Node Prism',
        desc: '6 nodes, 9 edges (two connected triangles). Great warm-up!',
        nodes: [
          { id: 0, label: 'A', x: 230, y: 42 },
          { id: 1, label: 'B', x: 385, y: 278 },
          { id: 2, label: 'C', x: 75,  y: 278 },
          { id: 3, label: 'D', x: 230, y: 124 },
          { id: 4, label: 'E', x: 304, y: 235 },
          { id: 5, label: 'F', x: 156, y: 235 }
        ],
        edges: [
          [0, 1], [1, 2], [2, 0],
          [3, 4], [4, 5], [5, 3],
          [0, 3], [1, 4], [2, 5]
        ]
      },
      petersen: {
        name: 'Challenge: 10-Node Petersen Graph',
        desc: '10 nodes, 15 edges (3¹⁰ = 59,049 colorings to search, yet only 15 edges to verify!).',
        nodes: buildPetersenNodes(),
        edges: [
          [0, 1], [1, 2], [2, 3], [3, 4], [4, 0],
          [0, 5], [1, 6], [2, 7], [3, 8], [4, 9],
          [5, 7], [7, 9], [9, 6], [6, 8], [8, 5]
        ]
      }
    };

    var puzzleId = 'warmup';
    var nodeColors = [];
    var solverReport = null; // { trials, backtracks, fromScratch }

    function initPuzzle(id) {
      puzzleId = id;
      var count = PUZZLES[id].nodes.length;
      nodeColors = [];
      for (var i = 0; i < count; i++) nodeColors.push(0);
      solverReport = null;
    }

    function solveBacktrack(puzzle, initialColors) {
      var n = puzzle.nodes.length;
      var adj = [];
      for (var i = 0; i < n; i++) adj.push([]);
      for (var e = 0; e < puzzle.edges.length; e++) {
        var u = puzzle.edges[e][0], v = puzzle.edges[e][1];
        adj[u].push(v);
        adj[v].push(u);
      }

      var col = initialColors ? initialColors.slice() : new Array(n).fill(0);
      var trials = 0;
      var backtracks = 0;

      // Verify any pre-assigned colors don't already clash
      for (var ei = 0; ei < puzzle.edges.length; ei++) {
        var eu = puzzle.edges[ei][0], ev = puzzle.edges[ei][1];
        if (col[eu] !== 0 && col[eu] === col[ev]) {
          return { solved: false, colors: null, trials: 0, backtracks: 0 };
        }
      }

      function dfs(idx) {
        if (idx === n) return true;
        if (col[idx] !== 0) return dfs(idx + 1);
        for (var c = 1; c <= 3; c++) {
          trials++;
          var ok = true;
          for (var k = 0; k < adj[idx].length; k++) {
            if (col[adj[idx][k]] === c) { ok = false; break; }
          }
          if (ok) {
            col[idx] = c;
            if (dfs(idx + 1)) return true;
            col[idx] = 0;
            backtracks++;
          }
        }
        return false;
      }

      var solved = dfs(0);
      return { solved: solved, colors: solved ? col : null, trials: trials, backtracks: backtracks };
    }

    initPuzzle('warmup');

    container.innerHTML = [
      '<div class="cit-lab" data-lab-id="np-coloring">',
      '  <div class="cit-lab-head">',
      '    <h3 class="cit-lab-title"><span class="cit-lab-tag">Lab 9</span> P vs NP: Graph 3-Coloring Challenge</h3>',
      '  </div>',
      '  <p class="cit-lab-try"><strong>Try this!</strong> Click each circle to cycle <strong>Red → Blue → Green</strong> so no connected nodes share a color, then compare how fast the <strong>Verifier</strong> checks all edges vs. how many trials the <strong>Backtracking Solver</strong> takes!</p>',
      '  <div class="cit-lab-section">',
      '    <div class="cit-lab-row" style="justify-content:space-between;margin-bottom:0.55rem;">',
      '      <div class="cit-lab-row" data-role="puzzles"></div>',
      '      <div class="cit-lab-row">',
      '        <button type="button" class="cit-lab-btn cit-lab-btn-sm" data-action="hint">Give Hint</button>',
      '        <button type="button" class="cit-lab-btn cit-lab-btn-sm cit-lab-btn-primary" data-action="solve">Auto-Solve (Backtrack)</button>',
      '        <button type="button" class="cit-lab-btn cit-lab-btn-sm" data-action="clear">Clear All</button>',
      '      </div>',
      '    </div>',
      '    <div class="cit-lab-muted" data-role="desc" style="margin-bottom:0.5rem;"></div>',
      '    <div class="cit-two-col">',
      '      <div class="cit-lab-svg-box" style="margin-top:0;" data-role="graph-svg"></div>',
      '      <div>',
      '        <div class="cit-lab-section-title" style="margin-bottom:0.35rem;">Instant Verifier (Runs in O(|E|) = Polynomial Time!)</div>',
      '        <div class="cit-lab-muted cit-lab-mono" style="font-size:0.78rem;margin-bottom:0.45rem;">for each edge (u, v): check color[u] ≠ color[v]</div>',
      '        <div class="cit-lab-row" data-role="verify-badges"></div>',
      '        <div class="cit-edge-pills" data-role="edge-pills"></div>',
      '        <div data-role="verdict"></div>',
      '      </div>',
      '    </div>',
      '    <div data-role="solver-box"></div>',
      '  </div>',
      '</div>'
    ].join('\n');

    var puzzlesEl = container.querySelector('[data-role="puzzles"]');
    var descEl = container.querySelector('[data-role="desc"]');
    var graphSvgEl = container.querySelector('[data-role="graph-svg"]');
    var verifyBadgesEl = container.querySelector('[data-role="verify-badges"]');
    var edgePillsEl = container.querySelector('[data-role="edge-pills"]');
    var verdictEl = container.querySelector('[data-role="verdict"]');
    var solverBoxEl = container.querySelector('[data-role="solver-box"]');

    function render() {
      var pz = PUZZLES[puzzleId];
      puzzlesEl.innerHTML = Object.keys(PUZZLES).map(function (id) {
        return '<button type="button" class="cit-lab-btn cit-lab-btn-sm' + (id === puzzleId ? ' is-active' : '') + '" data-puzzle="' + id + '">' + escHtml(PUZZLES[id].name) + '</button>';
      }).join('');
      descEl.textContent = pz.desc;

      // Instant Verifier loop over all edges (exact O(|E|) work!)
      var clashes = 0;
      var okEdges = 0;
      var coloredNodes = 0;
      for (var ni = 0; ni < pz.nodes.length; ni++) {
        if (nodeColors[ni] !== 0) coloredNodes++;
      }

      var edgesSvg = '';
      var pillsHtml = '';
      for (var ei = 0; ei < pz.edges.length; ei++) {
        var u = pz.edges[ei][0];
        var v = pz.edges[ei][1];
        var nu = pz.nodes[u], nv = pz.nodes[v];
        var cu = nodeColors[u], cv = nodeColors[v];
        var isClash = cu !== 0 && cu === cv;
        var isOk = cu !== 0 && cv !== 0 && cu !== cv;
        if (isClash) clashes++;
        if (isOk) okEdges++;

        var stroke = isClash ? 'var(--danger, #dc2626)' : (isOk ? 'var(--success, #16a34a)' : 'var(--border, #d9d4cb)');
        edgesSvg += '<line x1="' + nu.x + '" y1="' + nu.y + '" x2="' + nv.x + '" y2="' + nv.y + '" stroke="' + stroke + '" stroke-width="' + (isClash ? '4' : (isOk ? '2.8' : '2')) + '"' + (isClash ? ' stroke-dasharray="6,4"' : '') + ' />';
        if (isClash) {
          var mx = (nu.x + nv.x) / 2;
          var my = (nu.y + nv.y) / 2;
          edgesSvg += '<circle cx="' + mx + '" cy="' + my + '" r="9" fill="var(--danger, #dc2626)" />';
          edgesSvg += '<text x="' + mx + '" y="' + (my + 3.5) + '" text-anchor="middle" font-size="10" font-weight="800" class="cit-svg-on-solid">✕</text>';
        }

        var pillCls = isClash ? 'is-clash' : (isOk ? 'is-ok' : 'is-open');
        var sym = isClash ? '✕' : (isOk ? '✓' : '·');
        pillsHtml += '<span class="cit-edge-pill ' + pillCls + '">' + nu.label + '–' + nv.label + ' ' + sym + '</span>';
      }

      var nodesSvg = '';
      for (var i = 0; i < pz.nodes.length; i++) {
        var nd = pz.nodes[i];
        var cObj = COLORS[nodeColors[i]];
        nodesSvg += '<g data-node="' + i + '" style="cursor:pointer;">';
        nodesSvg += '<circle cx="' + nd.x + '" cy="' + nd.y + '" r="21" fill="' + cObj.fill + '" stroke="' + cObj.stroke + '" stroke-width="2.5" />';
        nodesSvg += '<text x="' + nd.x + '" y="' + (nd.y - 2) + '" text-anchor="middle" font-size="11" font-weight="800" font-family="var(--font-mono, monospace)" fill="' + cObj.text + '">' + nd.label + '</text>';
        nodesSvg += '<text x="' + nd.x + '" y="' + (nd.y + 11) + '" text-anchor="middle" font-size="10" font-weight="700" font-family="var(--font-mono, monospace)" fill="' + cObj.text + '">' + cObj.letter + '</text>';
        nodesSvg += '</g>';
      }

      graphSvgEl.innerHTML = '<svg viewBox="0 0 460 325" style="max-width:460px;" role="img" aria-label="Interactive 3-coloring graph">' + edgesSvg + nodesSvg + '</svg>';

      verifyBadgesEl.innerHTML =
        '<span class="cit-lab-badge">Checks: ' + pz.edges.length + ' edges</span>' +
        '<span class="cit-lab-badge ' + (clashes > 0 ? 'cit-lab-badge-danger' : 'cit-lab-badge-success') + '">Clashes: ' + clashes + '</span>' +
        '<span class="cit-lab-badge">Painted: ' + coloredNodes + '/' + pz.nodes.length + '</span>';

      edgePillsEl.innerHTML = pillsHtml;

      if (coloredNodes === pz.nodes.length && clashes === 0) {
        verdictEl.innerHTML = '<div class="cit-lab-banner cit-lab-banner-success"><strong>VALID 3-COLORING VERIFIED!</strong> The verifier checked all <strong>' + pz.edges.length + '</strong> edges in one instant pass — 0 clashes! That\'s why 3-COLORING is in <strong>NP</strong>.</div>';
      } else if (clashes > 0) {
        verdictEl.innerHTML = '<div class="cit-lab-banner cit-lab-banner-danger"><strong>' + clashes + ' Clashing Edge' + (clashes > 1 ? 's' : '') + '!</strong> Two connected nodes share the same color (marked with ✕). Click either node to repaint it!</div>';
      } else {
        verdictEl.innerHTML = '<div class="cit-lab-banner cit-lab-banner-accent">Keep clicking nodes to paint all <strong>' + pz.nodes.length + '</strong> vertices with Red (R), Blue (B), or Green (G).</div>';
      }

      if (solverReport) {
        var totalCombos = Math.pow(3, pz.nodes.length).toLocaleString();
        if (solverReport.mode === 'solve') {
          solverBoxEl.innerHTML = '<div class="cit-lab-banner cit-lab-banner-warning"><strong>Solver vs. Verifier Scorecard:</strong> The Backtracking Solver tested <strong>' + solverReport.trials + '</strong> color assignments (with <strong>' + solverReport.backtracks + '</strong> dead-end backtracks out of ' + totalCombos + ' total possibilities) to <em>find</em> a valid coloring — while the Verifier only needed <strong>' + pz.edges.length + '</strong> edge checks to <em>confirm</em> it!</div>';
        } else if (solverReport.mode === 'hint-ok') {
          solverBoxEl.innerHTML = '<div class="cit-lab-banner cit-lab-banner-accent"><strong>Hint applied:</strong> Painted node <strong>' + escHtml(solverReport.label) + '</strong> → <strong>' + escHtml(solverReport.colorName) + '</strong>! (Found by searching ' + solverReport.trials + ' assignments.)</div>';
        } else if (solverReport.mode === 'hint-deadend') {
          solverBoxEl.innerHTML = '<div class="cit-lab-banner cit-lab-banner-danger"><strong>Dead end detected!</strong> Your current colors can\'t be completed without a clash. I fixed node <strong>' + escHtml(solverReport.label) + '</strong> to help you escape — or click <em>Clear All</em> to start fresh!</div>';
        }
      } else {
        solverBoxEl.innerHTML = '';
      }
    }

    var mounted = true;
    var labRoot = container.querySelector('.cit-lab');

    function onClick(e) {
      if (!mounted) return;
      if (labRoot && typeof container.contains === 'function' && !container.contains(labRoot)) {
        cleanup();
        return;
      }
      var pBtn = e.target.closest('[data-puzzle]');
      if (pBtn) {
        initPuzzle(pBtn.getAttribute('data-puzzle'));
        render();
        return;
      }
      var nd = e.target.closest('[data-node]');
      if (nd) {
        var idx = parseInt(nd.getAttribute('data-node'), 10);
        // Cycle 0 -> 1 -> 2 -> 3 -> 1 (Shift-click clears to 0)
        if (e.shiftKey) nodeColors[idx] = 0;
        else nodeColors[idx] = (nodeColors[idx] % 3) + 1;
        solverReport = null;
        render();
        return;
      }
      var actBtn = e.target.closest('[data-action]');
      if (!actBtn) return;
      var act = actBtn.getAttribute('data-action');
      var pz = PUZZLES[puzzleId];

      if (act === 'clear') {
        initPuzzle(puzzleId);
        render();
      } else if (act === 'solve') {
        // Always solve from scratch so Ryan sees the real search cost!
        var res = solveBacktrack(pz, null);
        if (res.solved) {
          nodeColors = res.colors;
          solverReport = { mode: 'solve', trials: res.trials, backtracks: res.backtracks };
        }
        render();
      } else if (act === 'hint') {
        // Try extending user's current coloring first
        var ext = solveBacktrack(pz, nodeColors);
        if (ext.solved) {
          var pick = -1;
          for (var i = 0; i < nodeColors.length; i++) {
            if (nodeColors[i] === 0) { pick = i; break; }
          }
          if (pick !== -1) {
            nodeColors[pick] = ext.colors[pick];
            solverReport = {
              mode: 'hint-ok',
              label: pz.nodes[pick].label,
              colorName: COLORS[ext.colors[pick]].name,
              trials: ext.trials
            };
          }
        } else {
          // Current partial coloring is dead-end or clashing; solve from scratch and fix first differing node
          var fresh = solveBacktrack(pz, null);
          if (fresh.solved) {
            var fixIdx = 0;
            for (var j = 0; j < nodeColors.length; j++) {
              if (nodeColors[j] !== fresh.colors[j]) { fixIdx = j; break; }
            }
            nodeColors[fixIdx] = fresh.colors[fixIdx];
            solverReport = {
              mode: 'hint-deadend',
              label: pz.nodes[fixIdx].label
            };
          }
        }
        render();
      }
    }

    function cleanup() {
      if (!mounted) return;
      mounted = false;
      if (typeof container.removeEventListener === 'function') {
        container.removeEventListener('click', onClick);
      }
    }

    container.addEventListener('click', onClick);

    render();
    return cleanup;
  };
})();
