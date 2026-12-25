(() => {
  'use strict';

  const WORKER_PATH = 'vendor/stockfish-19-lite-single.js';

  function createUCIWorker() {
    if (window.location.protocol === 'file:') {
      return null;
    }
    try {
      const worker = new Worker(WORKER_PATH);
      const api = {
        worker,
        ready: false,
        failed: false,
        listeners: new Set(),
        send(cmd) {
          if (!api.failed) worker.postMessage(cmd);
        },
        onLine(fn) {
          api.listeners.add(fn);
          return () => api.listeners.delete(fn);
        },
      };

      worker.onmessage = (e) => {
        const line = typeof e.data === 'string' ? e.data : '';
        if (!line) return;
        if (line === 'readyok') api.ready = true;
        api.listeners.forEach((fn) => fn(line));
      };

      worker.onerror = () => {
        api.failed = true;
        api.ready = false;
      };

      api.send('uci');
      api.send('isready');
      return api;
    } catch {
      return null;
    }
  }

  const evalEng = createUCIWorker();
  const botEng = createUCIWorker();

  // ---------------- Live Eval Bar Search ----------------
  let evalSearching = false;
  let pendingEval = null; // { fen, turn, onUpdate }
  let activeEval = null;

  function startEvalJob(job) {
    if (!evalEng || evalEng.failed) return;
    activeEval = job;
    evalSearching = true;
    evalEng.send(`position fen ${job.fen}`);
    evalEng.send('go depth 14');
  }

  if (evalEng) {
    evalEng.onLine((line) => {
      if (line.startsWith('bestmove')) {
        evalSearching = false;
        if (pendingEval) {
          const next = pendingEval;
          pendingEval = null;
          startEvalJob(next);
        }
        return;
      }

      if (!activeEval || pendingEval) return;
      if (line.startsWith('info ') && line.includes(' score ')) {
        const depthMatch = line.match(/\bdepth\s+(\d+)/);
        const depth = depthMatch ? Number(depthMatch[1]) : 0;
        if (depth < 2) return;

        const mateMatch = line.match(/\bscore\s+mate\s+(-?\d+)/);
        const cpMatch = line.match(/\bscore\s+cp\s+(-?\d+)/);
        const sign = activeEval.turn === 'b' ? -1 : 1;

        if (mateMatch) {
          const mateVal = Number(mateMatch[1]) * sign;
          activeEval.onUpdate({ mate: mateVal, cp: mateVal > 0 ? 99999 : -99999, depth });
        } else if (cpMatch) {
          const cpVal = Number(cpMatch[1]) * sign;
          activeEval.onUpdate({ mate: null, cp: cpVal, depth });
        }
      }
    });
  }

  function evaluateFEN(fen, onUpdate) {
    if (!evalEng || evalEng.failed || !evalEng.ready) return false;
    const turn = fen.split(' ')[1] === 'b' ? 'b' : 'w';
    const job = { fen, turn, onUpdate };

    if (evalSearching) {
      pendingEval = job;
      evalEng.send('stop');
    } else {
      startEvalJob(job);
    }
    return true;
  }

  // ---------------- Bot Move Search ----------------
  let botSearching = false;
  let activeBotCallback = null;
  let activeBotElo = 1400;
  let botCandidates = new Map(); // multipv -> { move, cp }
  let botRequestId = 0;

  function pickSoftMove(candidatesMap, bestMoveStr, botElo) {
    if (botElo >= 1320 || candidatesMap.size <= 1) return bestMoveStr;

    const list = Array.from(candidatesMap.values()).filter((c) => c.move);
    if (list.length === 0) return bestMoveStr;
    list.sort((a, b) => b.cp - a.cp);

    const bestCp = list[0].cp;
    // Smoothly calibrated temperature, drop tolerance, and blunder rate for 250..1319 Elo
    const t = Math.max(0, Math.min(1, (botElo - 250) / (1300 - 250)));
    const tempCp = Math.round(230 - t * 190); // 230 down to 40
    const maxDrop = Math.round(520 - t * 410); // 520 down to 110
    const blunderChance = 0.38 - t * 0.33; // 38% down to 5%

    // Occasional human blunder (picks a lower-ranked candidate)
    if (Math.random() < blunderChance && list.length >= 3) {
      const idx = Math.min(list.length - 1, 1 + Math.floor(Math.random() * (list.length - 1)));
      return list[idx].move;
    }

    const pool = list.filter((c) => bestCp - c.cp <= maxDrop);
    const active = pool.length > 0 ? pool : list.slice(0, 2);

    const weights = active.map((c) => Math.exp((c.cp - bestCp) / tempCp));
    const total = weights.reduce((s, w) => s + w, 0);
    let r = Math.random() * total;
    for (let i = 0; i < active.length; i++) {
      r -= weights[i];
      if (r <= 0) return active[i].move;
    }
    return active[0].move;
  }

  if (botEng) {
    botEng.onLine((line) => {
      if (line.startsWith('info ') && line.includes(' pv ') && activeBotElo < 1320) {
        const pvIdxMatch = line.match(/\bmultipv\s+(\d+)/);
        const pvIdx = pvIdxMatch ? Number(pvIdxMatch[1]) : 1;
        const pvMatch = line.match(/\bpv\s+([a-h][1-8][a-h][1-8][qrbn]?)/);
        if (!pvMatch) return;

        let cp = 0;
        const mateMatch = line.match(/\bscore\s+mate\s+(-?\d+)/);
        const cpMatch = line.match(/\bscore\s+cp\s+(-?\d+)/);
        if (mateMatch) {
          const m = Number(mateMatch[1]);
          cp = m > 0 ? 10000 - m * 10 : -10000 - m * 10;
        } else if (cpMatch) {
          cp = Number(cpMatch[1]);
        }
        botCandidates.set(pvIdx, { move: pvMatch[1], cp });
        return;
      }

      if (line.startsWith('bestmove')) {
        botSearching = false;
        const rawBest = line.split(/\s+/)[1];
        const chosen = rawBest && rawBest !== '(none)'
          ? pickSoftMove(botCandidates, rawBest, activeBotElo)
          : null;
        const cb = activeBotCallback;
        activeBotCallback = null;
        botCandidates.clear();
        if (cb && chosen) {
          cb(chosen);
        }
      }
    });
  }

  function getBotMove(fen, botElo, callback) {
    if (!botEng || botEng.failed || !botEng.ready) return false;
    if (botSearching) {
      botEng.send('stop');
    }

    const reqId = ++botRequestId;
    botSearching = true;
    activeBotElo = botElo;
    botCandidates.clear();
    activeBotCallback = (uci) => {
      if (reqId === botRequestId) callback(uci);
    };

    if (botElo < 1320) {
      const depth = botElo <= 500 ? 2 : botElo <= 900 ? 3 : 4;
      const multipv = botElo <= 500 ? 8 : botElo <= 900 ? 6 : 4;
      const skill = botElo <= 900 ? 0 : 1;
      botEng.send('setoption name UCI_LimitStrength value false');
      botEng.send(`setoption name Skill Level value ${skill}`);
      botEng.send(`setoption name MultiPV value ${multipv}`);
      botEng.send(`position fen ${fen}`);
      botEng.send(`go depth ${depth}`);
    } else if (botElo <= 2550) {
      const clampedElo = Math.min(3190, Math.max(1320, botElo));
      const movetime = botElo <= 1650 ? 300 : botElo <= 2100 ? 450 : 600;
      botEng.send('setoption name MultiPV value 1');
      botEng.send('setoption name UCI_LimitStrength value true');
      botEng.send(`setoption name UCI_Elo value ${clampedElo}`);
      botEng.send(`position fen ${fen}`);
      botEng.send(`go movetime ${movetime}`);
    } else {
      const movetime = botElo >= 3000 ? 900 : 650;
      botEng.send('setoption name MultiPV value 1');
      botEng.send('setoption name UCI_LimitStrength value false');
      botEng.send('setoption name Skill Level value 20');
      botEng.send(`position fen ${fen}`);
      botEng.send(`go movetime ${movetime}`);
    }

    return true;
  }

  function cancelBotSearch() {
    botRequestId += 1;
    activeBotCallback = null;
    if (botEng && botSearching) {
      botEng.send('stop');
    }
  }

  function isAvailable() {
    return Boolean(evalEng && !evalEng.failed && evalEng.ready && botEng && !botEng.failed && botEng.ready);
  }

  function onReady(cb) {
    if (!evalEng || !botEng) return;
    const check = () => {
      if (isAvailable()) {
        cb();
      } else if (!evalEng.failed && !botEng.failed) {
        setTimeout(check, 80);
      }
    };
    check();
  }

  window.StockfishBridge = {
    isAvailable,
    onReady,
    evaluateFEN,
    getBotMove,
    cancelBotSearch,
  };
})();
