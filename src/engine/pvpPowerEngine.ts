import { Chess, type Color, type Move, type PieceSymbol, type Square } from 'chess.js';
import type {
  ActiveCheatEffects,
  AnimatedMoveFx,
  LocalizedText,
  PvpPowerId,
} from '../types/game';
import {
  buildSafeMutatedFen,
  coordsToSquare,
  PIECE_NAMES,
  squareToCoords,
} from './bossCheats';

/**
 * Valid enemy non-King pieces that can be frozen by Targeted Freeze.
 */
export function getValidFreezeTargets(
  chess: Chess,
  opponentColor: Color,
  effects: ActiveCheatEffects,
): Square[] {
  const alreadyFrozen = new Set(effects.frozenPieces.map((f) => f.square));
  const targets: Square[] = [];
  const board = chess.board();
  for (let r = 0; r < 8; r++) {
    for (let c = 0; c < 8; c++) {
      const cell = board[r][c];
      if (cell && cell.color === opponentColor && cell.type !== 'k' && !alreadyFrozen.has(cell.square)) {
        targets.push(cell.square);
      }
    }
  }
  return targets;
}

/**
 * Valid nearby empty squares (Chebyshev distance 1..2) to which an opponent piece
 * can be safely slid by Captain Abyss's balanced Tidal Slide power.
 */
export function getValidSlideDestinations(chess: Chess, sourceSquare: Square): Square[] {
  const piece = chess.get(sourceSquare);
  if (!piece || piece.type === 'k') return [];

  const { r: sr, c: sc } = squareToCoords(sourceSquare);
  const destinations: Square[] = [];

  for (let dr = -2; dr <= 2; dr++) {
    for (let dc = -2; dc <= 2; dc++) {
      if (dr === 0 && dc === 0) continue;
      const nr = sr + dr;
      const nc = sc + dc;
      if (nr < 0 || nr > 7 || nc < 0 || nc > 7) continue;
      // Pawns cannot be slid onto rank 1 or rank 8
      if (piece.type === 'p' && (nr === 0 || nr === 7)) continue;

      const destSq = coordsToSquare(nr, nc);
      if (chess.get(destSq)) continue; // must be empty

      const candidateFen = buildSafeMutatedFen(chess, (grid) => {
        grid[nr][nc] = grid[sr][sc];
        grid[sr][sc] = null;
      });
      if (candidateFen) {
        destinations.push(destSq);
      }
    }
  }

  return destinations;
}

/**
 * Valid opponent non-King pieces that have at least one legal Tidal Slide destination.
 */
export function getValidSlideSources(chess: Chess, opponentColor: Color): Square[] {
  const sources: Square[] = [];
  const board = chess.board();
  for (let r = 0; r < 8; r++) {
    for (let c = 0; c < 8; c++) {
      const cell = board[r][c];
      if (cell && cell.color === opponentColor && cell.type !== 'k') {
        if (getValidSlideDestinations(chess, cell.square).length > 0) {
          sources.push(cell.square);
        }
      }
    }
  }
  return sources;
}

/**
 * Valid empty squares for Molten Wall (Lava) or Plant Mirage decoys.
 */
export function getValidEmptyTargetSquares(
  chess: Chess,
  effects: ActiveCheatEffects,
  now: number,
  alreadySelected: Square[],
): Square[] {
  const lavaSet = new Set(effects.lavaTiles.filter((l) => l.expiresAt > now).map((l) => l.square));
  const cloneSet = new Set(effects.phantomClones.map((c) => c.square));
  const pickedSet = new Set(alreadySelected);
  const res: Square[] = [];
  const board = chess.board();

  for (let r = 0; r < 8; r++) {
    for (let c = 0; c < 8; c++) {
      if (board[r][c]) continue;
      const sq = coordsToSquare(r, c);
      if (!lavaSet.has(sq) && !cloneSet.has(sq) && !pickedSet.has(sq)) {
        res.push(sq);
      }
    }
  }
  return res;
}

/**
 * Check if a square is hidden by an active Sandstorm from `viewerColor`'s perspective.
 * - Boss mode: viewer is 'w', caster is 'b' -> ranks 5..8 (or 4..8 on Nightmare) hidden.
 * - Online PvP: if caster is 'w', caster's half (ranks 1..4) is hidden from viewer 'b';
 *   if caster is 'b', caster's half (ranks 5..8) is hidden from viewer 'w'.
 *   The caster themselves is NOT blinded by their own storm!
 */
export function isSquareHiddenBySandstormForViewer(
  square: Square,
  effects: ActiveCheatEffects,
  now: number,
  viewerColor: Color,
): boolean {
  if (!effects.sandstormUntil || now >= effects.sandstormUntil) return false;
  const caster: Color = effects.sandstormCaster ?? 'b';
  if (viewerColor === caster) return false;

  const rank = parseInt(square[1], 10);
  if (caster === 'b') {
    const minRank = 9 - effects.sandstormRows;
    return rank >= minRank;
  } else {
    // White cast sandstorm over ranks 1..4
    return rank <= effects.sandstormRows;
  }
}

/**
 * Symmetric legal move filtering for Online PvP (respects Freeze & Lava targeting either color!).
 */
export function getPvpFilteredLegalMoves(
  chess: Chess,
  effects: ActiveCheatEffects,
  now: number,
  forSquare?: Square,
): { moves: Move[]; blockedByFreeze: boolean } {
  const allMoves = forSquare
    ? chess.moves({ square: forSquare, verbose: true })
    : chess.moves({ verbose: true });

  const turn = chess.turn();
  const frozenSet = new Set(
    effects.frozenPieces
      .filter((f) => (f.ownerColor ?? 'w') === turn)
      .map((f) => f.square),
  );
  const activeLavaSet = new Set(
    effects.lavaTiles
      .filter((l) => l.expiresAt > now && (l.blockedColor ?? 'w') === turn)
      .map((l) => l.square),
  );

  const blockedByFreeze = Boolean(forSquare && frozenSet.has(forSquare));
  const filtered = allMoves.filter((m) => {
    if (frozenSet.has(m.from)) return false;
    if (activeLavaSet.has(m.to)) return false;
    return true;
  });

  return { moves: filtered, blockedByFreeze };
}

export interface PvpPowerExecutionResult {
  newFen?: string;
  effects: ActiveCheatEffects;
  animatedSlide?: AnimatedMoveFx;
  clockDeltaCasterSec?: number;
  clockDeltaOpponentSec?: number;
  rewindHistory?: boolean;
  logText: LocalizedText;
}

export function executePvpPower(params: {
  powerId: PvpPowerId;
  caster: Color;
  chess: Chess;
  prevEffects: ActiveCheatEffects;
  sourceSquare?: Square;
  targetSquares: Square[];
  miragePiece?: PieceSymbol;
  rewindTargetFen: string | null;
  now: number;
}): PvpPowerExecutionResult {
  const {
    powerId,
    caster,
    chess,
    prevEffects,
    sourceSquare,
    targetSquares,
    miragePiece = 'q',
    rewindTargetFen,
    now,
  } = params;

  const opp: Color = caster === 'w' ? 'b' : 'w';
  const casterLabel = caster === 'w' ? { ar: 'الأبيض', en: 'White' } : { ar: 'الأسود', en: 'Black' };

  const nextEffects: ActiveCheatEffects = {
    ...prevEffects,
    frozenPieces: [...prevEffects.frozenPieces],
    lavaTiles: [...prevEffects.lavaTiles],
    phantomClones: [...prevEffects.phantomClones],
  };

  // 1. WATER: Tidal Slide (pushes chosen opponent piece to chosen nearby empty square!)
  if (powerId === 'water' && sourceSquare && targetSquares[0]) {
    const destSq = targetSquares[0];
    const movingPiece = chess.get(sourceSquare);
    if (movingPiece && movingPiece.color === opp && movingPiece.type !== 'k') {
      const { r: sr, c: sc } = squareToCoords(sourceSquare);
      const { r: dr, c: dc } = squareToCoords(destSq);
      const mutatedFen = buildSafeMutatedFen(chess, (grid) => {
        grid[dr][dc] = grid[sr][sc];
        grid[sr][sc] = null;
      });
      if (mutatedFen) {
        // Carry over frozen badge if that piece happened to be frozen
        nextEffects.frozenPieces = nextEffects.frozenPieces.map((fp) =>
          fp.square === sourceSquare ? { ...fp, square: destSq } : fp,
        );
        // Remove any phantom clone sitting on destination
        nextEffects.phantomClones = nextEffects.phantomClones.filter((c) => c.square !== destSq);
        nextEffects.lastBurst = {
          id: now,
          kind: 'water_slide',
          squares: [sourceSquare, destSq],
          timestamp: now,
        };
        return {
          newFen: mutatedFen,
          effects: nextEffects,
          animatedSlide: {
            id: now,
            from: sourceSquare,
            to: destSq,
            color: movingPiece.color,
            piece: movingPiece.type,
            skipSlide: false,
          },
          logText: {
            ar: `🌊 ${casterLabel.ar} زحلق ${PIECE_NAMES[movingPiece.type].ar} بالموجة من ${sourceSquare} إلى ${destSq}!`,
            en: `🌊 ${casterLabel.en} slid ${PIECE_NAMES[movingPiece.type].en} from ${sourceSquare} to ${destSq}!`,
          },
        };
      }
    }
    return {
      effects: nextEffects,
      logText: { ar: '🌊 تعذّر زحلقة القطعة!', en: '🌊 Could not slide that piece!' },
    };
  }

  // 2. ICE: Targeted Deep Freeze (2 opponent turns)
  if (powerId === 'ice' && targetSquares[0]) {
    const sq = targetSquares[0];
    const targetPiece = chess.get(sq);
    if (targetPiece && targetPiece.color === opp && targetPiece.type !== 'k') {
      nextEffects.frozenPieces = nextEffects.frozenPieces.filter((f) => f.square !== sq);
      nextEffects.frozenPieces.push({ square: sq, turnsLeft: 2, ownerColor: opp });
      nextEffects.lastBurst = {
        id: now,
        kind: 'ice_freeze',
        squares: [sq],
        timestamp: now,
      };
      return {
        effects: nextEffects,
        logText: {
          ar: `❄️ ${casterLabel.ar} جمّد ${PIECE_NAMES[targetPiece.type].ar} على ${sq} لمدة دورين!`,
          en: `❄️ ${casterLabel.en} froze ${PIECE_NAMES[targetPiece.type].en} on ${sq} for 2 turns!`,
        },
      };
    }
  }

  // 3. SHADOW: Plant Targeted Mirage Decoys
  if (powerId === 'shadow' && targetSquares.length > 0) {
    const planted: Square[] = [];
    for (const sq of targetSquares.slice(0, 2)) {
      if (!chess.get(sq)) {
        nextEffects.phantomClones = nextEffects.phantomClones.filter((c) => c.square !== sq);
        nextEffects.phantomClones.push({
          square: sq,
          piece: miragePiece,
          color: caster,
          shimmerOpacity: 0.96,
        });
        planted.push(sq);
      }
    }
    nextEffects.lastBurst = {
      id: now,
      kind: 'shadow_mirage',
      squares: planted,
      timestamp: now,
    };
    return {
      effects: nextEffects,
      logText: {
        ar: `🔮 ${casterLabel.ar} زرع ${planted.length} نسخ سراب على الرقعة!`,
        en: `🔮 ${casterLabel.en} planted ${planted.length} shadow mirage decoys!`,
      },
    };
  }

  // 4. VOLCANO: Targeted Molten Wall (3 squares for 20s blocking opponent!)
  if (powerId === 'volcano' && targetSquares.length > 0) {
    const durationMs = 20000;
    const expiresAt = now + durationMs;
    const ignited: Square[] = [];
    for (const sq of targetSquares.slice(0, 3)) {
      if (!chess.get(sq)) {
        nextEffects.lavaTiles = nextEffects.lavaTiles.filter((l) => l.square !== sq);
        nextEffects.lavaTiles.push({
          square: sq,
          expiresAt,
          totalMs: durationMs,
          blockedColor: opp,
        });
        ignited.push(sq);
      }
    }
    const lavaSet = new Set(ignited);
    nextEffects.phantomClones = nextEffects.phantomClones.filter((c) => !lavaSet.has(c.square));
    nextEffects.lastBurst = {
      id: now,
      kind: 'volcano_lava',
      squares: ignited,
      timestamp: now,
    };
    return {
      effects: nextEffects,
      logText: {
        ar: `🌋 ${casterLabel.ar} أشعل الحمم على (${ignited.join(', ')}) لمدة 20 ثانية!`,
        en: `🌋 ${casterLabel.en} ignited lava on (${ignited.join(', ')}) for 20s!`,
      },
    };
  }

  // 5. DESERT: Sandstorm Veil (hides caster's half of the board for 10s from opponent!)
  if (powerId === 'desert') {
    const durationMs = 10000;
    nextEffects.sandstormUntil = now + durationMs;
    nextEffects.sandstormTotalMs = durationMs;
    nextEffects.sandstormRows = 4;
    nextEffects.sandstormHideLastMove = true;
    nextEffects.sandstormCaster = caster;
    nextEffects.lastBurst = {
      id: now,
      kind: 'sandstorm',
      squares: [],
      timestamp: now,
    };
    return {
      effects: nextEffects,
      logText: {
        ar: `🌪️ ${casterLabel.ar} أطلق عاصفة رملية تغطي نصفه لمدة 10 ثواني!`,
        en: `🌪️ ${casterLabel.en} unleashed a 10s Sandstorm over their half!`,
      },
    };
  }

  // 6. TIME: Temporal Rewind + 15s clock steal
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
      clockDeltaCasterSec: 15,
      clockDeltaOpponentSec: -15,
      logText: {
        ar: `⏳ ${casterLabel.ar} أرجع الزمن للخلف وسرق 15 ثانية!`,
        en: `⏳ ${casterLabel.en} rewound time and stole 15 seconds!`,
      },
    };
  }
  return {
    effects: nextEffects,
    clockDeltaCasterSec: 15,
    clockDeltaOpponentSec: -15,
    logText: {
      ar: `⏳ ${casterLabel.ar} سرق 15 ثانية بتلاعب الزمن!`,
      en: `⏳ ${casterLabel.en} stole 15 seconds via Time Warp!`,
    },
  };
}
