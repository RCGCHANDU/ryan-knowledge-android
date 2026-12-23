/* ==========================================================================
   Ryan's Complete Computation & Information Theory Guide
   Information Theory Interactive Labs (labs/info_labs.js)
   100% offline vanilla JS — registers on window.CIT_LABS:
     1. 'binary-playground' (Ch 01)
     2. 'entropy-coin'      (Ch 03)
     3. 'huffman-coder'     (Ch 04)
     4. 'hamming-noise'     (Ch 05)
     5. 'otp-cipher'        (Ch 14)
   ========================================================================== */
(function () {
  'use strict';

  window.CIT_LABS = window.CIT_LABS || {};

  // --------------------------------------------------------------------------
  // Shared Styles (injected once; harmonizes with styles.css in Light & Dark)
  // --------------------------------------------------------------------------
  function ensureLabStyles() {
    if (typeof document === 'undefined') return;
    if (document.getElementById('cit-labs-style')) return;

    var style = document.createElement('style');
    style.id = 'cit-labs-style';
    style.textContent = [
      '.cit-lab {',
      '  background: var(--surface, #ffffff);',
      '  color: var(--text, #1f2430);',
      '  border: 1px solid var(--border, #d9d4cb);',
      '  border-radius: var(--radius, 12px);',
      '  padding: 1.25rem;',
      '  margin: 1.5rem 0;',
      '  font-family: var(--font-sans, system-ui, -apple-system, sans-serif);',
      '  box-sizing: border-box;',
      '}',
      '.cit-lab *, .cit-lab *::before, .cit-lab *::after { box-sizing: border-box; }',
      '.cit-lab-head {',
      '  display: flex;',
      '  flex-wrap: wrap;',
      '  align-items: center;',
      '  justify-content: space-between;',
      '  gap: 0.6rem;',
      '  margin-bottom: 0.65rem;',
      '}',
      '.cit-lab-title {',
      '  margin: 0;',
      '  font-size: 1.15rem;',
      '  font-weight: 700;',
      '  color: var(--text, #1f2430);',
      '  display: flex;',
      '  align-items: center;',
      '  gap: 0.5rem;',
      '}',
      '.cit-lab-tag {',
      '  display: inline-block;',
      '  font-size: 0.72rem;',
      '  font-weight: 700;',
      '  text-transform: uppercase;',
      '  letter-spacing: 0.06em;',
      '  padding: 0.2rem 0.55rem;',
      '  border-radius: 999px;',
      '  background: var(--accent, #3b6cf6);',
      '  color: #ffffff;',
      '}',
      '.cit-lab-try {',
      '  background: var(--surface-2, #f1ede6);',
      '  border-left: 4px solid var(--accent, #3b6cf6);',
      '  border-radius: 0 calc(var(--radius, 12px) * 0.6) calc(var(--radius, 12px) * 0.6) 0;',
      '  padding: 0.55rem 0.85rem;',
      '  margin: 0 0 1rem 0;',
      '  font-size: 0.92rem;',
      '  line-height: 1.45;',
      '  color: var(--text, #1f2430);',
      '}',
      '.cit-lab-try strong { color: var(--accent, #3b6cf6); }',
      '.cit-lab-section {',
      '  background: var(--bg, #faf8f5);',
      '  border: 1px solid var(--border, #d9d4cb);',
      '  border-radius: calc(var(--radius, 12px) * 0.8);',
      '  padding: 0.95rem;',
      '  margin-top: 0.9rem;',
      '}',
      '.cit-lab-section-title {',
      '  margin: 0 0 0.65rem 0;',
      '  font-size: 0.96rem;',
      '  font-weight: 700;',
      '  color: var(--text, #1f2430);',
      '}',
      '.cit-lab-row {',
      '  display: flex;',
      '  flex-wrap: wrap;',
      '  align-items: center;',
      '  gap: 0.5rem;',
      '}',
      '.cit-lab-btn {',
      '  appearance: none;',
      '  border: 1px solid var(--border, #d9d4cb);',
      '  background: var(--surface, #ffffff);',
      '  color: var(--text, #1f2430);',
      '  border-radius: calc(var(--radius, 12px) * 0.6);',
      '  padding: 0.42rem 0.78rem;',
      '  font-size: 0.86rem;',
      '  font-weight: 600;',
      '  font-family: inherit;',
      '  cursor: pointer;',
      '  transition: transform 0.08s ease, border-color 0.15s ease, background 0.15s ease;',
      '}',
      '.cit-lab-btn:hover { border-color: var(--accent, #3b6cf6); }',
      '.cit-lab-btn:active { transform: translateY(1px); }',
      '.cit-lab-btn:disabled { opacity: 0.45; cursor: not-allowed; }',
      '.cit-lab-btn-primary {',
      '  background: var(--accent, #3b6cf6);',
      '  border-color: var(--accent, #3b6cf6);',
      '  color: #ffffff;',
      '}',
      '.cit-lab-btn-primary:hover { filter: brightness(1.08); }',
      '.cit-lab-btn-accent2 {',
      '  background: var(--accent-2, #8b5cf6);',
      '  border-color: var(--accent-2, #8b5cf6);',
      '  color: #ffffff;',
      '}',
      '.cit-lab-btn-success {',
      '  background: var(--success, #16a34a);',
      '  border-color: var(--success, #16a34a);',
      '  color: #ffffff;',
      '}',
      '.cit-lab-btn-danger {',
      '  background: var(--danger, #dc2626);',
      '  border-color: var(--danger, #dc2626);',
      '  color: #ffffff;',
      '}',
      '.cit-lab-btn-sm { padding: 0.28rem 0.58rem; font-size: 0.8rem; }',
      '.cit-lab-btn.is-active {',
      '  background: var(--accent, #3b6cf6);',
      '  border-color: var(--accent, #3b6cf6);',
      '  color: #ffffff;',
      '}',
      '.cit-lab-tabs {',
      '  display: flex;',
      '  flex-wrap: wrap;',
      '  gap: 0.45rem;',
      '  margin-bottom: 0.85rem;',
      '  border-bottom: 1px solid var(--border, #d9d4cb);',
      '  padding-bottom: 0.65rem;',
      '}',
      '.cit-lab-input {',
      '  background: var(--surface, #ffffff);',
      '  color: var(--text, #1f2430);',
      '  border: 1px solid var(--border, #d9d4cb);',
      '  border-radius: calc(var(--radius, 12px) * 0.55);',
      '  padding: 0.45rem 0.7rem;',
      '  font-size: 0.94rem;',
      '  font-family: var(--font-mono, monospace);',
      '  min-width: 140px;',
      '}',
      '.cit-lab-input:focus { outline: 2px solid var(--accent, #3b6cf6); outline-offset: 1px; }',
      '.cit-lab-slider {',
      '  accent-color: var(--accent, #3b6cf6);',
      '  cursor: pointer;',
      '  width: 100%;',
      '}',
      '.cit-lab-mono { font-family: var(--font-mono, monospace); }',
      '.cit-lab-muted { color: var(--text-muted, #5a6275); font-size: 0.86rem; }',
      '.cit-lab-stats {',
      '  display: grid;',
      '  grid-template-columns: repeat(auto-fit, minmax(135px, 1fr));',
      '  gap: 0.65rem;',
      '  margin-top: 0.75rem;',
      '}',
      '.cit-lab-stat {',
      '  background: var(--surface, #ffffff);',
      '  border: 1px solid var(--border, #d9d4cb);',
      '  border-radius: calc(var(--radius, 12px) * 0.65);',
      '  padding: 0.6rem 0.75rem;',
      '}',
      '.cit-lab-stat-label {',
      '  font-size: 0.74rem;',
      '  text-transform: uppercase;',
      '  letter-spacing: 0.05em;',
      '  color: var(--text-muted, #5a6275);',
      '  margin-bottom: 0.2rem;',
      '}',
      '.cit-lab-stat-val {',
      '  font-size: 1.15rem;',
      '  font-weight: 700;',
      '  font-family: var(--font-mono, monospace);',
      '  color: var(--text, #1f2430);',
      '  word-break: break-word;',
      '}',
      '.cit-lab-badge {',
      '  display: inline-flex;',
      '  align-items: center;',
      '  gap: 0.3rem;',
      '  padding: 0.24rem 0.62rem;',
      '  border-radius: 999px;',
      '  font-size: 0.8rem;',
      '  font-weight: 700;',
      '  background: var(--surface-2, #f1ede6);',
      '  color: var(--text, #1f2430);',
      '  border: 1px solid var(--border, #d9d4cb);',
      '}',
      '.cit-lab-badge-success { background: var(--success, #16a34a); color: #fff; border-color: transparent; }',
      '.cit-lab-badge-danger { background: var(--danger, #dc2626); color: #fff; border-color: transparent; }',
      '.cit-lab-badge-warning { background: var(--warning, #d97706); color: #fff; border-color: transparent; }',
      '.cit-lab-badge-accent { background: var(--accent, #3b6cf6); color: #fff; border-color: transparent; }',
      '.cit-lab-banner {',
      '  padding: 0.7rem 0.9rem;',
      '  border-radius: calc(var(--radius, 12px) * 0.65);',
      '  border: 1px solid var(--border, #d9d4cb);',
      '  background: var(--surface, #ffffff);',
      '  font-size: 0.9rem;',
      '  line-height: 1.45;',
      '  margin-top: 0.75rem;',
      '}',
      '.cit-lab-banner-success { border-left: 4px solid var(--success, #16a34a); }',
      '.cit-lab-banner-danger { border-left: 4px solid var(--danger, #dc2626); }',
      '.cit-lab-banner-warning { border-left: 4px solid var(--warning, #d97706); }',
      '.cit-lab-banner-accent { border-left: 4px solid var(--accent, #3b6cf6); }',
      '.cit-lab-table-wrap { overflow-x: auto; margin-top: 0.65rem; }',
      '.cit-lab-table {',
      '  width: 100%;',
      '  border-collapse: collapse;',
      '  font-size: 0.85rem;',
      '}',
      '.cit-lab-table th, .cit-lab-table td {',
      '  padding: 0.42rem 0.6rem;',
      '  border-bottom: 1px solid var(--border, #d9d4cb);',
      '  text-align: left;',
      '}',
      '.cit-lab-table th {',
      '  font-size: 0.76rem;',
      '  text-transform: uppercase;',
      '  letter-spacing: 0.04em;',
      '  color: var(--text-muted, #5a6275);',
      '  background: var(--surface-2, #f1ede6);',
      '}',
      '.cit-lab-table tr.is-hi td {',
      '  background: var(--surface-2, #f1ede6);',
      '  font-weight: 700;',
      '  color: var(--accent, #3b6cf6);',
      '}',
      '.cit-lab-svg-box {',
      '  width: 100%;',
      '  overflow-x: auto;',
      '  background: var(--surface, #ffffff);',
      '  border: 1px solid var(--border, #d9d4cb);',
      '  border-radius: calc(var(--radius, 12px) * 0.65);',
      '  padding: 0.5rem;',
      '  margin-top: 0.65rem;',
      '}',
      '.cit-lab-svg-box svg { display: block; margin: 0 auto; max-width: 100%; height: auto; }',
      /* Binary Playground switches */
      '.cit-bit-grid {',
      '  display: grid;',
      '  grid-template-columns: repeat(8, minmax(54px, 1fr));',
      '  gap: 0.45rem;',
      '  margin: 0.7rem 0;',
      '}',
      '@media (max-width: 620px) { .cit-bit-grid { grid-template-columns: repeat(4, 1fr); } }',
      '.cit-bit-btn {',
      '  display: flex;',
      '  flex-direction: column;',
      '  align-items: center;',
      '  justify-content: center;',
      '  gap: 0.2rem;',
      '  padding: 0.55rem 0.3rem;',
      '  border-radius: calc(var(--radius, 12px) * 0.65);',
      '  border: 2px solid var(--border, #d9d4cb);',
      '  background: var(--surface, #ffffff);',
      '  color: var(--text, #1f2430);',
      '  cursor: pointer;',
      '  font-family: var(--font-mono, monospace);',
      '  transition: all 0.12s ease;',
      '}',
      '.cit-bit-btn.is-on {',
      '  border-color: var(--accent, #3b6cf6);',
      '  background: var(--accent, #3b6cf6);',
      '  color: #ffffff;',
      '}',
      '.cit-bit-btn .cit-bit-digit { font-size: 1.45rem; font-weight: 800; line-height: 1.1; }',
      '.cit-bit-btn .cit-bit-weight { font-size: 0.76rem; opacity: 0.88; }',
      '.cit-bit-btn .cit-bit-pow { font-size: 0.68rem; opacity: 0.72; }',
      '.cit-char-cards { display: flex; flex-wrap: wrap; gap: 0.45rem; margin-top: 0.65rem; }',
      '.cit-char-card {',
      '  background: var(--surface, #ffffff);',
      '  border: 1px solid var(--border, #d9d4cb);',
      '  border-radius: calc(var(--radius, 12px) * 0.55);',
      '  padding: 0.42rem 0.58rem;',
      '  text-align: center;',
      '  font-family: var(--font-mono, monospace);',
      '  min-width: 84px;',
      '}',
      '.cit-char-card .cit-cc-ch { font-size: 1.1rem; font-weight: 800; color: var(--accent, #3b6cf6); }',
      '.cit-char-card .cit-cc-meta { font-size: 0.72rem; color: var(--text-muted, #5a6275); }',
      '.cit-char-card .cit-cc-bits { font-size: 0.78rem; margin-top: 0.15rem; letter-spacing: 0.04em; }',
      '.cit-bitstream {',
      '  margin-top: 0.65rem;',
      '  padding: 0.6rem 0.75rem;',
      '  background: var(--surface-2, #f1ede6);',
      '  border-radius: calc(var(--radius, 12px) * 0.55);',
      '  font-family: var(--font-mono, monospace);',
      '  font-size: 0.84rem;',
      '  word-break: break-all;',
      '  line-height: 1.55;',
      '}',
      /* Coin grid */
      '.cit-coin-grid {',
      '  display: grid;',
      '  grid-template-columns: repeat(auto-fill, minmax(24px, 1fr));',
      '  gap: 4px;',
      '  margin-top: 0.65rem;',
      '}',
      '.cit-coin-dot {',
      '  width: 24px;',
      '  height: 24px;',
      '  border-radius: 50%;',
      '  display: inline-flex;',
      '  align-items: center;',
      '  justify-content: center;',
      '  font-size: 0.7rem;',
      '  font-weight: 800;',
      '  font-family: var(--font-mono, monospace);',
      '}',
      '.cit-coin-h { background: var(--accent, #3b6cf6); color: #ffffff; }',
      '.cit-coin-t { background: var(--surface-2, #f1ede6); color: var(--text, #1f2430); border: 1px solid var(--border, #d9d4cb); }',
      /* Comparison bar */
      '.cit-bar-row { margin: 0.45rem 0; }',
      '.cit-bar-meta {',
      '  display: flex;',
      '  justify-content: space-between;',
      '  font-size: 0.82rem;',
      '  margin-bottom: 0.2rem;',
      '}',
      '.cit-bar-track {',
      '  height: 14px;',
      '  background: var(--surface-2, #f1ede6);',
      '  border-radius: 999px;',
      '  overflow: hidden;',
      '}',
      '.cit-bar-fill {',
      '  height: 100%;',
      '  border-radius: 999px;',
      '  transition: width 0.22s ease;',
      '}',
      /* Huffman encoded chips */
      '.cit-code-chips { display: flex; flex-wrap: wrap; gap: 0.3rem; margin-top: 0.5rem; }',
      '.cit-code-chip {',
      '  display: inline-flex;',
      '  align-items: center;',
      '  gap: 0.25rem;',
      '  padding: 0.2rem 0.45rem;',
      '  border-radius: 6px;',
      '  border: 1px solid var(--border, #d9d4cb);',
      '  background: var(--surface, #ffffff);',
      '  font-family: var(--font-mono, monospace);',
      '  font-size: 0.78rem;',
      '  cursor: pointer;',
      '}',
      '.cit-code-chip.is-hi { border-color: var(--accent, #3b6cf6); background: var(--surface-2, #f1ede6); }',
      /* Hamming 7-bit strip */
      '.cit-ham-strip {',
      '  display: grid;',
      '  grid-template-columns: repeat(7, minmax(56px, 1fr));',
      '  gap: 0.4rem;',
      '  margin: 0.65rem 0;',
      '}',
      '@media (max-width: 560px) { .cit-ham-strip { grid-template-columns: repeat(4, 1fr); } }',
      '.cit-ham-cell {',
      '  display: flex;',
      '  flex-direction: column;',
      '  align-items: center;',
      '  padding: 0.45rem 0.25rem;',
      '  border-radius: 8px;',
      '  border: 2px solid var(--border, #d9d4cb);',
      '  background: var(--surface, #ffffff);',
      '  color: var(--text, #1f2430);',
      '  font-family: var(--font-mono, monospace);',
      '  cursor: pointer;',
      '}',
      '.cit-ham-cell.is-parity { background: var(--surface-2, #f1ede6); }',
      '.cit-ham-cell.is-flipped { border-color: var(--danger, #dc2626); }',
      '.cit-ham-cell.is-target { box-shadow: 0 0 0 2px var(--warning, #d97706); }',
      /* OTP table */
      '.cit-xor-row-grid {',
      '  display: grid;',
      '  grid-template-columns: 110px 1fr;',
      '  gap: 0.35rem 0.6rem;',
      '  align-items: center;',
      '  font-family: var(--font-mono, monospace);',
      '  font-size: 0.82rem;',
      '}',
      '.cit-xor-bytes { display: flex; flex-wrap: wrap; gap: 0.35rem; }',
      '.cit-xor-byte {',
      '  padding: 0.25rem 0.45rem;',
      '  border-radius: 6px;',
      '  border: 1px solid var(--border, #d9d4cb);',
      '  background: var(--surface, #ffffff);',
      '  text-align: center;',
      '}',
      '.cit-xor-byte-hi { border-color: var(--accent, #3b6cf6); }',
      '.cit-svg-on-solid { fill: #ffffff; }',
      '[data-theme="dark"] .cit-svg-on-solid { fill: #0f172a; }',
      '[data-theme="dark"] .cit-lab-tag,',
      '[data-theme="dark"] .cit-lab-btn-primary,',
      '[data-theme="dark"] .cit-lab-btn-accent2,',
      '[data-theme="dark"] .cit-lab-btn-success,',
      '[data-theme="dark"] .cit-lab-btn-danger,',
      '[data-theme="dark"] .cit-lab-btn.is-active,',
      '[data-theme="dark"] .cit-lab-badge-success,',
      '[data-theme="dark"] .cit-lab-badge-danger,',
      '[data-theme="dark"] .cit-lab-badge-warning,',
      '[data-theme="dark"] .cit-lab-badge-accent,',
      '[data-theme="dark"] .cit-bit-btn.is-on,',
      '[data-theme="dark"] .cit-coin-h,',
      '[data-theme="dark"] .cit-dfa-cell.is-cur,',
      '[data-theme="dark"] .cit-tm-cell.is-head,',
      '[data-theme="dark"] .cit-edge-pill.is-clash { color: #0f172a; }'
    ].join('\n');
    document.head.appendChild(style);
  }

  // --------------------------------------------------------------------------
  // Helpers
  // --------------------------------------------------------------------------
  function escHtml(str) {
    return String(str)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  function toBin8(n) {
    var s = (n & 0xff).toString(2);
    while (s.length < 8) s = '0' + s;
    return s;
  }

  function toHex2(n) {
    var s = (n & 0xff).toString(16).toUpperCase();
    return s.length < 2 ? '0' + s : s;
  }

  function asciiLabel(code) {
    var ctrl = [
      'NUL','SOH','STX','ETX','EOT','ENQ','ACK','BEL',
      'BS','TAB','LF','VT','FF','CR','SO','SI',
      'DLE','DC1','DC2','DC3','DC4','NAK','SYN','ETB',
      'CAN','EM','SUB','ESC','FS','GS','RS','US'
    ];
    if (code >= 0 && code <= 31) return ctrl[code] + ' (ctrl)';
    if (code === 32) return "'␣' (Space)";
    if (code >= 33 && code <= 126) return "'" + String.fromCharCode(code) + "'";
    if (code === 127) return 'DEL (ctrl)';
    return 'Extended (' + code + ')';
  }

  function stringToUtf8Bytes(str) {
    var bytes = [];
    for (var i = 0; i < str.length; i++) {
      var code = str.charCodeAt(i);
      if (code < 0x80) {
        bytes.push({ ch: str.charAt(i), val: code });
      } else if (code < 0x800) {
        bytes.push({ ch: str.charAt(i), val: 0xc0 | (code >> 6) });
        bytes.push({ ch: str.charAt(i), val: 0x80 | (code & 0x3f) });
      } else if (code >= 0xd800 && code <= 0xdbff && i + 1 < str.length) {
        var low = str.charCodeAt(i + 1);
        if (low >= 0xdc00 && low <= 0xdfff) {
          var cp = 0x10000 + ((code - 0xd800) << 10) + (low - 0xdc00);
          var pair = str.charAt(i) + str.charAt(i + 1);
          bytes.push({ ch: pair, val: 0xf0 | (cp >> 18) });
          bytes.push({ ch: pair, val: 0x80 | ((cp >> 12) & 0x3f) });
          bytes.push({ ch: pair, val: 0x80 | ((cp >> 6) & 0x3f) });
          bytes.push({ ch: pair, val: 0x80 | (cp & 0x3f) });
          i++;
        } else {
          bytes.push({ ch: str.charAt(i), val: 0x3f });
        }
      } else {
        bytes.push({ ch: str.charAt(i), val: 0xe0 | (code >> 12) });
        bytes.push({ ch: str.charAt(i), val: 0x80 | ((code >> 6) & 0x3f) });
        bytes.push({ ch: str.charAt(i), val: 0x80 | (code & 0x3f) });
      }
    }
    return bytes;
  }

  function visibleChar(ch) {
    if (ch === ' ') return '␣';
    if (ch === '\n') return '↵';
    if (ch === '\t') return '⇥';
    return ch;
  }

  function randomByte() {
    if (typeof window !== 'undefined' && window.crypto && window.crypto.getRandomValues) {
      var arr = new Uint8Array(1);
      window.crypto.getRandomValues(arr);
      return arr[0];
    }
    return Math.floor(Math.random() * 256);
  }

  function binaryEntropy(p) {
    if (p <= 0 || p >= 1) return 0;
    return -(p * Math.log2(p) + (1 - p) * Math.log2(1 - p));
  }

  function buildHuffman(text) {
    var freqMap = {};
    for (var i = 0; i < text.length; i++) {
      var ch = text.charAt(i);
      freqMap[ch] = (freqMap[ch] || 0) + 1;
    }
    var symbols = Object.keys(freqMap);
    if (symbols.length === 0) {
      return { root: null, codes: {}, freqMap: freqMap, symbols: [], totalBits: 0, entropy: 0 };
    }

    var nextId = 1;
    var nodes = symbols.map(function (ch) {
      return {
        id: nextId++,
        ch: ch,
        freq: freqMap[ch],
        left: null,
        right: null,
        minChar: ch
      };
    });

    function sortQueue(arr) {
      arr.sort(function (a, b) {
        if (a.freq !== b.freq) return a.freq - b.freq;
        var aLeaf = a.ch !== null ? 0 : 1;
        var bLeaf = b.ch !== null ? 0 : 1;
        if (aLeaf !== bLeaf) return aLeaf - bLeaf;
        return a.minChar < b.minChar ? -1 : (a.minChar > b.minChar ? 1 : a.id - b.id);
      });
    }

    var root;
    if (nodes.length === 1) {
      root = nodes[0];
    } else {
      var q = nodes.slice();
      while (q.length > 1) {
        sortQueue(q);
        var a = q.shift();
        var b = q.shift();
        var parent = {
          id: nextId++,
          ch: null,
          freq: a.freq + b.freq,
          left: a,
          right: b,
          minChar: a.minChar < b.minChar ? a.minChar : b.minChar
        };
        q.push(parent);
      }
      root = q[0];
    }

    var codes = {};
    if (symbols.length === 1) {
      codes[symbols[0]] = '0';
    } else {
      (function walk(node, prefix) {
        if (!node) return;
        if (node.ch !== null) {
          codes[node.ch] = prefix;
          return;
        }
        walk(node.left, prefix + '0');
        walk(node.right, prefix + '1');
      })(root, '');
    }

    var totalBits = 0;
    var entropy = 0;
    var n = text.length;
    for (var j = 0; j < symbols.length; j++) {
      var s = symbols[j];
      var count = freqMap[s];
      totalBits += count * codes[s].length;
      var p = count / n;
      entropy -= p * Math.log2(p);
    }

    return {
      root: root,
      codes: codes,
      freqMap: freqMap,
      symbols: symbols,
      totalBits: totalBits,
      entropy: entropy
    };
  }

  function hammingEncode(d1, d2, d3, d4) {
    var p1 = d1 ^ d2 ^ d4;
    var p2 = d1 ^ d3 ^ d4;
    var p3 = d2 ^ d3 ^ d4;
    // 1-indexed positions 1..7 stored in array index 0..6: [p1, p2, d1, p3, d2, d3, d4]
    return [p1, p2, d1, p3, d2, d3, d4];
  }

  function hammingDecode(rx) {
    var s1 = rx[0] ^ rx[2] ^ rx[4] ^ rx[6]; // Circle A: pos 1,3,5,7
    var s2 = rx[1] ^ rx[2] ^ rx[5] ^ rx[6]; // Circle B: pos 2,3,6,7
    var s3 = rx[3] ^ rx[4] ^ rx[5] ^ rx[6]; // Circle C: pos 4,5,6,7
    var syndrome = s1 + (s2 << 1) + (s3 << 2);
    var repaired = rx.slice();
    if (syndrome >= 1 && syndrome <= 7) {
      repaired[syndrome - 1] ^= 1;
    }
    return {
      s1: s1,
      s2: s2,
      s3: s3,
      syndrome: syndrome,
      repaired: repaired,
      data: [repaired[2], repaired[4], repaired[5], repaired[6]]
    };
  }

  // ==========================================================================
  // LAB 1: 'binary-playground' (Chapter 01)
  // ==========================================================================
  window.CIT_LABS['binary-playground'] = function (container) {
    ensureLabStyles();
    if (!container) return;

    // Default to 82 ('R' for Ryan!)
    var byteVal = 82;
    var sampleText = 'Ryan';
    var weights = [128, 64, 32, 16, 8, 4, 2, 1];
    var powLabels = ['2⁷', '2⁶', '2⁵', '2⁴', '2³', '2²', '2¹', '2⁰'];

    container.innerHTML = [
      '<div class="cit-lab" data-lab-id="binary-playground">',
      '  <div class="cit-lab-head">',
      '    <h3 class="cit-lab-title"><span class="cit-lab-tag">Lab 1</span> Binary Playground: 8-Bit Switchboard &amp; Text Encoder</h3>',
      '  </div>',
      '  <p class="cit-lab-try"><strong>Try this!</strong> Flip the 8 bit switches to build <strong>42</strong> (or <strong>65</strong> for \'A\'), then type your name (like <strong>"Ryan"</strong>) below to see the exact stream of 0s and 1s inside a computer!</p>',
      '  <div class="cit-lab-section">',
      '    <div class="cit-lab-head">',
      '      <h4 class="cit-lab-section-title" style="margin:0;">Part A: 8-Bit Byte Switchboard</h4>',
      '      <div class="cit-lab-row">',
      '        <button type="button" class="cit-lab-btn cit-lab-btn-sm" data-preset="0">Zero (0)</button>',
      '        <button type="button" class="cit-lab-btn cit-lab-btn-sm" data-preset="42">42</button>',
      '        <button type="button" class="cit-lab-btn cit-lab-btn-sm" data-preset="65">\'A\' (65)</button>',
      '        <button type="button" class="cit-lab-btn cit-lab-btn-sm" data-preset="82">\'R\' (82)</button>',
      '        <button type="button" class="cit-lab-btn cit-lab-btn-sm" data-preset="255">Max (255)</button>',
      '        <button type="button" class="cit-lab-btn cit-lab-btn-sm" data-action="flip">Invert All</button>',
      '        <button type="button" class="cit-lab-btn cit-lab-btn-sm" data-action="rand">Random</button>',
      '      </div>',
      '    </div>',
      '    <div class="cit-bit-grid" data-role="bit-grid"></div>',
      '    <div class="cit-lab-muted cit-lab-mono" data-role="sum-line" style="margin-top:0.35rem;"></div>',
      '    <div class="cit-lab-stats" data-role="byte-stats"></div>',
      '  </div>',
      '  <div class="cit-lab-section">',
      '    <h4 class="cit-lab-section-title">Part B: Text-to-Binary Encoder</h4>',
      '    <div class="cit-lab-row">',
      '      <input type="text" class="cit-lab-input" data-role="text-in" maxlength="36" value="Ryan" aria-label="Text to encode in binary" style="flex:1;min-width:170px;" />',
      '      <button type="button" class="cit-lab-btn cit-lab-btn-sm" data-word="Ryan">Ryan</button>',
      '      <button type="button" class="cit-lab-btn cit-lab-btn-sm" data-word="HI!">HI!</button>',
      '      <button type="button" class="cit-lab-btn cit-lab-btn-sm" data-word="Bits">Bits</button>',
      '      <button type="button" class="cit-lab-btn cit-lab-btn-sm" data-word="2026">2026</button>',
      '    </div>',
      '    <div class="cit-lab-row" style="margin-top:0.55rem;" data-role="text-summary"></div>',
      '    <div class="cit-char-cards" data-role="char-cards"></div>',
      '    <div class="cit-bitstream" data-role="bitstream"></div>',
      '  </div>',
      '</div>'
    ].join('\n');

    var bitGrid = container.querySelector('[data-role="bit-grid"]');
    var sumLine = container.querySelector('[data-role="sum-line"]');
    var byteStats = container.querySelector('[data-role="byte-stats"]');
    var textIn = container.querySelector('[data-role="text-in"]');
    var textSummary = container.querySelector('[data-role="text-summary"]');
    var charCards = container.querySelector('[data-role="char-cards"]');
    var bitstreamEl = container.querySelector('[data-role="bitstream"]');

    function renderByte() {
      var html = '';
      var activeParts = [];
      for (var i = 0; i < 8; i++) {
        var bit = (byteVal & weights[i]) ? 1 : 0;
        if (bit) activeParts.push(String(weights[i]));
        html += '<button type="button" class="cit-bit-btn' + (bit ? ' is-on' : '') + '" data-bit-idx="' + i + '" aria-pressed="' + (bit ? 'true' : 'false') + '">' +
          '<span class="cit-bit-digit">' + bit + '</span>' +
          '<span class="cit-bit-weight">' + weights[i] + '</span>' +
          '<span class="cit-bit-pow">' + powLabels[i] + '</span>' +
          '</button>';
      }
      bitGrid.innerHTML = html;

      sumLine.textContent = activeParts.length > 0
        ? 'Place-value sum: ' + activeParts.join(' + ') + ' = ' + byteVal
        : 'Place-value sum: 0 (all switches OFF)';

      var bin = toBin8(byteVal);
      var binSpaced = bin.slice(0, 4) + ' ' + bin.slice(4);
      byteStats.innerHTML = [
        '<div class="cit-lab-stat"><div class="cit-lab-stat-label">Binary (8 bits)</div><div class="cit-lab-stat-val">' + binSpaced + '</div></div>',
        '<div class="cit-lab-stat"><div class="cit-lab-stat-label">Decimal (Base 10)</div><div class="cit-lab-stat-val">' + byteVal + '</div></div>',
        '<div class="cit-lab-stat"><div class="cit-lab-stat-label">Hexadecimal (Base 16)</div><div class="cit-lab-stat-val">0x' + toHex2(byteVal) + '</div></div>',
        '<div class="cit-lab-stat"><div class="cit-lab-stat-label">ASCII Character</div><div class="cit-lab-stat-val">' + escHtml(asciiLabel(byteVal)) + '</div></div>'
      ].join('');
    }

    function renderText() {
      var val = textIn.value || '';
      var bytes = stringToUtf8Bytes(val);
      textSummary.innerHTML =
        '<span class="cit-lab-badge">Characters: ' + val.length + '</span>' +
        '<span class="cit-lab-badge">Bytes: ' + bytes.length + '</span>' +
        '<span class="cit-lab-badge cit-lab-badge-accent">Total Bits: ' + (bytes.length * 8) + '</span>';

      if (bytes.length === 0) {
        charCards.innerHTML = '<span class="cit-lab-muted">Type any word above to see its binary bytes!</span>';
        bitstreamEl.textContent = '(empty bitstream)';
        return;
      }

      var cardsHtml = '';
      var streamParts = [];
      for (var i = 0; i < bytes.length; i++) {
        var b = bytes[i];
        var bin = toBin8(b.val);
        streamParts.push(bin);
        cardsHtml += '<div class="cit-char-card" data-load-byte="' + b.val + '" title="Click to load into the 8-bit switchboard above" style="cursor:pointer;">' +
          '<div class="cit-cc-ch">' + escHtml(visibleChar(b.ch)) + '</div>' +
          '<div class="cit-cc-meta">Dec ' + b.val + ' · 0x' + toHex2(b.val) + '</div>' +
          '<div class="cit-cc-bits">' + bin + '</div>' +
          '</div>';
      }
      charCards.innerHTML = cardsHtml;
      bitstreamEl.innerHTML = '<strong>Raw Bitstream:</strong> ' + escHtml(streamParts.join(' '));
    }

    var mounted = true;
    var labRoot = container.querySelector('.cit-lab');

    bitGrid.addEventListener('click', function (e) {
      if (!mounted) return;
      var btn = e.target.closest('[data-bit-idx]');
      if (!btn) return;
      var idx = parseInt(btn.getAttribute('data-bit-idx'), 10);
      byteVal ^= weights[idx];
      renderByte();
    });

    function onClick(e) {
      if (!mounted) return;
      if (labRoot && typeof container.contains === 'function' && !container.contains(labRoot)) {
        cleanup();
        return;
      }
      var preset = e.target.closest('[data-preset]');
      if (preset) {
        byteVal = parseInt(preset.getAttribute('data-preset'), 10) & 0xff;
        renderByte();
        return;
      }
      var action = e.target.closest('[data-action]');
      if (action) {
        var act = action.getAttribute('data-action');
        if (act === 'flip') byteVal = (~byteVal) & 0xff;
        if (act === 'rand') byteVal = randomByte();
        renderByte();
        return;
      }
      var wordBtn = e.target.closest('[data-word]');
      if (wordBtn) {
        textIn.value = wordBtn.getAttribute('data-word');
        renderText();
        return;
      }
      var card = e.target.closest('[data-load-byte]');
      if (card) {
        byteVal = parseInt(card.getAttribute('data-load-byte'), 10) & 0xff;
        renderByte();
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
    textIn.addEventListener('input', renderText);

    textIn.value = sampleText;
    renderByte();
    renderText();

    return cleanup;
  };

  // ==========================================================================
  // LAB 2: 'entropy-coin' (Chapter 03)
  // ==========================================================================
  window.CIT_LABS['entropy-coin'] = function (container) {
    ensureLabStyles();
    if (!container) return;

    var p = 0.50;
    var flips = []; // array of 1 (Heads) / 0 (Tails)

    container.innerHTML = [
      '<div class="cit-lab" data-lab-id="entropy-coin">',
      '  <div class="cit-lab-head">',
      '    <h3 class="cit-lab-title"><span class="cit-lab-tag">Lab 3</span> Shannon Entropy &amp; The Loaded Coin</h3>',
      '  </div>',
      '  <p class="cit-lab-try"><strong>Try this!</strong> Slide Heads probability <em>p</em> from <strong>0.50</strong> (maximum surprise!) to <strong>0.90</strong> and <strong>1.00</strong>, then click <strong>Flip 100 Coins</strong> to watch empirical randomness match Shannon\'s curve!</p>',
      '  <div class="cit-lab-section">',
      '    <div class="cit-lab-row" style="justify-content:space-between;margin-bottom:0.4rem;">',
      '      <label class="cit-lab-mono" style="font-weight:700;">Heads Probability: p = <span data-role="p-val">0.50</span> <span class="cit-lab-muted">(Tails = <span data-role="q-val">0.50</span>)</span></label>',
      '      <div class="cit-lab-row">',
      '        <button type="button" class="cit-lab-btn cit-lab-btn-sm" data-p="0.50">Fair Coin (0.50)</button>',
      '        <button type="button" class="cit-lab-btn cit-lab-btn-sm" data-p="0.75">Loaded (0.75)</button>',
      '        <button type="button" class="cit-lab-btn cit-lab-btn-sm" data-p="0.90">Biased (0.90)</button>',
      '        <button type="button" class="cit-lab-btn cit-lab-btn-sm" data-p="1.00">Double-Headed (1.00)</button>',
      '        <button type="button" class="cit-lab-btn cit-lab-btn-sm" data-p="0.00">All Tails (0.00)</button>',
      '      </div>',
      '    </div>',
      '    <input type="range" class="cit-lab-slider" data-role="p-slider" min="0" max="1" step="0.01" value="0.50" aria-label="Heads probability p" />',
      '    <div class="cit-lab-svg-box" data-role="curve-svg"></div>',
      '    <div class="cit-lab-stats" data-role="entropy-stats"></div>',
      '  </div>',
      '  <div class="cit-lab-section">',
      '    <div class="cit-lab-head">',
      '      <h4 class="cit-lab-section-title" style="margin:0;">Live Experiment: Flip 100 Coins</h4>',
      '      <div class="cit-lab-row">',
      '        <button type="button" class="cit-lab-btn cit-lab-btn-primary" data-action="flip100">Flip 100 Coins</button>',
      '        <button type="button" class="cit-lab-btn" data-action="clear-flips">Clear</button>',
      '      </div>',
      '    </div>',
      '    <div data-role="flip-summary" class="cit-lab-muted">Click <strong>Flip 100 Coins</strong> to generate 100 simulated flips at your chosen probability p.</div>',
      '    <div class="cit-coin-grid" data-role="coin-grid"></div>',
      '  </div>',
      '</div>'
    ].join('\n');

    var pValEl = container.querySelector('[data-role="p-val"]');
    var qValEl = container.querySelector('[data-role="q-val"]');
    var slider = container.querySelector('[data-role="p-slider"]');
    var curveSvg = container.querySelector('[data-role="curve-svg"]');
    var statsEl = container.querySelector('[data-role="entropy-stats"]');
    var flipSummary = container.querySelector('[data-role="flip-summary"]');
    var coinGrid = container.querySelector('[data-role="coin-grid"]');

    // Precompute smooth Binary Entropy curve coordinates once
    var W = 540, H = 225, padL = 52, padR = 22, padT = 22, padB = 38;
    var plotW = W - padL - padR;
    var plotH = H - padT - padB;

    function xFor(prob) { return padL + prob * plotW; }
    function yFor(ent) { return padT + (1 - ent) * plotH; }

    var curvePts = [];
    for (var i = 0; i <= 100; i++) {
      var pi = i / 100;
      var hi = binaryEntropy(pi);
      curvePts.push(xFor(pi).toFixed(1) + ',' + yFor(hi).toFixed(1));
    }
    var linePath = 'M ' + curvePts.join(' L ');
    var areaPath = 'M ' + xFor(0).toFixed(1) + ',' + yFor(0).toFixed(1) + ' L ' + curvePts.join(' L ') + ' L ' + xFor(1).toFixed(1) + ',' + yFor(0).toFixed(1) + ' Z';

    function formatSurprisal(prob) {
      if (prob <= 0) return '∞ bits';
      if (prob >= 1) return '0.00 bits';
      return (-Math.log2(prob)).toFixed(2) + ' bits';
    }

    function render() {
      var q = Math.max(0, Math.min(1, 1 - p));
      var ent = binaryEntropy(p);
      pValEl.textContent = p.toFixed(2);
      qValEl.textContent = q.toFixed(2);
      slider.value = p.toFixed(2);

      var cx = xFor(p);
      var cy = yFor(ent);

      // Optional empirical marker if flips exist
      var empMarker = '';
      if (flips.length > 0) {
        var heads = 0;
        for (var k = 0; k < flips.length; k++) heads += flips[k];
        var pHat = heads / flips.length;
        var hHat = binaryEntropy(pHat);
        var ex = xFor(pHat);
        var ey = yFor(hHat);
        empMarker =
          '<g>' +
          '<polygon points="' + ex.toFixed(1) + ',' + (ey - 7).toFixed(1) + ' ' +
          (ex + 7).toFixed(1) + ',' + ey.toFixed(1) + ' ' +
          ex.toFixed(1) + ',' + (ey + 7).toFixed(1) + ' ' +
          (ex - 7).toFixed(1) + ',' + ey.toFixed(1) + '" fill="var(--success, #16a34a)" stroke="var(--surface, #fff)" stroke-width="2" />' +
          '</g>';
      }

      var yTicks = [0, 0.25, 0.5, 0.75, 1.0];
      var xTicks = [0, 0.25, 0.5, 0.75, 1.0];
      var gridLines = '';
      for (var yi = 0; yi < yTicks.length; yi++) {
        var yy = yFor(yTicks[yi]);
        gridLines += '<line x1="' + padL + '" y1="' + yy.toFixed(1) + '" x2="' + (W - padR) + '" y2="' + yy.toFixed(1) + '" stroke="var(--border, #d9d4cb)" stroke-dasharray="' + (yTicks[yi] === 0 ? '' : '3,3') + '" />';
        gridLines += '<text x="' + (padL - 8) + '" y="' + (yy + 4).toFixed(1) + '" text-anchor="end" font-size="11" fill="var(--text-muted, #5a6275)">' + yTicks[yi].toFixed(2) + '</text>';
      }
      for (var xi = 0; xi < xTicks.length; xi++) {
        var xx = xFor(xTicks[xi]);
        gridLines += '<line x1="' + xx.toFixed(1) + '" y1="' + padT + '" x2="' + xx.toFixed(1) + '" y2="' + (H - padB) + '" stroke="var(--border, #d9d4cb)" stroke-dasharray="' + (xTicks[xi] === 0 ? '' : '3,3') + '" />';
        gridLines += '<text x="' + xx.toFixed(1) + '" y="' + (H - padB + 16) + '" text-anchor="middle" font-size="11" fill="var(--text-muted, #5a6275)">' + xTicks[xi].toFixed(2) + '</text>';
      }

      var labelAnchor = p > 0.72 ? 'end' : (p < 0.28 ? 'start' : 'middle');
      var labelDx = p > 0.72 ? -10 : (p < 0.28 ? 10 : 0);
      var labelY = ent > 0.85 ? cy + 20 : cy - 12;

      curveSvg.innerHTML = [
        '<svg viewBox="0 0 ' + W + ' ' + H + '" role="img" aria-label="Binary entropy curve H(p)">',
        gridLines,
        '  <path d="' + areaPath + '" fill="var(--accent, #3b6cf6)" opacity="0.12" />',
        '  <path d="' + linePath + '" fill="none" stroke="var(--accent, #3b6cf6)" stroke-width="3" stroke-linecap="round" />',
        '  <line x1="' + cx.toFixed(1) + '" y1="' + cy.toFixed(1) + '" x2="' + cx.toFixed(1) + '" y2="' + yFor(0).toFixed(1) + '" stroke="var(--accent-2, #8b5cf6)" stroke-width="1.5" stroke-dasharray="4,3" />',
        '  <line x1="' + padL + '" y1="' + cy.toFixed(1) + '" x2="' + cx.toFixed(1) + '" y2="' + cy.toFixed(1) + '" stroke="var(--accent-2, #8b5cf6)" stroke-width="1.5" stroke-dasharray="4,3" />',
        empMarker,
        '  <circle cx="' + cx.toFixed(1) + '" cy="' + cy.toFixed(1) + '" r="10" fill="var(--accent, #3b6cf6)" opacity="0.22" />',
        '  <circle cx="' + cx.toFixed(1) + '" cy="' + cy.toFixed(1) + '" r="6" fill="var(--accent, #3b6cf6)" stroke="var(--surface, #fff)" stroke-width="2" />',
        '  <text x="' + (cx + labelDx).toFixed(1) + '" y="' + labelY.toFixed(1) + '" text-anchor="' + labelAnchor + '" font-size="12" font-weight="700" fill="var(--text, #1f2430)">H(' + p.toFixed(2) + ') = ' + ent.toFixed(3) + ' bits</text>',
        '  <text x="' + (padL + plotW / 2).toFixed(1) + '" y="' + (H - 5) + '" text-anchor="middle" font-size="12" font-weight="600" fill="var(--text-muted, #5a6275)">Probability of Heads (p)</text>',
        '  <text x="14" y="' + (padT + plotH / 2).toFixed(1) + '" text-anchor="middle" font-size="12" font-weight="600" fill="var(--text-muted, #5a6275)" transform="rotate(-90 14 ' + (padT + plotH / 2).toFixed(1) + ')">Entropy H(p) [bits]</text>',
        '</svg>'
      ].join('\n');

      var mood = ent > 0.99
        ? 'Maximum surprise! Every flip is a full coin toss.'
        : (ent < 0.001 ? 'Zero surprise — you already know the outcome!' : (ent > 0.7 ? 'Fairly unpredictable.' : 'Mostly predictable — compressible!'));

      statsEl.innerHTML = [
        '<div class="cit-lab-stat"><div class="cit-lab-stat-label">Shannon Entropy H(p)</div><div class="cit-lab-stat-val">' + ent.toFixed(3) + ' bits</div><div class="cit-lab-muted">' + mood + '</div></div>',
        '<div class="cit-lab-stat"><div class="cit-lab-stat-label">Surprisal of Heads</div><div class="cit-lab-stat-val">' + formatSurprisal(p) + '</div><div class="cit-lab-muted">-log₂(' + p.toFixed(2) + ')</div></div>',
        '<div class="cit-lab-stat"><div class="cit-lab-stat-label">Surprisal of Tails</div><div class="cit-lab-stat-val">' + formatSurprisal(q) + '</div><div class="cit-lab-muted">-log₂(' + q.toFixed(2) + ')</div></div>',
        '<div class="cit-lab-stat"><div class="cit-lab-stat-label">Ideal Bits for 100 Flips</div><div class="cit-lab-stat-val">' + (ent * 100).toFixed(1) + ' bits</div><div class="cit-lab-muted">vs 100 uncompressed bits</div></div>'
      ].join('');
    }

    function renderFlips() {
      if (flips.length === 0) {
        flipSummary.innerHTML = 'Click <strong>Flip 100 Coins</strong> to generate 100 simulated flips at your chosen probability p.';
        coinGrid.innerHTML = '';
        return;
      }
      var heads = 0;
      var html = '';
      for (var i = 0; i < flips.length; i++) {
        if (flips[i] === 1) {
          heads++;
          html += '<span class="cit-coin-dot cit-coin-h" title="Heads">H</span>';
        } else {
          html += '<span class="cit-coin-dot cit-coin-t" title="Tails">T</span>';
        }
      }
      var tails = flips.length - heads;
      var pHat = heads / flips.length;
      var empH = binaryEntropy(pHat);
      var trueH = binaryEntropy(p);
      flipSummary.innerHTML =
        '<div class="cit-lab-row">' +
        '<span class="cit-lab-badge cit-lab-badge-accent">Heads: ' + heads + ' (' + (pHat * 100).toFixed(0) + '%)</span>' +
        '<span class="cit-lab-badge">Tails: ' + tails + ' (' + ((1 - pHat) * 100).toFixed(0) + '%)</span>' +
        '<span class="cit-lab-badge cit-lab-badge-success">Empirical H(p̂) = ' + empH.toFixed(3) + ' bits (green ◆)</span>' +
        '<span class="cit-lab-badge">True H(p) = ' + trueH.toFixed(3) + ' bits</span>' +
        '</div>';
      coinGrid.innerHTML = html;
    }

    var mounted = true;
    var labRoot = container.querySelector('.cit-lab');

    slider.addEventListener('input', function () {
      if (!mounted) return;
      p = Math.max(0, Math.min(1, parseFloat(slider.value) || 0));
      render();
    });

    function onClick(e) {
      if (!mounted) return;
      if (labRoot && typeof container.contains === 'function' && !container.contains(labRoot)) {
        cleanup();
        return;
      }
      var pBtn = e.target.closest('[data-p]');
      if (pBtn) {
        p = parseFloat(pBtn.getAttribute('data-p'));
        render();
        return;
      }
      var actBtn = e.target.closest('[data-action]');
      if (!actBtn) return;
      var act = actBtn.getAttribute('data-action');
      if (act === 'flip100') {
        flips = [];
        for (var i = 0; i < 100; i++) {
          flips.push(Math.random() < p ? 1 : 0);
        }
        renderFlips();
        render();
      } else if (act === 'clear-flips') {
        flips = [];
        renderFlips();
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
  // LAB 3: 'huffman-coder' (Chapter 04)
  // ==========================================================================
  window.CIT_LABS['huffman-coder'] = function (container) {
    ensureLabStyles();
    if (!container) return;

    var highlightedChar = null;

    container.innerHTML = [
      '<div class="cit-lab" data-lab-id="huffman-coder">',
      '  <div class="cit-lab-head">',
      '    <h3 class="cit-lab-title"><span class="cit-lab-tag">Lab 4</span> Live Huffman Compressor &amp; Tree Builder</h3>',
      '  </div>',
      '  <p class="cit-lab-try"><strong>Try this!</strong> Compare <strong>"AAAAABBC"</strong> against <strong>"BANANA BANDANA"</strong> or <strong>"ABCDEFGH"</strong> — click any character row or encoded chip to trace its 0/1 path down the Huffman tree!</p>',
      '  <div class="cit-lab-section">',
      '    <div class="cit-lab-row">',
      '      <input type="text" class="cit-lab-input" data-role="huff-in" maxlength="100" value="BANANA BANDANA" aria-label="Text to compress with Huffman coding" style="flex:1;min-width:190px;" />',
      '      <button type="button" class="cit-lab-btn cit-lab-btn-sm" data-sample="BANANA BANDANA">BANANA BANDANA</button>',
      '      <button type="button" class="cit-lab-btn cit-lab-btn-sm" data-sample="AAAAABBC">AAAAABBC</button>',
      '      <button type="button" class="cit-lab-btn cit-lab-btn-sm" data-sample="HELLO RYAN">HELLO RYAN</button>',
      '      <button type="button" class="cit-lab-btn cit-lab-btn-sm" data-sample="ABCDEFGH">ABCDEFGH</button>',
      '    </div>',
      '    <div data-role="bars" style="margin-top:0.8rem;"></div>',
      '  </div>',
      '  <div class="cit-lab-section">',
      '    <h4 class="cit-lab-section-title">Visual Huffman Tree (Left = 0, Right = 1)</h4>',
      '    <div class="cit-lab-svg-box" data-role="tree-svg"></div>',
      '  </div>',
      '  <div class="cit-lab-section">',
      '    <h4 class="cit-lab-section-title">Frequency &amp; Prefix-Free Code Table</h4>',
      '    <div class="cit-lab-table-wrap" data-role="code-table"></div>',
      '  </div>',
      '  <div class="cit-lab-section">',
      '    <h4 class="cit-lab-section-title">Encoded Bitstring (Instant Prefix-Free Decoding)</h4>',
      '    <div class="cit-code-chips" data-role="chips"></div>',
      '    <div class="cit-bitstream" data-role="raw-bits"></div>',
      '  </div>',
      '</div>'
    ].join('\n');

    var input = container.querySelector('[data-role="huff-in"]');
    var barsEl = container.querySelector('[data-role="bars"]');
    var treeSvgEl = container.querySelector('[data-role="tree-svg"]');
    var tableEl = container.querySelector('[data-role="code-table"]');
    var chipsEl = container.querySelector('[data-role="chips"]');
    var rawBitsEl = container.querySelector('[data-role="raw-bits"]');

    function renderTreeSvg(huff) {
      if (!huff.root) {
        treeSvgEl.innerHTML = '<div class="cit-lab-muted" style="padding:0.75rem;text-align:center;">Type at least 1 character to build a Huffman tree.</div>';
        return;
      }

      // Compute tidy layout: in-order leaf x indices, depth for y
      var leafCount = 0;
      var maxDepth = 0;
      var posMap = {};
      var leafGap = 62;
      var levelH = 68;

      function assignPos(node, depth) {
        if (depth > maxDepth) maxDepth = depth;
        if (!node.left && !node.right) {
          var x = 44 + leafCount * leafGap;
          leafCount++;
          posMap[node.id] = { x: x, y: 34 + depth * levelH };
          return posMap[node.id];
        }
        var lp = assignPos(node.left, depth + 1);
        var rp = assignPos(node.right, depth + 1);
        posMap[node.id] = { x: (lp.x + rp.x) / 2, y: 34 + depth * levelH };
        return posMap[node.id];
      }
      assignPos(huff.root, 0);

      // Find highlighted path node IDs if a char is selected
      var hiNodeIds = {};
      if (highlightedChar !== null && huff.codes[highlightedChar]) {
        var cur = huff.root;
        hiNodeIds[cur.id] = true;
        if (huff.symbols.length > 1) {
          var codeStr = huff.codes[highlightedChar];
          for (var c = 0; c < codeStr.length; c++) {
            cur = codeStr.charAt(c) === '0' ? cur.left : cur.right;
            if (cur) hiNodeIds[cur.id] = true;
          }
        }
      }

      var svgW = Math.max(360, leafCount * leafGap + 44);
      var svgH = Math.max(120, (maxDepth + 1) * levelH + 44);
      var edgesSvg = '';
      var nodesSvg = '';

      function draw(node) {
        var p = posMap[node.id];
        if (node.left) {
          var lp = posMap[node.left.id];
          var onHiL = !!(hiNodeIds[node.id] && hiNodeIds[node.left.id]);
          var mxL = (p.x + lp.x) / 2;
          var myL = (p.y + lp.y) / 2;
          edgesSvg += '<line x1="' + p.x + '" y1="' + p.y + '" x2="' + lp.x + '" y2="' + lp.y + '" stroke="' + (onHiL ? 'var(--accent, #3b6cf6)' : 'var(--border, #d9d4cb)') + '" stroke-width="' + (onHiL ? '3.5' : '2') + '" />';
          edgesSvg += '<circle cx="' + mxL + '" cy="' + myL + '" r="9" fill="var(--surface, #fff)" stroke="' + (onHiL ? 'var(--accent, #3b6cf6)' : 'var(--border, #d9d4cb)') + '" stroke-width="1.5" />';
          edgesSvg += '<text x="' + mxL + '" y="' + (myL + 3.5) + '" text-anchor="middle" font-size="10" font-weight="700" fill="' + (onHiL ? 'var(--accent, #3b6cf6)' : 'var(--text-muted, #5a6275)') + '">0</text>';
          draw(node.left);
        }
        if (node.right) {
          var rp = posMap[node.right.id];
          var onHiR = !!(hiNodeIds[node.id] && hiNodeIds[node.right.id]);
          var mxR = (p.x + rp.x) / 2;
          var myR = (p.y + rp.y) / 2;
          edgesSvg += '<line x1="' + p.x + '" y1="' + p.y + '" x2="' + rp.x + '" y2="' + rp.y + '" stroke="' + (onHiR ? 'var(--accent, #3b6cf6)' : 'var(--border, #d9d4cb)') + '" stroke-width="' + (onHiR ? '3.5' : '2') + '" />';
          edgesSvg += '<circle cx="' + mxR + '" cy="' + myR + '" r="9" fill="var(--surface, #fff)" stroke="' + (onHiR ? 'var(--accent, #3b6cf6)' : 'var(--border, #d9d4cb)') + '" stroke-width="1.5" />';
          edgesSvg += '<text x="' + mxR + '" y="' + (myR + 3.5) + '" text-anchor="middle" font-size="10" font-weight="700" fill="' + (onHiR ? 'var(--accent, #3b6cf6)' : 'var(--text-muted, #5a6275)') + '">1</text>';
          draw(node.right);
        }

        var isHi = !!hiNodeIds[node.id];
        if (node.ch !== null) {
          var chText = escHtml(visibleChar(node.ch));
          var code = huff.codes[node.ch];
          nodesSvg += '<g data-pick-char="' + escHtml(node.ch) + '" style="cursor:pointer;">';
          nodesSvg += '<rect x="' + (p.x - 24) + '" y="' + (p.y - 18) + '" width="48" height="36" rx="8" fill="' + (isHi ? 'var(--accent, #3b6cf6)' : 'var(--surface-2, #f1ede6)') + '" stroke="' + (isHi ? 'var(--accent, #3b6cf6)' : 'var(--border, #d9d4cb)') + '" stroke-width="2" />';
          nodesSvg += '<text x="' + p.x + '" y="' + (p.y - 2) + '" text-anchor="middle" font-size="13" font-weight="800" font-family="var(--font-mono, monospace)" ' + (isHi ? 'class="cit-svg-on-solid"' : 'fill="var(--text, #1f2430)"') + '>' + chText + '</text>';
          nodesSvg += '<text x="' + p.x + '" y="' + (p.y + 12) + '" text-anchor="middle" font-size="10" font-family="var(--font-mono, monospace)" ' + (isHi ? 'class="cit-svg-on-solid"' : 'fill="var(--text-muted, #5a6275)"') + '>×' + node.freq + '</text>';
          nodesSvg += '<text x="' + p.x + '" y="' + (p.y + 32) + '" text-anchor="middle" font-size="11" font-weight="700" font-family="var(--font-mono, monospace)" fill="var(--accent, #3b6cf6)">' + code + '</text>';
          nodesSvg += '</g>';
        } else {
          nodesSvg += '<circle cx="' + p.x + '" cy="' + p.y + '" r="16" fill="' + (isHi ? 'var(--accent-2, #8b5cf6)' : 'var(--surface, #fff)') + '" stroke="' + (isHi ? 'var(--accent-2, #8b5cf6)' : 'var(--border, #d9d4cb)') + '" stroke-width="2" />';
          nodesSvg += '<text x="' + p.x + '" y="' + (p.y + 4) + '" text-anchor="middle" font-size="11" font-weight="700" font-family="var(--font-mono, monospace)" ' + (isHi ? 'class="cit-svg-on-solid"' : 'fill="var(--text, #1f2430)"') + '>' + node.freq + '</text>';
        }
      }
      draw(huff.root);

      treeSvgEl.innerHTML = '<svg viewBox="0 0 ' + svgW + ' ' + svgH + '" style="min-width:' + Math.min(svgW, 560) + 'px;" role="img" aria-label="Huffman binary tree">' + edgesSvg + nodesSvg + '</svg>';
    }

    function render() {
      var text = input.value || '';
      var huff = buildHuffman(text);
      if (highlightedChar !== null && !huff.codes[highlightedChar]) {
        highlightedChar = null;
      }

      if (text.length === 0) {
        barsEl.innerHTML = '<div class="cit-lab-muted">Enter some text above to compress it!</div>';
        renderTreeSvg(huff);
        tableEl.innerHTML = '';
        chipsEl.innerHTML = '';
        rawBitsEl.textContent = '(empty)';
        return;
      }

      var n = text.length;
      var k = huff.symbols.length;
      var asciiBits = n * 8;
      var fixedPerChar = Math.max(1, Math.ceil(Math.log2(Math.max(2, k))));
      var fixedBits = n * fixedPerChar;
      var huffBits = huff.totalBits;
      var shannonBits = n * huff.entropy;
      var maxBar = Math.max(asciiBits, fixedBits, huffBits, 1);

      var savedVsAscii = ((1 - huffBits / asciiBits) * 100).toFixed(1);
      var savedVsFixed = fixedBits > 0 ? ((1 - huffBits / fixedBits) * 100).toFixed(1) : '0.0';

      function makeBar(label, bits, detail, color) {
        var pct = Math.max(2, (bits / maxBar) * 100);
        return '<div class="cit-bar-row">' +
          '<div class="cit-bar-meta"><span><strong>' + label + '</strong> <span class="cit-lab-muted">' + detail + '</span></span><span class="cit-lab-mono"><strong>' + bits.toFixed(bits % 1 === 0 ? 0 : 1) + ' bits</strong> (' + (bits / n).toFixed(2) + ' bits/char)</span></div>' +
          '<div class="cit-bar-track"><div class="cit-bar-fill" style="width:' + pct.toFixed(1) + '%;background:' + color + ';"></div></div>' +
          '</div>';
      }

      barsEl.innerHTML =
        makeBar('8-bit ASCII', asciiBits, '(standard uncompressed)', 'var(--text-muted, #5a6275)') +
        makeBar('Fixed-Length Code', fixedBits, '(' + fixedPerChar + ' bits/char for ' + k + ' unique symbols)', 'var(--warning, #d97706)') +
        makeBar('Huffman Code', huffBits, '(saves ' + savedVsFixed + '% vs fixed, ' + savedVsAscii + '% vs ASCII!)', 'var(--accent, #3b6cf6)') +
        makeBar('Shannon Entropy Lower Bound', shannonBits, '(unbreakable theoretical floor N·H)', 'var(--success, #16a34a)');

      renderTreeSvg(huff);

      // Sorted table
      var sorted = huff.symbols.slice().sort(function (a, b) {
        if (huff.freqMap[b] !== huff.freqMap[a]) return huff.freqMap[b] - huff.freqMap[a];
        return a < b ? -1 : 1;
      });

      var rowsHtml = '';
      for (var i = 0; i < sorted.length; i++) {
        var ch = sorted[i];
        var cnt = huff.freqMap[ch];
        var prob = cnt / n;
        var surprisal = prob >= 1 ? 0 : -Math.log2(prob);
        var code = huff.codes[ch];
        var isHi = highlightedChar === ch;
        rowsHtml += '<tr class="' + (isHi ? 'is-hi' : '') + '" data-pick-char="' + escHtml(ch) + '" style="cursor:pointer;">' +
          '<td class="cit-lab-mono"><strong>' + escHtml(visibleChar(ch)) + '</strong></td>' +
          '<td class="cit-lab-mono">' + cnt + '</td>' +
          '<td class="cit-lab-mono">' + (prob * 100).toFixed(1) + '%</td>' +
          '<td class="cit-lab-mono">' + surprisal.toFixed(2) + '</td>' +
          '<td class="cit-lab-mono"><strong>' + code + '</strong></td>' +
          '<td class="cit-lab-mono">' + code.length + '</td>' +
          '<td class="cit-lab-mono">' + (cnt * code.length) + '</td>' +
          '</tr>';
      }

      tableEl.innerHTML = [
        '<table class="cit-lab-table">',
        '  <thead><tr><th>Char</th><th>Count</th><th>Prob p</th><th>Surprisal</th><th>Huffman Code</th><th>Len</th><th>Total Bits</th></tr></thead>',
        '  <tbody>' + rowsHtml + '</tbody>',
        '</table>'
      ].join('');

      var chipsHtml = '';
      var raw = '';
      for (var m = 0; m < text.length; m++) {
        var c = text.charAt(m);
        var cd = huff.codes[c];
        raw += cd;
        chipsHtml += '<span class="cit-code-chip' + (highlightedChar === c ? ' is-hi' : '') + '" data-pick-char="' + escHtml(c) + '">' +
          '<span>' + escHtml(visibleChar(c)) + '</span>' +
          '<span style="color:var(--accent, #3b6cf6);font-weight:700;">' + cd + '</span>' +
          '</span>';
      }
      chipsEl.innerHTML = chipsHtml;
      rawBitsEl.innerHTML = '<strong>Raw Encoded Bitstream (' + raw.length + ' bits):</strong> ' + escHtml(raw);
    }

    var mounted = true;
    var labRoot = container.querySelector('.cit-lab');

    input.addEventListener('input', render);

    function onClick(e) {
      if (!mounted) return;
      if (labRoot && typeof container.contains === 'function' && !container.contains(labRoot)) {
        cleanup();
        return;
      }
      var sampleBtn = e.target.closest('[data-sample]');
      if (sampleBtn) {
        input.value = sampleBtn.getAttribute('data-sample');
        highlightedChar = null;
        render();
        return;
      }
      var pick = e.target.closest('[data-pick-char]');
      if (pick) {
        var ch = pick.getAttribute('data-pick-char');
        highlightedChar = (highlightedChar === ch) ? null : ch;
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
  // LAB 4: 'hamming-noise' (Chapter 05)
  // ==========================================================================
  window.CIT_LABS['hamming-noise'] = function (container) {
    ensureLabStyles();
    if (!container) return;

    // 4 data bits d1, d2, d3, d4
    var dataBits = [1, 0, 1, 1];
    // 7-bit noise mask (1 = flipped by cosmic ray at pos 1..7)
    var noiseMask = [0, 0, 0, 0, 0, 0, 0];
    // Shannon-Hartley state
    var bandwidthMHz = 20;
    var snrDb = 20;

    var posNames = ['p₁', 'p₂', 'd₁', 'p₃', 'd₂', 'd₃', 'd₄'];
    var posIsParity = [true, true, false, true, false, false, false];
    // Venn SVG node coordinates for pos 1..7 (indices 0..6)
    // Circle A (p1): cx=165, cy=125, r=86
    // Circle B (p2): cx=265, cy=125, r=86
    // Circle C (p3): cx=215, cy=205, r=86
    var vennCoords = [
      { x: 126, y: 102 }, // 1: p1 (A only)
      { x: 304, y: 102 }, // 2: p2 (B only)
      { x: 215, y: 98 },  // 3: d1 (A & B)
      { x: 215, y: 248 }, // 4: p3 (C only)
      { x: 162, y: 178 }, // 5: d2 (A & C)
      { x: 268, y: 178 }, // 6: d3 (B & C)
      { x: 215, y: 154 }  // 7: d4 (A & B & C)
    ];

    container.innerHTML = [
      '<div class="cit-lab" data-lab-id="hamming-noise">',
      '  <div class="cit-lab-head">',
      '    <h3 class="cit-lab-title"><span class="cit-lab-tag">Lab 5</span> Hamming (7,4) Error Corrector &amp; Shannon-Hartley Channel</h3>',
      '  </div>',
      '  <p class="cit-lab-try"><strong>Try this!</strong> Pick your 4 data bits, click <strong>any</strong> of the 7 bit circles in the Venn diagram to zap it with a cosmic ray, and watch the syndrome repair it — then zap <strong>2 bits</strong> to discover the limit!</p>',
      '  <div class="cit-lab-section">',
      '    <h4 class="cit-lab-section-title">Part A: Hamming (7,4) Interactive Venn Simulator</h4>',
      '    <div class="cit-lab-row" style="justify-content:space-between;margin-bottom:0.6rem;">',
      '      <div class="cit-lab-row" data-role="data-toggles"></div>',
      '      <div class="cit-lab-row">',
      '        <button type="button" class="cit-lab-btn cit-lab-btn-sm" data-action="rand-data">Random 4 Bits</button>',
      '        <button type="button" class="cit-lab-btn cit-lab-btn-sm cit-lab-btn-danger" data-action="zap1">⚡ Zap 1 Random Bit</button>',
      '        <button type="button" class="cit-lab-btn cit-lab-btn-sm" data-action="zap2">⚡⚡ Zap 2 Bits</button>',
      '        <button type="button" class="cit-lab-btn cit-lab-btn-sm" data-action="clear-noise">Clear Noise</button>',
      '      </div>',
      '    </div>',
      '    <div class="cit-lab-svg-box" data-role="venn-svg"></div>',
      '    <div class="cit-lab-muted" style="margin-top:0.5rem;">Click any of the 7 transmitted bits (in the Venn diagram or strip below) to toggle a cosmic-ray bit flip:</div>',
      '    <div class="cit-ham-strip" data-role="bit-strip"></div>',
      '    <div class="cit-lab-stats" data-role="syndrome-stats"></div>',
      '    <div data-role="verdict"></div>',
      '  </div>',
      '  <div class="cit-lab-section">',
      '    <div class="cit-lab-head">',
      '      <h4 class="cit-lab-section-title" style="margin:0;">Part B: Shannon-Hartley Channel Capacity  C = B · log₂(1 + S/N)</h4>',
      '      <div class="cit-lab-row">',
      '        <button type="button" class="cit-lab-btn cit-lab-btn-sm" data-sh="1,0">Deep Space</button>',
      '        <button type="button" class="cit-lab-btn cit-lab-btn-sm" data-sh="20,3">Thick Wall</button>',
      '        <button type="button" class="cit-lab-btn cit-lab-btn-sm" data-sh="20,20">Wi-Fi 20 MHz</button>',
      '        <button type="button" class="cit-lab-btn cit-lab-btn-sm" data-sh="160,30">Wi-Fi 6 Wide</button>',
      '      </div>',
      '    </div>',
      '    <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(220px,1fr));gap:0.9rem;margin-top:0.5rem;">',
      '      <div>',
      '        <label class="cit-lab-mono" style="font-size:0.86rem;font-weight:700;">Bandwidth B: <span data-role="bw-val">20</span> MHz</label>',
      '        <input type="range" class="cit-lab-slider" data-role="bw-slider" min="1" max="160" step="1" value="20" aria-label="Bandwidth in MHz" />',
      '      </div>',
      '      <div>',
      '        <label class="cit-lab-mono" style="font-size:0.86rem;font-weight:700;">Signal-to-Noise (SNR): <span data-role="snr-val">20 dB (100×)</span></label>',
      '        <input type="range" class="cit-lab-slider" data-role="snr-slider" min="-10" max="40" step="1" value="20" aria-label="SNR in decibels" />',
      '      </div>',
      '    </div>',
      '    <div class="cit-lab-stats" data-role="sh-stats"></div>',
      '    <div style="margin-top:0.65rem;" data-role="sh-bar"></div>',
      '  </div>',
      '</div>'
    ].join('\n');

    var dataTogglesEl = container.querySelector('[data-role="data-toggles"]');
    var vennSvgEl = container.querySelector('[data-role="venn-svg"]');
    var bitStripEl = container.querySelector('[data-role="bit-strip"]');
    var syndromeStatsEl = container.querySelector('[data-role="syndrome-stats"]');
    var verdictEl = container.querySelector('[data-role="verdict"]');
    var bwSlider = container.querySelector('[data-role="bw-slider"]');
    var snrSlider = container.querySelector('[data-role="snr-slider"]');
    var bwVal = container.querySelector('[data-role="bw-val"]');
    var snrVal = container.querySelector('[data-role="snr-val"]');
    var shStats = container.querySelector('[data-role="sh-stats"]');
    var shBar = container.querySelector('[data-role="sh-bar"]');

    function renderHamming() {
      var tx = hammingEncode(dataBits[0], dataBits[1], dataBits[2], dataBits[3]);
      var rx = [];
      var flipPositions = [];
      for (var i = 0; i < 7; i++) {
        var b = tx[i] ^ noiseMask[i];
        rx.push(b);
        if (noiseMask[i]) flipPositions.push(i + 1);
      }
      var dec = hammingDecode(rx);

      // Data bit toggles
      var dtHtml = '<span class="cit-lab-muted" style="font-weight:700;">4 Data Bits:</span>';
      for (var d = 0; d < 4; d++) {
        dtHtml += '<button type="button" class="cit-lab-btn cit-lab-btn-sm' + (dataBits[d] ? ' is-active' : '') + '" data-toggle-d="' + d + '">d' + (d + 1) + ' = ' + dataBits[d] + '</button>';
      }
      dataTogglesEl.innerHTML = dtHtml;

      // Venn SVG
      var cA = dec.s1 ? 'var(--danger, #dc2626)' : 'var(--success, #16a34a)';
      var cB = dec.s2 ? 'var(--danger, #dc2626)' : 'var(--success, #16a34a)';
      var cC = dec.s3 ? 'var(--danger, #dc2626)' : 'var(--success, #16a34a)';

      var nodesSvg = '';
      for (var p = 0; p < 7; p++) {
        var pt = vennCoords[p];
        var flipped = noiseMask[p] === 1;
        var isTarget = dec.syndrome === (p + 1);
        var fill = flipped
          ? 'var(--danger, #dc2626)'
          : (posIsParity[p] ? 'var(--surface-2, #f1ede6)' : 'var(--surface, #ffffff)');
        var stroke = isTarget
          ? 'var(--warning, #d97706)'
          : (flipped ? 'var(--danger, #dc2626)' : 'var(--accent, #3b6cf6)');
        var txtCol = flipped ? '#ffffff' : 'var(--text, #1f2430)';
        var subCol = flipped ? '#ffffff' : 'var(--text-muted, #5a6275)';

        nodesSvg += '<g data-flip-pos="' + p + '" style="cursor:pointer;">';
        if (isTarget) {
          nodesSvg += '<circle cx="' + pt.x + '" cy="' + pt.y + '" r="25" fill="none" stroke="var(--warning, #d97706)" stroke-width="2.5" stroke-dasharray="4,3" />';
        }
        nodesSvg += '<circle cx="' + pt.x + '" cy="' + pt.y + '" r="20" fill="' + fill + '" stroke="' + stroke + '" stroke-width="2.2" />';
        nodesSvg += '<text x="' + pt.x + '" y="' + (pt.y + 1) + '" text-anchor="middle" font-size="14" font-weight="800" font-family="var(--font-mono, monospace)" ' + (flipped ? 'class="cit-svg-on-solid"' : 'fill="' + txtCol + '"') + '>' + rx[p] + (flipped ? '⚡' : '') + '</text>';
        nodesSvg += '<text x="' + pt.x + '" y="' + (pt.y + 13) + '" text-anchor="middle" font-size="9.5" font-weight="600" font-family="var(--font-mono, monospace)" ' + (flipped ? 'class="cit-svg-on-solid"' : 'fill="' + subCol + '"') + '>' + posNames[p] + ' (#' + (p + 1) + ')</text>';
        nodesSvg += '</g>';
      }

      vennSvgEl.innerHTML = [
        '<svg viewBox="0 0 430 305" style="max-width:440px;" role="img" aria-label="Hamming 7,4 parity circles Venn diagram">',
        '  <circle cx="165" cy="128" r="88" fill="' + cA + '" fill-opacity="0.09" stroke="' + cA + '" stroke-width="2.5" />',
        '  <circle cx="265" cy="128" r="88" fill="' + cB + '" fill-opacity="0.09" stroke="' + cB + '" stroke-width="2.5" />',
        '  <circle cx="215" cy="204" r="88" fill="' + cC + '" fill-opacity="0.09" stroke="' + cC + '" stroke-width="2.5" />',
        '  <text x="58" y="34" font-size="11" font-weight="700" fill="' + cA + '">Circle A (s₁=' + dec.s1 + ')</text>',
        '  <text x="58" y="48" font-size="10" fill="var(--text-muted, #5a6275)">{1,3,5,7} ' + (dec.s1 ? 'ODD ✕' : 'EVEN ✓') + '</text>',
        '  <text x="372" y="34" text-anchor="end" font-size="11" font-weight="700" fill="' + cB + '">Circle B (s₂=' + dec.s2 + ')</text>',
        '  <text x="372" y="48" text-anchor="end" font-size="10" fill="var(--text-muted, #5a6275)">{2,3,6,7} ' + (dec.s2 ? 'ODD ✕' : 'EVEN ✓') + '</text>',
        '  <text x="215" y="299" text-anchor="middle" font-size="11" font-weight="700" fill="' + cC + '">Circle C (s₃=' + dec.s3 + ') · {4,5,6,7} ' + (dec.s3 ? 'ODD ✕' : 'EVEN ✓') + '</text>',
        nodesSvg,
        '</svg>'
      ].join('\n');

      // 7-bit strip
      var stripHtml = '';
      for (var j = 0; j < 7; j++) {
        var cls = 'cit-ham-cell' +
          (posIsParity[j] ? ' is-parity' : '') +
          (noiseMask[j] ? ' is-flipped' : '') +
          (dec.syndrome === j + 1 ? ' is-target' : '');
        stripHtml += '<button type="button" class="' + cls + '" data-flip-pos="' + j + '">' +
          '<span style="font-size:0.7rem;color:var(--text-muted, #5a6275);">Pos ' + (j + 1) + ' · ' + posNames[j] + '</span>' +
          '<span style="font-size:1.25rem;font-weight:800;">' + rx[j] + (noiseMask[j] ? ' ⚡' : '') + '</span>' +
          '<span style="font-size:0.68rem;color:var(--text-muted, #5a6275);">sent ' + tx[j] + '</span>' +
          '</button>';
      }
      bitStripEl.innerHTML = stripHtml;

      var synBin = '' + dec.s3 + dec.s2 + dec.s1;
      var origStr = dataBits.join('');
      var recStr = dec.data.join('');
      syndromeStatsEl.innerHTML = [
        '<div class="cit-lab-stat"><div class="cit-lab-stat-label">Sent Codeword (7 bits)</div><div class="cit-lab-stat-val">' + tx.join('') + '</div></div>',
        '<div class="cit-lab-stat"><div class="cit-lab-stat-label">Syndrome (s₃s₂s₁)</div><div class="cit-lab-stat-val">' + synBin + '₂ = ' + dec.syndrome + '</div><div class="cit-lab-muted">' + (dec.syndrome === 0 ? 'All circles even' : 'Points to Pos #' + dec.syndrome + ' (' + posNames[dec.syndrome - 1] + ')') + '</div></div>',
        '<div class="cit-lab-stat"><div class="cit-lab-stat-label">Original Data</div><div class="cit-lab-stat-val">' + origStr + '</div></div>',
        '<div class="cit-lab-stat"><div class="cit-lab-stat-label">Decoded Data</div><div class="cit-lab-stat-val" style="color:' + (recStr === origStr ? 'var(--success, #16a34a)' : 'var(--danger, #dc2626)') + ';">' + recStr + '</div></div>'
      ].join('');

      if (flipPositions.length === 0) {
        verdictEl.innerHTML = '<div class="cit-lab-banner cit-lab-banner-success"><strong>Clean Channel (0 errors):</strong> All 3 parity circles have even sums, so syndrome = <code>000₂ (0)</code>. Decoded message <code>' + recStr + '</code> matches original!</div>';
      } else if (flipPositions.length === 1) {
        var fp = flipPositions[0];
        verdictEl.innerHTML = '<div class="cit-lab-banner cit-lab-banner-success"><strong>1-Bit Cosmic Ray Caught &amp; Repaired!</strong> You flipped Position #' + fp + ' (' + posNames[fp - 1] + '). The failing circles computed syndrome <code>' + synBin + '₂ = ' + dec.syndrome + '</code>, pinpointing Position #' + dec.syndrome + ' and flipping it back! Recovered data: <code>' + recStr + '</code> (100% intact!).</div>';
      } else {
        verdictEl.innerHTML = '<div class="cit-lab-banner cit-lab-banner-danger"><strong>' + flipPositions.length + '-Bit Error Exceeds Hamming (7,4) Limit!</strong> You flipped Positions #' + flipPositions.join(', #') + '. Because Hamming (7,4) has minimum distance <em>d</em> = 3, it can only guarantee correcting <strong>1</strong> error. Here the syndrome pointed to Position #' + dec.syndrome + (dec.syndrome > 0 ? ' (' + posNames[dec.syndrome - 1] + ')' : ' (none)') + ', leaving decoded data <code>' + recStr + '</code> ' + (recStr === origStr ? '(lucky parity-only hit, but codeword is wrong!)' : '<strong>CORRUPTED</strong> vs original <code>' + origStr + '</code>!') + '</div>';
      }
    }

    function renderShannonHartley() {
      var snrLinear = Math.pow(10, snrDb / 10);
      var specEff = Math.log2(1 + snrLinear); // bits/s/Hz
      var capacityMbps = bandwidthMHz * specEff;

      bwVal.textContent = String(bandwidthMHz);
      snrVal.textContent = snrDb + ' dB (' + (snrLinear >= 10 ? snrLinear.toFixed(0) : snrLinear.toFixed(2)) + '×)';
      bwSlider.value = String(bandwidthMHz);
      snrSlider.value = String(snrDb);

      var analogy = capacityMbps < 5
        ? 'Voice calls & deep-space telemetry'
        : (capacityMbps < 50 ? 'Smooth HD video streaming (~' + Math.max(1, Math.floor(capacityMbps / 5)) + ' streams)' : (capacityMbps < 400 ? 'Fast home Wi-Fi (~' + Math.floor(capacityMbps / 25) + ' 4K streams)' : 'Blazing gigabit-class wireless!'));

      shStats.innerHTML = [
        '<div class="cit-lab-stat"><div class="cit-lab-stat-label">Channel Capacity C</div><div class="cit-lab-stat-val" style="color:var(--accent, #3b6cf6);">' + (capacityMbps >= 100 ? capacityMbps.toFixed(0) : capacityMbps.toFixed(1)) + ' Mbps</div><div class="cit-lab-muted">' + analogy + '</div></div>',
        '<div class="cit-lab-stat"><div class="cit-lab-stat-label">Spectral Efficiency</div><div class="cit-lab-stat-val">' + specEff.toFixed(2) + ' b/s/Hz</div><div class="cit-lab-muted">log₂(1 + ' + (snrLinear >= 10 ? snrLinear.toFixed(0) : snrLinear.toFixed(2)) + ')</div></div>',
        '<div class="cit-lab-stat"><div class="cit-lab-stat-label">Bandwidth B</div><div class="cit-lab-stat-val">' + bandwidthMHz + ' MHz</div><div class="cit-lab-muted">Highway width (linear!)</div></div>'
      ].join('');

      var maxCap = 160 * Math.log2(1 + Math.pow(10, 4)); // ~2126 Mbps
      var pct = Math.min(100, Math.max(2, (capacityMbps / maxCap) * 100));
      shBar.innerHTML =
        '<div class="cit-bar-meta"><span class="cit-lab-muted">Relative Throughput (max at 160 MHz, 40 dB ≈ 2,126 Mbps)</span><span class="cit-lab-mono">' + pct.toFixed(1) + '%</span></div>' +
        '<div class="cit-bar-track"><div class="cit-bar-fill" style="width:' + pct.toFixed(1) + '%;background:var(--accent-2, #8b5cf6);"></div></div>';
    }

    var mounted = true;
    var labRoot = container.querySelector('.cit-lab');

    function onClick(e) {
      if (!mounted) return;
      if (labRoot && typeof container.contains === 'function' && !container.contains(labRoot)) {
        cleanup();
        return;
      }
      var dBtn = e.target.closest('[data-toggle-d]');
      if (dBtn) {
        var idx = parseInt(dBtn.getAttribute('data-toggle-d'), 10);
        dataBits[idx] ^= 1;
        renderHamming();
        return;
      }
      var fBtn = e.target.closest('[data-flip-pos]');
      if (fBtn) {
        var pos = parseInt(fBtn.getAttribute('data-flip-pos'), 10);
        noiseMask[pos] ^= 1;
        renderHamming();
        return;
      }
      var shBtn = e.target.closest('[data-sh]');
      if (shBtn) {
        var parts = shBtn.getAttribute('data-sh').split(',');
        bandwidthMHz = parseInt(parts[0], 10);
        snrDb = parseInt(parts[1], 10);
        renderShannonHartley();
        return;
      }
      var actBtn = e.target.closest('[data-action]');
      if (!actBtn) return;
      var act = actBtn.getAttribute('data-action');
      if (act === 'rand-data') {
        for (var i = 0; i < 4; i++) dataBits[i] = Math.random() < 0.5 ? 0 : 1;
        noiseMask = [0, 0, 0, 0, 0, 0, 0];
        renderHamming();
      } else if (act === 'zap1') {
        noiseMask = [0, 0, 0, 0, 0, 0, 0];
        noiseMask[Math.floor(Math.random() * 7)] = 1;
        renderHamming();
      } else if (act === 'zap2') {
        noiseMask = [0, 0, 0, 0, 0, 0, 0];
        var p1 = Math.floor(Math.random() * 7);
        var p2 = (p1 + 1 + Math.floor(Math.random() * 6)) % 7;
        noiseMask[p1] = 1;
        noiseMask[p2] = 1;
        renderHamming();
      } else if (act === 'clear-noise') {
        noiseMask = [0, 0, 0, 0, 0, 0, 0];
        renderHamming();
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

    bwSlider.addEventListener('input', function () {
      if (!mounted) return;
      bandwidthMHz = parseInt(bwSlider.value, 10) || 1;
      renderShannonHartley();
    });
    snrSlider.addEventListener('input', function () {
      if (!mounted) return;
      snrDb = parseInt(snrSlider.value, 10) || 0;
      renderShannonHartley();
    });

    renderHamming();
    renderShannonHartley();
    return cleanup;
  };

  // ==========================================================================
  // LAB 5: 'otp-cipher' (Chapter 14)
  // ==========================================================================
  window.CIT_LABS['otp-cipher'] = function (container) {
    ensureLabStyles();
    if (!container) return;

    var activeTab = 'sandbox'; // 'sandbox' | 'reuse'
    var msg1 = 'HI RYAN';
    var keyBytes = [];
    var decoyText = 'NO CATS';

    var reuseM1 = 'ATTACK';
    var reuseM2 = 'RETREAT';
    var sharedKey = [];
    var cribGuess = 'ATTACK';

    function ensureKeyLen(arr, len) {
      while (arr.length < len) arr.push(randomByte());
      if (arr.length > len) arr.length = len;
    }

    function regenKey(len) {
      var out = [];
      for (var i = 0; i < len; i++) out.push(randomByte());
      return out;
    }

    function asciiBytes(str) {
      var out = [];
      for (var i = 0; i < str.length; i++) {
        out.push(str.charCodeAt(i) & 0xff);
      }
      return out;
    }

    function bytesToSafeAscii(bytes) {
      var s = '';
      for (var i = 0; i < bytes.length; i++) {
        var b = bytes[i];
        s += (b >= 32 && b <= 126) ? String.fromCharCode(b) : '·';
      }
      return s;
    }

    function padTo(str, len) {
      var s = str;
      while (s.length < len) s += ' ';
      return s.slice(0, len);
    }

    keyBytes = regenKey(msg1.length);
    sharedKey = regenKey(Math.max(reuseM1.length, reuseM2.length));

    container.innerHTML = [
      '<div class="cit-lab" data-lab-id="otp-cipher">',
      '  <div class="cit-lab-head">',
      '    <h3 class="cit-lab-title"><span class="cit-lab-tag">Lab 10</span> One-Time Pad (XOR) Sandbox &amp; Key-Reuse Attack</h3>',
      '  </div>',
      '  <p class="cit-lab-try"><strong>Try this!</strong> Generate fresh random keys to see <strong>M ⊕ K = C</strong> change completely, test the <strong>Decoy Key Proof</strong>, then switch tabs to watch a reused key cancel itself out!</p>',
      '  <div class="cit-lab-tabs">',
      '    <button type="button" class="cit-lab-btn is-active" data-tab="sandbox">1. Perfect Secrecy Sandbox</button>',
      '    <button type="button" class="cit-lab-btn" data-tab="reuse">2. See Why Key Reuse Breaks Everything!</button>',
      '  </div>',
      '  <div data-role="body"></div>',
      '</div>'
    ].join('\n');

    var bodyEl = container.querySelector('[data-role="body"]');
    var tabBtns = container.querySelectorAll('[data-tab]');

    function renderByteRow(label, bytes, showChar, hi) {
      var html = '<div style="font-weight:700;color:var(--text-muted, #5a6275);">' + label + '</div><div class="cit-xor-bytes">';
      for (var i = 0; i < bytes.length; i++) {
        var b = bytes[i];
        var chLine = showChar ? '<div style="font-weight:800;color:var(--accent, #3b6cf6);">' + escHtml(b >= 32 && b <= 126 ? visibleChar(String.fromCharCode(b)) : '·') + '</div>' : '';
        html += '<div class="cit-xor-byte' + (hi ? ' cit-xor-byte-hi' : '') + '">' +
          chLine +
          '<div style="font-size:0.74rem;color:var(--text-muted, #5a6275);">0x' + toHex2(b) + '</div>' +
          '<div style="font-size:0.72rem;">' + toBin8(b) + '</div>' +
          '</div>';
      }
      html += '</div>';
      return html;
    }

    function renderSandbox() {
      var mBytes = asciiBytes(msg1);
      ensureKeyLen(keyBytes, mBytes.length);
      var cBytes = [];
      var decBytes = [];
      for (var i = 0; i < mBytes.length; i++) {
        var c = mBytes[i] ^ keyBytes[i];
        cBytes.push(c);
        decBytes.push(c ^ keyBytes[i]);
      }

      // Decoy key proof: K_fake = C XOR M_decoy
      var decoyPadded = padTo(decoyText, mBytes.length);
      var dBytes = asciiBytes(decoyPadded);
      var fakeKey = [];
      var fakeCheck = [];
      for (var j = 0; j < cBytes.length; j++) {
        fakeKey.push(cBytes[j] ^ dBytes[j]);
        fakeCheck.push(cBytes[j] ^ fakeKey[j]);
      }

      bodyEl.innerHTML = [
        '<div class="cit-lab-section" style="margin-top:0;">',
        '  <div class="cit-lab-row" style="margin-bottom:0.75rem;">',
        '    <label class="cit-lab-mono" style="font-weight:700;">Secret Message M:</label>',
        '    <input type="text" class="cit-lab-input" data-role="otp-msg" maxlength="12" value="' + escHtml(msg1) + '" aria-label="Secret message" />',
        '    <button type="button" class="cit-lab-btn cit-lab-btn-primary" data-action="fresh-key">Generate Fresh Random Key</button>',
        '  </div>',
        mBytes.length === 0
          ? '<div class="cit-lab-muted">Type a short message above!</div>'
          : '<div class="cit-xor-row-grid">' +
            renderByteRow('Message M', mBytes, true, false) +
            renderByteRow('Key K (rand)', keyBytes, false, false) +
            renderByteRow('Cipher C=M⊕K', cBytes, false, true) +
            renderByteRow('Decrypt C⊕K', decBytes, true, false) +
            '</div>' +
            '<div class="cit-lab-banner cit-lab-banner-success"><strong>Decryption check:</strong> <code>(M ⊕ K) ⊕ K = M ⊕ (K ⊕ K) = M</code> → recovered <strong>"' + escHtml(bytesToSafeAscii(decBytes)) + '"</strong> bit-for-bit!</div>',
        '</div>',
        mBytes.length > 0 ? [
          '<div class="cit-lab-section">',
          '  <h4 class="cit-lab-section-title">Why Even an Infinite Supercomputer Can\'t Break It (Decoy Key Proof)</h4>',
          '  <p class="cit-lab-muted" style="margin:0 0 0.5rem 0;">Pick ANY other ' + mBytes.length + '-character message — there is an equally likely key that turns this <em>exact same ciphertext</em> into your decoy!</p>',
          '  <div class="cit-lab-row" style="margin-bottom:0.6rem;">',
          '    <label class="cit-lab-mono" style="font-weight:700;">Decoy Message:</label>',
          '    <input type="text" class="cit-lab-input" data-role="otp-decoy" maxlength="' + mBytes.length + '" value="' + escHtml(decoyText.slice(0, mBytes.length)) + '" aria-label="Decoy message" />',
          '  </div>',
          '  <div class="cit-lab-mono" style="font-size:0.83rem;line-height:1.6;">',
          '    <div><strong>Same Ciphertext C (hex):</strong> ' + cBytes.map(toHex2).join(' ') + '</div>',
          '    <div><strong>Fake Key K\' = C ⊕ Decoy:</strong> ' + fakeKey.map(toHex2).join(' ') + '</div>',
          '    <div><strong>C ⊕ K\' decrypts to:</strong> <span class="cit-lab-badge cit-lab-badge-accent">"' + escHtml(bytesToSafeAscii(fakeCheck)) + '"</span></div>',
          '  </div>',
          '</div>'
        ].join('\n') : ''
      ].join('\n');
    }

    function renderReuse() {
      var maxLen = Math.max(reuseM1.length, reuseM2.length, 1);
      var p1 = padTo(reuseM1, maxLen);
      var p2 = padTo(reuseM2, maxLen);
      ensureKeyLen(sharedKey, maxLen);

      var b1 = asciiBytes(p1);
      var b2 = asciiBytes(p2);
      var c1 = [], c2 = [], cXor = [], mXor = [];
      for (var i = 0; i < maxLen; i++) {
        c1.push(b1[i] ^ sharedKey[i]);
        c2.push(b2[i] ^ sharedKey[i]);
        cXor.push(c1[i] ^ c2[i]);
        mXor.push(b1[i] ^ b2[i]);
      }

      var guessPadded = padTo(cribGuess, maxLen);
      var gBytes = asciiBytes(guessPadded);
      var leakedM2 = [];
      for (var j = 0; j < maxLen; j++) {
        leakedM2.push(cXor[j] ^ gBytes[j]);
      }

      bodyEl.innerHTML = [
        '<div class="cit-lab-section" style="margin-top:0;">',
        '  <div class="cit-lab-row" style="margin-bottom:0.65rem;">',
        '    <label class="cit-lab-mono" style="font-weight:700;">M₁:</label>',
        '    <input type="text" class="cit-lab-input" data-role="reuse-m1" maxlength="10" value="' + escHtml(reuseM1) + '" style="width:135px;" />',
        '    <label class="cit-lab-mono" style="font-weight:700;">M₂:</label>',
        '    <input type="text" class="cit-lab-input" data-role="reuse-m2" maxlength="10" value="' + escHtml(reuseM2) + '" style="width:135px;" />',
        '    <button type="button" class="cit-lab-btn cit-lab-btn-primary" data-action="fresh-shared">New Shared Key K</button>',
        '  </div>',
        '  <div class="cit-xor-row-grid">',
        renderByteRow('C₁ = M₁ ⊕ K', c1, false, false),
        renderByteRow('C₂ = M₂ ⊕ K', c2, false, false),
        renderByteRow('C₁ ⊕ C₂', cXor, false, true),
        renderByteRow('M₁ ⊕ M₂', mXor, false, true),
        '  </div>',
        '  <div class="cit-lab-banner cit-lab-banner-danger"><strong>Key Vanished!</strong> Because <code>K ⊕ K = 0</code>, notice that <code>C₁ ⊕ C₂</code> (which the attacker computes from the two intercepted ciphertexts!) is <strong>100% identical</strong> to <code>M₁ ⊕ M₂</code> — click <em>New Shared Key K</em> and watch <code>C₁ ⊕ C₂</code> NEVER CHANGE!</div>',
        '</div>',
        '<div class="cit-lab-section">',
        '  <h4 class="cit-lab-section-title">Crib-Dragging Attack: Guess M₁ to Reveal M₂ Without the Key!</h4>',
        '  <div class="cit-lab-row">',
        '    <label class="cit-lab-mono" style="font-weight:700;">Attacker guesses M₁:</label>',
        '    <input type="text" class="cit-lab-input" data-role="crib-in" maxlength="' + maxLen + '" value="' + escHtml(cribGuess) + '" style="width:155px;" />',
        '    <button type="button" class="cit-lab-btn cit-lab-btn-sm" data-action="fill-crib">Try "' + escHtml(reuseM1) + '"</button>',
        '    <span class="cit-lab-mono"><strong>(C₁ ⊕ C₂) ⊕ Guess =</strong> <span class="cit-lab-badge cit-lab-badge-warning">"' + escHtml(bytesToSafeAscii(leakedM2)) + '"</span></span>',
        '  </div>',
        '</div>'
      ].join('\n');
    }

    function render() {
      for (var t = 0; t < tabBtns.length; t++) {
        var isCur = tabBtns[t].getAttribute('data-tab') === activeTab;
        tabBtns[t].classList.toggle('is-active', isCur);
      }
      if (activeTab === 'sandbox') renderSandbox();
      else renderReuse();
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
      if (tb) {
        activeTab = tb.getAttribute('data-tab');
        render();
        return;
      }
      var actBtn = e.target.closest('[data-action]');
      if (!actBtn) return;
      var act = actBtn.getAttribute('data-action');
      if (act === 'fresh-key') {
        keyBytes = regenKey(msg1.length);
        render();
      } else if (act === 'fresh-shared') {
        sharedKey = regenKey(Math.max(reuseM1.length, reuseM2.length, 1));
        render();
      } else if (act === 'fill-crib') {
        cribGuess = reuseM1;
        render();
      }
    }

    function onInput(e) {
      if (!mounted) return;
      if (labRoot && typeof container.contains === 'function' && !container.contains(labRoot)) {
        cleanup();
        return;
      }
      var role = e.target.getAttribute('data-role');
      if (!role) return;
      var selStart = e.target.selectionStart;
      if (role === 'otp-msg') {
        msg1 = e.target.value;
        render();
      } else if (role === 'otp-decoy') {
        decoyText = e.target.value;
        render();
      } else if (role === 'reuse-m1') {
        reuseM1 = e.target.value;
        render();
      } else if (role === 'reuse-m2') {
        reuseM2 = e.target.value;
        render();
      } else if (role === 'crib-in') {
        cribGuess = e.target.value;
        render();
      }
      var refocused = container.querySelector('[data-role="' + role + '"]');
      if (refocused) {
        refocused.focus();
        try { refocused.setSelectionRange(selStart, selStart); } catch (err) {}
      }
    }

    function cleanup() {
      if (!mounted) return;
      mounted = false;
      if (typeof container.removeEventListener === 'function') {
        container.removeEventListener('click', onClick);
        container.removeEventListener('input', onInput);
      }
    }

    container.addEventListener('click', onClick);
    container.addEventListener('input', onInput);

    render();
    return cleanup;
  };
})();
