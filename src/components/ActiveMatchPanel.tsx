import React, { useEffect, useRef, useState } from 'react';
import type { Color, PieceSymbol } from 'chess.js';
import {
  AlertTriangle,
  ArrowUpDown,
  Flag,
  LogOut,
  RotateCcw,
  Shield,
  SlidersHorizontal,
  Sparkles,
  Undo2,
  Wifi,
} from 'lucide-react';
import type {
  ActiveCheatEffects,
  BossId,
  CheatLogEntry,
  Difficulty,
  GameMode,
  Language,
  LocalizedText,
  MoveRecord,
  OnlineRulesMode,
  PowerTargetingState,
  PvpPowerId,
  ShieldMode,
  TelegraphState,
} from '../types/game';
import { BOSSES } from '../data/bosses';
import { t } from '../data/i18n';
import { BossAvatar } from './BossAvatar';
import { ChessPieceSvg } from './ChessPieceSvg';
import { PvpPowerBar } from './PvpPowerBar';

interface Props {
  mode: GameMode;
  bossId: BossId;
  difficulty: Difficulty;
  shieldMode: ShieldMode;
  shieldsLeft: number;
  bossMood: 'neutral' | 'cheating' | 'angry' | 'winning';
  bossMessage: LocalizedText;
  cheatCooldownSec: number;
  cheatMaxCooldownSec: number;
  telegraph: TelegraphState | null;
  effects: ActiveCheatEffects;
  now: number;
  moves: MoveRecord[];
  cheatLogs: CheatLogEntry[];
  turn: 'w' | 'b';
  isBossThinking: boolean;
  isGameOver: boolean;
  lang: Language;
  canUseShield: boolean;
  onDeployShield: () => void;
  onFlipBoard: () => void;
  onResign: () => void;
  onNewGame: () => void;
  onChangeBoss: () => void;
  onUndo2P?: () => void;
  // Online PvP Match Props
  onlineRoomId?: string;
  onlineRulesMode?: OnlineRulesMode;
  myOnlineColor?: Color;
  onlineOpponentName?: string;
  myPvpPowers?: PvpPowerId[];
  myPowerCharges?: Partial<Record<PvpPowerId, number>>;
  usedPowerThisTurn?: boolean;
  canOnlineRewind?: boolean;
  powerTargeting?: PowerTargetingState | null;
  onStartPvpPower?: (powerId: PvpPowerId) => void;
  onSelectMiragePiece?: (piece: PieceSymbol) => void;
  onConfirmMultiTarget?: () => void;
  onCancelTargeting?: () => void;
  onBackToOnlineLobby?: () => void;
  onLeaveOnlineRoom?: () => void;
}

const SAN_PIECE_MAP: Record<string, PieceSymbol> = {
  K: 'k',
  Q: 'q',
  R: 'r',
  B: 'b',
  N: 'n',
};

const MoveFigurine: React.FC<{ san: string; color: Color; isLatest: boolean }> = ({
  san,
  color,
  isLatest,
}) => {
  const firstChar = san[0];
  const pieceType = SAN_PIECE_MAP[firstChar];
  const rest = pieceType ? san.slice(1) : san;

  return (
    <span className={`move-san-chip ${isLatest ? 'is-latest' : ''}`}>
      {pieceType && (
        <ChessPieceSvg
          type={pieceType}
          color={color}
          className="move-figurine-svg"
        />
      )}
      <span>{rest}</span>
    </span>
  );
};

export const ActiveMatchPanel: React.FC<Props> = ({
  mode,
  bossId,
  shieldMode,
  shieldsLeft,
  bossMood,
  bossMessage,
  cheatCooldownSec,
  cheatMaxCooldownSec,
  telegraph,
  effects,
  now,
  moves,
  cheatLogs,
  turn,
  isBossThinking,
  isGameOver,
  lang,
  canUseShield,
  onDeployShield,
  onFlipBoard,
  onResign,
  onNewGame,
  onChangeBoss,
  onUndo2P,
  onlineRoomId,
  onlineRulesMode,
  myOnlineColor = 'w',
  onlineOpponentName,
  myPvpPowers = [],
  myPowerCharges = {},
  usedPowerThisTurn = false,
  canOnlineRewind = false,
  powerTargeting = null,
  onStartPvpPower,
  onSelectMiragePiece,
  onConfirmMultiTarget,
  onCancelTargeting,
  onBackToOnlineLobby,
  onLeaveOnlineRoom,
}) => {
  const [activeTab, setActiveTab] = useState<'moves' | 'cheats'>('moves');
  const moveListRef = useRef<HTMLDivElement | null>(null);
  const boss = BOSSES[bossId];

  useEffect(() => {
    if (moveListRef.current) {
      moveListRef.current.scrollTop = moveListRef.current.scrollHeight;
    }
  }, [moves.length, cheatLogs.length, activeTab]);

  // Group moves into Chess.com-style pairs (1. e4 e5)
  const movePairs: Array<{ num: number; white?: MoveRecord; black?: MoveRecord }> = [];
  for (const m of moves) {
    if (m.color === 'w') {
      movePairs.push({ num: m.moveNumber, white: m });
    } else {
      const last = movePairs[movePairs.length - 1];
      if (last && !last.black) {
        last.black = m;
      } else {
        movePairs.push({ num: m.moveNumber, black: m });
      }
    }
  }

  const latestPly = moves.length > 0 ? moves[moves.length - 1].ply : -1;

  const sandstormLeft =
    effects.sandstormUntil && now < effects.sandstormUntil
      ? Math.ceil((effects.sandstormUntil - now) / 1000)
      : 0;
  const activeLavaCount = effects.lavaTiles.filter((l) => l.expiresAt > now).length;
  const progressPct =
    cheatMaxCooldownSec > 0
      ? Math.min(100, Math.max(0, ((cheatMaxCooldownSec - cheatCooldownSec) / cheatMaxCooldownSec) * 100))
      : 0;

  return (
    <div className="side-panel active-match-panel">
      {/* Boss Portrait + Iconic Chess.com White Bot Speech Bubble */}
      {mode === 'boss' && (
        <div className="boss-chat-box">
          <BossAvatar bossId={bossId} size={58} mood={bossMood} rounded={11} />
          <div className="speech-bubble chesscom-bubble">
            <div className="speech-author" style={{ color: '#2b2824' }}>
              <span>{boss.name[lang]}</span>
              {isBossThinking && <span className="thinking-dots">•••</span>}
            </div>
            <p className="speech-text">{bossMessage[lang]}</p>
          </div>
        </div>
      )}

      {/* Online Room Strip */}
      {mode === 'online' && onlineRoomId && (
        <div className="online-room-strip">
          <div className="room-strip-left">
            <Wifi size={14} color="#81b64c" />
            <span className="room-strip-id" dir="ltr">
              {onlineRoomId}
            </span>
            <span className="online-mode-tag">
              {onlineRulesMode === 'powers' ? t('powersMode', lang) : t('classicMode', lang)}
            </span>
          </div>
          {onLeaveOnlineRoom && (
            <button type="button" className="leave-mini-btn" onClick={onLeaveOnlineRoom}>
              <LogOut size={13} />
              <span>{t('leaveRoom', lang)}</span>
            </button>
          )}
        </div>
      )}

      {/* Turn Status Banner */}
      <div className="turn-status-strip">
        <span className={`turn-dot ${turn === 'w' ? 'dot-white' : 'dot-black'}`} />
        <span className="turn-label">
          {mode === 'boss'
            ? turn === 'w'
              ? t('yourTurn', lang)
              : t('bossThinking', lang)
            : mode === 'online'
            ? turn === myOnlineColor
              ? t('yourTurn', lang)
              : `${onlineOpponentName ?? ''}...`
            : turn === 'w'
            ? t('whiteTurn', lang)
            : t('blackTurn', lang)}
        </span>
      </div>

      {/* Online PvP Powers Dock & Targeting Banner */}
      {mode === 'online' &&
        onlineRulesMode === 'powers' &&
        onStartPvpPower &&
        onSelectMiragePiece &&
        onConfirmMultiTarget &&
        onCancelTargeting && (
          <PvpPowerBar
            myPowers={myPvpPowers}
            charges={myPowerCharges}
            myColor={myOnlineColor}
            isMyTurn={turn === myOnlineColor && !isGameOver}
            usedPowerThisTurn={usedPowerThisTurn}
            canRewind={canOnlineRewind}
            targeting={powerTargeting}
            lang={lang}
            onStartPower={onStartPvpPower}
            onSelectMiragePiece={onSelectMiragePiece}
            onConfirmMultiTarget={onConfirmMultiTarget}
            onCancelTargeting={onCancelTargeting}
          />
        )}

      {/* Boss Cheat Telemetry Card */}
      {mode === 'boss' && (
        <div
          className={`cheat-telemetry-card ${telegraph ? 'is-telegraph' : ''}`}
          style={{ '--boss-accent': boss.accentColor } as React.CSSProperties}
        >
          <div className="telemetry-head">
            <div className="telemetry-title">
              {telegraph ? (
                <AlertTriangle size={15} color="#ff5d52" />
              ) : (
                <Sparkles size={14} color={boss.accentColor} />
              )}
              <span>
                {telegraph ? t('cheatIncoming', lang) : boss.cheatName[lang]}
              </span>
            </div>
            <span className="telemetry-timer" dir="ltr">
              {telegraph
                ? `${Math.max(0, telegraph.secondsLeft).toFixed(1)}s`
                : `${Math.max(0, Math.ceil(cheatCooldownSec))}s`}
            </span>
          </div>

          {telegraph ? (
            <div className="telegraph-desc">{telegraph.label[lang]}</div>
          ) : (
            <div className="telemetry-bar">
              <div
                className="telemetry-bar-fill"
                style={{ width: `${progressPct}%`, backgroundColor: boss.accentColor }}
              />
            </div>
          )}

          {/* Active Persistent Hazard Chips */}
          {(sandstormLeft > 0 ||
            effects.frozenPieces.length > 0 ||
            activeLavaCount > 0 ||
            effects.phantomClones.length > 0 ||
            effects.doubleTurnPending) && (
            <div className="active-hazards-row">
              {sandstormLeft > 0 && (
                <span className="hazard-chip chip-sand" dir="ltr">
                  {t('sandstormStatus', lang)} · {sandstormLeft}
                  {t('secShort', lang)}
                </span>
              )}
              {effects.frozenPieces.length > 0 && (
                <span className="hazard-chip chip-ice">
                  {t('frozenStatus', lang)}: {effects.frozenPieces.length}
                </span>
              )}
              {activeLavaCount > 0 && (
                <span className="hazard-chip chip-lava">
                  {t('lavaStatus', lang)}: {activeLavaCount}
                </span>
              )}
              {effects.phantomClones.length > 0 && (
                <span className="hazard-chip chip-shadow">
                  {t('mirageStatus', lang)}: {effects.phantomClones.length}
                </span>
              )}
              {effects.doubleTurnPending && (
                <span className="hazard-chip chip-time">{t('doubleTurnStatus', lang)}</span>
              )}
            </div>
          )}

          {/* Anti-Cheat Shield Deploy Button */}
          {shieldMode === 'shield' && (
            <button
              type="button"
              className={`shield-deploy-btn ${canUseShield ? 'is-ready' : ''}`}
              disabled={!canUseShield || isGameOver}
              onClick={onDeployShield}
            >
              <Shield size={16} />
              <span className="shield-btn-text">
                {canUseShield ? t('activateShield', lang) : t('shieldStandby', lang)}
              </span>
              <span className="shield-count-badge" dir="ltr">
                {shieldsLeft}
              </span>
            </button>
          )}
        </div>
      )}

      {/* Move History / Cheat or Power Log Tabs */}
      <div className="history-tabs">
        <button
          type="button"
          className={`history-tab-btn ${activeTab === 'moves' ? 'is-active' : ''}`}
          onClick={() => setActiveTab('moves')}
        >
          {t('movesTab', lang)} ({moves.length})
        </button>
        {(mode === 'boss' || (mode === 'online' && onlineRulesMode === 'powers')) && (
          <button
            type="button"
            className={`history-tab-btn ${activeTab === 'cheats' ? 'is-active' : ''}`}
            onClick={() => setActiveTab('cheats')}
          >
            {mode === 'online' ? t('powersLogTab', lang) : t('cheatsTab', lang)} ({cheatLogs.length})
          </button>
        )}
      </div>

      {/* Scrollable Log Body */}
      <div className="history-scroll" ref={moveListRef}>
        {activeTab === 'moves' ? (
          movePairs.length === 0 ? (
            <div className="history-empty">{t('noMovesYet', lang)}</div>
          ) : (
            <div className="move-table" dir="ltr">
              {movePairs.map((row) => (
                <div key={row.num} className="move-row">
                  <span className="move-num">{row.num}.</span>
                  <span className="move-san">
                    {row.white ? (
                      <MoveFigurine
                        san={row.white.san}
                        color="w"
                        isLatest={row.white.ply === latestPly}
                      />
                    ) : (
                      '…'
                    )}
                  </span>
                  <span className="move-san">
                    {row.black ? (
                      <MoveFigurine
                        san={row.black.san}
                        color="b"
                        isLatest={row.black.ply === latestPly}
                      />
                    ) : (
                      ''
                    )}
                  </span>
                </div>
              ))}
            </div>
          )
        ) : cheatLogs.length === 0 ? (
          <div className="history-empty">
            {mode === 'online' ? t('noPowersCastYet', lang) : t('noCheatsYet', lang)}
          </div>
        ) : (
          <div className="cheat-log-list">
            {cheatLogs.map((entry, idx) => (
              <div
                key={entry.id}
                className="cheat-log-item"
                style={{ borderInlineStartColor: entry.accentColor }}
              >
                <span className="cheat-log-move" dir="ltr">
                  #{idx + 1}
                </span>
                <span className="cheat-log-text">{entry.text[lang]}</span>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Footer Match Controls */}
      <div className="match-controls">
        <button type="button" className="ctrl-btn" onClick={onFlipBoard} title={t('flipBoard', lang)}>
          <ArrowUpDown size={15} />
          <span>{t('flipBoard', lang)}</span>
        </button>

        {mode === 'local2p' && onUndo2P && (
          <button
            type="button"
            className="ctrl-btn"
            onClick={onUndo2P}
            disabled={moves.length === 0 || isGameOver}
          >
            <Undo2 size={15} />
            <span>{t('undoMove', lang)}</span>
          </button>
        )}

        {mode !== 'online' && (
          <button type="button" className="ctrl-btn" onClick={onNewGame}>
            <RotateCcw size={15} />
            <span>{t('newGame', lang)}</span>
          </button>
        )}

        {mode === 'online' && onBackToOnlineLobby && (
          <button type="button" className="ctrl-btn" onClick={onBackToOnlineLobby}>
            <SlidersHorizontal size={15} />
            <span>{t('backToRoomLobby', lang)}</span>
          </button>
        )}

        {mode === 'boss' && (
          <button type="button" className="ctrl-btn" onClick={onChangeBoss}>
            <SlidersHorizontal size={15} />
            <span>{t('changeBoss', lang)}</span>
          </button>
        )}

        {!isGameOver && (
          <button type="button" className="ctrl-btn ctrl-danger" onClick={onResign}>
            <Flag size={15} />
            <span>{t('resign', lang)}</span>
          </button>
        )}
      </div>
    </div>
  );
};
