import React, { useId } from 'react';
import type { Color, PieceSymbol } from 'chess.js';

interface Props {
  type: PieceSymbol;
  color: Color;
  className?: string;
  style?: React.CSSProperties;
}

/**
 * Authentic Chess.com "Neo" piece style:
 * Clean, sculptural borderless-feel matte silhouettes with soft left-to-right
 * directional shading, crisp right-side shadow bands, and subtle base depth.
 */
export const ChessPieceSvg: React.FC<Props> = ({ type, color, className, style }) => {
  const uid = useId().replace(/:/g, '');
  const isWhite = color === 'w';

  // Authentic Chess.com Neo palette
  const bodyStart = isWhite ? '#ffffff' : '#575452';
  const bodyMid = isWhite ? '#f5f4f0' : '#3d3a38';
  const bodyEnd = isWhite ? '#dedcd5' : '#252321';
  const shadeColor = isWhite ? '#cac7be' : '#1d1b19';
  const accentLine = isWhite ? '#bab6ac' : '#6c6865';
  const outline = isWhite ? '#393633' : '#161413';
  const cutFill = isWhite ? '#4a4743' : '#807c78';

  const gradId = `neo-body-${uid}`;
  const clipId = `neo-clip-${uid}`;

  return (
    <svg
      viewBox="0 0 100 100"
      className={className}
      style={{
        display: 'block',
        userSelect: 'none',
        pointerEvents: 'none',
        filter: 'drop-shadow(0 3px 2.5px rgba(0,0,0,0.34))',
        ...style,
      }}
      aria-hidden="true"
    >
      <defs>
        <linearGradient id={gradId} x1="15%" y1="10%" x2="88%" y2="85%">
          <stop offset="0%" stopColor={bodyStart} />
          <stop offset="56%" stopColor={bodyMid} />
          <stop offset="100%" stopColor={bodyEnd} />
        </linearGradient>
      </defs>

      {/* ==================== PAWN (Neo) ==================== */}
      {type === 'p' && (
        <g>
          <defs>
            <clipPath id={clipId}>
              <path d="M50 15.5a12.5 12.5 0 1 0 0 25 12.5 12.5 0 1 0 0-25ZM35 42c0-2.5 3-4.2 15-4.2s15 1.7 15 4.2c0 2.3-2.6 4-6.2 4.5 2.4 9.5 7.4 17.8 14.5 23.8 2.8 2.3 4.7 5.1 4.7 8.7v6.5c0 2.2-1.8 3.5-4.5 3.5h-47c-2.7 0-4.5-1.3-4.5-3.5V79c0-3.6 1.9-6.4 4.7-8.7 7.1-6 12.1-14.3 14.5-23.8-3.6-.5-6.2-2.2-6.2-4.5Z" />
            </clipPath>
          </defs>
          <path
            d="M50 15.5a12.5 12.5 0 1 0 0 25 12.5 12.5 0 1 0 0-25ZM35 42c0-2.5 3-4.2 15-4.2s15 1.7 15 4.2c0 2.3-2.6 4-6.2 4.5 2.4 9.5 7.4 17.8 14.5 23.8 2.8 2.3 4.7 5.1 4.7 8.7v6.5c0 2.2-1.8 3.5-4.5 3.5h-47c-2.7 0-4.5-1.3-4.5-3.5V79c0-3.6 1.9-6.4 4.7-8.7 7.1-6 12.1-14.3 14.5-23.8-3.6-.5-6.2-2.2-6.2-4.5Z"
            fill={`url(#${gradId})`}
            stroke={outline}
            strokeWidth="2.2"
            strokeLinejoin="round"
          />
          {/* Neo right-side sculpted shading */}
          <g clipPath={`url(#${clipId})`}>
            <path
              d="M54 13c6 4 8 15 2 26 4 12 11 23 18 31 4 4 6 10 6 19H57c3-9 0-20-5-33-2-6-2-11-1-16 4-6 4-18 3-27Z"
              fill={shadeColor}
              opacity={isWhite ? '0.68' : '0.62'}
            />
            <rect x="20" y="81.5" width="60" height="7" fill={shadeColor} opacity="0.55" />
            <path d="M36 45.5h28" stroke={accentLine} strokeWidth="2" opacity="0.7" />
            <path d="M24 77.5h52" stroke={accentLine} strokeWidth="1.8" opacity="0.65" />
          </g>
        </g>
      )}

      {/* ==================== ROOK (Neo) ==================== */}
      {type === 'r' && (
        <g>
          <defs>
            <clipPath id={clipId}>
              <path d="M23 14h13v9.5h8V14h12v9.5h8V14h13v18.5l-8.5 7.2v27.8l7.5 6.8V85c0 2.2-1.8 4-4.2 4H28.2c-2.4 0-4.2-1.8-4.2-4V74.3l7.5-6.8V39.7L23 32.5V14Z" />
            </clipPath>
          </defs>
          <path
            d="M23 14h13v9.5h8V14h12v9.5h8V14h13v18.5l-8.5 7.2v27.8l7.5 6.8V85c0 2.2-1.8 4-4.2 4H28.2c-2.4 0-4.2-1.8-4.2-4V74.3l7.5-6.8V39.7L23 32.5V14Z"
            fill={`url(#${gradId})`}
            stroke={outline}
            strokeWidth="2.2"
            strokeLinejoin="round"
          />
          <g clipPath={`url(#${clipId})`}>
            {/* Right-side architectural Neo shadow */}
            <path
              d="M61 12h20v78H56l3-22V39l2-7V12Z"
              fill={shadeColor}
              opacity={isWhite ? '0.62' : '0.58'}
            />
            <rect x="22" y="81" width="56" height="8" fill={shadeColor} opacity="0.55" />
            <path d="M24 32.5h52" stroke={accentLine} strokeWidth="2.2" opacity="0.72" />
            <path d="M31.5 39.7h37" stroke={accentLine} strokeWidth="2" opacity="0.65" />
            <path d="M31.5 67.5h37" stroke={accentLine} strokeWidth="2" opacity="0.68" />
            <path d="M24 75h52" stroke={accentLine} strokeWidth="1.9" opacity="0.65" />
          </g>
        </g>
      )}

      {/* ==================== KNIGHT (Neo) ==================== */}
      {type === 'n' && (
        <g>
          <defs>
            <clipPath id={clipId}>
              <path d="M22 85v-6c0-4.5 2.8-8.2 7.5-11.2 8.2-5.2 14.5-11.5 16.5-20.3-4.6 2.8-9.8 5.2-14.2 5.4-3.8.2-7.2-1.3-8.6-4.1-1.3-2.5-.6-5.5 1.3-8.2 3.8-5.4 9.2-12.4 13.8-17.8-.2-3.4.5-6.5 2.4-8.8 1.1-1.3 2.8-1.4 4.1-.3 2.2 1.8 3.8 4.4 4.8 7 4.2-.8 8.8-.2 13 1.7 9.8 4.4 16.4 14.5 17 28.5.4 9.5-.8 18.8-2.4 26.2 1.8 1.5 2.8 3.6 2.8 6.4v1.5c0 2.2-1.8 4-4.2 4H26.2c-2.4 0-4.2-1.8-4.2-4Z" />
            </clipPath>
          </defs>
          <path
            d="M22 85v-6c0-4.5 2.8-8.2 7.5-11.2 8.2-5.2 14.5-11.5 16.5-20.3-4.6 2.8-9.8 5.2-14.2 5.4-3.8.2-7.2-1.3-8.6-4.1-1.3-2.5-.6-5.5 1.3-8.2 3.8-5.4 9.2-12.4 13.8-17.8-.2-3.4.5-6.5 2.4-8.8 1.1-1.3 2.8-1.4 4.1-.3 2.2 1.8 3.8 4.4 4.8 7 4.2-.8 8.8-.2 13 1.7 9.8 4.4 16.4 14.5 17 28.5.4 9.5-.8 18.8-2.4 26.2 1.8 1.5 2.8 3.6 2.8 6.4v1.5c0 2.2-1.8 4-4.2 4H26.2c-2.4 0-4.2-1.8-4.2-4Z"
            fill={`url(#${gradId})`}
            stroke={outline}
            strokeWidth="2.2"
            strokeLinejoin="round"
          />
          <g clipPath={`url(#${clipId})`}>
            {/* Sculpted mane & neck shadow */}
            <path
              d="M55 18c15 6 24 20 25 41l2 31H61c4-14 5-28 2-41-2-10-6-19-13-25l5-6Z"
              fill={shadeColor}
              opacity={isWhite ? '0.68' : '0.64'}
            />
            <rect x="20" y="81" width="62" height="8" fill={shadeColor} opacity="0.52" />
            <path d="M23 77h54" stroke={accentLine} strokeWidth="2" opacity="0.68" />
            {/* Sleek Neo eye & nostril */}
            <ellipse
              cx="42.5"
              cy="32"
              rx="3"
              ry="2"
              transform="rotate(-24 42.5 32)"
              fill={cutFill}
            />
            <circle cx="29" cy="45.5" r="1.7" fill={cutFill} opacity="0.85" />
            {/* Subtle jawline contour */}
            <path
              d="M46 47.5c4-3 7.5-7 9.5-11.5"
              fill="none"
              stroke={accentLine}
              strokeWidth="2"
              strokeLinecap="round"
              opacity="0.7"
            />
          </g>
        </g>
      )}

      {/* ==================== BISHOP (Neo) ==================== */}
      {type === 'b' && (
        <g>
          <defs>
            <clipPath id={clipId}>
              <path d="M50 10.5a5.5 5.5 0 1 0 0 11 5.5 5.5 0 1 0 0-11ZM50 22.5c-11.5 6-20 17.8-20 28.5 0 6.8 3.6 11.8 8.8 14.5-3.4 2.4-7.2 4.8-12 6.6-3.8 1.5-5.8 4.1-5.8 7.6V85c0 2.2 1.8 4 4.2 4h49.6c2.4 0 4.2-1.8 4.2-4v-5.3c0-3.5-2-6.1-5.8-7.6-4.8-1.8-8.6-4.2-12-6.6 5.2-2.7 8.8-7.7 8.8-14.5 0-10.7-8.5-22.5-20-28.5Z" />
            </clipPath>
          </defs>
          <path
            d="M50 10.5a5.5 5.5 0 1 0 0 11 5.5 5.5 0 1 0 0-11ZM50 22.5c-11.5 6-20 17.8-20 28.5 0 6.8 3.6 11.8 8.8 14.5-3.4 2.4-7.2 4.8-12 6.6-3.8 1.5-5.8 4.1-5.8 7.6V85c0 2.2 1.8 4 4.2 4h49.6c2.4 0 4.2-1.8 4.2-4v-5.3c0-3.5-2-6.1-5.8-7.6-4.8-1.8-8.6-4.2-12-6.6 5.2-2.7 8.8-7.7 8.8-14.5 0-10.7-8.5-22.5-20-28.5Z"
            fill={`url(#${gradId})`}
            stroke={outline}
            strokeWidth="2.2"
            strokeLinejoin="round"
          />
          <g clipPath={`url(#${clipId})`}>
            <path
              d="M52 10h28v80H56c4-9 3-17-2-25 6-8 6-24-2-42V10Z"
              fill={shadeColor}
              opacity={isWhite ? '0.62' : '0.58'}
            />
            <rect x="20" y="81" width="60" height="8" fill={shadeColor} opacity="0.55" />
            <path d="M35 63.5h30" stroke={accentLine} strokeWidth="2.4" opacity="0.75" />
            <path d="M23 77h54" stroke={accentLine} strokeWidth="1.9" opacity="0.65" />
            {/* Iconic Chess.com Neo diagonal mitre slash */}
            <path
              d="M67 27L52 42"
              stroke={outline}
              strokeWidth="4.4"
              strokeLinecap="round"
            />
            {!isWhite && (
              <path
                d="M66.5 27.5L52.5 41.5"
                stroke="#8c8884"
                strokeWidth="1.6"
                strokeLinecap="round"
              />
            )}
            {/* Subtle center mitre cross accent */}
            <path
              d="M47 45h6M50 42v6"
              stroke={cutFill}
              strokeWidth="2.4"
              strokeLinecap="round"
              opacity="0.7"
            />
          </g>
        </g>
      )}

      {/* ==================== QUEEN (Neo) ==================== */}
      {type === 'q' && (
        <g>
          <defs>
            <clipPath id={clipId}>
              <path d="M16 32l11 33.5c-4.2 3.2-6 6.8-6 11.2V85c0 2.2 1.8 4 4.2 4h49.6c2.4 0 4.2-1.8 4.2-4v-8.3c0-4.4-1.8-8-6-11.2L84 32 67 52.5 68 25 56 49 50 22 44 49 32 25l1 27.5L16 32Z" />
            </clipPath>
          </defs>
          {/* Coronet Jewel Orbs */}
          {[
            { cx: 15, cy: 29 },
            { cx: 31.5, cy: 21.5 },
            { cx: 50, cy: 17.5 },
            { cx: 68.5, cy: 21.5 },
            { cx: 85, cy: 29 },
          ].map((orb, i) => (
            <circle
              key={i}
              cx={orb.cx}
              cy={orb.cy}
              r="4.8"
              fill={i >= 3 ? shadeColor : `url(#${gradId})`}
              stroke={outline}
              strokeWidth="2"
            />
          ))}
          <path
            d="M16 32l11 33.5c-4.2 3.2-6 6.8-6 11.2V85c0 2.2 1.8 4 4.2 4h49.6c2.4 0 4.2-1.8 4.2-4v-8.3c0-4.4-1.8-8-6-11.2L84 32 67 52.5 68 25 56 49 50 22 44 49 32 25l1 27.5L16 32Z"
            fill={`url(#${gradId})`}
            stroke={outline}
            strokeWidth="2.2"
            strokeLinejoin="round"
          />
          <g clipPath={`url(#${clipId})`}>
            <path
              d="M55 20h34v70H58l-3-25V20Z"
              fill={shadeColor}
              opacity={isWhite ? '0.6' : '0.58'}
            />
            <rect x="20" y="81" width="60" height="8" fill={shadeColor} opacity="0.55" />
            <path d="M27 65.5q23-4.5 46 0" fill="none" stroke={accentLine} strokeWidth="2.4" opacity="0.75" />
            <path d="M23 76.5q27-3.5 54 0" fill="none" stroke={accentLine} strokeWidth="2" opacity="0.7" />
          </g>
        </g>
      )}

      {/* ==================== KING (Neo) ==================== */}
      {type === 'k' && (
        <g>
          {/* Royal Neo Cross */}
          <path
            d="M46.2 9.5h7.6v6.2h6.4v6.8h-6.4v6h-7.6v-6h-6.4v-6.8h6.4V9.5Z"
            fill={`url(#${gradId})`}
            stroke={outline}
            strokeWidth="2"
            strokeLinejoin="round"
          />
          <defs>
            <clipPath id={clipId}>
              <path d="M50 32.5c-5-5.8-15.5-7.6-23.5-2.6-8.4 5.2-11.2 16.5-6.2 26.8 2.4 4.8 6.5 8.5 10.7 11-5.2 2.5-8.5 5.6-8.5 10.3V85c0 2.2 1.8 4 4.2 4h46.6c2.4 0 4.2-1.8 4.2-4v-7c0-4.7-3.3-7.8-8.5-10.3 4.2-2.5 8.3-6.2 10.7-11 5-10.3 2.2-21.6-6.2-26.8-8-5-18.5-3.2-23.5 2.6Z" />
            </clipPath>
          </defs>
          <path
            d="M50 32.5c-5-5.8-15.5-7.6-23.5-2.6-8.4 5.2-11.2 16.5-6.2 26.8 2.4 4.8 6.5 8.5 10.7 11-5.2 2.5-8.5 5.6-8.5 10.3V85c0 2.2 1.8 4 4.2 4h46.6c2.4 0 4.2-1.8 4.2-4v-7c0-4.7-3.3-7.8-8.5-10.3 4.2-2.5 8.3-6.2 10.7-11 5-10.3 2.2-21.6-6.2-26.8-8-5-18.5-3.2-23.5 2.6Z"
            fill={`url(#${gradId})`}
            stroke={outline}
            strokeWidth="2.2"
            strokeLinejoin="round"
          />
          <g clipPath={`url(#${clipId})`}>
            <path
              d="M54 25h34v65H57l-3-22V25Z"
              fill={shadeColor}
              opacity={isWhite ? '0.62' : '0.6'}
            />
            <rect x="20" y="81" width="60" height="8" fill={shadeColor} opacity="0.55" />
            {/* Iconic Neo King central stem seam */}
            <path d="M50 33v32" stroke={accentLine} strokeWidth="2.4" strokeLinecap="round" opacity="0.72" />
            <path d="M30 67.5q20-4.8 40 0" fill="none" stroke={accentLine} strokeWidth="2.4" opacity="0.78" />
            <path d="M24 76.5q26-3.8 52 0" fill="none" stroke={accentLine} strokeWidth="2" opacity="0.7" />
          </g>
        </g>
      )}
    </svg>
  );
};
