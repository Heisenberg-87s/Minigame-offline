(() => {
  'use strict';

  const IQ_STATS_KEY = 'iq180_chess_stats_v1';

  const dom = {
    wrapper: document.getElementById('iq-wrapper'),
    targetDisplay: document.getElementById('iq-target-display'),
    exprDisplay: document.getElementById('iq-expr-display'),
    evalPreview: document.getElementById('iq-eval-preview'),
    tiles: document.getElementById('iq-tiles'),
    operators: document.getElementById('iq-operators'),
    backspaceBtn: document.getElementById('iq-backspace-btn'),
    clearBtn: document.getElementById('iq-clear-btn'),
    feedback: document.getElementById('iq-feedback'),
    submitBtn: document.getElementById('iq-submit-btn'),
    overlay: document.getElementById('iq-overlay'),
    overlayDesc: document.getElementById('iq-overlay-desc'),
    overlayNextBtn: document.getElementById('iq-overlay-next-btn'),
    streak: document.getElementById('iq-streak'),
    used: document.getElementById('iq-used'),
    timer: document.getElementById('iq-timer'),
    modeBtns: document.querySelectorAll('.iq-mode-btn'),
    customBar: document.getElementById('iq-custom-bar'),
    customNums: document.getElementById('iq-custom-nums'),
    customTarget: document.getElementById('iq-custom-target'),
    customStatus: document.getElementById('iq-custom-status'),
    applyCustomBtn: document.getElementById('iq-apply-custom-btn'),
    hintBtn: document.getElementById('iq-hint-btn'),
    skipBtn: document.getElementById('iq-skip-btn'),
    solutionPanel: document.getElementById('iq-solution-panel'),
    solutionText: document.getElementById('iq-solution-text'),
    best24: document.getElementById('iq-best-24'),
    best180: document.getElementById('iq-best-180'),
    bestStreak: document.getElementById('iq-best-streak'),
    solvedCount: document.getElementById('iq-solved-count'),
    resetStatsBtn: document.getElementById('iq-reset-stats-btn'),
    newGameBtn: document.getElementById('iq-new-game-btn'),
  };

  let isActive = false;

  let iqState = {
    subMode: 'game24', // 'game24' | 'iq180' | 'custom'
    numbers: [3, 3, 8, 8],
    target: 24,
    tokens: [], // { type: 'num'|'op'|'paren', val, tileIdx? }
    usedIndices: new Set(),
    cachedSolution: null,
    streak: 0,
    elapsed: 0,
    timerId: null,
    solved: false,
  };

  let iqStats = loadStats();

  function loadStats() {
    try {
      const raw = localStorage.getItem(IQ_STATS_KEY);
      if (raw) {
        const p = JSON.parse(raw);
        return {
          best24: p.best24 ?? null,
          best180: p.best180 ?? null,
          bestStreak: Number(p.bestStreak) || 0,
          solved: Number(p.solved) || 0,
        };
      }
    } catch {
      // Ignore storage errors
    }
    return { best24: null, best180: null, bestStreak: 0, solved: 0 };
  }

  function saveStats() {
    try {
      localStorage.setItem(IQ_STATS_KEY, JSON.stringify(iqStats));
    } catch {
      // Ignore quota errors
    }
  }

  function renderStats() {
    dom.best24.textContent = iqStats.best24 !== null ? `${iqStats.best24}s` : '--';
    dom.best180.textContent = iqStats.best180 !== null ? `${iqStats.best180}s` : '--';
    dom.bestStreak.textContent = String(iqStats.bestStreak);
    dom.solvedCount.textContent = String(iqStats.solved);
  }

  // ---------------- Exact Rational + Float Hybrid Arithmetic ----------------
  function gcd(a, b) {
    a = Math.abs(a);
    b = Math.abs(b);
    while (b !== 0) {
      const t = a % b;
      a = b;
      b = t;
    }
    return a || 1;
  }

  function makeFrac(n, d = 1) {
    if (d === 0 || !Number.isFinite(n) || !Number.isFinite(d)) return null;
    if (n === 0) return { kind: 'frac', n: 0, d: 1 };
    if (d < 0) {
      n = -n;
      d = -d;
    }
    const g = gcd(n, d);
    return { kind: 'frac', n: n / g, d: d / g };
  }

  function makeFloat(v) {
    if (!Number.isFinite(v)) return null;
    const rounded = Math.round(v);
    if (Math.abs(v - rounded) < 1e-9 && Math.abs(rounded) <= 1e9) {
      return makeFrac(rounded, 1);
    }
    return { kind: 'float', v };
  }

  function toNum(val) {
    return val.kind === 'frac' ? val.n / val.d : val.v;
  }

  function toInt(val) {
    if (val.kind === 'frac') return val.d === 1 ? val.n : null;
    const r = Math.round(val.v);
    return Math.abs(val.v - r) < 1e-9 ? r : null;
  }

  function isTargetMatch(val, target) {
    if (!val) return false;
    if (val.kind === 'frac') return val.d === 1 && val.n === target;
    return Math.abs(val.v - target) < 1e-9;
  }

  function addVal(a, b) {
    if (a.kind === 'frac' && b.kind === 'frac') {
      return makeFrac(a.n * b.d + b.n * a.d, a.d * b.d);
    }
    return makeFloat(toNum(a) + toNum(b));
  }

  function subVal(a, b) {
    if (a.kind === 'frac' && b.kind === 'frac') {
      return makeFrac(a.n * b.d - b.n * a.d, a.d * b.d);
    }
    return makeFloat(toNum(a) - toNum(b));
  }

  function mulVal(a, b) {
    if (a.kind === 'frac' && b.kind === 'frac') {
      return makeFrac(a.n * b.n, a.d * b.d);
    }
    return makeFloat(toNum(a) * toNum(b));
  }

  function divVal(a, b) {
    const bv = toNum(b);
    if (bv === 0) return null;
    if (a.kind === 'frac' && b.kind === 'frac') {
      return makeFrac(a.n * b.d, a.d * b.n);
    }
    return makeFloat(toNum(a) / bv);
  }

  function powVal(base, exp) {
    const expInt = toInt(exp);
    if (base.kind === 'frac' && expInt !== null && Math.abs(expInt) <= 16) {
      if (expInt === 0) return makeFrac(1, 1);
      if (expInt > 0) {
        const pn = Math.pow(base.n, expInt);
        const pd = Math.pow(base.d, expInt);
        if (Number.isSafeInteger(pn) && Number.isSafeInteger(pd)) {
          return makeFrac(pn, pd);
        }
      } else {
        if (base.n === 0) return null;
        const pn = Math.pow(base.d, -expInt);
        const pd = Math.pow(base.n, -expInt);
        if (Number.isSafeInteger(pn) && Number.isSafeInteger(pd)) {
          return makeFrac(pn, pd);
        }
      }
    }
    return makeFloat(Math.pow(toNum(base), toNum(exp)));
  }

  function factVal(val) {
    const n = toInt(val);
    if (n === null || n < 0 || n > 12) return null;
    let res = 1;
    for (let i = 2; i <= n; i++) res *= i;
    return makeFrac(res, 1);
  }

  function sqrtVal(val) {
    const num = toNum(val);
    if (num < 0) return null;
    if (val.kind === 'frac') {
      const sn = Math.round(Math.sqrt(val.n));
      const sd = Math.round(Math.sqrt(val.d));
      if (sn * sn === val.n && sd * sd === val.d) {
        return makeFrac(sn, sd);
      }
    }
    return makeFloat(Math.sqrt(num));
  }

  function sigmaVal(val) {
    const n = toInt(val);
    if (n === null || n < 0 || n > 1000) return null;
    return makeFrac((n * (n + 1)) / 2, 1);
  }

  function formatVal(val) {
    if (!val) return '?';
    if (val.kind === 'frac') {
      if (val.d === 1) return String(val.n);
      const approx = (val.n / val.d).toFixed(2).replace(/\.?0+$/, '');
      return `${val.n}/${val.d} (${approx})`;
    }
    return Number(val.v.toFixed(4)).toString();
  }

  // ---------------- Exact Recursive Solver ----------------
  function findSolution(nums, target, allowAdvanced = false) {
    function search(list, usePow) {
      if (list.length === 1) {
        return isTargetMatch(list[0].val, target) ? list[0].expr : null;
      }

      for (let i = 0; i < list.length; i++) {
        for (let j = i + 1; j < list.length; j++) {
          const a = list[i];
          const b = list[j];
          const rest = [];
          for (let k = 0; k < list.length; k++) {
            if (k !== i && k !== j) rest.push(list[k]);
          }

          const wrap = (item) => (item.isLeaf ? item.expr : `(${item.expr})`);
          const candidates = [
            { val: addVal(a.val, b.val), expr: `${wrap(a)} + ${wrap(b)}`, isLeaf: false },
            { val: mulVal(a.val, b.val), expr: `${wrap(a)} × ${wrap(b)}`, isLeaf: false },
            { val: subVal(a.val, b.val), expr: `${wrap(a)} - ${wrap(b)}`, isLeaf: false },
            { val: subVal(b.val, a.val), expr: `${wrap(b)} - ${wrap(a)}`, isLeaf: false },
            { val: divVal(a.val, b.val), expr: `${wrap(a)} ÷ ${wrap(b)}`, isLeaf: false },
            { val: divVal(b.val, a.val), expr: `${wrap(b)} ÷ ${wrap(a)}`, isLeaf: false },
          ];

          if (usePow) {
            const ae = toInt(a.val);
            const be = toInt(b.val);
            if (be !== null && be >= 0 && be <= 6) {
              candidates.push({ val: powVal(a.val, b.val), expr: `${wrap(a)} ^ ${wrap(b)}`, isLeaf: false });
            }
            if (ae !== null && ae >= 0 && ae <= 6) {
              candidates.push({ val: powVal(b.val, a.val), expr: `${wrap(b)} ^ ${wrap(a)}`, isLeaf: false });
            }
          }

          for (const cand of candidates) {
            if (!cand.val) continue;
            rest.push(cand);
            const res = search(rest, usePow);
            if (res) return res;
            rest.pop();
          }
        }
      }
      return null;
    }

    const baseItems = nums.map((n) => ({ val: makeFrac(n, 1), expr: String(n), isLeaf: true }));
    const basic = search(baseItems, false);
    if (basic || !allowAdvanced) return basic;

    // Advanced pass: allow ^ and single unary (!, √, Σ) on leaf numbers
    const powOnly = search(baseItems, true);
    if (powOnly) return powOnly;

    for (let idx = 0; idx < nums.length; idx++) {
      const n = nums[idx];
      const v = makeFrac(n, 1);
      const variants = [
        { val: factVal(v), expr: `${n}!` },
        { val: sqrtVal(v), expr: `√${n}` },
        { val: sigmaVal(v), expr: `Σ${n}` },
      ];
      for (const vr of variants) {
        if (!vr.val) continue;
        const modItems = baseItems.map((it, i) => (i === idx ? { val: vr.val, expr: vr.expr, isLeaf: true } : it));
        const res = search(modItems, true);
        if (res) return res;
      }
    }
    return null;
  }

  // ---------------- Safe Expression Evaluator (Recursive Descent) ----------------
  function evaluateTokens(tokens) {
    if (tokens.length === 0) return null;
    let pos = 0;

    function parseExpr() {
      let left = parseTerm();
      if (!left) return null;
      while (pos < tokens.length && tokens[pos].type === 'op' && (tokens[pos].val === '+' || tokens[pos].val === '-')) {
        const op = tokens[pos++].val;
        const right = parseTerm();
        if (!right) return null;
        left = op === '+' ? addVal(left, right) : subVal(left, right);
        if (!left) return null;
      }
      return left;
    }

    function parseTerm() {
      let left = parsePower();
      if (!left) return null;
      while (pos < tokens.length && tokens[pos].type === 'op' && (tokens[pos].val === '*' || tokens[pos].val === '/')) {
        const op = tokens[pos++].val;
        const right = parsePower();
        if (!right) return null;
        left = op === '*' ? mulVal(left, right) : divVal(left, right);
        if (!left) return null;
      }
      return left;
    }

    function parsePower() {
      const base = parsePrefix();
      if (!base) return null;
      if (pos < tokens.length && tokens[pos].type === 'op' && tokens[pos].val === '^') {
        pos += 1;
        const exp = parsePower();
        if (!exp) return null;
        return powVal(base, exp);
      }
      return base;
    }

    function parsePrefix() {
      if (pos < tokens.length && tokens[pos].type === 'prefix') {
        const op = tokens[pos++].val;
        const inner = parsePrefix();
        if (!inner) return null;
        return op === '√' ? sqrtVal(inner) : sigmaVal(inner);
      }
      return parsePostfix();
    }

    function parsePostfix() {
      let val = parsePrimary();
      if (!val) return null;
      while (pos < tokens.length && tokens[pos].type === 'postfix' && tokens[pos].val === '!') {
        pos += 1;
        val = factVal(val);
        if (!val) return null;
      }
      return val;
    }

    function parsePrimary() {
      if (pos >= tokens.length) return null;
      const tok = tokens[pos];
      if (tok.type === 'num') {
        pos += 1;
        return makeFrac(tok.val, 1);
      }
      if (tok.type === 'paren' && tok.val === '(') {
        pos += 1;
        const inner = parseExpr();
        if (!inner) return null;
        if (pos >= tokens.length || tokens[pos].type !== 'paren' || tokens[pos].val !== ')') return null;
        pos += 1;
        return inner;
      }
      return null;
    }

    const result = parseExpr();
    if (!result || pos !== tokens.length) return null;
    return result;
  }

  // ---------------- Puzzle Generation ----------------
  function randInt(min, max) {
    return min + Math.floor(Math.random() * (max - min + 1));
  }

  function generatePuzzle(subMode) {
    if (subMode === 'game24') {
      for (let attempt = 0; attempt < 200; attempt++) {
        const nums = Array.from({ length: 4 }, () => randInt(1, 9));
        const sol = findSolution(nums, 24);
        if (sol) return { numbers: nums, target: 24, solution: sol };
      }
      return { numbers: [3, 3, 8, 8], target: 24, solution: '8 ÷ (3 - (8 ÷ 3))' };
    }

    // 180 IQ: 5 numbers (1..9), 2-digit target (10..99)
    for (let attempt = 0; attempt < 200; attempt++) {
      const nums = Array.from({ length: 5 }, () => randInt(1, 9));
      const target = randInt(10, 99);
      const sol = findSolution(nums, target);
      if (sol) return { numbers: nums, target, solution: sol };
    }
    return { numbers: [2, 4, 5, 7, 9], target: 73, solution: '(9 × 7) + (5 × 2)' };
  }

  function stopTimer() {
    if (iqState.timerId !== null) {
      clearInterval(iqState.timerId);
      iqState.timerId = null;
    }
  }

  function startTimer() {
    stopTimer();
    iqState.timerId = setInterval(() => {
      if (!isActive || iqState.solved) return;
      iqState.elapsed += 1;
      dom.timer.textContent = String(Math.min(999, iqState.elapsed)).padStart(3, '0');
    }, 1000);
  }

  function loadRound(numbers, target, solution) {
    iqState.numbers = numbers;
    iqState.target = target;
    iqState.cachedSolution = solution;
    iqState.tokens = [];
    iqState.usedIndices = new Set();
    iqState.elapsed = 0;
    iqState.solved = false;

    dom.targetDisplay.textContent = String(target);
    dom.timer.textContent = '000';
    dom.streak.textContent = String(iqState.streak);
    dom.overlay.classList.add('hidden');
    dom.solutionPanel.classList.add('hidden');
    dom.feedback.classList.add('hidden');

    renderTiles();
    renderExpression();

    if (isActive) startTimer();
  }

  function startNewPuzzle() {
    if (iqState.subMode === 'custom') {
      applyCustomPuzzle();
      return;
    }
    const { numbers, target, solution } = generatePuzzle(iqState.subMode);
    loadRound(numbers, target, solution);
  }

  function renderTiles() {
    dom.tiles.innerHTML = '';
    iqState.numbers.forEach((num, idx) => {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'iq-tile';
      if (iqState.usedIndices.has(idx)) {
        btn.classList.add('used');
        btn.disabled = true;
      }
      btn.textContent = String(num);
      btn.dataset.idx = String(idx);
      dom.tiles.appendChild(btn);
    });
    dom.used.textContent = `${iqState.usedIndices.size}/${iqState.numbers.length}`;
  }

  function formatOp(op) {
    if (op === '*') return '×';
    if (op === '/') return '÷';
    if (op === '-') return '−';
    return op;
  }

  function renderExpression() {
    if (iqState.tokens.length === 0) {
      dom.exprDisplay.innerHTML = '<span class="iq-placeholder">Click numbers &amp; operators...</span>';
      dom.evalPreview.textContent = '= ?';
      dom.evalPreview.classList.remove('match');
      return;
    }

    const str = iqState.tokens
      .map((t) => (t.type === 'op' ? ` ${formatOp(t.val)} ` : String(t.val)))
      .join('');
    dom.exprDisplay.textContent = str;

    const val = evaluateTokens(iqState.tokens);
    if (val) {
      dom.evalPreview.textContent = `= ${formatVal(val)}`;
      const isMatch = isTargetMatch(val, iqState.target) && iqState.usedIndices.size === iqState.numbers.length;
      dom.evalPreview.classList.toggle('match', isMatch);
    } else {
      dom.evalPreview.textContent = '= ...';
      dom.evalPreview.classList.remove('match');
    }
  }

  function showFeedback(msg) {
    dom.feedback.textContent = msg;
    dom.feedback.classList.remove('hidden');
  }

  function canAcceptValue(last) {
    return !last || last.type === 'op' || last.type === 'prefix' || (last.type === 'paren' && last.val === '(');
  }

  function canAcceptPostfixOrBinop(last) {
    return Boolean(last && (last.type === 'num' || last.type === 'postfix' || (last.type === 'paren' && last.val === ')')));
  }

  function addNumberToken(tileIdx) {
    if (iqState.solved || iqState.usedIndices.has(tileIdx)) return;
    const last = iqState.tokens[iqState.tokens.length - 1];
    if (!canAcceptValue(last)) return;

    dom.feedback.classList.add('hidden');
    iqState.usedIndices.add(tileIdx);
    iqState.tokens.push({ type: 'num', val: iqState.numbers[tileIdx], tileIdx });
    renderTiles();
    renderExpression();
  }

  function addOpOrParen(val) {
    if (iqState.solved) return;
    dom.feedback.classList.add('hidden');
    const last = iqState.tokens[iqState.tokens.length - 1];

    if (val === '(') {
      if (!canAcceptValue(last)) return;
      iqState.tokens.push({ type: 'paren', val: '(' });
    } else if (val === ')') {
      const openCount = iqState.tokens.filter((t) => t.type === 'paren' && t.val === '(').length;
      const closeCount = iqState.tokens.filter((t) => t.type === 'paren' && t.val === ')').length;
      if (openCount <= closeCount || !canAcceptPostfixOrBinop(last)) return;
      iqState.tokens.push({ type: 'paren', val: ')' });
    } else if (val === '√' || val === 'Σ') {
      if (!canAcceptValue(last)) return;
      iqState.tokens.push({ type: 'prefix', val });
    } else if (val === '!') {
      if (!canAcceptPostfixOrBinop(last)) return;
      iqState.tokens.push({ type: 'postfix', val: '!' });
    } else {
      if (!canAcceptPostfixOrBinop(last)) return;
      iqState.tokens.push({ type: 'op', val });
    }
    renderExpression();
  }

  function popToken() {
    if (iqState.solved || iqState.tokens.length === 0) return;
    dom.feedback.classList.add('hidden');
    const removed = iqState.tokens.pop();
    if (removed.type === 'num') {
      iqState.usedIndices.delete(removed.tileIdx);
      renderTiles();
    }
    renderExpression();
  }

  function clearTokens() {
    if (iqState.solved) return;
    dom.feedback.classList.add('hidden');
    iqState.tokens = [];
    iqState.usedIndices.clear();
    renderTiles();
    renderExpression();
  }

  function submitAnswer() {
    if (iqState.solved) return;
    if (iqState.usedIndices.size !== iqState.numbers.length) {
      showFeedback(`Use all ${iqState.numbers.length} numbers!`);
      return;
    }

    const val = evaluateTokens(iqState.tokens);
    if (!val) {
      showFeedback('Invalid expression');
      return;
    }

    if (!isTargetMatch(val, iqState.target)) {
      showFeedback(`Result is ${formatVal(val)}, target is ${iqState.target}`);
      return;
    }

    // Win!
    iqState.solved = true;
    stopTimer();
    iqState.streak += 1;
    dom.streak.textContent = String(iqState.streak);

    iqStats.solved += 1;
    if (iqState.streak > iqStats.bestStreak) iqStats.bestStreak = iqState.streak;

    let isNewBest = false;
    if (iqState.subMode === 'game24' && (iqStats.best24 === null || iqState.elapsed < iqStats.best24)) {
      iqStats.best24 = iqState.elapsed;
      isNewBest = true;
    } else if (iqState.subMode === 'iq180' && (iqStats.best180 === null || iqState.elapsed < iqStats.best180)) {
      iqStats.best180 = iqState.elapsed;
      isNewBest = true;
    }
    saveStats();
    renderStats();

    dom.overlayDesc.textContent = isNewBest
      ? `Solved in ${iqState.elapsed}s — New Best!`
      : `Solved in ${iqState.elapsed}s (Streak: ${iqState.streak})`;
    dom.overlay.classList.remove('hidden');
  }

  function applyCustomPuzzle() {
    const rawNums = dom.customNums.value
      .split(/[\s,]+/)
      .map((s) => s.trim())
      .filter(Boolean)
      .map(Number);

    if (rawNums.length < 2 || rawNums.length > 6 || rawNums.some((n) => !Number.isInteger(n) || n < 0 || n > 999)) {
      dom.customStatus.textContent = 'Enter 2–6 integers (0–999)';
      return;
    }

    const target = parseInt(dom.customTarget.value, 10);
    if (!Number.isInteger(target)) {
      dom.customStatus.textContent = 'Enter a valid integer target';
      return;
    }

    const sol = findSolution(rawNums, target, true);
    dom.customStatus.textContent = sol ? 'Solvable! Puzzle loaded.' : 'No exact solution found (still playable).';
    loadRound(rawNums, target, sol);
  }

  // ---------------- Event Listeners ----------------
  dom.tiles.addEventListener('click', (e) => {
    const tile = e.target.closest('.iq-tile');
    if (!tile) return;
    addNumberToken(Number(tile.dataset.idx));
  });

  dom.operators.addEventListener('click', (e) => {
    const btn = e.target.closest('.iq-op-btn[data-op]');
    if (!btn) return;
    addOpOrParen(btn.dataset.op);
  });

  dom.backspaceBtn.addEventListener('click', popToken);
  dom.clearBtn.addEventListener('click', clearTokens);
  dom.submitBtn.addEventListener('click', submitAnswer);
  dom.overlayNextBtn.addEventListener('click', startNewPuzzle);
  dom.newGameBtn.addEventListener('click', startNewPuzzle);

  dom.skipBtn.addEventListener('click', () => {
    iqState.streak = 0;
    startNewPuzzle();
  });

  dom.hintBtn.addEventListener('click', () => {
    const sol = iqState.cachedSolution ?? findSolution(iqState.numbers, iqState.target);
    dom.solutionText.textContent = sol ? `${sol} = ${iqState.target}` : 'No exact solution exists for this set.';
    dom.solutionPanel.classList.remove('hidden');
  });

  dom.modeBtns.forEach((btn) => {
    btn.addEventListener('click', () => {
      dom.modeBtns.forEach((b) => b.classList.remove('active'));
      btn.classList.add('active');
      iqState.subMode = btn.dataset.iqmode;
      if (iqState.subMode === 'custom') {
        dom.customBar.classList.remove('hidden');
        applyCustomPuzzle();
      } else {
        dom.customBar.classList.add('hidden');
        startNewPuzzle();
      }
    });
  });

  dom.applyCustomBtn.addEventListener('click', applyCustomPuzzle);

  dom.resetStatsBtn.addEventListener('click', () => {
    iqStats = { best24: null, best180: null, bestStreak: 0, solved: 0 };
    saveStats();
    renderStats();
  });

  document.addEventListener('keydown', (e) => {
    if (!isActive || iqState.solved) return;
    // Ignore typing when focused in custom input fields
    if (document.activeElement && document.activeElement.tagName === 'INPUT') return;

    if (/^[0-9]$/.test(e.key)) {
      const digit = Number(e.key);
      const idx = iqState.numbers.findIndex((n, i) => n === digit && !iqState.usedIndices.has(i));
      if (idx !== -1) addNumberToken(idx);
    } else if (['+', '-', '*', '/', '^', '!', '(', ')'].includes(e.key)) {
      e.preventDefault();
      addOpOrParen(e.key);
    } else if (e.key === 'r' || e.key === 'R') {
      e.preventDefault();
      addOpOrParen('√');
    } else if (e.key === 's' || e.key === 'S') {
      e.preventDefault();
      addOpOrParen('Σ');
    } else if (e.key === 'Backspace') {
      e.preventDefault();
      popToken();
    } else if (e.key === 'Escape') {
      e.preventDefault();
      clearTokens();
    } else if (e.key === 'Enter') {
      e.preventDefault();
      submitAnswer();
    }
  });

  window.addEventListener('app:modechange', (e) => {
    isActive = e.detail?.mode === 'iq180';
    if (isActive) {
      if (!iqState.solved && iqState.timerId === null) {
        startTimer();
      }
    } else {
      stopTimer();
    }
  });

  renderStats();
  startNewPuzzle();
})();
