(() => {
  'use strict';

  const PRESETS = {
    easy: { rows: 9, cols: 9, mines: 10 },
    medium: { rows: 16, cols: 16, mines: 40 },
    hard: { rows: 16, cols: 30, mines: 99 },
  };

  const LIMITS = {
    minRows: 5,
    maxRows: 30,
    minCols: 5,
    maxCols: 40,
    safeZoneSize: 9,
  };

  const STATS_KEY = 'minesweeper_glass_stats_v1';

  const dom = {
    boardWrapper: document.getElementById('board-wrapper'),
    board: document.getElementById('board'),
    minesLeft: document.getElementById('mines-left'),
    timer: document.getElementById('timer'),
    resetBtn: document.getElementById('reset-btn'),
    newGameBtn: document.getElementById('new-game-btn'),
    resetFace: document.getElementById('reset-face'),
    diffBtns: document.querySelectorAll('.diff-btn'),
    customBar: document.getElementById('custom-bar'),
    customRows: document.getElementById('custom-rows'),
    customCols: document.getElementById('custom-cols'),
    customMines: document.getElementById('custom-mines'),
    customHint: document.getElementById('custom-hint'),
    applyCustomBtn: document.getElementById('apply-custom-btn'),
    overlay: document.getElementById('game-overlay'),
    overlayCard: document.querySelector('.overlay-card'),
    overlayTitle: document.getElementById('overlay-title'),
    overlayDesc: document.getElementById('overlay-desc'),
    overlayRetryBtn: document.getElementById('overlay-retry-btn'),
    bestEasy: document.getElementById('best-easy'),
    bestMedium: document.getElementById('best-medium'),
    bestHard: document.getElementById('best-hard'),
    winRate: document.getElementById('win-rate'),
    resetStatsBtn: document.getElementById('reset-stats-btn'),
  };

  let state = {
    mode: 'easy',
    rows: PRESETS.easy.rows,
    cols: PRESETS.easy.cols,
    mines: PRESETS.easy.mines,
    grid: [],
    cellEls: [],
    firstClick: true,
    gameOver: false,
    revealedCount: 0,
    flagCount: 0,
    elapsed: 0,
    timerId: null,
  };

  let stats = loadStats();

  function loadStats() {
    try {
      const raw = localStorage.getItem(STATS_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        return {
          best: {
            easy: parsed.best?.easy ?? null,
            medium: parsed.best?.medium ?? null,
            hard: parsed.best?.hard ?? null,
          },
          played: Number(parsed.played) || 0,
          won: Number(parsed.won) || 0,
        };
      }
    } catch {
      // Ignore storage errors and fall back to defaults
    }
    return { best: { easy: null, medium: null, hard: null }, played: 0, won: 0 };
  }

  function saveStats() {
    try {
      localStorage.setItem(STATS_KEY, JSON.stringify(stats));
    } catch {
      // Ignore storage quota errors
    }
  }

  function renderStats() {
    dom.bestEasy.textContent = stats.best.easy !== null ? `${stats.best.easy}s` : '--';
    dom.bestMedium.textContent = stats.best.medium !== null ? `${stats.best.medium}s` : '--';
    dom.bestHard.textContent = stats.best.hard !== null ? `${stats.best.hard}s` : '--';
    const pct = stats.played > 0 ? Math.round((stats.won / stats.played) * 100) : 0;
    dom.winRate.textContent = `${pct}% (${stats.won}/${stats.played})`;
  }

  function clamp(val, min, max) {
    return Math.max(min, Math.min(max, val));
  }

  function updateCustomBounds() {
    const r = clamp(parseInt(dom.customRows.value, 10) || LIMITS.minRows, LIMITS.minRows, LIMITS.maxRows);
    const c = clamp(parseInt(dom.customCols.value, 10) || LIMITS.minCols, LIMITS.minCols, LIMITS.maxCols);
    const maxMines = Math.max(1, r * c - LIMITS.safeZoneSize);
    dom.customMines.max = String(maxMines);
    dom.customHint.textContent = `Max mines: ${maxMines}`;
    return { r, c, maxMines };
  }

  function formatCounter(num) {
    const sign = num < 0 ? '-' : '';
    const abs = Math.min(999, Math.abs(num));
    return sign + String(abs).padStart(3, '0');
  }

  function stopTimer() {
    if (state.timerId !== null) {
      clearInterval(state.timerId);
      state.timerId = null;
    }
  }

  function startTimer() {
    stopTimer();
    state.timerId = setInterval(() => {
      state.elapsed += 1;
      dom.timer.textContent = formatCounter(state.elapsed);
    }, 1000);
  }

  function initGame(mode, config) {
    stopTimer();
    state.mode = mode;
    state.rows = config.rows;
    state.cols = config.cols;
    state.mines = config.mines;
    state.firstClick = true;
    state.gameOver = false;
    state.revealedCount = 0;
    state.flagCount = 0;
    state.elapsed = 0;

    dom.minesLeft.textContent = formatCounter(state.mines);
    dom.timer.textContent = formatCounter(0);
    dom.resetFace.textContent = '🙂';
    dom.overlay.classList.add('hidden');
    dom.overlayCard.classList.remove('win', 'lose');

    buildBoard();
  }

  function updateBoardScale() {
    if (!dom.boardWrapper) return;
    const availW = Math.max(160, dom.boardWrapper.clientWidth - 16);
    const availH = Math.max(160, dom.boardWrapper.clientHeight - 16);
    const cellSize = clamp(
      Math.floor(Math.min(availW / state.cols, availH / state.rows)),
      20,
      84
    );
    document.documentElement.style.setProperty('--cell-size', `${cellSize}px`);
  }

  function buildBoard() {
    updateBoardScale();
    state.grid = Array.from({ length: state.rows }, () =>
      Array.from({ length: state.cols }, () => ({
        mine: false,
        revealed: false,
        flagged: false,
        adjacent: 0,
      }))
    );

    dom.board.innerHTML = '';
    dom.board.style.gridTemplateColumns = `repeat(${state.cols}, var(--cell-size))`;

    const fragment = document.createDocumentFragment();
    state.cellEls = Array.from({ length: state.rows }, () => new Array(state.cols));

    for (let r = 0; r < state.rows; r++) {
      for (let c = 0; c < state.cols; c++) {
        const cell = document.createElement('button');
        cell.type = 'button';
        const parityClass = (r + c) % 2 === 0 ? 'sq-light' : 'sq-dark';
        cell.className = `cell ${parityClass}`;
        cell.dataset.r = String(r);
        cell.dataset.c = String(c);
        cell.setAttribute('aria-label', `Row ${r + 1}, Column ${c + 1}`);
        state.cellEls[r][c] = cell;
        fragment.appendChild(cell);
      }
    }

    dom.board.appendChild(fragment);
  }

  function getNeighbors(r, c) {
    const neighbors = [];
    for (let dr = -1; dr <= 1; dr++) {
      for (let dc = -1; dc <= 1; dc++) {
        if (dr === 0 && dc === 0) continue;
        const nr = r + dr;
        const nc = c + dc;
        if (nr >= 0 && nr < state.rows && nc >= 0 && nc < state.cols) {
          neighbors.push([nr, nc]);
        }
      }
    }
    return neighbors;
  }

  function placeMines(safeRow, safeCol) {
    const safeSet = new Set();
    safeSet.add(`${safeRow},${safeCol}`);
    for (const [nr, nc] of getNeighbors(safeRow, safeCol)) {
      safeSet.add(`${nr},${nc}`);
    }

    const candidates = [];
    for (let r = 0; r < state.rows; r++) {
      for (let c = 0; c < state.cols; c++) {
        if (!safeSet.has(`${r},${c}`)) {
          candidates.push([r, c]);
        }
      }
    }

    // Fisher-Yates partial shuffle for mine placement
    for (let i = 0; i < state.mines && i < candidates.length; i++) {
      const j = i + Math.floor(Math.random() * (candidates.length - i));
      [candidates[i], candidates[j]] = [candidates[j], candidates[i]];
      const [mr, mc] = candidates[i];
      state.grid[mr][mc].mine = true;
    }

    // Compute adjacent mine counts
    for (let r = 0; r < state.rows; r++) {
      for (let c = 0; c < state.cols; c++) {
        if (state.grid[r][c].mine) continue;
        let count = 0;
        for (const [nr, nc] of getNeighbors(r, c)) {
          if (state.grid[nr][nc].mine) count += 1;
        }
        state.grid[r][c].adjacent = count;
      }
    }
  }

  function revealCell(startR, startC) {
    const startCell = state.grid[startR][startC];
    if (startCell.revealed || startCell.flagged || state.gameOver) return;

    if (state.firstClick) {
      state.firstClick = false;
      placeMines(startR, startC);
      startTimer();
    }

    if (startCell.mine) {
      handleLoss(startR, startC);
      return;
    }

    const queue = [[startR, startC]];
    while (queue.length > 0) {
      const [r, c] = queue.shift();
      const cell = state.grid[r][c];
      if (cell.revealed || cell.flagged || cell.mine) continue;

      cell.revealed = true;
      state.revealedCount += 1;

      const el = state.cellEls[r][c];
      el.classList.add('revealed');
      if (cell.adjacent > 0) {
        el.textContent = String(cell.adjacent);
        el.classList.add(`n${cell.adjacent}`);
      } else {
        for (const [nr, nc] of getNeighbors(r, c)) {
          const neighbor = state.grid[nr][nc];
          if (!neighbor.revealed && !neighbor.flagged && !neighbor.mine) {
            queue.push([nr, nc]);
          }
        }
      }
    }

    checkWin();
  }

  function toggleFlag(r, c) {
    if (state.gameOver) return;
    const cell = state.grid[r][c];
    if (cell.revealed) return;

    cell.flagged = !cell.flagged;
    const el = state.cellEls[r][c];
    if (cell.flagged) {
      state.flagCount += 1;
      el.classList.add('flagged');
      el.textContent = '🚩';
    } else {
      state.flagCount -= 1;
      el.classList.remove('flagged');
      el.textContent = '';
    }

    dom.minesLeft.textContent = formatCounter(state.mines - state.flagCount);
  }

  function checkWin() {
    const totalSafe = state.rows * state.cols - state.mines;
    if (state.revealedCount < totalSafe) return;

    state.gameOver = true;
    stopTimer();
    dom.resetFace.textContent = '😎';

    // Flag all remaining mines
    for (let r = 0; r < state.rows; r++) {
      for (let c = 0; c < state.cols; c++) {
        const cell = state.grid[r][c];
        if (cell.mine && !cell.flagged) {
          cell.flagged = true;
          state.cellEls[r][c].classList.add('flagged');
          state.cellEls[r][c].textContent = '🚩';
        }
      }
    }
    dom.minesLeft.textContent = formatCounter(0);

    stats.played += 1;
    stats.won += 1;
    let isNewBest = false;
    if (state.mode in stats.best) {
      if (stats.best[state.mode] === null || state.elapsed < stats.best[state.mode]) {
        stats.best[state.mode] = state.elapsed;
        isNewBest = true;
      }
    }
    saveStats();
    renderStats();

    dom.overlayCard.classList.add('win');
    dom.overlayTitle.textContent = 'YOU WIN';
    dom.overlayDesc.textContent = isNewBest
      ? `Cleared in ${state.elapsed}s — New Best!`
      : `Cleared in ${state.elapsed}s`;
    dom.overlay.classList.remove('hidden');
  }

  function handleLoss(hitR, hitC) {
    state.gameOver = true;
    stopTimer();
    dom.resetFace.textContent = '😵';

    for (let r = 0; r < state.rows; r++) {
      for (let c = 0; c < state.cols; c++) {
        const cell = state.grid[r][c];
        const el = state.cellEls[r][c];

        if (r === hitR && c === hitC) {
          el.classList.add('revealed', 'mine-hit');
          el.textContent = '💣';
        } else if (cell.mine && !cell.flagged) {
          el.classList.add('revealed', 'mine-revealed');
          el.textContent = '💣';
        } else if (!cell.mine && cell.flagged) {
          el.classList.add('wrong-flag');
          el.textContent = '✕';
        }
      }
    }

    stats.played += 1;
    saveStats();
    renderStats();

    dom.overlayCard.classList.add('lose');
    dom.overlayTitle.textContent = 'GAME OVER';
    dom.overlayDesc.textContent = `Hit a mine at ${state.elapsed}s`;
    dom.overlay.classList.remove('hidden');
  }

  // Board interactions (delegated)
  dom.board.addEventListener('click', (e) => {
    const target = e.target.closest('.cell');
    if (!target) return;
    const r = Number(target.dataset.r);
    const c = Number(target.dataset.c);
    revealCell(r, c);
  });

  dom.board.addEventListener('contextmenu', (e) => {
    e.preventDefault();
    const target = e.target.closest('.cell');
    if (!target) return;
    const r = Number(target.dataset.r);
    const c = Number(target.dataset.c);
    toggleFlag(r, c);
  });

  // Difficulty switching
  dom.diffBtns.forEach((btn) => {
    btn.addEventListener('click', () => {
      const diff = btn.dataset.diff;
      dom.diffBtns.forEach((b) => b.classList.remove('active'));
      btn.classList.add('active');

      if (diff === 'custom') {
        dom.customBar.classList.remove('hidden');
        updateCustomBounds();
      } else {
        dom.customBar.classList.add('hidden');
        initGame(diff, PRESETS[diff]);
      }
    });
  });

  dom.customRows.addEventListener('input', updateCustomBounds);
  dom.customCols.addEventListener('input', updateCustomBounds);

  dom.applyCustomBtn.addEventListener('click', () => {
    const { r, c, maxMines } = updateCustomBounds();
    const m = clamp(parseInt(dom.customMines.value, 10) || 1, 1, maxMines);
    dom.customRows.value = String(r);
    dom.customCols.value = String(c);
    dom.customMines.value = String(m);
    initGame('custom', { rows: r, cols: c, mines: m });
  });

  // Reset / Retry buttons
  function restartCurrent() {
    initGame(state.mode, { rows: state.rows, cols: state.cols, mines: state.mines });
  }

  dom.resetBtn.addEventListener('click', restartCurrent);
  dom.newGameBtn.addEventListener('click', restartCurrent);
  dom.overlayRetryBtn.addEventListener('click', restartCurrent);

  if (typeof ResizeObserver !== 'undefined' && dom.boardWrapper) {
    const resizeObserver = new ResizeObserver(() => updateBoardScale());
    resizeObserver.observe(dom.boardWrapper);
  } else {
    window.addEventListener('resize', updateBoardScale);
  }

  dom.resetStatsBtn.addEventListener('click', () => {
    stats = { best: { easy: null, medium: null, hard: null }, played: 0, won: 0 };
    saveStats();
    renderStats();
  });

  // Initialize on load
  renderStats();
  updateCustomBounds();
  initGame('easy', PRESETS.easy);
})();
