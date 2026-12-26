import React from 'react';
import type { Color, PieceSymbol } from 'chess.js';
import { Check, Sparkles, X } from 'lucide-react';
import type {
  Language,
  PowerTargetingState,
  PvpPowerId,
} from '../types/game';
import { PVP_POWERS } from '../data/pvpPowers';
import { PIECE_NAMES } from '../engine/bossCheats';
import { t } from '../data/i18n';
import { PowerAvatar } from './PowerAvatar';
import { ChessPieceSvg } from './ChessPieceSvg';

interface Props {
  myPowers: PvpPowerId[];
  charges: Partial<Record<PvpPowerId, number>>;
  myColor: Color;
  isMyTurn: boolean;
  usedPowerThisTurn: boolean;
  canRewind: boolean;
  targeting: PowerTargetingState | null;
  lang: Language;
  compact?: boolean;
  onStartPower: (powerId: PvpPowerId) => void;
  onSelectMiragePiece: (piece: PieceSymbol) => void;
  onConfirmMultiTarget: () => void;
  onCancelTargeting: () => void;
}

const MIRAGE_OPTIONS: PieceSymbol[] = ['q', 'r', 'b', 'n', 'p'];

export const PvpPowerBar: React.FC<Props> = ({
  myPowers,
  charges,
  myColor,
  isMyTurn,
  usedPowerThisTurn,
  canRewind,
  targeting,
  lang,
  compact = false,
  onStartPower,
  onSelectMiragePiece,
  onConfirmMultiTarget,
  onCancelTargeting,
}) => {
  if (myPowers.length === 0) return null;

  // Active Manual Targeting Banner
  if (targeting) {
    const def = PVP_POWERS[targeting.powerId];
    let stepPrompt = def.targetingHint[lang];

    if (targeting.powerId === 'water') {
      stepPrompt =
        targeting.step === 'pick_source'
          ? t('targetWaterStep1', lang)
          : t('targetWaterStep2', lang);
    } else if (targeting.powerId === 'lightning') {
      stepPrompt =
        targeting.step === 'pick_source'
          ? t('targetLightningStep1', lang)
          : t('targetLightningStep2', lang);
    } else if (targeting.powerId === 'shield') {
      stepPrompt = t('targetShieldStep', lang);
    } else if (targeting.powerId === 'volcano') {
      stepPrompt = `${t('targetVolcanoStep', lang)} (${targeting.selectedSquares.length}/${targeting.maxSquares})`;
    } else if (targeting.powerId === 'shadow') {
      stepPrompt = `${t('targetShadowStep', lang)} (${targeting.selectedSquares.length}/${targeting.maxSquares})`;
    } else if (targeting.powerId === 'trap') {
      stepPrompt = `${t('targetTrapStep', lang)} (${targeting.selectedSquares.length}/${targeting.maxSquares})`;
    }

    const canConfirmEarly =
      (targeting.powerId === 'volcano' ||
        targeting.powerId === 'shadow' ||
        targeting.powerId === 'trap') &&
      targeting.selectedSquares.length > 0;

    return (
      <div
        className={`pvp-targeting-banner ${compact ? 'is-compact-tray' : ''}`}
        style={{ '--power-accent': def.accentColor } as React.CSSProperties}
      >
        <div className="targeting-top-row">
          <div className="targeting-title">
            <Sparkles size={15} color={def.accentColor} />
            <span>{def.name[lang]}</span>
          </div>
          <button type="button" className="targeting-cancel-btn" onClick={onCancelTargeting}>
            <X size={14} />
            <span>{t('cancelTarget', lang)}</span>
          </button>
        </div>

        <p className="targeting-instruction">{stepPrompt}</p>

        {/* Piece Type Picker for Plant Mirage (all 5 piece types, changeable per square!) */}
        {targeting.powerId === 'shadow' && (
          <div className="mirage-piece-picker">
            <span className="mirage-picker-lbl">{t('chooseMiragePiece', lang)}:</span>
            <div className="mirage-piece-btns">
              {MIRAGE_OPTIONS.map((p) => (
                <button
                  key={p}
                  type="button"
                  title={PIECE_NAMES[p][lang]}
                  className={`mirage-piece-btn ${targeting.miragePiece === p ? 'is-active' : ''}`}
                  onClick={() => onSelectMiragePiece(p)}
                >
                  <ChessPieceSvg type={p} color={myColor} className="mirage-piece-svg" />
                </button>
              ))}
            </div>
            {targeting.selectedSquares.length > 0 && (
              <div className="mirage-staged-row" dir="ltr">
                {targeting.selectedSquares.map((sq, idx) => {
                  const stagedPiece = targeting.miragePieces?.[idx] ?? targeting.miragePiece;
                  return (
                    <span key={sq} className="mirage-staged-pill">
                      #{idx + 1} {PIECE_NAMES[stagedPiece][lang]} · {sq}
                    </span>
                  );
                })}
              </div>
            )}
          </div>
        )}

        {canConfirmEarly && (
          <button type="button" className="targeting-confirm-btn" onClick={onConfirmMultiTarget}>
            <Check size={15} />
            <span>
              {t('confirmCast', lang)} ({targeting.selectedSquares.length})
            </span>
          </button>
        )}
      </div>
    );
  }

  const dockGridClass =
    myPowers.length === 1
      ? 'is-single'
      : myPowers.length === 2 || myPowers.length === 4
      ? 'cols-2'
      : 'cols-3';

  if (compact) {
    return (
      <div className="pvp-power-dock is-compact-tray">
        <div className="pvp-compact-scroll">
          {myPowers.map((pid) => {
            const def = PVP_POWERS[pid];
            const left = charges[pid] ?? 0;
            const disabled =
              !isMyTurn ||
              usedPowerThisTurn ||
              left <= 0 ||
              (pid === 'time' && !canRewind);
            return (
              <button
                key={pid}
                type="button"
                disabled={disabled}
                className="pvp-compact-pill"
                style={{ '--power-accent': def.accentColor } as React.CSSProperties}
                onClick={() => onStartPower(pid)}
                title={def.shortDesc[lang]}
              >
                <PowerAvatar
                  powerId={pid}
                  size={26}
                  mood={disabled ? 'neutral' : 'cheating'}
                  rounded={6}
                />
                <span className="pvp-compact-name">{def.name[lang]}</span>
                <span className="pvp-compact-uses" dir="ltr">
                  ×{left}
                </span>
              </button>
            );
          })}
        </div>
      </div>
    );
  }

  return (
    <div className="pvp-power-dock">
      <div className="pvp-dock-head">
        <span className="pvp-dock-title">
          <Sparkles size={13} color="#f5c443" />
          {myPowers.length === 1 ? t('yourSinglePowerDock', lang) : t('yourPowersDock', lang)}
        </span>
        <span className="pvp-dock-hint">
          {!isMyTurn
            ? t('waitYourTurnPower', lang)
            : usedPowerThisTurn
            ? t('onePowerPerTurn', lang)
            : t('clickPowerToAim', lang)}
        </span>
      </div>

      <div className={`pvp-dock-buttons ${dockGridClass}`}>
        {myPowers.map((pid) => {
          const def = PVP_POWERS[pid];
          const left = charges[pid] ?? 0;
          const disabled =
            !isMyTurn ||
            usedPowerThisTurn ||
            left <= 0 ||
            (pid === 'time' && !canRewind);
          const isSingle = myPowers.length === 1;

          return (
            <button
              key={pid}
              type="button"
              disabled={disabled}
              className={`pvp-dock-btn ${isSingle ? 'is-single' : ''}`}
              style={{ '--power-accent': def.accentColor } as React.CSSProperties}
              onClick={() => onStartPower(pid)}
              title={def.shortDesc[lang]}
            >
              <PowerAvatar
                powerId={pid}
                size={isSingle ? 38 : 30}
                mood={disabled ? 'neutral' : 'cheating'}
                rounded={7}
              />
              {isSingle ? (
                <div className="pvp-single-meta">
                  <span className="pvp-dock-name">{def.name[lang]}</span>
                  <span className="pvp-single-desc">{def.shortDesc[lang]}</span>
                </div>
              ) : (
                <span className="pvp-dock-name">{def.name[lang]}</span>
              )}
              <span className={`pvp-dock-uses ${isSingle ? 'is-single' : ''}`} dir="ltr">
                ×{left}
              </span>
            </button>
          );
        })}
      </div>
    </div>
  );
};
