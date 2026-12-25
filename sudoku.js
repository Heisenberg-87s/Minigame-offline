(() => {
  'use strict';

  const SUDOKU_DIFFS = {
    easy: { givens: 40 },
    medium: { givens: 32 },
    hard: { givens: 25 },
  };

  const SUDOKU_STATS_KEY = 'sudoku_chess_stats_v1';

  const dom = {
    modeBtns: document.querySelectorAll('.mode-btn'),
    brandIcon: document.getElementById('brand-icon'),
    brandTitle: document.getElementById('brand-title'),
    msWrapper: document.getElementById('board-wrapper'),
    msSidebar: document.getElementById('ms-sidebar'),
    sWrapper: document.getElementById('sudoku-wrapper'),
    sSidebar: document.getElementById('sudoku-sidebar'),
    board: document.getElementById('sudoku-board'),
    mistakes: document.getElementById('sudoku-mistakes'),
    remaining: document.getElementById('sudoku-remaining'),
    timer: document.getElementById('sudoku-timer'),
    diffBtns: document.querySelectorAll('.s-diff-btn'),
    notesBtn: document.getElementById('sudoku-notes-btn'),
    notesState: document.getElementById('notes-state'),
    hintBtn: document.getElementById('sudoku-hint-btn'),
    eraseBtn: document.getElementById('sudoku-erase-btn'),
    numpad: document.getElementById('sudoku-numpad'),
    numBtns: document.querySelectorAll('.num-btn'),
    newGameBtn: document.getElementById('sudoku-new-game-btn'),
    overlay: document.getElementById('sudoku-overlay'),
    overlayDesc: document.getElementById('sudoku-overlay-desc'),
    overlayRetryBtn: document.getElementById('sudoku-overlay-retry-btn'),
    bestEasy: document.getElementById('s-best-easy'),
    bestMedium: document.getElementById('s-best-medium'),
    bestHard: document.getElementById('s-best-hard'),
    solvedCount: document.getElementById('s-solved-count'),
    resetStatsBtn: document.getElementById('sudoku-reset-stats-btn'),
  };

  let activeMode = 'minesweeper';

  let sState = {
    diff: 'easy',
    solution: [],
    puzzle: [],
    board: [],
    notes: [],
    cellEls: [],
    selected: null, // [r, c]
    notesMode: false,
    mistakes: 0,
    elapsed: 0,
    timerId: null,
    solved: false,
  };

  let sStats = loadStats();

  function loadStats() {
    try {
      const raw = localStorage.getItem(SUDOKU_STATS_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        return {
          best: {
            easy: parsed.best?.easy ?? null,
            medium: parsed.best?.medium ?? null,
            hard: parsed.best?.hard ?? null,
          },
          solved: Number(parsed.solved) || 0,
        };
      }
    } catch {
      // Ignore storage errors
    }
    return { best: { easy: null, medium: null, hard: null }, solved: 0 };
  }

  function saveStats() {
    try {
      localStorage.setItem(SUDOKU_STATS_KEY, JSON.stringify(sStats));
    } catch {
      // Ignore quota errors
    }
  }

  function renderStats() {
    dom.bestEasy.textContent = sStats.best.easy !== null ? `${sStats.best.easy}s` : '--';
    dom.bestMedium.textContent = sStats.best.medium !== null ? `${sStats.best.medium}s` : '--';
    dom.bestHard.textContent = sStats.best.hard !== null ? `${sStats.best.hard}s` : '--';
    dom.solvedCount.textContent = String(sStats.solved);
  }

  function stopTimer() {
    if (sState.timerId !== null) {
      clearInterval(sState.timerId);
      sState.timerId = null;
    }
  }

  function startTimer() {
    stopTimer();
    sState.timerId = setInterval(() => {
      if (activeMode !== 'sudoku' || sState.solved) return;
      sState.elapsed += 1;
      dom.timer.textContent = String(Math.min(999, sState.elapsed)).padStart(3, '0');
    }, 1000);
  }

  function updateSudokuScale() {
    if (!dom.sWrapper || dom.sWrapper.classList.contains('hidden')) return;
    const availW = Math.max(240, dom.sWrapper.clientWidth - 20);
    const availH = Math.max(240, dom.sWrapper.clientHeight - 20);
    const cellSize = Math.max(28, Math.min(76, Math.floor(Math.min(availW / 9, availH / 9))));
    document.documentElement.style.setProperty('--sudoku-cell-size', `${cellSize}px`);
  }

  // ---------------- Sudoku Generator & Solver ----------------
  function shuffle(arr) {
    for (let i = arr.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [arr[i], arr[j]] = [arr[j], arr[i]];
    }
    return arr;
  }

  function isValidPlacement(grid, r, c, num) {
    for (let i = 0; i < 9; i++) {
      if (grid[r][i] === num || grid[i][c] === num) return false;
    }
    const br = Math.floor(r / 3) * 3;
    const bc = Math.floor(c / 3) * 3;
    for (let dr = 0; dr < 3; dr++) {
      for (let dc = 0; dc < 3; dc++) {
        if (grid[br + dr][bc + dc] === num) return false;
      }
    }
    return true;
  }

  function fillGrid(grid) {
    for (let r = 0; r < 9; r++) {
      for (let c = 0; c < 9; c++) {
        if (grid[r][c] !== 0) continue;
        const nums = shuffle([1, 2, 3, 4, 5, 6, 7, 8, 9]);
        for (const num of nums) {
          if (isValidPlacement(grid, r, c, num)) {
            grid[r][c] = num;
            if (fillGrid(grid)) return true;
            grid[r][c] = 0;
          }
        }
        return false;
      }
    }
    return true;
  }

  function countSolutions(grid, limit = 2) {
    let bestR = -1;
    let bestC = -1;
    let bestCandidates = null;

    // MRV heuristic for fast uniqueness check
    for (let r = 0; r < 9; r++) {
      for (let c = 0; c < 9; c++) {
        if (grid[r][c] !== 0) continue;
        const candidates = [];
        for (let n = 1; n <= 9; n++) {
          if (isValidPlacement(grid, r, c, n)) candidates.push(n);
        }
        if (candidates.length === 0) return 0;
        if (bestCandidates === null || candidates.length < bestCandidates.length) {
          bestR = r;
          bestC = c;
          bestCandidates = candidates;
          if (candidates.length === 1) break;
        }
      }
      if (bestCandidates && bestCandidates.length === 1) break;
    }

    if (bestR === -1) return 1;

    let count = 0;
    for (const num of bestCandidates) {
      grid[bestR][bestC] = num;
      count += countSolutions(grid, limit - count);
      grid[bestR][bestC] = 0;
      if (count >= limit) break;
    }
    return count;
  }

  function generatePuzzle(targetGivens) {
    const solution = Array.from({ length: 9 }, () => Array(9).fill(0));
    fillGrid(solution);

    const puzzle = solution.map((row) => row.slice());
    const positions = [];
    for (let r = 0; r < 9; r++) {
      for (let c = 0; c < 9; c++) {
        positions.push([r, c]);
      }
    }
    shuffle(positions);

    let givens = 81;
    for (const [r, c] of positions) {
      if (givens <= targetGivens) break;
      const backup = puzzle[r][c];
      puzzle[r][c] = 0;

      const copy = puzzle.map((row) => row.slice());
      if (countSolutions(copy, 2) !== 1) {
        puzzle[r][c] = backup;
      } else {
        givens -= 1;
      }
    }

    return { solution, puzzle };
  }

  // ---------------- Board Rendering & Interaction ----------------
  function initSudoku(diff) {
    sState.diff = diff;
    sState.solved = false;
    sState.mistakes = 0;
    sState.elapsed = 0;
    sState.selected = null;

    const { solution, puzzle } = generatePuzzle(SUDOKU_DIFFS[diff].givens);
    sState.solution = solution;
    sState.puzzle = puzzle;
    sState.board = puzzle.map((row) => row.slice());
    sState.notes = Array.from({ length: 9 }, () =>
      Array.from({ length: 9 }, () => new Set())
    );

    dom.mistakes.textContent = '0';
    dom.timer.textContent = '000';
    dom.overlay.classList.add('hidden');

    buildSudokuBoard();
    updateSudokuScale();
    refreshAllCells();
    if (activeMode === 'sudoku') {
      startTimer();
    }
  }

  function buildSudokuBoard() {
    dom.board.innerHTML = '';
    const fragment = document.createDocumentFragment();
    sState.cellEls = Array.from({ length: 9 }, () => Array(9));

    for (let r = 0; r < 9; r++) {
      for (let c = 0; c < 9; c++) {
        const cell = document.createElement('button');
        cell.type = 'button';
        cell.className = 's-cell';
        cell.dataset.r = String(r);
        cell.dataset.c = String(c);

        const boxParity = (Math.floor(r / 3) + Math.floor(c / 3)) % 2 === 1;
        if (boxParity) cell.classList.add('box-alt');
        if (c === 2 || c === 5) cell.classList.add('box-right');
        if (r === 2 || r === 5) cell.classList.add('box-bottom');

        sState.cellEls[r][c] = cell;
        fragment.appendChild(cell);
      }
    }

    dom.board.appendChild(fragment);
  }

  function refreshAllCells() {
    const sel = sState.selected;
    const selVal = sel ? sState.board[sel[0]][sel[1]] : 0;
    const counts = Array(10).fill(0);
    let emptyCount = 0;

    for (let r = 0; r < 9; r++) {
      for (let c = 0; c < 9; c++) {
        const val = sState.board[r][c];
        const isGiven = sState.puzzle[r][c] !== 0;
        const el = sState.cellEls[r][c];

        el.classList.remove('selected', 'peer', 'same-num', 'given', 'user-val', 'error');
        el.innerHTML = '';

        if (val !== 0) {
          counts[val] += 1;
          el.textContent = String(val);
          el.classList.add(isGiven ? 'given' : 'user-val');
          if (!isGiven && val !== sState.solution[r][c]) {
            el.classList.add('error');
          }
        } else {
          emptyCount += 1;
          const cellNotes = sState.notes[r][c];
          if (cellNotes.size > 0) {
            const gridEl = document.createElement('div');
            gridEl.className = 'notes-grid';
            for (let n = 1; n <= 9; n++) {
              const span = document.createElement('span');
              span.className = 'note-item';
              span.textContent = cellNotes.has(n) ? String(n) : '';
              gridEl.appendChild(span);
            }
            el.appendChild(gridEl);
          }
        }

        if (sel) {
          const [sr, sc] = sel;
          const sameBox =
            Math.floor(r / 3) === Math.floor(sr / 3) &&
            Math.floor(c / 3) === Math.floor(sc / 3);
          if (r === sr && c === sc) {
            el.classList.add('selected');
          } else if (r === sr || c === sc || sameBox) {
            el.classList.add('peer');
          }
          if (selVal !== 0 && val === selVal && !(r === sr && c === sc)) {
            el.classList.add('same-num');
          }
        }
      }
    }

    dom.remaining.textContent = String(emptyCount);
    dom.numBtns.forEach((btn) => {
      const n = Number(btn.dataset.num);
      btn.classList.toggle('completed', counts[n] >= 9);
    });
  }

  function clearPeerNotes(r, c, num) {
    const br = Math.floor(r / 3) * 3;
    const bc = Math.floor(c / 3) * 3;
    for (let i = 0; i < 9; i++) {
      sState.notes[r][i].delete(num);
      sState.notes[i][c].delete(num);
    }
    for (let dr = 0; dr < 3; dr++) {
      for (let dc = 0; dc < 3; dc++) {
        sState.notes[br + dr][bc + dc].delete(num);
      }
    }
  }

  function checkSudokuWin() {
    for (let r = 0; r < 9; r++) {
      for (let c = 0; c < 9; c++) {
        if (sState.board[r][c] !== sState.solution[r][c]) return false;
      }
    }

    sState.solved = true;
    stopTimer();
    sStats.solved += 1;
    let isNewBest = false;
    if (sStats.best[sState.diff] === null || sState.elapsed < sStats.best[sState.diff]) {
      sStats.best[sState.diff] = sState.elapsed;
      isNewBest = true;
    }
    saveStats();
    renderStats();

    dom.overlayDesc.textContent = isNewBest
      ? `Solved in ${sState.elapsed}s — New Best!`
      : `Solved in ${sState.elapsed}s`;
    dom.overlay.classList.remove('hidden');
    return true;
  }

  function inputNumber(num) {
    if (activeMode !== 'sudoku' || sState.solved || !sState.selected) return;
    const [r, c] = sState.selected;
    if (sState.puzzle[r][c] !== 0) return;

    if (sState.notesMode) {
      if (sState.board[r][c] !== 0) return;
      const cellNotes = sState.notes[r][c];
      if (cellNotes.has(num)) {
        cellNotes.delete(num);
      } else {
        cellNotes.add(num);
      }
      refreshAllCells();
      return;
    }

    if (sState.board[r][c] === num) {
      sState.board[r][c] = 0;
    } else {
      sState.board[r][c] = num;
      sState.notes[r][c].clear();
      if (num !== sState.solution[r][c]) {
        sState.mistakes += 1;
        dom.mistakes.textContent = String(sState.mistakes);
      } else {
        clearPeerNotes(r, c, num);
      }
    }

    refreshAllCells();
    checkSudokuWin();
  }

  function eraseSelected() {
    if (activeMode !== 'sudoku' || sState.solved || !sState.selected) return;
    const [r, c] = sState.selected;
    if (sState.puzzle[r][c] !== 0) return;

    sState.board[r][c] = 0;
    sState.notes[r][c].clear();
    refreshAllCells();
  }

  function giveHint() {
    if (activeMode !== 'sudoku' || sState.solved) return;
    let target = null;

    if (sState.selected) {
      const [sr, sc] = sState.selected;
      if (sState.puzzle[sr][sc] === 0 && sState.board[sr][sc] !== sState.solution[sr][sc]) {
        target = [sr, sc];
      }
    }

    if (!target) {
      for (let r = 0; r < 9 && !target; r++) {
        for (let c = 0; c < 9; c++) {
          if (sState.board[r][c] !== sState.solution[r][c]) {
            target = [r, c];
            break;
          }
        }
      }
    }

    if (!target) return;
    const [r, c] = target;
    const val = sState.solution[r][c];
    sState.board[r][c] = val;
    sState.notes[r][c].clear();
    clearPeerNotes(r, c, val);
    sState.selected = [r, c];
    refreshAllCells();
    checkSudokuWin();
  }

  function toggleNotesMode() {
    sState.notesMode = !sState.notesMode;
    dom.notesBtn.classList.toggle('active', sState.notesMode);
    dom.notesState.textContent = sState.notesMode ? 'ON' : 'OFF';
  }

  // ---------------- Event Listeners ----------------
  dom.board.addEventListener('click', (e) => {
    const cell = e.target.closest('.s-cell');
    if (!cell) return;
    sState.selected = [Number(cell.dataset.r), Number(cell.dataset.c)];
    refreshAllCells();
  });

  dom.numpad.addEventListener('click', (e) => {
    const btn = e.target.closest('.num-btn');
    if (!btn) return;
    inputNumber(Number(btn.dataset.num));
  });

  dom.notesBtn.addEventListener('click', toggleNotesMode);
  dom.hintBtn.addEventListener('click', giveHint);
  dom.eraseBtn.addEventListener('click', eraseSelected);
  dom.newGameBtn.addEventListener('click', () => initSudoku(sState.diff));
  dom.overlayRetryBtn.addEventListener('click', () => initSudoku(sState.diff));

  dom.diffBtns.forEach((btn) => {
    btn.addEventListener('click', () => {
      dom.diffBtns.forEach((b) => b.classList.remove('active'));
      btn.classList.add('active');
      initSudoku(btn.dataset.sdiff);
    });
  });

  dom.resetStatsBtn.addEventListener('click', () => {
    sStats = { best: { easy: null, medium: null, hard: null }, solved: 0 };
    saveStats();
    renderStats();
  });

  document.addEventListener('keydown', (e) => {
    if (activeMode !== 'sudoku' || sState.solved) return;
    if (e.key >= '1' && e.key <= '9') {
      inputNumber(Number(e.key));
    } else if (e.key === 'Backspace' || e.key === 'Delete' || e.key === '0') {
      eraseSelected();
    } else if (e.key === 'n' || e.key === 'N') {
      toggleNotesMode();
    } else if (sState.selected && ['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(e.key)) {
      e.preventDefault();
      let [r, c] = sState.selected;
      if (e.key === 'ArrowUp') r = (r + 8) % 9;
      if (e.key === 'ArrowDown') r = (r + 1) % 9;
      if (e.key === 'ArrowLeft') c = (c + 8) % 9;
      if (e.key === 'ArrowRight') c = (c + 1) % 9;
      sState.selected = [r, c];
      refreshAllCells();
    }
  });

  // ---------------- Mode Switcher ----------------
  const cwWrapper = document.getElementById('cw-wrapper');
  const cwSidebar = document.getElementById('cw-sidebar');
  const iqWrapper = document.getElementById('iq-wrapper');
  const iqSidebar = document.getElementById('iq-sidebar');
  const chessWrapper = document.getElementById('chess-wrapper');
  const chessBotsSidebar = document.getElementById('chess-bots-sidebar');
  const chessPuzzlesSidebar = document.getElementById('chess-puzzles-sidebar');
  const chessGroupBtn = document.getElementById('chess-group-btn');
  const chessSubmenu = document.getElementById('chess-submenu');

  if (chessGroupBtn && chessSubmenu) {
    chessGroupBtn.addEventListener('click', () => {
      const expanded = chessGroupBtn.getAttribute('aria-expanded') === 'true';
      chessGroupBtn.setAttribute('aria-expanded', String(!expanded));
      chessSubmenu.classList.toggle('hidden', expanded);
    });
  }

  function switchMode(mode) {
    if (activeMode === mode) return;
    activeMode = mode;

    dom.modeBtns.forEach((b) => b.classList.toggle('active', b.dataset.mode === mode));
    if (chessGroupBtn) {
      const isChess = mode === 'chess-bots' || mode === 'chess-puzzles';
      chessGroupBtn.classList.toggle('active-group', isChess);
      if (isChess && chessSubmenu) {
        chessGroupBtn.setAttribute('aria-expanded', 'true');
        chessSubmenu.classList.remove('hidden');
      }
    }

    // Hide all first
    dom.msWrapper.classList.add('hidden');
    dom.msSidebar.classList.add('hidden');
    dom.sWrapper.classList.add('hidden');
    dom.sSidebar.classList.add('hidden');
    if (cwWrapper) cwWrapper.classList.add('hidden');
    if (cwSidebar) cwSidebar.classList.add('hidden');
    if (iqWrapper) iqWrapper.classList.add('hidden');
    if (iqSidebar) iqSidebar.classList.add('hidden');
    if (chessWrapper) chessWrapper.classList.add('hidden');
    if (chessBotsSidebar) chessBotsSidebar.classList.add('hidden');
    if (chessPuzzlesSidebar) chessPuzzlesSidebar.classList.add('hidden');

    if (mode === 'sudoku') {
      dom.brandTitle.textContent = 'SUDOKU';
      dom.brandIcon.textContent = '▦';
      dom.sWrapper.classList.remove('hidden');
      dom.sSidebar.classList.remove('hidden');
      updateSudokuScale();
      if (!sState.solved && sState.timerId === null) {
        startTimer();
      }
    } else if (mode === 'crossword') {
      stopTimer();
      dom.brandTitle.textContent = 'CROSSWORD';
      dom.brandIcon.textContent = '✎';
      if (cwWrapper) cwWrapper.classList.remove('hidden');
      if (cwSidebar) cwSidebar.classList.remove('hidden');
    } else if (mode === 'iq180') {
      stopTimer();
      dom.brandTitle.textContent = '180 IQ / 24';
      dom.brandIcon.textContent = '🧮';
      if (iqWrapper) iqWrapper.classList.remove('hidden');
      if (iqSidebar) iqSidebar.classList.remove('hidden');
    } else if (mode === 'chess-bots') {
      stopTimer();
      dom.brandTitle.textContent = 'CHESS BOTS';
      dom.brandIcon.textContent = '🤖';
      if (chessWrapper) chessWrapper.classList.remove('hidden');
      if (chessBotsSidebar) chessBotsSidebar.classList.remove('hidden');
    } else if (mode === 'chess-puzzles') {
      stopTimer();
      dom.brandTitle.textContent = 'CHESS PUZZLES';
      dom.brandIcon.textContent = '🧩';
      if (chessWrapper) chessWrapper.classList.remove('hidden');
      if (chessPuzzlesSidebar) chessPuzzlesSidebar.classList.remove('hidden');
    } else {
      stopTimer();
      dom.brandTitle.textContent = 'MINESWEEPER';
      dom.brandIcon.textContent = '♟';
      dom.msWrapper.classList.remove('hidden');
      dom.msSidebar.classList.remove('hidden');
      window.dispatchEvent(new Event('resize'));
    }

    window.dispatchEvent(new CustomEvent('app:modechange', { detail: { mode } }));
  }

  dom.modeBtns.forEach((btn) => {
    btn.addEventListener('click', () => switchMode(btn.dataset.mode));
  });

  if (typeof ResizeObserver !== 'undefined' && dom.sWrapper) {
    const ro = new ResizeObserver(() => updateSudokuScale());
    ro.observe(dom.sWrapper);
  } else {
    window.addEventListener('resize', updateSudokuScale);
  }

  // Initialize Sudoku puzzle in background so switching is instant
  renderStats();
  initSudoku('easy');
})();
