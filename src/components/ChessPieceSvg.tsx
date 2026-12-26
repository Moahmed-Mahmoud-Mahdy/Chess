import React, { useId } from 'react';
import type { Color, PieceSymbol } from 'chess.js';

interface Props {
  type: PieceSymbol;
  color: Color;
  className?: string;
  style?: React.CSSProperties;
}

/**
 * Exact cel-shaded chunky Chess piece set:
 * - Warm matte charcoal Black (#5f5c5b / shadow #484544 / highlight #767371)
 * - Clean warm ivory White (#faf9f5 / shadow #dad7ce / highlight #ffffff)
 * - Crisp charcoal outline (#252423), arched chunky pedestal base,
 *   rounded 3-merlon Rook, sturdy bold Knight, open-slit finial Bishop,
 *   plush 4-orb Queen, twin-window hollow Crown King, and smooth bell Pawn.
 */
export const ChessPieceSvg: React.FC<Props> = ({ type, color, className, style }) => {
  const uid = useId().replace(/:/g, '');
  const isWhite = color === 'w';

  const bodyFill = isWhite ? '#faf9f5' : '#5f5c5b';
  const shadeFill = isWhite ? '#dad7ce' : '#484544';
  const highlightFill = isWhite ? '#ffffff' : '#777472';
  const outline = '#252423';
  const strokeW = 3.5;

  const clipBodyId = `cp-body-${uid}`;
  const clipBaseId = `cp-base-${uid}`;

  // Shared gently-arched chunky pedestal base for Rook, Knight, Bishop, Queen, King
  const basePath =
    'M20.5 91 V84.5 C20.5 78.2 25.5 74.8 33.5 74.2 Q50 72.8 66.5 74.2 C74.5 74.8 79.5 78.2 79.5 84.5 V91 Z';

  const renderUnifiedBase = () => (
    <g>
      <defs>
        <clipPath id={clipBaseId}>
          <path d={basePath} />
        </clipPath>
      </defs>
      <path d={basePath} fill={bodyFill} />
      <g clipPath={`url(#${clipBaseId})`}>
        <path
          d="M23 77.5 Q50 75.2 77 77.5"
          fill="none"
          stroke={highlightFill}
          strokeWidth="2.5"
          opacity={isWhite ? '0.92' : '0.45'}
        />
        <path d="M63 72 H83 V94 H18 V87.5 H61 Q67 87.5 67 80 Z" fill={shadeFill} />
      </g>
      <path
        d={basePath}
        fill="none"
        stroke={outline}
        strokeWidth={strokeW}
        strokeLinejoin="round"
      />
    </g>
  );

  // Exact refined silhouettes matched pixel-for-pixel to the reference set
  const pawnPath =
    'M50 26 C42 26 35.6 32.3 35.6 40.2 C35.6 45 38 49.2 41.8 51.6 C38 52.3 36.2 54.1 36.2 56.4 C36.2 58.6 38.4 60.2 42 60.5 C40.5 68.2 34.8 74.2 27.6 79.8 C23.6 83 21.5 86.2 21.5 91 H78.5 C78.5 86.2 76.4 83 72.4 79.8 C65.2 74.2 59.5 68.2 58 60.5 C61.6 60.2 63.8 58.6 63.8 56.4 C63.8 54.1 62 52.3 58.2 51.6 C62 49.2 64.4 45 64.4 40.2 C64.4 32.3 58 26 50 26 Z';

  const rookCrownPath =
    'M24.5 22.8 C24.5 20.6 26.2 19.6 28.6 19.6 H35.4 C36.6 19.6 37.2 20.4 37.2 21.6 V28.4 H43.4 V20.2 C43.4 18.8 44.4 18 46 18 H54 C55.6 18 56.6 18.8 56.6 20.2 V28.4 H62.8 V21.6 C62.8 20.4 63.4 19.6 64.6 19.6 H71.4 C73.8 19.6 75.5 20.6 75.5 22.8 L73.5 36.8 C72.8 40.8 69.8 42.6 65.2 42.6 H34.8 C30.2 42.6 27.2 40.8 26.5 36.8 Z';

  const rookShaftPath = 'M33.5 42.6 H66.5 L71 74.5 H29 Z';

  const knightBodyPath =
    'M28 74.8 C28.5 66.5 34.8 60 41.5 55.2 C45.8 52.2 47.4 48.2 46 44.8 C42.8 48.2 38.5 51.2 34.2 53.2 C30.6 54.8 27.6 58.4 23.4 58.4 C18.5 58.4 15.8 54.8 16.8 50.2 C18 44.8 25.6 34.5 34.4 23.5 C35.5 18.6 37.2 14.5 39.8 12.8 C41.2 12 42.8 12.4 44.2 14.2 C46.4 16.8 48.4 19.2 49.8 21.2 C59.8 21.8 68.5 27.2 73.8 36 C78.4 43.8 79.4 54.8 76.8 65.5 C75.8 69.6 74.6 72.5 73.2 74.8 Z';

  const bishopBodyPath =
    'M33.5 74.5 C27.2 68.6 24.4 60.5 25 51.4 C25.6 41 31.8 30.8 39.8 23.4 C38 21.6 37.2 19.4 37.7 16.8 C38.5 12.8 42.6 10.2 46.8 11 C50.8 11.8 53.4 15.8 52.4 19.8 C52 21.4 51 22.8 49.8 24 C46.2 30.8 43.8 40.5 43.5 52.2 C43.5 54.2 45 55.4 47.5 55.4 C50 55.4 51.5 54.2 51.6 52.2 C52 42.5 54.2 33.8 57.6 27.4 C58.4 25.8 60.2 25.5 61.5 26.8 C69.4 34.2 75 43.8 75 53.6 C75 62 72.2 69.4 66.5 74.5 Z';

  const queenBodyPath =
    'M29.5 74.6 L18 42.6 C14.8 42.2 12.2 39.6 12.2 36 C12.2 32 15.4 28.8 19.4 28.8 C23.4 28.8 26.6 32 26.6 36 C26.6 37.8 25.9 39.4 24.8 40.6 L33.5 54.2 L35.2 28.8 C32.2 27.7 30.2 24.8 30.2 21.5 C30.2 17.2 33.7 13.8 38 13.8 C42.3 13.8 45.8 17.2 45.8 21.5 C45.8 24.7 43.8 27.5 41 28.6 L50 50.5 L59 28.6 C56.2 27.5 54.2 24.7 54.2 21.5 C54.2 17.2 57.7 13.8 62 13.8 C66.3 13.8 69.8 17.2 69.8 21.5 C69.8 24.8 67.8 27.7 64.8 28.8 L66.5 54.2 L75.2 40.6 C74.1 39.4 73.4 37.8 73.4 36 C73.4 32 76.6 28.8 80.6 28.8 C84.6 28.8 87.8 32 87.8 36 C87.8 39.6 85.2 42.2 82 42.6 L70.5 74.6 Z';

  const kingFullPath =
    'M45.2 10.5 H54.8 V17.2 H61.8 V25.8 H54.8 V33 C60.6 30 67.6 29.2 74 31.2 C83.8 34.4 88.8 44.5 85.4 55 C83 62.2 77.6 68.8 70.5 74.6 H29.5 C22.4 68.8 17 62.2 14.6 55 C11.2 44.5 16.2 34.4 26 31.2 C32.4 29.2 39.4 30 45.2 33 V25.8 H38.2 V17.2 H45.2 Z ' +
    'M42.8 46.2 C37.2 42.4 28.8 43 27 49.4 C25.6 54.4 30 61.5 40.4 66.2 C42.8 67.2 44.4 65.2 44.4 62.2 V49.8 C44.4 48.2 43.8 47 42.8 46.2 Z ' +
    'M57.2 46.2 C62.8 42.4 71.2 43 73 49.4 C74.4 54.4 70 61.5 59.6 66.2 C57.2 67.2 55.6 65.2 55.6 62.2 V49.8 C55.6 48.2 56.2 47 57.2 46.2 Z';

  return (
    <svg
      viewBox="0 0 100 100"
      className={className}
      style={{
        display: 'block',
        userSelect: 'none',
        pointerEvents: 'none',
        filter: 'drop-shadow(0 2px 1.2px rgba(0, 0, 0, 0.22))',
        ...style,
      }}
      aria-hidden="true"
    >
      {/* ==================== PAWN ==================== */}
      {type === 'p' && (
        <g>
          <defs>
            <clipPath id={clipBodyId}>
              <path d={pawnPath} />
            </clipPath>
          </defs>
          <path d={pawnPath} fill={bodyFill} />
          <g clipPath={`url(#${clipBodyId})`}>
            <path
              d="M44 29 C38 32 37.5 42 41.5 49 M38 64 C35 73 29 79 25 87"
              fill="none"
              stroke={highlightFill}
              strokeWidth="2.8"
              strokeLinecap="round"
              opacity={isWhite ? '0.92' : '0.4'}
            />
            <path
              d="M54 25 H72 V55 C64 57 62 67 80 83 V93 H20 V87.5 H60 C58 78 54 68 54 58 C58 55 59 50 56 47 C61 43 61 33 54 25 Z"
              fill={shadeFill}
            />
          </g>
          <path
            d={pawnPath}
            fill="none"
            stroke={outline}
            strokeWidth={strokeW}
            strokeLinejoin="round"
          />
        </g>
      )}

      {/* ==================== ROOK ==================== */}
      {type === 'r' && (
        <g>
          <defs>
            <clipPath id={clipBodyId}>
              <path d={rookShaftPath} />
            </clipPath>
            <clipPath id={`rk-crown-${uid}`}>
              <path d={rookCrownPath} />
            </clipPath>
          </defs>

          <path d={rookShaftPath} fill={bodyFill} />
          <g clipPath={`url(#${clipBodyId})`}>
            <path d="M34.5 44 L31 73" stroke={highlightFill} strokeWidth="2.8" opacity={isWhite ? '0.9' : '0.4'} />
            <path d="M58 41 H74 V77 H60 C61 64 60 51 58 41 Z" fill={shadeFill} />
            <rect x="27" y="42" width="46" height="4.5" fill={shadeFill} opacity="0.48" />
          </g>
          <path
            d={rookShaftPath}
            fill="none"
            stroke={outline}
            strokeWidth={strokeW}
            strokeLinejoin="round"
          />

          <path d={rookCrownPath} fill={bodyFill} />
          <g clipPath={`url(#rk-crown-${uid})`}>
            <path d="M27.5 22 L29 37" stroke={highlightFill} strokeWidth="2.6" opacity={isWhite ? '0.9' : '0.4'} />
            <path d="M62 17 H79 V44 H60 C63 36 64 27 62 17 Z" fill={shadeFill} />
          </g>
          <path
            d={rookCrownPath}
            fill="none"
            stroke={outline}
            strokeWidth={strokeW}
            strokeLinejoin="round"
          />

          {renderUnifiedBase()}
        </g>
      )}

      {/* ==================== KNIGHT ==================== */}
      {type === 'n' && (
        <g>
          <defs>
            <clipPath id={clipBodyId}>
              <path d={knightBodyPath} />
            </clipPath>
          </defs>
          <path d={knightBodyPath} fill={bodyFill} />
          <g clipPath={`url(#${clipBodyId})`}>
            <path
              d="M37 23 C28 34 21 46 20 52"
              fill="none"
              stroke={highlightFill}
              strokeWidth="2.8"
              strokeLinecap="round"
              opacity={isWhite ? '0.92' : '0.42'}
            />
            <path
              d="M54 20 C69 24 82 38 80 62 L77 77 H61 C67 63 68 47 63 34 C60 27 56 23 51 21 Z"
              fill={shadeFill}
            />
            <path
              d="M30 54 C39 51 45 47 47 44 C49 50 44 56 35 62 L32 57 Z"
              fill={shadeFill}
              opacity="0.62"
            />
            <path
              d="M34 34 Q38 28.6 43.2 31.4 Q40.6 36.2 34 34 Z"
              fill={outline}
            />
          </g>
          <path
            d={knightBodyPath}
            fill="none"
            stroke={outline}
            strokeWidth={strokeW}
            strokeLinejoin="round"
          />
          {renderUnifiedBase()}
        </g>
      )}

      {/* ==================== BISHOP ==================== */}
      {type === 'b' && (
        <g>
          <defs>
            <clipPath id={clipBodyId}>
              <path d={bishopBodyPath} />
            </clipPath>
          </defs>
          <path d={bishopBodyPath} fill={bodyFill} />
          <g clipPath={`url(#${clipBodyId})`}>
            <path
              d="M38.5 27 C30 35 27 48 29 61"
              fill="none"
              stroke={highlightFill}
              strokeWidth="2.8"
              strokeLinecap="round"
              opacity={isWhite ? '0.92' : '0.4'}
            />
            <path
              d="M59 24 C71 32 78 44 77 59 L70 77 H56 C63 66 66 53 62 39 C60 33 58 28 57 25 Z"
              fill={shadeFill}
            />
            <path d="M46 9 H55 V25 H46 C49 21 49 14 46 9 Z" fill={shadeFill} />
          </g>
          <path
            d={bishopBodyPath}
            fill="none"
            stroke={outline}
            strokeWidth={strokeW}
            strokeLinejoin="round"
          />
          {renderUnifiedBase()}
        </g>
      )}

      {/* ==================== QUEEN ==================== */}
      {type === 'q' && (
        <g>
          <defs>
            <clipPath id={clipBodyId}>
              <path d={queenBodyPath} />
            </clipPath>
          </defs>
          <path d={queenBodyPath} fill={bodyFill} />
          <g clipPath={`url(#${clipBodyId})`}>
            <path
              d="M20.5 44 L30 70"
              stroke={highlightFill}
              strokeWidth="2.8"
              strokeLinecap="round"
              opacity={isWhite ? '0.92' : '0.4'}
            />
            <path
              d="M64 13 H91 V77 H59 C64 62 68 46 66 28 C65 21 64 17 64 13 Z"
              fill={shadeFill}
            />
            <path d="M40 13 H47 V29 H41 C43 24 43 18 40 13 Z" fill={shadeFill} opacity="0.52" />
          </g>
          <path
            d={queenBodyPath}
            fill="none"
            stroke={outline}
            strokeWidth={strokeW}
            strokeLinejoin="round"
          />
          {renderUnifiedBase()}
        </g>
      )}

      {/* ==================== KING ==================== */}
      {type === 'k' && (
        <g>
          <defs>
            <clipPath id={clipBodyId}>
              <path d={kingFullPath} clipRule="evenodd" />
            </clipPath>
          </defs>
          <path d={kingFullPath} fill={bodyFill} fillRule="evenodd" />
          <g clipPath={`url(#${clipBodyId})`}>
            <path
              d="M20 38 C15 44 16 54 23 64"
              fill="none"
              stroke={highlightFill}
              strokeWidth="2.8"
              strokeLinecap="round"
              opacity={isWhite ? '0.92' : '0.4'}
            />
            <path
              d="M53 10 H65 V31 C78 28 90 38 87 55 C84 66 78 72 71 77 H59 C67 68 76 58 77 46 C78 38 71 33 60 35 L53 34 Z"
              fill={shadeFill}
            />
          </g>
          <path
            d={kingFullPath}
            fill="none"
            fillRule="evenodd"
            stroke={outline}
            strokeWidth={strokeW}
            strokeLinejoin="round"
          />
          {renderUnifiedBase()}
        </g>
      )}
    </svg>
  );
};
