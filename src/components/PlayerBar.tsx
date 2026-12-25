import React from 'react';
import type { Color, PieceSymbol } from 'chess.js';
import type { BossId, Difficulty, Language } from '../types/game';
import { BOSSES, DIFFICULTY_META } from '../data/bosses';
import { BossAvatar } from './BossAvatar';
import { ChessPieceSvg } from './ChessPieceSvg';
import { Shield, User } from 'lucide-react';

interface Props {
  isBoss: boolean;
  bossId?: BossId;
  bossMood?: 'neutral' | 'cheating' | 'angry' | 'winning';
  difficulty?: Difficulty;
  playerName: string;
  elo?: number;
  capturedPieces: PieceSymbol[];
  capturedColor: Color; // color of the pieces shown as captured
  materialAdvantage: number; // positive if this player is ahead
  clockSec: number;
  isActiveTurn: boolean;
  cheatProgress?: number; // 0..1 for boss cheat bar
  cheatTelegraphing?: boolean;
  isThinking?: boolean;
  shieldsLeft?: number;
  lang: Language;
}

export function formatClock(totalSec: number): string {
  const clamped = Math.max(0, Math.ceil(totalSec));
  const mins = Math.floor(clamped / 60);
  const secs = clamped % 60;
  return `${mins}:${secs.toString().padStart(2, '0')}`;
}

export const PlayerBar: React.FC<Props> = ({
  isBoss,
  bossId,
  bossMood = 'neutral',
  difficulty,
  playerName,
  elo,
  capturedPieces,
  capturedColor,
  materialAdvantage,
  clockSec,
  isActiveTurn,
  cheatProgress,
  cheatTelegraphing,
  isThinking,
  shieldsLeft,
  lang,
}) => {
  const boss = bossId ? BOSSES[bossId] : null;
  const diffMeta = difficulty ? DIFFICULTY_META[difficulty] : null;
  const isLowTime = clockSec <= 30 && clockSec > 0;

  return (
    <div
      className={`player-bar ${isActiveTurn ? 'is-active' : ''} ${
        cheatTelegraphing ? 'is-telegraphing' : ''
      }`}
      style={
        boss
          ? ({ '--boss-accent': boss.accentColor } as React.CSSProperties)
          : undefined
      }
    >
      <div className="player-bar-main">
        <div className="player-identity">
          {isBoss && bossId ? (
            <BossAvatar bossId={bossId} size={42} mood={bossMood} />
          ) : (
            <div className="human-avatar">
              <User size={22} />
            </div>
          )}

          <div className="player-meta">
            <div className="player-name-row">
              <span className="player-name">{playerName}</span>
              {elo !== undefined && (
                <span className="elo-pill" dir="ltr">
                  ({elo})
                </span>
              )}
              {diffMeta && (
                <span
                  className="diff-chip"
                  style={{
                    backgroundColor: `${diffMeta.color}22`,
                    color: diffMeta.color,
                    borderColor: `${diffMeta.color}55`,
                  }}
                >
                  {diffMeta.label[lang]}
                </span>
              )}
              {isThinking && (
                <span className="thinking-pill">
                  <span className="thinking-wave">
                    <i />
                    <i />
                    <i />
                  </span>
                </span>
              )}
              {shieldsLeft !== undefined && shieldsLeft > 0 && (
                <span className="shield-mini-pill" dir="ltr" title="Anti-Cheat Shields">
                  <Shield size={13} />
                  {shieldsLeft}
                </span>
              )}
            </div>

            <div className="captured-row" dir="ltr">
              {capturedPieces.map((p, idx) => (
                <span key={`${p}-${idx}`} className="captured-piece-slot">
                  <ChessPieceSvg type={p} color={capturedColor} className="captured-piece-svg" />
                </span>
              ))}
              {materialAdvantage > 0 && (
                <span className="material-plus">+{materialAdvantage}</span>
              )}
            </div>
          </div>
        </div>

        <div
          className={`clock-box ${isActiveTurn ? 'clock-running' : ''} ${
            isLowTime ? 'clock-low' : ''
          }`}
          dir="ltr"
        >
          {formatClock(clockSec)}
        </div>
      </div>

      {/* Integrated Boss Cheat Charge Bar */}
      {isBoss && boss && cheatProgress !== undefined && (
        <div className="boss-bar-meter-track">
          <div
            className={`boss-bar-meter-fill ${cheatTelegraphing ? 'meter-warning' : ''}`}
            style={{
              width: `${Math.min(100, Math.max(0, cheatProgress * 100))}%`,
              backgroundColor: cheatTelegraphing ? '#ff5247' : boss.accentColor,
            }}
          />
        </div>
      )}
    </div>
  );
};
