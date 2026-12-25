import React from 'react';
import { Clock, Users } from 'lucide-react';
import type { Language } from '../types/game';
import { t } from '../data/i18n';

interface Props {
  timeControlSec: number;
  lang: Language;
  onSelectTimeControl: (sec: number) => void;
  onStart2P: () => void;
}

const TIME_OPTIONS = [
  { sec: 300, label: { ar: '5 د', en: '5 min' } },
  { sec: 600, label: { ar: '10 د', en: '10 min' } },
  { sec: 900, label: { ar: '15 د', en: '15 min' } },
];

export const Local2PPanel: React.FC<Props> = ({
  timeControlSec,
  lang,
  onSelectTimeControl,
  onStart2P,
}) => {
  return (
    <div className="side-panel">
      <div className="local2p-header">
        <div className="local2p-icon">
          <Users size={26} />
        </div>
        <div>
          <h2 className="boss-showcase-name">{t('local2pTitle', lang)}</h2>
          <p className="boss-showcase-title">{t('arenaHazardNone', lang)}</p>
        </div>
      </div>

      <p className="boss-cheat-desc">{t('local2pDesc', lang)}</p>

      <div className="panel-section compact-row">
        <div className="section-label inline-label">
          <Clock size={14} />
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

      <button type="button" className="cta-play-btn" onClick={onStart2P}>
        <Users size={20} />
        <span>{t('start2pMatch', lang)}</span>
      </button>
    </div>
  );
};
