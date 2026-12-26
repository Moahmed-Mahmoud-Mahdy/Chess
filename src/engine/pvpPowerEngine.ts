import { Chess, type Color, type Move, type PieceSymbol, type Square } from 'chess.js';
import type {
  ActiveCheatEffects,
  AnimatedMoveFx,
  LocalizedText,
  PhantomClone,
  PvpPowerId,
} from '../types/game';
import {
  buildSafeMutatedFen,
  coordsToSquare,
  PIECE_NAMES,
  squareToCoords,
} from './bossCheats';

/**
 * Valid enemy non-King pieces (including enemy PvP mirages so mirages stay indistinguishable!)
 * that can be frozen by Targeted Freeze.
 */
export function getValidFreezeTargets(
  chess: Chess,
  opponentColor: Color,
  effects: ActiveCheatEffects,
): Square[] {
  const alreadyFrozen = new Set(effects.frozenPieces.map((f) => f.square));
  const targets: Square[] = [];
  const seen = new Set<Square>();
  const board = chess.board();
  for (let r = 0; r < 8; r++) {
    for (let c = 0; c < 8; c++) {
      const cell = board[r][c];
      if (cell && cell.color === opponentColor && cell.type !== 'k' && !alreadyFrozen.has(cell.square)) {
        targets.push(cell.square);
        seen.add(cell.square);
      }
    }
  }
  for (const clone of effects.phantomClones) {
    if (
      clone.isPvp &&
      clone.color === opponentColor &&
      !alreadyFrozen.has(clone.square) &&
      !seen.has(clone.square) &&
      !chess.get(clone.square)
    ) {
      targets.push(clone.square);
      seen.add(clone.square);
    }
  }
  return targets;
}

/**
 * Valid nearby empty squares (Chebyshev distance 1..2) to which an opponent piece
 * (or enemy PvP mirage!) can be safely slid by Captain Abyss's balanced Tidal Slide power.
 */
export function getValidSlideDestinations(
  chess: Chess,
  sourceSquare: Square,
  effects?: ActiveCheatEffects,
): Square[] {
  const realPiece = chess.get(sourceSquare);
  const mirageClone = !realPiece
    ? effects?.phantomClones.find((c) => c.square === sourceSquare && c.isPvp)
    : undefined;
  const pieceType = realPiece?.type ?? mirageClone?.piece;
  if (!pieceType || pieceType === 'k') return [];

  const { r: sr, c: sc } = squareToCoords(sourceSquare);
  const cloneOccupied = new Set((effects?.phantomClones ?? []).map((c) => c.square));
  const destinations: Square[] = [];

  for (let dr = -2; dr <= 2; dr++) {
    for (let dc = -2; dc <= 2; dc++) {
      if (dr === 0 && dc === 0) continue;
      const nr = sr + dr;
      const nc = sc + dc;
      if (nr < 0 || nr > 7 || nc < 0 || nc > 7) continue;
      // Pawns cannot be slid onto rank 1 or rank 8
      if (pieceType === 'p' && (nr === 0 || nr === 7)) continue;

      const destSq = coordsToSquare(nr, nc);
      if (chess.get(destSq)) continue; // must be empty

      if (realPiece) {
        const candidateFen = buildSafeMutatedFen(chess, (grid) => {
          grid[nr][nc] = grid[sr][sc];
          grid[sr][sc] = null;
        });
        if (candidateFen) {
          destinations.push(destSq);
        }
      } else if (!cloneOccupied.has(destSq)) {
        destinations.push(destSq);
      }
    }
  }

  return destinations;
}

/**
 * Valid opponent non-King pieces (including enemy PvP mirages!) that have at least one legal Tidal Slide destination.
 */
export function getValidSlideSources(
  chess: Chess,
  opponentColor: Color,
  effects?: ActiveCheatEffects,
): Square[] {
  const sources: Square[] = [];
  const seen = new Set<Square>();
  const board = chess.board();
  for (let r = 0; r < 8; r++) {
    for (let c = 0; c < 8; c++) {
      const cell = board[r][c];
      if (cell && cell.color === opponentColor && cell.type !== 'k') {
        if (getValidSlideDestinations(chess, cell.square, effects).length > 0) {
          sources.push(cell.square);
          seen.add(cell.square);
        }
      }
    }
  }
  if (effects) {
    for (const clone of effects.phantomClones) {
      if (
        clone.isPvp &&
        clone.color === opponentColor &&
        !seen.has(clone.square) &&
        !chess.get(clone.square)
      ) {
        if (getValidSlideDestinations(chess, clone.square, effects).length > 0) {
          sources.push(clone.square);
          seen.add(clone.square);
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
  excludeFirstLastRank = false,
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
    if (excludeFirstLastRank && (r === 0 || r === 7)) continue;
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
 * Valid own non-King real pieces that can be clicked during Plant Mirage targeting
 * to immediately copy their piece type for cloning.
 */
export function getClonableOwnPieceSquares(chess: Chess, ownerColor: Color): Square[] {
  const res: Square[] = [];
  const board = chess.board();
  for (let r = 0; r < 8; r++) {
    for (let c = 0; c < 8; c++) {
      const cell = board[r][c];
      if (cell && cell.color === ownerColor && cell.type !== 'k') {
        res.push(cell.square);
      }
    }
  }
  return res;
}

/**
 * Safely flip turn in FEN for a Mirage Bluff Move (only allowed when mover is NOT in check
 * and the opponent still has at least one legal response so it cannot force instant stalemate).
 */
export function buildTurnFlipFen(chess: Chess): string | null {
  if (chess.isGameOver() || chess.inCheck()) return null;
  const parts = chess.fen().split(' ');
  const curTurn = parts[1] as Color;
  const nextTurn: Color = curTurn === 'w' ? 'b' : 'w';
  parts[1] = nextTurn;
  parts[3] = '-'; // clear en passant
  parts[4] = String((parseInt(parts[4], 10) || 0) + 1);
  if (curTurn === 'b') {
    parts[5] = String((parseInt(parts[5], 10) || 1) + 1);
  }
  const candidate = parts.join(' ');
  try {
    const test = new Chess(candidate);
    if (test.moves().length === 0) return null;
    return candidate;
  } catch {
    return null;
  }
}

/**
 * Legal empty destination squares a player's own Mirage piece can bluff-move to,
 * strictly following that piece type's authentic chess movement pattern (cannot capture
 * real pieces or jump through pieces unless Knight).
 */
export function getMirageLegalTargets(
  chess: Chess,
  clone: PhantomClone,
  effects: ActiveCheatEffects,
  now: number,
): Square[] {
  // Cannot play a mirage bluff move while your own King is in check, or if turn cannot safely flip
  if (chess.turn() !== clone.color || chess.inCheck()) return [];
  if (!buildTurnFlipFen(chess)) return [];

  // Frozen mirages cannot move until thawed
  const isFrozen = effects.frozenPieces.some(
    (f) => f.square === clone.square && (f.ownerColor ?? 'w') === clone.color,
  );
  if (isFrozen) return [];

  const activeLava = new Set(
    effects.lavaTiles
      .filter((l) => l.expiresAt > now && (l.blockedColor ?? 'w') === clone.color)
      .map((l) => l.square),
  );
  const cloneOccupied = new Set(effects.phantomClones.map((c) => c.square));
  const { r: sr, c: sc } = squareToCoords(clone.square);
  const targets: Square[] = [];

  const isOccupied = (r: number, c: number): boolean => {
    const sq = coordsToSquare(r, c);
    return Boolean(chess.get(sq)) || cloneOccupied.has(sq);
  };

  const canLand = (r: number, c: number): boolean => {
    if (r < 0 || r > 7 || c < 0 || c > 7) return false;
    const sq = coordsToSquare(r, c);
    if (chess.get(sq) || cloneOccupied.has(sq) || activeLava.has(sq)) return false;
    return true;
  };

  if (clone.piece === 'n') {
    const jumps = [
      [-2, -1], [-2, 1], [-1, -2], [-1, 2],
      [1, -2], [1, 2], [2, -1], [2, 1],
    ];
    for (const [dr, dc] of jumps) {
      if (canLand(sr + dr, sc + dc)) {
        targets.push(coordsToSquare(sr + dr, sc + dc));
      }
    }
    return targets;
  }

  if (clone.piece === 'p') {
    const dir = clone.color === 'w' ? -1 : 1; // white moves toward r=0 (rank 8), black toward r=7 (rank 1)
    const startRow = clone.color === 'w' ? 6 : 1;
    const oneStepR = sr + dir;
    if (oneStepR >= 0 && oneStepR <= 7 && !isOccupied(oneStepR, sc)) {
      if (canLand(oneStepR, sc)) {
        targets.push(coordsToSquare(oneStepR, sc));
      }
      const twoStepR = sr + dir * 2;
      if (sr === startRow && twoStepR >= 0 && twoStepR <= 7 && canLand(twoStepR, sc)) {
        targets.push(coordsToSquare(twoStepR, sc));
      }
    }
    return targets;
  }

  const dirs: Array<[number, number]> = [];
  if (clone.piece === 'r' || clone.piece === 'q') {
    dirs.push([-1, 0], [1, 0], [0, -1], [0, 1]);
  }
  if (clone.piece === 'b' || clone.piece === 'q') {
    dirs.push([-1, -1], [-1, 1], [1, -1], [1, 1]);
  }

  for (const [dr, dc] of dirs) {
    let nr = sr + dr;
    let nc = sc + dc;
    while (nr >= 0 && nr <= 7 && nc >= 0 && nc <= 7) {
      const sq = coordsToSquare(nr, nc);
      if (chess.get(sq) || cloneOccupied.has(sq)) break; // blocked like a real sliding piece
      if (!activeLava.has(sq)) {
        targets.push(sq);
      }
      nr += dr;
      nc += dc;
    }
  }

  return targets;
}

/**
 * Diagonal enemy mirage squares that a selected real Pawn should display a capture ring on,
 * keeping enemy mirages 100% indistinguishable from real enemy pieces!
 */
export function getEnemyMiragePawnCaptureTargets(
  chess: Chess,
  pawnSquare: Square,
  effects: ActiveCheatEffects,
): Square[] {
  const piece = chess.get(pawnSquare);
  if (!piece || piece.type !== 'p' || piece.color !== chess.turn()) return [];
  const { r, c } = squareToCoords(pawnSquare);
  const nr = r + (piece.color === 'w' ? -1 : 1);
  if (nr < 0 || nr > 7) return [];

  const res: Square[] = [];
  for (const dc of [-1, 1]) {
    const nc = c + dc;
    if (nc < 0 || nc > 7) continue;
    const sq = coordsToSquare(nr, nc);
    if (
      !chess.get(sq) &&
      effects.phantomClones.some((cl) => cl.square === sq && cl.color !== piece.color)
    ) {
      res.push(sq);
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
 * Detects "Lava Checkmate": the side to move is in check, active lava tiles block that side,
 * and EVERY legal chess move (king escape, piece sacrifice/interposition, or capture)
 * lands on an active lava tile — leaving zero non-lava defense!
 */
export function isLavaCheckmate(
  chess: Chess,
  effects: ActiveCheatEffects,
  now: number,
): boolean {
  if (!chess.inCheck() || chess.isCheckmate()) return false;
  const turn = chess.turn();
  const activeLavaSet = new Set(
    effects.lavaTiles
      .filter((l) => l.expiresAt > now && (l.blockedColor ?? 'w') === turn)
      .map((l) => l.square),
  );
  if (activeLavaSet.size === 0) return false;

  const allMoves = chess.moves({ verbose: true });
  if (allMoves.length === 0) return false;

  const hasNonLavaDefense = allMoves.some((m) => !activeLavaSet.has(m.to));
  return !hasNonLavaDefense;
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
  miragePieces?: PieceSymbol[];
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
    miragePieces,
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

  // 1. WATER: Tidal Slide (pushes chosen opponent piece — or enemy mirage! — to chosen nearby empty square!)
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
    } else if (!movingPiece) {
      // Seamlessly slide an enemy PvP mirage too so the opponent cannot detect it via Tidal Slide!
      const cloneIdx = nextEffects.phantomClones.findIndex(
        (c) => c.square === sourceSquare && c.color === opp && c.isPvp,
      );
      if (cloneIdx !== -1 && !chess.get(destSq)) {
        const clone = nextEffects.phantomClones[cloneIdx];
        nextEffects.phantomClones = nextEffects.phantomClones
          .filter((c) => c.square !== destSq)
          .map((c) => (c.square === sourceSquare ? { ...c, square: destSq } : c));
        nextEffects.frozenPieces = nextEffects.frozenPieces.map((fp) =>
          fp.square === sourceSquare ? { ...fp, square: destSq } : fp,
        );
        nextEffects.lastBurst = {
          id: now,
          kind: 'water_slide',
          squares: [sourceSquare, destSq],
          timestamp: now,
        };
        return {
          effects: nextEffects,
          animatedSlide: {
            id: now,
            from: sourceSquare,
            to: destSq,
            color: clone.color,
            piece: clone.piece,
            skipSlide: false,
          },
          logText: {
            ar: `🌊 ${casterLabel.ar} زحلق ${PIECE_NAMES[clone.piece].ar} بالموجة من ${sourceSquare} إلى ${destSq}!`,
            en: `🌊 ${casterLabel.en} slid ${PIECE_NAMES[clone.piece].en} from ${sourceSquare} to ${destSq}!`,
          },
        };
      }
    }
    return {
      effects: nextEffects,
      logText: { ar: '🌊 تعذّر زحلقة القطعة!', en: '🌊 Could not slide that piece!' },
    };
  }

  // 2. ICE: Targeted Deep Freeze (2 opponent turns — works seamlessly on real pieces & enemy PvP mirages!)
  if (powerId === 'ice' && targetSquares[0]) {
    const sq = targetSquares[0];
    const targetPiece = chess.get(sq);
    const targetClone = !targetPiece
      ? nextEffects.phantomClones.find((c) => c.square === sq && c.color === opp && c.isPvp)
      : undefined;
    const targetType =
      targetPiece && targetPiece.color === opp && targetPiece.type !== 'k'
        ? targetPiece.type
        : targetClone?.piece;

    if (targetType) {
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
          ar: `❄️ ${casterLabel.ar} جمّد ${PIECE_NAMES[targetType].ar} على ${sq} لمدة دورين!`,
          en: `❄️ ${casterLabel.en} froze ${PIECE_NAMES[targetType].en} on ${sq} for 2 turns!`,
        },
      };
    }
  }

  // 3. SHADOW: Plant Targeted Mirage Decoys (100% indistinguishable to opponent, per-square piece choice, movable!)
  if (powerId === 'shadow' && targetSquares.length > 0) {
    const planted: Square[] = [];
    targetSquares.slice(0, 2).forEach((sq, idx) => {
      const pieceType = miragePieces?.[idx] ?? miragePiece;
      const rank = parseInt(sq[1], 10);
      if (!chess.get(sq) && !(pieceType === 'p' && (rank === 1 || rank === 8))) {
        nextEffects.phantomClones = nextEffects.phantomClones.filter((c) => c.square !== sq);
        nextEffects.phantomClones.push({
          square: sq,
          piece: pieceType,
          color: caster,
          shimmerOpacity: 1,
          isPvp: true,
        });
        planted.push(sq);
      }
    });
    nextEffects.lastBurst = {
      id: now,
      kind: 'shadow_mirage',
      squares: planted,
      timestamp: now,
      ownerColor: caster,
    };
    return {
      effects: nextEffects,
      logText: {
        ar: `🔮 ${casterLabel.ar} زرع ${planted.length} نسخ سراب على الرقعة!`,
        en: `🔮 ${casterLabel.en} planted ${planted.length} shadow mirage decoys!`,
      },
    };
  }

  // 4. VOLCANO: Targeted Molten Wall (3 squares for 10s blocking opponent — traps King + Check = Lava Checkmate!)
  if (powerId === 'volcano' && targetSquares.length > 0) {
    const durationMs = 10000;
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
        ar: `🌋 ${casterLabel.ar} أشعل الحمم على (${ignited.join(', ')}) لمدة 10 ثواني!`,
        en: `🌋 ${casterLabel.en} ignited lava on (${ignited.join(', ')}) for 10s!`,
      },
    };
  }

  // 5. DESERT: Sandstorm Veil (hides caster's half of the board for 30s from opponent!)
  if (powerId === 'desert') {
    const durationMs = 30000;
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
        ar: `🌪️ ${casterLabel.ar} أطلق عاصفة رملية تغطي نصفه لمدة 30 ثانية!`,
        en: `🌪️ ${casterLabel.en} unleashed a 30s Sandstorm over their half!`,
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

  // 8. TRAP: Hidden Stasis Traps (up to 4 invisible traps on empty squares — freeze 2 turns & steal 8s on trigger!)
  if (powerId === 'trap' && targetSquares.length > 0) {
    const planted: Square[] = [];
    for (const sq of targetSquares.slice(0, 4)) {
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
        ar: `🎯 ${casterLabel.ar} زرع ${planted.length} فخاخ مخفية على الرقعة — احذر أين تتحرك!`,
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
