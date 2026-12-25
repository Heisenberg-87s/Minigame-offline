(() => {
  'use strict';

  const C = window.ChessCore;
  const PUZZLES = window.CHESS_PUZZLES || [];

  const BOT_LIST = [
    { id: 'martin', name: 'Martin', tier: 'Beginner', elo: 250, avatar: '🐣' },
    { id: 'elani', name: 'Elani', tier: 'Beginner', elo: 400, avatar: '🐥' },
    { id: 'aron', name: 'Aron', tier: 'Beginner', elo: 550, avatar: '🐢' },
    { id: 'emir', name: 'Emir', tier: 'Beginner', elo: 700, avatar: '🎲' },
    { id: 'nelson', name: 'Nelson', tier: 'Casual', elo: 800, avatar: '⚡' },
    { id: 'sven', name: 'Sven', tier: 'Casual', elo: 950, avatar: '🪓' },
    { id: 'antonio', name: 'Antonio', tier: 'Intermediate', elo: 1100, avatar: '🛡️' },
    { id: 'isabel', name: 'Isabel', tier: 'Intermediate', elo: 1250, avatar: '🏹' },
    { id: 'wally', name: 'Wally', tier: 'Advanced', elo: 1400, avatar: '🦊' },
    { id: 'li', name: 'Li', tier: 'Advanced', elo: 1550, avatar: '🐉' },
    { id: 'master', name: 'GrandMaster', tier: 'Master', elo: 1700, avatar: '👑' },
    { id: 'miguel', name: 'Miguel', tier: 'Master', elo: 1850, avatar: '🦅' },
    { id: 'nora', name: 'Nora', tier: 'Master', elo: 2000, avatar: '🦉' },
    { id: 'elena', name: 'Elena', tier: 'IM', elo: 2150, avatar: '⚔️' },
    { id: 'danya', name: 'Danya', tier: 'GM', elo: 2300, avatar: '🔥' },
    { id: 'hikaru', name: 'Hikaru', tier: 'Super GM', elo: 2450, avatar: '☄️' },
    { id: 'magnus', name: 'Magnus', tier: 'World Champ', elo: 2600, avatar: '🏆' },
    { id: 'komodo', name: 'Komodo', tier: 'Engine', elo: 2800, avatar: '🦎' },
    { id: 'stockfish', name: 'Stockfish 19', tier: 'Max Engine', elo: 3190, avatar: '🦈' },
  ];
  const BOTS = Object.fromEntries(BOT_LIST.map((b) => [b.id, b]));

  const BOTS_STATS_KEY = 'chess_bots_stats_v1';
  const PUZZLE_STATS_KEY = 'chess_puzzles_stats_v1';
  const SOUND_KEY = 'chess_sound_enabled_v1';

  // ---------------- Chess.com Official MP3 Sound Effects ----------------
  let soundEnabled = localStorage.getItem(SOUND_KEY) !== 'false';
  const SOUND_NAMES = [
    'game-start',
    'game-end',
    'capture',
    'castle',
    'premove',
    'move-self',
    'move-opponent',
    'move-check',
    'promote',
    'notify',
    'illegal',
    'tenseconds',
  ];
  const soundCache = {};
  for (const name of SOUND_NAMES) {
    const audio = new Audio(`vendor/sounds/${name}.mp3`);
    audio.preload = 'auto';
    soundCache[name] = audio;
  }

  function playChessSound(name) {
    if (!soundEnabled) return;
    const base = soundCache[name];
    if (!base) return;
    try {
      const inst = base.cloneNode(true);
      inst.volume = 0.85;
      const p = inst.play();
      if (p && typeof p.catch === 'function') p.catch(() => {});
    } catch {
      // Ignore autoplay errors before first user gesture
    }
  }

  function playMoveOutcomeSound(move, nextState, moverIsSelf, isGameOver, isCheckmate) {
    if (isCheckmate) {
      playChessSound('move-check');
      setTimeout(() => playChessSound('game-end'), 90);
      return;
    }
    if (C.isInCheck(nextState, nextState.turn)) {
      playChessSound('move-check');
    } else if (move.promo) {
      playChessSound('promote');
    } else if (move.castle) {
      playChessSound('castle');
    } else if (move.capture) {
      playChessSound('capture');
    } else {
      playChessSound(moverIsSelf ? 'move-self' : 'move-opponent');
    }
    if (isGameOver) {
      setTimeout(() => playChessSound('game-end'), 120);
    }
  }

  // Clean Matte Chess.com Neo-inspired inline SVG pieces (no glowing/neon borders)
  function getPieceSVG(color, type) {
    const fill = color === 'w' ? '#f5f6f7' : '#4a4d50';
    const stroke = color === 'w' ? '#36393c' : '#222426';
    const detail = color === 'w' ? '#585c60' : '#282a2c';

    switch (type) {
      case 'p':
        return `<svg viewBox="0 0 45 45"><path d="M22.5 9c-2.21 0-4 1.79-4 4 0 .89.29 1.71.78 2.38C17.33 16.5 16 18.59 16 21c0 2.03.94 3.84 2.41 5.03-3 1.06-7.41 5.55-7.41 13.47h23c0-7.92-4.41-12.41-7.41-13.47 1.47-1.19 2.41-3 2.41-5.03 0-2.41-1.33-4.5-3.28-5.62.49-.67.78-1.49.78-2.38 0-2.21-1.79-4-4-4z" fill="${fill}" stroke="${stroke}" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"/></svg>`;
      case 'r':
        return `<svg viewBox="0 0 45 45"><g fill="${fill}" stroke="${stroke}" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><path d="M9 39h27v-3H9v3zM12 36v-4h21v4H12zM11 14V9h4v2h5V9h5v2h5V9h4v5"/><path d="M34 14l-3 3H14l-3-3"/><path d="M31 17v12.5H14V17"/><path d="M31 29.5l1.5 2.5h-20l1.5-2.5"/><path d="M11 14h23" fill="none" stroke="${detail}" stroke-width="1.3"/></g></svg>`;
      case 'n':
        return `<svg viewBox="0 0 45 45"><g fill="${fill}" stroke="${stroke}" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><path d="M22 10c10.5 1 16.5 8 16 29H15c0-9 10-6.5 8-21"/><path d="M24 18c.38 2.91-5.55 7.37-8 9-3 2-2.82 4.34-5 4-1.042-.94 1.41-3.04 0-3-1 0 .19 1.23-1 2-1 0-4.003 1-4-4 0-2 6-12 6-12s1.89-1.9 2-3.5c-.73-.994-.5-2-.5-3 1-1 3 2.5 3 2.5h2s.78-1.992 2.5-3c1 0 1 3 1 3"/><circle cx="15" cy="15.5" r="1.2" fill="${detail}" stroke="none"/></g></svg>`;
      case 'b':
        return `<svg viewBox="0 0 45 45"><g fill="${fill}" stroke="${stroke}" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><path d="M9 36c3.39-.97 10.11.43 13.5-2 3.39 2.43 10.11 1.03 13.5 2 0 0 1.65.54 3 2-.68.97-1.65.99-3 .5-3.39-.97-10.11.46-13.5-1-3.39 1.46-10.11.03-13.5 1-1.354.49-2.323.47-3-.5 1.354-1.94 3-2 3-2z"/><path d="M15 32c2.5 2.5 12.5 2.5 15 0 .5-1.5 0-2 0-2 0-2.5-2.5-4-2.5-4 5.5-1.5 6-11.5-5-15.5-11 4-10.5 14-5 15.5 0 0-2.5 1.5-2.5 4 0 0-.5.5 0 2z"/><circle cx="22.5" cy="8" r="2.5"/><path d="M17.5 26h10M15 30h15M22.5 15.5v5M20 18h5" fill="none" stroke="${detail}" stroke-width="1.4"/></g></svg>`;
      case 'q':
        return `<svg viewBox="0 0 45 45"><g fill="${fill}" stroke="${stroke}" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><circle cx="6" cy="12" r="2.3"/><circle cx="14" cy="9" r="2.3"/><circle cx="22.5" cy="8" r="2.3"/><circle cx="31" cy="9" r="2.3"/><circle cx="39" cy="12" r="2.3"/><path d="M9 26c8.5-1.5 21-1.5 27 0l2.5-12.5L31 25l-.3-14.1-5.2 13.6-3-14.5-3 14.5-5.2-13.6L14 25 6.5 13.5 9 26z"/><path d="M9 26c0 2 1.5 2 2.5 4 1 1.5 1 1 .5 3.5-1.5 1-1.5 2.5-1.5 2.5-1.5 1.5.5 2.5.5 2.5 6.5 1 16.5 1 23 0 0 0 1.5-1 0-2.5 0 0 .5-1.5-1-2.5-.5-2.5-.5-2 .5-3.5 1-2 2.5-2 2.5-4-8.5-1.5-18.5-1.5-27 0z"/><path d="M11.5 30c3.5-1 18.5-1 22 0M12 33.5c6-1 15-1 21 0" fill="none" stroke="${detail}" stroke-width="1.3"/></g></svg>`;
      case 'k':
        return `<svg viewBox="0 0 45 45"><g fill="${fill}" stroke="${stroke}" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><path d="M22.5 11.63V6M20 8h5" fill="none" stroke="${stroke}" stroke-width="1.8"/><path d="M22.5 25s4.5-7.5 3-10.5c0 0-1-2.5-3-2.5s-3 2.5-3 2.5c-1.5 3 3 10.5 3 10.5"/><path d="M11.5 37c5.5 3.5 15.5 3.5 21 0v-7s9-4.5 6-10.5c-4-6.5-13.5-3.5-16 4V27v-3.5c-3.5-7.5-13-10.5-16-4-3 6 5 10 5 10V37z"/><path d="M11.5 30c5.5-3 15.5-3 21 0M11.5 33.5c5.5-3 15.5-3 21 0M11.5 37c5.5-3 15.5-3 21 0" fill="none" stroke="${detail}" stroke-width="1.3"/></g></svg>`;
      default:
        return '';
    }
  }

  const dom = {
    wrapper: document.getElementById('chess-wrapper'),
    board: document.getElementById('chess-board'),
    rankGutter: document.getElementById('chess-rank-gutter'),
    fileGutter: document.getElementById('chess-file-gutter'),
    soundBtns: document.querySelectorAll('.chess-sound-toggle'),
    evalWrap: document.getElementById('chess-eval-wrap'),
    evalBar: document.querySelector('.eval-bar'),
    evalFill: document.getElementById('chess-eval-fill'),
    evalScore: document.getElementById('chess-eval-score'),
    topAvatar: document.getElementById('chess-top-avatar'),
    topName: document.getElementById('chess-top-name'),
    topElo: document.getElementById('chess-top-elo'),
    topCap: document.getElementById('chess-top-cap'),
    topClock: document.getElementById('chess-top-clock'),
    bottomAvatar: document.getElementById('chess-bottom-avatar'),
    bottomName: document.getElementById('chess-bottom-name'),
    bottomElo: document.getElementById('chess-bottom-elo'),
    bottomCap: document.getElementById('chess-bottom-cap'),
    bottomClock: document.getElementById('chess-bottom-clock'),
    promoModal: document.getElementById('chess-promo-modal'),
    promoBtns: document.querySelectorAll('.promo-btn'),
    overlay: document.getElementById('chess-overlay'),
    overlayCard: document.getElementById('chess-overlay-card'),
    overlayTitle: document.getElementById('chess-overlay-title'),
    overlayDesc: document.getElementById('chess-overlay-desc'),
    overlayRetryBtn: document.getElementById('chess-overlay-retry-btn'),

    // Bots sidebar
    cbEngineBadge: document.getElementById('cb-engine-badge'),
    cbPlayerElo: document.getElementById('cb-player-elo'),
    cbRecord: document.getElementById('cb-record'),
    cbResetEloBtn: document.getElementById('cb-reset-elo-btn'),
    cbBotSearch: document.getElementById('cb-bot-search'),
    cbBotList: document.getElementById('cb-bot-list'),
    cbSideGroup: document.getElementById('cb-side-group'),
    cbTimeGroup: document.getElementById('cb-time-group'),
    cbMovesList: document.getElementById('cb-moves-list'),
    cbFlipBtn: document.getElementById('cb-flip-btn'),
    cbResignBtn: document.getElementById('cb-resign-btn'),
    cbNewGameBtn: document.getElementById('cb-new-game-btn'),

    // Puzzles sidebar
    cpElo: document.getElementById('cp-elo'),
    cpStreak: document.getElementById('cp-streak'),
    cpSolved: document.getElementById('cp-solved'),
    cpTurnDot: document.getElementById('cp-turn-dot'),
    cpTurnText: document.getElementById('cp-turn-text'),
    cpPuzzleElo: document.getElementById('cp-puzzle-elo'),
    cpTheme: document.getElementById('cp-theme'),
    cpStatus: document.getElementById('cp-status'),
    cpHintBtn: document.getElementById('cp-hint-btn'),
    cpRetryBtn: document.getElementById('cp-retry-btn'),
    cpSolutionBtn: document.getElementById('cp-solution-btn'),
    cpResetEloBtn: document.getElementById('cp-reset-elo-btn'),
    cpBestElo: document.getElementById('cp-best-elo'),
    cpBestStreak: document.getElementById('cp-best-streak'),
    cpAccuracy: document.getElementById('cp-accuracy'),
    cpAttempts: document.getElementById('cp-attempts'),
    cpFlipBtn: document.getElementById('cp-flip-btn'),
    cpNextBtn: document.getElementById('cp-next-btn'),
  };

  let activeMode = 'minesweeper'; // 'chess-bots' | 'chess-puzzles' | other

  let botsStats = loadJSON(BOTS_STATS_KEY, { elo: 800, w: 0, d: 0, l: 0 });
  let puzzleStats = loadJSON(PUZZLE_STATS_KEY, {
    elo: 800,
    bestElo: 800,
    streak: 0,
    bestStreak: 0,
    solved: 0,
    attempts: 0,
  });

  function loadJSON(key, fallback) {
    try {
      const raw = localStorage.getItem(key);
      if (raw) return { ...fallback, ...JSON.parse(raw) };
    } catch {
      // Ignore storage errors
    }
    return { ...fallback };
  }

  function saveJSON(key, data) {
    try {
      localStorage.setItem(key, JSON.stringify(data));
    } catch {
      // Ignore quota errors
    }
  }

  // ---------------- Shared Chess State ----------------
  let botMatch = {
    botId: 'martin',
    sidePref: 'w', // 'w' | 'r' | 'b'
    playerColor: 'w',
    timeLimit: 0, // seconds, 0 = untimed
    clocks: { w: 0, b: 0 },
    lowWarned: { w: false, b: false },
    clockInterval: null,
    state: C.parseFEN(C.START_FEN),
    historyCounts: new Map(),
    sanMoves: [],
    lastMove: null, // { fromR, fromC, toR, toC }
    flipped: false,
    over: false,
    botTimer: null,
    premove: null, // { fromR, fromC, toR, toC }
  };

  let puzzleMatch = {
    current: null,
    stepIdx: 0,
    state: null,
    flipped: false,
    lastMove: null,
    hintSq: null, // [r, c]
    badge: null, // { r, c, kind: 'correct' | 'wrong' }
    failedThisPuzzle: false,
    finished: false,
    animating: false,
    recentIds: [],
    oppTimer: null,
    autoTimer: null,
  };

  let selectedSq = null; // [r, c]
  let pendingPromo = null; // { fromR, fromC, toR, toC, color }
  let dragState = null;

  function isChessMode() {
    return activeMode === 'chess-bots' || activeMode === 'chess-puzzles';
  }

  function currentCtx() {
    return activeMode === 'chess-puzzles' ? puzzleMatch : botMatch;
  }

  function updateChessScale() {
    if (!dom.wrapper || dom.wrapper.classList.contains('hidden')) return;
    const evalOffset = activeMode === 'chess-bots' ? 42 : 0;
    const availW = Math.max(280, dom.wrapper.clientWidth - evalOffset - 36);
    const availH = Math.max(280, dom.wrapper.clientHeight - 116);
    const sq = Math.max(38, Math.min(120, Math.floor(Math.min(availW / 8, availH / 8))));
    document.documentElement.style.setProperty('--chess-sq', `${sq}px`);
  }

  // ---------------- Realistic Elo Calculation ----------------
  // K shrinks as your Elo rises (harder to climb at high ratings) and rewards upsets more than farming weak opponents.
  function getKFactor(playerElo, gamesPlayed = 10) {
    let k = 40 - Math.max(0, playerElo - 800) * 0.02;
    if (gamesPlayed < 5 && playerElo < 1200) {
      k += 6;
    }
    return Math.max(10, Math.min(46, Math.round(k)));
  }

  function calcEloDelta(playerElo, oppElo, score, gamesPlayed = 10) {
    const k = getKFactor(playerElo, gamesPlayed);
    const expected = 1 / (1 + Math.pow(10, (oppElo - playerElo) / 400));
    const diff = playerElo - oppElo; // positive = player stronger, negative = opponent stronger
    const upsetGap = Math.max(0, -diff);

    if (score === 1) {
      if (diff >= 650) return 0;
      if (diff >= 400) return 1;
      const upsetMult = 1 + upsetGap / 260;
      return Math.max(1, Math.round(k * (1 - expected) * upsetMult));
    }
    if (score === 0) {
      return Math.min(-1, Math.round(k * (0 - expected)));
    }
    const drawMult = upsetGap > 0 ? 1 + upsetGap / 500 : 1;
    return Math.round(k * (0.5 - expected) * drawMult);
  }

  // ---------------- Bots Match Logic ----------------
  function stopBotTimers() {
    if (botMatch.clockInterval !== null) {
      clearInterval(botMatch.clockInterval);
      botMatch.clockInterval = null;
    }
    if (botMatch.botTimer !== null) {
      clearTimeout(botMatch.botTimer);
      botMatch.botTimer = null;
    }
  }

  function formatClock(sec) {
    if (botMatch.timeLimit === 0) return '--:--';
    const s = Math.max(0, sec);
    const m = Math.floor(s / 60);
    const r = s % 60;
    return `${String(m).padStart(2, '0')}:${String(r).padStart(2, '0')}`;
  }

  function startBotClock() {
    if (botMatch.clockInterval !== null) clearInterval(botMatch.clockInterval);
    if (botMatch.timeLimit === 0 || botMatch.over) return;

    botMatch.clockInterval = setInterval(() => {
      if (activeMode !== 'chess-bots' || botMatch.over) return;
      const turn = botMatch.state.turn;
      botMatch.clocks[turn] -= 1;
      if (botMatch.clocks[turn] === 10 && !botMatch.lowWarned[turn]) {
        botMatch.lowWarned[turn] = true;
        playChessSound('tenseconds');
      }
      updatePlayerBars();
      if (botMatch.clocks[turn] <= 0) {
        const winner = turn === 'w' ? 'b' : 'w';
        finishBotGame(winner, 'Timeout');
      }
    }, 1000);
  }

  function startNewBotGame(playStartSound = true) {
    stopBotTimers();
    if (window.StockfishBridge) window.StockfishBridge.cancelBotSearch();
    selectedSq = null;
    pendingPromo = null;
    dom.promoModal.classList.add('hidden');
    dom.overlay.classList.add('hidden');

    const pColor = botMatch.sidePref === 'r' ? (Math.random() < 0.5 ? 'w' : 'b') : botMatch.sidePref;
    botMatch.playerColor = pColor;
    botMatch.flipped = pColor === 'b';
    botMatch.state = C.parseFEN(C.START_FEN);
    botMatch.historyCounts = new Map([[C.positionKey(botMatch.state), 1]]);
    botMatch.sanMoves = [];
    botMatch.lastMove = null;
    botMatch.over = false;
    botMatch.premove = null;
    botMatch.clocks = { w: botMatch.timeLimit, b: botMatch.timeLimit };
    botMatch.lowWarned = { w: false, b: false };

    renderBotsSidebarStats();
    renderMovesList();
    renderChessBoard();
    updateEvalBar();
    updatePlayerBars();
    if (activeMode === 'chess-bots') {
      if (playStartSound) playChessSound('game-start');
      startBotClock();
      if (botMatch.state.turn !== botMatch.playerColor) {
        scheduleBotMove();
      }
    }
  }

  function finishBotGame(winnerColor, reason) {
    if (botMatch.over) return;
    botMatch.over = true;
    botMatch.premove = null;
    stopBotTimers();
    if (window.StockfishBridge) window.StockfishBridge.cancelBotSearch();
    if (reason !== 'Checkmate') {
      playChessSound('game-end');
    }

    const bot = BOTS[botMatch.botId];
    let score = 0.5;
    let title = 'DRAW';
    let cardClass = '';
    if (winnerColor === botMatch.playerColor) {
      score = 1;
      title = 'YOU WIN!';
      cardClass = 'win';
      botsStats.w += 1;
    } else if (winnerColor !== null) {
      score = 0;
      title = `${bot.name.toUpperCase()} WINS`;
      cardClass = 'lose';
      botsStats.l += 1;
    } else {
      botsStats.d += 1;
    }

    const gamesPlayed = botsStats.w + botsStats.d + botsStats.l;
    const delta = calcEloDelta(botsStats.elo, bot.elo, score, Math.max(0, gamesPlayed - 1));
    botsStats.elo = Math.max(100, botsStats.elo + delta);
    saveJSON(BOTS_STATS_KEY, botsStats);
    renderBotsSidebarStats();
    updatePlayerBars();

    const sign = delta >= 0 ? `+${delta}` : String(delta);
    dom.overlayCard.classList.remove('win', 'lose');
    if (cardClass) dom.overlayCard.classList.add(cardClass);
    dom.overlayTitle.textContent = title;
    dom.overlayDesc.textContent = `${reason} • ${sign} Elo (Now ${botsStats.elo})`;
    dom.overlay.classList.remove('hidden');
  }

  function executeBotMove(move) {
    const moverColor = botMatch.state.turn;
    const san = C.moveToSAN(botMatch.state, move);
    botMatch.sanMoves.push(san);
    botMatch.state = C.applyMove(botMatch.state, move);
    botMatch.lastMove = { fromR: move.fromR, fromC: move.fromC, toR: move.toR, toC: move.toC };

    const key = C.positionKey(botMatch.state);
    botMatch.historyCounts.set(key, (botMatch.historyCounts.get(key) || 0) + 1);

    renderMovesList();
    updateEvalBar();

    const status = C.getGameStatus(botMatch.state, botMatch.historyCounts);
    playMoveOutcomeSound(move, botMatch.state, moverColor === botMatch.playerColor, status.over, status.reason === 'Checkmate');

    if (status.over) {
      renderChessBoard();
      updatePlayerBars();
      finishBotGame(status.winner, status.reason);
      return;
    }

    if (botMatch.state.turn !== botMatch.playerColor) {
      renderChessBoard();
      updatePlayerBars();
      scheduleBotMove();
    } else {
      // Check queued premove!
      if (botMatch.premove) {
        const pm = botMatch.premove;
        botMatch.premove = null;
        const legal = C.generateLegalMoves(botMatch.state);
        const match = legal.find(
          (m) =>
            m.fromR === pm.fromR &&
            m.fromC === pm.fromC &&
            m.toR === pm.toR &&
            m.toC === pm.toC &&
            (!m.promo || m.promo === 'q')
        );
        if (match) {
          executeBotMove(match);
          return;
        }
      }
      renderChessBoard();
      updatePlayerBars();
    }
  }

  function scheduleBotMove() {
    if (botMatch.over || activeMode !== 'chess-bots') return;
    if (botMatch.botTimer !== null) clearTimeout(botMatch.botTimer);
    const bot = BOTS[botMatch.botId];
    const sf = window.StockfishBridge;

    botMatch.botTimer = setTimeout(() => {
      botMatch.botTimer = null;
      if (botMatch.over || activeMode !== 'chess-bots') return;

      // Martin (400) sometimes picks a random legal move so beginners have fun
      if (bot.elo <= 450 && Math.random() < 0.35) {
        const legal = C.generateLegalMoves(botMatch.state);
        if (legal.length > 0) {
          executeBotMove(legal[Math.floor(Math.random() * legal.length)]);
          return;
        }
      }

      if (sf && sf.isAvailable()) {
        const fen = C.toFEN(botMatch.state);
        const started = sf.getBotMove(fen, bot.elo, (uci) => {
          if (botMatch.over || activeMode !== 'chess-bots') return;
          const legal = C.generateLegalMoves(botMatch.state);
          const match = legal.find((m) => C.moveToUCI(m) === uci);
          if (match) executeBotMove(match);
        });
        if (started) return;
      }

      const move = C.pickBotMove(botMatch.state, bot.elo);
      if (move) executeBotMove(move);
    }, 240);
  }

  function applyEvalDisplay(res) {
    let pct = 50;
    let label = '0.0';
    if (res.mate !== null) {
      pct = res.mate > 0 ? 100 : 0;
      label = `${res.mate > 0 ? '+' : '-'}M${Math.abs(res.mate)}`;
    } else {
      const cp = res.cp;
      const pawns = (cp / 100).toFixed(1);
      label = cp > 0 ? `+${pawns}` : pawns;
      pct = Math.max(4, Math.min(96, 50 + 50 * (2 / (1 + Math.exp(-0.004 * cp)) - 1)));
    }
    dom.evalFill.style.height = `${pct}%`;
    dom.evalScore.textContent = label;
  }

  function updateEvalBar() {
    if (activeMode !== 'chess-bots') return;
    if (dom.evalBar) dom.evalBar.classList.toggle('flipped', botMatch.flipped);

    const status = C.getGameStatus(botMatch.state, botMatch.historyCounts);
    if (status.over) {
      if (status.winner) {
        dom.evalFill.style.height = `${status.winner === 'w' ? 100 : 0}%`;
        dom.evalScore.textContent = status.winner === 'w' ? '+M' : '-M';
      } else {
        dom.evalFill.style.height = '50%';
        dom.evalScore.textContent = '0.0';
      }
      return;
    }

    // Immediate quick estimate so bar never freezes, then upgrade live with Stockfish depth 14
    const quick = C.evaluateSearch(botMatch.state, 2);
    applyEvalDisplay(quick);

    const sf = window.StockfishBridge;
    if (sf && sf.isAvailable()) {
      const expectedFen = C.toFEN(botMatch.state);
      sf.evaluateFEN(expectedFen, (sfRes) => {
        if (activeMode !== 'chess-bots') return;
        if (C.toFEN(botMatch.state) !== expectedFen) return;
        applyEvalDisplay(sfRes);
      });
    }
  }

  function computeCaptured(board) {
    const startCounts = { p: 8, n: 2, b: 2, r: 2, q: 1 };
    const cur = { w: { p: 0, n: 0, b: 0, r: 0, q: 0 }, b: { p: 0, n: 0, b: 0, r: 0, q: 0 } };
    for (let r = 0; r < 8; r++) {
      for (let c = 0; c < 8; c++) {
        const p = board[r][c];
        if (p && p.type !== 'k') cur[p.color][p.type] += 1;
      }
    }
    const sym = { q: '♛', r: '♜', b: '♝', n: '♞', p: '♟' };
    const val = { q: 9, r: 5, b: 3, n: 3, p: 1 };
    const capByW = [];
    const capByB = [];
    let matW = 0;
    let matB = 0;

    for (const t of ['q', 'r', 'b', 'n', 'p']) {
      const lostB = Math.max(0, startCounts[t] - cur.b[t]);
      const lostW = Math.max(0, startCounts[t] - cur.w[t]);
      for (let i = 0; i < lostB; i++) capByW.push(sym[t]);
      for (let i = 0; i < lostW; i++) capByB.push(sym[t]);
      matW += cur.w[t] * val[t];
      matB += cur.b[t] * val[t];
    }

    const diff = matW - matB;
    return {
      w: capByW.join('') + (diff > 0 ? ` +${diff}` : ''),
      b: capByB.join('') + (diff < 0 ? ` +${-diff}` : ''),
    };
  }

  function updatePlayerBars() {
    if (activeMode === 'chess-puzzles') {
      const p = puzzleMatch.current;
      const turn = puzzleMatch.state ? puzzleMatch.state.turn : 'w';
      const topColor = puzzleMatch.flipped ? 'w' : 'b';
      const botColor = puzzleMatch.flipped ? 'b' : 'w';

      dom.topAvatar.textContent = '🧩';
      dom.topName.textContent = topColor === 'w' ? 'White' : 'Black';
      dom.topElo.textContent = p ? `Puzzle ${p.elo}` : '';
      dom.topCap.textContent = '';
      dom.topClock.textContent = '--:--';
      dom.topClock.className = 'player-clock mono';

      dom.bottomAvatar.textContent = '👤';
      dom.bottomName.textContent = botColor === 'w' ? 'White' : 'Black';
      dom.bottomElo.textContent = `Elo ${puzzleStats.elo}`;
      dom.bottomCap.textContent = '';
      dom.bottomClock.textContent = turn === botColor ? 'YOUR TURN' : '...';
      dom.bottomClock.className = 'player-clock mono' + (turn === botColor ? ' active-clock' : '');
      return;
    }

    const bot = BOTS[botMatch.botId];
    const topColor = botMatch.flipped ? 'w' : 'b';
    const bottomColor = botMatch.flipped ? 'b' : 'w';
    const caps = computeCaptured(botMatch.state.board);

    const fillSlot = (isTop, color) => {
      const isBot = color !== botMatch.playerColor;
      const av = isTop ? dom.topAvatar : dom.bottomAvatar;
      const nm = isTop ? dom.topName : dom.bottomName;
      const el = isTop ? dom.topElo : dom.bottomElo;
      const cp = isTop ? dom.topCap : dom.bottomCap;
      const cl = isTop ? dom.topClock : dom.bottomClock;

      av.textContent = isBot ? bot.avatar : '👤';
      nm.textContent = isBot ? bot.name : 'RIOT';
      el.textContent = String(isBot ? bot.elo : botsStats.elo);
      cp.textContent = caps[color];
      cl.textContent = formatClock(botMatch.clocks[color]);
      const isActiveTurn = !botMatch.over && botMatch.state.turn === color && botMatch.timeLimit > 0;
      const isLow = isActiveTurn && botMatch.clocks[color] <= 20;
      cl.className = 'player-clock mono' + (isLow ? ' low-clock' : isActiveTurn ? ' active-clock' : '');
    };

    fillSlot(true, topColor);
    fillSlot(false, bottomColor);
  }

  function renderBotsSidebarStats() {
    dom.cbPlayerElo.textContent = String(botsStats.elo);
    dom.cbRecord.textContent = `${botsStats.w}/${botsStats.d}/${botsStats.l}`;
  }

  function renderMovesList() {
    dom.cbMovesList.innerHTML = '';
    for (let i = 0; i < botMatch.sanMoves.length; i += 2) {
      const numEl = document.createElement('span');
      numEl.className = 'move-num';
      numEl.textContent = `${i / 2 + 1}.`;

      const wEl = document.createElement('span');
      wEl.textContent = botMatch.sanMoves[i] || '';

      const bEl = document.createElement('span');
      bEl.textContent = botMatch.sanMoves[i + 1] || '';

      dom.cbMovesList.append(numEl, wEl, bEl);
    }
    dom.cbMovesList.scrollTop = dom.cbMovesList.scrollHeight;
  }

  // ---------------- Puzzles Logic ----------------
  function renderPuzzleStats() {
    dom.cpElo.textContent = String(puzzleStats.elo);
    dom.cpStreak.textContent = String(puzzleStats.streak);
    dom.cpSolved.textContent = String(puzzleStats.solved);
    dom.cpBestElo.textContent = String(puzzleStats.bestElo);
    dom.cpBestStreak.textContent = String(puzzleStats.bestStreak);
    dom.cpAttempts.textContent = String(puzzleStats.attempts);
    const acc = puzzleStats.attempts > 0 ? Math.round((puzzleStats.solved / puzzleStats.attempts) * 100) : 0;
    dom.cpAccuracy.textContent = `${acc}%`;
  }

  function pickAdaptivePuzzle() {
    if (PUZZLES.length === 0) return null;
    const pool = PUZZLES.filter((p) => !puzzleMatch.recentIds.includes(p.id));
    const candidates = pool.length > 0 ? pool : PUZZLES;
    const near = candidates.filter((p) => Math.abs(p.elo - puzzleStats.elo) <= 160);
    if (near.length > 0) {
      return near[Math.floor(Math.random() * near.length)];
    }
    const sorted = candidates
      .slice()
      .sort((a, b) => Math.abs(a.elo - puzzleStats.elo) - Math.abs(b.elo - puzzleStats.elo));
    const topSlice = sorted.slice(0, Math.min(20, sorted.length));
    return topSlice[Math.floor(Math.random() * topSlice.length)];
  }

  function loadPuzzle(puzzle) {
    if (!puzzle) return;
    if (puzzleMatch.oppTimer !== null) {
      clearTimeout(puzzleMatch.oppTimer);
      puzzleMatch.oppTimer = null;
    }
    if (puzzleMatch.autoTimer !== null) {
      clearTimeout(puzzleMatch.autoTimer);
      puzzleMatch.autoTimer = null;
    }

    puzzleMatch.current = puzzle;
    puzzleMatch.stepIdx = 0;
    puzzleMatch.state = C.parseFEN(puzzle.fen);
    puzzleMatch.flipped = puzzleMatch.state.turn === 'b';
    if (puzzle.setup && puzzle.setup.length >= 4) {
      const [fromR, fromC] = C.squareToCoords(puzzle.setup.slice(0, 2));
      const [toR, toC] = C.squareToCoords(puzzle.setup.slice(2, 4));
      puzzleMatch.lastMove = { fromR, fromC, toR, toC };
    } else {
      puzzleMatch.lastMove = null;
    }
    puzzleMatch.hintSq = null;
    puzzleMatch.badge = null;
    puzzleMatch.failedThisPuzzle = false;
    puzzleMatch.finished = false;
    puzzleMatch.animating = false;
    selectedSq = null;

    puzzleMatch.recentIds.push(puzzle.id);
    if (puzzleMatch.recentIds.length > 80) puzzleMatch.recentIds.shift();

    const isWhite = puzzleMatch.state.turn === 'w';
    dom.cpTurnDot.classList.toggle('black', !isWhite);
    dom.cpTurnText.textContent = isWhite ? 'White to Move' : 'Black to Move';
    const winStake = calcEloDelta(puzzleStats.elo, puzzle.elo, 1, puzzleStats.attempts);
    const lossStake = calcEloDelta(puzzleStats.elo, puzzle.elo, 0, puzzleStats.attempts);
    dom.cpPuzzleElo.textContent = `Elo ${puzzle.elo} (+${winStake}/${lossStake})`;
    dom.cpTheme.textContent = `Theme: ${puzzle.theme}`;
    dom.cpStatus.classList.add('hidden');
    dom.overlay.classList.add('hidden');

    renderPuzzleStats();
    renderChessBoard();
    updatePlayerBars();
  }

  function setPuzzleStatus(msg, good) {
    dom.cpStatus.textContent = msg;
    dom.cpStatus.classList.remove('hidden', 'good', 'bad');
    dom.cpStatus.classList.add(good ? 'good' : 'bad');
  }

  function executePuzzleMove(move) {
    const puzzle = puzzleMatch.current;
    if (!puzzle || puzzleMatch.finished || puzzleMatch.animating) return;

    const expectedUci = puzzle.moves[puzzleMatch.stepIdx];
    const playedUci = C.moveToUCI(move);

    const prevState = puzzleMatch.state;
    const prevLastMove = puzzleMatch.lastMove;
    const nextState = C.applyMove(prevState, move);
    const nextStatus = C.getGameStatus(nextState);
    const isAltMate = puzzleMatch.stepIdx === puzzle.moves.length - 1 && nextStatus.reason === 'Checkmate';

    if (playedUci !== expectedUci && !isAltMate) {
      playChessSound('illegal');
      if (!puzzleMatch.failedThisPuzzle) {
        puzzleMatch.failedThisPuzzle = true;
        const delta = calcEloDelta(puzzleStats.elo, puzzle.elo, 0, puzzleStats.attempts);
        puzzleStats.attempts += 1;
        puzzleStats.streak = 0;
        puzzleStats.elo = Math.max(100, puzzleStats.elo + delta);
        saveJSON(PUZZLE_STATS_KEY, puzzleStats);
        renderPuzzleStats();
        setPuzzleStatus(`Wrong move (${delta} Elo)`, false);
      } else {
        setPuzzleStatus('Wrong move — try again', false);
      }

      // Show wrong move + red X badge, then auto-restart back after 0.4s
      puzzleMatch.animating = true;
      puzzleMatch.state = nextState;
      puzzleMatch.lastMove = { fromR: move.fromR, fromC: move.fromC, toR: move.toR, toC: move.toC };
      puzzleMatch.badge = { r: move.toR, c: move.toC, kind: 'wrong' };
      selectedSq = null;
      renderChessBoard();

      if (puzzleMatch.autoTimer !== null) clearTimeout(puzzleMatch.autoTimer);
      puzzleMatch.autoTimer = setTimeout(() => {
        puzzleMatch.autoTimer = null;
        puzzleMatch.state = prevState;
        puzzleMatch.lastMove = prevLastMove;
        puzzleMatch.badge = null;
        puzzleMatch.animating = false;
        renderChessBoard();
      }, 400);
      return;
    }

    // Correct move!
    puzzleMatch.state = nextState;
    puzzleMatch.lastMove = { fromR: move.fromR, fromC: move.fromC, toR: move.toR, toC: move.toC };
    puzzleMatch.hintSq = null;
    puzzleMatch.badge = { r: move.toR, c: move.toC, kind: 'correct' };
    puzzleMatch.stepIdx += 1;
    selectedSq = null;

    const isPuzzleDone = puzzleMatch.stepIdx >= puzzle.moves.length || isAltMate;
    playMoveOutcomeSound(move, puzzleMatch.state, true, false, nextStatus.reason === 'Checkmate');

    if (isPuzzleDone) {
      playChessSound('notify');
      puzzleMatch.finished = true;
      if (!puzzleMatch.failedThisPuzzle) {
        const delta = calcEloDelta(puzzleStats.elo, puzzle.elo, 1, puzzleStats.attempts);
        puzzleStats.attempts += 1;
        puzzleStats.solved += 1;
        puzzleStats.streak += 1;
        if (puzzleStats.streak > puzzleStats.bestStreak) puzzleStats.bestStreak = puzzleStats.streak;
        puzzleStats.elo += delta;
        if (puzzleStats.elo > puzzleStats.bestElo) puzzleStats.bestElo = puzzleStats.elo;
        saveJSON(PUZZLE_STATS_KEY, puzzleStats);
        renderPuzzleStats();
        setPuzzleStatus(delta > 0 ? `Solved! +${delta} Elo` : 'Solved! +0 Elo', true);
      } else {
        setPuzzleStatus('Puzzle completed!', true);
      }
      renderChessBoard();
      updatePlayerBars();

      // Auto-advance to the next puzzle
      if (puzzleMatch.autoTimer !== null) clearTimeout(puzzleMatch.autoTimer);
      puzzleMatch.autoTimer = setTimeout(() => {
        puzzleMatch.autoTimer = null;
        if (activeMode === 'chess-puzzles') {
          loadPuzzle(pickAdaptivePuzzle());
        }
      }, 700);
      return;
    }

    setPuzzleStatus('Best move! Keep going...', true);
    renderChessBoard();
    updatePlayerBars();

    // Play opponent reply automatically
    const replyUci = puzzle.moves[puzzleMatch.stepIdx];
    puzzleMatch.oppTimer = setTimeout(() => {
      puzzleMatch.oppTimer = null;
      if (puzzleMatch.finished) return;
      const legal = C.generateLegalMoves(puzzleMatch.state);
      const reply = legal.find((m) => C.moveToUCI(m) === replyUci);
      if (reply) {
        puzzleMatch.state = C.applyMove(puzzleMatch.state, reply);
        puzzleMatch.lastMove = { fromR: reply.fromR, fromC: reply.fromC, toR: reply.toR, toC: reply.toC };
        puzzleMatch.badge = null;
        puzzleMatch.stepIdx += 1;
        playMoveOutcomeSound(reply, puzzleMatch.state, false, false, false);
        renderChessBoard();
        updatePlayerBars();
      }
    }, 300);
  }

  // ---------------- Board Rendering & Interactions (Click, Drag, Premove) ----------------
  function renderChessBoard() {
    const ctx = currentCtx();
    const st = ctx.state;
    if (!st) return;

    const legal = C.generateLegalMoves(st);
    const inCheck = C.isInCheck(st, st.turn);
    const isPlayerTurn =
      activeMode === 'chess-bots'
        ? !botMatch.over && st.turn === botMatch.playerColor
        : !puzzleMatch.finished && !puzzleMatch.animating && puzzleMatch.stepIdx % 2 === 0;

    const selMoves = selectedSq && isPlayerTurn
      ? legal.filter((m) => m.fromR === selectedSq[0] && m.fromC === selectedSq[1])
      : [];

    dom.board.innerHTML = '';
    const fragment = document.createDocumentFragment();

    // Render outer rank (8..1) and file (a..h) gutters
    if (dom.rankGutter && dom.fileGutter) {
      dom.rankGutter.innerHTML = '';
      dom.fileGutter.innerHTML = '';
      for (let i = 0; i < 8; i++) {
        const rIdx = ctx.flipped ? 7 - i : i;
        const cIdx = ctx.flipped ? 7 - i : i;
        const rSpan = document.createElement('span');
        rSpan.textContent = String(8 - rIdx);
        dom.rankGutter.appendChild(rSpan);

        const fSpan = document.createElement('span');
        fSpan.textContent = String.fromCharCode(97 + cIdx);
        dom.fileGutter.appendChild(fSpan);
      }
    }

    for (let vr = 0; vr < 8; vr++) {
      for (let vc = 0; vc < 8; vc++) {
        const r = ctx.flipped ? 7 - vr : vr;
        const c = ctx.flipped ? 7 - vc : vc;

        const sq = document.createElement('div');
        const isLight = (r + c) % 2 === 0;
        sq.className = `c-sq ${isLight ? 'light' : 'dark'}`;
        sq.dataset.r = String(r);
        sq.dataset.c = String(c);

        if (ctx.lastMove && ((ctx.lastMove.fromR === r && ctx.lastMove.fromC === c) || (ctx.lastMove.toR === r && ctx.lastMove.toC === c))) {
          sq.classList.add('last-move');
        }
        if (selectedSq && selectedSq[0] === r && selectedSq[1] === c) {
          sq.classList.add('selected');
        }
        if (activeMode === 'chess-bots' && botMatch.premove) {
          const pm = botMatch.premove;
          if ((pm.fromR === r && pm.fromC === c) || (pm.toR === r && pm.toC === c)) {
            sq.classList.add('premove-sq');
          }
        }
        if (activeMode === 'chess-puzzles' && puzzleMatch.hintSq && puzzleMatch.hintSq[0] === r && puzzleMatch.hintSq[1] === c) {
          sq.classList.add('hint-sq');
        }
        if (activeMode === 'chess-puzzles' && puzzleMatch.badge && puzzleMatch.badge.r === r && puzzleMatch.badge.c === c) {
          sq.classList.add(puzzleMatch.badge.kind === 'correct' ? 'badge-correct-sq' : 'badge-wrong-sq');
        }

        const piece = st.board[r][c];
        if (inCheck && piece && piece.type === 'k' && piece.color === st.turn) {
          sq.classList.add('in-check');
        }

        // Legal move indicator
        const targetMove = selMoves.find((m) => m.toR === r && m.toC === c);
        if (targetMove) {
          const ind = document.createElement('span');
          ind.className = piece || targetMove.ep ? 'legal-capture' : 'legal-dot';
          sq.appendChild(ind);
        }

        if (piece) {
          const pEl = document.createElement('div');
          pEl.className = 'c-piece';
          pEl.innerHTML = getPieceSVG(piece.color, piece.type);
          sq.appendChild(pEl);
        }

        if (activeMode === 'chess-puzzles' && puzzleMatch.badge && puzzleMatch.badge.r === r && puzzleMatch.badge.c === c) {
          const badge = document.createElement('span');
          badge.className = `move-badge ${puzzleMatch.badge.kind}`;
          badge.innerHTML = puzzleMatch.badge.kind === 'correct'
            ? '<svg viewBox="0 0 24 24" fill="none" stroke="#fff" stroke-width="3.4" stroke-linecap="round" stroke-linejoin="round"><polyline points="20 6 9 17 4 12"/></svg>'
            : '<svg viewBox="0 0 24 24" fill="none" stroke="#fff" stroke-width="3.4" stroke-linecap="round"><line x1="6" y1="6" x2="18" y2="18"/><line x1="18" y1="6" x2="6" y2="18"/></svg>';
          sq.appendChild(badge);
        }

        fragment.appendChild(sq);
      }
    }

    dom.board.appendChild(fragment);
  }

  function tryCompletePlayerMove(fromR, fromC, toR, toC) {
    const ctx = currentCtx();
    const st = ctx.state;

    // Handle Premove when it's Bot's turn
    if (activeMode === 'chess-bots' && !botMatch.over && st.turn !== botMatch.playerColor) {
      const p = st.board[fromR][fromC];
      if (p && p.color === botMatch.playerColor && (fromR !== toR || fromC !== toC)) {
        botMatch.premove = { fromR, fromC, toR, toC };
        selectedSq = null;
        playChessSound('premove');
        renderChessBoard();
        return true;
      }
      return false;
    }

    if (activeMode === 'chess-bots' && botMatch.over) return false;
    if (activeMode === 'chess-puzzles' && (puzzleMatch.finished || puzzleMatch.animating || puzzleMatch.stepIdx % 2 !== 0)) return false;

    const legal = C.generateLegalMoves(st);
    const matching = legal.filter((m) => m.fromR === fromR && m.fromC === fromC && m.toR === toR && m.toC === toC);
    if (matching.length === 0) {
      const destPiece = st.board[toR][toC];
      const ownColor = activeMode === 'chess-bots' ? botMatch.playerColor : st.turn;
      if (!destPiece || destPiece.color !== ownColor) {
        playChessSound('illegal');
      }
      return false;
    }

    if (matching.length > 1 && matching[0].promo) {
      // Open Promotion Modal
      pendingPromo = { fromR, fromC, toR, toC, color: st.turn };
      dom.promoBtns.forEach((btn) => {
        btn.innerHTML = getPieceSVG(st.turn, btn.dataset.promo);
      });
      dom.promoModal.classList.remove('hidden');
      return true;
    }

    selectedSq = null;
    if (activeMode === 'chess-bots') {
      executeBotMove(matching[0]);
    } else {
      executePuzzleMove(matching[0]);
    }
    return true;
  }

  // Pointer-based Click + Drag-and-Drop + Premove
  dom.board.addEventListener('contextmenu', (e) => {
    e.preventDefault();
    if (activeMode === 'chess-bots' && botMatch.premove) {
      botMatch.premove = null;
      selectedSq = null;
      renderChessBoard();
    } else if (selectedSq) {
      selectedSq = null;
      renderChessBoard();
    }
  });

  dom.board.addEventListener('pointerdown', (e) => {
    if (e.button !== 0 || pendingPromo) return;
    const sqEl = e.target.closest('.c-sq');
    if (!sqEl) return;

    const r = Number(sqEl.dataset.r);
    const c = Number(sqEl.dataset.c);
    const ctx = currentCtx();
    const st = ctx.state;
    const piece = st.board[r][c];
    const ownColor = activeMode === 'chess-bots' ? botMatch.playerColor : st.turn;

    // If a square was already selected and user clicks a target square
    if (selectedSq) {
      if (selectedSq[0] === r && selectedSq[1] === c) {
        selectedSq = null;
        renderChessBoard();
        return;
      }
      if (tryCompletePlayerMove(selectedSq[0], selectedSq[1], r, c)) {
        return;
      }
    }

    // Can select / drag own piece (either on own turn OR during bot turn for premove!)
    if (piece && piece.color === ownColor) {
      if (activeMode === 'chess-bots' && botMatch.premove) {
        botMatch.premove = null;
      }
      selectedSq = [r, c];
      const pieceEl = sqEl.querySelector('.c-piece');
      dragState = {
        fromR: r,
        fromC: c,
        startX: e.clientX,
        startY: e.clientY,
        moved: false,
        pieceEl,
        ghost: null,
        color: piece.color,
        type: piece.type,
      };
      renderChessBoard();
    } else {
      selectedSq = null;
      renderChessBoard();
    }
  });

  document.addEventListener('pointermove', (e) => {
    if (!dragState) return;
    const dx = e.clientX - dragState.startX;
    const dy = e.clientY - dragState.startY;
    if (!dragState.moved && Math.hypot(dx, dy) > 6) {
      dragState.moved = true;
      const ghost = document.createElement('div');
      ghost.className = 'drag-ghost';
      ghost.innerHTML = getPieceSVG(dragState.color, dragState.type);
      document.body.appendChild(ghost);
      dragState.ghost = ghost;

      // Dim original square's piece
      const origSq = dom.board.querySelector(`.c-sq[data-r="${dragState.fromR}"][data-c="${dragState.fromC}"] .c-piece`);
      if (origSq) origSq.classList.add('dragging');
    }

    if (dragState.ghost) {
      dragState.ghost.style.left = `${e.clientX}px`;
      dragState.ghost.style.top = `${e.clientY}px`;
    }
  });

  document.addEventListener('pointerup', (e) => {
    if (!dragState) return;
    const ds = dragState;
    dragState = null;

    if (ds.ghost) {
      ds.ghost.remove();
    }

    if (ds.moved) {
      const targetEl = document.elementFromPoint(e.clientX, e.clientY)?.closest('.c-sq');
      if (targetEl) {
        const toR = Number(targetEl.dataset.r);
        const toC = Number(targetEl.dataset.c);
        if (toR !== ds.fromR || toC !== ds.fromC) {
          if (tryCompletePlayerMove(ds.fromR, ds.fromC, toR, toC)) return;
        }
      }
      renderChessBoard();
    }
  });

  // Promotion choice
  dom.promoBtns.forEach((btn) => {
    btn.addEventListener('click', () => {
      if (!pendingPromo) return;
      const pm = pendingPromo;
      const promoType = btn.dataset.promo;
      pendingPromo = null;
      dom.promoModal.classList.add('hidden');
      selectedSq = null;

      const ctx = currentCtx();
      const legal = C.generateLegalMoves(ctx.state);
      const move = legal.find(
        (m) => m.fromR === pm.fromR && m.fromC === pm.fromC && m.toR === pm.toR && m.toC === pm.toC && m.promo === promoType
      );
      if (move) {
        if (activeMode === 'chess-bots') executeBotMove(move);
        else executePuzzleMove(move);
      }
    });
  });

  // ---------------- Sidebar Event Bindings ----------------
  function renderBotList(filterText = '') {
    if (!dom.cbBotList) return;
    const q = filterText.trim().toLowerCase();
    const filtered = q
      ? BOT_LIST.filter(
          (b) =>
            b.name.toLowerCase().includes(q) ||
            b.tier.toLowerCase().includes(q) ||
            String(b.elo).includes(q)
        )
      : BOT_LIST;

    dom.cbBotList.innerHTML = '';
    if (filtered.length === 0) {
      const empty = document.createElement('div');
      empty.className = 'bot-empty';
      empty.textContent = 'No matching bots';
      dom.cbBotList.appendChild(empty);
      return;
    }

    const fragment = document.createDocumentFragment();
    for (const b of filtered) {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = `bot-card${b.id === botMatch.botId ? ' active' : ''}`;
      btn.dataset.bot = b.id;

      const av = document.createElement('span');
      av.className = 'bot-avatar';
      av.textContent = b.avatar;

      const meta = document.createElement('span');
      meta.className = 'bot-meta';
      const strong = document.createElement('strong');
      strong.textContent = b.name;
      const small = document.createElement('small');
      small.textContent = b.tier;
      meta.append(strong, small);

      const eloSpan = document.createElement('span');
      eloSpan.className = 'bot-elo mono';
      eloSpan.textContent = String(b.elo);

      btn.append(av, meta, eloSpan);
      fragment.appendChild(btn);
    }
    dom.cbBotList.appendChild(fragment);
  }

  if (dom.cbBotSearch) {
    dom.cbBotSearch.addEventListener('input', () => renderBotList(dom.cbBotSearch.value));
  }

  dom.cbBotList.addEventListener('click', (e) => {
    const card = e.target.closest('.bot-card');
    if (!card) return;
    dom.cbBotList.querySelectorAll('.bot-card').forEach((c) => c.classList.remove('active'));
    card.classList.add('active');
    botMatch.botId = card.dataset.bot;
    startNewBotGame(true);
  });

  dom.cbSideGroup.addEventListener('click', (e) => {
    const btn = e.target.closest('.pill-btn');
    if (!btn) return;
    dom.cbSideGroup.querySelectorAll('.pill-btn').forEach((b) => b.classList.remove('active'));
    btn.classList.add('active');
    botMatch.sidePref = btn.dataset.side;
    startNewBotGame();
  });

  dom.cbTimeGroup.addEventListener('click', (e) => {
    const btn = e.target.closest('.pill-btn');
    if (!btn) return;
    dom.cbTimeGroup.querySelectorAll('.pill-btn').forEach((b) => b.classList.remove('active'));
    btn.classList.add('active');
    botMatch.timeLimit = Number(btn.dataset.time);
    startNewBotGame();
  });

  dom.cbFlipBtn.addEventListener('click', () => {
    botMatch.flipped = !botMatch.flipped;
    renderChessBoard();
    updatePlayerBars();
    updateEvalBar();
  });

  dom.cbResignBtn.addEventListener('click', () => {
    if (botMatch.over) return;
    finishBotGame(botMatch.playerColor === 'w' ? 'b' : 'w', 'Resignation');
  });

  dom.cbNewGameBtn.addEventListener('click', () => startNewBotGame(true));
  dom.overlayRetryBtn.addEventListener('click', () => startNewBotGame(true));

  dom.cbResetEloBtn.addEventListener('click', () => {
    botsStats = { elo: 800, w: 0, d: 0, l: 0 };
    saveJSON(BOTS_STATS_KEY, botsStats);
    renderBotsSidebarStats();
    updatePlayerBars();
  });

  // Puzzles Sidebar Bindings
  dom.cpHintBtn.addEventListener('click', () => {
    if (puzzleMatch.finished || !puzzleMatch.current) return;
    const expectedUci = puzzleMatch.current.moves[puzzleMatch.stepIdx];
    if (!expectedUci) return;
    puzzleMatch.hintSq = C.squareToCoords(expectedUci.slice(0, 2));
    playChessSound('notify');
    renderChessBoard();
  });

  dom.cpRetryBtn.addEventListener('click', () => {
    if (!puzzleMatch.current) return;
    const p = puzzleMatch.current;
    const wasFailed = puzzleMatch.failedThisPuzzle;
    loadPuzzle(p);
    puzzleMatch.failedThisPuzzle = wasFailed;
  });

  dom.cpSolutionBtn.addEventListener('click', () => {
    const p = puzzleMatch.current;
    if (!p || puzzleMatch.finished) return;
    if (!puzzleMatch.failedThisPuzzle) {
      puzzleMatch.failedThisPuzzle = true;
      const delta = calcEloDelta(puzzleStats.elo, p.elo, 0, puzzleStats.attempts);
      puzzleStats.attempts += 1;
      puzzleStats.streak = 0;
      puzzleStats.elo = Math.max(100, puzzleStats.elo + delta);
      saveJSON(PUZZLE_STATS_KEY, puzzleStats);
      renderPuzzleStats();
    }
    puzzleMatch.finished = true;
    const sans = [];
    let st = C.parseFEN(p.fen);
    for (const uci of p.moves) {
      const m = C.generateLegalMoves(st).find((x) => C.moveToUCI(x) === uci);
      if (!m) break;
      sans.push(C.moveToSAN(st, m));
      st = C.applyMove(st, m);
    }
    puzzleMatch.state = st;
    setPuzzleStatus(`Solution: ${sans.join(' ')}`, false);
    renderChessBoard();
    updatePlayerBars();
  });

  dom.cpFlipBtn.addEventListener('click', () => {
    puzzleMatch.flipped = !puzzleMatch.flipped;
    renderChessBoard();
    updatePlayerBars();
  });

  dom.cpNextBtn.addEventListener('click', () => {
    loadPuzzle(pickAdaptivePuzzle());
  });

  dom.cpResetEloBtn.addEventListener('click', () => {
    puzzleStats = { elo: 800, bestElo: 800, streak: 0, bestStreak: 0, solved: 0, attempts: 0 };
    saveJSON(PUZZLE_STATS_KEY, puzzleStats);
    renderPuzzleStats();
    updatePlayerBars();
  });

  // ---------------- Mode Switch Listener ----------------
  window.addEventListener('app:modechange', (e) => {
    activeMode = e.detail?.mode || 'minesweeper';
    selectedSq = null;
    pendingPromo = null;
    dom.promoModal.classList.add('hidden');

    if (activeMode === 'chess-bots') {
      dom.evalWrap.classList.remove('hidden');
      updateChessScale();
      renderChessBoard();
      updateEvalBar();
      updatePlayerBars();
      startBotClock();
      if (botMatch.sanMoves.length === 0) playChessSound('game-start');
      if (!botMatch.over && botMatch.state.turn !== botMatch.playerColor) {
        scheduleBotMove();
      }
    } else if (activeMode === 'chess-puzzles') {
      stopBotTimers();
      dom.overlay.classList.add('hidden');
      dom.evalWrap.classList.add('hidden');
      updateChessScale();
      if (!puzzleMatch.current) {
        loadPuzzle(pickAdaptivePuzzle());
      } else {
        renderChessBoard();
        updatePlayerBars();
      }
      playChessSound('game-start');
    } else {
      stopBotTimers();
    }
  });

  if (typeof ResizeObserver !== 'undefined' && dom.wrapper) {
    const ro = new ResizeObserver(() => updateChessScale());
    ro.observe(dom.wrapper);
  } else {
    window.addEventListener('resize', updateChessScale);
  }

  function syncSoundButtons() {
    dom.soundBtns.forEach((btn) => {
      btn.textContent = soundEnabled ? '🔊' : '🔇';
      btn.title = soundEnabled ? 'Sound On (Click to Mute)' : 'Muted (Click to Unmute)';
    });
  }

  dom.soundBtns.forEach((btn) => {
    btn.addEventListener('click', () => {
      soundEnabled = !soundEnabled;
      try {
        localStorage.setItem(SOUND_KEY, String(soundEnabled));
      } catch {
        // Ignore storage errors
      }
      syncSoundButtons();
      if (soundEnabled) playChessSound('notify');
    });
  });

  syncSoundButtons();

  function updateEngineBadge() {
    if (!dom.cbEngineBadge) return;
    const sf = window.StockfishBridge;
    if (sf && sf.isAvailable()) {
      dom.cbEngineBadge.textContent = 'Stockfish 19';
      dom.cbEngineBadge.style.color = 'var(--chess-green)';
    } else if (window.location.protocol === 'file:') {
      dom.cbEngineBadge.textContent = 'JS (use play.bat for SF19)';
      dom.cbEngineBadge.style.color = 'var(--text-muted)';
    }
  }

  updateEngineBadge();
  if (window.StockfishBridge) {
    window.StockfishBridge.onReady(() => {
      updateEngineBadge();
      if (activeMode === 'chess-bots') updateEvalBar();
    });
  }

  // Pre-initialize Bots & Puzzles
  renderBotList();
  startNewBotGame(false);
  loadPuzzle(pickAdaptivePuzzle());
})();
