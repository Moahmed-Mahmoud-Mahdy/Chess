import { Chess, type Color, type Move, type PieceSymbol, type Square } from 'chess.js';
import type {
  ActiveCheatEffects,
  BossId,
  Difficulty,
  PhantomClone,
  TelegraphState,
} from '../types/game';
import { BOSSES } from '../data/bosses';

const FILES = ['a', 'b', 'c', 'd', 'e', 'f', 'g', 'h'] as const;
const RANKS = ['1', '2', '3', '4', '5', '6', '7', '8'] as const;

export const PIECE_WORTH: Record<PieceSymbol, number> = {
  p: 1,
  n: 3,
  b: 3,
  r: 5,
  q: 9,
  k: 100,
};

export const PIECE_NAMES: Record<PieceSymbol, { ar: string; en: string }> = {
  p: { ar: 'بيدق', en: 'Pawn' },
  n: { ar: 'حصان', en: 'Knight' },
  b: { ar: 'فيل', en: 'Bishop' },
  r: { ar: 'قلعة', en: 'Rook' },
  q: { ar: 'وزير', en: 'Queen' },
  k: { ar: 'ملك', en: 'King' },
};

export function createEmptyEffects(): ActiveCheatEffects {
  return {
    sandstormUntil: null,
    sandstormTotalMs: 0,
    sandstormRows: 4,
    sandstormHideLastMove: false,
    frozenPieces: [],
    lavaTiles: [],
    phantomClones: [],
    shieldedPieces: [],
    hiddenTraps: [],
    doubleTurnPending: false,
  };
}

export function isSquareInSandstorm(
  square: Square,
  effects: ActiveCheatEffects,
  now: number,
): boolean {
  if (!effects.sandstormUntil || now >= effects.sandstormUntil) return false;
  const rank = parseInt(square[1], 10);
  // Boss plays Black (top half = ranks 8,7,6,5; nightmare = 8,7,6,5,4)
  const minRank = 9 - effects.sandstormRows;
  return rank >= minRank;
}

/**
 * Rebuild a valid FEN string from a chess.js instance after safe board mutations
 * (e.g., removing a stolen/burned piece or swapping two pieces).
 * Ensures castling rights match remaining pieces and non-moving side is NOT in check.
 */
export function buildSafeMutatedFen(
  chess: Chess,
  mutate: (grid: ({ type: PieceSymbol; color: Color } | null)[][]) => void,
  overrideTurn?: Color,
): string | null {
  const parts = chess.fen().split(' ');
  const board = chess.board();
  const grid: ({ type: PieceSymbol; color: Color } | null)[][] = board.map((row) =>
    row.map((cell) => (cell ? { type: cell.type, color: cell.color } : null)),
  );

  mutate(grid);

  // Verify both kings still exist
  let whiteKings = 0;
  let blackKings = 0;
  for (let r = 0; r < 8; r++) {
    for (let c = 0; c < 8; c++) {
      const p = grid[r][c];
      if (p?.type === 'k') {
        if (p.color === 'w') whiteKings++;
        else blackKings++;
      }
    }
  }
  if (whiteKings !== 1 || blackKings !== 1) return null;

  // Serialize placement
  const placementRows: string[] = [];
  for (let r = 0; r < 8; r++) {
    let empty = 0;
    let rowStr = '';
    for (let c = 0; c < 8; c++) {
      const p = grid[r][c];
      if (!p) {
        empty++;
      } else {
        if (empty > 0) {
          rowStr += empty;
          empty = 0;
        }
        rowStr += p.color === 'w' ? p.type.toUpperCase() : p.type;
      }
    }
    if (empty > 0) rowStr += empty;
    placementRows.push(rowStr);
  }

  // Sanitize castling flags based on actual king/rook positions
  let castling = parts[2];
  const at = (r: number, c: number) => grid[r][c];
  if (castling !== '-') {
    let nextCastling = '';
    if (castling.includes('K') && at(7, 4)?.type === 'k' && at(7, 4)?.color === 'w' && at(7, 7)?.type === 'r' && at(7, 7)?.color === 'w') {
      nextCastling += 'K';
    }
    if (castling.includes('Q') && at(7, 4)?.type === 'k' && at(7, 4)?.color === 'w' && at(7, 0)?.type === 'r' && at(7, 0)?.color === 'w') {
      nextCastling += 'Q';
    }
    if (castling.includes('k') && at(0, 4)?.type === 'k' && at(0, 4)?.color === 'b' && at(0, 7)?.type === 'r' && at(0, 7)?.color === 'b') {
      nextCastling += 'k';
    }
    if (castling.includes('q') && at(0, 4)?.type === 'k' && at(0, 4)?.color === 'b' && at(0, 0)?.type === 'r' && at(0, 0)?.color === 'b') {
      nextCastling += 'q';
    }
    castling = nextCastling || '-';
  }

  const turn = overrideTurn ?? (parts[1] as Color);
  const candidateFen = [placementRows.join('/'), turn, castling, '-', parts[4], parts[5]].join(' ');

  try {
    const testChess = new Chess(candidateFen);
    // Explicitly verify the non-moving side's king is NOT in check:
    const oppTurn: Color = turn === 'w' ? 'b' : 'w';
    const flippedFen = [placementRows.join('/'), oppTurn, castling, '-', parts[4], parts[5]].join(' ');
    const oppCheckTest = new Chess(flippedFen);
    if (oppCheckTest.inCheck()) {
      return null;
    }
    void testChess;
    return candidateFen;
  } catch {
    return null;
  }
}

export function squareToCoords(sq: Square): { r: number; c: number } {
  const c = sq.charCodeAt(0) - 97; // 'a' -> 0
  const r = 8 - parseInt(sq[1], 10); // '8' -> 0, '1' -> 7
  return { r, c };
}

export function coordsToSquare(r: number, c: number): Square {
  return `${FILES[c]}${RANKS[7 - r]}` as Square;
}

export function canSafelyRemoveSquare(chess: Chess, sq: Square): string | null {
  const { r, c } = squareToCoords(sq);
  const piece = chess.get(sq);
  if (!piece || piece.type === 'k') return null;
  return buildSafeMutatedFen(chess, (grid) => {
    grid[r][c] = null;
  });
}

export function getWhiteNonKingPieces(chess: Chess): Array<{ square: Square; type: PieceSymbol }> {
  const res: Array<{ square: Square; type: PieceSymbol }> = [];
  const board = chess.board();
  for (let r = 0; r < 8; r++) {
    for (let c = 0; c < 8; c++) {
      const cell = board[r][c];
      if (cell && cell.color === 'w' && cell.type !== 'k') {
        res.push({ square: cell.square, type: cell.type });
      }
    }
  }
  return res;
}

export function getBlackNonKingPieces(chess: Chess): Array<{ square: Square; type: PieceSymbol }> {
  const res: Array<{ square: Square; type: PieceSymbol }> = [];
  const board = chess.board();
  for (let r = 0; r < 8; r++) {
    for (let c = 0; c < 8; c++) {
      const cell = board[r][c];
      if (cell && cell.color === 'b' && cell.type !== 'k') {
        res.push({ square: cell.square, type: cell.type });
      }
    }
  }
  return res;
}

export function getEmptySquares(chess: Chess, minRank = 1, maxRank = 8): Square[] {
  const res: Square[] = [];
  const board = chess.board();
  for (let r = 0; r < 8; r++) {
    const rankNum = 8 - r;
    if (rankNum < minRank || rankNum > maxRank) continue;
    for (let c = 0; c < 8; c++) {
      if (!board[r][c]) {
        res.push(coordsToSquare(r, c));
      }
    }
  }
  return res;
}

function shuffle<T>(arr: T[]): T[] {
  const copy = [...arr];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

export function pickWaterStealTarget(chess: Chess, difficulty: Difficulty): Square | null {
  const candidates = getWhiteNonKingPieces(chess).filter((p) => canSafelyRemoveSquare(chess, p.square) !== null);
  if (candidates.length === 0) return null;

  const byTypes = (types: PieceSymbol[]) => candidates.filter((c) => types.includes(c.type));

  if (difficulty === 'easy') {
    const pawns = byTypes(['p']);
    const pool = pawns.length > 0 ? pawns : byTypes(['n', 'b']);
    const finalPool = pool.length > 0 ? pool : candidates;
    return shuffle(finalPool)[0].square;
  }
  if (difficulty === 'medium') {
    const pool = byTypes(['n', 'b', 'p']);
    const finalPool = pool.length > 0 ? pool : candidates;
    return shuffle(finalPool)[0].square;
  }
  if (difficulty === 'hard') {
    const strong = byTypes(['r', 'b', 'n']);
    const finalPool = strong.length > 0 ? strong : candidates;
    return shuffle(finalPool)[0].square;
  }
  // Nightmare: targets highest-value White piece!
  candidates.sort((a, b) => PIECE_WORTH[b.type] - PIECE_WORTH[a.type]);
  return candidates[0].square;
}

export function pickIceFreezeTargets(
  chess: Chess,
  effects: ActiveCheatEffects,
  difficulty: Difficulty,
): Square[] {
  const count = BOSSES.ice.difficulties[difficulty].intensity;
  const alreadyFrozen = new Set(effects.frozenPieces.map((f) => f.square));
  const whitePieces = getWhiteNonKingPieces(chess).filter((p) => !alreadyFrozen.has(p.square));

  // Prefer pieces that currently have legal moves (if it's white's turn) or higher-value active pieces
  const movableSquares = new Set<Square>();
  if (chess.turn() === 'w') {
    for (const m of chess.moves({ verbose: true })) {
      if (m.piece !== 'k') movableSquares.add(m.from);
    }
  }

  let pool = whitePieces.filter((p) => movableSquares.size === 0 || movableSquares.has(p.square));
  if (pool.length === 0) pool = whitePieces;

  // Never freeze all remaining white non-king pieces if only 1 left — leave room to play
  if (difficulty === 'medium' || difficulty === 'hard' || difficulty === 'nightmare') {
    pool.sort((a, b) => PIECE_WORTH[b.type] - PIECE_WORTH[a.type] + (Math.random() - 0.5) * 2);
  } else {
    pool = shuffle(pool);
  }

  return pool.slice(0, count).map((p) => p.square);
}

export function pickVolcanoTargets(
  chess: Chess,
  effects: ActiveCheatEffects,
  difficulty: Difficulty,
): { lavaSquares: Square[]; dangerSquare?: Square } {
  const count = BOSSES.volcano.difficulties[difficulty].intensity;
  const existingLava = new Set(effects.lavaTiles.map((l) => l.square));
  // Prefer tactical ranks 2-6
  const emptyCenter = shuffle(getEmptySquares(chess, 2, 6).filter((sq) => !existingLava.has(sq)));
  const lavaSquares = emptyCenter.slice(0, count);

  let dangerSquare: Square | undefined;
  if (difficulty === 'hard' || difficulty === 'nightmare') {
    const whiteTargets = shuffle(
      getWhiteNonKingPieces(chess).filter((p) => canSafelyRemoveSquare(chess, p.square) !== null),
    );
    if (whiteTargets.length > 0) {
      // On nightmare prefer stronger piece
      if (difficulty === 'nightmare') {
        whiteTargets.sort((a, b) => PIECE_WORTH[b.type] - PIECE_WORTH[a.type]);
      }
      dangerSquare = whiteTargets[0].square;
    }
  }

  return { lavaSquares, dangerSquare };
}

/**
 * Prepare a 3-second telegraph state before a Boss cheat strikes!
 */
export function buildTelegraph(
  bossId: BossId,
  difficulty: Difficulty,
  chess: Chess,
  effects: ActiveCheatEffects,
  cheatCounter: number,
): TelegraphState {
  const cfg = BOSSES[bossId].difficulties[difficulty];

  if (bossId === 'desert') {
    const minRank = 9 - cfg.intensity;
    const stormSquares: Square[] = [];
    for (let r = minRank; r <= 8; r++) {
      for (const f of FILES) {
        stormSquares.push(`${f}${r}` as Square);
      }
    }
    return {
      bossId,
      cheatKind: 'sandstorm',
      secondsLeft: cfg.telegraphSec,
      totalSeconds: cfg.telegraphSec,
      targetSquares: stormSquares,
      label: { ar: 'عاصفة رملية تقترب!', en: 'Sandstorm Incoming!' },
    };
  }

  if (bossId === 'water') {
    const target = pickWaterStealTarget(chess, difficulty);
    return {
      bossId,
      cheatKind: 'water_steal',
      secondsLeft: cfg.telegraphSec,
      totalSeconds: cfg.telegraphSec,
      targetSquares: target ? [target] : [],
      dangerSquare: target ?? undefined,
      label: { ar: 'دوّامة مائية تستهدف قطعتك!', en: 'Whirlpool Locking On!' },
    };
  }

  if (bossId === 'ice') {
    const targets = pickIceFreezeTargets(chess, effects, difficulty);
    return {
      bossId,
      cheatKind: 'ice_freeze',
      secondsLeft: cfg.telegraphSec,
      totalSeconds: cfg.telegraphSec,
      targetSquares: targets,
      label: { ar: 'عاصفة جليدية ستجمّد قطعك!', en: 'Deep Freeze Incoming!' },
    };
  }

  if (bossId === 'time') {
    const useDoubleTurn = (difficulty === 'hard' || difficulty === 'nightmare') && cheatCounter % 2 === 1;
    return {
      bossId,
      cheatKind: useDoubleTurn ? 'time_double' : 'time_rewind',
      secondsLeft: cfg.telegraphSec,
      totalSeconds: cfg.telegraphSec,
      targetSquares: [],
      label: useDoubleTurn
        ? { ar: 'الزعيم يوقف الزمن لدور مزدوج!', en: 'Time Freeze: Double Turn Incoming!' }
        : { ar: 'تلاعب بالزمن وإرجاع نقلة قادم!', en: 'Temporal Rewind Incoming!' },
    };
  }

  if (bossId === 'volcano') {
    const { lavaSquares, dangerSquare } = pickVolcanoTargets(chess, effects, difficulty);
    return {
      bossId,
      cheatKind: 'volcano_lava',
      secondsLeft: cfg.telegraphSec,
      totalSeconds: cfg.telegraphSec,
      targetSquares: dangerSquare ? [...lavaSquares, dangerSquare] : lavaSquares,
      dangerSquare,
      label: dangerSquare
        ? { ar: 'حمم بركانية! حرّك قطعتك قبل ما تتحرق!', en: 'Lava Eruption! Move your piece before it burns!' }
        : { ar: 'حمم بركانية تتفجر على الرقعة!', en: 'Molten Lava Erupting!' },
    };
  }

  // Shadow
  return {
    bossId: 'shadow',
    cheatKind: 'shadow_mirage',
    secondsLeft: cfg.telegraphSec,
    totalSeconds: cfg.telegraphSec,
    targetSquares: [],
    label: { ar: 'ظلال السراب تتشكّل على الرقعة!', en: 'Shadow Mirage Forming!' },
  };
}

export interface CheatExecutionResult {
  newFen?: string;
  effects: ActiveCheatEffects;
  stolenPiece?: PieceSymbol;
  burnedPiece?: PieceSymbol;
  clockDeltaWhiteSec?: number;
  clockDeltaBlackSec?: number;
  rewindHistory?: boolean;
  logText: { ar: string; en: string };
  logType: 'cheat' | 'burn';
}

export function executeBossCheat(
  telegraph: TelegraphState,
  difficulty: Difficulty,
  chess: Chess,
  prevEffects: ActiveCheatEffects,
  rewindTargetFen: string | null,
  now: number,
): CheatExecutionResult {
  const cfg = BOSSES[telegraph.bossId].difficulties[difficulty];
  const nextEffects: ActiveCheatEffects = {
    ...prevEffects,
    frozenPieces: [...prevEffects.frozenPieces],
    lavaTiles: [...prevEffects.lavaTiles],
    phantomClones: [...prevEffects.phantomClones],
  };

  // 1. DESERT: Blinding Sandstorm
  if (telegraph.cheatKind === 'sandstorm') {
    const durationMs = cfg.durationSec * 1000;
    nextEffects.sandstormUntil = now + durationMs;
    nextEffects.sandstormTotalMs = durationMs;
    nextEffects.sandstormRows = cfg.intensity;
    nextEffects.sandstormHideLastMove = difficulty === 'hard' || difficulty === 'nightmare';
    nextEffects.lastBurst = {
      id: now,
      kind: 'sandstorm',
      squares: telegraph.targetSquares,
      timestamp: now,
    };
    return {
      effects: nextEffects,
      logText: {
        ar: `عاصفة رملية لمدة ${cfg.durationSec} ثواني غطّت ${cfg.intensity} صفوف!`,
        en: `Sandstorm blanketed ${cfg.intensity} ranks for ${cfg.durationSec}s!`,
      },
      logType: 'cheat',
    };
  }

  // 2. WATER: Abyssal Piece Theft
  if (telegraph.cheatKind === 'water_steal') {
    // Check if the originally targeted square still holds a White non-King piece;
    // otherwise lock onto a fresh valid piece so the pirate always claims his loot!
    let targetSq: Square | null = telegraph.dangerSquare ?? null;
    let mutatedFen: string | null = null;
    if (targetSq) {
      const p = chess.get(targetSq);
      if (p && p.color === 'w' && p.type !== 'k') {
        mutatedFen = canSafelyRemoveSquare(chess, targetSq);
      }
    }
    if (!mutatedFen) {
      targetSq = pickWaterStealTarget(chess, difficulty);
      if (targetSq) mutatedFen = canSafelyRemoveSquare(chess, targetSq);
    }

    if (targetSq && mutatedFen) {
      const stolen = chess.get(targetSq)!.type;
      // Also clear frozen status if that piece was frozen
      nextEffects.frozenPieces = nextEffects.frozenPieces.filter((f) => f.square !== targetSq);
      nextEffects.lastBurst = {
        id: now,
        kind: 'water_steal',
        squares: [targetSq],
        timestamp: now,
      };
      return {
        newFen: mutatedFen,
        effects: nextEffects,
        stolenPiece: stolen,
        logText: {
          ar: `القبطان سرق ${PIECE_NAMES[stolen].ar} من المربع ${targetSq}!`,
          en: `Captain Abyss stole your ${PIECE_NAMES[stolen].en} on ${targetSq}!`,
        },
        logType: 'cheat',
      };
    }

    return {
      effects: nextEffects,
      logText: {
        ar: 'الدوّامة لم تجد قطعة متاحة للسرقة!',
        en: 'The whirlpool found no piece to steal!',
      },
      logType: 'cheat',
    };
  }

  // 3. ICE: Deep Freeze
  if (telegraph.cheatKind === 'ice_freeze') {
    const validTargets = telegraph.targetSquares.filter((sq) => {
      const p = chess.get(sq);
      return p && p.color === 'w' && p.type !== 'k';
    });
    const finalTargets =
      validTargets.length > 0 ? validTargets : pickIceFreezeTargets(chess, prevEffects, difficulty);

    const turns = cfg.durationSec;
    for (const sq of finalTargets) {
      const existing = nextEffects.frozenPieces.find((f) => f.square === sq);
      if (existing) {
        existing.turnsLeft = Math.max(existing.turnsLeft, turns);
      } else {
        nextEffects.frozenPieces.push({ square: sq, turnsLeft: turns });
      }
    }
    nextEffects.lastBurst = {
      id: now,
      kind: 'ice_freeze',
      squares: finalTargets,
      timestamp: now,
    };
    return {
      effects: nextEffects,
      logText: {
        ar:
          finalTargets.length > 0
            ? `تجميد جليدي على (${finalTargets.join(', ')}) لمدة ${turns} أدوار!`
            : 'الجليد لم يجد قطعة لتجميدها!',
        en:
          finalTargets.length > 0
            ? `Deep Freeze locked (${finalTargets.join(', ')}) for ${turns} turns!`
            : 'No piece available to freeze!',
      },
      logType: 'cheat',
    };
  }

  // 4. TIME: Rewind or Double Turn
  if (telegraph.cheatKind === 'time_double') {
    nextEffects.doubleTurnPending = true;
    nextEffects.lastBurst = {
      id: now,
      kind: 'time_double',
      squares: [],
      timestamp: now,
    };
    return {
      effects: nextEffects,
      clockDeltaWhiteSec: -Math.round(cfg.durationSec * 0.4),
      clockDeltaBlackSec: Math.round(cfg.durationSec * 0.4),
      logText: {
        ar: `كرونوس جمد الزمن وسيأخذ دورين متتاليين!`,
        en: `Chronos froze time and queued a Double Turn!`,
      },
      logType: 'cheat',
    };
  }

  if (telegraph.cheatKind === 'time_rewind') {
    const stolenSec = cfg.durationSec;
    nextEffects.lastBurst = {
      id: now,
      kind: 'time_rewind',
      squares: [],
      timestamp: now,
    };
    if (rewindTargetFen) {
      return {
        newFen: rewindTargetFen,
        effects: nextEffects,
        rewindHistory: true,
        clockDeltaWhiteSec: -stolenSec,
        clockDeltaBlackSec: stolenSec,
        logText: {
          ar: `كرونوس رجّع الزمن للخلف وسرق ${stolenSec} ثانية من ساعتك!`,
          en: `Chronos rewound your last move and stole ${stolenSec}s!`,
        },
        logType: 'cheat',
      };
    }
    return {
      effects: nextEffects,
      clockDeltaWhiteSec: -stolenSec,
      clockDeltaBlackSec: stolenSec,
      logText: {
        ar: `كرونوس سرق ${stolenSec} ثانية من ساعتك!`,
        en: `Chronos drained ${stolenSec}s from your clock!`,
      },
      logType: 'cheat',
    };
  }

  // 5. VOLCANO: Molten Fissure
  if (telegraph.cheatKind === 'volcano_lava') {
    const durationMs = cfg.durationSec * 1000;
    const expiresAt = now + durationMs;
    let burnedPiece: PieceSymbol | undefined;
    let mutatedFen: string | undefined;

    // Check if the player failed to evacuate the danger square!
    if (telegraph.dangerSquare) {
      const occupant = chess.get(telegraph.dangerSquare);
      if (occupant && occupant.color === 'w' && occupant.type !== 'k') {
        const candidateFen = canSafelyRemoveSquare(chess, telegraph.dangerSquare);
        if (candidateFen) {
          mutatedFen = candidateFen;
          burnedPiece = occupant.type;
          nextEffects.frozenPieces = nextEffects.frozenPieces.filter(
            (f) => f.square !== telegraph.dangerSquare,
          );
        }
      }
    }

    const activeChess = mutatedFen ? new Chess(mutatedFen) : chess;
    const eruptedSquares: Square[] = [];
    for (const sq of telegraph.targetSquares) {
      // Only turn currently empty squares into lava
      if (!activeChess.get(sq)) {
        nextEffects.lavaTiles = nextEffects.lavaTiles.filter((l) => l.square !== sq);
        nextEffects.lavaTiles.push({ square: sq, expiresAt, totalMs: durationMs });
        eruptedSquares.push(sq);
      }
    }
    // Remove any phantom clones on lava squares
    const lavaSet = new Set(eruptedSquares);
    nextEffects.phantomClones = nextEffects.phantomClones.filter((c) => !lavaSet.has(c.square));

    nextEffects.lastBurst = {
      id: now,
      kind: burnedPiece ? 'volcano_burn' : 'volcano_lava',
      squares: telegraph.dangerSquare ? [...eruptedSquares, telegraph.dangerSquare] : eruptedSquares,
      timestamp: now,
    };

    return {
      newFen: mutatedFen,
      effects: nextEffects,
      burnedPiece,
      logText: burnedPiece
        ? {
            ar: `الحمم أحرقت ${PIECE_NAMES[burnedPiece].ar} على ${telegraph.dangerSquare} واشتعلت ${eruptedSquares.length} مربعات!`,
            en: `Lava burned your ${PIECE_NAMES[burnedPiece].en} on ${telegraph.dangerSquare} + ${eruptedSquares.length} magma tiles!`,
          }
        : {
            ar: `تفجرت ${eruptedSquares.length} مربعات حمم لمدة ${cfg.durationSec} ثانية!`,
            en: `${eruptedSquares.length} molten lava tiles erupted for ${cfg.durationSec}s!`,
          },
      logType: burnedPiece ? 'burn' : 'cheat',
    };
  }

  // 6. SHADOW: Clones + Secret Piece Swap
  const cloneCount = Math.min(3, cfg.intensity);
  const shimmerByDiff: Record<Difficulty, number> = {
    easy: 0.66,
    medium: 0.8,
    hard: 0.91,
    nightmare: 0.98,
  };

  let swappedFen: string | undefined;
  let swappedPair: [Square, Square] | null = null;

  // On Medium+, secretly swap 2 of Boss's own non-King pieces!
  if (difficulty !== 'easy') {
    const blackPieces = shuffle(getBlackNonKingPieces(chess));
    outer: for (let i = 0; i < blackPieces.length; i++) {
      for (let j = i + 1; j < blackPieces.length; j++) {
        const a = blackPieces[i];
        const b = blackPieces[j];
        if (a.type === b.type) continue; // only swap different piece types so it's meaningful!
        // Avoid putting a pawn on rank 1 or 8
        const rankA = parseInt(a.square[1], 10);
        const rankB = parseInt(b.square[1], 10);
        if ((a.type === 'p' && (rankB === 1 || rankB === 8)) || (b.type === 'p' && (rankA === 1 || rankA === 8))) {
          continue;
        }
        const ca = squareToCoords(a.square);
        const cb = squareToCoords(b.square);
        const testFen = buildSafeMutatedFen(chess, (grid) => {
          const tmp = grid[ca.r][ca.c];
          grid[ca.r][ca.c] = grid[cb.r][cb.c];
          grid[cb.r][cb.c] = tmp;
        });
        if (testFen) {
          swappedFen = testFen;
          swappedPair = [a.square, b.square];
          break outer;
        }
      }
    }
  }

  const workingChess = swappedFen ? new Chess(swappedFen) : chess;
  const lavaSet = new Set(nextEffects.lavaTiles.map((l) => l.square));
  const emptyCandidates = shuffle(
    getEmptySquares(workingChess, 3, 6).filter((sq) => !lavaSet.has(sq)),
  );
  const decoyTypes: PieceSymbol[] = ['q', 'r', 'n', 'b'];
  const newClones: PhantomClone[] = [];
  for (let i = 0; i < Math.min(cloneCount, emptyCandidates.length); i++) {
    newClones.push({
      square: emptyCandidates[i],
      piece: decoyTypes[Math.floor(Math.random() * decoyTypes.length)],
      color: 'b',
      shimmerOpacity: shimmerByDiff[difficulty],
    });
  }
  nextEffects.phantomClones = newClones;
  nextEffects.lastBurst = {
    id: now,
    kind: swappedPair ? 'shadow_swap' : 'shadow_mirage',
    squares: [
      ...newClones.map((c) => c.square),
      ...(swappedPair ? swappedPair : []),
    ],
    timestamp: now,
  };

  return {
    newFen: swappedFen,
    effects: nextEffects,
    logText: swappedPair
      ? {
          ar: `شبح السراب زرع ${newClones.length} نسخ وهمية وبدّل قطعتين في الخفاء!`,
          en: `Phantom Mirage spawned ${newClones.length} decoys & secretly swapped 2 pieces!`,
        }
      : {
          ar: `شبح السراب زرع ${newClones.length} نسخ وهمية على الرقعة!`,
          en: `Phantom Mirage conjured ${newClones.length} decoy clone(s)!`,
        },
    logType: 'cheat',
  };
}

/**
 * Filter legal White moves respecting Frozen Pieces and Molten Lava Tiles.
 * Includes soft-lock protection: if White would have 0 unfrozen/non-lava moves despite having legal chess moves,
 * returns fallback info so the caller can auto-thaw or cool a tile cleanly.
 */
export function getFilteredLegalMoves(
  chess: Chess,
  effects: ActiveCheatEffects,
  now: number,
  forSquare?: Square,
): { moves: Move[]; blockedByFreeze: boolean; blockedByLavaSquares: Set<Square> } {
  const allMoves = forSquare
    ? chess.moves({ square: forSquare, verbose: true })
    : chess.moves({ verbose: true });

  if (chess.turn() !== 'w') {
    return { moves: allMoves, blockedByFreeze: false, blockedByLavaSquares: new Set() };
  }

  const frozenSet = new Set(effects.frozenPieces.map((f) => f.square));
  const activeLavaSet = new Set(
    effects.lavaTiles.filter((l) => l.expiresAt > now).map((l) => l.square),
  );

  const blockedByFreeze = Boolean(forSquare && frozenSet.has(forSquare));
  const blockedByLavaSquares = new Set<Square>();

  const filtered = allMoves.filter((m) => {
    if (frozenSet.has(m.from)) return false;
    if (activeLavaSet.has(m.to)) {
      blockedByLavaSquares.add(m.to);
      return false;
    }
    return true;
  });

  return { moves: filtered, blockedByFreeze, blockedByLavaSquares };
}

/**
 * Force turn to Black in FEN for Chronos Double Turn (only when Black's first move didn't put White in check!).
 */
export function forceBlackTurnFen(chess: Chess): string | null {
  if (chess.isGameOver() || chess.inCheck()) return null;
  const parts = chess.fen().split(' ');
  parts[1] = 'b';
  parts[3] = '-'; // clear en passant
  const candidate = parts.join(' ');
  try {
    const test = new Chess(candidate);
    if (test.moves().length === 0) return null;
    return candidate;
  } catch {
    return null;
  }
}

export function computeMaterialAndCaptured(
  chess: Chess,
  extraStolenWhite: PieceSymbol[],
): {
  capturedByWhite: PieceSymbol[];
  capturedByBlack: PieceSymbol[];
  whiteAdvantage: number;
} {
  const startCounts: Record<PieceSymbol, number> = { p: 8, n: 2, b: 2, r: 2, q: 1, k: 1 };
  const curW: Record<PieceSymbol, number> = { p: 0, n: 0, b: 0, r: 0, q: 0, k: 0 };
  const curB: Record<PieceSymbol, number> = { p: 0, n: 0, b: 0, r: 0, q: 0, k: 0 };

  for (const row of chess.board()) {
    for (const cell of row) {
      if (!cell) continue;
      if (cell.color === 'w') curW[cell.type]++;
      else curB[cell.type]++;
    }
  }

  const order: PieceSymbol[] = ['q', 'r', 'b', 'n', 'p'];
  const capturedByWhite: PieceSymbol[] = [];
  const capturedByBlack: PieceSymbol[] = [];

  for (const p of order) {
    const missingBlack = Math.max(0, startCounts[p] - curB[p]);
    for (let i = 0; i < missingBlack; i++) capturedByWhite.push(p);

    const missingWhite = Math.max(0, startCounts[p] - curW[p]);
    for (let i = 0; i < missingWhite; i++) capturedByBlack.push(p);
  }

  // Note: stolen/burned white pieces are already missing from `curW`, so they automatically appear in `capturedByBlack`!
  void extraStolenWhite;

  let matW = 0;
  let matB = 0;
  for (const p of order) {
    matW += curW[p] * PIECE_WORTH[p];
    matB += curB[p] * PIECE_WORTH[p];
  }

  return {
    capturedByWhite,
    capturedByBlack,
    whiteAdvantage: matW - matB,
  };
}
