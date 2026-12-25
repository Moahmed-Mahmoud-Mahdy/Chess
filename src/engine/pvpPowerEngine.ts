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
 * Valid own non-King pieces that can be swapped with `sourceSquare` via Lightning Swap.
 * Prevents pawns landing on rank 1/8 and ensures resulting board position is chess-legal.
 */
export function getValidSwapPartners(
  chess: Chess,
  ownerColor: Color,
  sourceSquare: Square,
): Square[] {
  const srcPiece = chess.get(sourceSquare);
  if (!srcPiece || srcPiece.color !== ownerColor || srcPiece.type === 'k') return [];

  const { r: sr, c: sc } = squareToCoords(sourceSquare);
  const partners: Square[] = [];
  const board = chess.board();

  for (let r = 0; r < 8; r++) {
    for (let c = 0; c < 8; c++) {
      const cell = board[r][c];
      if (!cell || cell.square === sourceSquare) continue;
      if (cell.color !== ownerColor || cell.type === 'k') continue;
      // Pawns cannot end up on rank 1 (r === 7) or rank 8 (r === 0)
      if (srcPiece.type === 'p' && (r === 0 || r === 7)) continue;
      if (cell.type === 'p' && (sr === 0 || sr === 7)) continue;

      const candidateFen = buildSafeMutatedFen(chess, (grid) => {
        const tmp = grid[sr][sc];
        grid[sr][sc] = grid[r][c];
        grid[r][c] = tmp;
      });
      if (candidateFen) {
        partners.push(cell.square);
      }
    }
  }
  return partners;
}

/**
 * Valid own non-King pieces that have at least 1 legal Lightning Swap partner.
 */
export function getValidSwapSources(chess: Chess, ownerColor: Color): Square[] {
  const sources: Square[] = [];
  const board = chess.board();
  for (let r = 0; r < 8; r++) {
    for (let c = 0; c < 8; c++) {
      const cell = board[r][c];
      if (cell && cell.color === ownerColor && cell.type !== 'k') {
        if (getValidSwapPartners(chess, ownerColor, cell.square).length > 0) {
          sources.push(cell.square);
        }
      }
    }
  }
  return sources;
}

/**
 * Valid own non-King pieces that can receive Aegis Shield (not already shielded).
 */
export function getValidShieldTargets(
  chess: Chess,
  ownerColor: Color,
  effects: ActiveCheatEffects,
): Square[] {
  const alreadyShielded = new Set(
    effects.shieldedPieces
      .filter((s) => s.ownerColor === ownerColor && s.turnsLeft > 0)
      .map((s) => s.square),
  );
  const targets: Square[] = [];
  const board = chess.board();
  for (let r = 0; r < 8; r++) {
    for (let c = 0; c < 8; c++) {
      const cell = board[r][c];
      if (cell && cell.color === ownerColor && cell.type !== 'k' && !alreadyShielded.has(cell.square)) {
        targets.push(cell.square);
      }
    }
  }
  return targets;
}

/**
 * Valid empty squares for Molten Wall (Lava), Plant Mirage decoys, or Hidden Traps.
 */
export function getValidEmptyTargetSquares(
  chess: Chess,
  effects: ActiveCheatEffects,
  now: number,
  alreadySelected: Square[],
  trapOwner?: Color,
): Square[] {
  const lavaSet = new Set(effects.lavaTiles.filter((l) => l.expiresAt > now).map((l) => l.square));
  const cloneSet = new Set(effects.phantomClones.map((c) => c.square));
  const ownTrapSet = new Set(
    trapOwner
      ? effects.hiddenTraps.filter((tr) => tr.ownerColor === trapOwner).map((tr) => tr.square)
      : [],
  );
  const pickedSet = new Set(alreadySelected);
  const res: Square[] = [];
  const board = chess.board();

  for (let r = 0; r < 8; r++) {
    for (let c = 0; c < 8; c++) {
      if (board[r][c]) continue;
      const sq = coordsToSquare(r, c);
      if (!lavaSet.has(sq) && !cloneSet.has(sq) && !ownTrapSet.has(sq) && !pickedSet.has(sq)) {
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
 * Symmetric legal move filtering for Online PvP (respects Freeze, Lava & Aegis Shield!).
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
  const enemyShieldSet = new Set(
    effects.shieldedPieces
      .filter((s) => s.ownerColor !== turn && s.turnsLeft > 0)
      .map((s) => s.square),
  );

  const blockedByFreeze = Boolean(forSquare && frozenSet.has(forSquare));
  const filtered = allMoves.filter((m) => {
    if (frozenSet.has(m.from)) return false;
    if (activeLavaSet.has(m.to)) return false;
    if (enemyShieldSet.has(m.to)) return false;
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
    shieldedPieces: [...prevEffects.shieldedPieces],
    hiddenTraps: [...prevEffects.hiddenTraps],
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

  // 6. LIGHTNING: Lightning Swap (swap 2 of caster's own non-king pieces!)
  if (powerId === 'lightning' && sourceSquare && targetSquares[0]) {
    const destSq = targetSquares[0];
    const p1 = chess.get(sourceSquare);
    const p2 = chess.get(destSq);
    if (p1 && p2 && p1.color === caster && p2.color === caster && p1.type !== 'k' && p2.type !== 'k') {
      const { r: r1, c: c1 } = squareToCoords(sourceSquare);
      const { r: r2, c: c2 } = squareToCoords(destSq);
      const mutatedFen = buildSafeMutatedFen(chess, (grid) => {
        const tmp = grid[r1][c1];
        grid[r1][c1] = grid[r2][c2];
        grid[r2][c2] = tmp;
      });
      if (mutatedFen) {
        // Carry frozen/shielded badges along with swapped pieces
        nextEffects.frozenPieces = nextEffects.frozenPieces.map((fp) =>
          fp.square === sourceSquare
            ? { ...fp, square: destSq }
            : fp.square === destSq
            ? { ...fp, square: sourceSquare }
            : fp,
        );
        nextEffects.shieldedPieces = nextEffects.shieldedPieces.map((sp) =>
          sp.square === sourceSquare
            ? { ...sp, square: destSq }
            : sp.square === destSq
            ? { ...sp, square: sourceSquare }
            : sp,
        );
        nextEffects.lastBurst = {
          id: now,
          kind: 'lightning_swap',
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
            color: p1.color,
            piece: p1.type,
            castleRook: { from: destSq, to: sourceSquare },
            skipSlide: false,
          },
          logText: {
            ar: `⚡ ${casterLabel.ar} بدّل بالبرق بين ${PIECE_NAMES[p1.type].ar} (${sourceSquare}) و ${PIECE_NAMES[p2.type].ar} (${destSq})!`,
            en: `⚡ ${casterLabel.en} lightning-swapped ${PIECE_NAMES[p1.type].en} (${sourceSquare}) with ${PIECE_NAMES[p2.type].en} (${destSq})!`,
          },
        };
      }
    }
    return {
      effects: nextEffects,
      logText: { ar: '⚡ تعذّر تبديل القطعتين!', en: '⚡ Could not swap those pieces!' },
    };
  }

  // 7. SHIELD: Aegis Shield (grants capture immunity to 1 own non-king piece for opponent's next turn)
  if (powerId === 'shield' && targetSquares[0]) {
    const sq = targetSquares[0];
    const targetPiece = chess.get(sq);
    if (targetPiece && targetPiece.color === caster && targetPiece.type !== 'k') {
      nextEffects.shieldedPieces = nextEffects.shieldedPieces.filter((s) => s.square !== sq);
      nextEffects.shieldedPieces.push({ square: sq, turnsLeft: 1, ownerColor: caster });
      nextEffects.lastBurst = {
        id: now,
        kind: 'aegis_shield',
        squares: [sq],
        timestamp: now,
      };
      return {
        effects: nextEffects,
        logText: {
          ar: `🛡️ ${casterLabel.ar} حصّن ${PIECE_NAMES[targetPiece.type].ar} على ${sq} بدرع الحصن ضد الأكل!`,
          en: `🛡️ ${casterLabel.en} shielded ${PIECE_NAMES[targetPiece.type].en} on ${sq} against capture!`,
        },
      };
    }
  }

  // 8. TRAP: Hidden Stasis Traps (2 invisible traps on empty squares — freeze 2 turns & steal 8s on trigger!)
  if (powerId === 'trap' && targetSquares.length > 0) {
    const planted: Square[] = [];
    for (const sq of targetSquares.slice(0, 2)) {
      if (!chess.get(sq)) {
        nextEffects.hiddenTraps = nextEffects.hiddenTraps.filter(
          (tr) => !(tr.square === sq && tr.ownerColor === caster),
        );
        nextEffects.hiddenTraps.push({ square: sq, ownerColor: caster });
        planted.push(sq);
      }
    }
    nextEffects.lastBurst = {
      id: now,
      kind: 'trap_plant',
      squares: planted,
      timestamp: now,
      ownerColor: caster,
    };
    return {
      effects: nextEffects,
      logText: {
        ar: `🎯 ${casterLabel.ar} زرع ${planted.length} فخ مخفي على الرقعة — احذر أين تتحرك!`,
        en: `🎯 ${casterLabel.en} planted ${planted.length} hidden stasis traps — watch your step!`,
      },
    };
  }

  // 9. TIME: Temporal Rewind + 15s clock steal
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
