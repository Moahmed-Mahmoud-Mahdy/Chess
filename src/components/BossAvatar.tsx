import React, { useId, useState } from 'react';
import type { BossId } from '../types/game';

interface Props {
  bossId: BossId;
  size?: number | string;
  mood?: 'neutral' | 'cheating' | 'angry' | 'winning';
  className?: string;
  rounded?: number;
}

const CUSTOM_IMAGE_PATHS: Record<BossId, string> = {
  desert: '/assets/bosses/pharaoh-rimal.png',
  water: '/assets/bosses/captain-abyss.png',
  ice: '/assets/bosses/frost-monarch.png',
  time: '/assets/bosses/chronos.png',
  volcano: '/assets/bosses/sultan-inferno.png',
  shadow: '/assets/bosses/phantom-mirage.png',
};

/**
 * Richly shaded, multi-layered illustrated character portraits (200x200)
 * crafted in the bold Chess.com Bot Avatar painterly style.
 * Automatically prefers custom PNGs placed in public/assets/bosses/ if present.
 */
export const BossAvatar: React.FC<Props> = ({
  bossId,
  size = 56,
  mood = 'neutral',
  className,
  rounded = 10,
}) => {
  const uid = useId().replace(/:/g, '');
  const [imgFailed, setImgFailed] = useState(false);

  const isCheating = mood === 'cheating';
  const isAngry = mood === 'angry';
  const isWinning = mood === 'winning';

  const dimStyle: React.CSSProperties =
    typeof size === 'number'
      ? { width: size, height: size, borderRadius: rounded, flexShrink: 0, overflow: 'hidden', position: 'relative' }
      : { width: size, height: size, borderRadius: rounded, flexShrink: 0, overflow: 'hidden', position: 'relative' };

  return (
    <div className={`boss-avatar-frame ${isCheating ? 'is-cheating' : ''} ${className ?? ''}`} style={dimStyle}>
      {/* Optional drop-in custom PNG support */}
      {!imgFailed && (
        <img
          src={CUSTOM_IMAGE_PATHS[bossId]}
          alt=""
          onError={() => setImgFailed(true)}
          style={{
            position: 'absolute',
            inset: 0,
            width: '100%',
            height: '100%',
            objectFit: 'cover',
            display: 'block',
            zIndex: 2,
          }}
        />
      )}

      <svg
        viewBox="0 0 200 200"
        style={{ width: '100%', height: '100%', display: 'block' }}
        aria-hidden="true"
      >
        {/* ==================== 1. PHARAOH RIMAL (DESERT) ==================== */}
        {bossId === 'desert' && (
          <g>
            <defs>
              <radialGradient id={`d-sky-${uid}`} cx="50%" cy="32%" r="72%">
                <stop offset="0%" stopColor="#946224" />
                <stop offset="55%" stopColor="#4c2f10" />
                <stop offset="100%" stopColor="#1b1107" />
              </radialGradient>
              <linearGradient id={`d-gold-${uid}`} x1="0%" y1="0%" x2="100%" y2="100%">
                <stop offset="0%" stopColor="#ffe28a" />
                <stop offset="48%" stopColor="#d89d34" />
                <stop offset="100%" stopColor="#7c4e12" />
              </linearGradient>
              <linearGradient id={`d-skin-${uid}`} x1="20%" y1="0%" x2="85%" y2="100%">
                <stop offset="0%" stopColor="#d99f62" />
                <stop offset="55%" stopColor="#b0743b" />
                <stop offset="100%" stopColor="#6c401b" />
              </linearGradient>
              <linearGradient id={`d-lapis-${uid}`} x1="0%" y1="0%" x2="100%" y2="100%">
                <stop offset="0%" stopColor="#284c7a" />
                <stop offset="100%" stopColor="#122138" />
              </linearGradient>
              <filter id={`d-glow-${uid}`}>
                <feGaussianBlur stdDeviation="3" result="b" />
                <feMerge>
                  <feMergeNode in="b" />
                  <feMergeNode in="SourceGraphic" />
                </feMerge>
              </filter>
            </defs>

            {/* Desert twilight sky + distant pyramids */}
            <rect width="200" height="200" fill={`url(#d-sky-${uid})`} />
            <circle cx="152" cy="44" r="24" fill="#ffcf6e" opacity="0.22" />
            <polygon points="8,142 54,84 100,142" fill="#3b230c" opacity="0.7" />
            <polygon points="118,144 162,92 206,144" fill="#2c1908" opacity="0.75" />
            {/* Sweeping sandstorm ribbons */}
            <path d="M-10 156 Q55 128 115 148 T210 132 V200 H-10 Z" fill="#8b5a1e" opacity="0.52" />
            <path d="M-10 174 Q75 150 140 166 T210 158 V200 H-10 Z" fill="#52320e" opacity="0.75" />

            {/* Broad gilded royal collar (Usekh) & shoulders */}
            <path d="M26 205 L44 152 Q100 132 156 152 L174 205 Z" fill="#22170e" />
            <path d="M48 156 Q100 194 152 156 L160 184 Q100 218 40 184 Z" fill={`url(#d-gold-${uid})`} stroke="#452a0a" strokeWidth="2" />
            <path d="M54 166 Q100 198 146 166" fill="none" stroke={`url(#d-lapis-${uid})`} strokeWidth="6" strokeDasharray="10 6" />
            <path d="M58 178 Q100 206 142 178" fill="none" stroke="#c94a28" strokeWidth="4" strokeDasharray="8 8" />

            {/* Nemes Headdress */}
            <path
              d="M36 178 L46 66 Q100 24 154 66 L164 178 L138 184 L132 138 Q100 148 68 138 L62 184 Z"
              fill={`url(#d-gold-${uid})`}
              stroke="#3a2308"
              strokeWidth="2.5"
              strokeLinejoin="round"
            />
            {/* Crisp Nemes Lapis Stripes */}
            <g stroke={`url(#d-lapis-${uid})`} strokeWidth="6.5" strokeLinecap="round">
              <path d="M52 68 Q100 42 148 68" fill="none" />
              <path d="M48 86 Q100 62 152 86" fill="none" />
              <path d="M44 106 H156" />
              <path d="M42 124 H158" />
              <path d="M40 142 H64 M136 142 H160" />
              <path d="M38 159 H62 M138 159 H162" />
            </g>
            {/* Rim light on left edge of Nemes */}
            <path d="M47 68 Q75 40 104 38" fill="none" stroke="#fff2bf" strokeWidth="3" opacity="0.65" />

            {/* Sculpted Face */}
            <path
              d="M66 78 Q100 66 134 78 L130 132 Q122 152 100 158 Q78 152 70 132 Z"
              fill={`url(#d-skin-${uid})`}
              stroke="#47280e"
              strokeWidth="2"
            />
            {/* Cheekbone shadow & nose bridge highlight */}
            <path d="M100 76 L132 80 L128 132 Q118 150 100 156 Z" fill="#5e3412" opacity="0.28" />
            <path d="M98 92 L95 121 L104 121" fill="none" stroke="#f0be82" strokeWidth="2.2" strokeLinecap="round" opacity="0.6" />

            {/* Golden Uraeus Cobra Crest */}
            <path d="M100 32 C90 36 88 52 96 62 L100 70 L104 62 C112 52 110 36 100 32 Z" fill={`url(#d-gold-${uid})`} stroke="#452809" strokeWidth="2" />
            <circle cx="100" cy="48" r="5" fill="#d93b26" stroke="#ffe28a" strokeWidth="1.5" />

            {/* Kohl-lined Glowing Amber Eyes */}
            <path d={isAngry ? 'M73 98 L94 106' : 'M73 102 Q84 97 94 102'} stroke="#1b1108" strokeWidth="4.2" strokeLinecap="round" fill="none" />
            <path d={isAngry ? 'M127 98 L106 106' : 'M127 102 Q116 97 106 102'} stroke="#1b1108" strokeWidth="4.2" strokeLinecap="round" fill="none" />
            <g filter={`url(#d-glow-${uid})`}>
              <path d="M74 108 Q84 102 93 109 Q84 114 74 108 Z" fill={isCheating ? '#fff8cc' : '#ffcf48'} />
              <path d="M126 108 Q116 102 107 109 Q116 114 126 108 Z" fill={isCheating ? '#fff8cc' : '#ffcf48'} />
            </g>
            {/* Kohl wing liner */}
            <path d="M70 107 L75 109 M130 107 L125 109" stroke="#180e06" strokeWidth="2.4" strokeLinecap="round" />

            {/* Confident Smirk / Expression */}
            <path
              d={isAngry ? 'M88 138 Q100 132 112 138' : isWinning ? 'M86 134 Q102 144 116 131' : 'M88 135 Q101 141 114 133'}
              fill="none"
              stroke="#3b1e0a"
              strokeWidth="3"
              strokeLinecap="round"
            />

            {/* Braided Ceremonial Beard */}
            <path d="M92 153 L95 186 Q100 190 105 186 L108 153 Z" fill={`url(#d-lapis-${uid})`} stroke="#f4ca62" strokeWidth="2" />
            <path d="M94 162 H106 M94.5 170 H105.5 M95 178 H105" stroke="#f4ca62" strokeWidth="1.6" />

            {/* Foreground blowing golden sand particles */}
            <g fill="#ffe296" opacity="0.8">
              <circle cx="26" cy="54" r="2.6" />
              <circle cx="176" cy="64" r="3" />
              <circle cx="164" cy="128" r="2" />
              <ellipse cx="36" cy="134" rx="7" ry="1.6" transform="rotate(-14 36 134)" opacity="0.55" />
              <ellipse cx="166" cy="96" rx="9" ry="1.8" transform="rotate(-14 166 96)" opacity="0.55" />
            </g>
          </g>
        )}

        {/* ==================== 2. CAPTAIN ABYSS (WATER) ==================== */}
        {bossId === 'water' && (
          <g>
            <defs>
              <radialGradient id={`w-bg-${uid}`} cx="50%" cy="35%" r="72%">
                <stop offset="0%" stopColor="#186882" />
                <stop offset="58%" stopColor="#0b2d3c" />
                <stop offset="100%" stopColor="#05131a" />
              </radialGradient>
              <linearGradient id={`w-coat-${uid}`} x1="0%" y1="0%" x2="100%" y2="100%">
                <stop offset="0%" stopColor="#263c4a" />
                <stop offset="100%" stopColor="#0d171f" />
              </linearGradient>
              <linearGradient id={`w-skin-${uid}`} x1="20%" y1="0%" x2="85%" y2="100%">
                <stop offset="0%" stopColor="#a7cad3" />
                <stop offset="55%" stopColor="#7299a6" />
                <stop offset="100%" stopColor="#3c5e6b" />
              </linearGradient>
              <filter id={`w-glow-${uid}`}>
                <feGaussianBlur stdDeviation="3.2" result="b" />
                <feMerge>
                  <feMergeNode in="b" />
                  <feMergeNode in="SourceGraphic" />
                </feMerge>
              </filter>
            </defs>

            <rect width="200" height="200" fill={`url(#w-bg-${uid})`} />
            {/* Swirling abyssal whirlpool rings behind captain */}
            <circle cx="100" cy="108" r="76" fill="none" stroke="#2fc9eb" strokeWidth="2.5" strokeDasharray="18 14" opacity="0.28" />
            <circle cx="100" cy="108" r="56" fill="none" stroke="#62e6ff" strokeWidth="2" strokeDasharray="12 10" opacity="0.22" />
            {/* Crashing waves */}
            <path d="M-10 154 Q45 126 95 148 T210 134 V205 H-10 Z" fill="#124e66" opacity="0.65" />
            <path d="M-10 170 Q60 148 122 164 T210 156 V205 H-10 Z" fill="#082430" opacity="0.85" />

            {/* Heavy Pirate Greatcoat & High Collar */}
            <path d="M22 205 L42 146 L72 132 H128 L158 146 L178 205 Z" fill={`url(#w-coat-${uid})`} stroke="#071117" strokeWidth="2.5" />
            {/* Gold coat lapels & brass buttons */}
            <path d="M52 142 L78 195 M148 142 L122 195" stroke="#d5a344" strokeWidth="4" />
            <circle cx="66" cy="168" r="3.5" fill="#f0c766" />
            <circle cx="134" cy="168" r="3.5" fill="#f0c766" />

            {/* Face */}
            <path d="M64 80 H136 L132 138 Q100 162 68 138 Z" fill={`url(#w-skin-${uid})`} stroke="#142b36" strokeWidth="2.2" />
            <path d="M102 80 H136 L132 138 Q116 154 102 156 Z" fill="#1d3c4a" opacity="0.32" />

            {/* Iconic Weathered Tricorne Pirate Hat */}
            <path
              d="M18 82 Q52 24 100 30 Q148 24 182 82 L152 96 Q100 72 48 96 Z"
              fill="#18222a"
              stroke="#48d4f2"
              strokeWidth="2.5"
              strokeLinejoin="round"
            />
            <path d="M26 78 Q100 44 174 78" fill="none" stroke="#c89a3e" strokeWidth="3.5" opacity="0.85" />
            {/* Glowing Kraken Crest on Hat */}
            <g filter={`url(#w-glow-${uid})`}>
              <circle cx="100" cy="58" r="10" fill="#3dd8fa" />
              <path d="M90 64 Q83 74 76 70 M95 67 Q91 78 86 77 M110 64 Q117 74 124 70 M105 67 Q109 78 114 77" stroke="#3dd8fa" strokeWidth="2.8" fill="none" strokeLinecap="round" />
            </g>

            {/* Leather Eyepatch + Glowing Cyan Eye */}
            <path d="M64 94 L135 112" stroke="#0d141a" strokeWidth="5" />
            <rect x="70" y="95" width="24" height="19" rx="7" fill="#121a21" stroke="#3c5261" strokeWidth="2" />
            <path d={isAngry ? 'M129 94 L106 102' : 'M129 97 Q118 92 107 98'} stroke="#0e1e26" strokeWidth="4.2" strokeLinecap="round" fill="none" />
            <g filter={`url(#w-glow-${uid})`}>
              <ellipse cx="118" cy="107" rx="8.5" ry="5.5" fill={isCheating ? '#c4fcff' : '#4ce3ff'} />
              <circle cx="118" cy="107" r="3.2" fill="#07222e" />
              <circle cx="116" cy="105.5" r="1.4" fill="#fff" />
            </g>

            {/* Braided Abyssal Beard & Mischievous Grin */}
            <path
              d="M65 126 Q74 174 100 184 Q126 174 135 126 Q118 140 100 138 Q82 140 65 126 Z"
              fill="#193a4a"
              stroke="#0a1c24"
              strokeWidth="2.2"
            />
            <path d="M84 148 Q100 176 100 182 M116 148 Q100 176 100 182" stroke="#2d6780" strokeWidth="2.5" fill="none" opacity="0.7" />
            {/* White grinning teeth / smirk */}
            <path
              d={isAngry ? 'M86 135 Q100 129 114 135' : 'M84 131 Q102 144 118 129'}
              fill="none"
              stroke="#e5fbff"
              strokeWidth="3.6"
              strokeLinecap="round"
            />

            {/* Sea spray & bioluminescent droplets */}
            <g fill="#8bf2ff" opacity="0.85">
              <circle cx="30" cy="120" r="3" />
              <circle cx="172" cy="112" r="3.4" />
              <circle cx="164" cy="48" r="2.2" />
              <circle cx="36" cy="42" r="2.2" />
            </g>
          </g>
        )}

        {/* ==================== 3. FROST MONARCH (ICE) ==================== */}
        {bossId === 'ice' && (
          <g>
            <defs>
              <radialGradient id={`i-bg-${uid}`} cx="50%" cy="32%" r="72%">
                <stop offset="0%" stopColor="#266494" />
                <stop offset="58%" stopColor="#112b45" />
                <stop offset="100%" stopColor="#08131f" />
              </radialGradient>
              <linearGradient id={`i-crown-${uid}`} x1="0%" y1="0%" x2="100%" y2="100%">
                <stop offset="0%" stopColor="#eefaff" />
                <stop offset="50%" stopColor="#7ccbff" />
                <stop offset="100%" stopColor="#2b7ab8" />
              </linearGradient>
              <linearGradient id={`i-skin-${uid}`} x1="20%" y1="0%" x2="85%" y2="100%">
                <stop offset="0%" stopColor="#e5f4fc" />
                <stop offset="60%" stopColor="#b0d4ea" />
                <stop offset="100%" stopColor="#6b96b5" />
              </linearGradient>
              <filter id={`i-glow-${uid}`}>
                <feGaussianBlur stdDeviation="3.2" result="b" />
                <feMerge>
                  <feMergeNode in="b" />
                  <feMergeNode in="SourceGraphic" />
                </feMerge>
              </filter>
            </defs>

            <rect width="200" height="200" fill={`url(#i-bg-${uid})`} />
            {/* Aurora light veil */}
            <path d="M-10 64 Q60 22 124 52 T210 34 V90 Q130 74 70 96 T-10 88 Z" fill="#5ce1ff" opacity="0.16" />
            {/* Distant crystalline spires */}
            <polygon points="10,164 28,96 48,164" fill="#1b476e" opacity="0.6" />
            <polygon points="154,168 176,88 196,168" fill="#173e61" opacity="0.65" />

            {/* Royal Fur-Trimmed Cloak */}
            <path d="M22 205 L44 146 H156 L178 205 Z" fill="#1d3f63" stroke="#7ecaff" strokeWidth="2.2" />
            <path d="M38 148 Q100 166 162 148 Q168 170 148 176 Q100 190 52 176 Q32 170 38 148 Z" fill="#dff3ff" stroke="#85c4eb" strokeWidth="2" />

            {/* Jagged Glacial Ice Crown */}
            <polygon
              points="46,84 52,32 76,64 100,18 124,64 148,32 154,84"
              fill={`url(#i-crown-${uid})`}
              stroke="#ffffff"
              strokeWidth="2.2"
              strokeLinejoin="round"
            />
            {/* Inner crystal facets on crown */}
            <polygon points="100,18 100,80 124,64" fill="#3a8fd1" opacity="0.4" />
            <polygon points="148,32 128,80 154,84" fill="#246da8" opacity="0.45" />

            {/* Sculpted Pale Royal Face */}
            <path d="M62 80 H138 L132 138 Q100 162 68 138 Z" fill={`url(#i-skin-${uid})`} stroke="#2b557a" strokeWidth="2" />
            <path d="M100 80 H138 L132 138 Q116 154 100 158 Z" fill="#396c96" opacity="0.25" />

            {/* Piercing Glacial Eyes */}
            <path d="M70 98 L94 107 M130 98 L106 107" stroke="#1b3f5e" strokeWidth="4.2" strokeLinecap="round" />
            <g filter={`url(#i-glow-${uid})`}>
              <polygon points="73,108 92,110 82,117" fill={isCheating ? '#ffffff' : '#3ebeff'} />
              <polygon points="127,108 108,110 118,117" fill={isCheating ? '#ffffff' : '#3ebeff'} />
            </g>

            {/* Crystalline Angular Frost Beard */}
            <polygon
              points="66,130 82,166 100,186 118,166 134,130 116,144 100,140 84,144"
              fill="#e9f8ff"
              stroke="#7bc8f7"
              strokeWidth="2"
              strokeLinejoin="round"
            />
            <polygon points="100,140 116,144 134,130 118,166 100,186" fill="#9bd5f7" opacity="0.45" />
            <path d={isAngry ? 'M88 136 Q100 130 112 136' : 'M88 134 H112'} stroke="#2a557a" strokeWidth="2.8" fill="none" strokeLinecap="round" />

            {/* Floating frost shards */}
            <g fill="#d6f4ff" opacity="0.85">
              <polygon points="28,46 32,54 28,62 24,54" />
              <polygon points="172,56 177,66 172,76 167,66" />
              <circle cx="34" cy="118" r="2.4" />
              <circle cx="168" cy="128" r="2.6" />
            </g>
          </g>
        )}

        {/* ==================== 4. CHRONOS (TIME) ==================== */}
        {bossId === 'time' && (
          <g>
            <defs>
              <radialGradient id={`t-bg-${uid}`} cx="50%" cy="42%" r="70%">
                <stop offset="0%" stopColor="#694d1d" />
                <stop offset="56%" stopColor="#2b2010" />
                <stop offset="100%" stopColor="#120d07" />
              </radialGradient>
              <linearGradient id={`t-brass-${uid}`} x1="0%" y1="0%" x2="100%" y2="100%">
                <stop offset="0%" stopColor="#ffea9f" />
                <stop offset="52%" stopColor="#d19a38" />
                <stop offset="100%" stopColor="#6e4b12" />
              </linearGradient>
              <linearGradient id={`t-skin-${uid}`} x1="20%" y1="0%" x2="85%" y2="100%">
                <stop offset="0%" stopColor="#ebd8bc" />
                <stop offset="60%" stopColor="#c9ae85" />
                <stop offset="100%" stopColor="#856a46" />
              </linearGradient>
              <filter id={`t-glow-${uid}`}>
                <feGaussianBlur stdDeviation="2.8" result="b" />
                <feMerge>
                  <feMergeNode in="b" />
                  <feMergeNode in="SourceGraphic" />
                </feMerge>
              </filter>
            </defs>

            <rect width="200" height="200" fill={`url(#t-bg-${uid})`} />

            {/* Celestial Brass Clockface Halo */}
            <circle cx="100" cy="94" r="76" fill="none" stroke={`url(#t-brass-${uid})`} strokeWidth="4" opacity="0.72" />
            <circle cx="100" cy="94" r="64" fill="none" stroke="#f0c869" strokeWidth="2" strokeDasharray="6 8" opacity="0.55" />
            {/* 12 Clock Tick Marks */}
            <g stroke="#ffd97d" strokeWidth="3" strokeLinecap="round" opacity="0.75">
              <line x1="100" y1="22" x2="100" y2="34" />
              <line x1="172" y1="94" x2="160" y2="94" />
              <line x1="28" y1="94" x2="40" y2="94" />
              <line x1="150" y1="44" x2="142" y2="52" />
              <line x1="50" y1="44" x2="58" y2="52" />
            </g>

            {/* Hooded Dark-Gold Mantle */}
            <path
              d="M28 205 L44 74 Q100 28 156 74 L172 205 Z"
              fill="#221c15"
              stroke={`url(#t-brass-${uid})`}
              strokeWidth="3"
            />
            <path d="M52 162 L100 198 L148 162" fill="none" stroke={`url(#t-brass-${uid})`} strokeWidth="4" />
            {/* Inner Hood Shadow */}
            <ellipse cx="100" cy="108" rx="44" ry="50" fill="#120e09" />

            {/* Silver Hair & Face */}
            <path d="M68 84 Q100 64 132 84 L128 136 Q100 158 72 136 Z" fill={`url(#t-skin-${uid})`} />
            <path d="M102 76 L132 84 L128 136 Q116 150 102 154 Z" fill="#5e4626" opacity="0.28" />
            {/* Swept silver bangs */}
            <path d="M64 90 Q78 66 106 72 Q126 76 136 92 Q118 80 100 82 Q82 82 64 90 Z" fill="#e6e1d8" />

            {/* Left Eye */}
            <path d="M74 102 Q84 97 92 102" stroke="#362816" strokeWidth="3.2" fill="none" strokeLinecap="round" />
            <circle cx="83" cy="109" r="4.5" fill={isCheating ? '#ffe985' : '#2d2316'} />
            <circle cx="81.5" cy="107.5" r="1.4" fill="#fff" />

            {/* Ornate Glowing Brass Clockwork Monocle */}
            <g filter={`url(#t-glow-${uid})`}>
              <circle cx="116" cy="108" r="16" fill="rgba(255, 224, 128, 0.32)" stroke={`url(#t-brass-${uid})`} strokeWidth="4" />
              <circle cx="116" cy="108" r="11" fill="none" stroke="#fff3c4" strokeWidth="1" strokeDasharray="3 3" />
              <line x1="116" y1="108" x2="116" y2="98" stroke="#38250a" strokeWidth="2.4" strokeLinecap="round" />
              <line x1="116" y1="108" x2="124" y2="111" stroke="#38250a" strokeWidth="2" strokeLinecap="round" />
              <circle cx="116" cy="108" r="2.4" fill="#ffd970" />
            </g>
            {/* Monocle chain */}
            <path d="M132 114 Q142 134 136 164" fill="none" stroke="#e8bc5a" strokeWidth="2" strokeDasharray="3 2" />

            {/* Clever Smirk + Silver Goatee */}
            <path
              d={isAngry ? 'M88 136 Q100 130 112 136' : 'M88 133 Q102 142 116 130'}
              fill="none"
              stroke="#453219"
              strokeWidth="3"
              strokeLinecap="round"
            />
            <polygon points="91,148 100,164 109,148" fill="#ded7cc" />
          </g>
        )}

        {/* ==================== 5. SULTAN INFERNO (VOLCANO) ==================== */}
        {bossId === 'volcano' && (
          <g>
            <defs>
              <radialGradient id={`v-bg-${uid}`} cx="50%" cy="40%" r="72%">
                <stop offset="0%" stopColor="#942b10" />
                <stop offset="56%" stopColor="#3d1107" />
                <stop offset="100%" stopColor="#140603" />
              </radialGradient>
              <linearGradient id={`v-armor-${uid}`} x1="0%" y1="0%" x2="100%" y2="100%">
                <stop offset="0%" stopColor="#453633" />
                <stop offset="55%" stopColor="#261c1a" />
                <stop offset="100%" stopColor="#120c0b" />
              </linearGradient>
              <filter id={`v-glow-${uid}`}>
                <feGaussianBlur stdDeviation="3.5" result="b" />
                <feMerge>
                  <feMergeNode in="b" />
                  <feMergeNode in="SourceGraphic" />
                </feMerge>
              </filter>
            </defs>

            <rect width="200" height="200" fill={`url(#v-bg-${uid})`} />
            {/* Volcanic fiery caldera glow */}
            <ellipse cx="100" cy="168" rx="92" ry="42" fill="#ff571a" opacity="0.32" />

            {/* Obsidian Heavy Shoulder Armor */}
            <path d="M16 205 L38 142 L74 134 H126 L162 142 L184 205 Z" fill={`url(#v-armor-${uid})`} stroke="#ff6b2b" strokeWidth="2.4" />
            <path d="M44 152 L68 192 M156 152 L132 192" stroke="#ff7a29" strokeWidth="3" opacity="0.7" />

            {/* Horned Obsidian Crown / Helm */}
            <path
              d="M52 86 L30 28 L72 64 L100 22 L128 64 L170 28 L148 86 Z"
              fill={`url(#v-armor-${uid})`}
              stroke="#ff7326"
              strokeWidth="2.6"
              strokeLinejoin="round"
            />

            {/* Sculpted Volcanic Obsidian Face */}
            <path
              d="M58 78 H142 L136 140 Q100 168 64 140 Z"
              fill="#2e2220"
              stroke="#ff6a26"
              strokeWidth="2.2"
            />
            <path d="M100 78 H142 L136 140 Q118 158 100 162 Z" fill="#140d0c" opacity="0.45" />

            {/* Glowing Molten Magma Cracks Across Face & Crown */}
            <g filter={`url(#v-glow-${uid})`} stroke="#ff8d29" strokeWidth="2.6" fill="none" strokeLinecap="round">
              <path d="M72 80 L78 96 L72 104" />
              <path d="M128 80 L122 96 L128 104" />
              <path d="M100 32 L100 66" stroke="#ffbe42" />
              <path d="M100 132 L96 150 L102 162" />
            </g>

            {/* Blazing Ember Eyes */}
            <g filter={`url(#v-glow-${uid})`}>
              <polygon points="68,104 94,113 74,119" fill={isCheating ? '#fff7b2' : '#ff9a2e'} />
              <polygon points="132,104 106,113 126,119" fill={isCheating ? '#fff7b2' : '#ff9a2e'} />
              <circle cx="82" cy="112" r="2.6" fill="#fffbe0" />
              <circle cx="118" cy="112" r="2.6" fill="#fffbe0" />
            </g>

            {/* Molten Jaw / Fierce Grin */}
            <path d="M82 136 Q100 144 118 136" stroke="#ff7a24" strokeWidth="3.5" fill="none" strokeLinecap="round" />

            {/* Rising glowing sparks */}
            <g filter={`url(#v-glow-${uid})`} fill="#ffbe42">
              <circle cx="28" cy="72" r="3.2" />
              <circle cx="174" cy="78" r="3.4" />
              <circle cx="158" cy="126" r="2.4" />
              <circle cx="42" cy="126" r="2.4" />
              <circle cx="100" cy="14" r="2.8" />
            </g>
          </g>
        )}

        {/* ==================== 6. PHANTOM MIRAGE (SHADOW) ==================== */}
        {bossId === 'shadow' && (
          <g>
            <defs>
              <radialGradient id={`s-bg-${uid}`} cx="50%" cy="38%" r="72%">
                <stop offset="0%" stopColor="#4f2c75" />
                <stop offset="56%" stopColor="#1e122e" />
                <stop offset="100%" stopColor="#0a0612" />
              </radialGradient>
              <linearGradient id={`s-mask-${uid}`} x1="0%" y1="0%" x2="100%" y2="100%">
                <stop offset="0%" stopColor="#f5f0ff" />
                <stop offset="58%" stopColor="#cbbce6" />
                <stop offset="100%" stopColor="#7a6899" />
              </linearGradient>
              <filter id={`s-glow-${uid}`}>
                <feGaussianBlur stdDeviation="3.4" result="b" />
                <feMerge>
                  <feMergeNode in="b" />
                  <feMergeNode in="SourceGraphic" />
                </feMerge>
              </filter>
            </defs>

            <rect width="200" height="200" fill={`url(#s-bg-${uid})`} />
            {/* Spectral Mist Tendrils */}
            <path d="M-10 156 Q48 118 96 146 T210 124" fill="none" stroke="#a76ee0" strokeWidth="14" opacity="0.22" strokeLinecap="round" />
            <path d="M-10 176 Q70 138 130 162 T210 150" fill="none" stroke="#c894ff" strokeWidth="8" opacity="0.2" strokeLinecap="round" />

            {/* Deep Obsidian Illusionist Hood & Cloak */}
            <path
              d="M22 205 L44 68 Q100 14 156 68 L178 205 Z"
              fill="#191224"
              stroke="#b77ee8"
              strokeWidth="2.5"
            />
            {/* Inner Void */}
            <ellipse cx="100" cy="108" rx="42" ry="52" fill="#09050f" />

            {/* Ornate Asymmetrical Half-Porcelain Mask (Right Half) */}
            <path
              d="M100 62 Q132 68 134 106 Q130 142 100 154 Z"
              fill={`url(#s-mask-${uid})`}
              stroke="#d9c6f5"
              strokeWidth="1.5"
            />
            {/* Mask filigree line */}
            <path d="M104 72 Q122 78 124 94" fill="none" stroke="#6c4d99" strokeWidth="2" />
            <path d="M104 132 Q118 128 124 118" fill="none" stroke="#6c4d99" strokeWidth="2" />

            {/* Glowing Spectral Amethyst Eyes */}
            <g filter={`url(#s-glow-${uid})`}>
              {/* Shadow-side eye */}
              <path d="M72 106 Q82 99 92 107 Q82 113 72 106 Z" fill={isCheating ? '#ffffff' : '#d5a3ff'} />
              {/* Mask-side slit eye */}
              <path d="M108 107 Q118 99 128 106 Q118 113 108 107 Z" fill="#1a0d29" />
              <circle cx="118" cy="106" r="3.6" fill={isCheating ? '#ffffff' : '#d5a3ff'} />
            </g>

            {/* Floating Arcane Mirage Diamond above hood */}
            <g filter={`url(#s-glow-${uid})`}>
              <polygon points="100,24 109,38 100,52 91,38" fill="#e5c2ff" stroke="#ffffff" strokeWidth="1.4" />
            </g>

            {/* Spectral drifting motes */}
            <g fill="#ddb5ff" opacity="0.8">
              <circle cx="32" cy="76" r="2.6" />
              <circle cx="168" cy="70" r="3" />
              <circle cx="162" cy="144" r="2.2" />
              <circle cx="38" cy="148" r="2.4" />
            </g>
          </g>
        )}
      </svg>
    </div>
  );
};
