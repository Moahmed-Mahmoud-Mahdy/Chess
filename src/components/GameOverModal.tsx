import React from 'react';
import { Crown, RotateCcw, SlidersHorizontal, Star, Trophy } from 'lucide-react';
import type {
  BossId,
  Difficulty,
  GameMode,
  GameOverState,
  Language,
  LocalizedText,
  ShieldMode,
} from '../types/game';
import { BOSSES, DIFFICULTY_META } from '../data/bosses';
import { t } from '../data/i18n';
import { BossAvatar } from './BossAvatar';

interface Props {
  gameOver: GameOverState;
  mode: GameMode;
  myOnlineColor?: 'w' | 'b';
  bossId: BossId;
  difficulty: Difficulty;
  shieldMode: ShieldMode;
  bossQuote: LocalizedText;
  movesCount: number;
  cheatsSurvived: number;
  lang: Language;
  onRematch: () => void;
  onBackToLobby: () => void;
}

export const GameOverModal: React.FC<Props> = ({
  gameOver,
  mode,
  myOnlineColor = 'w',
  bossId,
  difficulty,
  shieldMode,
  bossQuote,
  movesCount,
  cheatsSurvived,
  lang,
  onRematch,
  onBackToLobby,
}) => {
  const boss = BOSSES[bossId];
  const playerWonBoss = mode === 'boss' && gameOver.winner === 'w';
  const playerWonOnline = mode === 'online' && gameOver.winner === myOnlineColor;

  const title =
    gameOver.winner === 'draw'
      ? t('drawTitle', lang)
      : mode === 'boss'
      ? playerWonBoss
        ? t('youWin', lang)
        : t('bossWins', lang)
      : mode === 'online'
      ? playerWonOnline
        ? t('onlineYouWin', lang)
        : t('onlineFriendWins', lang)
      : gameOver.winner === 'w'
      ? t('whiteWins', lang)
      : t('blackWins', lang);

  const reasonMap: Record<GameOverState['reason'], keyof typeof import('../data/i18n').UI_TEXT> = {
    checkmate: 'reasonCheckmate',
    lava_checkmate: 'reasonLavaCheckmate',
    timeout: 'reasonTimeout',
    resign: 'reasonResign',
    stalemate: 'reasonStalemate',
    repetition: 'reasonRepetition',
    insufficient: 'reasonInsufficient',
    fifty_move: 'reasonFifty',
  };

  return (
    <div className="gameover-backdrop">
      <div className="gameover-card">
        <div className={`gameover-banner ${playerWonBoss || playerWonOnline ? 'is-win' : gameOver.winner === 'draw' ? 'is-draw' : 'is-loss'}`}>
          {mode === 'boss' ? (
            <BossAvatar
              bossId={bossId}
              size={64}
              mood={playerWonBoss ? 'angry' : 'winning'}
            />
          ) : (
            <div className="gameover-trophy">
              <Trophy size={32} />
            </div>
          )}
          <div>
            <h2 className="gameover-title">{title}</h2>
            <p className="gameover-reason">{t(reasonMap[gameOver.reason], lang)}</p>
          </div>
        </div>

        {mode === 'boss' && (
          <div className="gameover-quote">
            <span className="quote-name" style={{ color: boss.accentColor }}>
              {boss.name[lang]} ({DIFFICULTY_META[difficulty].label[lang]}):
            </span>{' '}
            “{bossQuote[lang]}”
          </div>
        )}

        {playerWonBoss && (
          <div className="gameover-reward">
            {shieldMode === 'pure' ? (
              <>
                <Crown size={18} color="#f5c443" />
                <span>{t('pureCrownLegend', lang)}</span>
              </>
            ) : (
              <>
                <Star size={18} color="#b7c2cc" />
                <span>{t('shieldStarLegend', lang)}</span>
              </>
            )}
          </div>
        )}

        <div className="gameover-stats">
          <div className="stat-box">
            <span className="stat-val" dir="ltr">
              {movesCount}
            </span>
            <span className="stat-lbl">{t('movesTab', lang)}</span>
          </div>
          {mode === 'boss' && (
            <div className="stat-box">
              <span className="stat-val" dir="ltr">
                {cheatsSurvived}
              </span>
              <span className="stat-lbl">{t('cheatsTab', lang)}</span>
            </div>
          )}
        </div>

        <div className="gameover-actions">
          <button type="button" className="cta-play-btn" onClick={onRematch}>
            <RotateCcw size={18} />
            <span>{t('rematch', lang)}</span>
          </button>
          <button type="button" className="secondary-btn" onClick={onBackToLobby}>
            <SlidersHorizontal size={17} />
            <span>{mode === 'online' ? t('backToRoomLobby', lang) : t('backToLobby', lang)}</span>
          </button>
        </div>
      </div>
    </div>
  );
};
