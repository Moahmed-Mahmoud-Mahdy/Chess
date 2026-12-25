import React, { useId } from 'react';
import type { BossId, PvpPowerId } from '../types/game';
import { BossAvatar } from './BossAvatar';

interface Props {
  powerId: PvpPowerId;
  size?: number | string;
  mood?: 'neutral' | 'cheating' | 'angry' | 'winning';
  className?: string;
  rounded?: number;
}

const BOSS_IDS = new Set<string>(['desert', 'water', 'ice', 'time', 'volcano', 'shadow']);

export const PowerAvatar: React.FC<Props> = ({
  powerId,
  size = 38,
  mood = 'neutral',
  className,
  rounded = 8,
}) => {
  const uid = useId().replace(/:/g, '');

  if (BOSS_IDS.has(powerId)) {
    return (
      <BossAvatar
        bossId={powerId as BossId}
        size={size}
        mood={mood}
        className={className}
        rounded={rounded}
      />
    );
  }

  const isActive = mood === 'cheating';
  const dimStyle: React.CSSProperties = {
    width: size,
    height: size,
    borderRadius: rounded,
    flexShrink: 0,
    overflow: 'hidden',
    position: 'relative',
  };

  return (
    <div className={`boss-avatar-frame ${isActive ? 'is-cheating' : ''} ${className ?? ''}`} style={dimStyle}>
      <svg viewBox="0 0 200 200" style={{ width: '100%', height: '100%', display: 'block' }} aria-hidden="true">
        {/* ==================== LIGHTNING SWAP ==================== */}
        {powerId === 'lightning' && (
          <g>
            <defs>
              <radialGradient id={`lt-bg-${uid}`} cx="50%" cy="45%" r="70%">
                <stop offset="0%" stopColor="#1e3a6d" />
                <stop offset="55%" stopColor="#0f1d3a" />
                <stop offset="100%" stopColor="#070d1c" />
              </radialGradient>
              <linearGradient id={`lt-bolt-${uid}`} x1="15%" y1="5%" x2="85%" y2="95%">
                <stop offset="0%" stopColor="#fff9db" />
                <stop offset="45%" stopColor="#ffd43b" />
                <stop offset="100%" stopColor="#f59f00" />
              </linearGradient>
            </defs>
            <rect width="200" height="200" fill={`url(#lt-bg-${uid})`} />
            {/* Electric storm aura rings */}
            <circle cx="100" cy="100" r="76" fill="#38bdf8" opacity="0.12" />
            <circle cx="100" cy="100" r="56" fill="none" stroke="#38bdf8" strokeWidth="3" strokeDasharray="12 8" opacity="0.55" />
            {/* Swap directional energy arcs */}
            <path d="M40 74 A66 66 0 0 1 154 64" fill="none" stroke="#7dd3fc" strokeWidth="5" strokeLinecap="round" opacity="0.85" />
            <polygon points="162,72 146,66 156,52" fill="#7dd3fc" />
            <path d="M160 126 A66 66 0 0 1 46 136" fill="none" stroke="#ffd43b" strokeWidth="5" strokeLinecap="round" opacity="0.9" />
            <polygon points="38,128 54,134 44,148" fill="#ffd43b" />
            {/* Central blazing lightning bolt */}
            <polygon
              points="114,26 62,106 96,106 82,174 140,92 104,92"
              fill={`url(#lt-bolt-${uid})`}
              stroke="#2b1b00"
              strokeWidth="6"
              strokeLinejoin="round"
            />
            <polygon points="108,42 74,98 100,98 92,150 128,96 102,96" fill="#fffbeb" opacity="0.55" />
            {/* Electric sparks */}
            <circle cx="48" cy="48" r="5" fill="#fff3bf" />
            <circle cx="158" cy="152" r="4.5" fill="#7dd3fc" />
            <circle cx="150" cy="44" r="3.5" fill="#ffd43b" />
          </g>
        )}

        {/* ==================== AEGIS SHIELD ==================== */}
        {powerId === 'shield' && (
          <g>
            <defs>
              <radialGradient id={`sh-bg-${uid}`} cx="50%" cy="42%" r="72%">
                <stop offset="0%" stopColor="#134e4a" />
                <stop offset="58%" stopColor="#0b2c2a" />
                <stop offset="100%" stopColor="#051414" />
              </radialGradient>
              <linearGradient id={`sh-metal-${uid}`} x1="15%" y1="8%" x2="85%" y2="92%">
                <stop offset="0%" stopColor="#99f6e4" />
                <stop offset="48%" stopColor="#2dd4bf" />
                <stop offset="100%" stopColor="#0f766e" />
              </linearGradient>
              <linearGradient id={`sh-gold-${uid}`} x1="0%" y1="0%" x2="100%" y2="100%">
                <stop offset="0%" stopColor="#fef08a" />
                <stop offset="55%" stopColor="#eab308" />
                <stop offset="100%" stopColor="#a16207" />
              </linearGradient>
            </defs>
            <rect width="200" height="200" fill={`url(#sh-bg-${uid})`} />
            {/* Hexagonal forcefield halo */}
            <polygon
              points="100,16 172,56 172,144 100,184 28,144 28,56"
              fill="#2dd4bf"
              opacity="0.12"
              stroke="#5eead4"
              strokeWidth="3"
              strokeOpacity="0.45"
            />
            {/* Royal Heater Shield */}
            <path
              d="M100 28 L156 50 V106 C156 144 130 166 100 176 C70 166 44 144 44 106 V50 Z"
              fill={`url(#sh-metal-${uid})`}
              stroke={`url(#sh-gold-${uid})`}
              strokeWidth="9"
              strokeLinejoin="round"
            />
            {/* Right-side metallic bevel */}
            <path
              d="M100 32 L152 52 V106 C152 140 128 161 100 171 Z"
              fill="#0a3b37"
              opacity="0.32"
            />
            {/* Inner fortress cross & glowing core */}
            <path d="M100 50 V154 M62 96 H138" stroke="#fef9c3" strokeWidth="6" strokeLinecap="round" opacity="0.45" />
            <polygon
              points="100,66 124,96 100,132 76,96"
              fill="#f0fdfa"
              stroke="#0f766e"
              strokeWidth="5"
              strokeLinejoin="round"
            />
            <polygon points="100,76 114,96 100,118 86,96" fill="#2dd4bf" />
          </g>
        )}

        {/* ==================== HIDDEN STASIS TRAP ==================== */}
        {powerId === 'trap' && (
          <g>
            <defs>
              <radialGradient id={`tr-bg-${uid}`} cx="50%" cy="50%" r="70%">
                <stop offset="0%" stopColor="#4c0d1f" />
                <stop offset="56%" stopColor="#230710" />
                <stop offset="100%" stopColor="#0d0307" />
              </radialGradient>
              <radialGradient id={`tr-core-${uid}`} cx="50%" cy="50%" r="50%">
                <stop offset="0%" stopColor="#ffe4e6" />
                <stop offset="45%" stopColor="#fb7185" />
                <stop offset="100%" stopColor="#be123c" />
              </radialGradient>
            </defs>
            <rect width="200" height="200" fill={`url(#tr-bg-${uid})`} />
            {/* Stealth reticle rings */}
            <circle cx="100" cy="100" r="74" fill="none" stroke="#f43f5e" strokeWidth="3.5" strokeDasharray="14 10" opacity="0.55" />
            <circle cx="100" cy="100" r="52" fill="#f43f5e" opacity="0.14" stroke="#fb7185" strokeWidth="4" />
            {/* Crosshair notches */}
            <path d="M100 18 V44 M100 156 V182 M18 100 H44 M156 100 H182" stroke="#fda4af" strokeWidth="6" strokeLinecap="round" />
            {/* Interlocking metallic trap teeth */}
            <polygon points="56,64 78,86 64,96 44,74" fill="#cbd5e1" stroke="#1e293b" strokeWidth="3" />
            <polygon points="144,64 122,86 136,96 156,74" fill="#cbd5e1" stroke="#1e293b" strokeWidth="3" />
            <polygon points="56,136 78,114 64,104 44,126" fill="#cbd5e1" stroke="#1e293b" strokeWidth="3" />
            <polygon points="144,136 122,114 136,104 156,126" fill="#cbd5e1" stroke="#1e293b" strokeWidth="3" />
            {/* Pulsing crimson stasis sensor core */}
            <circle cx="100" cy="100" r="24" fill={`url(#tr-core-${uid})`} stroke="#4c0519" strokeWidth="5" />
            <circle cx="100" cy="100" r="8" fill="#fff1f2" />
          </g>
        )}
      </svg>
    </div>
  );
};
