(() => {
  'use strict';

  const START_FEN = 'rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1';

  const PIECE_VALUES = {
    p: 100,
    n: 320,
    b: 330,
    r: 500,
    q: 900,
    k: 20000,
  };

  // Piece-square tables from White's perspective (row 0 = rank 8, row 7 = rank 1)
  const PST = {
    p: [
      [0,  0,  0,  0,  0,  0,  0,  0],
      [50, 50, 50, 50, 50, 50, 50, 50],
      [10, 10, 20, 30, 30, 20, 10, 10],
      [5,  5, 10, 27, 27, 10,  5,  5],
      [0,  0,  0, 24, 24,  0,  0,  0],
      [5, -5,-10,  0,  0,-10, -5,  5],
      [5, 10, 10,-22,-22, 10, 10,  5],
      [0,  0,  0,  0,  0,  0,  0,  0],
    ],
    n: [
      [-50,-40,-30,-30,-30,-30,-40,-50],
      [-40,-20,  0,  0,  0,  0,-20,-40],
      [-30,  0, 10, 15, 15, 10,  0,-30],
      [-30,  5, 15, 20, 20, 15,  5,-30],
      [-30,  0, 15, 20, 20, 15,  0,-30],
      [-30,  5, 10, 15, 15, 10,  5,-30],
      [-40,-20,  0,  5,  5,  0,-20,-40],
      [-50,-40,-30,-30,-30,-30,-40,-50],
    ],
    b: [
      [-20,-10,-10,-10,-10,-10,-10,-20],
      [-10,  0,  0,  0,  0,  0,  0,-10],
      [-10,  0,  5, 10, 10,  5,  0,-10],
      [-10,  5,  5, 10, 10,  5,  5,-10],
      [-10,  0, 10, 10, 10, 10,  0,-10],
      [-10, 10, 10, 10, 10, 10, 10,-10],
      [-10,  5,  0,  0,  0,  0,  5,-10],
      [-20,-10,-10,-10,-10,-10,-10,-20],
    ],
    r: [
      [0,  0,  0,  0,  0,  0,  0,  0],
      [5, 10, 10, 10, 10, 10, 10,  5],
      [-5, 0,  0,  0,  0,  0,  0, -5],
      [-5, 0,  0,  0,  0,  0,  0, -5],
      [-5, 0,  0,  0,  0,  0,  0, -5],
      [-5, 0,  0,  0,  0,  0,  0, -5],
      [-5, 0,  0,  0,  0,  0,  0, -5],
      [0,  0,  0,  5,  5,  0,  0,  0],
    ],
    q: [
      [-20,-10,-10, -5, -5,-10,-10,-20],
      [-10,  0,  0,  0,  0,  0,  0,-10],
      [-10,  0,  5,  5,  5,  5,  0,-10],
      [-5,   0,  5,  5,  5,  5,  0, -5],
      [0,    0,  5,  5,  5,  5,  0, -5],
      [-10,  5,  5,  5,  5,  5,  0,-10],
      [-10,  0,  5,  0,  0,  0,  0,-10],
      [-20,-10,-10, -5, -5,-10,-10,-20],
    ],
    k: [
      [-30,-40,-40,-50,-50,-40,-40,-30],
      [-30,-40,-40,-50,-50,-40,-40,-30],
      [-30,-40,-40,-50,-50,-40,-40,-30],
      [-30,-40,-40,-50,-50,-40,-40,-30],
      [-20,-30,-30,-40,-40,-30,-30,-20],
      [-10,-20,-20,-20,-20,-20,-20,-10],
      [20,  20,  0,  0,  0,  0, 20, 20],
      [20,  30, 10,  0,  0, 10, 30, 20],
    ],
  };

  function squareToCoords(sq) {
    const c = sq.charCodeAt(0) - 97;
    const r = 8 - Number(sq[1]);
    return [r, c];
  }

  function coordsToSquare(r, c) {
    return String.fromCharCode(97 + c) + String(8 - r);
  }

  function cloneState(st) {
    return {
      board: st.board.map((row) => row.slice()),
      turn: st.turn,
      castling: { ...st.castling },
      ep: st.ep ? [...st.ep] : null,
      halfmove: st.halfmove,
      fullmove: st.fullmove,
    };
  }

  function parseFEN(fen = START_FEN) {
    const parts = fen.trim().split(/\s+/);
    const rows = parts[0].split('/');
    const board = Array.from({ length: 8 }, () => Array(8).fill(null));

    for (let r = 0; r < 8; r++) {
      let c = 0;
      for (const ch of rows[r]) {
        if (ch >= '1' && ch <= '8') {
          c += Number(ch);
        } else {
          const color = ch === ch.toUpperCase() ? 'w' : 'b';
          board[r][c] = { color, type: ch.toLowerCase() };
          c += 1;
        }
      }
    }

    const castlingStr = parts[2] || '-';
    const epStr = parts[3] || '-';

    return {
      board,
      turn: parts[1] === 'b' ? 'b' : 'w',
      castling: {
        K: castlingStr.includes('K'),
        Q: castlingStr.includes('Q'),
        k: castlingStr.includes('k'),
        q: castlingStr.includes('q'),
      },
      ep: epStr === '-' ? null : squareToCoords(epStr),
      halfmove: Number(parts[4]) || 0,
      fullmove: Number(parts[5]) || 1,
    };
  }

  function toFEN(st) {
    const ranks = [];
    for (let r = 0; r < 8; r++) {
      let empty = 0;
      let rowStr = '';
      for (let c = 0; c < 8; c++) {
        const p = st.board[r][c];
        if (!p) {
          empty += 1;
        } else {
          if (empty > 0) {
            rowStr += String(empty);
            empty = 0;
          }
          rowStr += p.color === 'w' ? p.type.toUpperCase() : p.type;
        }
      }
      if (empty > 0) rowStr += String(empty);
      ranks.push(rowStr);
    }

    let castling = '';
    if (st.castling.K) castling += 'K';
    if (st.castling.Q) castling += 'Q';
    if (st.castling.k) castling += 'k';
    if (st.castling.q) castling += 'q';
    if (!castling) castling = '-';

    const ep = st.ep ? coordsToSquare(st.ep[0], st.ep[1]) : '-';
    return `${ranks.join('/')} ${st.turn} ${castling} ${ep} ${st.halfmove} ${st.fullmove}`;
  }

  function positionKey(st) {
    return toFEN(st).split(' ').slice(0, 4).join(' ');
  }

  function inBounds(r, c) {
    return r >= 0 && r < 8 && c >= 0 && c < 8;
  }

  function findKing(board, color) {
    for (let r = 0; r < 8; r++) {
      for (let c = 0; c < 8; c++) {
        const p = board[r][c];
        if (p && p.color === color && p.type === 'k') return [r, c];
      }
    }
    return null;
  }

  function isSquareAttacked(board, r, c, byColor) {
    // Pawns
    const pawnDir = byColor === 'w' ? 1 : -1; // attacker pawn stands at r + pawnDir
    for (const dc of [-1, 1]) {
      const pr = r + pawnDir;
      const pc = c + dc;
      if (inBounds(pr, pc)) {
        const p = board[pr][pc];
        if (p && p.color === byColor && p.type === 'p') return true;
      }
    }

    // Knights
    const knightDeltas = [[-2,-1],[-2,1],[-1,-2],[-1,2],[1,-2],[1,2],[2,-1],[2,1]];
    for (const [dr, dc] of knightDeltas) {
      const nr = r + dr;
      const nc = c + dc;
      if (inBounds(nr, nc)) {
        const p = board[nr][nc];
        if (p && p.color === byColor && p.type === 'n') return true;
      }
    }

    // King
    for (let dr = -1; dr <= 1; dr++) {
      for (let dc = -1; dc <= 1; dc++) {
        if (dr === 0 && dc === 0) continue;
        const kr = r + dr;
        const kc = c + dc;
        if (inBounds(kr, kc)) {
          const p = board[kr][kc];
          if (p && p.color === byColor && p.type === 'k') return true;
        }
      }
    }

    // Orthogonals (Rook / Queen)
    const ortho = [[-1,0],[1,0],[0,-1],[0,1]];
    for (const [dr, dc] of ortho) {
      let nr = r + dr;
      let nc = c + dc;
      while (inBounds(nr, nc)) {
        const p = board[nr][nc];
        if (p) {
          if (p.color === byColor && (p.type === 'r' || p.type === 'q')) return true;
          break;
        }
        nr += dr;
        nc += dc;
      }
    }

    // Diagonals (Bishop / Queen)
    const diag = [[-1,-1],[-1,1],[1,-1],[1,1]];
    for (const [dr, dc] of diag) {
      let nr = r + dr;
      let nc = c + dc;
      while (inBounds(nr, nc)) {
        const p = board[nr][nc];
        if (p) {
          if (p.color === byColor && (p.type === 'b' || p.type === 'q')) return true;
          break;
        }
        nr += dr;
        nc += dc;
      }
    }

    return false;
  }

  function isInCheck(st, color = st.turn) {
    const king = findKing(st.board, color);
    if (!king) return false;
    return isSquareAttacked(st.board, king[0], king[1], color === 'w' ? 'b' : 'w');
  }

  function generatePseudoMoves(st) {
    const moves = [];
    const { board, turn, castling, ep } = st;
    const enemy = turn === 'w' ? 'b' : 'w';

    for (let r = 0; r < 8; r++) {
      for (let c = 0; c < 8; c++) {
        const p = board[r][c];
        if (!p || p.color !== turn) continue;

        if (p.type === 'p') {
          const dir = turn === 'w' ? -1 : 1;
          const startRow = turn === 'w' ? 6 : 1;
          const promoRow = turn === 'w' ? 0 : 7;

          // 1-step forward
          const nr = r + dir;
          if (inBounds(nr, c) && !board[nr][c]) {
            if (nr === promoRow) {
              for (const promo of ['q', 'r', 'b', 'n']) {
                moves.push({ fromR: r, fromC: c, toR: nr, toC: c, piece: 'p', promo });
              }
            } else {
              moves.push({ fromR: r, fromC: c, toR: nr, toC: c, piece: 'p' });
              // 2-step forward
              const nr2 = r + dir * 2;
              if (r === startRow && !board[nr2][c]) {
                moves.push({ fromR: r, fromC: c, toR: nr2, toC: c, piece: 'p', doublePush: true });
              }
            }
          }

          // Captures & En Passant
          for (const dc of [-1, 1]) {
            const nc = c + dc;
            if (!inBounds(nr, nc)) continue;
            const target = board[nr][nc];
            if (target && target.color === enemy) {
              if (nr === promoRow) {
                for (const promo of ['q', 'r', 'b', 'n']) {
                  moves.push({ fromR: r, fromC: c, toR: nr, toC: nc, piece: 'p', capture: target.type, promo });
                }
              } else {
                moves.push({ fromR: r, fromC: c, toR: nr, toC: nc, piece: 'p', capture: target.type });
              }
            } else if (ep && ep[0] === nr && ep[1] === nc) {
              moves.push({ fromR: r, fromC: c, toR: nr, toC: nc, piece: 'p', capture: 'p', ep: true });
            }
          }
        } else if (p.type === 'n') {
          const deltas = [[-2,-1],[-2,1],[-1,-2],[-1,2],[1,-2],[1,2],[2,-1],[2,1]];
          for (const [dr, dc] of deltas) {
            const nr = r + dr;
            const nc = c + dc;
            if (!inBounds(nr, nc)) continue;
            const target = board[nr][nc];
            if (!target) {
              moves.push({ fromR: r, fromC: c, toR: nr, toC: nc, piece: 'n' });
            } else if (target.color === enemy) {
              moves.push({ fromR: r, fromC: c, toR: nr, toC: nc, piece: 'n', capture: target.type });
            }
          }
        } else if (p.type === 'b' || p.type === 'r' || p.type === 'q') {
          const dirs = [];
          if (p.type === 'b' || p.type === 'q') dirs.push([-1,-1],[-1,1],[1,-1],[1,1]);
          if (p.type === 'r' || p.type === 'q') dirs.push([-1,0],[1,0],[0,-1],[0,1]);
          for (const [dr, dc] of dirs) {
            let nr = r + dr;
            let nc = c + dc;
            while (inBounds(nr, nc)) {
              const target = board[nr][nc];
              if (!target) {
                moves.push({ fromR: r, fromC: c, toR: nr, toC: nc, piece: p.type });
              } else {
                if (target.color === enemy) {
                  moves.push({ fromR: r, fromC: c, toR: nr, toC: nc, piece: p.type, capture: target.type });
                }
                break;
              }
              nr += dr;
              nc += dc;
            }
          }
        } else if (p.type === 'k') {
          for (let dr = -1; dr <= 1; dr++) {
            for (let dc = -1; dc <= 1; dc++) {
              if (dr === 0 && dc === 0) continue;
              const nr = r + dr;
              const nc = c + dc;
              if (!inBounds(nr, nc)) continue;
              const target = board[nr][nc];
              if (!target) {
                moves.push({ fromR: r, fromC: c, toR: nr, toC: nc, piece: 'k' });
              } else if (target.color === enemy) {
                moves.push({ fromR: r, fromC: c, toR: nr, toC: nc, piece: 'k', capture: target.type });
              }
            }
          }

          // Castling
          const homeRow = turn === 'w' ? 7 : 0;
          if (r === homeRow && c === 4 && !isSquareAttacked(board, r, c, enemy)) {
            const kSide = turn === 'w' ? castling.K : castling.k;
            const qSide = turn === 'w' ? castling.Q : castling.q;
            if (kSide && !board[homeRow][5] && !board[homeRow][6]) {
              const rook = board[homeRow][7];
              if (rook && rook.color === turn && rook.type === 'r' &&
                  !isSquareAttacked(board, homeRow, 5, enemy) &&
                  !isSquareAttacked(board, homeRow, 6, enemy)) {
                moves.push({ fromR: r, fromC: c, toR: homeRow, toC: 6, piece: 'k', castle: 'K' });
              }
            }
            if (qSide && !board[homeRow][3] && !board[homeRow][2] && !board[homeRow][1]) {
              const rook = board[homeRow][0];
              if (rook && rook.color === turn && rook.type === 'r' &&
                  !isSquareAttacked(board, homeRow, 3, enemy) &&
                  !isSquareAttacked(board, homeRow, 2, enemy)) {
                moves.push({ fromR: r, fromC: c, toR: homeRow, toC: 2, piece: 'k', castle: 'Q' });
              }
            }
          }
        }
      }
    }

    return moves;
  }

  function applyMove(st, move) {
    const next = cloneState(st);
    const { board, turn } = next;
    const moving = board[move.fromR][move.fromC];

    board[move.fromR][move.fromC] = null;

    // Handle en passant capture
    if (move.ep) {
      const capRow = turn === 'w' ? move.toR + 1 : move.toR - 1;
      board[capRow][move.toC] = null;
    }

    // Place moved (or promoted) piece
    board[move.toR][move.toC] = {
      color: turn,
      type: move.promo ? move.promo : moving.type,
    };

    // Handle castling rook move
    if (move.castle === 'K') {
      board[move.toR][5] = board[move.toR][7];
      board[move.toR][7] = null;
    } else if (move.castle === 'Q') {
      board[move.toR][3] = board[move.toR][0];
      board[move.toR][0] = null;
    }

    // Update castling rights
    if (moving.type === 'k') {
      if (turn === 'w') {
        next.castling.K = false;
        next.castling.Q = false;
      } else {
        next.castling.k = false;
        next.castling.q = false;
      }
    }
    if (move.fromR === 7 && move.fromC === 7) next.castling.K = false;
    if (move.fromR === 7 && move.fromC === 0) next.castling.Q = false;
    if (move.fromR === 0 && move.fromC === 7) next.castling.k = false;
    if (move.fromR === 0 && move.fromC === 0) next.castling.q = false;
    if (move.toR === 7 && move.toC === 7) next.castling.K = false;
    if (move.toR === 7 && move.toC === 0) next.castling.Q = false;
    if (move.toR === 0 && move.toC === 7) next.castling.k = false;
    if (move.toR === 0 && move.toC === 0) next.castling.q = false;

    // Update en passant square
    if (move.doublePush) {
      next.ep = [(move.fromR + move.toR) / 2, move.fromC];
    } else {
      next.ep = null;
    }

    // Halfmove & fullmove clocks
    if (moving.type === 'p' || move.capture) {
      next.halfmove = 0;
    } else {
      next.halfmove += 1;
    }
    if (turn === 'b') next.fullmove += 1;
    next.turn = turn === 'w' ? 'b' : 'w';

    return next;
  }

  function generateLegalMoves(st) {
    const pseudo = generatePseudoMoves(st);
    const legal = [];
    for (const m of pseudo) {
      const next = applyMove(st, m);
      if (!isInCheck(next, st.turn)) {
        legal.push(m);
      }
    }
    return legal;
  }

  function isInsufficientMaterial(board) {
    const pieces = { w: [], b: [] };
    for (let r = 0; r < 8; r++) {
      for (let c = 0; c < 8; c++) {
        const p = board[r][c];
        if (p && p.type !== 'k') {
          pieces[p.color].push({ type: p.type, sqColor: (r + c) % 2 });
        }
      }
    }
    const w = pieces.w;
    const b = pieces.b;
    if (w.length === 0 && b.length === 0) return true;
    if (w.length === 0 && b.length === 1 && (b[0].type === 'n' || b[0].type === 'b')) return true;
    if (b.length === 0 && w.length === 1 && (w[0].type === 'n' || w[0].type === 'b')) return true;
    if (w.length === 1 && b.length === 1 && w[0].type === 'b' && b[0].type === 'b' && w[0].sqColor === b[0].sqColor) {
      return true;
    }
    return false;
  }

  function getGameStatus(st, historyCounts = null) {
    const legal = generateLegalMoves(st);
    const check = isInCheck(st, st.turn);

    if (legal.length === 0) {
      if (check) {
        return { over: true, result: st.turn === 'w' ? '0-1' : '1-0', winner: st.turn === 'w' ? 'b' : 'w', reason: 'Checkmate' };
      }
      return { over: true, result: '1/2-1/2', winner: null, reason: 'Stalemate' };
    }

    if (st.halfmove >= 100) {
      return { over: true, result: '1/2-1/2', winner: null, reason: '50-move rule' };
    }
    if (isInsufficientMaterial(st.board)) {
      return { over: true, result: '1/2-1/2', winner: null, reason: 'Insufficient material' };
    }
    if (historyCounts) {
      const key = positionKey(st);
      if ((historyCounts.get(key) || 0) >= 3) {
        return { over: true, result: '1/2-1/2', winner: null, reason: 'Threefold repetition' };
      }
    }

    return { over: false, check, legalCount: legal.length };
  }

  function moveToUCI(move) {
    return coordsToSquare(move.fromR, move.fromC) + coordsToSquare(move.toR, move.toC) + (move.promo || '');
  }

  function moveToSAN(st, move, allLegal = null) {
    if (move.castle === 'K') return 'O-O';
    if (move.castle === 'Q') return 'O-O-O';

    const legal = allLegal || generateLegalMoves(st);
    const dest = coordsToSquare(move.toR, move.toC);
    let san = '';

    if (move.piece === 'p') {
      if (move.capture) {
        san += String.fromCharCode(97 + move.fromC) + 'x';
      }
      san += dest;
      if (move.promo) san += '=' + move.promo.toUpperCase();
    } else {
      san += move.piece.toUpperCase();
      const others = legal.filter(
        (m) => m.piece === move.piece && m.toR === move.toR && m.toC === move.toC &&
          (m.fromR !== move.fromR || m.fromC !== move.fromC)
      );
      if (others.length > 0) {
        const sameFile = others.some((m) => m.fromC === move.fromC);
        const sameRank = others.some((m) => m.fromR === move.fromR);
        if (!sameFile) {
          san += String.fromCharCode(97 + move.fromC);
        } else if (!sameRank) {
          san += String(8 - move.fromR);
        } else {
          san += coordsToSquare(move.fromR, move.fromC);
        }
      }
      if (move.capture) san += 'x';
      san += dest;
    }

    const next = applyMove(st, move);
    const nextLegal = generateLegalMoves(next);
    if (isInCheck(next, next.turn)) {
      san += nextLegal.length === 0 ? '#' : '+';
    }
    return san;
  }

  // ---------------- Evaluation & Alpha-Beta Search ----------------
  function evaluateBoard(st) {
    let score = 0;
    for (let r = 0; r < 8; r++) {
      for (let c = 0; c < 8; c++) {
        const p = st.board[r][c];
        if (!p) continue;
        const pstRow = p.color === 'w' ? r : 7 - r;
        const val = PIECE_VALUES[p.type] + PST[p.type][pstRow][c];
        score += p.color === 'w' ? val : -val;
      }
    }
    return score;
  }

  function scoreMoveForOrder(move) {
    let s = 0;
    if (move.capture) {
      s += 10 * PIECE_VALUES[move.capture] - PIECE_VALUES[move.piece];
    }
    if (move.promo) s += PIECE_VALUES[move.promo];
    if (move.castle) s += 60;
    return s;
  }

  function orderMoves(moves) {
    return moves.slice().sort((a, b) => scoreMoveForOrder(b) - scoreMoveForOrder(a));
  }

  function quiescence(st, alpha, beta, maximizing, qDepth) {
    const standPat = evaluateBoard(st);
    if (qDepth <= 0) return standPat;

    if (maximizing) {
      if (standPat >= beta) return beta;
      if (alpha < standPat) alpha = standPat;

      const captures = orderMoves(generateLegalMoves(st).filter((m) => m.capture || m.promo));
      for (const m of captures) {
        const score = quiescence(applyMove(st, m), alpha, beta, false, qDepth - 1);
        if (score >= beta) return beta;
        if (score > alpha) alpha = score;
      }
      return alpha;
    }

    if (standPat <= alpha) return alpha;
    if (beta > standPat) beta = standPat;

    const captures = orderMoves(generateLegalMoves(st).filter((m) => m.capture || m.promo));
    for (const m of captures) {
      const score = quiescence(applyMove(st, m), alpha, beta, true, qDepth - 1);
      if (score <= alpha) return alpha;
      if (score < beta) beta = score;
    }
    return beta;
  }

  function alphabeta(st, depth, alpha, beta, maximizing, useQuiescence) {
    const legal = generateLegalMoves(st);
    if (legal.length === 0) {
      if (isInCheck(st, st.turn)) {
        return st.turn === 'w' ? -100000 - depth : 100000 + depth;
      }
      return 0;
    }
    if (st.halfmove >= 100) return 0;

    if (depth === 0) {
      return useQuiescence ? quiescence(st, alpha, beta, maximizing, 3) : evaluateBoard(st);
    }

    const ordered = orderMoves(legal);
    if (maximizing) {
      let best = -Infinity;
      for (const m of ordered) {
        const val = alphabeta(applyMove(st, m), depth - 1, alpha, beta, false, useQuiescence);
        if (val > best) best = val;
        if (best > alpha) alpha = best;
        if (alpha >= beta) break;
      }
      return best;
    }

    let best = Infinity;
    for (const m of ordered) {
      const val = alphabeta(applyMove(st, m), depth - 1, alpha, beta, true, useQuiescence);
      if (val < best) best = val;
      if (best < beta) beta = best;
      if (alpha >= beta) break;
    }
    return best;
  }

  function pickBotMove(st, botElo) {
    const legal = generateLegalMoves(st);
    if (legal.length === 0) return null;

    // 400 Elo: mostly random with slight preference for captures
    if (botElo <= 450) {
      if (Math.random() < 0.7) {
        return legal[Math.floor(Math.random() * legal.length)];
      }
    }

    let depth = 2;
    let useQuiescence = false;
    let noiseCp = 0;

    if (botElo <= 450) {
      depth = 1;
      noiseCp = 320;
    } else if (botElo <= 850) {
      depth = 1;
      noiseCp = 175;
    } else if (botElo <= 1250) {
      depth = 2;
      noiseCp = 95;
    } else if (botElo <= 1650) {
      depth = 2;
      useQuiescence = true;
      noiseCp = 25;
    } else {
      depth = 3;
      useQuiescence = true;
      noiseCp = 0;
    }

    const maximizing = st.turn === 'w';
    const ordered = orderMoves(legal);
    const scored = ordered.map((move) => {
      const raw = alphabeta(applyMove(st, move), depth - 1, -Infinity, Infinity, !maximizing, useQuiescence);
      const jitter = noiseCp > 0 ? (Math.random() * 2 - 1) * noiseCp : 0;
      return { move, score: raw + jitter };
    });

    scored.sort((a, b) => (maximizing ? b.score - a.score : a.score - b.score));
    return scored[0].move;
  }

  function evaluateSearch(st, depth = 3) {
    const maximizing = st.turn === 'w';
    const raw = alphabeta(st, depth, -Infinity, Infinity, maximizing, true);
    if (Math.abs(raw) >= 90000) {
      const sign = raw > 0 ? 1 : -1;
      const plies = Math.max(1, 100000 + depth - Math.abs(raw));
      return { mate: sign * Math.ceil(plies / 2), cp: raw };
    }
    return { mate: null, cp: raw };
  }

  window.ChessCore = {
    START_FEN,
    PIECE_VALUES,
    parseFEN,
    toFEN,
    positionKey,
    squareToCoords,
    coordsToSquare,
    isInCheck,
    generateLegalMoves,
    applyMove,
    getGameStatus,
    moveToUCI,
    moveToSAN,
    evaluateBoard,
    evaluateSearch,
    pickBotMove,
  };
})();
