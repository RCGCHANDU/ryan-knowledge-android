/* ==========================================================================
   Part II: Causal Inference Interactive Visual Labs (Labs 4 & 5)
   Exposes window.CAUSAL_LABS — zero external dependencies
   ========================================================================== */

(function () {
  'use strict';

  function fmt(num, dec) {
    return Number(num).toFixed(dec == null ? 1 : dec);
  }

  // ========================================================================
  // LAB 4: Interactive Causal DAG, d-Separation & do(X) Surgery Lab
  // ========================================================================
  var DAG_PRESETS = {
    chain: {
      name: 'Chain (Mediator)',
      subtitle: 'X → M → Y',
      story: 'Study Hours (X) improve Practice Mastery (M), which raises Test Score (Y). What happens if you hold Practice Mastery fixed?',
      nodes: [
        { id: 'X', label: 'X', sub: 'Study Hours', x: 110, y: 145, role: 'treatment' },
        { id: 'M', label: 'M', sub: 'Mastery', x: 320, y: 145, role: 'mediator' },
        { id: 'Y', label: 'Y', sub: 'Test Score', x: 530, y: 145, role: 'outcome' }
      ],
      edges: [
        ['X', 'M'],
        ['M', 'Y']
      ]
    },
    fork: {
      name: 'Fork (Confounder)',
      subtitle: 'X ← Z → Y',
      story: 'Summer Heat (Z) causes both Ice Cream Sales (X) and Swimming/Drowning (Y). There is NO causal arrow from X to Y — watch how conditioning on Z or intervening do(X) breaks the illusion!',
      nodes: [
        { id: 'Z', label: 'Z', sub: 'Summer Heat', x: 320, y: 60, role: 'confounder' },
        { id: 'X', label: 'X', sub: 'Ice Cream', x: 130, y: 215, role: 'treatment' },
        { id: 'Y', label: 'Y', sub: 'Drownings', x: 510, y: 215, role: 'outcome' }
      ],
      edges: [
        ['Z', 'X'],
        ['Z', 'Y']
      ]
    },
    collider: {
      name: 'Collider (+ Descendant)',
      subtitle: 'X → C ← Y, C → D',
      story: 'Talent (X) and Luck (Y) are independent causes of Becoming Famous (C), which leads to Magazine Covers (D). Click C (or even its child D!) to watch Berkson\'s Collider Bias suddenly OPEN a fake link between X and Y!',
      nodes: [
        { id: 'X', label: 'X', sub: 'Talent', x: 130, y: 68, role: 'treatment' },
        { id: 'Y', label: 'Y', sub: 'Luck', x: 510, y: 68, role: 'outcome' },
        { id: 'C', label: 'C', sub: 'Famous', x: 320, y: 165, role: 'collider' },
        { id: 'D', label: 'D', sub: 'Magazines', x: 320, y: 255, role: 'collider' }
      ],
      edges: [
        ['X', 'C'],
        ['Y', 'C'],
        ['C', 'D']
      ]
    },
    full: {
      name: 'Confounded + Mediator + Collider',
      subtitle: 'Full Control Puzzle',
      story: 'Find the exact control set to isolate the causal effect of Medicine (X) on Recovery (Y)! Severity (Z) is a confounder, Biomarker (M) is a mediator, and Hospital Satisfaction (C) is a collider. Or click do(X) for an RCT!',
      nodes: [
        { id: 'Z', label: 'Z', sub: 'Severity', x: 320, y: 52, role: 'confounder' },
        { id: 'X', label: 'X', sub: 'Medicine', x: 110, y: 155, role: 'treatment' },
        { id: 'M', label: 'M', sub: 'Biomarker', x: 320, y: 155, role: 'mediator' },
        { id: 'Y', label: 'Y', sub: 'Recovery', x: 530, y: 155, role: 'outcome' },
        { id: 'C', label: 'C', sub: 'Survey', x: 320, y: 258, role: 'collider' }
      ],
      edges: [
        ['Z', 'X'],
        ['Z', 'Y'],
        ['X', 'M'],
        ['M', 'Y'],
        ['X', 'C'],
        ['Y', 'C']
      ]
    },
    mbias: {
      name: 'M-Bias Trap',
      subtitle: 'Bad Pre-Treatment Control',
      story: 'Two hidden factors U1 and U2 collide at pre-treatment variable C! Initially, the backdoor path X ← U1 → C ← U2 → Y is ALREADY BLOCKED at collider C. Click C to see why blindly "controlling for everything" backfires!',
      nodes: [
        { id: 'U1', label: 'U1', sub: 'Factor 1', x: 145, y: 58, role: 'confounder' },
        { id: 'U2', label: 'U2', sub: 'Factor 2', x: 495, y: 58, role: 'confounder' },
        { id: 'C', label: 'C', sub: 'Pre-Test', x: 320, y: 140, role: 'collider' },
        { id: 'X', label: 'X', sub: 'Tutoring', x: 145, y: 238, role: 'treatment' },
        { id: 'Y', label: 'Y', sub: 'Final Exam', x: 495, y: 238, role: 'outcome' }
      ],
      edges: [
        ['U1', 'X'],
        ['U1', 'C'],
        ['U2', 'C'],
        ['U2', 'Y'],
        ['X', 'Y']
      ]
    }
  };

  // Pure, exact d-Separation analyzer (exported for automated testing too)
  function analyzeDag(preset, conditionedSet, doIntervention) {
    var activeEdges = preset.edges.filter(function (e) {
      return !(doIntervention && e[1] === 'X');
    });
    var snippedEdges = preset.edges.filter(function (e) {
      return doIntervention && e[1] === 'X';
    });

    function hasDirEdge(u, v) {
      for (var i = 0; i < activeEdges.length; i++) {
        if (activeEdges[i][0] === u && activeEdges[i][1] === v) return true;
      }
      return false;
    }

    // Compute descendants of every node in active graph
    var descendants = {};
    preset.nodes.forEach(function (n) {
      var visited = {};
      var stack = [n.id];
      while (stack.length > 0) {
        var cur = stack.pop();
        activeEdges.forEach(function (e) {
          if (e[0] === cur && !visited[e[1]]) {
            visited[e[1]] = true;
            stack.push(e[1]);
          }
        });
      }
      descendants[n.id] = visited;
    });

    // Enumerate all simple undirected paths from X to Y in activeEdges
    var adj = {};
    preset.nodes.forEach(function (n) { adj[n.id] = []; });
    activeEdges.forEach(function (e) {
      adj[e[0]].push(e[1]);
      adj[e[1]].push(e[0]);
    });

    var paths = [];
    function dfs(cur, path, seen) {
      if (cur === 'Y') {
        paths.push(path.slice());
        return;
      }
      var neighbors = adj[cur] || [];
      for (var i = 0; i < neighbors.length; i++) {
        var nxt = neighbors[i];
        if (!seen[nxt]) {
          seen[nxt] = true;
          path.push(nxt);
          dfs(nxt, path, seen);
          path.pop();
          delete seen[nxt];
        }
      }
    }
    dfs('X', ['X'], { X: true });

    // Evaluate each path using exact d-separation triple rules
    var analyzedPaths = paths.map(function (nodes) {
      var isCausal = true;
      var arrowTokens = [nodes[0]];
      for (var i = 0; i < nodes.length - 1; i++) {
        var u = nodes[i], v = nodes[i + 1];
        if (hasDirEdge(u, v)) {
          arrowTokens.push('→', v);
        } else {
          isCausal = false;
          arrowTokens.push('←', v);
        }
      }

      var blockedReasons = [];
      var openReasons = [];

      for (var j = 1; j < nodes.length - 1; j++) {
        var prev = nodes[j - 1];
        var mid = nodes[j];
        var next = nodes[j + 1];
        var intoMidFromPrev = hasDirEdge(prev, mid);
        var intoMidFromNext = hasDirEdge(next, mid);
        var isCond = !!conditionedSet[mid];

        if (intoMidFromPrev && intoMidFromNext) {
          // Collider: prev -> mid <- next
          var activeDesc = null;
          Object.keys(conditionedSet).forEach(function (cId) {
            if (conditionedSet[cId] && descendants[mid] && descendants[mid][cId]) {
              activeDesc = cId;
            }
          });
          if (!isCond && !activeDesc) {
            blockedReasons.push('Blocked at collider ' + mid + ' (not conditioned)');
          } else if (isCond) {
            openReasons.push('OPENED at collider ' + mid + ' because you conditioned on ' + mid);
          } else {
            openReasons.push('OPENED at collider ' + mid + ' because you conditioned on its descendant ' + activeDesc);
          }
        } else if (!intoMidFromPrev && !intoMidFromNext) {
          // Fork: prev <- mid -> next
          if (isCond) {
            blockedReasons.push('Blocked at fork ' + mid + ' (controlled)');
          } else {
            openReasons.push('Open through fork ' + mid);
          }
        } else {
          // Chain: prev -> mid -> next or prev <- mid <- next
          if (isCond) {
            blockedReasons.push('Blocked at chain/mediator ' + mid + ' (controlled)');
          } else {
            openReasons.push('Open through chain ' + mid);
          }
        }
      }

      var isBlocked = blockedReasons.length > 0;
      var status = isBlocked ? 'blocked' : (isCausal ? 'open-causal' : 'open-spurious');
      var reason = isBlocked
        ? blockedReasons.join('; ')
        : (openReasons.length > 0 ? openReasons.join('; ') : 'Direct causal arrow X → Y');

      return {
        nodes: nodes,
        label: arrowTokens.join(' '),
        isCausal: isCausal,
        isBlocked: isBlocked,
        status: status,
        reason: reason
      };
    });

    // Edge highlight map
    var edgeStatus = {};
    function edgeKey(a, b) { return a + '->' + b; }
    analyzedPaths.forEach(function (p) {
      for (var i = 0; i < p.nodes.length - 1; i++) {
        var u = p.nodes[i], v = p.nodes[i + 1];
        var key = hasDirEdge(u, v) ? edgeKey(u, v) : edgeKey(v, u);
        var cur = edgeStatus[key];
        // Priority: open-spurious > open-causal > blocked
        if (p.status === 'open-spurious') {
          edgeStatus[key] = 'open-spurious';
        } else if (p.status === 'open-causal' && cur !== 'open-spurious') {
          edgeStatus[key] = 'open-causal';
        } else if (!cur) {
          edgeStatus[key] = 'blocked';
        }
      }
    });

    var hasAnyCausalInGraph = analyzedPaths.some(function (p) { return p.isCausal; });
    var openCausalCount = analyzedPaths.filter(function (p) { return p.status === 'open-causal'; }).length;
    var openSpuriousCount = analyzedPaths.filter(function (p) { return p.status === 'open-spurious'; }).length;
    var blockedCausalCount = analyzedPaths.filter(function (p) { return p.isCausal && p.isBlocked; }).length;

    return {
      activeEdges: activeEdges,
      snippedEdges: snippedEdges,
      paths: analyzedPaths,
      edgeStatus: edgeStatus,
      hasAnyCausalInGraph: hasAnyCausalInGraph,
      openCausalCount: openCausalCount,
      openSpuriousCount: openSpuriousCount,
      blockedCausalCount: blockedCausalCount
    };
  }

  function mountCausalDagLab(container) {
    var state = {
      presetKey: 'full',
      conditioned: {},
      doX: false
    };

    function renderDagSvg(preset, analysis) {
      var W = 640, H = 308;
      var nodeMap = {};
      preset.nodes.forEach(function (n) { nodeMap[n.id] = n; });
      var R = 25;

      var defs =
        '<defs>' +
          '<marker id="arr-causal" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse"><path d="M 0 1 L 10 5 L 0 9 z" fill="#0d9488"/></marker>' +
          '<marker id="arr-spurious" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse"><path d="M 0 1 L 10 5 L 0 9 z" fill="#dc2626"/></marker>' +
          '<marker id="arr-blocked" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse"><path d="M 0 1 L 10 5 L 0 9 z" fill="#94a3b8"/></marker>' +
          '<marker id="arr-snipped" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse"><path d="M 0 1 L 10 5 L 0 9 z" fill="#ef4444" opacity="0.45"/></marker>' +
        '</defs>';

      var edgesSvg = '';
      preset.edges.forEach(function (e) {
        var a = nodeMap[e[0]], b = nodeMap[e[1]];
        var dx = b.x - a.x, dy = b.y - a.y;
        var len = Math.hypot(dx, dy) || 1;
        var ux = dx / len, uy = dy / len;
        var x1 = a.x + ux * (R + 3);
        var y1 = a.y + uy * (R + 3);
        var x2 = b.x - ux * (R + 7);
        var y2 = b.y - uy * (R + 7);

        var isSnipped = state.doX && e[1] === 'X';
        var st = analysis.edgeStatus[e[0] + '->' + e[1]] || 'blocked';

        if (isSnipped) {
          var mx = (x1 + x2) / 2, my = (y1 + y2) / 2;
          edgesSvg +=
            '<line x1="' + x1.toFixed(1) + '" y1="' + y1.toFixed(1) + '" x2="' + x2.toFixed(1) + '" y2="' + y2.toFixed(1) + '" stroke="#ef4444" stroke-width="2" stroke-dasharray="5,5" opacity="0.45" marker-end="url(#arr-snipped)"/>' +
            '<circle cx="' + mx.toFixed(1) + '" cy="' + my.toFixed(1) + '" r="10" fill="var(--bg-elevated)" stroke="#dc2626" stroke-width="1.8"/>' +
            '<text x="' + mx.toFixed(1) + '" y="' + (my + 4).toFixed(1) + '" text-anchor="middle" font-size="11" font-weight="800" fill="#dc2626">✕</text>';
        } else {
          var stroke = '#94a3b8';
          var width = '2.2';
          var dash = '';
          var marker = 'url(#arr-blocked)';
          if (st === 'open-causal') {
            stroke = '#0d9488'; width = '3.2'; marker = 'url(#arr-causal)';
          } else if (st === 'open-spurious') {
            stroke = '#dc2626'; width = '3.0'; dash = 'stroke-dasharray="7,4"'; marker = 'url(#arr-spurious)';
          }
          edgesSvg += '<line x1="' + x1.toFixed(1) + '" y1="' + y1.toFixed(1) + '" x2="' + x2.toFixed(1) + '" y2="' + y2.toFixed(1) + '" stroke="' + stroke + '" stroke-width="' + width + '" ' + dash + ' marker-end="' + marker + '"/>';
        }
      });

      var nodesSvg = '';
      preset.nodes.forEach(function (n) {
        var clickable = n.id !== 'X' && n.id !== 'Y';
        var isCond = !!state.conditioned[n.id];
        var fill = 'var(--bg-elevated)';
        var stroke = 'var(--border-strong)';
        var strokeW = '2.4';

        if (n.id === 'X') {
          fill = state.doX ? '#0d9488' : 'var(--prob-soft)';
          stroke = state.doX ? '#0f766e' : 'var(--prob)';
          strokeW = '3';
        } else if (n.id === 'Y') {
          fill = 'var(--synthesis-soft)';
          stroke = 'var(--synthesis)';
          strokeW = '3';
        } else if (isCond) {
          fill = 'var(--decision-soft)';
          stroke = 'var(--decision)';
          strokeW = '3';
        }

        var textFill = (n.id === 'X' && state.doX) ? '#ffffff' : 'var(--text)';
        var condBox = isCond
          ? '<rect x="' + (n.x - R - 7) + '" y="' + (n.y - R - 7) + '" width="' + ((R + 7) * 2) + '" height="' + ((R + 7) * 2) + '" rx="12" fill="none" stroke="var(--decision)" stroke-width="2.2" stroke-dasharray="4,3"/>'
          : '';
        var doBadge = (n.id === 'X' && state.doX)
          ? '<rect x="' + (n.x - 24) + '" y="' + (n.y - R - 23) + '" width="48" height="18" rx="9" fill="#0d9488"/><text x="' + n.x + '" y="' + (n.y - R - 10) + '" text-anchor="middle" font-size="10.5" font-weight="700" fill="#fff">do(X)</text>'
          : '';

        nodesSvg +=
          '<g class="dag-node" ' + (clickable ? 'data-toggle-node="' + n.id + '" style="cursor:pointer;"' : '') + '>' +
            condBox + doBadge +
            '<circle cx="' + n.x + '" cy="' + n.y + '" r="' + R + '" fill="' + fill + '" stroke="' + stroke + '" stroke-width="' + strokeW + '"/>' +
            '<text x="' + n.x + '" y="' + (n.y + 5) + '" text-anchor="middle" font-size="15" font-weight="800" fill="' + textFill + '">' + n.label + '</text>' +
            '<text x="' + n.x + '" y="' + (n.y + R + 16) + '" text-anchor="middle" font-size="11.5" font-weight="600" fill="var(--text-muted)">' + n.sub + (isCond ? ' [Fixed]' : '') + '</text>' +
          '</g>';
      });

      return '<svg viewBox="0 0 ' + W + ' ' + H + '" role="img" aria-label="Interactive Causal DAG">' + defs + edgesSvg + nodesSvg + '</svg>';
    }

    function getVerdict(preset, a) {
      if (a.openSpuriousCount > 0 && a.blockedCausalCount > 0) {
        return {
          cls: 'bad',
          badge: 'Biased + Overcontrolled!',
          text: '<strong>Double trouble:</strong> You have an open spurious path creating bias <em>and</em> you blocked a causal path from X to Y! Reset your controls or try controlling only for confounders (forks).'
        };
      }
      if (a.openSpuriousCount > 0) {
        return {
          cls: 'bad',
          badge: 'Biased! Spurious Path Open',
          text: '<strong>Correlation ≠ Causation right now:</strong> There ' + (a.openSpuriousCount === 1 ? 'is 1 open non-causal path' : 'are ' + a.openSpuriousCount + ' open non-causal paths') + ' (red dashed) leaking spurious association between X and Y! Try controlling for a confounder (fork), un-controlling any collider, or clicking <strong>Intervene do(X)</strong>.'
        };
      }
      if (a.blockedCausalCount > 0 && a.openCausalCount === 0) {
        return {
          cls: 'decision',
          badge: 'Overcontrol Bias (Mediator Blocked)',
          text: '<strong>Wait — you blocked the real causal path!</strong> By controlling for the mediator on X → … → Y, you shut off the very causal effect you wanted to measure. Un-click the mediator to reopen the teal causal path.'
        };
      }
      if (!a.hasAnyCausalInGraph && a.openSpuriousCount === 0) {
        return {
          cls: 'good',
          badge: 'Clean! X and Y are d-Separated',
          text: '<strong>Exact Causal Verdict:</strong> All spurious paths are blocked (d-separated) and there is no causal arrow from X to Y, so you now correctly measure a <strong>zero causal effect</strong>! ' + (state.doX ? 'Notice how intervening do(X) snipped the incoming arrow to X cleanly.' : '')
        };
      }
      return {
        cls: 'good',
        badge: 'Identified! Clean Causal Effect',
        text: '<strong>Success! Backdoor Criterion Satisfied:</strong> Every non-causal path is blocked, and the true causal path from X to Y (solid teal) is wide open! ' + (state.doX ? 'Pearl\'s do(X) graph surgery snipped all incoming arrows into X — just like a Randomized Controlled Trial!' : 'Your chosen controls cleanly isolate P(Y | do(X)).')
      };
    }

    function render() {
      var preset = DAG_PRESETS[state.presetKey];
      var analysis = analyzeDag(preset, state.conditioned, state.doX);
      var verdict = getVerdict(preset, analysis);
      var controllable = preset.nodes.filter(function (n) { return n.id !== 'X' && n.id !== 'Y'; });

      var pathRows = analysis.paths.length > 0
        ? analysis.paths.map(function (p) {
            var badge = p.status === 'open-causal'
              ? '<span class="badge badge-causal">OPEN CAUSAL</span>'
              : (p.status === 'open-spurious' ? '<span class="badge badge-bad">OPEN SPURIOUS</span>' : '<span class="badge" style="background:var(--bg-subtle);color:var(--text-soft);border:1px solid var(--border);">BLOCKED</span>');
            return '<tr><td style="font-family:var(--font-mono);font-weight:700;white-space:nowrap;">' + p.label + '</td><td>' + badge + '</td><td>' + p.reason + '</td></tr>';
          }).join('')
        : '<tr><td colspan="3" style="color:var(--text-soft);text-align:center;">All paths into X were snipped by do(X) — no connecting paths remain between X and Y!</td></tr>';

      container.innerHTML =
        '<div class="lab-header">' +
          '<div>' +
            '<span class="badge badge-causal">Lab 4 • Causal Inference (Ch 7 &amp; 9)</span>' +
            '<h2>Interactive Causal DAG, d-Separation &amp; do(X) Surgery Lab</h2>' +
            '<p>Click intermediate nodes to <strong>Condition / Control For</strong> them, or click <strong>Intervene do(X)</strong> to perform Pearl\'s Graph Surgery and snip all incoming arrows into X.</p>' +
          '</div>' +
        '</div>' +

        '<div class="lab-subtabs">' +
          Object.keys(DAG_PRESETS).map(function (k) {
            return '<button class="lab-subtab ' + (state.presetKey === k ? 'active' : '') + '" data-dag-preset="' + k + '">' + DAG_PRESETS[k].name + '</button>';
          }).join('') +
        '</div>' +

        '<div class="lab-grid-2">' +
          '<div class="lab-controls-panel">' +
            '<div style="font-size:0.86rem;color:var(--text-muted);line-height:1.5;">' +
              '<strong>Story:</strong> ' + preset.story +
            '</div>' +

            '<div class="control-group">' +
              '<div class="control-label"><span>Condition / Control For Nodes</span></div>' +
              '<div class="btn-row">' +
                controllable.map(function (n) {
                  var on = !!state.conditioned[n.id];
                  return '<button class="btn btn-sm ' + (on ? 'btn-decision' : '') + '" data-toggle-node="' + n.id + '">' +
                    (on ? '✓ Controlled: ' : 'Control: ') + n.id + ' (' + n.sub + ')</button>';
                }).join('') +
              '</div>' +
            '</div>' +

            '<div class="control-group">' +
              '<div class="control-label"><span>Pearl\'s Graph Surgery (RCT)</span></div>' +
              '<button class="btn ' + (state.doX ? 'btn-causal' : '') + '" id="dag-do-btn">' +
                (state.doX ? '✂️ do(X) Active — Incoming Arrows Snipped!' : '✂️ Intervene do(X) (Snip Arrows into X)') +
              '</button>' +
              '<button class="btn btn-sm" id="dag-reset-btn">Reset Controls &amp; Surgery</button>' +
            '</div>' +

            '<div class="kpi-card">' +
              '<div class="kpi-label">Quick d-Separation Rules</div>' +
              '<div style="font-size:0.79rem;color:var(--text-muted);margin-top:5px;line-height:1.5;">' +
                '• <strong>Chain (→ • →)</strong>: Open by default; <em>Control</em> blocks it.<br>' +
                '• <strong>Fork (← • →)</strong>: Open by default; <em>Control</em> blocks it.<br>' +
                '• <strong>Collider (→ • ←)</strong>: <em>Blocked</em> by default; Control (or its child!) <strong>OPENS</strong> it!' +
              '</div>' +
            '</div>' +
          '</div>' +

          '<div>' +
            '<div class="viz-box">' +
              '<div class="viz-title"><span>Causal Graph: ' + preset.subtitle + ' (Click nodes directly!)</span><span class="badge badge-' + (verdict.cls === 'good' ? 'good' : verdict.cls === 'bad' ? 'bad' : 'warn') + '">' + verdict.badge + '</span></div>' +
              renderDagSvg(preset, analysis) +
              '<div class="legend-row">' +
                '<span class="legend-item"><span class="legend-swatch" style="background:#0d9488;"></span>Open Causal Path</span>' +
                '<span class="legend-item"><span class="legend-swatch" style="background:#dc2626;"></span>Open Spurious / Backdoor Path</span>' +
                '<span class="legend-item"><span class="legend-swatch" style="background:#94a3b8;"></span>Blocked Path</span>' +
                '<span class="legend-item"><span class="legend-swatch" style="background:var(--decision);"></span>Controlled [Fixed]</span>' +
              '</div>' +
            '</div>' +

            '<div class="table-wrap" style="margin:12px 0;">' +
              '<table class="data-table">' +
                '<thead><tr><th>Path (X to Y)</th><th>Status</th><th>Why?</th></tr></thead>' +
                '<tbody>' + pathRows + '</tbody>' +
              '</table>' +
            '</div>' +

            '<div class="insight-box ' + verdict.cls + '">' + verdict.text + '</div>' +
          '</div>' +
        '</div>';

      container.querySelectorAll('[data-dag-preset]').forEach(function (btn) {
        btn.addEventListener('click', function () {
          state.presetKey = btn.getAttribute('data-dag-preset');
          state.conditioned = {};
          state.doX = false;
          render();
        });
      });
      container.querySelectorAll('[data-toggle-node]').forEach(function (el) {
        el.addEventListener('click', function () {
          var id = el.getAttribute('data-toggle-node');
          state.conditioned[id] = !state.conditioned[id];
          render();
        });
      });
      container.querySelector('#dag-do-btn').addEventListener('click', function () {
        state.doX = !state.doX;
        render();
      });
      container.querySelector('#dag-reset-btn').addEventListener('click', function () {
        state.conditioned = {};
        state.doX = false;
        render();
      });
    }

    render();
  }

  // ========================================================================
  // LAB 5: Simpson's Paradox Interactive Sandbox
  // ========================================================================
  function mountSimpsonsLab(container) {
    var SCENARIOS = {
      medical: {
        name: 'Hospital Treatments',
        groupA: 'Treatment A',
        groupB: 'Treatment B',
        sub1: 'Mild Cases',
        sub2: 'Severe Cases',
        metric: 'Recovery Rate',
        confounder: 'Case Severity',
        mildA: 93, mildB: 87, sevA: 73, sevB: 69, skew: 30
      },
      study: {
        name: 'Study App vs. Notes',
        groupA: 'New Study App',
        groupB: 'Classic Notes',
        sub1: 'Easy Quizzes',
        sub2: 'Hard Quizzes',
        metric: 'Pass Rate',
        confounder: 'Quiz Difficulty',
        mildA: 92, mildB: 86, sevA: 64, sevB: 58, skew: 35
      }
    };

    var state = {
      scenario: 'medical',
      mildA: 93,
      mildB: 87,
      sevA: 73,
      sevB: 69,
      skew: 30 // % shift from 50/50 -> A gets (50+skew)% Severe, B gets (50-skew)% Severe
    };

    function computeSimpson() {
      // N = 2,000 per arm, skew steps by 5 => all counts are EXACT integers for any integer % rate!
      var N = 2000;
      var pctSevA = (50 + state.skew) / 100;
      var pctMildA = 1 - pctSevA;
      var pctSevB = (50 - state.skew) / 100;
      var pctMildB = 1 - pctSevB;

      var nMildA = Math.round(N * pctMildA);
      var nSevA = N - nMildA;
      var nMildB = Math.round(N * pctMildB);
      var nSevB = N - nMildB;

      var winMildA = Math.round((nMildA * state.mildA) / 100);
      var winSevA = Math.round((nSevA * state.sevA) / 100);
      var winMildB = Math.round((nMildB * state.mildB) / 100);
      var winSevB = Math.round((nSevB * state.sevB) / 100);

      var overallA = ((winMildA + winSevA) / N) * 100;
      var overallB = ((winMildB + winSevB) / N) * 100;

      // Exact Backdoor Adjustment using population proportions P(Mild), P(Severe)
      var pMildPop = (nMildA + nMildB) / (2 * N); // 0.50 here
      var pSevPop = (nSevA + nSevB) / (2 * N);    // 0.50 here
      var adjA = pMildPop * state.mildA + pSevPop * state.sevA;
      var adjB = pMildPop * state.mildB + pSevPop * state.sevB;

      var aWinsBoth = state.mildA > state.mildB && state.sevA > state.sevB;
      var bWinsBoth = state.mildB > state.mildA && state.sevB > state.sevA;
      var paradox = (aWinsBoth && overallA < overallB) || (bWinsBoth && overallB < overallA);

      return {
        N: N, nMildA: nMildA, nSevA: nSevA, nMildB: nMildB, nSevB: nSevB,
        winMildA: winMildA, winSevA: winSevA, winMildB: winMildB, winSevB: winSevB,
        overallA: overallA, overallB: overallB,
        adjA: adjA, adjB: adjB,
        aWinsBoth: aWinsBoth, bWinsBoth: bWinsBoth, paradox: paradox
      };
    }

    function buildChartSvg(sc, m) {
      var W = 640, H = 250;
      var padL = 46, padR = 16, padT = 26, padB = 46;
      var plotW = W - padL - padR;
      var plotH = H - padT - padB;

      var groups = [
        { label: sc.sub1, a: state.mildA, b: state.mildB, note: 'Subgroup 1' },
        { label: sc.sub2, a: state.sevA, b: state.sevB, note: 'Subgroup 2' },
        { label: 'Naive Overall', a: m.overallA, b: m.overallB, note: m.paradox ? 'REVERSED!' : 'Pooled', highlight: m.paradox },
        { label: 'Backdoor do(X)', a: m.adjA, b: m.adjB, note: 'True Causal' }
      ];

      var grid = '';
      for (var g = 0; g <= 5; g++) {
        var val = g * 20;
        var y = padT + (1 - val / 100) * plotH;
        grid += '<line x1="' + padL + '" y1="' + y.toFixed(1) + '" x2="' + (W - padR) + '" y2="' + y.toFixed(1) + '" stroke="var(--border)" stroke-width="1"/>';
        grid += '<text x="' + (padL - 7) + '" y="' + (y + 4).toFixed(1) + '" text-anchor="end" font-size="10.5" fill="var(--text-soft)">' + val + '%</text>';
      }

      var slotW = plotW / groups.length;
      var barW = 36;
      var gap = 8;
      var bars = '';

      groups.forEach(function (grp, i) {
        var cx = padL + (i + 0.5) * slotW;
        if (grp.highlight) {
          bars += '<rect x="' + (cx - barW - 12).toFixed(1) + '" y="' + (padT - 8) + '" width="' + ((barW + 12) * 2).toFixed(1) + '" height="' + (plotH + 14) + '" rx="8" fill="var(--bad-soft)" stroke="var(--bad-border)" stroke-width="1.5"/>';
        }
        var hA = (grp.a / 100) * plotH;
        var hB = (grp.b / 100) * plotH;
        var xA = cx - barW - gap / 2;
        var xB = cx + gap / 2;
        var yA = padT + plotH - hA;
        var yB = padT + plotH - hB;

        bars +=
          '<rect x="' + xA.toFixed(1) + '" y="' + yA.toFixed(1) + '" width="' + barW + '" height="' + hA.toFixed(1) + '" rx="4" fill="var(--causal)"/>' +
          '<text x="' + (xA + barW / 2).toFixed(1) + '" y="' + (yA - 5).toFixed(1) + '" text-anchor="middle" font-size="10.5" font-weight="700" fill="var(--causal-text)">' + fmt(grp.a, 1) + '%</text>' +
          '<rect x="' + xB.toFixed(1) + '" y="' + yB.toFixed(1) + '" width="' + barW + '" height="' + hB.toFixed(1) + '" rx="4" fill="#64748b"/>' +
          '<text x="' + (xB + barW / 2).toFixed(1) + '" y="' + (yB - 5).toFixed(1) + '" text-anchor="middle" font-size="10.5" font-weight="700" fill="var(--text-muted)">' + fmt(grp.b, 1) + '%</text>' +
          '<text x="' + cx.toFixed(1) + '" y="' + (H - 24) + '" text-anchor="middle" font-size="11.5" font-weight="700" fill="var(--text)">' + grp.label + '</text>' +
          '<text x="' + cx.toFixed(1) + '" y="' + (H - 9) + '" text-anchor="middle" font-size="10" font-weight="600" fill="' + (grp.highlight ? 'var(--bad)' : 'var(--text-soft)') + '">' + grp.note + '</text>';
      });

      return '<svg viewBox="0 0 ' + W + ' ' + H + '" role="img" aria-label="Simpson Paradox bar comparison">' +
        grid + bars +
        '<line x1="' + padL + '" y1="' + (padT + plotH) + '" x2="' + (W - padR) + '" y2="' + (padT + plotH) + '" stroke="var(--border-strong)" stroke-width="1.2"/>' +
      '</svg>';
    }

    function render() {
      var sc = SCENARIOS[state.scenario];
      var m = computeSimpson();
      var diffOverall = m.overallA - m.overallB;
      var diffCausal = m.adjA - m.adjB;

      var insightClass = m.paradox ? 'bad' : 'good';
      var insightHtml;
      if (m.paradox) {
        var subWin = m.aWinsBoth ? sc.groupA : sc.groupB;
        var subLose = m.aWinsBoth ? sc.groupB : sc.groupA;
        var mWin = m.aWinsBoth ? state.mildA : state.mildB;
        var mLose = m.aWinsBoth ? state.mildB : state.mildA;
        var sWin = m.aWinsBoth ? state.sevA : state.sevB;
        var sLose = m.aWinsBoth ? state.sevB : state.sevA;
        var ovWin = m.aWinsBoth ? m.overallA : m.overallB;
        var ovLose = m.aWinsBoth ? m.overallB : m.overallA;
        var hardPctWin = m.aWinsBoth ? (50 + state.skew) : (50 - state.skew);
        var hardPctLose = m.aWinsBoth ? (50 - state.skew) : (50 + state.skew);
        insightHtml = '<strong>Simpson\'s Paradox Active!</strong> ' + subWin + ' beats ' + subLose + ' in <strong>BOTH</strong> ' + sc.sub1 + ' (' + mWin + '% vs. ' + mLose + '%) and ' + sc.sub2 + ' (' + sWin + '% vs. ' + sLose + '%). Yet when you lump everyone together, ' + subWin + ' looks <em>worse</em> overall (' + fmt(ovWin, 1) + '% vs. ' + fmt(ovLose, 1) + '%)! Why? Because <strong>' + hardPctWin + '%</strong> of ' + subWin + ' faced ' + sc.sub2 + ', compared to only <strong>' + hardPctLose + '%</strong> of ' + subLose + '. Click <strong>Randomize (RCT)</strong> or read the <strong>Backdoor do(X)</strong> bars to restore ' + subWin + '\'s true +' + fmt(Math.abs(diffCausal), 1) + '% advantage!';
      } else {
        insightHtml = '<strong>No Reversal Right Now:</strong> Because the ' + sc.confounder + ' mix is balanced enough (skew = ' + state.skew + '%), the Naive Overall comparison (' + fmt(m.overallA, 1) + '% vs. ' + fmt(m.overallB, 1) + '%) agrees with the subgroups and with Backdoor Adjustment (' + fmt(m.adjA, 1) + '% vs. ' + fmt(m.adjB, 1) + '%). Drag the <strong>Confounder Skew</strong> slider to 30%–40% to watch the overall average flip backwards!';
      }

      container.innerHTML =
        '<div class="lab-header">' +
          '<div>' +
            '<span class="badge badge-causal">Lab 5 • Causal Inference (Ch 6 &amp; 9)</span>' +
            '<h2>Simpson\'s Paradox Interactive Sandbox</h2>' +
            '<p>Watch how an unbalanced confounder can make the better option look <em>worse</em> overall — even while it wins inside every single subgroup!</p>' +
          '</div>' +
        '</div>' +

        '<div class="lab-subtabs">' +
          Object.keys(SCENARIOS).map(function (k) {
            return '<button class="lab-subtab ' + (state.scenario === k ? 'active' : '') + '" data-simp-scen="' + k + '">' + SCENARIOS[k].name + '</button>';
          }).join('') +
        '</div>' +

        '<div class="lab-grid-2">' +
          '<div class="lab-controls-panel">' +
            '<div class="control-group">' +
              '<div class="control-label"><span>Confounder Skew</span><span class="control-val">' + (50 + state.skew) + '% / ' + (50 - state.skew) + '%</span></div>' +
              '<input type="range" id="simp-skew" min="0" max="40" step="5" value="' + state.skew + '">' +
              '<small style="color:var(--text-soft);font-size:0.77rem;">' + sc.groupA + ' gets ' + (50 + state.skew) + '% ' + sc.sub2 + '; ' + sc.groupB + ' gets ' + (50 - state.skew) + '%</small>' +
              '<div class="btn-row" style="margin-top:4px;">' +
                '<button class="btn btn-sm ' + (state.skew >= 30 ? 'active-pill' : '') + '" id="simp-preset-paradox">Classic Paradox</button>' +
                '<button class="btn btn-sm btn-causal" id="simp-preset-rct">Randomize (RCT 50/50)</button>' +
              '</div>' +
            '</div>' +

            '<div class="control-group">' +
              '<div class="control-label"><span>' + sc.sub1 + ': ' + sc.groupA + '</span><span class="control-val">' + state.mildA + '%</span></div>' +
              '<input type="range" id="simp-ma" min="50" max="99" step="1" value="' + state.mildA + '">' +
            '</div>' +
            '<div class="control-group">' +
              '<div class="control-label"><span>' + sc.sub1 + ': ' + sc.groupB + '</span><span class="control-val">' + state.mildB + '%</span></div>' +
              '<input type="range" id="simp-mb" min="50" max="99" step="1" value="' + state.mildB + '">' +
            '</div>' +
            '<div class="control-group">' +
              '<div class="control-label"><span>' + sc.sub2 + ': ' + sc.groupA + '</span><span class="control-val">' + state.sevA + '%</span></div>' +
              '<input type="range" id="simp-sa" min="20" max="90" step="1" value="' + state.sevA + '">' +
            '</div>' +
            '<div class="control-group">' +
              '<div class="control-label"><span>' + sc.sub2 + ': ' + sc.groupB + '</span><span class="control-val">' + state.sevB + '%</span></div>' +
              '<input type="range" id="simp-sb" min="20" max="90" step="1" value="' + state.sevB + '">' +
            '</div>' +
          '</div>' +

          '<div>' +
            '<div class="kpi-strip">' +
              '<div class="kpi-card"><div class="kpi-label">Paradox Status</div><div class="kpi-num" style="font-size:1.05rem;color:' + (m.paradox ? 'var(--bad)' : 'var(--good)') + ';">' + (m.paradox ? 'REVERSAL!' : 'Consistent') + '</div><div class="kpi-sub">' + (m.paradox ? 'Overall flips subgroups' : 'Overall matches subgroups') + '</div></div>' +
              '<div class="kpi-card"><div class="kpi-label">Naive Gap (A − B)</div><div class="kpi-num" style="color:' + (diffOverall < 0 ? 'var(--bad)' : 'var(--good)') + ';">' + (diffOverall >= 0 ? '+' : '') + fmt(diffOverall, 1) + '%</div><div class="kpi-sub">Confounded pooled diff</div></div>' +
              '<div class="kpi-card"><div class="kpi-label">True Causal ATE</div><div class="kpi-num" style="color:var(--causal-text);">' + (diffCausal >= 0 ? '+' : '') + fmt(diffCausal, 1) + '%</div><div class="kpi-sub">Backdoor standardized</div></div>' +
            '</div>' +

            '<div class="viz-box">' +
              '<div class="viz-title"><span>Subgroups vs. Naive Overall vs. Backdoor Adjustment</span></div>' +
              buildChartSvg(sc, m) +
              '<div class="legend-row">' +
                '<span class="legend-item"><span class="legend-swatch" style="background:var(--causal);"></span>' + sc.groupA + '</span>' +
                '<span class="legend-item"><span class="legend-swatch" style="background:#64748b;"></span>' + sc.groupB + '</span>' +
              '</div>' +
            '</div>' +

            '<div class="table-wrap" style="margin:12px 0;">' +
              '<table class="data-table">' +
                '<thead><tr><th>Stratum</th><th>' + sc.groupA + ' (Wins / Total)</th><th>' + sc.groupB + ' (Wins / Total)</th><th>Winner</th></tr></thead>' +
                '<tbody>' +
                  '<tr><td><strong>' + sc.sub1 + '</strong></td><td>' + m.winMildA + ' / ' + m.nMildA + ' = <strong>' + state.mildA + '%</strong></td><td>' + m.winMildB + ' / ' + m.nMildB + ' = <strong>' + state.mildB + '%</strong></td><td>' + (state.mildA > state.mildB ? sc.groupA : state.mildB > state.mildA ? sc.groupB : 'Tie') + '</td></tr>' +
                  '<tr><td><strong>' + sc.sub2 + '</strong></td><td>' + m.winSevA + ' / ' + m.nSevA + ' = <strong>' + state.sevA + '%</strong></td><td>' + m.winSevB + ' / ' + m.nSevB + ' = <strong>' + state.sevB + '%</strong></td><td>' + (state.sevA > state.sevB ? sc.groupA : state.sevB > state.sevA ? sc.groupB : 'Tie') + '</td></tr>' +
                  '<tr style="background:' + (m.paradox ? 'var(--bad-soft)' : 'var(--bg-subtle)') + ';"><td><strong>Naive Combined</strong></td><td>' + (m.winMildA + m.winSevA) + ' / ' + m.N + ' = <strong>' + fmt(m.overallA, 1) + '%</strong></td><td>' + (m.winMildB + m.winSevB) + ' / ' + m.N + ' = <strong>' + fmt(m.overallB, 1) + '%</strong></td><td><strong>' + (m.overallA > m.overallB ? sc.groupA : m.overallB > m.overallA ? sc.groupB : 'Tie') + '</strong></td></tr>' +
                  '<tr style="background:var(--causal-soft);"><td><strong>Backdoor do(X)</strong></td><td>0.5×' + state.mildA + '% + 0.5×' + state.sevA + '% = <strong>' + fmt(m.adjA, 1) + '%</strong></td><td>0.5×' + state.mildB + '% + 0.5×' + state.sevB + '% = <strong>' + fmt(m.adjB, 1) + '%</strong></td><td><strong>' + (m.adjA > m.adjB ? sc.groupA : m.adjB > m.adjA ? sc.groupB : 'Tie') + '</strong></td></tr>' +
                '</tbody>' +
              '</table>' +
            '</div>' +

            '<div class="insight-box ' + insightClass + '">' + insightHtml + '</div>' +
          '</div>' +
        '</div>';

      container.querySelectorAll('[data-simp-scen]').forEach(function (btn) {
        btn.addEventListener('click', function () {
          var k = btn.getAttribute('data-simp-scen');
          state.scenario = k;
          state.mildA = SCENARIOS[k].mildA;
          state.mildB = SCENARIOS[k].mildB;
          state.sevA = SCENARIOS[k].sevA;
          state.sevB = SCENARIOS[k].sevB;
          state.skew = SCENARIOS[k].skew;
          render();
        });
      });
      container.querySelector('#simp-skew').addEventListener('input', function (e) { state.skew = parseInt(e.target.value, 10); render(); });
      container.querySelector('#simp-ma').addEventListener('input', function (e) { state.mildA = parseInt(e.target.value, 10); render(); });
      container.querySelector('#simp-mb').addEventListener('input', function (e) { state.mildB = parseInt(e.target.value, 10); render(); });
      container.querySelector('#simp-sa').addEventListener('input', function (e) { state.sevA = parseInt(e.target.value, 10); render(); });
      container.querySelector('#simp-sb').addEventListener('input', function (e) { state.sevB = parseInt(e.target.value, 10); render(); });
      container.querySelector('#simp-preset-paradox').addEventListener('click', function () {
        var s = SCENARIOS[state.scenario];
        state.mildA = s.mildA; state.mildB = s.mildB; state.sevA = s.sevA; state.sevB = s.sevB; state.skew = s.skew;
        render();
      });
      container.querySelector('#simp-preset-rct').addEventListener('click', function () {
        state.skew = 0;
        render();
      });
    }

    render();
  }

  window.CAUSAL_LABS = {
    causalDag: mountCausalDagLab,
    simpsonsParadox: mountSimpsonsLab,
    _analyzeDag: analyzeDag,
    _DAG_PRESETS: DAG_PRESETS
  };
})();
