/* ==========================================================================
   Ryan's Thinking Engine — Main Application Controller
   Router, Safe Offline Markdown + Math + Mermaid Renderer, Progress, Quiz
   100% offline file:// compatible, zero external dependencies
   ========================================================================== */

(function () {
  'use strict';

  // ---- Safe localStorage wrapper (handles restricted file:// origins gracefully) ----
  var STORAGE_KEY = 'ryan_thinking_engine_v1';
  function loadSavedState() {
    try {
      var raw = window.localStorage.getItem(STORAGE_KEY);
      return raw ? JSON.parse(raw) : {};
    } catch (e) {
      return {};
    }
  }
  function saveState(obj) {
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(obj));
    } catch (e) {
      // Ignore storage restrictions gracefully
    }
  }

  var saved = loadSavedState();
  var appState = {
    view: 'home',                // 'home' | 'reader' | 'labs' | 'quiz' | 'cheatsheet'
    chapterId: 'readme',
    labId: 'lln-clt',
    quizFilter: 'all',           // 'all' | 'prob' | 'causal' | 'decision'
    theme: saved.theme === 'dark' ? 'dark' : 'light',
    intuitionMode: !!saved.intuitionMode,
    completed: saved.completed || {},
    quizAnswers: saved.quizAnswers || {}
  };

  function persist() {
    saveState({
      theme: appState.theme,
      intuitionMode: appState.intuitionMode,
      completed: appState.completed,
      quizAnswers: appState.quizAnswers
    });
  }

  function getChapters() {
    return Array.isArray(window.CURRICULUM_CHAPTERS) ? window.CURRICULUM_CHAPTERS : [];
  }

  // ---- Registry of all 8 Interactive Labs ----
  var LABS_LIST = [
    { id: 'lln-clt', num: 1, pillar: 'prob', title: 'LLN & Central Limit Theorem', short: 'Lab 1: LLN & CLT', chapterId: 'ch05', mount: function (el) { window.PROB_LABS.llnClt(el); } },
    { id: 'bayes-grid', num: 2, pillar: 'prob', title: "Bayes' 1,000-Person Grid", short: 'Lab 2: Bayes Grid', chapterId: 'ch02', mount: function (el) { window.PROB_LABS.bayesGrid(el); } },
    { id: 'distributions', num: 3, pillar: 'prob', title: 'Distribution Playground', short: 'Lab 3: Distributions', chapterId: 'ch04', mount: function (el) { window.PROB_LABS.distributions(el); } },
    { id: 'causal-dag', num: 4, pillar: 'causal', title: 'Causal DAG & do(X) Surgery', short: 'Lab 4: DAG & do(X)', chapterId: 'ch07', mount: function (el) { window.CAUSAL_LABS.causalDag(el); } },
    { id: 'simpsons-paradox', num: 5, pillar: 'causal', title: "Simpson's Paradox Sandbox", short: "Lab 5: Simpson's", chapterId: 'ch06', mount: function (el) { window.CAUSAL_LABS.simpsonsParadox(el); } },
    { id: 'utility-voi', num: 6, pillar: 'decision', title: 'Utility Curve & EVPI / EVSI', short: 'Lab 6: Utility & VOI', chapterId: 'ch11', mount: function (el) { window.DECISION_LABS.utilityVoi(el); } },
    { id: 'bandit-kelly', num: 7, pillar: 'decision', title: 'Bandits & Kelly Criterion', short: 'Lab 7: Bandits & Kelly', chapterId: 'ch12', mount: function (el) { window.DECISION_LABS.banditKelly(el); } },
    { id: 'newcomb-games', num: 8, pillar: 'decision', title: 'Newcomb & 2×2 Game Matrix', short: 'Lab 8: Newcomb & Games', chapterId: 'ch13', mount: function (el) { window.DECISION_LABS.newcombGames(el); } }
  ];

  // ========================================================================
  // 24-Question Interactive Mastery Quiz (8 Prob, 8 Causal, 8 Decision)
  // ========================================================================
  var QUIZ_QUESTIONS = [
    // --- Probability (8) ---
    {
      id: 'q1', pillar: 'prob', chapter: 'Ch 1',
      prompt: 'You roll one fair 6-sided die. What is the probability of rolling an EVEN number OR a number GREATER THAN 4?',
      options: ['5/6 (≈ 83.3%)', '2/3 (≈ 66.7%)', '1/2 (50%)', '1/6 (≈ 16.7%)'],
      correct: 1,
      explain: 'Even numbers are {2, 4, 6} (3/6) and numbers > 4 are {5, 6} (2/6). Because 6 is in BOTH sets, the Addition Rule subtracts the overlap once: 3/6 + 2/6 − 1/6 = 4/6 = 2/3!'
    },
    {
      id: 'q2', pillar: 'prob', chapter: 'Ch 1',
      prompt: 'A robotics club has 6 students and needs to pick a 3-student committee (all seats are identical, so order does not matter). How many different committees are possible?',
      options: ['18', '20', '120', '216'],
      correct: 1,
      explain: 'Use Combinations C(6, 3) = 6! / (3! × 3!) = (6 × 5 × 4) / (3 × 2 × 1) = 120 / 6 = 20. (120 would be permutations where President/VP/Treasurer order mattered!)'
    },
    {
      id: 'q3', pillar: 'prob', chapter: 'Ch 2',
      prompt: 'Events A and B each have probability 0.4, and they are mutually exclusive (they can NEVER happen at the same time). Are A and B independent?',
      options: [
        'Yes — having zero overlap means they do not affect each other.',
        'No — if A happens, B becomes impossible (0% instead of 40%), so they strongly affect each other!',
        'Only if P(A) + P(B) = 1.',
        'It depends on the sample size.'
      ],
      correct: 1,
      explain: 'Classic trap! Mutually exclusive events with positive probability are NEVER independent: knowing A happened drops P(B | A) from 0.4 down to 0, and P(A ∩ B) = 0 ≠ 0.4 × 0.4 = 0.16.'
    },
    {
      id: 'q4', pillar: 'prob', chapter: 'Ch 2',
      prompt: 'In a school of 1,000 students, 10 have a rare cold (1% base rate). A test catches 90% of sick students (9 True Positives) and falsely flags 10% of the 990 healthy students (99 False Positives). If you test POSITIVE, what is your true probability of having the cold?',
      options: ['90.0%', '50.0%', '8.3% (9 out of 108)', '1.0%'],
      correct: 2,
      explain: 'Count the positive tests! Total positive results = 9 True Positives + 99 False Positives = 108 people. Only 9 / 108 = 1/12 ≈ 8.3% actually have the cold. Ignoring the 1% base rate is the Base-Rate Fallacy!'
    },
    {
      id: 'q5', pillar: 'prob', chapter: 'Ch 3',
      prompt: 'You flip 10 fair coins, EXCEPT coins #1 and #2 are secretly rigged to always land the exact same way (both Heads or both Tails, 50/50). What is the Expected Number of Heads across all 10 coins?',
      options: ['5.0 Heads', '4.5 Heads', '5.5 Heads', 'Cannot be computed because coins #1 and #2 are dependent.'],
      correct: 0,
      explain: 'Linearity of Expectation — E[X₁ + … + X₁₀] = E[X₁] + … + E[X₁₀] — ALWAYS works, even when variables are dependent! Every single coin still has a 0.5 chance of Heads, so the total expectation is 10 × 0.5 = 5.0.'
    },
    {
      id: 'q6', pillar: 'prob', chapter: 'Ch 3',
      prompt: 'Suppose human height X is modeled by a smooth continuous Normal bell curve. What is the probability that a randomly picked person is EXACTLY 160.0000000… cm tall (to infinite decimal places)?',
      options: ['About 1%', 'Equal to the height of the PDF curve at 160', '0 (zero)', '1/160'],
      correct: 2,
      explain: 'For continuous random variables, probability equals AREA under the density curve over an interval. A single exact point has width 0, so its area is 0! The height of the PDF is density, not probability.'
    },
    {
      id: 'q7', pillar: 'prob', chapter: 'Ch 4',
      prompt: 'Math quiz scores follow a Normal distribution with Mean μ = 75 and Standard Deviation σ = 5. By the 68–95–99.7 rule, roughly what percentage of students score between 65 and 85?',
      options: ['About 68%', 'About 95%', 'About 99.7%', 'About 50%'],
      correct: 1,
      explain: '65 is 75 − 2(5) = μ − 2σ, and 85 is 75 + 2(5) = μ + 2σ. Roughly 95% (precisely 95.4%) of a Normal bell curve sits within ±2 standard deviations of the mean.'
    },
    {
      id: 'q8', pillar: 'prob', chapter: 'Ch 5',
      prompt: 'Rolling 1 fair die has Standard Deviation σ ≈ 1.71. If you average 4 independent dice together, what happens to the Standard Deviation of the sample average?',
      options: [
        'It stays 1.71 because every die is the same.',
        'It shrinks by √4 = 2, becoming ≈ 0.85.',
        'It shrinks by 4, becoming ≈ 0.43.',
        'It doubles to ≈ 3.42.'
      ],
      correct: 1,
      explain: 'By the Square-Root Law (CLT), averaging n independent copies divides the standard deviation by √n: σ_avg = σ / √4 = 1.708 / 2 ≈ 0.854. That is why averaging makes measurements far more stable!'
    },

    // --- Causal Inference (8) ---
    {
      id: 'q9', pillar: 'causal', chapter: 'Ch 6',
      prompt: 'Asking "What would my grade have been if I had studied twice as long for yesterday\'s test?" belongs to which rung of Judea Pearl\'s Ladder of Causation?',
      options: [
        'Rung 1: Seeing (Association)',
        'Rung 2: Doing (Intervention)',
        'Rung 3: Imagining (Counterfactuals)',
        'None — probability alone answers it'
      ],
      correct: 2,
      explain: 'Rung 1 asks what you see P(Y | X). Rung 2 asks what happens if you act P(Y | do(X)). Rung 3 (Counterfactuals) imagines an alternate past for an event that ALREADY happened!'
    },
    {
      id: 'q10', pillar: 'causal', chapter: 'Ch 7',
      prompt: 'In the collider graph Talent (X) → Movie Star (C) ← Luck (Y), Talent and Luck start completely independent. What happens if you study ONLY Movie Stars (conditioning on C)?',
      options: [
        'Talent and Luck stay independent.',
        'A spurious negative correlation OPENS between Talent and Luck (Berkson\'s Paradox)!',
        'Talent starts causing Luck.',
        'The causal path X → Y becomes identified.'
      ],
      correct: 1,
      explain: 'A collider blocks a path by default, and CONDITIONING on it OPENS the path! Among movie stars, knowing someone had low luck is strong evidence they must have tremendous talent (explaining away).'
    },
    {
      id: 'q11', pillar: 'causal', chapter: 'Ch 7',
      prompt: 'In a causal graph: Prior Skill (Z) → Tutoring (X), Prior Skill (Z) → Grades (Y), and Tutoring (X) → Practice Quality (M) → Grades (Y). To measure the TOTAL causal effect of Tutoring on Grades, what should you control for?',
      options: [
        'Control for BOTH Z and M.',
        'Control ONLY for Prior Skill (Z) — do NOT control for mediator M!',
        'Control ONLY for Practice Quality (M).',
        'Control for nothing at all.'
      ],
      correct: 1,
      explain: 'Controlling for Z blocks the confounding fork X ← Z → Y. Controlling for mediator M would cause Overcontrol Bias by blocking the very causal pathway X → M → Y you want to measure!'
    },
    {
      id: 'q12', pillar: 'causal', chapter: 'Ch 6',
      prompt: 'Treatment A beats Treatment B for Mild patients (93% vs 87%) AND beats Treatment B for Severe patients (73% vs 69%), yet Treatment B has a higher overall recovery rate! How is this possible?',
      options: [
        'The hospital made an arithmetic error.',
        'Simpson\'s Paradox: Treatment A was given mostly to Severe patients, while Treatment B went mostly to Mild patients.',
        'Severe patients must actually recover faster than Mild patients.',
        'Percentages can never be averaged across subgroups.'
      ],
      correct: 1,
      explain: 'That is Simpson\'s Paradox! When Case Severity (a confounder) is heavily skewed toward Treatment A, the pooled average compares A\'s hard cases against B\'s easy cases and flips the true winner.'
    },
    {
      id: 'q13', pillar: 'causal', chapter: 'Ch 8',
      prompt: 'In causal graph language, WHY does a Randomized Controlled Trial (assigning Treatment X by coin flip) isolate the true causal effect of X on Y?',
      options: [
        'Because coin flips eliminate all random noise in Y.',
        'Because randomization physically snips all incoming confounder arrows into X (graph surgery do(X))!',
        'Because it guarantees every participant has identical outcomes.',
        'Because it removes the need for a control group.'
      ],
      correct: 1,
      explain: 'When a fair coin decides X, Severity, wealth, and hidden habits can no longer influence who gets X! Every arrow pointing INTO X is cut, closing all backdoor paths at once.'
    },
    {
      id: 'q14', pillar: 'causal', chapter: 'Ch 9',
      prompt: 'A school is 50% 7th graders and 50% 8th graders. With a new study guide, 80% of 7th graders pass and 60% of 8th graders pass (even though mostly 8th graders chose it). By Backdoor Adjustment, what is P(Pass | do(Study Guide))?',
      options: ['60%', '70%', '80%', '65%'],
      correct: 1,
      explain: 'Backdoor Adjustment weights each stratum\'s outcome by the TRUE population share: P(Pass | do(Guide)) = P(7th)×P(Pass | Guide, 7th) + P(8th)×P(Pass | Guide, 8th) = 0.50×80% + 0.50×60% = 40% + 30% = 70%.'
    },
    {
      id: 'q15', pillar: 'causal', chapter: 'Ch 9',
      prompt: 'Town A installed new bike lanes and daily bike trips rose from 200 to 280 (+80). A similar neighbor Town B made no change and rose from 150 to 180 (+30). Under Difference-in-Differences (parallel trends), what is the estimated causal effect of the bike lanes?',
      options: ['+100 trips', '+80 trips', '+50 trips', '+30 trips'],
      correct: 2,
      explain: 'DiD subtracts the shared background trend seen in the control town: (280 − 200) − (180 − 150) = 80 − 30 = +50 extra trips per day caused by the bike lanes.'
    },
    {
      id: 'q16', pillar: 'causal', chapter: 'Ch 10',
      prompt: 'What is the exact 3-step sequence in Pearl\'s Structural Causal Model (SCM) Counterfactual Recipe?',
      options: [
        'Randomize → Stratify → Average',
        'Abduction → Action → Prediction',
        'Prediction → Abduction → Intervention',
        'Condition → Intervene → Correlate'
      ],
      correct: 1,
      explain: '1) Abduction: use what actually happened to infer the individual\'s hidden background factors U. 2) Action: perform surgery do(X = x\') in the equations. 3) Prediction: compute the counterfactual Y using the inferred U!'
    },

    // --- Decision Theory (8) ---
    {
      id: 'q17', pillar: 'decision', chapter: 'Ch 11',
      prompt: 'A coin flip pays $100 on Heads (50%) and $0 on Tails (50%), so its Expected Monetary Value is $50. If your utility function is risk-averse U(w) = √w, what is your Certainty Equivalent (the guaranteed cash worth the exact same utility)?',
      options: ['$50', '$25', '$75', '$10'],
      correct: 1,
      explain: 'Expected Utility = 0.5×√100 + 0.5×√0 = 0.5×10 + 0 = 5 utils. What guaranteed amount w gives √w = 5? Solving w = 5² gives CE = $25! The $25 gap ($50 − $25) is your Risk Premium.'
    },
    {
      id: 'q18', pillar: 'decision', chapter: 'Ch 11',
      prompt: 'You face a decision under complete ignorance (you have NO probabilities for the future states). Which decision rule picks the action with the BEST worst-case outcome?',
      options: ['Maximax', 'Maximin', 'Expected Monetary Value', 'Kelly Criterion'],
      correct: 1,
      explain: 'Maximin ("maximize the minimum") looks at the worst possible outcome of every action and picks the safest floor. (Maximax looks at the best-case ceiling instead!)'
    },
    {
      id: 'q19', pillar: 'decision', chapter: 'Ch 12',
      prompt: 'Outdoor booth pays $100 if Sunny (60%) and $0 if Rainy (40%). Indoor booth pays $50 either way. What is the Expected Value of Perfect Information (EVPI) about the weather?',
      options: ['$0', '$10', '$20', '$80'],
      correct: 2,
      explain: 'No info: Outdoor averages 0.6×$100 = $60 vs Indoor $50 → best is $60. With a perfect crystal ball: go Outdoor if Sunny ($100) and Indoor if Rainy ($50) → 0.6×$100 + 0.4×$50 = $80. EVPI = $80 − $60 = $20!'
    },
    {
      id: 'q20', pillar: 'decision', chapter: 'Ch 12',
      prompt: 'A consultant offers you a noisy forecast report. You run Bayes\' theorem and discover that whether the report says "High" or "Low", you would STILL choose Option A. What is the Expected Value of Sample Information (EVSI) of this report?',
      options: ['$0 — never pay for info that cannot change your decision!', 'Equal to EVPI', 'Half of EVPI', 'Negative, because noise hurts decisions'],
      correct: 0,
      explain: 'Golden Rule of Value of Information: EVSI is ALWAYS ≥ 0, and equals $0 whenever no possible signal changes your optimal action. Information only earns its keep by steering your choices!'
    },
    {
      id: 'q21', pillar: 'decision', chapter: 'Ch 12',
      prompt: 'In the classic Secretary Problem (picking the single best candidate out of N unseen options arriving in random order, with no going back), roughly what fraction should you observe purely as a benchmark before choosing?',
      options: ['10%', '25%', '37% (1/e)', '50%'],
      correct: 2,
      explain: 'The optimal stopping rule explores the first 1/e ≈ 36.8% of candidates without picking anyone, then selects the very next candidate who beats everyone seen so far — winning the #1 best choice ~37% of the time!'
    },
    {
      id: 'q22', pillar: 'decision', chapter: 'Ch 13',
      prompt: 'In the Smoking Lesion puzzle, a hidden gene causes both a harmless craving (X) and an illness (Y), while X itself causes ZERO harm (X ← Gene → Y). Why does Causal Decision Theory (CDT) outperform Evidential Decision Theory (EDT) here?',
      options: [
        'CDT ignores probabilities altogether.',
        'CDT uses do(X), recognizing that resisting X will not change your hidden DNA, whereas EDT skips X just to avoid "bad news".',
        'EDT always recommends taking more risks.',
        'CDT assumes the gene does not exist.'
      ],
      correct: 1,
      explain: 'EDT conditions on P(Gene | X), confusing an informative symptom with a physical cause ("managing the news"). CDT applies Pearl\'s do(X) surgery to the backdoor arrow Gene → X and gets the right answer!'
    },
    {
      id: 'q23', pillar: 'decision', chapter: 'Ch 13',
      prompt: 'In a 2×2 game with no pure Nash equilibrium (like Penalty Kicks: Kicker Left/Right vs. Goalie Left/Right), how do you calculate your optimal Mixed-Strategy Nash probability p*?',
      options: [
        'Always pick 50/50 regardless of payoffs.',
        'Pick the probability p* that makes YOUR OPPONENT indifferent between their two actions!',
        'Pick the probability p* that maximizes your own best-case corner.',
        'Pick p* = 1 for whichever row has the highest sum.'
      ],
      correct: 1,
      explain: 'In a Mixed Nash Equilibrium, if your opponent strictly preferred Left over Right, they\'d stop mixing and exploit you! Your exact equilibrium mix p* makes your opponent\'s expected payoff equal for both choices.'
    },
    {
      id: 'q24', pillar: 'decision', chapter: 'Ch 14',
      prompt: 'You can repeatedly bet on a coin that wins 60% of the time at even 1:1 odds (win +$1 or lose −$1 per $1 bet). What is the exact Full-Kelly fraction f* of your bankroll to wager each flip?',
      options: ['60%', '40%', '20%', '10%'],
      correct: 2,
      explain: 'For even-money bets (b = 1), Kelly\'s formula is f* = p − q = 0.60 − 0.40 = 20% of your current bankroll! Betting 2× Kelly (40%+) actually destroys long-run geometric wealth despite having a positive edge.'
    }
  ];

  // ========================================================================
  // Offline LaTeX-to-HTML Prettifier (zero external dependencies)
  // ========================================================================
  function escapeHtml(str) {
    return String(str)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  function readBraced(str, startIdx) {
    // Skip leading spaces
    var i = startIdx;
    while (i < str.length && str[i] === ' ') i++;
    if (i >= str.length) return { content: '', next: i };
    if (str[i] !== '{') {
      // Single token (or \command)
      if (str[i] === '\\') {
        var m = str.slice(i).match(/^\\[a-zA-Z]+/);
        if (m) return { content: m[0], next: i + m[0].length };
      }
      return { content: str[i], next: i + 1 };
    }
    var depth = 0;
    var contentStart = i + 1;
    for (var j = i; j < str.length; j++) {
      if (str[j] === '\\' && j + 1 < str.length) { j++; continue; }
      if (str[j] === '{') depth++;
      else if (str[j] === '}') {
        depth--;
        if (depth === 0) {
          return { content: str.slice(contentStart, j), next: j + 1 };
        }
      }
    }
    return { content: str.slice(contentStart), next: str.length };
  }

  var LATEX_SYMBOLS = {
    '\\alpha': 'α', '\\beta': 'β', '\\gamma': 'γ', '\\delta': 'δ',
    '\\epsilon': 'ε', '\\varepsilon': 'ε', '\\zeta': 'ζ', '\\eta': 'η',
    '\\theta': 'θ', '\\vartheta': 'θ', '\\iota': 'ι', '\\kappa': 'κ',
    '\\lambda': 'λ', '\\mu': 'μ', '\\nu': 'ν', '\\xi': 'ξ',
    '\\pi': 'π', '\\rho': 'ρ', '\\sigma': 'σ', '\\tau': 'τ',
    '\\phi': 'φ', '\\varphi': 'φ', '\\chi': 'χ', '\\psi': 'ψ', '\\omega': 'ω',
    '\\Gamma': 'Γ', '\\Delta': 'Δ', '\\Theta': 'Θ', '\\Lambda': 'Λ',
    '\\Xi': 'Ξ', '\\Pi': 'Π', '\\Sigma': 'Σ', '\\Phi': 'Φ', '\\Psi': 'Ψ', '\\Omega': 'Ω',
    '\\mid': ' | ', '\\to': ' → ', '\\rightarrow': ' → ', '\\leftarrow': ' ← ',
    '\\leftrightarrow': ' ↔ ', '\\Rightarrow': ' ⇒ ', '\\Leftarrow': ' ⇐ ', '\\iff': ' ⇔ ',
    '\\mapsto': ' ↦ ', '\\cap': ' ∩ ', '\\cup': ' ∪ ', '\\setminus': ' \\ ',
    '\\subset': ' ⊂ ', '\\subseteq': ' ⊆ ', '\\supset': ' ⊃ ', '\\in': ' ∈ ', '\\notin': ' ∉ ',
    '\\emptyset': '∅', '\\varnothing': '∅', '\\times': ' × ', '\\cdot': ' · ',
    '\\pm': ' ± ', '\\mp': ' ∓ ', '\\div': ' ÷ ', '\\approx': ' ≈ ', '\\simeq': ' ≃ ',
    '\\equiv': ' ≡ ', '\\neq': ' ≠ ', '\\ne': ' ≠ ', '\\le': ' ≤ ', '\\leq': ' ≤ ',
    '\\ge': ' ≥ ', '\\geq': ' ≥ ', '\\ll': ' ≪ ', '\\gg': ' ≫ ',
    '\\infty': '∞', '\\sum': '∑', '\\prod': '∏', '\\int': '∫', '\\partial': '∂', '\\nabla': '∇',
    '\\forall': '∀', '\\exists': '∃', '\\neg': '¬', '\\land': ' ∧ ', '\\lor': ' ∨ ',
    '\\sim': ' ∼ ', '\\propto': ' ∝ ', '\\perp': ' ⊥ ', '\\indep': ' ⊥ ', '\\bot': ' ⊥ ',
    '\\implies': ' ⇒ ', '\\impliedby': ' ⇐ ', '\\Longrightarrow': ' ⟹ ', '\\Longleftarrow': ' ⟸ ',
    '\\longleftarrow': ' ← ', '\\longrightarrow': ' → ', '\\longleftrightarrow': ' ↔ ',
    '\\succ': ' ≻ ', '\\succeq': ' ≽ ', '\\prec': ' ≺ ', '\\preceq': ' ≼ ',
    '\\parallel': ' ‖ ', '\\bigcup': '⋃', '\\bigcap': '⋂', '\\models': ' ⊨ ', '\\vdash': ' ⊢ ',
    '\\therefore': ' ∴ ', '\\because': ' ∵ ',
    '\\ldots': '…', '\\dots': '…', '\\cdots': '⋯', '\\vdots': '⋮', '\\ddots': '⋱',
    '\\star': '★', '\\circ': '∘', '\\angle': '∠', '\\dagger': '†',
    '\\quad': '&nbsp;&nbsp;', '\\qquad': '&nbsp;&nbsp;&nbsp;&nbsp;', '\\,': '&thinsp;', '\\;': '&nbsp;', '\\!': '',
    '\\left': '', '\\right': '', '\\big': '', '\\Big': '', '\\bigg': '', '\\Bigg': '',
    '\\displaystyle': '', '\\textstyle': '', '\\scriptstyle': '',
    '\\hline': '', '\\\\': '<br>'
  };

  var DOUBLE_STRUCK = { 'E': '𝔼', 'P': 'ℙ', 'R': 'ℝ', 'N': 'ℕ', 'Z': 'ℤ', 'Q': 'ℚ', 'I': '𝕀', '1': '𝟙' };
  var CALLIGRAPHIC = { 'A': '𝒜', 'S': '𝒮', 'O': '𝒪', 'X': '𝒳', 'Y': '𝒴', 'U': '𝒰', 'V': '𝒱', 'F': 'ℱ', 'M': 'ℳ', 'D': '𝒟', 'N': '𝒩', 'L': 'ℒ' };

  function renderLatexToHtml(tex) {
    var s = String(tex || '').trim();
    // Handle \not\perp, \perp\!\!\!\perp (independence symbol), and \not\in before token loop
    s = s.replace(/\\not\s*\\perp(?:\s*\\!\s*\\!\s*\\!\s*\\perp)?/g, ' ⊥̸ ')
         .replace(/\\perp(?:\s*\\!)+\s*\\perp/g, ' ⫫ ')
         .replace(/\\not\s*\\in/g, ' ∉ ')
         .replace(/\\not\s*=/g, ' ≠ ');
    // Strip begin/end aligned/cases cleanly
    s = s.replace(/\\begin\{(aligned|align\*?|equation\*?|gather\*?)\}/g, '')
         .replace(/\\end\{(aligned|align\*?|equation\*?|gather\*?)\}/g, '')
         .replace(/\\begin\{cases\}/g, '{ ')
         .replace(/\\end\{cases\}/g, ' }');

    var out = '';
    var i = 0;
    while (i < s.length) {
      var ch = s[i];
      if (ch === '\\') {
        if (i + 1 < s.length) {
          var nxtCh = s[i + 1];
          // Spacing & non-alpha backslash commands: \,, \;, \:, \!, \|, \ (space)
          if (nxtCh === ',' || nxtCh === ':') { out += '&thinsp;'; i += 2; continue; }
          if (nxtCh === ';' || nxtCh === ' ') { out += '&nbsp;'; i += 2; continue; }
          if (nxtCh === '!') { i += 2; continue; }
          if (nxtCh === '|') { out += '‖'; i += 2; continue; }
          // Escaped punctuation: \%, \$, \{, \}, \&, \_, \#, \\
          if ('%${}&_#\\'.indexOf(nxtCh) !== -1) {
            out += nxtCh === '\\' ? '<br>' : escapeHtml(nxtCh);
            i += 2;
            continue;
          }
        }
        var cmdMatch = s.slice(i).match(/^\\[a-zA-Z]+\*?/);
        if (!cmdMatch) { i++; continue; }
        var cmd = cmdMatch[0].replace(/\*$/, '');
        var afterCmd = i + cmdMatch[0].length;

        if (cmd === '\\frac' || cmd === '\\dfrac' || cmd === '\\tfrac') {
          var num = readBraced(s, afterCmd);
          var den = readBraced(s, num.next);
          out += '<span class="m-frac"><span class="m-num">' + renderLatexToHtml(num.content) + '</span><span class="m-den">' + renderLatexToHtml(den.content) + '</span></span>';
          i = den.next;
          continue;
        }
        if (cmd === '\\binom' || cmd === '\\dbinom') {
          var top = readBraced(s, afterCmd);
          var bot = readBraced(s, top.next);
          out += '<span class="m-binom"><span class="m-paren">(</span><span class="m-stack"><span>' + renderLatexToHtml(top.content) + '</span><span>' + renderLatexToHtml(bot.content) + '</span></span><span class="m-paren">)</span></span>';
          i = bot.next;
          continue;
        }
        if (cmd === '\\sqrt') {
          var rad = readBraced(s, afterCmd);
          out += '√<span class="m-sqrt">' + renderLatexToHtml(rad.content) + '</span>';
          i = rad.next;
          continue;
        }
        if (cmd === '\\underbrace' || cmd === '\\overbrace') {
          var ubExpr = readBraced(s, afterCmd);
          var posAfter = ubExpr.next;
          while (posAfter < s.length && s[posAfter] === ' ') posAfter++;
          var noteHtml = '';
          if (posAfter < s.length && (s[posAfter] === '_' || s[posAfter] === '^')) {
            var ubNote = readBraced(s, posAfter + 1);
            noteHtml = renderLatexToHtml(ubNote.content);
            posAfter = ubNote.next;
          }
          if (noteHtml) {
            out += '<span class="m-underbrace"><span class="m-ub-expr">' + renderLatexToHtml(ubExpr.content) + '</span><span class="m-ub-sub">' + noteHtml + '</span></span>';
          } else {
            out += renderLatexToHtml(ubExpr.content);
          }
          i = posAfter;
          continue;
        }
        if (cmd === '\\stackrel') {
          var stTop = readBraced(s, afterCmd);
          var stBase = readBraced(s, stTop.next);
          out += '<span class="m-stackrel"><span class="m-st-top">' + renderLatexToHtml(stTop.content) + '</span><span class="m-st-base">' + renderLatexToHtml(stBase.content) + '</span></span>';
          i = stBase.next;
          continue;
        }
        if (cmd === '\\xrightarrow' || cmd === '\\xleftarrow') {
          var xaLbl = readBraced(s, afterCmd);
          var arrowSym = cmd === '\\xrightarrow' ? '→' : '←';
          out += ' <span class="m-stackrel"><span class="m-st-top">' + renderLatexToHtml(xaLbl.content) + '</span><span class="m-st-base">' + arrowSym + '</span></span> ';
          i = xaLbl.next;
          continue;
        }
        if (cmd === '\\underline') {
          var ulArg = readBraced(s, afterCmd);
          out += '<span style="text-decoration:underline;">' + renderLatexToHtml(ulArg.content) + '</span>';
          i = ulArg.next;
          continue;
        }
        if (cmd === '\\text' || cmd === '\\mathrm' || cmd === '\\operatorname' || cmd === '\\textrm' || cmd === '\\mathsf') {
          var arg = readBraced(s, afterCmd);
          var cleanArg = arg.content.replace(/\\([$%&_{}#])/g, '$1');
          out += '<span style="font-style:normal;font-family:var(--font-sans);font-size:0.92em;">' + escapeHtml(cleanArg) + '</span>';
          i = arg.next;
          continue;
        }
        if (cmd === '\\mathbf' || cmd === '\\boldsymbol' || cmd === '\\bm' || cmd === '\\textbf') {
          var barg = readBraced(s, afterCmd);
          var cleanBarg = cmd === '\\textbf' ? escapeHtml(barg.content.replace(/\\([$%&_{}#])/g, '$1')) : renderLatexToHtml(barg.content);
          out += '<strong>' + cleanBarg + '</strong>';
          i = barg.next;
          continue;
        }
        if (cmd === '\\textit' || cmd === '\\emph') {
          var iarg = readBraced(s, afterCmd);
          out += '<em>' + escapeHtml(iarg.content.replace(/\\([$%&_{}#])/g, '$1')) + '</em>';
          i = iarg.next;
          continue;
        }
        if (cmd === '\\mathbb') {
          var bb = readBraced(s, afterCmd);
          out += DOUBLE_STRUCK[bb.content.trim()] || ('<strong>' + escapeHtml(bb.content) + '</strong>');
          i = bb.next;
          continue;
        }
        if (cmd === '\\mathcal') {
          var mc = readBraced(s, afterCmd);
          out += CALLIGRAPHIC[mc.content.trim()] || ('<em>' + escapeHtml(mc.content) + '</em>');
          i = mc.next;
          continue;
        }
        if (cmd === '\\overline' || cmd === '\\bar') {
          var ov = readBraced(s, afterCmd);
          out += '<span class="m-overline">' + renderLatexToHtml(ov.content) + '</span>';
          i = ov.next;
          continue;
        }
        if (cmd === '\\hat' || cmd === '\\widehat') {
          var ht = readBraced(s, afterCmd);
          out += renderLatexToHtml(ht.content) + '&#770;';
          i = ht.next;
          continue;
        }
        if (cmd === '\\tilde' || cmd === '\\widetilde') {
          var tl = readBraced(s, afterCmd);
          out += renderLatexToHtml(tl.content) + '&#771;';
          i = tl.next;
          continue;
        }
        if (cmd === '\\max' || cmd === '\\min' || cmd === '\\arg' || cmd === '\\argmax' || cmd === '\\argmin' || cmd === '\\log' || cmd === '\\ln' || cmd === '\\exp' || cmd === '\\sin' || cmd === '\\cos' || cmd === '\\lim' || cmd === '\\Pr') {
          out += '<span style="font-style:normal;">' + cmd.slice(1) + '</span>';
          i = afterCmd;
          continue;
        }
        if (Object.prototype.hasOwnProperty.call(LATEX_SYMBOLS, cmd)) {
          out += LATEX_SYMBOLS[cmd];
          i = afterCmd;
          continue;
        }
        // Fallback: print clean command text without backslash
        out += escapeHtml(cmd.slice(1));
        i = afterCmd;
        continue;
      }

      if (ch === '^') {
        var sup = readBraced(s, i + 1);
        out += '<sup>' + renderLatexToHtml(sup.content) + '</sup>';
        i = sup.next;
        continue;
      }
      if (ch === '_') {
        var sub = readBraced(s, i + 1);
        out += '<sub>' + renderLatexToHtml(sub.content) + '</sub>';
        i = sub.next;
        continue;
      }
      if (ch === '{' || ch === '}') {
        i++;
        continue;
      }
      if (ch === '&') {
        out += ' ';
        i++;
        continue;
      }
      if (ch === '-') {
        out += '−';
        i++;
        continue;
      }
      out += escapeHtml(ch);
      i++;
    }
    return out;
  }

  // ========================================================================
  // Lightweight Offline Mermaid Flowchart-to-SVG Renderer
  // Handles flowchart/graph TD, TB, LR, RL with quoted labels & edge labels
  // ========================================================================
  function renderMermaidFlowchart(rawCode) {
    var lines = rawCode.split(/\r?\n/).map(function (l) { return l.trim(); }).filter(function (l) {
      return l && !l.startsWith('%%') && !/^style\s/i.test(l) && !/^classDef\s/i.test(l) && !/^class\s/i.test(l) && !/^linkStyle\s/i.test(l) && !/^subgraph\s/i.test(l) && l !== 'end';
    });
    if (lines.length === 0) return '<pre><code>' + escapeHtml(rawCode) + '</code></pre>';

    var headMatch = lines[0].match(/^(?:flowchart|graph)\s+(TD|TB|LR|RL)/i);
    if (!headMatch) {
      return '<div class="mermaid-card"><pre style="text-align:left;margin:0;"><code>' + escapeHtml(rawCode) + '</code></pre></div>';
    }
    var dir = headMatch[1].toUpperCase();
    var isHorizontal = dir === 'LR' || dir === 'RL';

    var nodes = {};     // id -> { id, label, shape }
    var nodeOrder = [];
    var edges = [];     // { from, to, label, dashed }

    function parseNodeToken(tok) {
      var t = tok.trim();
      if (!t) return null;
      // Match ID followed by optional shape brackets: (("...")), (["..."]), ["..."], ("..."), {"..."}, etc.
      var m = t.match(/^([A-Za-z0-9_]+)\s*(?:\(\("([^"]+)"\)\)|\(\["([^"]+)"\]\)|\["([^"]+)"\]|\("([^"]+)"\)|\{"([^"]+)"\}|\(\(([^)]+)\)\)|\(\[([^\]]+)\]\)|\[([^\]]+)\]|\(([^)]+)\)|\{([^}]+)\})?$/);
      if (!m) {
        var simple = t.match(/^([A-Za-z0-9_]+)/);
        if (!simple) return null;
        var sid = simple[1];
        if (!nodes[sid]) { nodes[sid] = { id: sid, label: sid, shape: 'rect' }; nodeOrder.push(sid); }
        return sid;
      }
      var id = m[1];
      var lbl = m[2] || m[3] || m[4] || m[5] || m[6] || m[7] || m[8] || m[9] || m[10] || m[11] || '';
      var shape = (m[6] || m[11]) ? 'diamond' : ((m[2] || m[3] || m[5] || m[7] || m[8] || m[10]) ? 'round' : 'rect');
      lbl = lbl.replace(/<br\s*\/?>/gi, ' / ').replace(/\\n/g, ' / ').trim();
      if (!nodes[id]) {
        nodes[id] = { id: id, label: lbl || id, shape: shape };
        nodeOrder.push(id);
      } else if (lbl) {
        nodes[id].label = lbl;
        nodes[id].shape = shape;
      }
      return id;
    }

    // Parse arrows on each line — match labeled arrows (including quoted labels containing '|') BEFORE bare arrows!
    var arrowRe = /\s*(-->\|(?:"([^"]+)"|([^|]+))\||-\.->\|(?:"([^"]+)"|([^|]+))\||==>\|(?:"([^"]+)"|([^|]+))\||--\s*([^->]+?)\s*-->|-->|-\.->|==>)\s*/g;
    for (var li = 1; li < lines.length; li++) {
      var line = lines[li].replace(/;$/, '').trim();
      if (!line) continue;
      var parts = [];
      var arrows = [];
      var lastIdx = 0;
      arrowRe.lastIndex = 0;
      var match;
      while ((match = arrowRe.exec(line)) !== null) {
        parts.push(line.slice(lastIdx, match.index).trim());
        arrows.push({
          raw: match[1],
          label: (match[2] || match[3] || match[4] || match[5] || match[6] || match[7] || match[8] || '').replace(/^"|"$/g, '').trim(),
          dashed: match[1].indexOf('-.') !== -1
        });
        lastIdx = arrowRe.lastIndex;
      }
      parts.push(line.slice(lastIdx).trim());

      if (arrows.length === 0) {
        parseNodeToken(line);
      } else {
        function splitAmpOutsideQuotes(str) {
          var res = [], cur = '', inQ = false;
          for (var ci = 0; ci < str.length; ci++) {
            var ch = str[ci];
            if (ch === '"') inQ = !inQ;
            if (ch === '&' && !inQ) { res.push(cur.trim()); cur = ''; }
            else cur += ch;
          }
          if (cur.trim()) res.push(cur.trim());
          return res;
        }
        for (var pi = 0; pi < arrows.length; pi++) {
          var fromGroup = splitAmpOutsideQuotes(parts[pi]);
          var toGroup = splitAmpOutsideQuotes(parts[pi + 1]);
          fromGroup.forEach(function (fg) {
            toGroup.forEach(function (tg) {
              var u = parseNodeToken(fg);
              var v = parseNodeToken(tg);
              if (u && v) edges.push({ from: u, to: v, label: arrows[pi].label, dashed: arrows[pi].dashed });
            });
          });
        }
      }
    }

    if (nodeOrder.length === 0 || nodeOrder.length > 24 || edges.length === 0) {
      return '<div class="mermaid-card"><pre style="text-align:left;margin:0;"><code>' + escapeHtml(rawCode) + '</code></pre></div>';
    }

    // Topological layer assignment (break cycles cleanly using nodeOrder index for back-edges)
    var orderIdx = {};
    nodeOrder.forEach(function (id, idx) { orderIdx[id] = idx; });
    var layer = {};
    nodeOrder.forEach(function (id) { layer[id] = 0; });
    for (var iter = 0; iter < nodeOrder.length; iter++) {
      var changed = false;
      edges.forEach(function (e) {
        if (e.from === e.to) return;
        // Ignore cycle-closing edge back to an earlier-declared ancestor
        if (orderIdx[e.to] < orderIdx[e.from] && layer[e.to] <= layer[e.from]) return;
        if (layer[e.to] < layer[e.from] + 1 && layer[e.from] + 1 < nodeOrder.length) {
          layer[e.to] = layer[e.from] + 1;
          changed = true;
        }
      });
      if (!changed) break;
    }

    var buckets = {};
    var maxLayer = 0;
    nodeOrder.forEach(function (id) {
      var L = layer[id];
      if (L > maxLayer) maxLayer = L;
      if (!buckets[L]) buckets[L] = [];
      buckets[L].push(id);
    });

    // Compute box positions with generous edge-aware padding so back-edges & self-loops never clip
    var hasSelfLoop = edges.some(function (e) { return e.from === e.to; });
    var hasBackEdge = edges.some(function (e) { return e.from !== e.to && layer[e.to] < layer[e.from]; });
    var boxW = 162, boxH = 50, gapX = 68, gapY = 48;
    var padL = 42, padR = 42, padT = hasSelfLoop ? 78 : 42, padB = 42;
    if (hasBackEdge && !isHorizontal) padR = 230;
    if (hasBackEdge && isHorizontal) padB = 104;

    var pos = {};
    var maxPerLayer = 1;
    for (var L2 = 0; L2 <= maxLayer; L2++) {
      var cnt = (buckets[L2] || []).length;
      if (cnt > maxPerLayer) maxPerLayer = cnt;
    }

    var W, H;
    if (isHorizontal) {
      W = padL + padR + (maxLayer + 1) * boxW + maxLayer * gapX;
      H = padT + padB + maxPerLayer * boxH + (maxPerLayer - 1) * gapY;
      var innerH = H - padT - padB;
      for (var lx = 0; lx <= maxLayer; lx++) {
        var col = buckets[lx] || [];
        var colH = col.length * boxH + (col.length - 1) * gapY;
        var startY = padT + (innerH - colH) / 2;
        var layerIdx = dir === 'RL' ? (maxLayer - lx) : lx;
        col.forEach(function (id, idx) {
          pos[id] = { x: padL + layerIdx * (boxW + gapX) + boxW / 2, y: startY + idx * (boxH + gapY) + boxH / 2 };
        });
      }
    } else {
      var contentW = Math.max(360, maxPerLayer * boxW + (maxPerLayer - 1) * gapX);
      W = padL + contentW + padR;
      H = padT + padB + (maxLayer + 1) * boxH + maxLayer * gapY;
      for (var ly = 0; ly <= maxLayer; ly++) {
        var row = buckets[ly] || [];
        var rowW = row.length * boxW + (row.length - 1) * gapX;
        var startX = padL + (contentW - rowW) / 2;
        row.forEach(function (id, idx) {
          pos[id] = { x: startX + idx * (boxW + gapX) + boxW / 2, y: padT + ly * (boxH + gapY) + boxH / 2 };
        });
      }
    }

    var markerId = 'marr-' + Math.floor(Math.random() * 1e6);
    var edgesSvg = '';
    edges.forEach(function (e) {
      var a = pos[e.from], b = pos[e.to];
      if (!a || !b) return;
      var dash = e.dashed ? 'stroke-dasharray="5,4"' : '';

      // Case 1: Self-loop (e.g. Markov Chain S -> S)
      if (e.from === e.to) {
        var lx1 = a.x - 18, ly1 = a.y - boxH / 2;
        var lx2 = a.x + 18, ly2 = a.y - boxH / 2 - 4;
        var cxL = a.x, cyL = a.y - boxH / 2 - 34;
        edgesSvg += '<path d="M ' + lx1.toFixed(1) + ' ' + ly1.toFixed(1) + ' Q ' + cxL.toFixed(1) + ' ' + cyL.toFixed(1) + ' ' + lx2.toFixed(1) + ' ' + ly2.toFixed(1) + '" fill="none" stroke="var(--text-soft)" stroke-width="2" ' + dash + ' marker-end="url(#' + markerId + ')"/>';
        if (e.label) {
          var sLbl = e.label.length > 20 ? e.label.slice(0, 18) + '…' : e.label;
          var spw = sLbl.length * 6.2 + 12;
          edgesSvg +=
            '<rect x="' + (cxL - spw / 2).toFixed(1) + '" y="' + (cyL - 6).toFixed(1) + '" width="' + spw.toFixed(1) + '" height="17" rx="4" fill="var(--bg-elevated)" stroke="var(--border)"/>' +
            '<text x="' + cxL.toFixed(1) + '" y="' + (cyL + 6).toFixed(1) + '" text-anchor="middle" font-size="10" font-weight="600" fill="var(--text-muted)">' + escapeHtml(sLbl) + '</text>';
        }
        return;
      }

      // Case 2: Back-edge (cycle returning to an earlier layer)
      var isBack = layer[e.to] < layer[e.from];
      if (isBack) {
        var bx1, by1, bx2, by2, qx, qy, lmx, lmy;
        if (isHorizontal) {
          bx1 = a.x - boxW / 2 - 2; by1 = a.y + 12;
          bx2 = b.x + boxW / 2 + 6; by2 = b.y + 12;
          qx = (bx1 + bx2) / 2; qy = Math.max(a.y, b.y) + boxH * 0.85;
          lmx = qx; lmy = (by1 + qy) / 2 + 8;
        } else {
          bx1 = a.x + boxW / 2 + 2; by1 = a.y;
          bx2 = b.x + boxW / 2 + 6; by2 = b.y;
          qx = Math.max(a.x, b.x) + boxW * 0.9; qy = (by1 + by2) / 2;
          lmx = qx - 10; lmy = qy;
        }
        edgesSvg += '<path d="M ' + bx1.toFixed(1) + ' ' + by1.toFixed(1) + ' Q ' + qx.toFixed(1) + ' ' + qy.toFixed(1) + ' ' + bx2.toFixed(1) + ' ' + by2.toFixed(1) + '" fill="none" stroke="var(--synthesis)" stroke-width="2" stroke-dasharray="5,3" marker-end="url(#' + markerId + ')"/>';
        if (e.label) {
          var bLbl = e.label.length > 24 ? e.label.slice(0, 22) + '…' : e.label;
          var bpw = bLbl.length * 6.0 + 12;
          edgesSvg +=
            '<rect x="' + (lmx - bpw / 2).toFixed(1) + '" y="' + (lmy - 9).toFixed(1) + '" width="' + bpw.toFixed(1) + '" height="17" rx="4" fill="var(--bg-elevated)" stroke="var(--border)"/>' +
            '<text x="' + lmx.toFixed(1) + '" y="' + (lmy + 3).toFixed(1) + '" text-anchor="middle" font-size="9.8" font-weight="600" fill="var(--synthesis-text)">' + escapeHtml(bLbl) + '</text>';
        }
        return;
      }

      var x1, y1, x2, y2;
      if (isHorizontal) {
        var sgn = b.x >= a.x ? 1 : -1;
        x1 = a.x + sgn * (boxW / 2 + 2);
        y1 = a.y;
        x2 = b.x - sgn * (boxW / 2 + 6);
        y2 = b.y;
      } else {
        var sgnY = b.y >= a.y ? 1 : -1;
        x1 = a.x;
        y1 = a.y + sgnY * (boxH / 2 + 2);
        x2 = b.x;
        y2 = b.y - sgnY * (boxH / 2 + 6);
      }
      edgesSvg += '<line x1="' + x1.toFixed(1) + '" y1="' + y1.toFixed(1) + '" x2="' + x2.toFixed(1) + '" y2="' + y2.toFixed(1) + '" stroke="var(--text-soft)" stroke-width="2" ' + dash + ' marker-end="url(#' + markerId + ')"/>';
      if (e.label) {
        var mx = (x1 + x2) / 2, my = (y1 + y2) / 2;
        var lblShort = e.label.length > 24 ? e.label.slice(0, 22) + '…' : e.label;
        var pw = lblShort.length * 6.0 + 12;
        edgesSvg +=
          '<rect x="' + (mx - pw / 2).toFixed(1) + '" y="' + (my - 10).toFixed(1) + '" width="' + pw.toFixed(1) + '" height="18" rx="4" fill="var(--bg-elevated)" stroke="var(--border)"/>' +
          '<text x="' + mx.toFixed(1) + '" y="' + (my + 3).toFixed(1) + '" text-anchor="middle" font-size="10" font-weight="600" fill="var(--text-muted)">' + escapeHtml(lblShort) + '</text>';
      }
    });

    function wrapLines(text, maxChars) {
      var words = text.split(/\s+/);
      var out = [];
      var cur = '';
      words.forEach(function (w) {
        if ((cur + ' ' + w).trim().length <= maxChars) {
          cur = (cur + ' ' + w).trim();
        } else {
          if (cur) out.push(cur);
          cur = w;
        }
      });
      if (cur) out.push(cur);
      return out.slice(0, 3);
    }

    var nodesSvg = '';
    nodeOrder.forEach(function (id) {
      var n = nodes[id], p = pos[id];
      var rx = n.shape === 'round' ? 20 : (n.shape === 'diamond' ? 4 : 9);
      var stroke = n.shape === 'diamond' ? 'var(--decision)' : 'var(--prob)';
      var fill = n.shape === 'diamond' ? 'var(--decision-soft)' : 'var(--bg-elevated)';
      var textLines = wrapLines(n.label, 21);
      var lineH = 13.5;
      var baseY = p.y - ((textLines.length - 1) * lineH) / 2 + 4;
      var tspans = textLines.map(function (ln, idx) {
        return '<text x="' + p.x.toFixed(1) + '" y="' + (baseY + idx * lineH).toFixed(1) + '" text-anchor="middle" font-size="11.5" font-weight="600" fill="var(--text)">' + escapeHtml(ln) + '</text>';
      }).join('');
      nodesSvg +=
        '<rect x="' + (p.x - boxW / 2).toFixed(1) + '" y="' + (p.y - boxH / 2).toFixed(1) + '" width="' + boxW + '" height="' + boxH + '" rx="' + rx + '" fill="' + fill + '" stroke="' + stroke + '" stroke-width="2"/>' +
        tspans;
    });

    var svgStyle = W > 920
      ? 'width:' + Math.round(W) + 'px;max-width:none;'
      : 'width:' + Math.round(W) + 'px;max-width:100%;';
    return '<div class="mermaid-card">' +
      '<svg viewBox="0 0 ' + Math.round(W) + ' ' + Math.round(H) + '" style="' + svgStyle + '" role="img" aria-label="Diagram">' +
        '<defs><marker id="' + markerId + '" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="6.5" markerHeight="6.5" orient="auto-start-reverse"><path d="M 0 1 L 10 5 L 0 9 z" fill="var(--text-soft)"/></marker></defs>' +
        edgesSvg + nodesSvg +
      '</svg>' +
      (W > 920 ? '<div class="mermaid-caption">Tip: Scroll sideways to view the full diagram</div>' : '') +
    '</div>';
  }

  // ========================================================================
  // Lightweight, Safe, Full-Featured Markdown-to-HTML Renderer
  // ========================================================================
  function slugifyHeading(rawText) {
    return String(rawText || '')
      .replace(/\\\$/g, '$')
      .replace(/`([^`]+)`/g, '$1')
      .replace(/\*\*([^*]+)\*\*/g, '$1')
      .replace(/\*([^*]+)\*/g, '$1')
      .replace(/\[([^\]]+)\]\([^)]+\)/g, '$1')
      .toLowerCase()
      .replace(/[^\w\s-]/g, '')
      .trim()
      .replace(/\s+/g, '-');
  }

  function resolveChapterLink(href) {
    if (!href) return null;
    var trimmed = href.trim();
    if (trimmed.startsWith('#')) {
      return { type: 'anchor', anchor: trimmed.slice(1) };
    }
    if (/interactive\/index\.html/i.test(trimmed)) return { type: 'labs' };
    var hashIdx = trimmed.indexOf('#');
    var clean = hashIdx !== -1 ? trimmed.slice(0, hashIdx) : trimmed;
    var anchor = hashIdx !== -1 ? trimmed.slice(hashIdx + 1) : '';
    if (!/\.md$/i.test(clean)) return null;
    var base = clean.split('/').pop().toLowerCase();
    var chapters = getChapters();
    for (var i = 0; i < chapters.length; i++) {
      if (chapters[i].filename && chapters[i].filename.toLowerCase() === base) {
        return { type: 'chapter', id: chapters[i].id, anchor: anchor };
      }
    }
    return null;
  }

  function renderInline(text) {
    var tokens = [];
    function stash(html) {
      var key = '@@INL' + tokens.length + '@@';
      tokens.push(html);
      return key;
    }

    var s = String(text || '');
    // 1. Protect escaped literal dollar signs \$
    s = s.replace(/\\\$/g, '@@LITDOLLAR@@');
    // 2. Inline code `...`
    s = s.replace(/`([^`\n]+)`/g, function (_, code) {
      return stash('<code>' + escapeHtml(code).replace(/@@LITDOLLAR@@/g, '$') + '</code>');
    });
    // 3. Inline LaTeX math $...$ (Pandoc/KaTeX safe rule: no space right after opening $ or before closing $)
    s = s.replace(/\$(?!\s)([^$\n]+?)(?<!\s)\$/g, function (_, tex) {
      return stash('<span class="math-inline">' + renderLatexToHtml(tex.replace(/@@LITDOLLAR@@/g, '\\$')) + '</span>');
    });
    // 4. Links [label](href)
    s = s.replace(/\[([^\]]+)\]\(([^)]+)\)/g, function (_, label, href) {
      var internal = resolveChapterLink(href);
      var cleanLabel = renderInline(label);
      if (internal && internal.type === 'anchor') {
        return stash('<a href="#' + escapeHtml(internal.anchor) + '" class="internal-anchor-link" data-scroll-anchor="' + escapeHtml(internal.anchor) + '">' + cleanLabel + '</a>');
      }
      if (internal && internal.type === 'chapter') {
        var anchorAttr = internal.anchor ? ' data-scroll-anchor="' + escapeHtml(internal.anchor) + '"' : '';
        return stash('<a href="#chapter-' + internal.id + '" class="internal-chapter-link" data-open-chapter="' + internal.id + '"' + anchorAttr + '>' + cleanLabel + '</a>');
      }
      if (internal && internal.type === 'labs') {
        return stash('<a href="#labs" class="internal-labs-link" data-open-labs="true">' + cleanLabel + '</a>');
      }
      var safeHref = /^(https?:|mailto:)/i.test(href.trim()) ? escapeHtml(href.trim()) : '#';
      return stash('<a href="' + safeHref + '" target="_blank" rel="noopener noreferrer">' + cleanLabel + '</a>');
    });

    // Escape remaining HTML safely
    s = escapeHtml(s);
    // Bold **...** and italic *...*
    s = s.replace(/\*\*([^*\n]+)\*\*/g, '<strong>$1</strong>');
    s = s.replace(/(^|[^*])\*([^*\n]+)\*(?!\*)/g, '$1<em>$2</em>');
    s = s.replace(/@@LITDOLLAR@@/g, '$');

    // Restore stashed HTML tokens (iterate in reverse in case nested)
    for (var i = tokens.length - 1; i >= 0; i--) {
      s = s.split('@@INL' + i + '@@').join(tokens[i]);
    }
    return s;
  }

  function splitTableRow(line) {
    var trimmed = line.trim();
    if (trimmed.startsWith('|')) trimmed = trimmed.slice(1);
    if (trimmed.endsWith('|')) trimmed = trimmed.slice(0, -1);
    var cells = [];
    var cur = '';
    var inCode = false;
    var inMath = false;
    for (var i = 0; i < trimmed.length; i++) {
      var c = trimmed[i];
      if (c === '\\' && i + 1 < trimmed.length && trimmed[i + 1] === '|') {
        cur += '|'; i++; continue;
      }
      if (c === '`') inCode = !inCode;
      else if (c === '$' && !inCode && (i === 0 || trimmed[i - 1] !== '\\')) inMath = !inMath;
      if (c === '|' && !inCode && !inMath) {
        cells.push(cur.trim());
        cur = '';
      } else {
        cur += c;
      }
    }
    cells.push(cur.trim());
    return cells;
  }

  function renderMarkdown(mdText) {
    if (!mdText) return '';
    var blocks = [];
    function stashBlock(html) {
      var key = '\n@@BLK' + blocks.length + '@@\n';
      blocks.push(html);
      return key;
    }

    var src = String(mdText).replace(/\r\n/g, '\n');
    // Strip any unsafe <script> tags just in case
    src = src.replace(/<script[\s\S]*?<\/script>/gi, '');

    // 1. Extract fenced code blocks (including ```mermaid)
    src = src.replace(/```([a-zA-Z0-9_-]*)\n([\s\S]*?)```/g, function (_, lang, code) {
      var l = (lang || '').toLowerCase();
      if (l === 'mermaid') {
        return stashBlock(renderMermaidFlowchart(code));
      }
      return stashBlock('<pre><code class="lang-' + escapeHtml(l || 'text') + '">' + escapeHtml(code.replace(/\n$/, '')) + '</code></pre>');
    });

    // 2. Extract <details>...</details> blocks and render their Markdown bodies recursively
    src = src.replace(/<details\b[^>]*>[\s\S]*?<\/details>/gi, function (match) {
      var sumMatch = match.match(/<summary\b[^>]*>([\s\S]*?)<\/summary>/i);
      var summaryText = sumMatch ? sumMatch[1].trim() : 'Check your thinking';
      var body = match
        .replace(/^<details\b[^>]*>/i, '')
        .replace(/<\/details>$/i, '')
        .replace(/<summary\b[^>]*>[\s\S]*?<\/summary>/i, '')
        .trim();
      return stashBlock(
        '<details class="checkpoint-box">' +
          '<summary>' + renderInline(summaryText) + '</summary>' +
          '<div class="details-body">' + renderMarkdown(body) + '</div>' +
        '</details>'
      );
    });

    // 3. Extract contiguous > blockquotes BEFORE $$...$$ extraction!
    //    That keeps display math inside Level-Up Math callouts & strips > cleanly from multi-line $$ equations.
    var preLines = src.split('\n');
    var afterBq = [];
    var bi0 = 0;
    while (bi0 < preLines.length) {
      if (/^\s*>\s?/.test(preLines[bi0])) {
        var bqLines = [];
        while (bi0 < preLines.length && /^\s*>\s?/.test(preLines[bi0])) {
          bqLines.push(preLines[bi0].replace(/^\s*>\s?/, ''));
          bi0++;
        }
        var bqRaw = bqLines.join('\n').trim();
        var firstNonEmpty = (bqRaw.split('\n').find(function (l) { return l.trim(); }) || '').trim();
        var isLevelUp = /level-up\s+math/i.test(firstNonEmpty);
        var isWarn = /watch\s+out|common\s+trap|warning|caution/i.test(firstNonEmpty);

        if (isLevelUp) {
          var headerTitle = '★ Level-Up Math (Optional Deep Dive)';
          var titleMatch = firstNonEmpty.match(/^\*\*(Level-Up\s+Math[^*]*?)\*\*\s*:?\s*(.*)$/i);
          if (titleMatch) {
            var cleanT = titleMatch[1].replace(/:\s*$/, '').trim();
            headerTitle = '★ ' + cleanT;
            var restOfFirst = titleMatch[2] || '';
            var restLines = bqRaw.split('\n').slice(1);
            bqRaw = (restOfFirst ? [restOfFirst] : []).concat(restLines).join('\n').trim();
          }
          var luInnerHtml = renderMarkdown(bqRaw);
          afterBq.push(stashBlock(
            '<div class="callout-level-up">' +
              '<div class="callout-level-up-header" role="button" tabindex="0">' +
                '<span>' + escapeHtml(headerTitle) + '</span>' +
                '<span class="callout-level-up-hint">Click to peek / fold in Intuition Mode</span>' +
              '</div>' +
              '<div class="callout-level-up-body">' + luInnerHtml + '</div>' +
            '</div>'
          ));
        } else if (isWarn) {
          afterBq.push(stashBlock('<div class="callout-warn">' + renderMarkdown(bqRaw) + '</div>'));
        } else {
          afterBq.push(stashBlock('<blockquote>' + renderMarkdown(bqRaw) + '</blockquote>'));
        }
      } else {
        afterBq.push(preLines[bi0]);
        bi0++;
      }
    }
    src = afterBq.join('\n');

    // 4. Protect escaped \$ before display math $$...$$
    src = src.replace(/\\\$/g, '@@LITDOLLAR@@');

    // 5. Display math $$...$$
    src = src.replace(/\$\$([\s\S]+?)\$\$/g, function (_, tex) {
      return stashBlock('<div class="math-display">' + renderLatexToHtml(tex.replace(/@@LITDOLLAR@@/g, '\\$')) + '</div>');
    });

    // Restore \$ back as \$ so renderInline handles it consistently
    src = src.replace(/@@LITDOLLAR@@/g, '\\$');

    // 6. Line-by-line block parser
    var lines = src.split('\n');
    var html = [];
    var idx = 0;
    var usedSlugs = {};

    while (idx < lines.length) {
      var line = lines[idx];
      var trimmed = line.trim();

      if (!trimmed) { idx++; continue; }

      // Stashed block placeholder
      var blkMatch = trimmed.match(/^@@BLK(\d+)@@$/);
      if (blkMatch) {
        html.push(blocks[parseInt(blkMatch[1], 10)]);
        idx++;
        continue;
      }

      // Horizontal rule
      if (/^([-*_])\1{2,}$/.test(trimmed)) {
        html.push('<hr>');
        idx++;
        continue;
      }

      // Headings (with GitHub-compatible anchor IDs)
      var hMatch = trimmed.match(/^(#{1,4})\s+(.+)$/);
      if (hMatch) {
        var lvl = hMatch[1].length;
        var baseSlug = slugifyHeading(hMatch[2]);
        var finalSlug = baseSlug;
        if (baseSlug) {
          if (usedSlugs[baseSlug]) {
            finalSlug = baseSlug + '-' + usedSlugs[baseSlug];
            usedSlugs[baseSlug] += 1;
          } else {
            usedSlugs[baseSlug] = 1;
          }
        }
        var idAttr = finalSlug ? ' id="' + escapeHtml(finalSlug) + '"' : '';
        html.push('<h' + lvl + idAttr + '>' + renderInline(hMatch[2]) + '</h' + lvl + '>');
        idx++;
        continue;
      }

      // Markdown Table
      if (trimmed.indexOf('|') !== -1 && idx + 1 < lines.length && /^\s*\|?\s*:?-+:?\s*(\|\s*:?-+:?\s*)+\|?\s*$/.test(lines[idx + 1])) {
        var headers = splitTableRow(lines[idx]);
        var aligns = splitTableRow(lines[idx + 1]).map(function (c) {
          if (c.startsWith(':') && c.endsWith(':')) return 'center';
          if (c.endsWith(':')) return 'right';
          return 'left';
        });
        idx += 2;
        var rowsHtml = '';
        while (idx < lines.length && lines[idx].trim() && lines[idx].indexOf('|') !== -1 && !/^@@BLK\d+@@$/.test(lines[idx].trim())) {
          var cells = splitTableRow(lines[idx]);
          rowsHtml += '<tr>' + headers.map(function (_, ci) {
            var al = aligns[ci] || 'left';
            return '<td style="text-align:' + al + ';">' + renderInline(cells[ci] || '') + '</td>';
          }).join('') + '</tr>';
          idx++;
        }
        var thHtml = headers.map(function (h, ci) {
          return '<th style="text-align:' + (aligns[ci] || 'left') + ';">' + renderInline(h) + '</th>';
        }).join('');
        html.push('<div class="table-wrap"><table><thead><tr>' + thHtml + '</tr></thead><tbody>' + rowsHtml + '</tbody></table></div>');
        continue;
      }

      // Lists (unordered - / * or ordered 1.)
      if (/^([-*+]|\d+\.)\s+/.test(trimmed)) {
        var isOrdered = /^\d+\.\s+/.test(trimmed);
        var tag = isOrdered ? 'ol' : 'ul';
        var items = [];
        while (idx < lines.length) {
          var lcur = lines[idx];
          var tcur = lcur.trim();
          if (!tcur) break;
          var itemMatch = isOrdered ? tcur.match(/^\d+\.\s+(.+)$/) : tcur.match(/^[-*+]\s+(.+)$/);
          if (itemMatch) {
            items.push(itemMatch[1]);
            idx++;
          } else if (/^\s{2,}/.test(lcur) && items.length > 0 && !/^@@BLK\d+@@$/.test(tcur)) {
            items[items.length - 1] += ' ' + tcur;
            idx++;
          } else {
            break;
          }
        }
        html.push('<' + tag + '>' + items.map(function (it) { return '<li>' + renderInline(it) + '</li>'; }).join('') + '</' + tag + '>');
        continue;
      }

      // Paragraph
      var paraLines = [];
      while (idx < lines.length) {
        var pl = lines[idx];
        var pt = pl.trim();
        if (!pt || /^@@BLK\d+@@$/.test(pt) || /^#{1,4}\s/.test(pt) || /^>\s?/.test(pt) || /^([-*_])\1{2,}$/.test(pt) || /^([-*+]|\d+\.)\s+/.test(pt)) {
          break;
        }
        if (pt.indexOf('|') !== -1 && idx + 1 < lines.length && /^\s*\|?\s*:?-+:?\s*\|/.test(lines[idx + 1])) {
          break;
        }
        paraLines.push(pt);
        idx++;
      }
      if (paraLines.length > 0) {
        html.push('<p>' + renderInline(paraLines.join(' ')) + '</p>');
      }
    }

    var finalHtml = html.join('\n');
    // Restore any inline block tokens that slipped inside
    for (var bi = blocks.length - 1; bi >= 0; bi--) {
      finalHtml = finalHtml.split('@@BLK' + bi + '@@').join(blocks[bi]);
    }
    return finalHtml;
  }

  // ========================================================================
  // UI Rendering Functions
  // ========================================================================
  function pillarLabel(p) {
    if (p === 'prob') return 'Part I • Probability';
    if (p === 'causal') return 'Part II • Causal Inference';
    if (p === 'decision') return 'Part III • Decision Theory';
    return 'Part IV • Synthesis';
  }

  function applyThemeAndMode() {
    document.body.classList.toggle('dark', appState.theme === 'dark');
    document.body.classList.toggle('intuition-mode', appState.intuitionMode);

    var themeIcon = document.getElementById('theme-icon');
    var themeLabel = document.getElementById('theme-label');
    if (themeIcon) themeIcon.innerHTML = appState.theme === 'dark' ? '&#9728;' : '&#9790;';
    if (themeLabel) themeLabel.textContent = appState.theme === 'dark' ? 'Light' : 'Dark';

    var intBtn = document.getElementById('mode-intuition-btn');
    var fullBtn = document.getElementById('mode-full-btn');
    if (intBtn) intBtn.classList.toggle('active', appState.intuitionMode);
    if (fullBtn) fullBtn.classList.toggle('active', !appState.intuitionMode);
  }

  function updateSidebar() {
    var chapters = getChapters();
    var coreChapters = chapters.filter(function (c) { return c.isCoreChapter; });
    var doneCount = coreChapters.filter(function (c) { return !!appState.completed[c.id]; }).length;
    var pct = coreChapters.length > 0 ? Math.round((doneCount / coreChapters.length) * 100) : 0;

    var pText = document.getElementById('sidebar-progress-text');
    var pBar = document.getElementById('sidebar-progress-bar');
    var pWrap = document.getElementById('sidebar-progress-bar-wrap');
    if (pText) pText.textContent = doneCount + ' / ' + coreChapters.length + ' ch';
    if (pBar) pBar.style.width = pct + '%';
    if (pWrap) pWrap.setAttribute('aria-valuenow', String(pct));

    var quizCorrect = QUIZ_QUESTIONS.filter(function (q) { return appState.quizAnswers[q.id] === q.correct; }).length;
    var qPill = document.getElementById('sidebar-quiz-pill');
    if (qPill) qPill.textContent = quizCorrect + '/24';

    // Active top nav items
    document.querySelectorAll('.sidebar-nav .nav-item[data-view]').forEach(function (btn) {
      btn.classList.toggle('active', btn.getAttribute('data-view') === appState.view);
    });

    // Build chapter groups in sidebar
    var container = document.getElementById('sidebar-chapters-nav');
    if (!container) return;

    var groups = [
      { key: 'prob', label: 'Part I: Probability', dot: 'dot-prob' },
      { key: 'causal', label: 'Part II: Causal Inference', dot: 'dot-causal' },
      { key: 'decision', label: 'Part III: Decision Theory', dot: 'dot-decision' },
      { key: 'synthesis', label: 'Part IV: Synthesis & Tools', dot: 'dot-synthesis' }
    ];

    var html = '<div class="nav-section-label">15 Chapters &amp; Companions</div>';
    groups.forEach(function (g) {
      var list = chapters.filter(function (c) { return c.pillar === g.key; });
      if (list.length === 0) return;
      html += '<div class="nav-group-header"><span class="nav-group-tag"><span class="nav-dot ' + g.dot + '"></span>' + g.label + '</span></div>';
      list.forEach(function (ch) {
        var active = appState.view === 'reader' && appState.chapterId === ch.id;
        var done = !!appState.completed[ch.id];
        html += '<button class="nav-item chapter-item pillar-' + ch.pillar + (active ? ' active' : '') + '" data-chapter-id="' + ch.id + '" type="button">' +
          '<span style="flex:1;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;">' + escapeHtml(ch.shortTitle) + '</span>' +
          (done ? '<span class="nav-check" title="Completed">✓</span>' : (ch.status === 'coming-soon' ? '<span class="nav-pill" style="font-size:0.65rem;">Draft</span>' : '')) +
        '</button>';
      });
    });

    container.innerHTML = html;
    container.querySelectorAll('[data-chapter-id]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        navigateToChapter(btn.getAttribute('data-chapter-id'));
        closeMobileSidebar();
      });
    });
  }

  function renderHomeView(main) {
    var chapters = getChapters();
    var coreChapters = chapters.filter(function (c) { return c.isCoreChapter; });
    var doneCount = coreChapters.filter(function (c) { return !!appState.completed[c.id]; }).length;
    var nextCh = coreChapters.find(function (c) { return !appState.completed[c.id]; }) || coreChapters[0];

    var chaptersGridHtml = chapters.filter(function (c) { return c.id !== 'readme'; }).map(function (ch) {
      var done = !!appState.completed[ch.id];
      return '<button class="chapter-tile" data-open-ch="' + ch.id + '" type="button">' +
        '<div class="chapter-tile-top">' +
          '<span class="badge badge-' + ch.pillar + '">' + escapeHtml(ch.badge) + '</span>' +
          (done ? '<span class="badge badge-good">✓ Done</span>' : (ch.status === 'ready' ? '<span style="font-size:0.75rem;color:var(--text-soft);">Ready</span>' : '<span class="badge badge-warn">Bundle Pending</span>')) +
        '</div>' +
        '<h4>' + escapeHtml(ch.title) + '</h4>' +
        '<p>' + escapeHtml(ch.summary) + '</p>' +
      '</button>';
    }).join('');

    var labsCardsHtml = LABS_LIST.map(function (lab) {
      return '<button class="chapter-tile" data-open-lab="' + lab.id + '" type="button">' +
        '<div class="chapter-tile-top">' +
          '<span class="badge badge-' + lab.pillar + '">Lab ' + lab.num + '</span>' +
          '<span style="font-size:0.76rem;color:var(--text-soft);">Interactive SVG</span>' +
        '</div>' +
        '<h4>' + escapeHtml(lab.title) + '</h4>' +
      '</button>';
    }).join('');

    main.innerHTML =
      '<div class="hero-banner">' +
        '<div class="hero-kicker">100% Offline Interactive Curriculum</div>' +
        '<h1>Welcome, Ryan! Build Your Complete Thinking Engine.</h1>' +
        '<p>Master <strong>Probability</strong> (what to believe), <strong>Causal Inference</strong> (what happens when you act), and <strong>Decision Theory</strong> (what to choose) — one clear story and interactive simulation at a time, with zero overwhelm.</p>' +
        '<div class="hero-actions">' +
          '<button class="btn btn-primary" id="home-start-ch">' + (doneCount > 0 ? 'Continue: ' + escapeHtml(nextCh.shortTitle) : 'Start Chapter 1') + '</button>' +
          '<button class="btn btn-prob" id="home-open-labs">Explore 8 Visual Labs</button>' +
          '<button class="btn" id="home-open-quiz">Take 24-Q Mastery Quiz</button>' +
          '<button class="btn" id="home-open-readme">Read Study Roadmap</button>' +
        '</div>' +
      '</div>' +

      '<div class="pillars-grid">' +
        '<div class="pillar-card prob">' +
          '<span class="badge badge-prob">Part I • Ch 1–5</span>' +
          '<h3>Probability Theory</h3>' +
          '<div class="pillar-question">“What should I believe?”</div>' +
          '<p>Turn uncertainty into clear numbers: counting, Bayes\' theorem, expected value, bell curves, Markov chains, and information.</p>' +
        '</div>' +
        '<div class="pillar-card causal">' +
          '<span class="badge badge-causal">Part II • Ch 6–10</span>' +
          '<h3>Causal Inference</h3>' +
          '<div class="pillar-question">“What happens if I intervene?”</div>' +
          '<p>Move beyond correlation: Simpson\'s Paradox, causal DAGs, d-separation, randomized trials, do-surgery, and counterfactuals.</p>' +
        '</div>' +
        '<div class="pillar-card decision">' +
          '<span class="badge badge-decision">Part III • Ch 11–14</span>' +
          '<h3>Decision Theory</h3>' +
          '<div class="pillar-question">“What should I actually do?”</div>' +
          '<p>Choose wisely under risk: utility curves, EVPI/EVSI, bandits, EDT vs. CDT, game theory Nash equilibria, and Kelly sizing.</p>' +
        '</div>' +
        '<div class="pillar-card synthesis">' +
          '<span class="badge badge-synthesis">Part IV • Ch 15 + Extras</span>' +
          '<h3>The Unified Engine</h3>' +
          '<div class="pillar-question">“How does it all connect?”</div>' +
          '<p>Bring all three fields together in 3 full real-world case studies, an A–Z Glossary, and a 33-problem Mastery Workbook.</p>' +
        '</div>' +
      '</div>' +

      '<div class="roadmap-section-title"><h2>8 Interactive Visual Labs</h2><button class="btn btn-sm" id="home-all-labs-btn">Open Lab Workspace →</button></div>' +
      '<div class="chapter-grid">' + labsCardsHtml + '</div>' +

      '<div class="roadmap-section-title"><h2>Complete Curriculum Roadmap (15 Chapters + Glossary + Workbook)</h2></div>' +
      '<div class="chapter-grid">' + chaptersGridHtml + '</div>';

    main.querySelector('#home-start-ch').addEventListener('click', function () {
      if (nextCh) navigateToChapter(nextCh.id);
    });
    main.querySelector('#home-open-labs').addEventListener('click', function () { navigateToLab('lln-clt'); });
    main.querySelector('#home-all-labs-btn').addEventListener('click', function () { navigateToLab('lln-clt'); });
    main.querySelector('#home-open-quiz').addEventListener('click', function () { navigateToView('quiz'); });
    main.querySelector('#home-open-readme').addEventListener('click', function () { navigateToChapter('readme'); });

    main.querySelectorAll('[data-open-ch]').forEach(function (el) {
      el.addEventListener('click', function () { navigateToChapter(el.getAttribute('data-open-ch')); });
    });
    main.querySelectorAll('[data-open-lab]').forEach(function (el) {
      el.addEventListener('click', function () { navigateToLab(el.getAttribute('data-open-lab')); });
    });
  }

  function renderReaderView(main) {
    var chapters = getChapters();
    var idx = chapters.findIndex(function (c) { return c.id === appState.chapterId; });
    if (idx === -1) idx = 0;
    var ch = chapters[idx];
    if (!ch) {
      main.innerHTML = '<div class="card"><h2>No chapters bundled yet</h2><p>Run <code>python build_chapters_bundle.py</code> to bundle the curriculum chapters.</p></div>';
      return;
    }

    var prevCh = idx > 0 ? chapters[idx - 1] : null;
    var nextCh = idx < chapters.length - 1 ? chapters[idx + 1] : null;
    var isDone = !!appState.completed[ch.id];
    var matchingLab = LABS_LIST.find(function (l) { return l.id === ch.relatedLab; });

    main.innerHTML =
      '<div class="reader-wrapper">' +
        '<div class="reader-header">' +
          '<div class="reader-meta">' +
            '<span class="badge badge-' + ch.pillar + '">' + pillarLabel(ch.pillar) + '</span>' +
            '<span class="badge" style="background:var(--bg-subtle);border:1px solid var(--border);">' + escapeHtml(ch.badge) + '</span>' +
            (matchingLab ? '<button class="btn btn-sm btn-' + matchingLab.pillar + '" id="reader-jump-lab">Launch ' + escapeHtml(matchingLab.short) + '</button>' : '') +
          '</div>' +
          '<button class="btn btn-sm ' + (isDone ? 'btn-causal' : '') + '" id="reader-toggle-done">' +
            (isDone ? '✓ Completed' : 'Mark Chapter Complete') +
          '</button>' +
        '</div>' +

        '<article class="reader-article" id="reader-article">' +
          renderMarkdown(ch.content) +
        '</article>' +

        '<div class="reader-footer-nav">' +
          (prevCh ? '<button class="btn" id="reader-prev">← ' + escapeHtml(prevCh.shortTitle) + '</button>' : '<span></span>') +
          '<button class="btn ' + (isDone ? 'btn-causal' : 'btn-primary') + '" id="reader-toggle-done-bottom">' +
            (isDone ? '✓ Chapter Completed' : 'Mark Complete & Continue') +
          '</button>' +
          (nextCh ? '<button class="btn" id="reader-next">' + escapeHtml(nextCh.shortTitle) + ' →</button>' : '<button class="btn btn-primary" id="reader-to-quiz">Take Mastery Quiz →</button>') +
        '</div>' +
      '</div>';

    // Bind peek toggle on Level-Up Math callouts
    main.querySelectorAll('.callout-level-up-header').forEach(function (hdr) {
      function togglePeek() {
        var box = hdr.parentElement;
        if (box) box.classList.toggle('peek-open');
      }
      hdr.addEventListener('click', togglePeek);
      hdr.addEventListener('keydown', function (e) {
        if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); togglePeek(); }
      });
    });

    // Bind internal chapter, in-page anchor & lab links inside rendered Markdown
    main.querySelectorAll('.internal-anchor-link').forEach(function (a) {
      a.addEventListener('click', function (e) {
        e.preventDefault();
        var slug = a.getAttribute('data-scroll-anchor');
        if (slug) {
          var target = document.getElementById(slug);
          if (target) target.scrollIntoView({ behavior: 'smooth', block: 'start' });
        }
      });
    });
    main.querySelectorAll('.internal-chapter-link').forEach(function (a) {
      a.addEventListener('click', function (e) {
        e.preventDefault();
        var targetChapter = a.getAttribute('data-open-chapter');
        var targetAnchor = a.getAttribute('data-scroll-anchor');
        navigateToChapter(targetChapter, targetAnchor);
      });
    });
    main.querySelectorAll('.internal-labs-link').forEach(function (a) {
      a.addEventListener('click', function (e) {
        e.preventDefault();
        navigateToLab('lln-clt');
      });
    });

    var labBtn = main.querySelector('#reader-jump-lab');
    if (labBtn && matchingLab) {
      labBtn.addEventListener('click', function () { navigateToLab(matchingLab.id); });
    }
    main.querySelector('#reader-toggle-done').addEventListener('click', function () {
      appState.completed[ch.id] = !appState.completed[ch.id];
      persist();
      updateSidebar();
      renderReaderView(main);
    });
    main.querySelector('#reader-toggle-done-bottom').addEventListener('click', function () {
      if (!appState.completed[ch.id]) {
        appState.completed[ch.id] = true;
        persist();
        updateSidebar();
        if (nextCh) { navigateToChapter(nextCh.id); return; }
      } else {
        appState.completed[ch.id] = false;
        persist();
        updateSidebar();
      }
      renderReaderView(main);
    });
    if (prevCh) {
      main.querySelector('#reader-prev').addEventListener('click', function () { navigateToChapter(prevCh.id); });
    }
    if (nextCh) {
      main.querySelector('#reader-next').addEventListener('click', function () { navigateToChapter(nextCh.id); });
    } else {
      var qBtn = main.querySelector('#reader-to-quiz');
      if (qBtn) qBtn.addEventListener('click', function () { navigateToView('quiz'); });
    }
  }

  function renderLabsView(main) {
    var activeLab = LABS_LIST.find(function (l) { return l.id === appState.labId; }) || LABS_LIST[0];
    var tabsHtml = LABS_LIST.map(function (l) {
      var active = l.id === activeLab.id;
      return '<button class="lab-tab-btn ' + l.pillar + (active ? ' active' : '') + '" data-select-lab="' + l.id + '" type="button">' +
        '<span class="nav-dot dot-' + l.pillar + '"></span>' +
        '<span>' + escapeHtml(l.short) + '</span>' +
      '</button>';
    }).join('');

    main.innerHTML =
      '<div class="labs-selector-bar" role="tablist" aria-label="Interactive Labs">' + tabsHtml + '</div>' +
      '<div class="lab-shell" id="lab-mount-point"></div>';

    main.querySelectorAll('[data-select-lab]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        appState.labId = btn.getAttribute('data-select-lab');
        updateBreadcrumb();
        renderLabsView(main);
      });
    });

    var mountEl = main.querySelector('#lab-mount-point');
    activeLab.mount(mountEl);
  }

  function renderQuizView(main) {
    var filter = appState.quizFilter;
    var visible = filter === 'all'
      ? QUIZ_QUESTIONS
      : QUIZ_QUESTIONS.filter(function (q) { return q.pillar === filter; });

    function statsFor(p) {
      var list = p === 'all' ? QUIZ_QUESTIONS : QUIZ_QUESTIONS.filter(function (q) { return q.pillar === p; });
      var answered = 0, correct = 0;
      list.forEach(function (q) {
        if (typeof appState.quizAnswers[q.id] === 'number') {
          answered++;
          if (appState.quizAnswers[q.id] === q.correct) correct++;
        }
      });
      return { total: list.length, answered: answered, correct: correct };
    }

    var sAll = statsFor('all'), sP = statsFor('prob'), sC = statsFor('causal'), sD = statsFor('decision');
    var letters = ['A', 'B', 'C', 'D'];

    var cardsHtml = visible.map(function (q, idx) {
      var chosen = appState.quizAnswers[q.id];
      var isAnswered = typeof chosen === 'number';
      var isRight = isAnswered && chosen === q.correct;

      var optsHtml = q.options.map(function (opt, oi) {
        var cls = '';
        if (isAnswered) {
          if (oi === q.correct) cls = 'opt-correct';
          else if (oi === chosen) cls = 'opt-wrong';
        }
        return '<button class="quiz-opt ' + cls + '" data-qid="' + q.id + '" data-oi="' + oi + '" type="button">' +
          '<span class="quiz-opt-letter">' + letters[oi] + '</span>' +
          '<span>' + escapeHtml(opt) + '</span>' +
        '</button>';
      }).join('');

      var expHtml = isAnswered
        ? '<div class="quiz-explanation ' + (isRight ? 'correct' : 'wrong') + '">' +
            '<strong>' + (isRight ? '✓ Correct!' : '✗ Not quite — here\'s why:') + '</strong> ' + escapeHtml(q.explain) +
          '</div>'
        : '';

      return '<div class="quiz-card">' +
        '<div class="quiz-q-meta">' +
          '<span class="badge badge-' + q.pillar + '">' + pillarLabel(q.pillar) + ' • ' + q.chapter + '</span>' +
          '<span style="font-size:0.8rem;color:var(--text-soft);font-weight:600;">Question ' + (idx + 1) + ' of ' + visible.length + '</span>' +
        '</div>' +
        '<p class="quiz-q-text">' + escapeHtml(q.prompt) + '</p>' +
        '<div class="quiz-options">' + optsHtml + '</div>' +
        expHtml +
      '</div>';
    }).join('');

    main.innerHTML =
      '<div class="quiz-header-bar">' +
        '<div>' +
          '<h1 style="margin:0 0 4px;font-size:1.65rem;">Interactive 24-Question Mastery Quiz</h1>' +
          '<p style="margin:0;color:var(--text-muted);font-size:0.93rem;">Test your intuition across Probability, Causal Inference, and Decision Theory with instant step-by-step explanations.</p>' +
        '</div>' +
        '<button class="btn btn-sm" id="quiz-reset-btn">Reset All Answers</button>' +
      '</div>' +

      '<div class="kpi-strip">' +
        '<div class="kpi-card"><div class="kpi-label">Overall Score</div><div class="kpi-num" style="color:var(--synthesis-text);">' + sAll.correct + ' / ' + sAll.total + '</div><div class="kpi-sub">' + sAll.answered + ' answered</div></div>' +
        '<div class="kpi-card"><div class="kpi-label">Probability</div><div class="kpi-num" style="color:var(--prob-text);">' + sP.correct + ' / ' + sP.total + '</div><div class="kpi-sub">Ch 1–5</div></div>' +
        '<div class="kpi-card"><div class="kpi-label">Causal Inference</div><div class="kpi-num" style="color:var(--causal-text);">' + sC.correct + ' / ' + sC.total + '</div><div class="kpi-sub">Ch 6–10</div></div>' +
        '<div class="kpi-card"><div class="kpi-label">Decision Theory</div><div class="kpi-num" style="color:var(--decision-text);">' + sD.correct + ' / ' + sD.total + '</div><div class="kpi-sub">Ch 11–14</div></div>' +
      '</div>' +

      '<div class="quiz-filters" style="margin-bottom:18px;">' +
        '<button class="btn btn-sm ' + (filter === 'all' ? 'active-pill' : '') + '" data-qfilter="all">All 24 Questions</button>' +
        '<button class="btn btn-sm ' + (filter === 'prob' ? 'active-pill' : '') + '" data-qfilter="prob">Probability (8)</button>' +
        '<button class="btn btn-sm ' + (filter === 'causal' ? 'active-pill' : '') + '" data-qfilter="causal">Causal Inference (8)</button>' +
        '<button class="btn btn-sm ' + (filter === 'decision' ? 'active-pill' : '') + '" data-qfilter="decision">Decision Theory (8)</button>' +
      '</div>' +
      cardsHtml;

    main.querySelectorAll('[data-qfilter]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        appState.quizFilter = btn.getAttribute('data-qfilter');
        renderQuizView(main);
      });
    });
    main.querySelectorAll('.quiz-opt').forEach(function (btn) {
      btn.addEventListener('click', function () {
        var qid = btn.getAttribute('data-qid');
        var oi = parseInt(btn.getAttribute('data-oi'), 10);
        appState.quizAnswers[qid] = oi;
        persist();
        updateSidebar();
        renderQuizView(main);
      });
    });
    main.querySelector('#quiz-reset-btn').addEventListener('click', function () {
      appState.quizAnswers = {};
      persist();
      updateSidebar();
      renderQuizView(main);
    });
  }

  function renderCheatSheetView(main) {
    main.innerHTML =
      '<div class="quiz-header-bar">' +
        '<div>' +
          '<h1 style="margin:0 0 4px;font-size:1.65rem;">Quick Visual Cheat Sheet</h1>' +
          '<p style="margin:0;color:var(--text-muted);font-size:0.93rem;">Every core equation and rule of thumb in one calm glance — no jargon overload.</p>' +
        '</div>' +
        '<div class="btn-row">' +
          '<button class="btn btn-sm btn-primary" id="cs-open-glossary">Open Full A–Z Glossary</button>' +
          '<button class="btn btn-sm" id="cs-open-workbook">Open 33-Problem Workbook</button>' +
        '</div>' +
      '</div>' +

      '<div class="cheat-grid">' +
        '<div class="cheat-card prob">' +
          '<span class="badge badge-prob" style="margin-bottom:8px;">Part I • What Should I Believe?</span>' +
          '<h3>Probability Cheat Sheet</h3>' +
          '<div class="cheat-item"><span class="cheat-formula">P(A ∪ B) = P(A) + P(B) − P(A ∩ B)</span><span class="cheat-desc">Addition Rule: never double-count the overlap!</span></div>' +
          '<div class="cheat-item"><span class="cheat-formula">P(H | E) = P(E | H)·P(H) / P(E)</span><span class="cheat-desc">Bayes\' Theorem: Posterior Odds = Prior Odds × Bayes Factor.</span></div>' +
          '<div class="cheat-item"><span class="cheat-formula">𝔼[X + Y] = 𝔼[X] + 𝔼[Y]</span><span class="cheat-desc">Linearity of Expectation — works EVEN when X and Y are dependent!</span></div>' +
          '<div class="cheat-item"><span class="cheat-formula">Var(X) = 𝔼[(X − μ)²] = 𝔼[X²] − (𝔼[X])²</span><span class="cheat-desc">Spread squared; Standard Deviation σ = √Var(X).</span></div>' +
          '<div class="cheat-item"><span class="cheat-formula">SD(Sample Mean) = σ / √n</span><span class="cheat-desc">CLT &amp; Square-Root Law: averages morph into a narrower bell curve.</span></div>' +
          '<div class="cheat-item"><span class="cheat-formula">H(X) = −∑ p(x) log₂ p(x)</span><span class="cheat-desc">Shannon Entropy: average surprise in bits.</span></div>' +
        '</div>' +

        '<div class="cheat-card causal">' +
          '<span class="badge badge-causal" style="margin-bottom:8px;">Part II • What Happens If I Act?</span>' +
          '<h3>Causal Inference Cheat Sheet</h3>' +
          '<div class="cheat-item"><span class="cheat-formula">Rung 1: P(Y | X)  vs  Rung 2: P(Y | do(X))  vs  Rung 3: Y<sub>x\'</sub></span><span class="cheat-desc">Seeing ≠ Doing ≠ Imagining what would have happened.</span></div>' +
          '<div class="cheat-item"><span class="cheat-formula">Chain (→•→) &amp; Fork (←•→)</span><span class="cheat-desc">OPEN by default; Controlling/Conditioning BLOCKS them.</span></div>' +
          '<div class="cheat-item"><span class="cheat-formula">Collider (→•←)</span><span class="cheat-desc">BLOCKED by default; Controlling on it (or its child!) OPENS bias!</span></div>' +
          '<div class="cheat-item"><span class="cheat-formula">ATE = 𝔼[Y(1) − Y(0)]</span><span class="cheat-desc">Average Treatment Effect across potential outcomes.</span></div>' +
          '<div class="cheat-item"><span class="cheat-formula">P(Y | do(x)) = ∑<sub>z</sub> P(Y | x, z) · P(z)</span><span class="cheat-desc">Backdoor Adjustment Formula (blocks all backdoor paths via Z).</span></div>' +
          '<div class="cheat-item"><span class="cheat-formula">Abduction → Action → Prediction</span><span class="cheat-desc">Pearl\'s 3-Step Counterfactual Recipe inside an SCM.</span></div>' +
        '</div>' +

        '<div class="cheat-card decision">' +
          '<span class="badge badge-decision" style="margin-bottom:8px;">Part III • What Should I Do?</span>' +
          '<h3>Decision Theory Cheat Sheet</h3>' +
          '<div class="cheat-item"><span class="cheat-formula">EU(a) = ∑ P(s | do(a)) · U(outcome(a, s))</span><span class="cheat-desc">Causal Expected Utility unites Probability, Causality &amp; Values!</span></div>' +
          '<div class="cheat-item"><span class="cheat-formula">Risk Premium = EMV − CE</span><span class="cheat-desc">Positive for concave (risk-averse) utility; $0 for linear utility.</span></div>' +
          '<div class="cheat-item"><span class="cheat-formula">0 ≤ EVSI ≤ EVPI = EV(Crystal Ball) − EV(No Info)</span><span class="cheat-desc">Never pay more than EVSI for a noisy test or EVPI for perfect truth.</span></div>' +
          '<div class="cheat-item"><span class="cheat-formula">Secretary Rule: Explore 1/e ≈ 37%</span><span class="cheat-desc">Watch 37% as baseline, then pick the first option beating all prior ones.</span></div>' +
          '<div class="cheat-item"><span class="cheat-formula">Kelly Fraction: f* = (b·p − q) / b</span><span class="cheat-desc">Maximizes compound geometric wealth; Half-Kelly cuts swings in half!</span></div>' +
          '<div class="cheat-item"><span class="cheat-formula">Mixed Nash: Make Opponent Indifferent</span><span class="cheat-desc">Choose your mixing probability so neither rival option beats the other.</span></div>' +
        '</div>' +
      '</div>' +

      '<div class="card">' +
        '<h3 style="margin-top:0;">Which Tool Do I Reach For? (The 3-Step Thinking Loop)</h3>' +
        '<div class="table-wrap" style="margin-bottom:0;">' +
          '<table class="data-table">' +
            '<thead><tr><th>Your Question</th><th>Field to Reach For</th><th>Go-To Tool</th></tr></thead>' +
            '<tbody>' +
              '<tr><td>"I saw a surprising clue — how likely is my hypothesis now?"</td><td><span class="badge badge-prob">Probability</span></td><td>Bayes\' Theorem (1,000-Person Grid or Odds Form)</td></tr>' +
              '<tr><td>"Two things move together in data — does X really CAUSE Y?"</td><td><span class="badge badge-causal">Causal Inference</span></td><td>Draw a DAG, check Backdoor paths, RCT / Backdoor / DiD / IV</td></tr>' +
              '<tr><td>"I know the risks and causal effects — which option should I pick?"</td><td><span class="badge badge-decision">Decision Theory</span></td><td>Utility Curve + Decision Tree (Causal Expected Utility)</td></tr>' +
              '<tr><td>"Should I buy more data / run another test before deciding?"</td><td><span class="badge badge-decision">Decision Theory</span></td><td>Compute EVSI — buy ONLY if Cost &lt; EVSI!</td></tr>' +
              '<tr><td>"Someone else is actively reacting to my strategy!"</td><td><span class="badge badge-decision">Game Theory</span></td><td>2×2 Matrix: check Dominance, Best Responses, Pure &amp; Mixed Nash</td></tr>' +
            '</tbody>' +
          '</table>' +
        '</div>' +
      '</div>';

    main.querySelector('#cs-open-glossary').addEventListener('click', function () { navigateToChapter('glossary'); });
    main.querySelector('#cs-open-workbook').addEventListener('click', function () { navigateToChapter('workbook'); });
  }

  function updateBreadcrumb() {
    var el = document.getElementById('topbar-breadcrumb');
    if (!el) return;
    if (appState.view === 'home') { el.textContent = 'Home & Roadmap'; return; }
    if (appState.view === 'quiz') { el.textContent = 'Mastery Quiz (24 Questions)'; return; }
    if (appState.view === 'cheatsheet') { el.textContent = 'Quick Cheat Sheet'; return; }
    if (appState.view === 'labs') {
      var lab = LABS_LIST.find(function (l) { return l.id === appState.labId; });
      el.textContent = 'Interactive Labs / ' + (lab ? lab.title : '');
      return;
    }
    if (appState.view === 'reader') {
      var ch = getChapters().find(function (c) { return c.id === appState.chapterId; });
      el.textContent = ch ? (ch.badge + ' — ' + ch.title) : 'Chapter Reader';
    }
  }

  function renderCurrentView() {
    var main = document.getElementById('main-content');
    if (!main) return;
    updateBreadcrumb();
    updateSidebar();
    if (appState.view === 'home') renderHomeView(main);
    else if (appState.view === 'reader') renderReaderView(main);
    else if (appState.view === 'labs') renderLabsView(main);
    else if (appState.view === 'quiz') renderQuizView(main);
    else if (appState.view === 'cheatsheet') renderCheatSheetView(main);
    window.scrollTo({ top: 0, behavior: 'auto' });
  }

  function navigateToView(view) {
    appState.view = view;
    renderCurrentView();
    closeMobileSidebar();
  }

  function navigateToChapter(chapterId, anchorSlug) {
    appState.view = 'reader';
    appState.chapterId = chapterId;
    renderCurrentView();
    if (anchorSlug) {
      var targetEl = document.getElementById(anchorSlug);
      if (targetEl) targetEl.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  }

  function navigateToLab(labId) {
    appState.view = 'labs';
    appState.labId = labId;
    renderCurrentView();
  }

  // ---- Mobile Sidebar Helpers ----
  function openMobileSidebar() {
    var sb = document.getElementById('sidebar');
    var bd = document.getElementById('sidebar-backdrop');
    if (sb) sb.classList.add('open');
    if (bd) bd.classList.add('open');
  }
  function closeMobileSidebar() {
    var sb = document.getElementById('sidebar');
    var bd = document.getElementById('sidebar-backdrop');
    if (sb) sb.classList.remove('open');
    if (bd) bd.classList.remove('open');
  }

  // ---- Boot ----
  function init() {
    applyThemeAndMode();

    var brandBtn = document.getElementById('brand-home-btn');
    if (brandBtn) brandBtn.addEventListener('click', function () { navigateToView('home'); });

    document.querySelectorAll('.sidebar-nav .nav-item[data-view]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        navigateToView(btn.getAttribute('data-view'));
      });
    });

    var openBtn = document.getElementById('sidebar-open-btn');
    var closeBtn = document.getElementById('sidebar-close-btn');
    var backdrop = document.getElementById('sidebar-backdrop');
    if (openBtn) openBtn.addEventListener('click', openMobileSidebar);
    if (closeBtn) closeBtn.addEventListener('click', closeMobileSidebar);
    if (backdrop) backdrop.addEventListener('click', closeMobileSidebar);

    var intBtn = document.getElementById('mode-intuition-btn');
    var fullBtn = document.getElementById('mode-full-btn');
    if (intBtn) intBtn.addEventListener('click', function () {
      appState.intuitionMode = true;
      persist();
      applyThemeAndMode();
    });
    if (fullBtn) fullBtn.addEventListener('click', function () {
      appState.intuitionMode = false;
      persist();
      applyThemeAndMode();
    });

    var themeBtn = document.getElementById('theme-toggle-btn');
    if (themeBtn) themeBtn.addEventListener('click', function () {
      appState.theme = appState.theme === 'dark' ? 'light' : 'dark';
      persist();
      applyThemeAndMode();
    });

    renderCurrentView();
  }

  // Export internals cleanly for QA & testing
  window.THINKING_ENGINE = {
    renderMarkdown: renderMarkdown,
    renderLatexToHtml: renderLatexToHtml,
    renderMermaidFlowchart: renderMermaidFlowchart,
    QUIZ_QUESTIONS: QUIZ_QUESTIONS,
    LABS_LIST: LABS_LIST,
    navigateToView: navigateToView,
    navigateToChapter: navigateToChapter,
    navigateToLab: navigateToLab
  };

  if (typeof document !== 'undefined') {
    if (document.readyState === 'loading') {
      document.addEventListener('DOMContentLoaded', init);
    } else {
      init();
    }
  }
})();
