import React, { useMemo, useRef, useState } from 'react';
import type { Chess, Color, Move, PieceSymbol, Square } from 'chess.js';
import type {
  ActiveCheatEffects,
  AnimatedMoveFx,
  BoardTheme,
  Language,
  TelegraphState,
} from '../types/game';
import { isSquareHiddenBySandstormForViewer } from '../engine/pvpPowerEngine';
import { ChessPieceSvg } from './ChessPieceSvg';
import { SandstormCanvas } from './SandstormCanvas';
import { t } from '../data/i18n';

const FILES = ['a', 'b', 'c', 'd', 'e', 'f', 'g', 'h'] as const;
const RANKS = ['8', '7', '6', '5', '4', '3', '2', '1'] as const;

interface PendingPromotion {
  from: Square;
  to: Square;
  color: Color;
}

interface Props {
  chess: Chess;
  fen: string;
  theme: BoardTheme;
  flipped: boolean;
  viewerColor?: Color; // perspective color for sandstorm/mirage/lava visibility (default 'w')
  canInteract: boolean;
  selectedSquare: Square | null;
  legalMovesForSelected: Move[];
  mirageLegalTargets?: Square[];
  miragePawnCaptureTargets?: Square[];
  lastMove: { from: Square; to: Square } | null;
  animatedMove: AnimatedMoveFx | null;
  effects: ActiveCheatEffects;
  telegraph: TelegraphState | null;
  now: number;
  lang: Language;
  pendingPromotion: PendingPromotion | null;
  powerTargetSquares?: Square[];
  powerSelectedSquares?: Square[];
  powerCloneableSquares?: Square[];
  powerPickedMirages?: Array<{ square: Square; piece: PieceSymbol; color: Color }>;
  powerAccentColor?: string;
  onPowerTargetClick?: (sq: Square) => void;
  onSelectSquare: (sq: Square) => void;
  onAttemptMove: (from: Square, to: Square, viaDrag?: boolean) => void;
  onChoosePromotion: (piece: PieceSymbol) => void;
  onCancelPromotion: () => void;
  onResizeByPx?: (deltaPx: number) => void;
}

export const ChessBoard: React.FC<Props> = ({
  chess,
  fen,
  theme,
  flipped,
  viewerColor = 'w',
  canInteract,
  selectedSquare,
  legalMovesForSelected,
  mirageLegalTargets,
  miragePawnCaptureTargets,
  lastMove,
  animatedMove,
  effects,
  telegraph,
  now,
  lang,
  pendingPromotion,
  powerTargetSquares,
  powerSelectedSquares,
  powerCloneableSquares,
  powerPickedMirages,
  powerAccentColor,
  onPowerTargetClick,
  onSelectSquare,
  onAttemptMove,
  onChoosePromotion,
  onCancelPromotion,
  onResizeByPx,
}) => {
  const boardRef = useRef<HTMLDivElement | null>(null);
  const resizeDragRef = useRef<{ startX: number; startY: number } | null>(null);
  const [dragState, setDragState] = useState<{
    from: Square;
    piece: PieceSymbol;
    color: Color;
    x: number;
    y: number;
    pieceSize: number;
    moved: boolean;
  } | null>(null);

  const sandstormCaster: Color = effects.sandstormCaster ?? 'b';
  const sandstormActive = Boolean(effects.sandstormUntil && now < effects.sandstormUntil);
  const sandstormBlindsViewer = sandstormActive && viewerColor !== sandstormCaster;
  const sandstormSecondsLeft = sandstormActive && effects.sandstormUntil ? (effects.sandstormUntil - now) / 1000 : 0;
  // Determine which visual half of the board the caster's sandstorm sits on:
  // Black's half is ranks 5..8 (top when not flipped, bottom when flipped);
  // White's half is ranks 1..4 (bottom when not flipped, top when flipped).
  const sandstormCoverBottom = sandstormCaster === 'b' ? flipped : !flipped;

  const powerTargetSet = useMemo(() => new Set<Square>(powerTargetSquares ?? []), [powerTargetSquares]);
  const powerCloneableSet = useMemo(
    () => new Set<Square>(powerCloneableSquares ?? []),
    [powerCloneableSquares],
  );
  const powerPickedMirageMap = useMemo(() => {
    const m = new Map<Square, { piece: PieceSymbol; color: Color }>();
    for (const pm of powerPickedMirages ?? []) {
      m.set(pm.square, { piece: pm.piece, color: pm.color });
    }
    return m;
  }, [powerPickedMirages]);
  const powerSelectedIndexMap = useMemo(() => {
    const m = new Map<Square, number>();
    (powerSelectedSquares ?? []).forEach((sq, idx) => m.set(sq, idx + 1));
    return m;
  }, [powerSelectedSquares]);
  const isPowerTargeting = Boolean(onPowerTargetClick);
  const mirageLegalSet = useMemo(() => new Set<Square>(mirageLegalTargets ?? []), [mirageLegalTargets]);
  const miragePawnCaptureSet = useMemo(
    () => new Set<Square>(miragePawnCaptureTargets ?? []),
    [miragePawnCaptureTargets],
  );

  const boardPieces = useMemo(() => {
    void fen; // dependency trigger
    const map = new Map<Square, { type: PieceSymbol; color: Color }>();
    const grid = chess.board();
    for (let r = 0; r < 8; r++) {
      for (let c = 0; c < 8; c++) {
        const cell = grid[r][c];
        if (cell) {
          map.set(cell.square, { type: cell.type, color: cell.color });
        }
      }
    }
    return map;
  }, [chess, fen]);

  const legalTargetMap = useMemo(() => {
    const map = new Map<Square, Move>();
    for (const m of legalMovesForSelected) {
      map.set(m.to, m);
    }
    return map;
  }, [legalMovesForSelected]);

  const frozenMap = useMemo(() => {
    const m = new Map<Square, number>();
    for (const f of effects.frozenPieces) m.set(f.square, f.turnsLeft);
    return m;
  }, [effects.frozenPieces]);

  const lavaMap = useMemo(() => {
    const m = new Map<Square, { sec: number; blocksViewer: boolean }>();
    for (const l of effects.lavaTiles) {
      if (l.expiresAt > now) {
        m.set(l.square, {
          sec: Math.ceil((l.expiresAt - now) / 1000),
          blocksViewer: (l.blockedColor ?? 'w') === viewerColor,
        });
      }
    }
    return m;
  }, [effects.lavaTiles, now, viewerColor]);

  const cloneMap = useMemo(() => {
    const m = new Map<Square, { piece: PieceSymbol; color: Color; opacity: number; isPvp?: boolean }>();
    for (const c of effects.phantomClones) {
      m.set(c.square, { piece: c.piece, color: c.color, opacity: c.shimmerOpacity, isPvp: c.isPvp });
    }
    return m;
  }, [effects.phantomClones]);

  const shieldedMap = useMemo(() => {
    const m = new Map<Square, Color>();
    for (const s of effects.shieldedPieces ?? []) {
      if (s.turnsLeft > 0) m.set(s.square, s.ownerColor);
    }
    return m;
  }, [effects.shieldedPieces]);

  // Hidden traps are strictly visible ONLY to the player who planted them!
  const ownTrapSet = useMemo(() => {
    const s = new Set<Square>();
    for (const tr of effects.hiddenTraps ?? []) {
      if (tr.ownerColor === viewerColor) s.add(tr.square);
    }
    return s;
  }, [effects.hiddenTraps, viewerColor]);

  const telegraphSet = useMemo(
    () => new Set<Square>(telegraph?.targetSquares ?? []),
    [telegraph],
  );

  const burstActive = Boolean(effects.lastBurst && now - effects.lastBurst.timestamp < 950);
  const burstSquareSet = useMemo(
    () => new Set<Square>(burstActive && effects.lastBurst ? effects.lastBurst.squares : []),
    [burstActive, effects.lastBurst],
  );

  const checkedKingSquare = useMemo(() => {
    void fen;
    if (!chess.inCheck()) return null;
    const turn = chess.turn();
    for (const [sq, p] of boardPieces.entries()) {
      if (p.type === 'k' && p.color === turn) return sq;
    }
    return null;
  }, [chess, fen, boardPieces]);

  const displayedRanks = flipped ? [...RANKS].reverse() : RANKS;
  const displayedFiles = flipped ? [...FILES].reverse() : FILES;

  const getVisualPos = (sq: Square): { row: number; col: number } => {
    const col = displayedFiles.indexOf(sq[0] as (typeof FILES)[number]);
    const row = displayedRanks.indexOf(sq[1] as (typeof RANKS)[number]);
    return { row, col };
  };

  const isAnimFresh = Boolean(animatedMove && now - animatedMove.id < 450);

  const getSquareFromClientPoint = (clientX: number, clientY: number): Square | null => {
    const el = boardRef.current;
    if (!el) return null;
    const rect = el.getBoundingClientRect();
    const relX = clientX - rect.left;
    const relY = clientY - rect.top;
    if (relX < 0 || relY < 0 || relX >= rect.width || relY >= rect.height) return null;
    const col = Math.min(7, Math.max(0, Math.floor((relX / rect.width) * 8)));
    const row = Math.min(7, Math.max(0, Math.floor((relY / rect.height) * 8)));
    return `${displayedFiles[col]}${displayedRanks[row]}` as Square;
  };

  const handlePointerDown = (e: React.PointerEvent, sq: Square) => {
    if (pendingPromotion) return;
    if (e.button !== 0) return;

    // Intercept clicks cleanly when aiming a PvP power!
    if (isPowerTargeting && onPowerTargetClick) {
      onPowerTargetClick(sq);
      return;
    }

    if (!canInteract) return;

    const piece = boardPieces.get(sq);
    const clone = !piece ? cloneMap.get(sq) : undefined;
    const currentTurn = chess.turn();
    const isOwnPiece = Boolean(piece && piece.color === currentTurn);
    const isOwnMovableMirage = Boolean(clone && clone.color === currentTurn && clone.isPvp);
    const isFrozen = frozenMap.has(sq);

    // If clicking a legal target for an already-selected piece (real or mirage) or diagonal pawn mirage capture, move immediately!
    if (
      selectedSquare &&
      selectedSquare !== sq &&
      (legalTargetMap.has(sq) || mirageLegalSet.has(sq) || miragePawnCaptureSet.has(sq))
    ) {
      onAttemptMove(selectedSquare, sq, false);
      return;
    }

    onSelectSquare(sq);

    const canDragOwnPiece = isOwnPiece && !isFrozen;
    const canDragOwnMirage = isOwnMovableMirage && !isFrozen && !checkedKingSquare;
    if (canDragOwnPiece || canDragOwnMirage) {
      const dragPieceType = piece ? piece.type : clone!.piece;
      const dragPieceColor = piece ? piece.color : clone!.color;
      (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
      const rect = boardRef.current?.getBoundingClientRect();
      const sqSize = rect ? rect.width / 8 : 72;
      setDragState({
        from: sq,
        piece: dragPieceType,
        color: dragPieceColor,
        x: e.clientX,
        y: e.clientY,
        pieceSize: Math.max(36, sqSize * 0.94),
        moved: false,
      });
    }
  };

  const handlePointerMove = (e: React.PointerEvent) => {
    if (!dragState) return;
    const threshold = e.pointerType === 'touch' ? 9 : 4;
    setDragState((prev) =>
      prev
        ? {
            ...prev,
            x: e.clientX,
            y: e.clientY,
            moved: prev.moved || Math.hypot(e.clientX - prev.x, e.clientY - prev.y) > threshold,
          }
        : null,
    );
  };

  const handlePointerUp = (e: React.PointerEvent) => {
    if (!dragState) return;
    const targetSq = getSquareFromClientPoint(e.clientX, e.clientY);
    const { from, moved } = dragState;
    setDragState(null);
    if (moved && targetSq && targetSq !== from) {
      onAttemptMove(from, targetSq, true);
    }
  };

  return (
    <div
      className={`chess-board-shell ${
        telegraph ? `telegraph-pulse-${telegraph.bossId}` : ''
      } ${burstActive && effects.lastBurst ? `burst-${effects.lastBurst.kind}` : ''}`}
      dir="ltr"
    >
      <div
        ref={boardRef}
        className="chess-board-grid"
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerUp}
        onPointerCancel={() => setDragState(null)}
      >
        {displayedRanks.map((rank, rIdx) =>
          displayedFiles.map((file, cIdx) => {
            const sq = `${file}${rank}` as Square;
            const isLight = (rIdx + cIdx) % 2 === 0;
            const piece = boardPieces.get(sq);
            const clone = !piece ? cloneMap.get(sq) : undefined;
            const inSand = isSquareHiddenBySandstormForViewer(sq, effects, now, viewerColor);

            // Conceal opponent pieces and move hints inside enemy sandstorm!
            const hidePieceInSand = inSand && piece?.color === sandstormCaster;
            const hideCloneInSand = inSand && Boolean(clone);
            const isSelected = selectedSquare === sq;
            const legalMove = legalTargetMap.get(sq);
            const isMirageLegal = mirageLegalSet.has(sq);
            const isMiragePawnCap = miragePawnCaptureSet.has(sq);
            const showLegalIndicator =
              Boolean(legalMove || isMirageLegal || isMiragePawnCap) && !inSand && !isPowerTargeting;

            const isLastMove =
              lastMove &&
              (lastMove.from === sq || lastMove.to === sq) &&
              !(inSand && effects.sandstormHideLastMove);

            const isCheckedKing = checkedKingSquare === sq;
            const frozenTurns = frozenMap.get(sq);
            const shieldOwner = shieldedMap.get(sq);
            const hasOwnTrap = ownTrapSet.has(sq);
            const lavaInfo = lavaMap.get(sq);
            const isTelegraphed = telegraphSet.has(sq);
            const isDanger = telegraph?.dangerSquare === sq;
            const hideSecretOwnerBurst =
              (effects.lastBurst?.kind === 'trap_plant' ||
                effects.lastBurst?.kind === 'shadow_mirage') &&
              effects.lastBurst.ownerColor !== undefined &&
              effects.lastBurst.ownerColor !== viewerColor;
            const isBurst = burstSquareSet.has(sq) && !hideSecretOwnerBurst;
            const isDraggingFrom = dragState?.from === sq && dragState.moved;
            const isValidPowerTarget = isPowerTargeting && powerTargetSet.has(sq);
            const isCloneableSource = isPowerTargeting && powerCloneableSet.has(sq);
            const stagedMirage = isPowerTargeting ? powerPickedMirageMap.get(sq) : undefined;
            const powerPickIdx = powerSelectedIndexMap.get(sq);

            let bg = isLight ? theme.light : theme.dark;
            if (isLastMove) {
              bg = isLight ? theme.highlightLight : theme.highlightDark;
            }
            if (isSelected) {
              bg = theme.selected;
            }

            const coordColor = isLight ? theme.dark : theme.light;
            const isCaptureHint = Boolean(
              isMiragePawnCap ||
                (legalMove && (legalMove.captured || (clone && legalMove.piece !== 'p'))),
            );

            return (
              <div
                key={sq}
                data-square={sq}
                className="chess-square"
                style={{ backgroundColor: bg }}
                onPointerDown={(e) => handlePointerDown(e, sq)}
              >
                {/* Rank coordinate on left edge */}
                {cIdx === 0 && (
                  <span className="coord-rank" style={{ color: coordColor }}>
                    {rank}
                  </span>
                )}
                {/* File coordinate on bottom edge */}
                {rIdx === 7 && (
                  <span className="coord-file" style={{ color: coordColor }}>
                    {file}
                  </span>
                )}

                {/* King in check crimson radial */}
                {isCheckedKing && <div className="sq-check-glow" />}

                {/* Active Molten Lava Tile */}
                {lavaInfo !== undefined && (
                  <div className={`sq-lava-tile ${lavaInfo.blocksViewer ? '' : 'is-friendly-lava'}`}>
                    <span className="lava-timer">{lavaInfo.sec}s</span>
                  </div>
                )}

                {/* Manual PvP Power Targeting Highlight */}
                {isValidPowerTarget && (
                  <div
                    className="sq-power-target"
                    style={{ '--target-accent': powerAccentColor ?? '#f5c443' } as React.CSSProperties}
                  />
                )}
                {isCloneableSource && <div className="sq-power-cloneable" />}
                {stagedMirage && (
                  <div className="piece-wrap sq-mirage-preview">
                    <ChessPieceSvg
                      type={stagedMirage.piece}
                      color={stagedMirage.color}
                      className="piece-svg"
                    />
                  </div>
                )}
                {powerPickIdx !== undefined && (
                  <div
                    className="sq-power-picked"
                    style={{ '--target-accent': powerAccentColor ?? '#f5c443' } as React.CSSProperties}
                  >
                    <span className="power-pick-num">{powerPickIdx}</span>
                  </div>
                )}

                {/* Telegraph hazard overlays */}
                {isTelegraphed && telegraph?.cheatKind === 'water_steal' && (
                  <div className="sq-telegraph-water">
                    <div className="whirlpool-ring" />
                  </div>
                )}
                {isTelegraphed && telegraph?.cheatKind === 'ice_freeze' && (
                  <div className="sq-telegraph-ice" />
                )}
                {isTelegraphed && telegraph?.cheatKind === 'volcano_lava' && (
                  <div className={`sq-telegraph-volcano ${isDanger ? 'is-danger' : ''}`}>
                    {isDanger && <span className="danger-move-tag">!</span>}
                  </div>
                )}
                {isTelegraphed && telegraph?.cheatKind === 'sandstorm' && (
                  <div className="sq-telegraph-sand" />
                )}

                {/* Burst animation */}
                {isBurst && effects.lastBurst && (
                  <div className={`sq-burst sq-burst-${effects.lastBurst.kind}`} />
                )}

                {/* Captured piece fade-out ghost */}
                {isAnimFresh &&
                  animatedMove?.captured &&
                  animatedMove.captured.square === sq &&
                  !inSand && (
                    <div
                      key={`cap-${animatedMove.id}`}
                      className="piece-wrap piece-captured-ghost"
                    >
                      <ChessPieceSvg
                        type={animatedMove.captured.piece}
                        color={animatedMove.captured.color}
                        className="piece-svg"
                      />
                    </div>
                  )}

                {/* Real Chess Piece (with smooth Chess.com glide animation) */}
                {piece && !hidePieceInSand && !isDraggingFrom && (() => {
                  let glideStyle: React.CSSProperties | undefined;
                  let glideKey = `${sq}-${piece.color}-${piece.type}`;
                  let isGliding = false;

                  if (isAnimFresh && animatedMove && !animatedMove.skipSlide) {
                    if (sq === animatedMove.to) {
                      const fromP = getVisualPos(animatedMove.from);
                      const toP = getVisualPos(animatedMove.to);
                      glideStyle = {
                        '--glide-x': `${(fromP.col - toP.col) * 100}%`,
                        '--glide-y': `${(fromP.row - toP.row) * 100}%`,
                      } as React.CSSProperties;
                      glideKey = `glide-${animatedMove.id}-${sq}`;
                      isGliding = true;
                    } else if (animatedMove.castleRook && sq === animatedMove.castleRook.to) {
                      const fromP = getVisualPos(animatedMove.castleRook.from);
                      const toP = getVisualPos(animatedMove.castleRook.to);
                      glideStyle = {
                        '--glide-x': `${(fromP.col - toP.col) * 100}%`,
                        '--glide-y': `${(fromP.row - toP.row) * 100}%`,
                      } as React.CSSProperties;
                      glideKey = `glide-rook-${animatedMove.id}-${sq}`;
                      isGliding = true;
                    }
                  }

                  return (
                    <div
                      key={glideKey}
                      className={`piece-wrap ${isGliding ? 'is-gliding' : ''} ${
                        isSelected ? 'is-selected-piece' : ''
                      }`}
                      style={glideStyle}
                    >
                      <ChessPieceSvg type={piece.type} color={piece.color} className="piece-svg" />
                    </div>
                  );
                })()}

                {/* Phantom Mirage Decoy Piece — 100% indistinguishable to enemy in PvP, with identical smooth glide! */}
                {clone && !hideCloneInSand && !isDraggingFrom && (() => {
                  const isOwner = clone.color === viewerColor;
                  const isStealthEnemyPvp = Boolean(clone.isPvp) && !isOwner;
                  let glideStyle: React.CSSProperties | undefined;
                  let glideKey = `clone-${sq}-${clone.color}-${clone.piece}`;
                  let isGliding = false;

                  if (isAnimFresh && animatedMove && !animatedMove.skipSlide) {
                    if (sq === animatedMove.to) {
                      const fromP = getVisualPos(animatedMove.from);
                      const toP = getVisualPos(animatedMove.to);
                      glideStyle = {
                        '--glide-x': `${(fromP.col - toP.col) * 100}%`,
                        '--glide-y': `${(fromP.row - toP.row) * 100}%`,
                      } as React.CSSProperties;
                      glideKey = `glide-clone-${animatedMove.id}-${sq}`;
                      isGliding = true;
                    } else if (animatedMove.castleRook && sq === animatedMove.castleRook.to) {
                      const fromP = getVisualPos(animatedMove.castleRook.from);
                      const toP = getVisualPos(animatedMove.castleRook.to);
                      glideStyle = {
                        '--glide-x': `${(fromP.col - toP.col) * 100}%`,
                        '--glide-y': `${(fromP.row - toP.row) * 100}%`,
                      } as React.CSSProperties;
                      glideKey = `glide-clone-swap-${animatedMove.id}-${sq}`;
                      isGliding = true;
                    }
                  }

                  return (
                    <div
                      key={glideKey}
                      className={`piece-wrap ${isGliding ? 'is-gliding' : ''} ${
                        isSelected ? 'is-selected-piece' : ''
                      } ${isStealthEnemyPvp ? '' : 'phantom-clone'} ${
                        isOwner ? 'is-own-mirage' : ''
                      }`}
                      style={{
                        ...glideStyle,
                        opacity: isStealthEnemyPvp ? 1 : isOwner ? 0.9 : clone.opacity,
                      }}
                    >
                      <ChessPieceSvg type={clone.piece} color={clone.color} className="piece-svg" />
                      {isOwner && <span className="mirage-owner-badge">🔮</span>}
                    </div>
                  );
                })()}

                {/* Own Hidden Stasis Trap Marker (invisible to opponent!) */}
                {hasOwnTrap && (
                  <div className="sq-own-trap-marker">
                    <span className="own-trap-icon">🎯</span>
                  </div>
                )}

                {/* Deep Freeze Ice Crystal Overlay */}
                {frozenTurns !== undefined && (
                  <div className="sq-frozen-overlay">
                    <span className="frozen-badge">❄️ {frozenTurns}</span>
                  </div>
                )}

                {/* Aegis Shield Energy Barrier Overlay (capture-proof for 1 opponent turn) */}
                {shieldOwner !== undefined && (
                  <div className="sq-shielded-overlay">
                    <span className="shielded-badge">🛡️</span>
                  </div>
                )}

                {/* Legal move dot or capture ring */}
                {showLegalIndicator && !isCaptureHint && <div className="legal-dot" />}
                {showLegalIndicator && isCaptureHint && <div className="legal-capture-ring" />}
              </div>
            );
          }),
        )}

        {/* Sandstorm 60fps Canvas Particle Layer (blinds opponent of caster) */}
        <SandstormCanvas
          active={sandstormBlindsViewer}
          rowsCovered={effects.sandstormRows}
          coverBottom={sandstormCoverBottom}
          secondsLeft={sandstormSecondsLeft}
        />

        {/* Subtle Veil Indicator for the Caster of a PvP Sandstorm */}
        {sandstormActive && !sandstormBlindsViewer && (
          <div
            className="own-sandstorm-veil"
            style={{
              top: sandstormCoverBottom ? 'auto' : 0,
              bottom: sandstormCoverBottom ? 0 : 'auto',
              height: `${(effects.sandstormRows / 8) * 100}%`,
            }}
          >
            <span className="own-sand-pill" dir="ltr">
              🌪️ HIDDEN · {Math.max(1, Math.ceil(sandstormSecondsLeft))}s
            </span>
          </div>
        )}

        {/* Time Warp Full-Board Telegraph / Burst Ring */}
        {telegraph && (telegraph.cheatKind === 'time_rewind' || telegraph.cheatKind === 'time_double') && (
          <div className="board-time-overlay">
            <div className="time-ring" />
          </div>
        )}
        {burstActive &&
          (effects.lastBurst?.kind === 'time_rewind' || effects.lastBurst?.kind === 'time_double') && (
            <div className="board-time-burst" />
          )}

        {/* Shadow Mirage Full-Board Smoke Telegraph */}
        {telegraph?.cheatKind === 'shadow_mirage' && <div className="board-shadow-overlay" />}

        {/* Anti-Cheat Shield Block Ripple */}
        {burstActive && effects.lastBurst?.kind === 'shield_block' && (
          <div className="board-shield-ripple" />
        )}

        {/* Pawn Promotion Picker Modal */}
        {pendingPromotion && (
          <div className="promo-backdrop" onClick={onCancelPromotion}>
            <div className="promo-dialog" onClick={(e) => e.stopPropagation()}>
              <div className="promo-title">{t('promoteTitle', lang)}</div>
              <div className="promo-options">
                {(['q', 'r', 'b', 'n'] as PieceSymbol[]).map((p) => (
                  <button
                    key={p}
                    type="button"
                    className="promo-btn"
                    onClick={() => onChoosePromotion(p)}
                  >
                    <ChessPieceSvg type={p} color={pendingPromotion.color} className="promo-svg" />
                  </button>
                ))}
              </div>
            </div>
          </div>
        )}
      </div>

      {/* Chess.com-style Bottom-Right Corner Drag-Resize Grip */}
      {onResizeByPx && (
        <div
          className="board-resize-handle"
          title={t('dragToResize', lang)}
          onPointerDown={(e) => {
            e.stopPropagation();
            (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
            resizeDragRef.current = { startX: e.clientX, startY: e.clientY };
          }}
          onPointerMove={(e) => {
            if (!resizeDragRef.current) return;
            e.stopPropagation();
            const dx = e.clientX - resizeDragRef.current.startX;
            const dy = e.clientY - resizeDragRef.current.startY;
            const delta = (dx + dy) * 0.65;
            if (Math.abs(delta) >= 2) {
              resizeDragRef.current = { startX: e.clientX, startY: e.clientY };
              onResizeByPx(delta);
            }
          }}
          onPointerUp={(e) => {
            e.stopPropagation();
            resizeDragRef.current = null;
          }}
          onPointerCancel={() => {
            resizeDragRef.current = null;
          }}
        />
      )}

      {/* Floating dragged piece — scaled dynamically to current board zoom */}
      {dragState && dragState.moved && (
        <div
          className="drag-piece-ghost"
          style={{
            left: dragState.x,
            top: dragState.y,
            width: dragState.pieceSize,
            height: dragState.pieceSize,
          }}
        >
          <ChessPieceSvg type={dragState.piece} color={dragState.color} className="piece-svg" />
        </div>
      )}
    </div>
  );
};
