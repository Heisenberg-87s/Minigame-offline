(() => {
  'use strict';

  const WORD_BANK = [
    { w: 'CHESS', c: 'Strategy board game with 64 squares' },
    { w: 'QUEEN', c: 'Most powerful piece on the chessboard' },
    { w: 'KNIGHT', c: 'Piece that moves in an L-shape' },
    { w: 'BISHOP', c: 'Diagonal-moving chess piece' },
    { w: 'ROOK', c: 'Castle-shaped chess piece' },
    { w: 'PAWN', c: 'Most numerous piece in chess' },
    { w: 'CHECK', c: 'Direct attack on the enemy king' },
    { w: 'BOARD', c: 'Flat surface used for tabletop games' },
    { w: 'PIXEL', c: 'Smallest unit of a digital image' },
    { w: 'SHADER', c: 'Program that renders 3D graphics effects' },
    { w: 'KERNEL', c: 'Core component of an operating system' },
    { w: 'THREAD', c: 'Smallest sequence of programmed instructions' },
    { w: 'CACHE', c: 'High-speed temporary data storage' },
    { w: 'STACK', c: 'Last-in, first-out data structure' },
    { w: 'QUEUE', c: 'First-in, first-out data structure' },
    { w: 'ARRAY', c: 'Indexed collection of elements' },
    { w: 'GRAPH', c: 'Network of nodes and edges' },
    { w: 'TOKEN', c: 'Unit of text processed by a parser or model' },
    { w: 'SYNTAX', c: 'Grammar rules of a programming language' },
    { w: 'BINARY', c: 'Base-2 number system' },
    { w: 'CIPHER', c: 'Algorithm for encrypting text' },
    { w: 'SCRIPT', c: 'Lightweight program interpreted at runtime' },
    { w: 'SERVER', c: 'Computer that provides data to clients' },
    { w: 'CLIENT', c: 'Application that requests a service' },
    { w: 'ROUTER', c: 'Device that forwards network packets' },
    { w: 'SOCKET', c: 'Endpoint for two-way network communication' },
    { w: 'PORT', c: 'Logical communication endpoint number' },
    { w: 'NODE', c: 'Single point in a network or tree' },
    { w: 'CLOUD', c: 'On-demand computing over the internet' },
    { w: 'LINUX', c: 'Open-source Unix-like operating system' },
    { w: 'SHELL', c: 'Command-line interface for an OS' },
    { w: 'DEBUG', c: 'Find and fix errors in code' },
    { w: 'PATCH', c: 'Update that fixes or improves software' },
    { w: 'BUILD', c: 'Compile source code into an executable' },
    { w: 'LOGIC', c: 'Reasoning conducted according to strict principles' },
    { w: 'PRIME', c: 'Number divisible only by 1 and itself' },
    { w: 'MATRIX', c: 'Rectangular array of numbers' },
    { w: 'VECTOR', c: 'Quantity having direction and magnitude' },
    { w: 'ORBIT', c: 'Curved path around a star or planet' },
    { w: 'COMET', c: 'Icy solar system body with a glowing tail' },
    { w: 'QUARK', c: 'Elementary particle inside protons' },
    { w: 'LASER', c: 'Focused beam of coherent light' },
    { w: 'ATOM', c: 'Basic unit of a chemical element' },
    { w: 'NEON', c: 'Noble gas used in glowing signs' },
    { w: 'IRON', c: 'Magnetic metal with symbol Fe' },
    { w: 'GOLD', c: 'Precious yellow metal with symbol Au' },
    { w: 'SILICON', c: 'Semiconductor element used in microchips' },
    { w: 'CARBON', c: 'Element forming the backbone of organic life' },
    { w: 'OXYGEN', c: 'Gas essential for human respiration' },
    { w: 'PRISM', c: 'Glass shape that splits light into a rainbow' },
    { w: 'SONAR', c: 'Underwater navigation using sound waves' },
    { w: 'RADAR', c: 'Detection system using radio waves' },
    { w: 'SPARK', c: 'Tiny fiery particle or sudden flash' },
    { w: 'FLAME', c: 'Visible, gaseous part of a fire' },
    { w: 'FROST', c: 'Thin layer of ice crystals on a cold surface' },
    { w: 'STORM', c: 'Violent weather with wind and rain' },
    { w: 'CLOUDY', c: 'Overcast sky condition' },
    { w: 'RIVER', c: 'Large natural stream of flowing water' },
    { w: 'OCEAN', c: 'Vast body of salt water covering Earth' },
    { w: 'ISLAND', c: 'Landmass surrounded by water' },
    { w: 'CANYON', c: 'Deep gorge carved by a river' },
    { w: 'SUMMIT', c: 'Highest point of a mountain' },
    { w: 'VALLEY', c: 'Low area between hills or mountains' },
    { w: 'FOREST', c: 'Large area covered chiefly with trees' },
    { w: 'SHADOW', c: 'Dark shape cast by blocking light' },
    { w: 'MIRROR', c: 'Reflective glass surface' },
    { w: 'ANCHOR', c: 'Heavy metal object that moors a ship' },
    { w: 'COMPASS', c: 'Navigation instrument pointing north' },
    { w: 'BEACON', c: 'Guiding light or signal tower' },
    { w: 'VAULT', c: 'Secure room for storing valuables' },
    { w: 'CLOCK', c: 'Instrument for measuring time' },
    { w: 'TIMER', c: 'Device that counts down intervals' },
    { w: 'PUZZLE', c: 'Problem designed to test ingenuity' },
    { w: 'RIDDLE', c: 'Cleverly phrased question to solve' },
    { w: 'QUEST', c: 'Long search or adventure' },
    { w: 'LEVEL', c: 'Stage or rank in a video game' },
    { w: 'SCORE', c: 'Total points earned in a game' },
    { w: 'TURBO', c: 'Forced-induction speed boost' },
    { w: 'PULSE', c: 'Rhythmic beat or short burst of energy' },
    { w: 'SIGNAL', c: 'Transmitted wave carrying information' },
    { w: 'NOISE', c: 'Unwanted interference in a signal' },
    { w: 'FRAME', c: 'Single still image in a video stream' },
    { w: 'AUDIO', c: 'Sound recorded or transmitted' },
    { w: 'VOICE', c: 'Sound produced by vocal cords' },
  ];

  const CW_DIFFS = {
    easy: { size: 9, targetWords: 7 },
    medium: { size: 11, targetWords: 11 },
    hard: { size: 13, targetWords: 15 },
  };

  const CW_STATS_KEY = 'crossword_chess_stats_v1';

  const dom = {
    wrapper: document.getElementById('cw-wrapper'),
    board: document.getElementById('cw-board'),
    wordsLeft: document.getElementById('cw-words-left'),
    lettersLeft: document.getElementById('cw-letters-left'),
    timer: document.getElementById('cw-timer'),
    diffBtns: document.querySelectorAll('.cw-diff-btn'),
    activeTag: document.getElementById('cw-active-tag'),
    activeText: document.getElementById('cw-active-text'),
    acrossList: document.getElementById('cw-across-list'),
    downList: document.getElementById('cw-down-list'),
    checkBtn: document.getElementById('cw-check-btn'),
    hintBtn: document.getElementById('cw-hint-btn'),
    revealWordBtn: document.getElementById('cw-reveal-word-btn'),
    newGameBtn: document.getElementById('cw-new-game-btn'),
    overlay: document.getElementById('cw-overlay'),
    overlayDesc: document.getElementById('cw-overlay-desc'),
    overlayRetryBtn: document.getElementById('cw-overlay-retry-btn'),
    bestEasy: document.getElementById('cw-best-easy'),
    bestMedium: document.getElementById('cw-best-medium'),
    bestHard: document.getElementById('cw-best-hard'),
    solvedCount: document.getElementById('cw-solved-count'),
    resetStatsBtn: document.getElementById('cw-reset-stats-btn'),
  };

  let isCrosswordActive = false;

  let cwState = {
    diff: 'easy',
    size: 9,
    solution: [], // char or null
    userGrid: [], // char or ''
    numbers: [], // number or 0
    cellEls: [],
    clues: [], // { num, dir, r, c, word, clue }
    selected: null, // [r, c]
    dir: 'across', // 'across' | 'down'
    checkedMarks: false,
    elapsed: 0,
    timerId: null,
    solved: false,
  };

  let cwStats = loadStats();

  function loadStats() {
    try {
      const raw = localStorage.getItem(CW_STATS_KEY);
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
      localStorage.setItem(CW_STATS_KEY, JSON.stringify(cwStats));
    } catch {
      // Ignore quota errors
    }
  }

  function renderStats() {
    dom.bestEasy.textContent = cwStats.best.easy !== null ? `${cwStats.best.easy}s` : '--';
    dom.bestMedium.textContent = cwStats.best.medium !== null ? `${cwStats.best.medium}s` : '--';
    dom.bestHard.textContent = cwStats.best.hard !== null ? `${cwStats.best.hard}s` : '--';
    dom.solvedCount.textContent = String(cwStats.solved);
  }

  function stopTimer() {
    if (cwState.timerId !== null) {
      clearInterval(cwState.timerId);
      cwState.timerId = null;
    }
  }

  function startTimer() {
    stopTimer();
    cwState.timerId = setInterval(() => {
      if (!isCrosswordActive || cwState.solved) return;
      cwState.elapsed += 1;
      dom.timer.textContent = String(Math.min(999, cwState.elapsed)).padStart(3, '0');
    }, 1000);
  }

  function updateBoardScale() {
    if (!dom.wrapper || dom.wrapper.classList.contains('hidden')) return;
    const availW = Math.max(240, dom.wrapper.clientWidth - 20);
    const availH = Math.max(240, dom.wrapper.clientHeight - 20);
    const cellSize = Math.max(26, Math.min(68, Math.floor(Math.min(availW / cwState.size, availH / cwState.size))));
    document.documentElement.style.setProperty('--cw-cell-size', `${cellSize}px`);
  }

  // ---------------- Procedural Crossword Generator ----------------
  function shuffle(arr) {
    const copy = arr.slice();
    for (let i = copy.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [copy[i], copy[j]] = [copy[j], copy[i]];
    }
    return copy;
  }

  function canPlaceWord(grid, size, word, r, c, dir, requireIntersect) {
    const dr = dir === 'down' ? 1 : 0;
    const dc = dir === 'across' ? 1 : 0;
    const endR = r + dr * (word.length - 1);
    const endC = c + dc * (word.length - 1);

    if (r < 0 || c < 0 || endR >= size || endC >= size) return -1;

    // Ensure cells immediately before start and after end are empty
    const prevR = r - dr;
    const prevC = c - dc;
    if (prevR >= 0 && prevC >= 0 && grid[prevR][prevC] !== null) return -1;

    const nextR = endR + dr;
    const nextC = endC + dc;
    if (nextR < size && nextC < size && grid[nextR][nextC] !== null) return -1;

    let intersections = 0;
    for (let i = 0; i < word.length; i++) {
      const cr = r + dr * i;
      const cc = c + dc * i;
      const existing = grid[cr][cc];

      if (existing !== null) {
        if (existing !== word[i]) return -1;
        intersections += 1;
      } else {
        // Perpendicular neighbors must be empty so words don't bleed sideways
        if (dir === 'across') {
          if (cr > 0 && grid[cr - 1][cc] !== null) return -1;
          if (cr + 1 < size && grid[cr + 1][cc] !== null) return -1;
        } else {
          if (cc > 0 && grid[cr][cc - 1] !== null) return -1;
          if (cc + 1 < size && grid[cr][cc + 1] !== null) return -1;
        }
      }
    }

    if (requireIntersect && intersections === 0) return -1;
    return intersections;
  }

  function placeWord(grid, word, r, c, dir) {
    const dr = dir === 'down' ? 1 : 0;
    const dc = dir === 'across' ? 1 : 0;
    for (let i = 0; i < word.length; i++) {
      grid[r + dr * i][c + dc * i] = word[i];
    }
  }

  function generateCrossword(size, targetWords) {
    let bestLayout = null;

    for (let attempt = 0; attempt < 25; attempt++) {
      const grid = Array.from({ length: size }, () => Array(size).fill(null));
      const pool = shuffle(WORD_BANK).filter((item) => item.w.length <= size - 1);
      const placed = [];

      // Place seed word near center
      const seed = pool.shift();
      const seedDir = Math.random() < 0.5 ? 'across' : 'down';
      const seedR = seedDir === 'across' ? Math.floor(size / 2) : Math.floor((size - seed.w.length) / 2);
      const seedC = seedDir === 'across' ? Math.floor((size - seed.w.length) / 2) : Math.floor(size / 2);

      placeWord(grid, seed.w, seedR, seedC, seedDir);
      placed.push({ ...seed, r: seedR, c: seedC, dir: seedDir });

      let progress = true;
      while (placed.length < targetWords && progress) {
        progress = false;
        for (let idx = 0; idx < pool.length && placed.length < targetWords; idx++) {
          const candidate = pool[idx];
          let bestSpot = null;

          for (const dir of shuffle(['across', 'down'])) {
            for (let r = 0; r < size; r++) {
              for (let c = 0; c < size; c++) {
                const score = canPlaceWord(grid, size, candidate.w, r, c, dir, true);
                if (score > 0 && (!bestSpot || score > bestSpot.score)) {
                  bestSpot = { r, c, dir, score };
                }
              }
            }
          }

          if (bestSpot) {
            placeWord(grid, candidate.w, bestSpot.r, bestSpot.c, bestSpot.dir);
            placed.push({ ...candidate, r: bestSpot.r, c: bestSpot.c, dir: bestSpot.dir });
            pool.splice(idx, 1);
            progress = true;
            break;
          }
        }
      }

      if (!bestLayout || placed.length > bestLayout.placed.length) {
        bestLayout = { grid, placed };
        if (placed.length >= targetWords) break;
      }
    }

    // Assign standard crossword clue numbers
    const { grid, placed } = bestLayout;
    const numbers = Array.from({ length: size }, () => Array(size).fill(0));
    let nextNum = 1;

    for (let r = 0; r < size; r++) {
      for (let c = 0; c < size; c++) {
        if (grid[r][c] === null) continue;
        const startsAcross = (c === 0 || grid[r][c - 1] === null) && c + 1 < size && grid[r][c + 1] !== null;
        const startsDown = (r === 0 || grid[r - 1][c] === null) && r + 1 < size && grid[r + 1][c] !== null;
        if (startsAcross || startsDown) {
          numbers[r][c] = nextNum++;
        }
      }
    }

    const clues = placed
      .map((p) => ({
        num: numbers[p.r][p.c],
        dir: p.dir,
        r: p.r,
        c: p.c,
        word: p.w,
        clue: p.c_text || p.c,
      }))
      .sort((a, b) => a.num - b.num);

    return { grid, numbers, clues };
  }

  // ---------------- Board & Clues Rendering ----------------
  function initCrossword(diff) {
    cwState.diff = diff;
    const cfg = CW_DIFFS[diff];
    cwState.size = cfg.size;
    cwState.solved = false;
    cwState.elapsed = 0;
    cwState.checkedMarks = false;

    const { grid, numbers, clues } = generateCrossword(cfg.size, cfg.targetWords);
    cwState.solution = grid;
    cwState.numbers = numbers;
    cwState.clues = clues;
    cwState.userGrid = Array.from({ length: cfg.size }, () => Array(cfg.size).fill(''));

    if (clues.length > 0) {
      cwState.selected = [clues[0].r, clues[0].c];
      cwState.dir = clues[0].dir;
    } else {
      cwState.selected = null;
    }

    dom.timer.textContent = '000';
    dom.overlay.classList.add('hidden');

    buildBoard();
    renderClueLists();
    updateBoardScale();
    refreshBoard();

    if (isCrosswordActive) {
      startTimer();
    }
  }

  function buildBoard() {
    const size = cwState.size;
    dom.board.innerHTML = '';
    dom.board.style.gridTemplateColumns = `repeat(${size}, var(--cw-cell-size))`;
    dom.board.style.gridTemplateRows = `repeat(${size}, var(--cw-cell-size))`;

    const fragment = document.createDocumentFragment();
    cwState.cellEls = Array.from({ length: size }, () => Array(size));

    for (let r = 0; r < size; r++) {
      for (let c = 0; c < size; c++) {
        const cell = document.createElement('button');
        cell.type = 'button';
        cell.className = 'cw-cell';
        cell.dataset.r = String(r);
        cell.dataset.c = String(c);

        if (cwState.solution[r][c] === null) {
          cell.classList.add('cw-block');
          cell.disabled = true;
        }

        cwState.cellEls[r][c] = cell;
        fragment.appendChild(cell);
      }
    }

    dom.board.appendChild(fragment);
  }

  function getActiveClue() {
    if (!cwState.selected) return null;
    const [sr, sc] = cwState.selected;

    const matchDir = (dir) =>
      cwState.clues.find((cl) => {
        if (cl.dir !== dir) return false;
        if (dir === 'across') {
          return cl.r === sr && sc >= cl.c && sc < cl.c + cl.word.length;
        }
        return cl.c === sc && sr >= cl.r && sr < cl.r + cl.word.length;
      });

    return matchDir(cwState.dir) || matchDir(cwState.dir === 'across' ? 'down' : 'across') || null;
  }

  function getClueCells(clue) {
    const cells = [];
    if (!clue) return cells;
    const dr = clue.dir === 'down' ? 1 : 0;
    const dc = clue.dir === 'across' ? 1 : 0;
    for (let i = 0; i < clue.word.length; i++) {
      cells.push([clue.r + dr * i, clue.c + dc * i]);
    }
    return cells;
  }

  function isClueFilledAndCorrect(clue) {
    return getClueCells(clue).every(([r, c]) => cwState.userGrid[r][c] === cwState.solution[r][c]);
  }

  function renderClueLists() {
    dom.acrossList.innerHTML = '';
    dom.downList.innerHTML = '';

    for (const cl of cwState.clues) {
      const li = document.createElement('li');
      li.className = 'cw-clue-item';
      li.dataset.num = String(cl.num);
      li.dataset.dir = cl.dir;

      const numSpan = document.createElement('span');
      numSpan.className = 'cw-clue-num';
      numSpan.textContent = String(cl.num);

      const textSpan = document.createElement('span');
      textSpan.textContent = cl.clue;

      li.appendChild(numSpan);
      li.appendChild(textSpan);

      if (cl.dir === 'across') {
        dom.acrossList.appendChild(li);
      } else {
        dom.downList.appendChild(li);
      }
    }
  }

  function refreshBoard() {
    const activeClue = getActiveClue();
    if (activeClue) {
      cwState.dir = activeClue.dir;
      dom.activeTag.textContent = `${activeClue.num} ${activeClue.dir.toUpperCase()}`;
      dom.activeText.textContent = activeClue.clue;
    } else {
      dom.activeTag.textContent = 'CROSSWORD';
      dom.activeText.textContent = 'Select a cell to start';
    }

    const activeSet = new Set(getClueCells(activeClue).map(([r, c]) => `${r},${c}`));
    let lettersLeft = 0;

    for (let r = 0; r < cwState.size; r++) {
      for (let c = 0; c < cwState.size; c++) {
        if (cwState.solution[r][c] === null) continue;
        const el = cwState.cellEls[r][c];
        const val = cwState.userGrid[r][c];
        if (!val) lettersLeft += 1;

        el.classList.remove('cw-active-word', 'cw-selected', 'cw-wrong', 'cw-correct');
        el.textContent = val;

        if (cwState.numbers[r][c] > 0) {
          const numEl = document.createElement('span');
          numEl.className = 'cw-num';
          numEl.textContent = String(cwState.numbers[r][c]);
          el.appendChild(numEl);
        }

        if (activeSet.has(`${r},${c}`)) {
          el.classList.add('cw-active-word');
        }
        if (cwState.selected && cwState.selected[0] === r && cwState.selected[1] === c) {
          el.classList.add('cw-selected');
        }
        if (cwState.checkedMarks && val) {
          el.classList.add(val === cwState.solution[r][c] ? 'cw-correct' : 'cw-wrong');
        }
      }
    }

    let solvedWords = 0;
    document.querySelectorAll('.cw-clue-item').forEach((item) => {
      const num = Number(item.dataset.num);
      const dir = item.dataset.dir;
      const clueObj = cwState.clues.find((cl) => cl.num === num && cl.dir === dir);
      const isSolved = clueObj ? isClueFilledAndCorrect(clueObj) : false;
      if (isSolved) solvedWords += 1;

      item.classList.toggle('solved', isSolved);
      const isActive = activeClue && activeClue.num === num && activeClue.dir === dir;
      item.classList.toggle('active', Boolean(isActive));
    });

    dom.wordsLeft.textContent = `${solvedWords}/${cwState.clues.length}`;
    dom.lettersLeft.textContent = String(lettersLeft);
  }

  function checkWin() {
    for (let r = 0; r < cwState.size; r++) {
      for (let c = 0; c < cwState.size; c++) {
        if (cwState.solution[r][c] !== null && cwState.userGrid[r][c] !== cwState.solution[r][c]) {
          return false;
        }
      }
    }

    cwState.solved = true;
    stopTimer();
    cwStats.solved += 1;
    let isNewBest = false;
    if (cwStats.best[cwState.diff] === null || cwState.elapsed < cwStats.best[cwState.diff]) {
      cwStats.best[cwState.diff] = cwState.elapsed;
      isNewBest = true;
    }
    saveStats();
    renderStats();

    dom.overlayDesc.textContent = isNewBest
      ? `Solved in ${cwState.elapsed}s — New Best!`
      : `Solved in ${cwState.elapsed}s`;
    dom.overlay.classList.remove('hidden');
    return true;
  }

  function stepCursor(delta) {
    const clue = getActiveClue();
    if (!clue || !cwState.selected) return;
    const cells = getClueCells(clue);
    const idx = cells.findIndex(([r, c]) => r === cwState.selected[0] && c === cwState.selected[1]);
    if (idx === -1) return;
    const nextIdx = Math.max(0, Math.min(cells.length - 1, idx + delta));
    cwState.selected = cells[nextIdx];
  }

  function typeLetter(letter) {
    if (!isCrosswordActive || cwState.solved || !cwState.selected) return;
    const [r, c] = cwState.selected;
    if (cwState.solution[r][c] === null) return;

    cwState.checkedMarks = false;
    cwState.userGrid[r][c] = letter.toUpperCase();
    stepCursor(1);
    refreshBoard();
    checkWin();
  }

  function handleBackspace() {
    if (!isCrosswordActive || cwState.solved || !cwState.selected) return;
    const [r, c] = cwState.selected;
    cwState.checkedMarks = false;
    if (cwState.userGrid[r][c]) {
      cwState.userGrid[r][c] = '';
    } else {
      stepCursor(-1);
      const [nr, nc] = cwState.selected;
      cwState.userGrid[nr][nc] = '';
    }
    refreshBoard();
  }

  function jumpToNextClue(reverse = false) {
    if (cwState.clues.length === 0) return;
    const active = getActiveClue();
    const idx = active ? cwState.clues.indexOf(active) : -1;
    const nextIdx = (idx + (reverse ? -1 : 1) + cwState.clues.length) % cwState.clues.length;
    const next = cwState.clues[nextIdx];
    cwState.selected = [next.r, next.c];
    cwState.dir = next.dir;
    refreshBoard();
  }

  // ---------------- Event Listeners ----------------
  dom.board.addEventListener('click', (e) => {
    const cell = e.target.closest('.cw-cell');
    if (!cell || cell.classList.contains('cw-block')) return;
    const r = Number(cell.dataset.r);
    const c = Number(cell.dataset.c);

    if (cwState.selected && cwState.selected[0] === r && cwState.selected[1] === c) {
      // Toggle direction if intersection supports both
      const alt = cwState.dir === 'across' ? 'down' : 'across';
      const hasAlt = cwState.clues.some((cl) => {
        if (cl.dir !== alt) return false;
        return alt === 'across'
          ? cl.r === r && c >= cl.c && c < cl.c + cl.word.length
          : cl.c === c && r >= cl.r && r < cl.r + cl.word.length;
      });
      if (hasAlt) cwState.dir = alt;
    } else {
      cwState.selected = [r, c];
    }
    refreshBoard();
  });

  function onClueClick(e) {
    const item = e.target.closest('.cw-clue-item');
    if (!item) return;
    const num = Number(item.dataset.num);
    const dir = item.dataset.dir;
    const clue = cwState.clues.find((cl) => cl.num === num && cl.dir === dir);
    if (!clue) return;
    cwState.selected = [clue.r, clue.c];
    cwState.dir = clue.dir;
    refreshBoard();
  }

  dom.acrossList.addEventListener('click', onClueClick);
  dom.downList.addEventListener('click', onClueClick);

  dom.checkBtn.addEventListener('click', () => {
    if (cwState.solved) return;
    cwState.checkedMarks = true;
    refreshBoard();
  });

  dom.hintBtn.addEventListener('click', () => {
    if (cwState.solved) return;
    let target = cwState.selected;
    if (!target || cwState.solution[target[0]][target[1]] === null || cwState.userGrid[target[0]][target[1]] === cwState.solution[target[0]][target[1]]) {
      target = null;
      for (let r = 0; r < cwState.size && !target; r++) {
        for (let c = 0; c < cwState.size; c++) {
          if (cwState.solution[r][c] !== null && cwState.userGrid[r][c] !== cwState.solution[r][c]) {
            target = [r, c];
            break;
          }
        }
      }
    }
    if (!target) return;
    cwState.userGrid[target[0]][target[1]] = cwState.solution[target[0]][target[1]];
    cwState.selected = target;
    cwState.checkedMarks = false;
    refreshBoard();
    checkWin();
  });

  dom.revealWordBtn.addEventListener('click', () => {
    if (cwState.solved) return;
    const active = getActiveClue();
    if (!active) return;
    for (const [r, c] of getClueCells(active)) {
      cwState.userGrid[r][c] = cwState.solution[r][c];
    }
    cwState.checkedMarks = false;
    refreshBoard();
    checkWin();
  });

  dom.diffBtns.forEach((btn) => {
    btn.addEventListener('click', () => {
      dom.diffBtns.forEach((b) => b.classList.remove('active'));
      btn.classList.add('active');
      initCrossword(btn.dataset.cwdiff);
    });
  });

  dom.newGameBtn.addEventListener('click', () => initCrossword(cwState.diff));
  dom.overlayRetryBtn.addEventListener('click', () => initCrossword(cwState.diff));

  dom.resetStatsBtn.addEventListener('click', () => {
    cwStats = { best: { easy: null, medium: null, hard: null }, solved: 0 };
    saveStats();
    renderStats();
  });

  document.addEventListener('keydown', (e) => {
    if (!isCrosswordActive || cwState.solved) return;
    if (e.ctrlKey || e.metaKey || e.altKey) return;

    if (/^[a-zA-Z]$/.test(e.key)) {
      e.preventDefault();
      typeLetter(e.key);
    } else if (e.key === 'Backspace' || e.key === 'Delete') {
      e.preventDefault();
      handleBackspace();
    } else if (e.key === 'Tab') {
      e.preventDefault();
      jumpToNextClue(e.shiftKey);
    } else if (cwState.selected && ['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(e.key)) {
      e.preventDefault();
      let [r, c] = cwState.selected;
      const dr = e.key === 'ArrowDown' ? 1 : e.key === 'ArrowUp' ? -1 : 0;
      const dc = e.key === 'ArrowRight' ? 1 : e.key === 'ArrowLeft' ? -1 : 0;
      let nr = r + dr;
      let nc = c + dc;
      while (nr >= 0 && nr < cwState.size && nc >= 0 && nc < cwState.size) {
        if (cwState.solution[nr][nc] !== null) {
          cwState.selected = [nr, nc];
          refreshBoard();
          break;
        }
        nr += dr;
        nc += dc;
      }
    }
  });

  window.addEventListener('app:modechange', (e) => {
    isCrosswordActive = e.detail?.mode === 'crossword';
    if (isCrosswordActive) {
      updateBoardScale();
      if (!cwState.solved && cwState.timerId === null) {
        startTimer();
      }
    } else {
      stopTimer();
    }
  });

  if (typeof ResizeObserver !== 'undefined' && dom.wrapper) {
    const ro = new ResizeObserver(() => updateBoardScale());
    ro.observe(dom.wrapper);
  } else {
    window.addEventListener('resize', updateBoardScale);
  }

  renderStats();
  initCrossword('easy');
})();
