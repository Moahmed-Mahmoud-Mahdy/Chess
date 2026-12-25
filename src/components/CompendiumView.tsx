import React from 'react';
import { Crown, Star, Swords } from 'lucide-react';
import type { BossId, Difficulty, Language, ProgressMap } from '../types/game';
import { BOSSES, BOSS_ORDER, DIFFICULTY_META } from '../data/bosses';
import { t } from '../data/i18n';
import { BossAvatar } from './BossAvatar';

interface Props {
  progress: ProgressMap;
  lang: Language;
  onChallengeBoss: (bossId: BossId, difficulty: Difficulty) => void;
}

const DIFFS: Difficulty[] = ['easy', 'medium', 'hard', 'nightmare'];

export const CompendiumView: React.FC<Props> = ({ progress, lang, onChallengeBoss }) => {
  return (
    <div className="compendium-wrap">
      <div className="compendium-head">
        <div>
          <h1 className="compendium-title">{t('compendiumTitle', lang)}</h1>
          <p className="compendium-sub">{t('compendiumDesc', lang)}</p>
        </div>
        <div className="compendium-legend">
          <span className="legend-pill">
            <Crown size={14} color="#f5c443" />
            {t('pureCrownLegend', lang)}
          </span>
          <span className="legend-pill">
            <Star size={14} color="#b7c2cc" />
            {t('shieldStarLegend', lang)}
          </span>
        </div>
      </div>

      <div className="compendium-grid">
        {BOSS_ORDER.map((id) => {
          const boss = BOSSES[id];
          const rec = progress[id] ?? {};
          return (
            <div
              key={id}
              className="compendium-card"
              style={{ '--boss-accent': boss.accentColor } as React.CSSProperties}
            >
              <div className="compendium-card-top">
                <BossAvatar bossId={id} size={56} mood="neutral" />
                <div className="compendium-meta">
                  <div className="compendium-name-row">
                    <h3>{boss.name[lang]}</h3>
                    <span
                      className="elem-tag"
                      style={{ background: boss.accentSoft, color: boss.accentColor }}
                    >
                      {boss.element[lang]}
                    </span>
                  </div>
                  <p className="compendium-cheat">{boss.cheatShort[lang]}</p>
                </div>
              </div>

              <div className="compendium-tiers">
                {DIFFS.map((d) => {
                  const tierRec = rec[d];
                  const meta = DIFFICULTY_META[d];
                  return (
                    <button
                      key={d}
                      type="button"
                      className={`tier-badge-btn ${
                        tierRec?.pureCleared
                          ? 'is-pure'
                          : tierRec?.shieldCleared
                          ? 'is-shield'
                          : ''
                      }`}
                      onClick={() => onChallengeBoss(id, d)}
                    >
                      <span className="tier-badge-name" style={{ color: meta.color }}>
                        {meta.label[lang]}
                      </span>
                      <span className="tier-badge-elo" dir="ltr">
                        {boss.difficulties[d].elo}
                      </span>
                      <span className="tier-badge-status">
                        {tierRec?.pureCleared ? (
                          <Crown size={15} color="#f5c443" />
                        ) : tierRec?.shieldCleared ? (
                          <Star size={15} color="#b7c2cc" />
                        ) : (
                          <Swords size={13} opacity={0.5} />
                        )}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};
