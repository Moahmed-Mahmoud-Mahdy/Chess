import React from 'react';
import { Clock, Crown, Shield, Sparkles, Star, Swords } from 'lucide-react';
import type {
  BossId,
  Difficulty,
  Language,
  ProgressMap,
  ShieldMode,
} from '../types/game';
import { BOSSES, BOSS_ORDER, DIFFICULTY_META } from '../data/bosses';
import { t } from '../data/i18n';
import { BossAvatar } from './BossAvatar';

interface Props {
  selectedBoss: BossId;
  difficulty: Difficulty;
  shieldMode: ShieldMode;
  timeControlSec: number;
  progress: ProgressMap;
  lang: Language;
  onSelectBoss: (id: BossId) => void;
  onSelectDifficulty: (d: Difficulty) => void;
  onSelectShieldMode: (m: ShieldMode) => void;
  onSelectTimeControl: (sec: number) => void;
  onStartMatch: () => void;
}

const DIFFICULTIES: Difficulty[] = ['easy', 'medium', 'hard', 'nightmare'];
const TIME_OPTIONS = [
  { sec: 300, label: { ar: '5 د', en: '5m' } },
  { sec: 600, label: { ar: '10 د', en: '10m' } },
  { sec: 900, label: { ar: '15 د', en: '15m' } },
];

export const BossSetupPanel: React.FC<Props> = ({
  selectedBoss,
  difficulty,
  shieldMode,
  timeControlSec,
  progress,
  lang,
  onSelectBoss,
  onSelectDifficulty,
  onSelectShieldMode,
  onSelectTimeControl,
  onStartMatch,
}) => {
  const boss = BOSSES[selectedBoss];
  const diffCfg = boss.difficulties[difficulty];

  return (
    <div className="side-panel boss-setup-panel">
      {/* Cinematic Chess.com-style Boss Hero Banner */}
      <div
        className="boss-hero-banner"
        style={
          {
            '--boss-accent': boss.accentColor,
            '--boss-soft': boss.accentSoft,
          } as React.CSSProperties
        }
      >
        <div className="boss-hero-avatar-wrap">
          <BossAvatar bossId={selectedBoss} size={74} mood="cheating" rounded={12} />
          <span className="hero-elo-tag" dir="ltr">
            {diffCfg.elo}
          </span>
        </div>

        <div className="boss-hero-meta">
          <div className="boss-hero-head">
            <h2 className="boss-showcase-name">{boss.name[lang]}</h2>
            <span className="hero-elem-badge">{boss.element[lang]}</span>
          </div>
          <p className="boss-showcase-title">{boss.title[lang]}</p>
          <div className="boss-cheat-pill" style={{ background: boss.accentSoft, color: boss.accentColor }}>
            <Sparkles size={12} />
            <span>{boss.cheatName[lang]}</span>
          </div>
        </div>
      </div>

      {/* Crisp Chess.com-style Opening Taunt Bubble */}
      <div className="setup-taunt-box">
        <span className="setup-cheat-summary">{boss.cheatShort[lang]}</span>
      </div>

      {/* 3x2 Illustrated Boss Portrait Selector (Chess.com Bot Grid) */}
      <div className="panel-section">
        <div className="section-label">{t('chooseBoss', lang)}</div>
        <div className="boss-avatar-grid">
          {BOSS_ORDER.map((id) => {
            const b = BOSSES[id];
            const isSelected = id === selectedBoss;
            const bossProg = progress[id];
            const pureCount = bossProg
              ? Object.values(bossProg).filter((v) => v?.pureCleared).length
              : 0;
            const anyCount = bossProg
              ? Object.values(bossProg).filter((v) => v?.pureCleared || v?.shieldCleared).length
              : 0;

            return (
              <button
                key={id}
                type="button"
                className={`boss-tile ${isSelected ? 'is-selected' : ''}`}
                style={{ '--boss-accent': b.accentColor } as React.CSSProperties}
                onClick={() => onSelectBoss(id)}
                title={`${b.name[lang]} — ${b.cheatName[lang]}`}
              >
                <BossAvatar bossId={id} size="100%" mood={isSelected ? 'cheating' : 'neutral'} rounded={8} />
                <div className="boss-tile-scrim">
                  <span className="boss-tile-name">{b.name[lang]}</span>
                </div>
                {anyCount > 0 && (
                  <span className="boss-tile-crown" dir="ltr">
                    {pureCount > 0 ? <Crown size={11} color="#f5c443" /> : <Star size={11} color="#cfd6de" />}
                    {anyCount}
                  </span>
                )}
              </button>
            );
          })}
        </div>
      </div>

      {/* Difficulty Tier Selector */}
      <div className="panel-section">
        <div className="section-label">{t('chooseDifficulty', lang)}</div>
        <div className="difficulty-row">
          {DIFFICULTIES.map((d) => {
            const meta = DIFFICULTY_META[d];
            const rec = progress[selectedBoss]?.[d];
            const active = difficulty === d;
            return (
              <button
                key={d}
                type="button"
                className={`diff-btn ${active ? 'is-active' : ''}`}
                style={
                  active
                    ? { borderColor: meta.color, backgroundColor: `${meta.color}24`, color: '#fff' }
                    : undefined
                }
                onClick={() => onSelectDifficulty(d)}
              >
                <span className="diff-btn-label">{meta.label[lang]}</span>
                <span className="diff-btn-elo" dir="ltr">
                  {boss.difficulties[d].elo}
                </span>
                {rec?.pureCleared && <Crown size={10} className="diff-win-icon" color="#f5c443" />}
                {!rec?.pureCleared && rec?.shieldCleared && (
                  <Star size={10} className="diff-win-icon" color="#b7c2cc" />
                )}
              </button>
            );
          })}
        </div>
        <div className="diff-summary-line" style={{ borderInlineStartColor: boss.accentColor }}>
          {diffCfg.summary[lang]}
        </div>
      </div>

      {/* Fairness Mode: Pure vs Anti-Cheat Shield */}
      <div className="panel-section">
        <div className="shield-mode-grid">
          <button
            type="button"
            className={`mode-card ${shieldMode === 'pure' ? 'is-active' : ''}`}
            onClick={() => onSelectShieldMode('pure')}
          >
            <div className="mode-card-head">
              <Crown size={15} color="#f5c443" />
              <span>{t('pureChallenge', lang)}</span>
            </div>
            <span className="mode-card-sub">{t('pureDesc', lang)}</span>
          </button>

          <button
            type="button"
            className={`mode-card ${shieldMode === 'shield' ? 'is-active' : ''}`}
            onClick={() => onSelectShieldMode('shield')}
          >
            <div className="mode-card-head">
              <Shield size={15} color="#81b64c" />
              <span>{t('shieldMode', lang)}</span>
            </div>
            <span className="mode-card-sub">{t('shieldDesc', lang)}</span>
          </button>
        </div>
      </div>

      {/* Compact Time Control Row */}
      <div className="panel-section compact-row">
        <div className="section-label inline-label">
          <Clock size={13} />
          <span>{t('timeControl', lang)}</span>
        </div>
        <div className="time-pill-group">
          {TIME_OPTIONS.map((opt) => (
            <button
              key={opt.sec}
              type="button"
              className={`time-pill ${timeControlSec === opt.sec ? 'is-active' : ''}`}
              onClick={() => onSelectTimeControl(opt.sec)}
            >
              {opt.label[lang]}
            </button>
          ))}
        </div>
      </div>

      {/* Chess.com Iconic Green Play CTA */}
      <button type="button" className="cta-play-btn" onClick={onStartMatch}>
        <Swords size={19} />
        <span>{t('startMatch', lang)}</span>
      </button>
    </div>
  );
};
