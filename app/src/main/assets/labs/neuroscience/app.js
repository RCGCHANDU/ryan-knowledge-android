/* ==========================================================================
   Complete Neuroscience for Ryan — Interactive Atlas & Learning Lab Engine
   100% Offline • Vanilla JS (No External Libraries / No CDNs)
   ========================================================================== */

(function () {
  "use strict";

  const STORAGE_KEY = "ryan_neuro_lab_state_v1";
  const FONT_SCALES = [0.9, 1, 1.12, 1.25];

  const DATA = window.NEURO_DATA || {
    meta: { title: "Complete Neuroscience for Ryan", stats: {} },
    chapters: [],
    glossary: { available: false, entries: [], markdown: "" },
    cheatsheet: { available: false, markdown: "", sections: [] },
    quizzes: { available: false, chapters: [], flashcards: [] },
  };

  /* ------------------------------------------------------------------------
     STATE & STORAGE
     ------------------------------------------------------------------------ */
  function loadState() {
    const defaults = {
      theme: "light",
      fontScale: 1,
      focusMode: false,
      completedParts: {},
      quizBestScores: {},
      flashcardStatus: {},
      lastPart: 1,
    };
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) return defaults;
      const parsed = JSON.parse(raw);
      return Object.assign({}, defaults, parsed);
    } catch (_) {
      return defaults;
    }
  }

  const state = loadState();
  let currentView = "home";
  let currentPart = state.lastPart || 1;
  let currentLab4Tab = "flashcards";
  let zoomInsExpanded = false;

  function saveState() {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch (_) {
      // Ignore storage quota / strict file:// restrictions gracefully
    }
  }

  function $(id) {
    return document.getElementById(id);
  }

  function escapeHtml(str) {
    return String(str)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&#39;");
  }

  function slugify(text) {
    const cleaned = String(text)
      .replace(/[`*_\[\](){}]/g, "")
      .trim()
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-+|-+$/g, "");
    return cleaned || "section";
  }

  /* ------------------------------------------------------------------------
     OFFLINE NATIVE MERMAID FLOWCHART RENDERER (PURE SVG)
     ------------------------------------------------------------------------ */
  function wrapSvgLines(text, maxChars) {
    const words = String(text).trim().split(/\s+/);
    const lines = [];
    let current = "";
    for (let i = 0; i < words.length; i++) {
      const w = words[i];
      if (!current) {
        current = w;
      } else if (current.length + 1 + w.length <= maxChars) {
        current += " " + w;
      } else {
        lines.push(current);
        current = w;
      }
    }
    if (current) lines.push(current);
    return lines.length ? lines : [""];
  }

  function parseNodeToken(rawToken, nodesMap, currentSubgraph) {
    const token = rawToken.trim();
    if (!token) return null;

    // Match id followed by optional shape brackets/parens/braces
    const match = token.match(
      /^([A-Za-z0-9_.-]+)\s*(?:\(\(([^)]+)\)\)|\(\[([^\]]+)\]\)|\[\/([^/]+)\/\]|\["([^"]+)"\]|\[([^\]]+)\]|\("([^"]+)"\)|\(([^)]+)\)|\{"([^"]+)"\}|\{([^}]+)\})?$/
    );
    if (!match) {
      // Fallback: strip quotes if raw string
      const fallbackId = slugify(token).replace(/-/g, "_") || "n_" + Object.keys(nodesMap).length;
      if (!nodesMap[fallbackId]) {
        nodesMap[fallbackId] = {
          id: fallbackId,
          label: token.replace(/^["']|["']$/g, ""),
          shape: "rect",
          subgraph: currentSubgraph,
        };
      }
      return fallbackId;
    }

    const id = match[1];
    let label = null;
    let shape = "rect";
    if (match[2] !== undefined) { label = match[2]; shape = "circle"; }
    else if (match[3] !== undefined) { label = match[3]; shape = "pill"; }
    else if (match[4] !== undefined) { label = match[4]; shape = "rect"; }
    else if (match[5] !== undefined) { label = match[5]; shape = "rect"; }
    else if (match[6] !== undefined) { label = match[6]; shape = "rect"; }
    else if (match[7] !== undefined) { label = match[7]; shape = "round"; }
    else if (match[8] !== undefined) { label = match[8]; shape = "round"; }
    else if (match[9] !== undefined) { label = match[9]; shape = "diamond"; }
    else if (match[10] !== undefined) { label = match[10]; shape = "diamond"; }

    if (label !== null) {
      label = label.replace(/^["']|["']$/g, "").replace(/\\n/g, " ").trim();
    }

    if (!nodesMap[id]) {
      nodesMap[id] = {
        id: id,
        label: label || id,
        shape: shape,
        subgraph: currentSubgraph,
      };
    } else {
      if (label !== null) {
        nodesMap[id].label = label;
        nodesMap[id].shape = shape;
      }
      if (!nodesMap[id].subgraph && currentSubgraph) {
        nodesMap[id].subgraph = currentSubgraph;
      }
    }
    return id;
  }

  function renderMermaidOffline(rawCode) {
    const lines = rawCode.replace(/\r\n/g, "\n").split("\n");
    let direction = "TD";
    const nodesMap = {};
    const nodeOrder = [];
    const edges = [];
    const subgraphs = {};
    let currentSubgraph = null;

    function ensureOrder(id) {
      if (id && nodeOrder.indexOf(id) === -1) nodeOrder.push(id);
    }

    for (let i = 0; i < lines.length; i++) {
      let line = lines[i].trim();
      if (!line || line.startsWith("%%")) continue;
      if (/^(style|classDef|class|linkStyle|click)\b/i.test(line)) continue;

      const dirMatch = line.match(/^(?:flowchart|graph)\s+(TD|TB|BT|LR|RL)\b/i);
      if (dirMatch) {
        direction = dirMatch[1].toUpperCase();
        if (direction === "TB") direction = "TD";
        continue;
      }

      const subMatch = line.match(/^subgraph\s+(.+)$/i);
      if (subMatch) {
        let rawSub = subMatch[1].trim();
        const bracketSub = rawSub.match(/^([A-Za-z0-9_.-]+)\s*\["?([^"\]]+)"?\]$/);
        let subId, subLabel;
        if (bracketSub) {
          subId = bracketSub[1];
          subLabel = bracketSub[2].trim();
        } else {
          subLabel = rawSub.replace(/^["']|["']$/g, "").trim();
          subId = slugify(subLabel);
        }
        currentSubgraph = subId;
        subgraphs[subId] = { id: subId, label: subLabel };
        continue;
      }

      if (/^end\s*$/i.test(line)) {
        currentSubgraph = null;
        continue;
      }

      // Split statements separated by semicolons outside quotes
      const stmts = line.split(/;(?=(?:[^"]*"[^"]*")*[^"]*$)/);
      for (let s = 0; s < stmts.length; s++) {
        const stmt = stmts[s].trim();
        if (!stmt) continue;

        // Quote-aware edge scanner: matches arrows ONLY outside double quotes
        const parts = [];
        const edgeLabels = [];
        let inQuotes = false;
        let bracketDepth = 0;
        let chunkStart = 0;
        let idx = 0;
        while (idx < stmt.length) {
          const ch = stmt[idx];
          if (ch === '"') {
            inQuotes = !inQuotes;
            idx++;
            continue;
          }
          if (!inQuotes) {
            if (ch === "[" || ch === "(" || ch === "{") bracketDepth++;
            else if (ch === "]" || ch === ")" || ch === "}") bracketDepth = Math.max(0, bracketDepth - 1);

            if (bracketDepth === 0) {
              const tail = stmt.slice(idx);
              const am = tail.match(
                /^(?:--+>\s*\|([^|]+)\||---+?\s*\|([^|]+)\||-\.+->\s*\|([^|]+)\||==+>\s*\|([^|]+)\||--\s+"?([^"-]+?)"?\s+--+>|--+>|-\.+->|==+>|---+)/
              );
              if (am) {
                parts.push(stmt.slice(chunkStart, idx).trim());
                const lbl = (am[1] || am[2] || am[3] || am[4] || am[5] || "").replace(/^["']|["']$/g, "").trim();
                edgeLabels.push({
                  label: lbl,
                  dashed: am[0].indexOf(".") !== -1,
                  directed: am[0].indexOf(">") !== -1,
                });
                idx += am[0].length;
                chunkStart = idx;
                continue;
              }
            }
          }
          idx++;
        }
        parts.push(stmt.slice(chunkStart).trim());

        if (parts.length === 1) {
          const singleId = parseNodeToken(parts[0], nodesMap, currentSubgraph);
          ensureOrder(singleId);
        } else {
          let prevIds = [];
          for (let p = 0; p < parts.length; p++) {
            // Support A & B --> C syntax ONLY when & is outside quotes and brackets
            const groupTokens = [];
            let gQuotes = false;
            let gDepth = 0;
            let gStart = 0;
            const partStr = parts[p];
            for (let ci = 0; ci < partStr.length; ci++) {
              const c = partStr[ci];
              if (c === '"') gQuotes = !gQuotes;
              else if (!gQuotes) {
                if (c === "[" || c === "(" || c === "{") gDepth++;
                else if (c === "]" || c === ")" || c === "}") gDepth = Math.max(0, gDepth - 1);
                else if (c === "&" && gDepth === 0) {
                  groupTokens.push(partStr.slice(gStart, ci).trim());
                  gStart = ci + 1;
                }
              }
            }
            groupTokens.push(partStr.slice(gStart).trim());

            const curIds = [];
            for (let g = 0; g < groupTokens.length; g++) {
              const nid = parseNodeToken(groupTokens[g], nodesMap, currentSubgraph);
              if (nid) {
                ensureOrder(nid);
                curIds.push(nid);
              }
            }
            if (p > 0) {
              const eInfo = edgeLabels[p - 1];
              for (let a = 0; a < prevIds.length; a++) {
                for (let b = 0; b < curIds.length; b++) {
                  edges.push({
                    from: prevIds[a],
                    to: curIds[b],
                    label: eInfo.label,
                    dashed: eInfo.dashed,
                    directed: eInfo.directed,
                    isBackEdge: false,
                  });
                }
              }
            }
            prevIds = curIds;
          }
        }
      }
    }

    if (nodeOrder.length === 0) {
      return (
        '<div class="mermaid-card">' +
        '<div class="mermaid-card-head"><span>Visual Diagram</span></div>' +
        '<pre class="md-code-block"><code>' + escapeHtml(rawCode) + "</code></pre></div>"
      );
    }

    // Cycle-safe layering:
    // 1) Ignore undirected edges (---) so peer nodes stay in the same layer.
    // 2) Run 3-color DFS from declaration-ordered roots to detect and mark back-edges.
    const dirAdj = {};
    const rawInDeg = {};
    nodeOrder.forEach(function (id) {
      dirAdj[id] = [];
      rawInDeg[id] = 0;
    });
    edges.forEach(function (e, eIdx) {
      if (e.directed && dirAdj[e.from] && rawInDeg[e.to] !== undefined && e.from !== e.to) {
        dirAdj[e.from].push({ to: e.to, edgeIdx: eIdx });
        rawInDeg[e.to]++;
      }
    });

    const color = {}; // 0/undef = unvisited, 1 = on stack, 2 = done
    function dfsMarkBackEdges(u) {
      color[u] = 1;
      const outEdges = dirAdj[u] || [];
      for (let k = 0; k < outEdges.length; k++) {
        const item = outEdges[k];
        const v = item.to;
        if (color[v] === 1) {
          edges[item.edgeIdx].isBackEdge = true;
        } else if (!color[v]) {
          dfsMarkBackEdges(v);
        }
      }
      color[u] = 2;
    }

    // Visit zero in-degree roots first, then remaining nodes in declaration order
    nodeOrder.forEach(function (id) {
      if (rawInDeg[id] === 0 && !color[id]) dfsMarkBackEdges(id);
    });
    nodeOrder.forEach(function (id) {
      if (!color[id]) dfsMarkBackEdges(id);
    });

    // 3) Compute DAG longest-path layers using ONLY non-back directed edges
    const dagInDeg = {};
    const dagAdj = {};
    nodeOrder.forEach(function (id) {
      dagInDeg[id] = 0;
      dagAdj[id] = [];
    });
    edges.forEach(function (e) {
      if (e.directed && !e.isBackEdge && dagAdj[e.from] && dagInDeg[e.to] !== undefined && e.from !== e.to) {
        dagAdj[e.from].push(e.to);
        dagInDeg[e.to]++;
      }
    });

    const layer = {};
    const topoQueue = [];
    nodeOrder.forEach(function (id) {
      if (dagInDeg[id] === 0) {
        layer[id] = 0;
        topoQueue.push(id);
      }
    });
    let qHead = 0;
    while (qHead < topoQueue.length) {
      const u = topoQueue[qHead++];
      const nexts = dagAdj[u] || [];
      for (let k = 0; k < nexts.length; k++) {
        const v = nexts[k];
        const candidate = (layer[u] || 0) + 1;
        if (layer[v] === undefined || candidate > layer[v]) {
          layer[v] = candidate;
        }
        dagInDeg[v]--;
        if (dagInDeg[v] === 0) topoQueue.push(v);
      }
    }
    nodeOrder.forEach(function (id) {
      if (layer[id] === undefined) layer[id] = 0;
    });

    const layers = [];
    nodeOrder.forEach(function (id) {
      const lv = layer[id];
      if (!layers[lv]) layers[lv] = [];
      layers[lv].push(nodesMap[id]);
    });

    const isHorizontal = direction === "LR" || direction === "RL";
    const isReversed = direction === "BT" || direction === "RL";
    const maxChars = isHorizontal ? 20 : 24;
    const padX = 16;
    const padY = 12;
    const lineHeight = 16;

    // Measure nodes
    const dims = {};
    nodeOrder.forEach(function (id) {
      const n = nodesMap[id];
      const wrapped = wrapSvgLines(n.label, maxChars);
      const longest = wrapped.reduce(function (acc, l) { return Math.max(acc, l.length); }, 6);
      const w = Math.max(118, Math.min(220, longest * 7.4 + padX * 2));
      const h = Math.max(44, wrapped.length * lineHeight + padY * 2);
      dims[id] = { w: w, h: h, lines: wrapped };
    });

    // Measure edge label pills up front so gaps leave clean room
    const edgeLabelMetrics = edges.map(function (e) {
      if (!e.label) return null;
      const lines = wrapSvgLines(e.label, 22);
      const longest = lines.reduce(function (acc, l) { return Math.max(acc, l.length); }, 4);
      const w = Math.max(54, longest * 6.4 + 18);
      const h = lines.length * 14 + 8;
      return { lines: lines, w: w, h: h };
    });

    let maxFwdLabelW = 0;
    let maxFwdLabelH = 0;
    let maxSameLayerLabelH = 0;
    let maxSameLayerLabelW = 0;
    let backEdgeCount = 0;

    edges.forEach(function (e, i) {
      const m = edgeLabelMetrics[i];
      const sameLayer = layer[e.from] === layer[e.to];
      if (e.isBackEdge) backEdgeCount++;
      if (m) {
        if (sameLayer) {
          maxSameLayerLabelH = Math.max(maxSameLayerLabelH, m.h);
          maxSameLayerLabelW = Math.max(maxSameLayerLabelW, m.w);
        } else {
          maxFwdLabelW = Math.max(maxFwdLabelW, m.w);
          maxFwdLabelH = Math.max(maxFwdLabelH, m.h);
        }
      }
    });

    const gapMain = isHorizontal
      ? Math.max(64, maxFwdLabelW > 0 ? maxFwdLabelW + 30 : 64)
      : Math.max(52, maxFwdLabelH > 0 ? maxFwdLabelH + 28 : 52);
    const gapCross = isHorizontal
      ? Math.max(26, maxSameLayerLabelH > 0 ? maxSameLayerLabelH + 26 : 26)
      : Math.max(26, maxSameLayerLabelW > 0 ? maxSameLayerLabelW + 26 : 26);

    const margin = 24;
    const extraBottom = isHorizontal && backEdgeCount > 0 ? 34 + backEdgeCount * 18 : 0;
    const extraRight = !isHorizontal && backEdgeCount > 0 ? 36 + backEdgeCount * 16 : 0;
    const pos = {};
    let svgW = 0;
    let svgH = 0;

    if (!isHorizontal) {
      // Top-down (TD) or Bottom-to-Top (BT) layered layout
      let curY = margin;
      let maxRowW = 0;
      const rowMeta = layers.map(function (row) {
        const list = row || [];
        let totalW = 0;
        let maxH = 44;
        list.forEach(function (n, idx) {
          totalW += dims[n.id].w + (idx > 0 ? gapCross : 0);
          maxH = Math.max(maxH, dims[n.id].h);
        });
        maxRowW = Math.max(maxRowW, totalW);
        return { list: list, totalW: totalW, maxH: maxH };
      });
      const orderedRows = isReversed ? rowMeta.slice().reverse() : rowMeta;
      svgW = Math.max(420, maxRowW + margin * 2 + extraRight);
      const centerW = svgW - extraRight;
      orderedRows.forEach(function (rm) {
        let curX = (centerW - rm.totalW) / 2;
        rm.list.forEach(function (n) {
          const d = dims[n.id];
          pos[n.id] = { x: curX, y: curY + (rm.maxH - d.h) / 2, w: d.w, h: d.h };
          curX += d.w + gapCross;
        });
        curY += rm.maxH + gapMain;
      });
      svgH = Math.max(120, curY - gapMain + margin);
    } else {
      // Left-right (LR) or Right-left (RL) layered layout
      let curX = margin;
      let maxColH = 0;
      const colMeta = layers.map(function (col) {
        const list = col || [];
        let totalH = 0;
        let maxW = 120;
        list.forEach(function (n, idx) {
          totalH += dims[n.id].h + (idx > 0 ? gapCross : 0);
          maxW = Math.max(maxW, dims[n.id].w);
        });
        maxColH = Math.max(maxColH, totalH);
        return { list: list, totalH: totalH, maxW: maxW };
      });
      const orderedCols = isReversed ? colMeta.slice().reverse() : colMeta;
      const contentH = Math.max(160, maxColH + margin * 2);
      svgH = contentH + extraBottom;
      orderedCols.forEach(function (cm) {
        let curY = (contentH - cm.totalH) / 2;
        cm.list.forEach(function (n) {
          const d = dims[n.id];
          pos[n.id] = { x: curX + (cm.maxW - d.w) / 2, y: curY, w: d.w, h: d.h };
          curY += d.h + gapCross;
        });
        curX += cm.maxW + gapMain;
      });
      svgW = Math.max(460, curX - gapMain + margin);
    }

    // Track bounding extents for clean back-edge routing
    let maxNodeRight = 0;
    let maxNodeBottom = 0;
    nodeOrder.forEach(function (id) {
      const p = pos[id];
      if (p) {
        maxNodeRight = Math.max(maxNodeRight, p.x + p.w);
        maxNodeBottom = Math.max(maxNodeBottom, p.y + p.h);
      }
    });

    const uid = "m_" + Math.random().toString(36).slice(2, 8);
    let svg =
      '<svg viewBox="0 0 ' + Math.round(svgW) + " " + Math.round(svgH) +
      '" width="' + Math.round(svgW) + '" height="' + Math.round(svgH) +
      '" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="Concept flowchart">';
    svg +=
      "<defs><marker id='" + uid + "_arr' viewBox='0 0 10 10' refX='8.5' refY='5' markerWidth='7' markerHeight='7' orient='auto-start-reverse'>" +
      "<path d='M 0 1.2 L 9 5 L 0 8.8 z' fill='var(--accent)'/></marker></defs>";

    // Subgraph bounding boxes
    Object.keys(subgraphs).forEach(function (subId) {
      const members = nodeOrder.filter(function (id) { return nodesMap[id].subgraph === subId; });
      if (!members.length) return;
      let minX = Infinity, minY = Infinity, maxX = -Infinity, maxY = -Infinity;
      members.forEach(function (id) {
        const p = pos[id];
        minX = Math.min(minX, p.x);
        minY = Math.min(minY, p.y);
        maxX = Math.max(maxX, p.x + p.w);
        maxY = Math.max(maxY, p.y + p.h);
      });
      svg +=
        '<rect x="' + (minX - 12) + '" y="' + (minY - 24) + '" width="' + (maxX - minX + 24) +
        '" height="' + (maxY - minY + 36) + '" rx="12" fill="var(--accent-soft)" opacity="0.45" stroke="var(--accent)" stroke-dasharray="5 4" stroke-width="1.3"/>';
      svg +=
        '<text x="' + (minX - 4) + '" y="' + (minY - 9) + '" font-size="11" font-weight="700" fill="var(--accent)">' +
        escapeHtml(subgraphs[subId].label) + "</text>";
    });

    // Edges (paths first, then nodes, then edge-label pills so nothing gets clipped)
    const labelPillsSvg = [];
    let backEdgeSeen = 0;

    edges.forEach(function (e, eIdx) {
      const p1 = pos[e.from];
      const p2 = pos[e.to];
      if (!p1 || !p2) return;
      let x1, y1, x2, y2, pathD, mx, my;
      const sameLayer = layer[e.from] === layer[e.to];
      const sameRow = !isHorizontal && sameLayer;
      const sameCol = isHorizontal && sameLayer;
      const endInset = e.directed ? 3 : 0;

      if (!isHorizontal) {
        if (sameRow) {
          const leftToRight = p1.x <= p2.x;
          x1 = leftToRight ? p1.x + p1.w : p1.x;
          y1 = p1.y + p1.h / 2;
          x2 = leftToRight ? p2.x - endInset : p2.x + p2.w + endInset;
          y2 = p2.y + p2.h / 2;
          pathD = "M " + x1 + " " + y1 + " L " + x2 + " " + y2;
          mx = (x1 + x2) / 2;
          my = y1;
        } else if (e.isBackEdge) {
          const sideX = maxNodeRight + 22 + backEdgeSeen * 16;
          backEdgeSeen++;
          x1 = p1.x + p1.w;
          y1 = p1.y + p1.h / 2;
          x2 = p2.x + p2.w + endInset;
          y2 = p2.y + p2.h / 2;
          pathD =
            "M " + x1 + " " + y1 +
            " C " + sideX + " " + y1 + ", " + sideX + " " + y2 + ", " + x2 + " " + y2;
          mx = sideX - 6;
          my = (y1 + y2) / 2;
        } else if (p2.y + p2.h <= p1.y) {
          // Upward edge (e.g. flowchart BT)
          x1 = p1.x + p1.w / 2;
          y1 = p1.y;
          x2 = p2.x + p2.w / 2;
          y2 = p2.y + p2.h + endInset;
          const dy = Math.max(20, Math.abs(y1 - y2) * 0.45);
          pathD =
            "M " + x1 + " " + y1 +
            " C " + x1 + " " + (y1 - dy) + ", " + x2 + " " + (y2 + dy) + ", " + x2 + " " + y2;
          mx = (x1 + x2) / 2;
          my = (y1 + y2) / 2;
        } else {
          // Downward edge (flowchart TD)
          x1 = p1.x + p1.w / 2;
          y1 = p1.y + p1.h;
          x2 = p2.x + p2.w / 2;
          y2 = p2.y - endInset;
          const dy = Math.max(20, Math.abs(y2 - y1) * 0.45);
          pathD =
            "M " + x1 + " " + y1 +
            " C " + x1 + " " + (y1 + dy) + ", " + x2 + " " + (y2 - dy) + ", " + x2 + " " + y2;
          mx = (x1 + x2) / 2;
          my = (y1 + y2) / 2;
        }
      } else {
        if (sameCol) {
          const topToBottom = p1.y <= p2.y;
          x1 = p1.x + p1.w / 2;
          y1 = topToBottom ? p1.y + p1.h : p1.y;
          x2 = p2.x + p2.w / 2;
          y2 = topToBottom ? p2.y - endInset : p2.y + p2.h + endInset;
          pathD = "M " + x1 + " " + y1 + " L " + x2 + " " + y2;
          mx = x1;
          my = (y1 + y2) / 2;
        } else if (e.isBackEdge || (!isReversed && p2.x < p1.x) || (isReversed && p2.x > p1.x)) {
          // Horizontal back-edge: route smoothly underneath the entire row
          const loopY = maxNodeBottom + 24 + backEdgeSeen * 18;
          backEdgeSeen++;
          x1 = p1.x + p1.w / 2;
          y1 = p1.y + p1.h;
          x2 = p2.x + p2.w / 2;
          y2 = p2.y + p2.h + endInset;
          pathD =
            "M " + x1 + " " + y1 +
            " C " + x1 + " " + loopY + ", " + x2 + " " + loopY + ", " + x2 + " " + y2;
          mx = (x1 + x2) / 2;
          my = loopY - 4;
        } else if (p2.x + p2.w <= p1.x) {
          // Right-to-Left forward edge (flowchart RL)
          x1 = p1.x;
          y1 = p1.y + p1.h / 2;
          x2 = p2.x + p2.w + endInset;
          y2 = p2.y + p2.h / 2;
          const dx = Math.max(22, Math.abs(x1 - x2) * 0.45);
          pathD =
            "M " + x1 + " " + y1 +
            " C " + (x1 - dx) + " " + y1 + ", " + (x2 + dx) + " " + y2 + ", " + x2 + " " + y2;
          mx = (x1 + x2) / 2;
          my = (y1 + y2) / 2;
        } else {
          // Left-to-Right forward edge (flowchart LR)
          x1 = p1.x + p1.w;
          y1 = p1.y + p1.h / 2;
          x2 = p2.x - endInset;
          y2 = p2.y + p2.h / 2;
          const dx = Math.max(22, Math.abs(x2 - x1) * 0.45);
          pathD =
            "M " + x1 + " " + y1 +
            " C " + (x1 + dx) + " " + y1 + ", " + (x2 - dx) + " " + y2 + ", " + x2 + " " + y2;
          mx = (x1 + x2) / 2;
          my = (y1 + y2) / 2;
        }
      }

      svg +=
        '<path d="' + pathD + '" fill="none" stroke="var(--accent)" stroke-width="2" ' +
        (e.dashed ? 'stroke-dasharray="5 4" ' : "") +
        (e.directed ? 'marker-end="url(#' + uid + '_arr)"' : "") +
        "/>";

      const m = edgeLabelMetrics[eIdx];
      if (m) {
        const clampedX = Math.max(m.w / 2 + 6, Math.min(svgW - m.w / 2 - 6, mx));
        const pillY = my - m.h / 2;
        let pill =
          '<rect x="' + (clampedX - m.w / 2) + '" y="' + pillY + '" width="' + m.w +
          '" height="' + m.h + '" rx="9" fill="var(--surface)" stroke="var(--border-strong)" stroke-width="1"/>';
        const firstLineY = pillY + 13;
        m.lines.forEach(function (ln, li) {
          pill +=
            '<text x="' + clampedX + '" y="' + (firstLineY + li * 14) +
            '" text-anchor="middle" font-size="10.5" font-weight="600" fill="var(--text-secondary)">' +
            escapeHtml(ln) + "</text>";
        });
        labelPillsSvg.push(pill);
      }
    });

    // Nodes
    const paletteStrokes = ["var(--accent)", "var(--sky)", "var(--violet)", "var(--emerald)", "var(--amber)"];
    nodeOrder.forEach(function (id) {
      const n = nodesMap[id];
      const p = pos[id];
      const d = dims[id];
      const stroke = paletteStrokes[(layer[id] || 0) % paletteStrokes.length];
      const rx = n.shape === "pill" || n.shape === "circle" ? p.h / 2 : n.shape === "round" ? 14 : 9;

      svg +=
        '<rect x="' + p.x + '" y="' + p.y + '" width="' + p.w + '" height="' + p.h +
        '" rx="' + rx + '" fill="var(--surface)" stroke="' + stroke + '" stroke-width="2.2"/>';

      const startY = p.y + p.h / 2 - ((d.lines.length - 1) * lineHeight) / 2 + 4;
      d.lines.forEach(function (ln, idx) {
        svg +=
          '<text x="' + (p.x + p.w / 2) + '" y="' + (startY + idx * lineHeight) +
          '" text-anchor="middle" font-size="12" font-weight="600" fill="var(--text)">' +
          escapeHtml(ln) + "</text>";
      });
    });

    // Edge label pills rendered cleanly on top
    svg += labelPillsSvg.join("");

    svg += "</svg>";
    return (
      '<div class="mermaid-card">' +
      '<div class="mermaid-card-head"><span>Visual Concept Map</span><span>Interactive Diagram</span></div>' +
      '<div class="mermaid-svg-scroll">' + svg + "</div></div>"
    );
  }

  /* ------------------------------------------------------------------------
     BUILT-IN OFFLINE MARKDOWN RENDERER
     ------------------------------------------------------------------------ */
  function renderInline(raw) {
    // Protect inline code spans first
    const codeTokens = [];
    let s = escapeHtml(raw);
    s = s.replace(/`([^`]+)`/g, function (_, code) {
      const idx = codeTokens.length;
      codeTokens.push("<code>" + code + "</code>");
      return "\u0000CODE" + idx + "\u0000";
    });

    // Safely unescape whitelisted inline HTML tags (outside code spans)
    s = s.replace(/&lt;(\/?(?:strong|em|sup|sub))&gt;/gi, function (_, tag) {
      return "<" + tag.toLowerCase() + ">";
    });
    s = s.replace(/&lt;br\s*\/?&gt;/gi, "<br>");

    // Links [text](url) — convert relative curriculum links into in-app routes
    s = s.replace(/\[([^\]]+)\]\(([^)]+)\)/g, function (_, label, url) {
      const cleanUrl = url.trim();
      const chMatch = cleanUrl.match(/(?:^|\/)0?([1-8])-[^/]+\.md(?:#.*)?$/i);
      if (chMatch) {
        return '<a href="#part-' + chMatch[1] + '" data-internal-nav="chapter:' + chMatch[1] + '">' + label + "</a>";
      }
      if (/(?:^|\/)glossary\.md$/i.test(cleanUrl)) {
        return '<a href="#glossary" data-internal-nav="glossary">' + label + "</a>";
      }
      if (/(?:^|\/)cheatsheet\.md$/i.test(cleanUrl)) {
        return '<a href="#cheatsheet" data-internal-nav="cheatsheet">' + label + "</a>";
      }
      if (/^https?:\/\//i.test(cleanUrl)) {
        return '<a href="' + cleanUrl + '" target="_blank" rel="noopener noreferrer">' + label + "</a>";
      }
      return '<a href="' + cleanUrl + '">' + label + "</a>";
    });

    // Bold & Italic & Strikethrough
    s = s.replace(/\*\*\*([^*]+)\*\*\*/g, "<strong><em>$1</em></strong>");
    s = s.replace(/\*\*([^*]+)\*\*/g, "<strong>$1</strong>");
    s = s.replace(/__([^_]+)__/g, "<strong>$1</strong>");
    s = s.replace(/(^|[^*])\*([^*\n]+)\*(?!\*)/g, "$1<em>$2</em>");
    s = s.replace(/~~([^~]+)~~/g, "<del>$1</del>");

    // Restore code spans
    s = s.replace(/\u0000CODE(\d+)\u0000/g, function (_, idx) {
      return codeTokens[Number(idx)] || "";
    });
    return s;
  }

  function renderBlockquote(quoteLines) {
    const joined = quoteLines.join("\n").trim();

    // Check for Chapter Metadata Ribbon
    if (/\*\*Reading Time:?\*\*/i.test(joined) && /\*\*Big Idea:?\*\*/i.test(joined)) {
      const segments = joined.split("|").map(function (seg) { return seg.trim(); }).filter(Boolean);
      const itemsHtml = segments.map(function (seg) {
        const m = seg.match(/^\*\*([^*]+)\*\*:?\s*(.*)$/);
        if (m) {
          return '<div class="md-meta-item"><strong>' + escapeHtml(m[1].replace(/:$/, "")) + "</strong><span>" + renderInline(m[2]) + "</span></div>";
        }
        return '<div class="md-meta-item"><span>' + renderInline(seg) + "</span></div>";
      }).join("");
      return '<div class="md-meta-ribbon">' + itemsHtml + "</div>";
    }

    // Check for Collapsible Zoom In (Optional Deep Dive)
    if (/^\*\*Zoom In\b/i.test(joined)) {
      const firstLine = quoteLines[0].trim();
      const headMatch = firstLine.match(/^\*\*([^*]+)\*\*:?\s*(.*)$/);
      const summaryTitle = headMatch ? headMatch[1].replace(/:$/, "") : "Zoom In (Optional Deep Dive)";
      const restFirst = headMatch ? headMatch[2].trim() : "";
      const bodyLines = (restFirst ? [restFirst] : []).concat(quoteLines.slice(1));
      const bodyHtml = renderMarkdown(bodyLines.join("\n"));
      return (
        '<details class="callout callout-zoomin">' +
        "<summary>" + escapeHtml(summaryTitle) + "</summary>" +
        '<div class="callout-body">' + bodyHtml + "</div>" +
        "</details>"
      );
    }

    // Check for Myth Busted card
    if (/^\*\*Myth Busted\b/i.test(joined)) {
      const firstLine = quoteLines[0].trim();
      const headMatch = firstLine.match(/^\*\*([^*]+)\*\*:?\s*(.*)$/);
      const badgeTitle = headMatch ? headMatch[1].replace(/:$/, "") : "Myth Busted";
      const restFirst = headMatch ? headMatch[2].trim() : "";
      const bodyLines = (restFirst ? [restFirst] : []).concat(quoteLines.slice(1));
      const bodyHtml = renderMarkdown(bodyLines.join("\n"));
      return (
        '<div class="callout callout-myth">' +
        '<div class="callout-myth-head">&#9889; ' + escapeHtml(badgeTitle) + "</div>" +
        bodyHtml +
        "</div>"
      );
    }

    return '<blockquote class="callout callout-quote">' + renderMarkdown(joined) + "</blockquote>";
  }

  function renderMarkdown(markdownText) {
    const text = String(markdownText || "").replace(/\r\n/g, "\n");
    const lines = text.split("\n");
    const out = [];
    const seenHeadingIds = {};
    let i = 0;

    while (i < lines.length) {
      const line = lines[i];
      const trimmed = line.trim();

      if (!trimmed) {
        i++;
        continue;
      }

      // Fenced code / Mermaid block
      const fenceMatch = trimmed.match(/^```([a-zA-Z0-9_-]*)\s*$/);
      if (fenceMatch) {
        const lang = (fenceMatch[1] || "").toLowerCase();
        const codeLines = [];
        i++;
        while (i < lines.length && !lines[i].trim().startsWith("```")) {
          codeLines.push(lines[i]);
          i++;
        }
        i++; // skip closing ```
        if (lang === "mermaid") {
          out.push(renderMermaidOffline(codeLines.join("\n")));
        } else {
          out.push('<pre class="md-code-block"><code>' + escapeHtml(codeLines.join("\n")) + "</code></pre>");
        }
        continue;
      }

      // HTML <details> block (Quick Brain Check answers)
      if (/^<details\b/i.test(trimmed)) {
        const blockLines = [line];
        while (i < lines.length && !/<\/details>/i.test(lines[i])) {
          i++;
          if (i < lines.length) blockLines.push(lines[i]);
        }
        i++;
        const rawBlock = blockLines.join("\n");
        const sumMatch = rawBlock.match(/<summary[^>]*>([\s\S]*?)<\/summary>/i);
        const summaryText = sumMatch ? sumMatch[1].trim() : "Show Answer";
        let innerBody = rawBlock
          .replace(/^[\s\S]*?<summary[^>]*>[\s\S]*?<\/summary>/i, "")
          .replace(/<\/details>\s*$/i, "")
          .trim();
        out.push(
          '<details class="md-details"><summary>' +
          renderInline(summaryText) +
          '</summary><div class="md-details-body">' +
          renderMarkdown(innerBody) +
          "</div></details>"
        );
        continue;
      }

      // Horizontal Rule
      if (/^(?:---+|___+|\*\*\*+)\s*$/.test(trimmed)) {
        out.push("<hr>");
        i++;
        continue;
      }

      // Headings
      const headMatch = trimmed.match(/^(#{1,4})\s+(.+?)\s*$/);
      if (headMatch) {
        const level = headMatch[1].length;
        const rawTitle = headMatch[2];
        const plainTitle = rawTitle.replace(/[`*_]/g, "").trim();
        const baseId = slugify(plainTitle);
        const count = seenHeadingIds[baseId] || 0;
        seenHeadingIds[baseId] = count + 1;
        const id = count === 0 ? baseId : baseId + "-" + (count + 1);
        out.push("<h" + level + ' id="' + id + '">' + renderInline(rawTitle) + "</h" + level + ">");
        i++;
        continue;
      }

      // Blockquote (supports consecutive > lines)
      if (trimmed.startsWith(">")) {
        const quoteLines = [];
        while (i < lines.length && lines[i].trim().startsWith(">")) {
          quoteLines.push(lines[i].trim().replace(/^>\s?/, ""));
          i++;
        }
        out.push(renderBlockquote(quoteLines));
        continue;
      }

      // GFM Table
      if (
        trimmed.startsWith("|") &&
        i + 1 < lines.length &&
        /^\|\s*[:\-| ]+\|$/.test(lines[i + 1].trim())
      ) {
        const parseRow = function (r) {
          return r.trim().replace(/^\|/, "").replace(/\|$/, "").split("|").map(function (c) {
            return c.trim();
          });
        };
        const headers = parseRow(lines[i]);
        i += 2; // skip header & divider
        const rows = [];
        while (i < lines.length && lines[i].trim().startsWith("|")) {
          rows.push(parseRow(lines[i]));
          i++;
        }
        let tbl = '<div class="md-table-wrap"><table class="md-table"><thead><tr>';
        headers.forEach(function (h) { tbl += "<th>" + renderInline(h) + "</th>"; });
        tbl += "</tr></thead><tbody>";
        rows.forEach(function (r) {
          tbl += "<tr>";
          for (let c = 0; c < headers.length; c++) {
            tbl += "<td>" + renderInline(r[c] || "") + "</td>";
          }
          tbl += "</tr>";
        });
        tbl += "</tbody></table></div>";
        out.push(tbl);
        continue;
      }

      // Unordered List
      if (/^[-*+]\s+/.test(trimmed)) {
        const items = [];
        while (i < lines.length && /^\s*[-*+]\s+/.test(lines[i])) {
          items.push(lines[i].replace(/^\s*[-*+]\s+/, "").trim());
          i++;
        }
        out.push("<ul>" + items.map(function (it) { return "<li>" + renderInline(it) + "</li>"; }).join("") + "</ul>");
        continue;
      }

      // Ordered List (preserves start="N" when a list resumes after a block/callout)
      const olStartMatch = trimmed.match(/^(\d+)\.\s+/);
      if (olStartMatch) {
        const startNum = parseInt(olStartMatch[1], 10);
        const items = [];
        while (i < lines.length && /^\s*\d+\.\s+/.test(lines[i])) {
          items.push(lines[i].replace(/^\s*\d+\.\s+/, "").trim());
          i++;
        }
        const openOl = startNum !== 1 ? '<ol start="' + startNum + '">' : "<ol>";
        out.push(openOl + items.map(function (it) { return "<li>" + renderInline(it) + "</li>"; }).join("") + "</ol>");
        continue;
      }

      // Paragraph (accumulate lines until blank line or block start)
      const pLines = [];
      while (i < lines.length) {
        const l = lines[i];
        const t = l.trim();
        if (
          !t ||
          t.startsWith("#") ||
          t.startsWith(">") ||
          t.startsWith("```") ||
          /^<details\b/i.test(t) ||
          /^(?:---+|___+|\*\*\*+)\s*$/.test(t) ||
          /^[-*+]\s+/.test(t) ||
          /^\d+\.\s+/.test(t) ||
          (t.startsWith("|") && i + 1 < lines.length && /^\|\s*[:\-| ]+\|$/.test(lines[i + 1].trim()))
        ) {
          break;
        }
        pLines.push(t);
        i++;
      }
      if (pLines.length) {
        out.push("<p>" + renderInline(pLines.join(" ")) + "</p>");
      }
    }

    return out.join("\n");
  }

  /* ------------------------------------------------------------------------
     THEME, FOCUS MODE & FONT SCALE CONTROLS
     ------------------------------------------------------------------------ */
  function applyVisualPrefs() {
    document.documentElement.setAttribute("data-theme", state.theme);
    $("themeToggleLabel").textContent = state.theme === "dark" ? "Light Mode" : "Midnight";

    document.documentElement.setAttribute("data-font-scale", String(state.fontScale));
    $("fontSizeLabel").textContent = Math.round(state.fontScale * 100) + "%";

    document.body.classList.toggle("focus-mode", !!state.focusMode);
    $("focusModeBtn").classList.toggle("active", !!state.focusMode);
    $("focusModeLabel").textContent = state.focusMode ? "Exit Focus" : "Focus Mode";
  }

  function closeMobileDrawer() {
    document.body.classList.remove("mobile-nav-open");
  }

  /* ------------------------------------------------------------------------
     OVERALL MASTERY PROGRESS & NAVIGATION
     ------------------------------------------------------------------------ */
  function computeMasteryStats() {
    const totalParts = DATA.chapters.length || 8;
    const partsDone = Object.keys(state.completedParts).filter(function (k) {
      return state.completedParts[k];
    }).length;

    const quizParts = Object.keys(state.quizBestScores);
    let quizPctAvg = 0;
    let quizDisplayAvg = 0;
    if (quizParts.length > 0) {
      let sumPct = 0;
      let countedParts = 0;
      quizParts.forEach(function (k) {
        const entry = state.quizBestScores[k];
        if (entry && entry.total > 0) {
          sumPct += entry.best / entry.total;
          countedParts++;
        }
      });
      quizPctAvg = Math.round((sumPct / totalParts) * 100);
      quizDisplayAvg = countedParts > 0 ? Math.round((sumPct / countedParts) * 100) : 0;
    }

    const allCards = (DATA.quizzes && DATA.quizzes.flashcards) || [];
    const cardsMastered = allCards.filter(function (c) {
      return state.flashcardStatus[c.term] === "mastered";
    }).length;
    const cardRatio = allCards.length ? cardsMastered / allCards.length : 0;

    const overallPct = Math.round(
      (partsDone / totalParts) * 65 +
      (quizPctAvg / 100) * 20 +
      cardRatio * 15
    );

    return {
      totalParts: totalParts,
      partsDone: partsDone,
      quizPctAvg: quizPctAvg,
      quizDisplayAvg: quizDisplayAvg,
      cardsMastered: cardsMastered,
      totalCards: allCards.length,
      overallPct: Math.min(100, overallPct),
    };
  }

  function updateMasteryUI() {
    const m = computeMasteryStats();
    $("sidebarMasteryPct").textContent = m.overallPct + "%";
    $("sidebarMasteryBar").style.width = m.overallPct + "%";
    $("sidebarMasterySub").textContent = m.partsDone + " of " + m.totalParts + " Parts complete";

    $("homeMasteryPct").textContent = m.overallPct + "%";
    $("homeMasteryBar").style.width = m.overallPct + "%";
    $("statPartsDone").textContent = m.partsDone + " / " + m.totalParts;
    $("statQuizMastery").textContent = m.quizDisplayAvg + "%";
    $("statCardsDone").textContent = m.cardsMastered + (m.totalCards ? " / " + m.totalCards : "");

    // Next recommended part CTA on Home
    let nextPart = 1;
    for (let p = 1; p <= m.totalParts; p++) {
      if (!state.completedParts[p]) {
        nextPart = p;
        break;
      }
    }
    const ch = DATA.chapters.find(function (c) { return c.part === nextPart; });
    if (ch) {
      $("homePrimaryCta").textContent =
        (m.partsDone > 0 && m.partsDone < m.totalParts ? "Continue Part " : "Start Part ") +
        ch.part + ": " + ch.shortTitle;
      $("homePrimaryCta").setAttribute("data-target-part", String(ch.part));
    }

    renderSidebarChapters();
    renderHomeChapters();
  }

  function renderSidebarChapters() {
    const container = $("sidebarChapterList");
    container.innerHTML = "";
    DATA.chapters.forEach(function (ch) {
      const isDone = !!state.completedParts[ch.part];
      const isActive = currentView === "chapter" && currentPart === ch.part;

      const row = document.createElement("div");
      row.className = "chapter-nav-row" + (isActive ? " active" : "");

      const chk = document.createElement("button");
      chk.type = "button";
      chk.className = "chapter-check-btn" + (isDone ? " checked" : "");
      chk.setAttribute("aria-label", "Toggle Part " + ch.part + " completion");
      chk.textContent = isDone ? "\u2713" : "";
      chk.addEventListener("click", function (ev) {
        ev.stopPropagation();
        togglePartCompletion(ch.part);
      });

      const navBtn = document.createElement("button");
      navBtn.type = "button";
      navBtn.className = "chapter-nav-btn";
      navBtn.innerHTML =
        '<span class="chapter-nav-num">P' + ch.part + '</span>' +
        '<span class="chapter-nav-title">' + escapeHtml(ch.shortTitle) + "</span>";
      navBtn.addEventListener("click", function () {
        openChapter(ch.part);
        closeMobileDrawer();
      });

      row.appendChild(chk);
      row.appendChild(navBtn);
      container.appendChild(row);
    });
  }

  function renderHomeChapters() {
    const grid = $("homeChapterGrid");
    grid.innerHTML = "";
    DATA.chapters.forEach(function (ch) {
      const isDone = !!state.completedParts[ch.part];
      const card = document.createElement("div");
      card.className = "card chapter-card";
      card.style.borderLeftColor = ch.accent || "var(--accent)";

      card.innerHTML =
        '<div class="chapter-card-head">' +
          '<span class="part-pill">Part ' + ch.part + "</span>" +
          '<span class="status-chip ' + (isDone ? "chip-emerald" : "") + '">' +
            (isDone ? "\u2713 Completed" : escapeHtml(ch.readingTime || "~12 min")) +
          "</span>" +
        "</div>" +
        "<h3>" + escapeHtml(ch.title) + "</h3>" +
        '<p class="chapter-card-bigidea">' + escapeHtml(ch.bigIdea || ch.subtitle) + "</p>" +
        '<div class="chapter-card-footer">' +
          '<span class="muted small-meta">' + (ch.wordCount ? ch.wordCount.toLocaleString() + " words" : "Preview") + "</span>" +
          '<button class="btn btn-secondary" type="button">' + (isDone ? "Review Part " + ch.part : "Read Part " + ch.part + " \u2192") + "</button>" +
        "</div>";

      card.querySelector("button").addEventListener("click", function () {
        openChapter(ch.part);
      });
      grid.appendChild(card);
    });
  }

  function togglePartCompletion(partNum) {
    state.completedParts[partNum] = !state.completedParts[partNum];
    saveState();
    updateMasteryUI();
    if (currentView === "chapter" && currentPart === partNum) {
      updateChapterCompleteBtn();
    }
  }

  function navigateTo(viewName, options) {
    options = options || {};
    const resolvedView = viewName === "glossary" ? "lab4" : viewName;
    currentView = resolvedView;

    document.querySelectorAll(".view").forEach(function (v) {
      v.classList.toggle("active", v.id === "view-" + resolvedView);
    });

    document.querySelectorAll(".sidebar .nav-item").forEach(function (btn) {
      const navTarget = btn.getAttribute("data-nav");
      btn.classList.toggle("active", navTarget === viewName);
    });

    const breadcrumbs = {
      home: "Guided Map",
      chapter: "Part " + currentPart,
      lab1: "Lab 1 \u2022 Action Potential Simulator",
      lab2: "Lab 2 \u2022 Clickable Brain Atlas",
      lab3: "Lab 3 \u2022 Synapse & Neurotransmitter Mixer",
      lab4: viewName === "glossary" ? "Searchable Glossary" : "Lab 4 \u2022 Study Arena",
      cheatsheet: "One-Page Cheat Sheet",
    };
    $("topbarBreadcrumb").textContent = breadcrumbs[resolvedView] || "Neuroscience for Ryan";

    if (viewName === "glossary") {
      switchLab4Tab("glossary");
    } else if (resolvedView === "lab4" && options.tab) {
      switchLab4Tab(options.tab);
    }

    renderSidebarChapters();
    closeMobileDrawer();
    window.scrollTo({ top: 0, behavior: "smooth" });

    // Start/pause canvas loops cleanly
    syncLabLoops();
  }

  /* ------------------------------------------------------------------------
     VIEW 2: CHAPTER READER
     ------------------------------------------------------------------------ */
  function openChapter(partNum) {
    const ch = DATA.chapters.find(function (c) { return c.part === partNum; }) || DATA.chapters[0];
    if (!ch) return;

    currentPart = ch.part;
    state.lastPart = ch.part;
    saveState();
    zoomInsExpanded = false;
    $("toggleAllZoomInsBtn").textContent = "Expand All Zoom-Ins";

    $("chPartBadge").textContent = "Part " + ch.part + " of " + DATA.chapters.length;
    $("chMetaStats").textContent =
      (ch.readingTime || "~12 min") +
      (ch.wordCount ? " \u2022 " + ch.wordCount.toLocaleString() + " words" : "");

    const labNames = {
      lab1: "Try Action Potential Lab \u2192",
      lab2: "Explore Brain Atlas \u2192",
      lab3: "Try Synapse Mixer \u2192",
      lab4: "Practice in Study Arena \u2192",
    };
    const relLab = ch.relatedLab || "lab4";
    $("chRelatedLabBtn").textContent = labNames[relLab] || "Open Related Lab";
    $("chRelatedLabBtn").setAttribute("data-lab", relLab);

    // Render chapter markdown
    const bodyEl = $("chArticleBody");
    bodyEl.innerHTML = renderMarkdown(ch.markdown);

    // Wire internal markdown links inside chapter
    bindInternalNavLinks(bodyEl);

    // Build section jump pills from rendered H2 headings
    const pillsWrap = $("chSectionPills");
    pillsWrap.innerHTML = "";
    const headings = bodyEl.querySelectorAll("h2");
    headings.forEach(function (h2) {
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = "section-pill";
      btn.textContent = h2.textContent;
      btn.addEventListener("click", function () {
        h2.scrollIntoView({ behavior: "smooth", block: "start" });
      });
      pillsWrap.appendChild(btn);
    });

    // Embedded Chapter Quiz
    renderChapterEmbeddedQuiz(ch.part);

    // Prev / Next buttons
    $("chPrevBtn").disabled = ch.part <= 1;
    $("chNextBtn").disabled = false;
    $("chPrevBtn").textContent = ch.part > 1 ? "\u2190 Part " + (ch.part - 1) : "\u2190 Start";
    $("chNextBtn").textContent = ch.part < DATA.chapters.length ? "Part " + (ch.part + 1) + " \u2192" : "Finish & Practice \u2192";

    updateChapterCompleteBtn();
    navigateTo("chapter");
    $("topbarBreadcrumb").textContent = "Part " + ch.part + ": " + ch.shortTitle;
  }

  function updateChapterCompleteBtn() {
    const done = !!state.completedParts[currentPart];
    const btn = $("chCompleteBtn");
    btn.classList.toggle("completed", done);
    btn.textContent = done ? "\u2713 Part " + currentPart + " Completed!" : "Mark Part " + currentPart + " Complete";
  }

  function renderChapterEmbeddedQuiz(partNum) {
    const quizSection = $("chQuizSection");
    const container = $("chQuizContainer");
    const scorePill = $("chQuizScorePill");
    const titleEl = $("chQuizTitle");

    const chQuiz = (DATA.quizzes.chapters || []).find(function (q) { return q.part === partNum; });
    if (!chQuiz || !chQuiz.questions || !chQuiz.questions.length) {
      quizSection.classList.add("hidden");
      return;
    }

    quizSection.classList.remove("hidden");
    titleEl.textContent = "Part " + partNum + " Check-Yourself Quiz";
    container.innerHTML = "";

    const total = chQuiz.questions.length;
    let correctCount = 0;
    const answered = {};
    scorePill.textContent = "0 / " + total;

    const letters = ["A", "B", "C", "D"];
    chQuiz.questions.forEach(function (q, qIdx) {
      const box = document.createElement("div");
      box.className = "inline-q-item";

      const h4 = document.createElement("h4");
      h4.textContent = (qIdx + 1) + ". " + q.question;
      box.appendChild(h4);

      const optsWrap = document.createElement("div");
      optsWrap.className = "inline-q-options";

      const feedback = document.createElement("div");
      feedback.className = "quiz-feedback hidden";

      (q.options || []).forEach(function (optText, oIdx) {
        const btn = document.createElement("button");
        btn.type = "button";
        btn.className = "quiz-opt-btn";
        btn.innerHTML =
          '<span class="quiz-opt-letter">' + (letters[oIdx] || (oIdx + 1)) + "</span>" +
          "<span>" + escapeHtml(optText) + "</span>";

        btn.addEventListener("click", function () {
          if (answered[qIdx]) return;
          answered[qIdx] = true;
          const allBtns = optsWrap.querySelectorAll(".quiz-opt-btn");
          allBtns.forEach(function (b, idx) {
            b.disabled = true;
            if (idx === q.answerIndex) b.classList.add("correct");
          });
          const isRight = oIdx === q.answerIndex;
          if (isRight) {
            correctCount++;
          } else {
            btn.classList.add("wrong");
          }
          feedback.className = "quiz-feedback " + (isRight ? "correct" : "wrong");
          feedback.innerHTML =
            "<strong>" + (isRight ? "Spot on! " : "Good try! ") + "</strong>" +
            escapeHtml(q.explanation || "");
          scorePill.textContent = correctCount + " / " + total;

          // Record best quiz score for this part
          const prev = state.quizBestScores[partNum];
          if (!prev || correctCount > prev.best) {
            state.quizBestScores[partNum] = { best: correctCount, total: total };
            saveState();
            updateMasteryUI();
          }
        });
        optsWrap.appendChild(btn);
      });

      box.appendChild(optsWrap);
      box.appendChild(feedback);
      container.appendChild(box);
    });
  }

  function bindInternalNavLinks(rootEl) {
    rootEl.querySelectorAll("[data-internal-nav]").forEach(function (a) {
      a.addEventListener("click", function (ev) {
        ev.preventDefault();
        const target = a.getAttribute("data-internal-nav");
        if (target.startsWith("chapter:")) {
          openChapter(Number(target.split(":")[1]));
        } else {
          navigateTo(target);
        }
      });
    });
  }

  /* ------------------------------------------------------------------------
     VIEW 3: LAB 1 — NEURON & ACTION POTENTIAL SIMULATOR
     ------------------------------------------------------------------------ */
  const apSim = {
    rafId: null,
    lastTs: 0,
    simTimeMs: 0,
    voltage: -70,
    phase: "rest", // rest | fizzle | depol | repol | hyper
    phaseTimer: 0,
    fizzlePeak: -62,
    myelin: true,
    slowMo: false,
    trace: [], // { v, phase }
    sparkActive: false,
    sparkProgress: 0, // 0..1 along axon
    lockNoticeTimer: 0,
    lockNoticeMsg: "",
  };

  function initApTrace() {
    apSim.trace = [];
    for (let i = 0; i < 240; i++) {
      apSim.trace.push({ v: -70, phase: "rest" });
    }
    apSim.voltage = -70;
    apSim.phase = "rest";
    apSim.phaseTimer = 0;
    apSim.sparkActive = false;
    apSim.sparkProgress = 0;
    apSim.lockNoticeTimer = 0;
    updateApNeuronSvg();
    updateApNarrator();
    drawApCanvas();
  }

  function updateStimSliderUI() {
    const stim = Number($("apStimSlider").value);
    const targetV = -70 + stim;
    const fires = targetV >= -55;
    $("apStimValue").textContent =
      "+" + stim + " mV (" + (fires ? "Suprathreshold" : "Sub-threshold") + ")";
    $("apStimHint").textContent = fires
      ? "Pushes membrane to " + targetV + " mV (past -55 mV threshold) \u2014 fires a FULL +35 mV all-or-none spike!"
      : "Only reaches " + targetV + " mV (below -55 mV threshold) \u2014 creates a small graded bump that fizzles out.";
  }

  function deliverApStimulus(overrideStim) {
    const stim = overrideStim !== undefined ? overrideStim : Number($("apStimSlider").value);
    if (overrideStim !== undefined) {
      $("apStimSlider").value = String(overrideStim);
      updateStimSliderUI();
    }

    // Check Absolute Refractory Period (during depol and repol)
    if (apSim.phase === "depol" || apSim.phase === "repol") {
      apSim.lockNoticeTimer = 2.2;
      apSim.lockNoticeMsg =
        "LOCKED! Absolute Refractory Period \u2014 voltage-gated Na+ channels are inactivated and CANNOT open again yet (this guarantees signals only travel one way!).";
      updateApNarrator();
      return;
    }

    // Check Relative Refractory Period (during hyperpolarization undershoot)
    if (apSim.phase === "hyper") {
      const needed = -55 - apSim.voltage; // e.g. from -80 mV needs +25 mV!
      if (stim < needed + 4) {
        apSim.lockNoticeTimer = 2.4;
        apSim.lockNoticeMsg =
          "RELATIVE REFRACTORY! Membrane is extra negative (" + apSim.voltage.toFixed(0) +
          " mV) while K+ channels close. A normal +" + stim +
          " mV tap isn't enough \u2014 try a mega stimulus (+35 mV or higher) to break through!";
        updateApNarrator();
        return;
      }
      // Strong enough to override relative refractory!
      apSim.phase = "depol";
      apSim.phaseTimer = 0;
      apSim.sparkActive = true;
      apSim.sparkProgress = 0;
      apSim.lockNoticeTimer = 0;
      updateApNarrator();
      return;
    }

    // Resting or fizzling state
    const peakV = -70 + stim;
    if (peakV >= -55) {
      apSim.phase = "depol";
      apSim.phaseTimer = 0;
      apSim.sparkActive = true;
      apSim.sparkProgress = 0;
      apSim.lockNoticeTimer = 0;
    } else {
      apSim.phase = "fizzle";
      apSim.phaseTimer = 0;
      apSim.fizzlePeak = peakV;
      apSim.lockNoticeTimer = 0;
    }
    updateApNarrator();
  }

  function stepApSim(dtSec) {
    const speedMult = apSim.slowMo ? 0.35 : 1.0;
    const dt = Math.min(0.05, dtSec) * speedMult;
    apSim.phaseTimer += dt;

    if (apSim.lockNoticeTimer > 0) {
      apSim.lockNoticeTimer = Math.max(0, apSim.lockNoticeTimer - dtSec);
    }

    if (apSim.phase === "fizzle") {
      // 0..0.35s rise, 0.35..0.95s decay back to -70
      if (apSim.phaseTimer < 0.32) {
        const t = apSim.phaseTimer / 0.32;
        apSim.voltage = -70 + (apSim.fizzlePeak - -70) * Math.sin(t * Math.PI * 0.5);
      } else if (apSim.phaseTimer < 0.95) {
        const t = (apSim.phaseTimer - 0.32) / 0.63;
        apSim.voltage = apSim.fizzlePeak + (-70 - apSim.fizzlePeak) * t;
      } else {
        apSim.voltage = -70;
        apSim.phase = "rest";
        apSim.phaseTimer = 0;
      }
    } else if (apSim.phase === "depol") {
      // 0..0.38s sharp rise from -70 -> -55 -> +35 mV
      const dur = 0.38;
      const t = Math.min(1, apSim.phaseTimer / dur);
      if (t < 0.25) {
        apSim.voltage = -70 + 15 * (t / 0.25);
      } else {
        const k = (t - 0.25) / 0.75;
        apSim.voltage = -55 + 90 * Math.sin(k * Math.PI * 0.5);
      }
      if (t >= 1) {
        apSim.voltage = 35;
        apSim.phase = "repol";
        apSim.phaseTimer = 0;
      }
    } else if (apSim.phase === "repol") {
      // 0..0.46s fast fall +35 -> -80 mV
      const dur = 0.46;
      const t = Math.min(1, apSim.phaseTimer / dur);
      apSim.voltage = 35 - 115 * (t * t * (3 - 2 * t));
      if (t >= 1) {
        apSim.voltage = -80;
        apSim.phase = "hyper";
        apSim.phaseTimer = 0;
      }
    } else if (apSim.phase === "hyper") {
      // 0..1.15s recovery from -80 mV undershoot back to -70 mV
      const dur = 1.15;
      const t = Math.min(1, apSim.phaseTimer / dur);
      apSim.voltage = -80 + 10 * (1 - Math.pow(1 - t, 2));
      if (t >= 1) {
        apSim.voltage = -70;
        apSim.phase = "rest";
        apSim.phaseTimer = 0;
      }
    } else {
      apSim.voltage = -70;
    }

    // Advance axon spark (Myelin ON = fast saltatory jumps; OFF = slow continuous creep)
    if (apSim.sparkActive) {
      const travelRate = apSim.myelin ? 1.15 : 0.26;
      apSim.sparkProgress += dt * travelRate;
      if (apSim.sparkProgress >= 1) {
        apSim.sparkActive = false;
        apSim.sparkProgress = 0;
      }
    }

    // Push sample into scrolling trace buffer
    apSim.trace.push({ v: apSim.voltage, phase: apSim.phase });
    if (apSim.trace.length > 240) apSim.trace.shift();

    updateApNeuronSvg();
    updateApNarrator();
    drawApCanvas();
  }

  function updateApNeuronSvg() {
    const svg = $("apNeuronSvg");
    if (!svg) return;
    svg.classList.toggle("myelin-off", !apSim.myelin);
    $("apMyelinBadge").textContent = apSim.myelin ? "Myelin: ON (Saltatory)" : "Myelin: OFF (Continuous)";
    $("apSpeedBadge").textContent = apSim.myelin ? "~100 m/s (Fast Leap!)" : "~2 m/s (Slow Creep)";
    $("apAxonCaption").textContent = apSim.myelin
      ? "Myelin Sheaths & Nodes of Ranvier (Saltatory Conduction)"
      : "Unmyelinated Bare Axon (Continuous Conduction)";

    const sparkGroup = $("apSparkGroup");
    const naArrows = $("apIonNaArrows");
    const kArrows = $("apIonKArrows");
    const jumpArc = $("apJumpArc");
    const nodeRings = svg.querySelectorAll(".node-ring");
    const terminals = [$("apTerm1"), $("apTerm2"), $("apTerm3")];

    nodeRings.forEach(function (r) { r.classList.remove("lit"); });
    terminals.forEach(function (t) { if (t) t.classList.remove("fired"); });
    jumpArc.classList.remove("visible");

    if (!apSim.sparkActive) {
      sparkGroup.setAttribute("opacity", "0");
      naArrows.setAttribute("opacity", "0");
      kArrows.setAttribute("opacity", "0");
      return;
    }

    sparkGroup.setAttribute("opacity", "1");
    naArrows.setAttribute("opacity", "1");
    kArrows.setAttribute("opacity", "1");

    const nodeXs = [196, 303, 405, 507, 609, 712];
    let sparkX;

    if (apSim.myelin) {
      // Discrete saltatory hops from node to node!
      const segFloat = apSim.sparkProgress * (nodeXs.length - 1);
      const segIdx = Math.min(nodeXs.length - 2, Math.floor(segFloat));
      const frac = segFloat - segIdx;
      const xStart = nodeXs[segIdx];
      const xEnd = nodeXs[segIdx + 1];
      // Fast snap jump curve
      const easeJump = frac < 0.25 ? 0 : frac > 0.75 ? 1 : (frac - 0.25) / 0.5;
      sparkX = xStart + (xEnd - xStart) * easeJump;

      if (segIdx < 4) {
        const ring = svg.querySelector('.node-ring[data-node="' + segIdx + '"]');
        if (ring) ring.classList.add("lit");
      }
      const midX = (xStart + xEnd) / 2;
      jumpArc.setAttribute("d", "M " + xStart + " 74 Q " + midX + " 34 " + xEnd + " 74");
      jumpArc.classList.add("visible");
    } else {
      sparkX = 196 + apSim.sparkProgress * (712 - 196);
    }

    $("apSparkOuter").setAttribute("cx", sparkX.toFixed(1));
    $("apSparkInner").setAttribute("cx", sparkX.toFixed(1));
    naArrows.querySelector("text").setAttribute("x", sparkX.toFixed(1));
    kArrows.querySelector("text").setAttribute("x", Math.max(185, sparkX - 52).toFixed(1));

    if (apSim.sparkProgress > 0.88) {
      terminals.forEach(function (t) { if (t) t.classList.add("fired"); });
    }
  }

  function updateApNarrator() {
    $("apVoltageReadout").textContent = (apSim.voltage >= 0 ? "+" : "") + apSim.voltage.toFixed(1) + " mV";

    const phaseLabels = {
      rest: "Resting State",
      fizzle: "Sub-Threshold Graded Bump",
      depol: "Depolarization (FIRING!)",
      repol: "Repolarization",
      hyper: "Hyperpolarization (Undershoot)",
    };
    $("apPhaseBadge").textContent = phaseLabels[apSim.phase] || "Resting";

    const naEl = $("apChannelNa");
    const kEl = $("apChannelK");
    const refEl = $("apRefractoryStatus");

    if (apSim.lockNoticeTimer > 0) {
      $("apNarratorTitle").textContent = "Refractory Period Lock Active!";
      $("apNarratorText").textContent = apSim.lockNoticeMsg;
    } else if (apSim.phase === "depol") {
      $("apNarratorTitle").textContent = "Threshold Crossed (-55 mV) \u2192 Depolarization!";
      $("apNarratorText").textContent =
        "Voltage-gated Na+ channels fly OPEN! Positively charged sodium ions (Na+) rush INTO the axon, rocketing voltage up to +35 mV. Notice it hits the exact same +35 mV peak every time (All-or-None Law!).";
    } else if (apSim.phase === "repol") {
      $("apNarratorTitle").textContent = "Peak Reached (+35 mV) \u2192 Repolarization!";
      $("apNarratorText").textContent =
        "Na+ channels slam shut and LOCK (inactivated) while voltage-gated K+ channels open! Positive potassium ions (K+) rush OUT of the axon, pulling voltage sharply back down.";
    } else if (apSim.phase === "hyper") {
      $("apNarratorTitle").textContent = "Undershoot (-80 mV) & Relative Refractory Period";
      $("apNarratorText").textContent =
        "K+ channels close slowly, letting a bit too much K+ out and dipping to -80 mV. Only an extra-strong stimulus can fire right now while the Na+/K+ pump (3 Na+ out, 2 K+ in) restores rest.";
    } else if (apSim.phase === "fizzle") {
      $("apNarratorTitle").textContent = "Sub-Threshold Signal Fizzled Out";
      $("apNarratorText").textContent =
        "This gentle tap only reached " + apSim.fizzlePeak.toFixed(0) +
        " mV \u2014 short of the -55 mV threshold. Voltage-gated Na+ channels stayed closed, so NO action potential fired!";
    } else {
      $("apNarratorTitle").textContent = "At Rest (-70 mV) \u2014 Ready to Fire";
      $("apNarratorText").textContent =
        "Inside the neuron is -70 mV compared to outside. Leak K+ channels and the ATP-powered Na+/K+ pump (3 Na+ out, 2 K+ in) hold the charge steady like a coiled spring.";
    }

    // Channel badges
    if (apSim.phase === "depol") {
      naEl.textContent = "OPEN (Na+ rushing IN)";
      naEl.className = "ch-state state-open-na";
      kEl.textContent = "Closed";
      kEl.className = "ch-state state-closed";
      refEl.textContent = "ABSOLUTE LOCK";
      refEl.className = "ch-state state-locked";
    } else if (apSim.phase === "repol") {
      naEl.textContent = "INACTIVATED (Locked)";
      naEl.className = "ch-state state-locked";
      kEl.textContent = "OPEN (K+ rushing OUT)";
      kEl.className = "ch-state state-open-k";
      refEl.textContent = "ABSOLUTE LOCK";
      refEl.className = "ch-state state-locked";
    } else if (apSim.phase === "hyper") {
      naEl.textContent = "Resetting (Closed)";
      naEl.className = "ch-state state-closed";
      kEl.textContent = "Slowly Closing";
      kEl.className = "ch-state state-open-k";
      refEl.textContent = "Relative (Needs Strong Zap)";
      refEl.className = "ch-state state-open-na";
    } else {
      naEl.textContent = "Closed (Ready)";
      naEl.className = "ch-state state-closed";
      kEl.textContent = "Closed (Leak only)";
      kEl.className = "ch-state state-closed";
      refEl.textContent = "Ready to Fire";
      refEl.className = "ch-state state-ready";
    }
  }

  function drawApCanvas() {
    const canvas = $("apCanvas");
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    const w = canvas.width;
    const h = canvas.height;
    const isDark = state.theme === "dark";

    const padL = 68;
    const padR = 24;
    const padT = 22;
    const padB = 34;
    const plotW = w - padL - padR;
    const plotH = h - padT - padB;

    function vToY(v) {
      // -90 mV at bottom, +50 mV at top
      const ratio = (v - -90) / (50 - -90);
      return padT + plotH * (1 - ratio);
    }

    ctx.clearRect(0, 0, w, h);
    ctx.fillStyle = isDark ? "#131d31" : "#f9f8f4";
    ctx.fillRect(0, 0, w, h);

    // Draw Refractory shaded regions behind recent trace samples
    const stepX = plotW / (apSim.trace.length - 1);
    for (let i = 0; i < apSim.trace.length; i++) {
      const p = apSim.trace[i].phase;
      if (p === "depol" || p === "repol") {
        ctx.fillStyle = isDark ? "rgba(251, 113, 133, 0.14)" : "rgba(220, 38, 38, 0.09)";
        ctx.fillRect(padL + i * stepX, padT, stepX + 1, plotH);
      } else if (p === "hyper") {
        ctx.fillStyle = isDark ? "rgba(251, 191, 36, 0.12)" : "rgba(217, 119, 6, 0.08)";
        ctx.fillRect(padL + i * stepX, padT, stepX + 1, plotH);
      }
    }

    // Horizontal reference grid lines
    const refs = [
      { v: 35, label: "+35 mV Peak", color: isDark ? "#fbbf24" : "#d97706", dash: [5, 4] },
      { v: 0, label: "0 mV", color: isDark ? "#475569" : "#cbd5e1", dash: [3, 5] },
      { v: -55, label: "-55 mV Threshold", color: isDark ? "#fb7185" : "#dc2626", dash: [6, 4] },
      { v: -70, label: "-70 mV Resting", color: isDark ? "#2dd4bf" : "#0d7377", dash: [4, 4] },
      { v: -80, label: "-80 mV Undershoot", color: isDark ? "#38bdf8" : "#0284c7", dash: [3, 5] },
    ];

    ctx.font = "600 12px " + getComputedStyle(document.body).fontFamily;
    refs.forEach(function (r) {
      const y = vToY(r.v);
      ctx.save();
      ctx.beginPath();
      ctx.setLineDash(r.dash);
      ctx.strokeStyle = r.color;
      ctx.lineWidth = r.v === -55 ? 1.8 : 1.2;
      ctx.moveTo(padL, y);
      ctx.lineTo(w - padR, y);
      ctx.stroke();
      ctx.restore();

      ctx.fillStyle = r.color;
      ctx.textAlign = "right";
      ctx.fillText(r.v > 0 ? "+" + r.v : String(r.v), padL - 10, y + 4);

      ctx.textAlign = "right";
      ctx.globalAlpha = 0.85;
      ctx.fillText(r.label, w - padR - 4, y - 5);
      ctx.globalAlpha = 1;
    });

    // Axes border
    ctx.strokeStyle = isDark ? "#334155" : "#cbd5e1";
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(padL, padT);
    ctx.lineTo(padL, padT + plotH);
    ctx.lineTo(w - padR, padT + plotH);
    ctx.stroke();

    // Legend strip at bottom
    ctx.textAlign = "left";
    ctx.fillStyle = isDark ? "#94a3b8" : "#64748b";
    ctx.fillText("Time (ms) \u2192   Red Band = Absolute Refractory Lock   |   Amber Band = Relative Refractory", padL, h - 10);

    // Live Membrane Voltage Trace
    ctx.beginPath();
    for (let i = 0; i < apSim.trace.length; i++) {
      const x = padL + i * stepX;
      const y = vToY(apSim.trace[i].v);
      if (i === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    }
    ctx.strokeStyle = isDark ? "#2dd4bf" : "#0d7377";
    ctx.lineWidth = 3.2;
    ctx.lineJoin = "round";
    ctx.stroke();

    // Glowing live probe dot at rightmost point
    const lastV = apSim.trace[apSim.trace.length - 1].v;
    const dotX = padL + plotW;
    const dotY = vToY(lastV);
    ctx.beginPath();
    ctx.arc(dotX, dotY, 7.5, 0, Math.PI * 2);
    ctx.fillStyle = lastV >= -55 ? "#f59e0b" : (isDark ? "#2dd4bf" : "#0d7377");
    ctx.fill();
    ctx.lineWidth = 2.5;
    ctx.strokeStyle = "#ffffff";
    ctx.stroke();
  }

  /* ------------------------------------------------------------------------
     VIEW 4: LAB 2 — CLICKABLE BRAIN ATLAS (ALL 14 REGIONS)
     ------------------------------------------------------------------------ */
  const BRAIN_REGIONS = [
    {
      id: "prefrontal-cortex",
      name: "Prefrontal Cortex",
      view: "lateral",
      viewBadge: "Outer Cortex (Frontal Lobe)",
      color: "#38bdf8",
      nickname: "\u201CThe CEO & Future Planner\u201D",
      job: "Handles executive functions: planning ahead, impulse control, working memory (your mental whiteboard), weighing pros and cons, and focusing on tough problems.",
      example: "Resisting the urge to open a game notification so you can finish your science project first \u2014 that's your prefrontal cortex steering the wheel.",
      damage: "People can still speak and remember facts, but struggle with long-term planning, impulse control, and reading social boundaries (like the famous 1848 Phineas Gage case!).",
      fact: "It is the very last brain region to finish myelinating and pruning \u2014 continuing to upgrade right into your mid-20s!",
      chapter: 7,
      clue: "Click the brain's 'CEO' right behind your forehead that handles planning, focus, and impulse control.",
    },
    {
      id: "motor-cortex",
      name: "Motor Cortex",
      view: "lateral",
      viewBadge: "Outer Cortex (Precentral Gyrus)",
      color: "#10b981",
      nickname: "\u201CThe Voluntary Movement Commander\u201D",
      job: "Sends exact electrical commands down the corticospinal tract to move individual muscles on the OPPOSITE side of your body.",
      example: "Typing a message, strumming a guitar, or flicking your wrist to shoot a basketball all start with firing patterns across your primary motor cortex (M1).",
      damage: "Causes weakness or paralysis in the specific body parts mapped to the damaged strip on the opposite side of the body.",
      fact: "Your hands, fingers, and lips take up HUGE real estate on the Motor Homunculus because they need super-fine control!",
      chapter: 5,
      clue: "Click the vertical cortical strip that sends voluntary movement commands to the opposite side of your body.",
    },
    {
      id: "somatosensory-cortex",
      name: "Somatosensory Cortex",
      view: "lateral",
      viewBadge: "Outer Cortex (Postcentral Gyrus)",
      color: "#f59e0b",
      nickname: "\u201CThe Body-Touch Map\u201D",
      job: "Receives touch, pressure, vibration, temperature, pain, and body-position (proprioception) signals from the opposite side of your body.",
      example: "Reaching into your backpack without looking and instantly telling a pencil apart from an eraser by fingertip texture alone.",
      damage: "Causes numbness or difficulty identifying objects by touch on the opposite side of the body, even when your eyes work normally.",
      fact: "Sits directly behind the Motor Cortex like next-door neighbors so touch feedback can guide movement in milliseconds!",
      chapter: 4,
      clue: "Click the vertical strip right behind the motor cortex that maps touch, temperature, and body position.",
    },
    {
      id: "parietal-lobe",
      name: "Parietal Lobe",
      view: "lateral",
      viewBadge: "Outer Cortex (Upper Back)",
      color: "#a78bfa",
      nickname: "\u201CThe 3D Space & Attention Navigator\u201D",
      job: "Integrates touch, vision, and body position to build a 3D map of where you and objects are in space; also helps with math and directing attention.",
      example: "Weaving through a crowded school hallway without bumping into lockers or catching a frisbee mid-run.",
      damage: "Damage to the right parietal lobe can cause 'hemispatial neglect' \u2014 where a person's brain stops noticing the entire left side of space even though their eyes work!",
      fact: "Works with the visual Dorsal ('Where/How') stream so your hand automatically opens to the right width as you reach for a cup.",
      chapter: 3,
      clue: "Click the upper-back lobe that builds your 3D map of space and integrates senses for navigation.",
    },
    {
      id: "occipital-lobe",
      name: "Occipital Lobe",
      view: "lateral",
      viewBadge: "Outer Cortex (Back of Head)",
      color: "#f472b6",
      nickname: "\u201CThe Visual Cinema Studio\u201D",
      job: "Houses Primary Visual Cortex (V1) and higher visual areas that decode edges, color, motion, and depth from electrical signals sent by your retinas.",
      example: "Spotting a friend waving across the cafeteria or seeing why an optical illusion tricks your brain's lighting assumptions.",
      damage: "Can cause 'cortical blindness' \u2014 loss of conscious vision even though the eyes themselves are completely healthy!",
      fact: "Even though your eyes are in the front of your face, signals travel all the way to the very back of your skull to be decoded!",
      chapter: 4,
      clue: "Click the lobe at the very back of your skull where Primary Visual Cortex (V1) decodes what you see.",
    },
    {
      id: "temporal-lobe",
      name: "Temporal Lobe",
      view: "lateral",
      viewBadge: "Outer Cortex (Side / Above Ears)",
      color: "#fb923c",
      nickname: "\u201CThe Sound, Language & Face Library\u201D",
      job: "Processes hearing (Primary Auditory Cortex), spoken language comprehension (Wernicke's area), recognizing faces/objects, and tucking deep memory structures inside.",
      example: "Instantly recognizing your favorite song after two notes AND understanding what your friend is saying over lunchtime chatter.",
      damage: "Can cause trouble understanding spoken language, or 'prosopagnosia' (face blindness \u2014 seeing faces clearly but unable to tell who they belong to).",
      fact: "The bottom surface of your temporal lobe has a specialized zone (the fusiform face area) super-tuned for recognizing human faces!",
      chapter: 4,
      clue: "Click the side lobe right above your ears that handles hearing, language comprehension, and face recognition.",
    },
    {
      id: "cerebellum",
      name: "Cerebellum",
      view: "lateral",
      viewBadge: "Hindbrain (Outer & Inner)",
      color: "#14b8a6",
      nickname: "\u201CThe Little Brain & Master Predictor\u201D",
      job: "Fine-tunes balance, posture, timing, and smooth movement by constantly predicting what SHOULD happen and instantly correcting tiny errors.",
      example: "Riding a bike effortlessly, playing fast piano chords in rhythm, and why you can't tickle yourself (it predicts your own touch!).",
      damage: "Doesn't cause paralysis, but makes movements jerky, wobbly, and poorly timed (called ataxia) \u2014 like reaching for a glass and overshooting it.",
      fact: "Even though it takes up only ~10% of your brain's volume, the cerebellum packs MORE THAN 50% of all neurons in your entire brain!",
      chapter: 5,
      clue: "Click the tucked 'little brain' at the lower back that packs MORE than 50% of all brain neurons for balance and timing!",
    },
    {
      id: "brainstem",
      name: "Brainstem (Midbrain, Pons & Medulla)",
      view: "sagittal",
      viewBadge: "Deep Survival Core (Outer & Inner)",
      color: "#64748b",
      nickname: "\u201CThe 24/7 Life-Support Autopilot\u201D",
      job: "Connects brain to spinal cord and runs vital reflexes automatically: Medulla controls breathing & heart rate, Pons bridges sleep & cerebellum, Midbrain orients eyes/ears and houses substantia nigra.",
      example: "You never have to remember to breathe while sleeping or keep your heart beating while reading this sentence \u2014 thank your brainstem!",
      damage: "Because it runs heartbeat, breathing, and consciousness (reticular formation), brainstem injuries are medically critical and life-threatening.",
      fact: "Right inside the brainstem's medulla, motor pathways cross over to the opposite side \u2014 which is why your left cortex controls your right hand!",
      chapter: 3,
      clue: "Click the life-support stalk (Midbrain, Pons & Medulla) that keeps your heart beating and lungs breathing automatically.",
    },
    {
      id: "thalamus",
      name: "Thalamus",
      view: "sagittal",
      viewBadge: "Deep Inner Brain (Diencephalon)",
      color: "#0ea5e9",
      nickname: "\u201CGrand Central Station (Except Smell!)\u201D",
      job: "Acts as the brain's intelligent sensory router and filter \u2014 sorting vision, hearing, touch, and taste signals and routing them to the right cortex zones.",
      example: "Tuning out the hum of an air conditioner while locking onto a teacher's voice uses thalamic filtering.",
      damage: "Disrupts sensory routing, attention, and sleep-wake rhythms because signals struggle to reach the cerebral cortex cleanly.",
      fact: "Every major sense passes through the thalamus EXCEPT SMELL, which takes an express route straight from the olfactory bulb to emotion & memory centers!",
      chapter: 3,
      clue: "Click the egg-shaped 'Grand Central Station' deep in the center that routes every sense EXCEPT smell.",
    },
    {
      id: "hypothalamus",
      name: "Hypothalamus",
      view: "sagittal",
      viewBadge: "Deep Inner Brain (Below Thalamus)",
      color: "#f97316",
      nickname: "\u201CThe Homeostasis Thermostat & Clock\u201D",
      job: "Keeps your body in balance (homeostasis): hunger, thirst, body temperature, circadian sleep clock (SCN), and commanding the pituitary gland's hormones.",
      example: "Making you shiver when you step into freezing air, crave water after gym class, or feel sleepy at night via melatonin timing.",
      damage: "Throws off body temperature regulation, appetite cues, hormone cycles, and day-night sleep timing.",
      fact: "It's roughly the size of an almond, yet controls your body's master hormone switchboard and internal 24-hour clock!",
      chapter: 7,
      clue: "Click the tiny homeostasis control hub right below the thalamus that manages temperature, hunger, hormones, and your circadian clock.",
    },
    {
      id: "hippocampus",
      name: "Hippocampus",
      view: "sagittal",
      viewBadge: "Deep Inner Brain (Limbic System)",
      color: "#22c55e",
      nickname: "\u201CThe Memory Librarian & GPS\u201D",
      job: "Indexes and consolidates new explicit memories (facts & life events) and builds mental spatial maps, gradually transferring long-term memories to the cortex during sleep.",
      example: "Remembering what you learned in history class today AND picturing the walking route from your house to a friend's place.",
      damage: "Prevents forming NEW explicit memories while leaving old childhood memories and motor skills intact (the famous story of Patient H.M.!).",
      fact: "Named after the Greek word for 'seahorse' because of its graceful curved shape \u2014 and it's one of the very few adult brain zones where new neurons can still grow!",
      chapter: 6,
      clue: "Click the seahorse-curved 'Memory Librarian' that indexes new facts and events before consolidating them during sleep.",
    },
    {
      id: "amygdala",
      name: "Amygdala",
      view: "sagittal",
      viewBadge: "Deep Inner Brain (Limbic System)",
      color: "#ef4444",
      nickname: "\u201CThe Rapid Smoke Detector & Salience Alarm\u201D",
      job: "Scans for emotional importance (especially threat, surprise, and social cues), triggers fast fight-or-flight responses, and tags emotional memories so they stick.",
      example: "Jumping instantly when you spot a snake-shaped stick on a trail \u2014 a split second before your prefrontal cortex calmly says, 'Relax, it's just wood!'",
      damage: "People lose normal fear-conditioning responses and have trouble spotting fearful or urgent facial expressions in others.",
      fact: "It sits right at the tip of the hippocampus so emotionally intense moments get stamped into memory extra strongly!",
      chapter: 7,
      clue: "Click the almond-shaped 'Smoke Detector' right at the tip of the hippocampus that flags threats and emotional salience.",
    },
    {
      id: "basal-ganglia",
      name: "Basal Ganglia",
      view: "sagittal",
      viewBadge: "Deep Inner Brain (Subcortical)",
      color: "#6366f1",
      nickname: "\u201CThe Action Gatekeeper & Habit Builder\u201D",
      job: "Uses 'Go' (direct) and 'No-Go' (indirect) circuits tuned by dopamine to launch the ONE movement you want while suppressing competing twitches \u2014 and automates practiced habits!",
      example: "Tying your shoes or executing a practiced video-game combo smoothly without having to consciously think through every tiny finger step.",
      damage: "When dopamine input from the substantia nigra drops (as in Parkinson's disease), starting smooth movements becomes much harder and tremors can appear.",
      fact: "Once you repeat a skill enough, your brain shifts control from the effortful prefrontal cortex into the super-efficient basal ganglia!",
      chapter: 5,
      clue: "Click the deep 'Action Gatekeeper' that uses Go/No-Go circuits and dopamine to start smooth movements and build habits.",
    },
    {
      id: "corpus-callosum",
      name: "Corpus Callosum",
      view: "sagittal",
      viewBadge: "Deep White-Matter Superhighway",
      color: "#eab308",
      nickname: "\u201CThe 200-Million-Lane Brain Bridge\u201D",
      job: "A thick arched bundle of ~200 million myelinated axons connecting your left and right cerebral hemispheres so both halves share information continuously.",
      example: "Reading a funny comic (language + visual-spatial humor) and laughing seamlessly because both hemispheres stay synced every millisecond.",
      damage: "In rare 'split-brain' surgeries (done to stop severe epilepsy), the two hemispheres can no longer share sensory info directly \u2014 revealing fascinating clues about brain lateralization!",
      fact: "Busting a famous myth: you are NOT strictly 'left-brained' or 'right-brained' \u2014 your corpus callosum keeps both sides working together as one team!",
      chapter: 3,
      clue: "Click the thick arched white-matter bridge (~200 million axons) connecting the left and right hemispheres!",
    },
  ];

  const atlasState = {
    view: "lateral", // lateral | sagittal
    selectedId: "prefrontal-cortex",
    challengeActive: false,
    challengeTarget: null,
    challengeCorrect: 0,
    challengeAttempts: 0,
  };

  function getRegionById(id) {
    return BRAIN_REGIONS.find(function (r) { return r.id === id; }) || BRAIN_REGIONS[0];
  }

  function setAtlasView(viewMode) {
    atlasState.view = viewMode;
    $("brainSvgLateral").classList.toggle("hidden", viewMode !== "lateral");
    $("brainSvgSagittal").classList.toggle("hidden", viewMode !== "sagittal");
    $("atlasViewLateralBtn").classList.toggle("active", viewMode === "lateral");
    $("atlasViewSagittalBtn").classList.toggle("active", viewMode === "sagittal");
    $("atlasViewHintText").textContent =
      viewMode === "lateral"
        ? "Outer Lateral View \u2022 Left = Front (Forehead), Right = Back of Head"
        : "Inner Mid-Sagittal Cross-Section \u2022 Sliced down the center to reveal deep brain hubs";
    highlightAtlasRegion(atlasState.selectedId);
  }

  function highlightAtlasRegion(regionId) {
    document.querySelectorAll(".brain-region").forEach(function (el) {
      el.classList.toggle("active", el.getAttribute("data-region") === regionId);
    });
    document.querySelectorAll(".region-chip").forEach(function (ch) {
      ch.classList.toggle("active", ch.getAttribute("data-region") === regionId);
    });
  }

  function selectAtlasRegion(regionId, allowAutoSwitch) {
    const reg = getRegionById(regionId);
    if (!reg) return;

    // If Challenge Mode is active, evaluate answer!
    if (atlasState.challengeActive && atlasState.challengeTarget) {
      atlasState.challengeAttempts++;
      const isRight = reg.id === atlasState.challengeTarget.id;
      if (isRight) {
        atlasState.challengeCorrect++;
        $("atlasChallengeFeedback").textContent = "\u2713 Nailed it! That's the " + reg.name + "!";
        $("atlasChallengeFeedback").style.color = "var(--emerald)";
        setTimeout(function () {
          if (atlasState.challengeActive) pickNextAtlasChallenge();
        }, 1250);
      } else {
        $("atlasChallengeFeedback").textContent =
          "Not quite \u2014 you clicked " + reg.name + ". Try again!";
        $("atlasChallengeFeedback").style.color = "var(--coral)";
      }
      $("atlasChallengeScore").textContent =
        "Score: " + atlasState.challengeCorrect + " / " + atlasState.challengeAttempts;
    }

    atlasState.selectedId = reg.id;

    // Check if region exists in currently shown SVG; if not and allowAutoSwitch, switch views!
    if (allowAutoSwitch) {
      const currentSvg = atlasState.view === "lateral" ? $("brainSvgLateral") : $("brainSvgSagittal");
      if (!currentSvg.querySelector('[data-region="' + reg.id + '"]')) {
        setAtlasView(reg.view);
      }
    }

    highlightAtlasRegion(reg.id);
    $("atlasRegionBadge").textContent = reg.viewBadge;
    $("atlasRegionName").textContent = reg.name;
    $("atlasRegionNickname").textContent = reg.nickname;
    $("atlasRegionJob").textContent = reg.job;
    $("atlasRegionExample").textContent = reg.example;
    $("atlasRegionDamage").textContent = reg.damage;
    $("atlasRegionFact").textContent = reg.fact;
    $("atlasJumpChapterBtn").textContent = "Jump to Part " + reg.chapter + " \u2192";
    $("atlasJumpChapterBtn").setAttribute("data-part", String(reg.chapter));
  }

  function pickNextAtlasChallenge() {
    const pool = BRAIN_REGIONS.filter(function (r) {
      return !atlasState.challengeTarget || r.id !== atlasState.challengeTarget.id;
    });
    const next = pool[Math.floor(Math.random() * pool.length)];
    atlasState.challengeTarget = next;
    // Automatically show a view that actually contains the target region!
    const currentSvg = atlasState.view === "lateral" ? $("brainSvgLateral") : $("brainSvgSagittal");
    if (!currentSvg.querySelector('[data-region="' + next.id + '"]')) {
      setAtlasView(next.view);
    }
    $("atlasChallengePrompt").textContent = next.clue;
    $("atlasChallengeFeedback").textContent = "Click the matching region on the brain diagram!";
    $("atlasChallengeFeedback").style.color = "var(--text-muted)";
  }

  function initBrainAtlas() {
    const chipsWrap = $("atlasRegionChips");
    chipsWrap.innerHTML = "";
    BRAIN_REGIONS.forEach(function (reg) {
      const chip = document.createElement("button");
      chip.type = "button";
      chip.className = "region-chip";
      chip.setAttribute("data-region", reg.id);
      chip.innerHTML =
        '<span class="region-swatch" style="background:' + reg.color + '"></span>' +
        "<span>" + escapeHtml(reg.name) + "</span>";
      chip.addEventListener("click", function () {
        selectAtlasRegion(reg.id, true);
      });
      chipsWrap.appendChild(chip);
    });

    document.querySelectorAll(".brain-region").forEach(function (el) {
      const rid = el.getAttribute("data-region");
      el.addEventListener("click", function () {
        selectAtlasRegion(rid, false);
      });
      el.addEventListener("keydown", function (ev) {
        if (ev.key === "Enter" || ev.key === " ") {
          ev.preventDefault();
          selectAtlasRegion(rid, false);
        }
      });
    });

    selectAtlasRegion("prefrontal-cortex", false);
  }

  /* ------------------------------------------------------------------------
     VIEW 5: LAB 3 — SYNAPSE & NEUROTRANSMITTER MIXER
     ------------------------------------------------------------------------ */
  const NT_SPECS = {
    glutamate: {
      name: "Glutamate",
      type: "Excitatory (EPSP)",
      delta: 6.0,
      color: "#10b981",
      shape: "triangle",
      dockSlot: 0,
      title: "Glutamate Released \u2014 Main Gas Pedal (+EPSP)",
      desc: "Glutamate unlocks ionotropic AMPA/NMDA receptors so positive Na+ ions rush into the receiving dendrite, pushing voltage closer to -55 mV!",
    },
    gaba: {
      name: "GABA",
      type: "Inhibitory (IPSP)",
      delta: -6.0,
      color: "#ef4444",
      shape: "square",
      dockSlot: 1,
      title: "GABA Released \u2014 Main Brake Pedal (-IPSP)",
      desc: "GABA opens negative Cl- ion channels! Negatively charged chloride ions flow in, making the neuron MORE negative and harder to fire.",
    },
    dopamine: {
      name: "Dopamine",
      type: "Neuromodulator (Gain Boost)",
      delta: 2.0,
      color: "#f59e0b",
      shape: "diamond",
      dockSlot: 2,
      title: "Dopamine Released \u2014 Motivation & Gain Modulator",
      desc: "Dopamine binds metabotropic GPCR receptors, triggering an internal cascade that boosts sensitivity to excitatory signals (1.45x gain!) \u2014 it encodes motivation, learning, and reward prediction, not just 'pleasure'!",
    },
    serotonin: {
      name: "Serotonin",
      type: "Neuromodulator (Stabilizer)",
      delta: -1.0,
      color: "#8b5cf6",
      shape: "hex",
      dockSlot: 3,
      title: "Serotonin Released \u2014 Mood & Steady Regulator",
      desc: "Serotonin binds metabotropic receptors to gently stabilize postsynaptic firing, dialing excess gain back down toward calm baseline balance.",
    },
    ach: {
      name: "Acetylcholine (ACh)",
      type: "Excitatory (Attention & Muscles)",
      delta: 5.0,
      color: "#0ea5e9",
      shape: "circle",
      dockSlot: 4,
      title: "Acetylcholine (ACh) Released \u2014 Fast Excitatory Signal",
      desc: "ACh opens fast nicotinic ion channels (+EPSP). It's the exact chemical that fires your muscles at neuromuscular junctions and sharpens brain attention!",
    },
  };

  const synSim = {
    rafId: null,
    lastTs: 0,
    voltage: -70,
    gain: 1.0,
    gainTimer: 0,
    epspCount: 0,
    ipspCount: 0,
    fireCount: 0,
    caFlash: 0,
    fireFlash: 0,
    reuptakeFlash: 0,
    particles: [],
    receptorGlow: [0, 0, 0, 0, 0],
    demoTimeouts: [],
  };

  const SYN_DOCK_XS = [148, 264, 380, 496, 612];

  function releaseNeurotransmitter(key) {
    const spec = NT_SPECS[key];
    if (!spec) return;

    synSim.caFlash = 1.0;
    const dockX = SYN_DOCK_XS[spec.dockSlot];

    // Spawn 6 animated molecules drifting from presynaptic vesicles to matching lock-and-key receptor
    for (let i = 0; i < 6; i++) {
      synSim.particles.push({
        key: key,
        x: dockX + (Math.random() - 0.5) * 76,
        y: 126 + Math.random() * 14,
        vx: (dockX - (dockX + (Math.random() - 0.5) * 40)) * 0.6 + (Math.random() - 0.5) * 32,
        vy: 68 + Math.random() * 44,
        targetX: dockX + (Math.random() - 0.5) * 26,
        state: "cleft", // cleft | bound | reuptake
        life: 0,
        boundTime: 0,
        applied: false,
      });
    }

    $("synExplainTitle").textContent = spec.title;
    $("synExplainText").textContent = spec.desc;
  }

  function applySynapticEffect(key) {
    const spec = NT_SPECS[key];
    if (!spec) return;
    synSim.receptorGlow[spec.dockSlot] = 1.0;

    if (key === "dopamine") {
      synSim.gain = 1.45;
      synSim.gainTimer = 7.0;
      synSim.voltage = Math.min(-45, synSim.voltage + spec.delta);
    } else if (key === "serotonin") {
      synSim.gain = 0.9;
      synSim.gainTimer = 5.0;
      synSim.voltage = Math.max(-85, synSim.voltage + spec.delta);
    } else if (spec.delta > 0) {
      synSim.epspCount++;
      synSim.voltage = Math.min(-45, synSim.voltage + spec.delta * synSim.gain);
    } else {
      synSim.ipspCount++;
      synSim.voltage = Math.max(-85, synSim.voltage + spec.delta);
    }

    // Check firing threshold (-55 mV)!
    if (synSim.voltage >= -55 && synSim.fireFlash <= 0.15) {
      synSim.fireCount++;
      synSim.fireFlash = 1.25;
      $("synStatusBanner").textContent =
        "\u26A1 THRESHOLD CROSSED (-55 mV)! Postsynaptic neuron FIRED an Action Potential!";
      $("synStatusBanner").classList.add("fired");
      $("synExplainTitle").textContent = "BOOM \u2014 Postsynaptic Neuron Fired!";
      $("synExplainText").textContent =
        "Excitatory votes (EPSPs) outvoted inhibitory brakes (IPSPs) and pushed the membrane past -55 mV! Now the signal blasts down the next axon, and this synapse resets via reuptake.";
    }
    updateSynUI();
  }

  function triggerReuptake() {
    synSim.reuptakeFlash = 1.0;
    synSim.particles.forEach(function (p) {
      p.state = "reuptake";
    });
    $("synExplainTitle").textContent = "Reuptake Cleanup Activated!";
    $("synExplainText").textContent =
      "Transporter pumps on the presynaptic terminal vacuum neurotransmitters back up out of the cleft so the synapse clears cleanly in milliseconds.";
  }

  function resetSynapseLab() {
    synSim.demoTimeouts.forEach(clearTimeout);
    synSim.demoTimeouts = [];
    synSim.voltage = -70;
    synSim.gain = 1.0;
    synSim.gainTimer = 0;
    synSim.epspCount = 0;
    synSim.ipspCount = 0;
    synSim.fireCount = 0;
    synSim.fireFlash = 0;
    synSim.particles = [];
    $("synStatusBanner").textContent =
      "Listening at rest (-70 mV). Release Glutamate or ACh to build an EPSP!";
    $("synStatusBanner").classList.remove("fired");
    $("synExplainTitle").textContent = "Synaptic Cleft Ready";
    $("synExplainText").textContent =
      "Click any neurotransmitter below the synapse. Watch vesicles fuse at the axon terminal, molecules drift across the tiny gap, and keys fit ONLY their matching lock-and-key receptors!";
    updateSynUI();
    drawSynCanvas();
  }

  function updateSynUI() {
    $("synVoltageValue").textContent = synSim.voltage.toFixed(1) + " mV";
    const pct = Math.max(0, Math.min(100, ((synSim.voltage - -85) / (-45 - -85)) * 100));
    const fill = $("synMeterFill");
    fill.style.width = pct.toFixed(1) + "%";
    fill.classList.toggle("firing", synSim.voltage >= -55 || synSim.fireFlash > 0.2);
    fill.classList.toggle("inhibited", synSim.voltage < -72);

    $("synEpspCount").textContent = String(synSim.epspCount);
    $("synIpspCount").textContent = String(synSim.ipspCount);
    $("synFireCount").textContent = String(synSim.fireCount);
    $("synGainBadge").textContent =
      "Receptor Sensitivity: " + synSim.gain.toFixed(2) + "\u00D7" +
      (synSim.gain > 1.05 ? " (Dopamine Boost)" : synSim.gain < 0.96 ? " (Serotonin Calm)" : "");
  }

  function stepSynSim(dtSec) {
    const dt = Math.min(0.05, dtSec);

    if (synSim.caFlash > 0) synSim.caFlash = Math.max(0, synSim.caFlash - dt * 1.8);
    if (synSim.reuptakeFlash > 0) synSim.reuptakeFlash = Math.max(0, synSim.reuptakeFlash - dt * 1.3);

    for (let s = 0; s < 5; s++) {
      if (synSim.receptorGlow[s] > 0) synSim.receptorGlow[s] = Math.max(0, synSim.receptorGlow[s] - dt * 1.6);
    }

    if (synSim.gainTimer > 0) {
      synSim.gainTimer -= dt;
      if (synSim.gainTimer <= 0) {
        synSim.gain = 1.0;
        synSim.gainTimer = 0;
      }
    }

    if (synSim.fireFlash > 0) {
      synSim.fireFlash = Math.max(0, synSim.fireFlash - dt);
      if (synSim.fireFlash < 0.6 && synSim.voltage > -74) {
        // Post-spike refractory dip toward -76 mV
        synSim.voltage += (-76 - synSim.voltage) * dt * 4.5;
      }
      if (synSim.fireFlash === 0) {
        $("synStatusBanner").textContent = "Neuron reset after firing \u2014 ready for the next wave of signals!";
        $("synStatusBanner").classList.remove("fired");
      }
    } else {
      // Passive leak back toward -70 mV (demonstrates temporal summation!)
      synSim.voltage += (-70 - synSim.voltage) * dt * 0.55;
      if (Math.abs(synSim.voltage - -70) < 0.05) synSim.voltage = -70;
    }

    // Move particles
    for (let i = synSim.particles.length - 1; i >= 0; i--) {
      const p = synSim.particles[i];
      p.life += dt;
      if (p.state === "cleft") {
        p.x += (p.targetX - p.x) * dt * 2.1 + p.vx * dt * 0.25;
        p.y += p.vy * dt;
        if (p.y >= 246) {
          p.y = 246;
          p.state = "bound";
          p.boundTime = 0;
          // Apply effect once per burst wave (first molecule of burst applies full packet effect)
          if (!p.applied) {
            p.applied = true;
            // Distribute burst cleanly: each molecule contributes 1/6th? Better: first 1 applies full click!
            // Keep smooth: only 1 of 6 carries packet trigger so 1 click = exact advertised +6/-6 mV!
          }
        }
      } else if (p.state === "bound") {
        p.boundTime += dt;
        if (p.boundTime > 1.25) {
          p.state = "reuptake";
        }
      } else if (p.state === "reuptake") {
        // Vacuum up toward presynaptic reuptake pumps (left/right rims)
        const pumpX = p.x < 380 ? 112 : 648;
        p.x += (pumpX - p.x) * dt * 3.2;
        p.y += (120 - p.y) * dt * 3.6;
        if (p.y < 130 || p.life > 6) {
          synSim.particles.splice(i, 1);
        }
      }
    }

    updateSynUI();
    drawSynCanvas();
  }

  // Trigger packet vote cleanly when molecules arrive at receptors
  function releaseNeurotransmitterWithImpact(key) {
    releaseNeurotransmitter(key);
    const tid = setTimeout(function () {
      if (currentView === "lab3") {
        applySynapticEffect(key);
      }
    }, 360);
    synSim.demoTimeouts.push(tid);
  }

  function drawParticleShape(ctx, shape, x, y, r, color) {
    ctx.fillStyle = color;
    ctx.strokeStyle = "#ffffff";
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    if (shape === "triangle") {
      ctx.moveTo(x, y - r);
      ctx.lineTo(x + r, y + r * 0.85);
      ctx.lineTo(x - r, y + r * 0.85);
      ctx.closePath();
    } else if (shape === "square") {
      ctx.rect(x - r * 0.85, y - r * 0.85, r * 1.7, r * 1.7);
    } else if (shape === "diamond") {
      ctx.moveTo(x, y - r * 1.1);
      ctx.lineTo(x + r, y);
      ctx.lineTo(x, y + r * 1.1);
      ctx.lineTo(x - r, y);
      ctx.closePath();
    } else if (shape === "hex") {
      for (let a = 0; a < 6; a++) {
        const ang = (Math.PI / 3) * a - Math.PI / 6;
        const px = x + Math.cos(ang) * r;
        const py = y + Math.sin(ang) * r;
        if (a === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      }
      ctx.closePath();
    } else {
      ctx.arc(x, y, r * 0.9, 0, Math.PI * 2);
    }
    ctx.fill();
    ctx.stroke();
  }

  function drawSynCanvas() {
    const canvas = $("synCanvas");
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    const w = canvas.width;
    const h = canvas.height;
    const isDark = state.theme === "dark";

    ctx.clearRect(0, 0, w, h);

    // Synaptic cleft background
    ctx.fillStyle = isDark ? "#0f1a2e" : "#f5f4ee";
    ctx.fillRect(0, 0, w, h);

    // Top: Presynaptic Axon Terminal bulb
    ctx.save();
    ctx.beginPath();
    ctx.moveTo(190, 0);
    ctx.lineTo(570, 0);
    ctx.quadraticCurveTo(680, 12, 680, 96);
    ctx.quadraticCurveTo(680, 134, 620, 136);
    ctx.lineTo(140, 136);
    ctx.quadraticCurveTo(80, 134, 80, 96);
    ctx.quadraticCurveTo(80, 12, 190, 0);
    ctx.closePath();
    ctx.fillStyle = isDark ? "#1e2e47" : "#e3f2f2";
    ctx.fill();
    ctx.lineWidth = 3;
    ctx.strokeStyle = synSim.caFlash > 0.2 ? "#f59e0b" : (isDark ? "#2dd4bf" : "#0d7377");
    ctx.stroke();
    ctx.restore();

    // Presynaptic label & Ca2+ indicator
    ctx.font = "700 13px " + getComputedStyle(document.body).fontFamily;
    ctx.fillStyle = isDark ? "#e2e8f0" : "#1e293b";
    ctx.textAlign = "center";
    ctx.fillText("PRESYNAPTIC AXON TERMINAL (Sender)", w / 2, 28);

    if (synSim.caFlash > 0.1) {
      ctx.fillStyle = "#f59e0b";
      ctx.font = "700 12px " + getComputedStyle(document.body).fontFamily;
      ctx.fillText("Ca2+ Channels Open \u2192 Vesicles Fuse (Exocytosis)!", w / 2, 50);
    }

    // Stored synaptic vesicles inside presynaptic terminal
    const ntKeys = ["glutamate", "gaba", "dopamine", "serotonin", "ach"];
    ntKeys.forEach(function (k, idx) {
      const cx = SYN_DOCK_XS[idx];
      const cy = 92;
      ctx.beginPath();
      ctx.arc(cx, cy, 22, 0, Math.PI * 2);
      ctx.fillStyle = isDark ? "rgba(255,255,255,0.06)" : "rgba(255,255,255,0.75)";
      ctx.fill();
      ctx.strokeStyle = NT_SPECS[k].color;
      ctx.lineWidth = 2;
      ctx.stroke();
      drawParticleShape(ctx, NT_SPECS[k].shape, cx - 7, cy - 4, 5, NT_SPECS[k].color);
      drawParticleShape(ctx, NT_SPECS[k].shape, cx + 7, cy + 5, 5, NT_SPECS[k].color);
    });

    // Reuptake Transporter Pumps on left & right rims
    [106, 654].forEach(function (px) {
      ctx.fillStyle = synSim.reuptakeFlash > 0.15 ? "#f59e0b" : (isDark ? "#475569" : "#94a3b8");
      ctx.fillRect(px - 14, 124, 28, 16);
      ctx.fillStyle = "#ffffff";
      ctx.font = "700 10px " + getComputedStyle(document.body).fontFamily;
      ctx.fillText("PUMP", px, 136);
    });

    // Cleft watermark
    ctx.fillStyle = isDark ? "rgba(148,163,184,0.45)" : "rgba(100,116,139,0.5)";
    ctx.font = "600 12px " + getComputedStyle(document.body).fontFamily;
    ctx.fillText("SYNAPTIC CLEFT (~20\u201340 nanometers)", w / 2, 196);

    // Bottom: Postsynaptic Dendrite & Receiving Membrane
    ctx.save();
    ctx.beginPath();
    ctx.moveTo(68, 264);
    ctx.lineTo(692, 264);
    ctx.quadraticCurveTo(720, 264, 720, 310);
    ctx.lineTo(720, 400);
    ctx.lineTo(40, 400);
    ctx.lineTo(40, 310);
    ctx.quadraticCurveTo(40, 264, 68, 264);
    ctx.closePath();

    if (synSim.fireFlash > 0.25) {
      ctx.fillStyle = isDark ? "rgba(251, 191, 36, 0.28)" : "#fef3c7";
      ctx.strokeStyle = "#f59e0b";
    } else if (synSim.voltage < -73) {
      ctx.fillStyle = isDark ? "rgba(99, 102, 241, 0.2)" : "#e0e7ff";
      ctx.strokeStyle = "#6366f1";
    } else {
      ctx.fillStyle = isDark ? "#1e293b" : "#ffffff";
      ctx.strokeStyle = isDark ? "#475569" : "#cbd5e1";
    }
    ctx.fill();
    ctx.lineWidth = 3;
    ctx.stroke();
    ctx.restore();

    // Lock-and-Key Receptors along postsynaptic membrane
    const shortNames = ["Glu (Na+)", "GABA (Cl-)", "DA (GPCR)", "5-HT (GPCR)", "ACh (Na+)"];
    ntKeys.forEach(function (k, idx) {
      const rx = SYN_DOCK_XS[idx];
      const ry = 264;
      const spec = NT_SPECS[k];
      const glow = synSim.receptorGlow[idx];

      // Receptor U-cup dock
      ctx.save();
      ctx.beginPath();
      ctx.moveTo(rx - 22, ry + 14);
      ctx.lineTo(rx - 22, ry - 12);
      ctx.lineTo(rx - 10, ry - 12);
      ctx.lineTo(rx - 10, ry);
      ctx.lineTo(rx + 10, ry);
      ctx.lineTo(rx + 10, ry - 12);
      ctx.lineTo(rx + 22, ry - 12);
      ctx.lineTo(rx + 22, ry + 14);
      ctx.closePath();
      ctx.fillStyle = glow > 0.1 ? spec.color : (isDark ? "#334155" : "#e2e8f0");
      ctx.fill();
      ctx.strokeStyle = spec.color;
      ctx.lineWidth = 2.2;
      ctx.stroke();
      ctx.restore();

      ctx.fillStyle = isDark ? "#cbd5e1" : "#334155";
      ctx.font = "600 11px " + getComputedStyle(document.body).fontFamily;
      ctx.fillText(shortNames[idx], rx, ry + 32);

      // Ion influx sparkle below open receptor
      if (glow > 0.15 && (k === "glutamate" || k === "ach" || k === "gaba")) {
        ctx.fillStyle = spec.color;
        ctx.font = "700 12px " + getComputedStyle(document.body).fontFamily;
        ctx.fillText(k === "gaba" ? "Cl- IN \u2193" : "Na+ IN \u2193", rx, ry + 52);
      }
    });

    // Postsynaptic status text inside dendrite
    ctx.font = "700 14px " + getComputedStyle(document.body).fontFamily;
    ctx.fillStyle = synSim.fireFlash > 0.25 ? "#d97706" : (isDark ? "#e2e8f0" : "#1e293b");
    ctx.fillText(
      synSim.fireFlash > 0.25
        ? "\u26A1 ACTION POTENTIAL FIRING DOWN POSTSYNAPTIC AXON! \u26A1"
        : "POSTSYNAPTIC NEURON (Receiver) \u2022 Membrane: " + synSim.voltage.toFixed(1) + " mV",
      w / 2,
      362
    );

    // Draw moving neurotransmitter particles on top
    synSim.particles.forEach(function (p) {
      const spec = NT_SPECS[p.key];
      drawParticleShape(ctx, spec.shape, p.x, p.y, 7, spec.color);
    });
  }

  /* ------------------------------------------------------------------------
     ANIMATION LOOP ORCHESTRATOR (ONLY RUNS ACTIVE LAB)
     ------------------------------------------------------------------------ */
  function syncLabLoops() {
    // Lab 1 loop
    if (currentView === "lab1") {
      if (!apSim.rafId) {
        apSim.lastTs = performance.now();
        const tickAp = function (ts) {
          if (currentView !== "lab1") {
            apSim.rafId = null;
            return;
          }
          const dt = (ts - apSim.lastTs) / 1000;
          apSim.lastTs = ts;
          stepApSim(dt);
          apSim.rafId = requestAnimationFrame(tickAp);
        };
        apSim.rafId = requestAnimationFrame(tickAp);
      }
    } else if (apSim.rafId) {
      cancelAnimationFrame(apSim.rafId);
      apSim.rafId = null;
    }

    // Lab 3 loop
    if (currentView === "lab3") {
      if (!synSim.rafId) {
        synSim.lastTs = performance.now();
        const tickSyn = function (ts) {
          if (currentView !== "lab3") {
            synSim.rafId = null;
            return;
          }
          const dt = (ts - synSim.lastTs) / 1000;
          synSim.lastTs = ts;
          stepSynSim(dt);
          synSim.rafId = requestAnimationFrame(tickSyn);
        };
        synSim.rafId = requestAnimationFrame(tickSyn);
      }
    } else if (synSim.rafId) {
      cancelAnimationFrame(synSim.rafId);
      synSim.rafId = null;
    }
  }

  /* ------------------------------------------------------------------------
     VIEW 6: LAB 4 — FLASHCARDS, MASTERY QUIZ & SEARCHABLE GLOSSARY
     ------------------------------------------------------------------------ */
  function switchLab4Tab(tabName) {
    currentLab4Tab = tabName;
    const tabs = {
      flashcards: [$("lab4TabFlashcards"), $("lab4PanelFlashcards")],
      quiz: [$("lab4TabQuiz"), $("lab4PanelQuiz")],
      glossary: [$("lab4TabGlossary"), $("lab4PanelGlossary")],
    };
    Object.keys(tabs).forEach(function (k) {
      tabs[k][0].classList.toggle("active", k === tabName);
      tabs[k][1].classList.toggle("active", k === tabName);
    });
  }

  // --- FLASHCARDS ---
  const fcState = {
    deck: [],
    index: 0,
    flipped: false,
  };

  function rebuildFlashcardDeck(keepIndex) {
    const all = (DATA.quizzes && DATA.quizzes.flashcards) || [];
    const partFilter = $("fcPartFilter").value;
    const statusFilter = $("fcStatusFilter").value;

    fcState.deck = all.filter(function (card) {
      if (partFilter !== "all" && String(card.part) !== partFilter) return false;
      const st = state.flashcardStatus[card.term] || "review";
      if (statusFilter === "mastered" && st !== "mastered") return false;
      if (statusFilter === "review" && st === "mastered") return false;
      return true;
    });

    if (!keepIndex || fcState.index >= fcState.deck.length) {
      fcState.index = 0;
    }
    fcState.flipped = false;
    renderFlashcard();
  }

  function renderFlashcard() {
    const cardEl = $("fcCard");
    cardEl.classList.toggle("flipped", fcState.flipped);

    const all = (DATA.quizzes && DATA.quizzes.flashcards) || [];
    const totalMastered = all.filter(function (c) {
      return state.flashcardStatus[c.term] === "mastered";
    }).length;
    const pct = all.length ? Math.round((totalMastered / all.length) * 100) : 0;
    $("fcProgressBar").style.width = pct + "%";

    if (!fcState.deck.length) {
      $("fcProgressText").textContent = "0 matching cards \u2022 " + totalMastered + " / " + all.length + " Got It";
      $("fcFrontPart").textContent = "All Clear!";
      $("fcFrontCat").textContent = "Filter Empty";
      $("fcFrontTerm").textContent = "No cards match this filter!";
      $("fcBackSimple").textContent = "Try switching 'Show' back to 'All Cards' or choosing another Part.";
      $("fcBackDetail").textContent = "Great job clearing your review queue!";
      $("fcCardStatusBadge").textContent = "\u2014";
      return;
    }

    const card = fcState.deck[fcState.index];
    const st = state.flashcardStatus[card.term];

    $("fcProgressText").textContent =
      "Card " + (fcState.index + 1) + " of " + fcState.deck.length +
      " \u2022 " + totalMastered + " / " + all.length + " Got It";

    $("fcFrontPart").textContent = "Part " + card.part;
    $("fcFrontCat").textContent = card.category || "Neuroscience";
    $("fcFrontTerm").textContent = card.term;
    $("fcBackPart").textContent = "Part " + card.part + " \u2022 " + card.term;
    $("fcBackSimple").textContent = card.simple;
    $("fcBackDetail").textContent = card.detail;

    const statusBadge = $("fcCardStatusBadge");
    if (st === "mastered") {
      statusBadge.textContent = "\u2713 Got It!";
      statusBadge.className = "status-chip chip-emerald";
    } else if (st === "review") {
      statusBadge.textContent = "Marked for Review";
      statusBadge.className = "status-chip chip-amber";
    } else {
      statusBadge.textContent = "Unreviewed";
      statusBadge.className = "status-chip";
    }
  }

  // --- MASTERY QUIZ ARENA ---
  const quizState = {
    mode: "challenge12",
    questions: [],
    index: 0,
    score: 0,
    answered: false,
    partStats: {}, // { part: { right, total } }
  };

  function shuffleArray(arr) {
    const copy = arr.slice();
    for (let i = copy.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      const tmp = copy[i];
      copy[i] = copy[j];
      copy[j] = tmp;
    }
    return copy;
  }

  function startArenaQuiz() {
    const mode = $("quizModeSelect").value;
    quizState.mode = mode;
    const allChapters = (DATA.quizzes && DATA.quizzes.chapters) || [];
    let pool = [];

    if (mode.startsWith("part:")) {
      const pNum = Number(mode.split(":")[1]);
      const ch = allChapters.find(function (c) { return c.part === pNum; });
      if (ch && ch.questions) {
        pool = ch.questions.map(function (q) {
          return Object.assign({ part: ch.part }, q);
        });
      }
    } else {
      allChapters.forEach(function (ch) {
        (ch.questions || []).forEach(function (q) {
          pool.push(Object.assign({ part: ch.part }, q));
        });
      });
      pool = shuffleArray(pool);
      if (mode === "challenge12" && pool.length > 12) {
        pool = pool.slice(0, 12);
      }
    }

    quizState.questions = pool;
    quizState.index = 0;
    quizState.score = 0;
    quizState.answered = false;
    quizState.partStats = {};

    $("quizStage").classList.remove("hidden");
    $("quizSummary").classList.add("hidden");
    renderArenaQuestion();
  }

  function renderArenaQuestion() {
    if (!quizState.questions.length) {
      $("quizQuestionText").textContent = "No quiz questions are available for this selection yet.";
      $("quizOptions").innerHTML = "";
      return;
    }
    const q = quizState.questions[quizState.index];
    const total = quizState.questions.length;
    quizState.answered = false;

    $("quizPartTag").textContent = "Part " + q.part;
    $("quizProgressText").textContent = "Question " + (quizState.index + 1) + " of " + total;
    $("quizScoreText").textContent = "Score: " + quizState.score;
    $("quizProgressBar").style.width = Math.round((quizState.index / total) * 100) + "%";
    $("quizQuestionText").textContent = q.question;

    const optsEl = $("quizOptions");
    optsEl.innerHTML = "";
    const feedback = $("quizFeedback");
    feedback.className = "quiz-feedback hidden";
    $("quizNextBtn").classList.add("hidden");

    const letters = ["A", "B", "C", "D"];
    (q.options || []).forEach(function (optText, idx) {
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = "quiz-opt-btn";
      btn.innerHTML =
        '<span class="quiz-opt-letter">' + (letters[idx] || (idx + 1)) + "</span>" +
        "<span>" + escapeHtml(optText) + "</span>";
      btn.addEventListener("click", function () {
        answerArenaQuestion(idx);
      });
      optsEl.appendChild(btn);
    });
  }

  function answerArenaQuestion(chosenIdx) {
    if (quizState.answered) return;
    quizState.answered = true;
    const q = quizState.questions[quizState.index];
    const isRight = chosenIdx === q.answerIndex;

    if (!quizState.partStats[q.part]) {
      quizState.partStats[q.part] = { right: 0, total: 0 };
    }
    quizState.partStats[q.part].total++;
    if (isRight) {
      quizState.score++;
      quizState.partStats[q.part].right++;
    }

    const btns = $("quizOptions").querySelectorAll(".quiz-opt-btn");
    btns.forEach(function (b, idx) {
      b.disabled = true;
      if (idx === q.answerIndex) b.classList.add("correct");
      else if (idx === chosenIdx && !isRight) b.classList.add("wrong");
    });

    const feedback = $("quizFeedback");
    feedback.className = "quiz-feedback " + (isRight ? "correct" : "wrong");
    feedback.innerHTML =
      "<strong>" + (isRight ? "Correct! " : "Not quite! ") + "</strong>" +
      escapeHtml(q.explanation || "");

    $("quizScoreText").textContent = "Score: " + quizState.score;
    const nextBtn = $("quizNextBtn");
    nextBtn.classList.remove("hidden");
    nextBtn.textContent =
      quizState.index + 1 >= quizState.questions.length ? "See My Results \u2192" : "Next Question \u2192";
  }

  function finishArenaQuiz() {
    const total = quizState.questions.length;
    const pct = total ? Math.round((quizState.score / total) * 100) : 0;

    // Update best per-part scores if this was a single-part quiz
    if (quizState.mode.startsWith("part:")) {
      const pNum = Number(quizState.mode.split(":")[1]);
      const prev = state.quizBestScores[pNum];
      if (!prev || quizState.score > prev.best) {
        state.quizBestScores[pNum] = { best: quizState.score, total: total };
        saveState();
        updateMasteryUI();
      }
    }

    $("quizStage").classList.add("hidden");
    $("quizSummary").classList.remove("hidden");
    $("quizSummaryHeadline").textContent =
      pct >= 85
        ? "Neuroscience Master! " + quizState.score + " / " + total + " (" + pct + "%)"
        : pct >= 60
          ? "Solid Wiring! " + quizState.score + " / " + total + " (" + pct + "%)"
          : "Great Warm-Up! " + quizState.score + " / " + total + " (" + pct + "%)";
    $("quizSummaryText").textContent =
      "Every time you recall an answer (even ones you miss!), your hippocampus and cortex strengthen those synapses through active recall.";

    const grid = $("quizBreakdownGrid");
    grid.innerHTML = "";
    Object.keys(quizState.partStats)
      .map(Number)
      .sort(function (a, b) { return a - b; })
      .forEach(function (pNum) {
        const st = quizState.partStats[pNum];
        const item = document.createElement("div");
        item.className = "breakdown-item";
        item.innerHTML =
          "<div><strong>Part " + pNum + "</strong><div class='muted small-meta'>" + st.right + " / " + st.total + " right</div></div>" +
          '<button class="pill-btn" type="button">Review</button>';
        item.querySelector("button").addEventListener("click", function () {
          openChapter(pNum);
        });
        grid.appendChild(item);
      });
  }

  // --- SEARCHABLE GLOSSARY ---
  let glossaryActiveLetter = "ALL";

  function initGlossaryUI() {
    const alphaBar = $("glossaryAlphaBar");
    alphaBar.innerHTML = "";
    const letters = ["ALL"].concat("ABCDEFGHIJKLMNOPQRSTUVWXYZ".split(""));
    letters.forEach(function (ltr) {
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = "alpha-btn" + (ltr === "ALL" ? " active" : "");
      btn.textContent = ltr === "ALL" ? "All" : ltr;
      btn.addEventListener("click", function () {
        glossaryActiveLetter = ltr;
        alphaBar.querySelectorAll(".alpha-btn").forEach(function (b) {
          b.classList.toggle("active", b === btn);
        });
        renderGlossaryList();
      });
      alphaBar.appendChild(btn);
    });
    renderGlossaryList();
  }

  function renderGlossaryList() {
    const entries = (DATA.glossary && DATA.glossary.entries) || [];
    const listEl = $("glossaryList");

    if (!entries.length && DATA.glossary && DATA.glossary.markdown) {
      $("glossaryCount").textContent = "Markdown View";
      listEl.className = "card chapter-article-card prose-article";
      listEl.innerHTML = renderMarkdown(DATA.glossary.markdown);
      return;
    }

    const q = $("glossarySearchInput").value.trim().toLowerCase();
    const partVal = $("glossaryPartFilter").value;
    $("glossaryClearBtn").classList.toggle("hidden", !q);

    const filtered = entries.filter(function (e) {
      if (partVal !== "all" && String(e.part) !== partVal) return false;
      if (glossaryActiveLetter !== "ALL" && (e.letter || "").toUpperCase() !== glossaryActiveLetter) return false;
      if (q) {
        const hay = (e.term + " " + e.definition + " " + (e.partLabel || "")).toLowerCase();
        if (hay.indexOf(q) === -1) return false;
      }
      return true;
    });

    $("glossaryCount").textContent = filtered.length + " term" + (filtered.length === 1 ? "" : "s");
    listEl.innerHTML = "";

    if (!filtered.length) {
      listEl.innerHTML =
        '<div class="card glossary-card"><p class="muted">No matching terms found. Try clearing your search or letter filter.</p></div>';
      return;
    }

    filtered.forEach(function (e) {
      const card = document.createElement("div");
      card.className = "card glossary-card";
      card.innerHTML =
        '<div class="glossary-card-top">' +
          '<h3 class="glossary-term">' + escapeHtml(e.term) + "</h3>" +
          (e.part
            ? '<button class="glossary-part-link" type="button">' + escapeHtml(e.partLabel || ("Part " + e.part)) + "</button>"
            : "") +
        "</div>" +
        '<p class="glossary-def">' + renderInline(e.definition) + "</p>";

      const linkBtn = card.querySelector(".glossary-part-link");
      if (linkBtn && e.part) {
        linkBtn.addEventListener("click", function () {
          openChapter(Number(e.part));
        });
      }
      listEl.appendChild(card);
    });
  }

  /* ------------------------------------------------------------------------
     VIEW 7: ONE-PAGE CHEAT SHEET
     ------------------------------------------------------------------------ */
  function initCheatSheet() {
    const body = $("cheatsheetBody");
    const pills = $("cheatsheetPills");
    body.innerHTML = renderMarkdown((DATA.cheatsheet && DATA.cheatsheet.markdown) || "");
    bindInternalNavLinks(body);

    pills.innerHTML = "";
    body.querySelectorAll("h2").forEach(function (h2) {
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = "section-pill";
      btn.textContent = h2.textContent;
      btn.addEventListener("click", function () {
        h2.scrollIntoView({ behavior: "smooth", block: "start" });
      });
      pills.appendChild(btn);
    });
  }

  /* ------------------------------------------------------------------------
     POPULATE DYNAMIC SELECTS & WIRE ALL EVENT LISTENERS
     ------------------------------------------------------------------------ */
  function populatePartDropdowns() {
    const fcSelect = $("fcPartFilter");
    const glSelect = $("glossaryPartFilter");
    const qzSelect = $("quizModeSelect");

    DATA.chapters.forEach(function (ch) {
      const opt1 = document.createElement("option");
      opt1.value = String(ch.part);
      opt1.textContent = "Part " + ch.part + ": " + ch.shortTitle;
      fcSelect.appendChild(opt1);

      const opt2 = opt1.cloneNode(true);
      glSelect.appendChild(opt2);

      const opt3 = document.createElement("option");
      opt3.value = "part:" + ch.part;
      opt3.textContent = "Part " + ch.part + " Quiz \u2014 " + ch.shortTitle;
      qzSelect.appendChild(opt3);
    });
  }

  function wireEvents() {
    // Generic navigation triggers
    document.querySelectorAll("[data-nav]").forEach(function (el) {
      el.addEventListener("click", function () {
        navigateTo(el.getAttribute("data-nav"));
      });
    });

    // Topbar & Sidebar controls
    $("sidebarToggleBtn").addEventListener("click", function () {
      if (window.innerWidth <= 860) {
        document.body.classList.toggle("mobile-nav-open");
      } else {
        state.focusMode = !state.focusMode;
        saveState();
        applyVisualPrefs();
      }
    });
    $("sidebarCloseBtn").addEventListener("click", closeMobileDrawer);
    $("sidebarBackdrop").addEventListener("click", closeMobileDrawer);

    $("focusModeBtn").addEventListener("click", function () {
      state.focusMode = !state.focusMode;
      saveState();
      applyVisualPrefs();
    });

    $("themeToggleBtn").addEventListener("click", function () {
      state.theme = state.theme === "dark" ? "light" : "dark";
      saveState();
      applyVisualPrefs();
      if (currentView === "lab1") drawApCanvas();
      if (currentView === "lab3") drawSynCanvas();
    });

    $("fontDecBtn").addEventListener("click", function () {
      const idx = FONT_SCALES.indexOf(state.fontScale);
      state.fontScale = FONT_SCALES[Math.max(0, (idx === -1 ? 1 : idx) - 1)];
      saveState();
      applyVisualPrefs();
    });
    $("fontIncBtn").addEventListener("click", function () {
      const idx = FONT_SCALES.indexOf(state.fontScale);
      state.fontScale = FONT_SCALES[Math.min(FONT_SCALES.length - 1, (idx === -1 ? 1 : idx) + 1)];
      saveState();
      applyVisualPrefs();
    });

    // Home CTAs
    $("homePrimaryCta").addEventListener("click", function () {
      const p = Number($("homePrimaryCta").getAttribute("data-target-part")) || 1;
      openChapter(p);
    });
    $("homeLabsCta").addEventListener("click", function () {
      $("homeLabsAnchor").scrollIntoView({ behavior: "smooth", block: "start" });
    });

    // Chapter Reader actions
    $("toggleAllZoomInsBtn").addEventListener("click", function () {
      zoomInsExpanded = !zoomInsExpanded;
      $("chArticleBody").querySelectorAll("details.callout-zoomin").forEach(function (d) {
        d.open = zoomInsExpanded;
      });
      $("toggleAllZoomInsBtn").textContent = zoomInsExpanded ? "Collapse All Zoom-Ins" : "Expand All Zoom-Ins";
    });
    $("chRelatedLabBtn").addEventListener("click", function () {
      navigateTo($("chRelatedLabBtn").getAttribute("data-lab") || "lab4");
    });
    $("chCompleteBtn").addEventListener("click", function () {
      togglePartCompletion(currentPart);
    });
    $("chPrevBtn").addEventListener("click", function () {
      if (currentPart > 1) openChapter(currentPart - 1);
    });
    $("chNextBtn").addEventListener("click", function () {
      if (currentPart < DATA.chapters.length) {
        openChapter(currentPart + 1);
      } else {
        navigateTo("lab4", { tab: "quiz" });
      }
    });

    // Lab 1 controls
    $("lab1BackChapterBtn").addEventListener("click", function () { openChapter(2); });
    $("apStimSlider").addEventListener("input", updateStimSliderUI);
    $("apFireBtn").addEventListener("click", function () { deliverApStimulus(); });
    $("apResetBtn").addEventListener("click", initApTrace);
    $("apMyelinToggle").addEventListener("change", function (ev) {
      apSim.myelin = ev.target.checked;
      updateApNeuronSvg();
    });
    $("apSlowMoToggle").addEventListener("change", function (ev) {
      apSim.slowMo = ev.target.checked;
    });
    $("apPresetWeak").addEventListener("click", function () { deliverApStimulus(8); });
    $("apPresetNormal").addEventListener("click", function () { deliverApStimulus(20); });
    $("apPresetStrong").addEventListener("click", function () { deliverApStimulus(42); });

    // Lab 2 controls
    $("atlasViewLateralBtn").addEventListener("click", function () { setAtlasView("lateral"); });
    $("atlasViewSagittalBtn").addEventListener("click", function () { setAtlasView("sagittal"); });
    $("atlasJumpChapterBtn").addEventListener("click", function () {
      openChapter(Number($("atlasJumpChapterBtn").getAttribute("data-part")) || 3);
    });
    $("atlasChallengeBtn").addEventListener("click", function () {
      atlasState.challengeActive = !atlasState.challengeActive;
      $("atlasChallengeBar").classList.toggle("hidden", !atlasState.challengeActive);
      $("atlasChallengeBtn").classList.toggle("btn-primary", atlasState.challengeActive);
      $("atlasChallengeBtn").textContent = atlasState.challengeActive ? "Exit Challenge" : "Find-It Challenge";
      if (atlasState.challengeActive) {
        atlasState.challengeCorrect = 0;
        atlasState.challengeAttempts = 0;
        $("atlasChallengeScore").textContent = "Score: 0 / 0";
        pickNextAtlasChallenge();
      }
    });
    $("atlasChallengeNextBtn").addEventListener("click", pickNextAtlasChallenge);

    // Lab 3 controls
    $("lab3BackChapterBtn").addEventListener("click", function () { openChapter(2); });
    $("synBtnGlutamate").addEventListener("click", function () { releaseNeurotransmitterWithImpact("glutamate"); });
    $("synBtnGaba").addEventListener("click", function () { releaseNeurotransmitterWithImpact("gaba"); });
    $("synBtnDopamine").addEventListener("click", function () { releaseNeurotransmitterWithImpact("dopamine"); });
    $("synBtnSerotonin").addEventListener("click", function () { releaseNeurotransmitterWithImpact("serotonin"); });
    $("synBtnAch").addEventListener("click", function () { releaseNeurotransmitterWithImpact("ach"); });
    $("synReuptakeBtn").addEventListener("click", triggerReuptake);
    $("synResetBtn").addEventListener("click", resetSynapseLab);

    $("synPresetTug").addEventListener("click", function () {
      resetSynapseLab();
      const seq = ["glutamate", "gaba", "glutamate", "gaba", "glutamate", "glutamate", "glutamate"];
      seq.forEach(function (nt, idx) {
        synSim.demoTimeouts.push(setTimeout(function () {
          if (currentView === "lab3") releaseNeurotransmitterWithImpact(nt);
        }, idx * 520));
      });
    });
    $("synPresetBurst").addEventListener("click", function () {
      resetSynapseLab();
      ["glutamate", "glutamate", "ach", "glutamate"].forEach(function (nt, idx) {
        synSim.demoTimeouts.push(setTimeout(function () {
          if (currentView === "lab3") releaseNeurotransmitterWithImpact(nt);
        }, idx * 240));
      });
    });
    $("synPresetDopamine").addEventListener("click", function () {
      resetSynapseLab();
      ["dopamine", "glutamate", "glutamate"].forEach(function (nt, idx) {
        synSim.demoTimeouts.push(setTimeout(function () {
          if (currentView === "lab3") releaseNeurotransmitterWithImpact(nt);
        }, idx * 550));
      });
    });

    // Lab 4 sub-tabs & controls
    $("lab4TabFlashcards").addEventListener("click", function () { switchLab4Tab("flashcards"); });
    $("lab4TabQuiz").addEventListener("click", function () { switchLab4Tab("quiz"); });
    $("lab4TabGlossary").addEventListener("click", function () { switchLab4Tab("glossary"); });

    $("fcPartFilter").addEventListener("change", function () { rebuildFlashcardDeck(false); });
    $("fcStatusFilter").addEventListener("change", function () { rebuildFlashcardDeck(false); });
    $("fcShuffleBtn").addEventListener("click", function () {
      fcState.deck = shuffleArray(fcState.deck);
      fcState.index = 0;
      fcState.flipped = false;
      renderFlashcard();
    });
    $("fcResetBtn").addEventListener("click", function () {
      state.flashcardStatus = {};
      saveState();
      updateMasteryUI();
      rebuildFlashcardDeck(false);
    });
    $("fcCard").addEventListener("click", function () {
      fcState.flipped = !fcState.flipped;
      $("fcCard").classList.toggle("flipped", fcState.flipped);
    });
    $("fcPrevBtn").addEventListener("click", function () {
      if (!fcState.deck.length) return;
      fcState.index = (fcState.index - 1 + fcState.deck.length) % fcState.deck.length;
      fcState.flipped = false;
      renderFlashcard();
    });
    $("fcNextBtn").addEventListener("click", function () {
      if (!fcState.deck.length) return;
      fcState.index = (fcState.index + 1) % fcState.deck.length;
      fcState.flipped = false;
      renderFlashcard();
    });
    $("fcGotItBtn").addEventListener("click", function () {
      if (!fcState.deck.length) return;
      const card = fcState.deck[fcState.index];
      state.flashcardStatus[card.term] = "mastered";
      saveState();
      updateMasteryUI();
      if ($("fcStatusFilter").value === "review") {
        rebuildFlashcardDeck(true);
      } else {
        fcState.index = (fcState.index + 1) % fcState.deck.length;
        fcState.flipped = false;
        renderFlashcard();
      }
    });
    $("fcReviewBtn").addEventListener("click", function () {
      if (!fcState.deck.length) return;
      const card = fcState.deck[fcState.index];
      state.flashcardStatus[card.term] = "review";
      saveState();
      updateMasteryUI();
      if ($("fcStatusFilter").value === "mastered") {
        rebuildFlashcardDeck(true);
      } else {
        fcState.index = (fcState.index + 1) % fcState.deck.length;
        fcState.flipped = false;
        renderFlashcard();
      }
    });

    // Quiz Arena
    $("quizStartBtn").addEventListener("click", startArenaQuiz);
    $("quizModeSelect").addEventListener("change", startArenaQuiz);
    $("quizRetryBtn").addEventListener("click", startArenaQuiz);
    $("quizNextBtn").addEventListener("click", function () {
      quizState.index++;
      if (quizState.index >= quizState.questions.length) {
        finishArenaQuiz();
      } else {
        renderArenaQuestion();
      }
    });

    // Glossary
    $("glossarySearchInput").addEventListener("input", renderGlossaryList);
    $("glossaryPartFilter").addEventListener("change", renderGlossaryList);
    $("glossaryClearBtn").addEventListener("click", function () {
      $("glossarySearchInput").value = "";
      renderGlossaryList();
      $("glossarySearchInput").focus();
    });

    // Cheat sheet print
    $("cheatsheetPrintBtn").addEventListener("click", function () { window.print(); });

    // Global keyboard shortcuts
    document.addEventListener("keydown", function (ev) {
      if (ev.key === "Escape") closeMobileDrawer();
      const tag = (ev.target && ev.target.tagName) || "";
      if (tag === "INPUT" || tag === "SELECT" || tag === "TEXTAREA") return;

      if (currentView === "lab4" && currentLab4Tab === "flashcards") {
        if (ev.code === "Space") {
          ev.preventDefault();
          fcState.flipped = !fcState.flipped;
          $("fcCard").classList.toggle("flipped", fcState.flipped);
        } else if (ev.key === "ArrowRight") {
          $("fcNextBtn").click();
        } else if (ev.key === "ArrowLeft") {
          $("fcPrevBtn").click();
        }
      } else if (currentView === "lab4" && currentLab4Tab === "quiz") {
        if (!quizState.answered && ["1", "2", "3", "4"].indexOf(ev.key) !== -1) {
          const idx = Number(ev.key) - 1;
          const btns = $("quizOptions").querySelectorAll(".quiz-opt-btn");
          if (btns[idx]) btns[idx].click();
        } else if (quizState.answered && ev.key === "Enter" && !$("quizNextBtn").classList.contains("hidden")) {
          $("quizNextBtn").click();
        }
      }
    });
  }

  /* ------------------------------------------------------------------------
     BOOTSTRAP
     ------------------------------------------------------------------------ */
  function init() {
    applyVisualPrefs();
    populatePartDropdowns();
    updateMasteryUI();
    updateStimSliderUI();
    initApTrace();
    initBrainAtlas();
    resetSynapseLab();
    rebuildFlashcardDeck(false);
    startArenaQuiz();
    initGlossaryUI();
    initCheatSheet();
    wireEvents();
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", init);
  } else {
    init();
  }
})();
