import { Chess, type Move, type PieceSymbol } from 'chess.js';

const PIECE_VALUE: Record<PieceSymbol, number> = {
  p: 100,
  n: 320,
  b: 330,
  r: 500,
  q: 900,
  k: 20000,
};

// Piece-square tables from White's perspective (index 0 = a8, index 63 = h1)
const PST_PAWN = [
  0, 0, 0, 0, 0, 0, 0, 0,
  50, 50, 50, 50, 50, 50, 50, 50,
  10, 10, 20, 30, 30, 20, 10, 10,
  5, 5, 10, 27, 27, 10, 5, 5,
  0, 0, 0, 24, 24, 0, 0, 0,
  5, -5, -10, 0, 0, -10, -5, 5,
  5, 10, 10, -20, -20, 10, 10, 5,
  0, 0, 0, 0, 0, 0, 0, 0,
];

const PST_KNIGHT = [
  -50, -40, -30, -30, -30, -30, -40, -50,
  -40, -20, 0, 0, 0, 0, -20, -40,
  -30, 0, 10, 15, 15, 10, 0, -30,
  -30, 5, 15, 20, 20, 15, 5, -30,
  -30, 0, 15, 20, 20, 15, 0, -30,
  -30, 5, 10, 15, 15, 10, 5, -30,
  -40, -20, 0, 5, 5, 0, -20, -40,
  -50, -40, -30, -30, -30, -30, -40, -50,
];

const PST_BISHOP = [
  -20, -10, -10, -10, -10, -10, -10, -20,
  -10, 0, 0, 0, 0, 0, 0, -10,
  -10, 0, 5, 10, 10, 5, 0, -10,
  -10, 5, 5, 10, 10, 5, 5, -10,
  -10, 0, 10, 10, 10, 10, 0, -10,
  -10, 10, 10, 10, 10, 10, 10, -10,
  -10, 5, 0, 0, 0, 0, 5, -10,
  -20, -10, -10, -10, -10, -10, -10, -20,
];

const PST_ROOK = [
  0, 0, 0, 0, 0, 0, 0, 0,
  5, 10, 10, 10, 10, 10, 10, 5,
  -5, 0, 0, 0, 0, 0, 0, -5,
  -5, 0, 0, 0, 0, 0, 0, -5,
  -5, 0, 0, 0, 0, 0, 0, -5,
  -5, 0, 0, 0, 0, 0, 0, -5,
  -5, 0, 0, 0, 0, 0, 0, -5,
  0, 0, 0, 5, 5, 0, 0, 0,
];

const PST_QUEEN = [
  -20, -10, -10, -5, -5, -10, -10, -20,
  -10, 0, 0, 0, 0, 0, 0, -10,
  -10, 0, 5, 5, 5, 5, 0, -10,
  -5, 0, 5, 5, 5, 5, 0, -5,
  0, 0, 5, 5, 5, 5, 0, -5,
  -10, 5, 5, 5, 5, 5, 0, -10,
  -10, 0, 5, 0, 0, 0, 0, -10,
  -20, -10, -10, -5, -5, -10, -10, -20,
];

const PST_KING = [
  -30, -40, -40, -50, -50, -40, -40, -30,
  -30, -40, -40, -50, -50, -40, -40, -30,
  -30, -40, -40, -50, -50, -40, -40, -30,
  -30, -40, -40, -50, -50, -40, -40, -30,
  -20, -30, -30, -40, -40, -30, -30, -20,
  -10, -20, -20, -20, -20, -20, -20, -10,
  20, 20, 0, 0, 0, 0, 20, 20,
  20, 30, 10, 0, 0, 10, 30, 20,
];

const PST: Record<PieceSymbol, number[]> = {
  p: PST_PAWN,
  n: PST_KNIGHT,
  b: PST_BISHOP,
  r: PST_ROOK,
  q: PST_QUEEN,
  k: PST_KING,
};

function evaluateBoard(chess: Chess): number {
  if (chess.isCheckmate()) {
    return chess.turn() === 'w' ? -99999 : 99999;
  }
  if (chess.isDraw() || chess.isStalemate() || chess.isInsufficientMaterial()) {
    return 0;
  }

  const board = chess.board();
  let score = 0;
  let whiteBishops = 0;
  let blackBishops = 0;

  for (let r = 0; r < 8; r++) {
    for (let c = 0; c < 8; c++) {
      const cell = board[r][c];
      if (!cell) continue;
      const base = PIECE_VALUE[cell.type];
      const table = PST[cell.type];
      const idx = cell.color === 'w' ? r * 8 + c : (7 - r) * 8 + c;
      const val = base + table[idx];
      if (cell.color === 'w') {
        score += val;
        if (cell.type === 'b') whiteBishops++;
      } else {
        score -= val;
        if (cell.type === 'b') blackBishops++;
      }
    }
  }

  if (whiteBishops >= 2) score += 30;
  if (blackBishops >= 2) score -= 30;

  return score;
}

function scoreMoveOrder(m: Move): number {
  let score = 0;
  if (m.captured) {
    score += 10 * PIECE_VALUE[m.captured] - PIECE_VALUE[m.piece];
  }
  if (m.promotion) {
    score += PIECE_VALUE[m.promotion] * 8;
  }
  if (m.san.includes('+')) {
    score += 65;
  }
  if (m.flags.includes('k') || m.flags.includes('q')) {
    score += 45;
  }
  return score;
}

function orderMoves(moves: Move[]): Move[] {
  return moves.sort((a, b) => scoreMoveOrder(b) - scoreMoveOrder(a));
}

function quiescence(
  chess: Chess,
  alpha: number,
  beta: number,
  maximizing: boolean,
  qDepth: number,
  deadline: number,
): number {
  const standPat = evaluateBoard(chess);
  if (qDepth <= 0 || Date.now() > deadline) return standPat;

  if (maximizing) {
    if (standPat >= beta) return beta;
    if (standPat > alpha) alpha = standPat;
  } else {
    if (standPat <= alpha) return alpha;
    if (standPat < beta) beta = standPat;
  }

  const captures = orderMoves(
    chess.moves({ verbose: true }).filter((m) => Boolean(m.captured) || Boolean(m.promotion)),
  );

  for (const move of captures) {
    chess.move(move);
    const val = quiescence(chess, alpha, beta, !maximizing, qDepth - 1, deadline);
    chess.undo();
    if (maximizing) {
      if (val >= beta) return beta;
      if (val > alpha) alpha = val;
    } else {
      if (val <= alpha) return alpha;
      if (val < beta) beta = val;
    }
  }

  return maximizing ? alpha : beta;
}

function minimax(
  chess: Chess,
  depth: number,
  alpha: number,
  beta: number,
  maximizing: boolean,
  useQuiescence: boolean,
  deadline: number,
): number {
  if (chess.isGameOver()) {
    const evalVal = evaluateBoard(chess);
    // Prefer faster mates
    if (evalVal > 50000) return evalVal + depth * 10;
    if (evalVal < -50000) return evalVal - depth * 10;
    return evalVal;
  }

  if (depth === 0 || Date.now() > deadline) {
    return useQuiescence
      ? quiescence(chess, alpha, beta, maximizing, 2, deadline)
      : evaluateBoard(chess);
  }

  const moves = orderMoves(chess.moves({ verbose: true }));

  if (maximizing) {
    let best = -Infinity;
    for (const move of moves) {
      chess.move(move);
      const val = minimax(chess, depth - 1, alpha, beta, false, useQuiescence, deadline);
      chess.undo();
      if (val > best) best = val;
      if (best > alpha) alpha = best;
      if (beta <= alpha) break;
    }
    return best;
  } else {
    let best = Infinity;
    for (const move of moves) {
      chess.move(move);
      const val = minimax(chess, depth - 1, alpha, beta, true, useQuiescence, deadline);
      chess.undo();
      if (val < best) best = val;
      if (best < beta) beta = best;
      if (beta <= alpha) break;
    }
    return best;
  }
}

export interface AIRequest {
  fen: string;
  depth: number;
  randomness: number;
  avoidCheck?: boolean; // used for first half of Chronos double-turn
}

export interface AIResponse {
  from: string;
  to: string;
  promotion?: PieceSymbol;
}

export function computeBestMove(req: AIRequest): AIResponse | null {
  const chess = new Chess(req.fen);
  const allMoves = orderMoves(chess.moves({ verbose: true }));
  if (allMoves.length === 0) return null;

  const isWhite = chess.turn() === 'w';
  const depth = Math.max(1, Math.min(3, req.depth));
  const useQuiescence = depth >= 3;
  const deadline = Date.now() + (depth >= 3 ? 850 : 450);

  const scored: Array<{ move: Move; score: number }> = [];

  for (const move of allMoves) {
    chess.move(move);
    if (req.avoidCheck && chess.inCheck() && allMoves.length > 1) {
      chess.undo();
      continue;
    }
    const score = minimax(
      chess,
      depth - 1,
      -Infinity,
      Infinity,
      !isWhite,
      useQuiescence,
      deadline,
    );
    chess.undo();
    // Slight jitter for natural variety among equal moves
    const jitter = (Math.random() - 0.5) * (req.randomness > 0 ? 18 : 4);
    scored.push({ move, score: score + jitter });
  }

  const candidates = scored.length > 0 ? scored : allMoves.map((move) => ({ move, score: 0 }));

  candidates.sort((a, b) => (isWhite ? b.score - a.score : a.score - b.score));

  // Easy/Medium intentional imperfection
  let chosen = candidates[0].move;
  if (req.randomness > 0 && Math.random() < req.randomness && candidates.length > 1) {
    const poolSize = Math.min(candidates.length, req.randomness > 0.25 ? 5 : 3);
    // Avoid hanging mate immediately if possible
    const pickIdx = Math.floor(Math.random() * poolSize);
    chosen = candidates[pickIdx].move;
  }

  return {
    from: chosen.from,
    to: chosen.to,
    promotion: chosen.promotion,
  };
}
