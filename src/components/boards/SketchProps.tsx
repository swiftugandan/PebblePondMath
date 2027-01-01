import React from 'react';
import type { StemPuzzle } from '../../types';

/**
 * Shared warm sketchbook SVG illustration primitives for PebblePond Maths.
 * Consistent hand-drawn ink linework (#1E293B, 2.2px, round linecap/linejoin)
 * over warm paper tones (#FAF9F6, #FFFBEB) with Pond Teal (#0D9488),
 * Marigold (#D97706), Sky (#0284C7), and Coral (#E11D48) semantic accents.
 */

const DIE_PIPS: Record<number, [number, number][]> = {
  1: [[28, 28]],
  2: [
    [17, 17],
    [39, 39],
  ],
  3: [
    [16, 16],
    [28, 28],
    [40, 40],
  ],
  4: [
    [17, 17],
    [39, 17],
    [17, 39],
    [39, 39],
  ],
  5: [
    [16, 16],
    [40, 16],
    [28, 28],
    [16, 40],
    [40, 40],
  ],
  6: [
    [17, 15],
    [39, 15],
    [17, 28],
    [39, 28],
    [17, 41],
    [39, 41],
  ],
};

export const SpottedDieSvg: React.FC<{
  value: number;
  size?: number;
  accent?: boolean;
  className?: string;
}> = ({ value, size = 48, accent = false, className = '' }) => {
  const pips = DIE_PIPS[value] ?? DIE_PIPS[1];
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 56 56"
      className={className}
      aria-label={`Die face showing ${value}`}
    >
      {/* Subtle 3D bottom lip */}
      <rect
        x="6"
        y="9"
        width="44"
        height="43"
        rx="10"
        fill={accent ? '#99F6E4' : '#E2E8F0'}
        stroke="#1E293B"
        strokeWidth="2.2"
      />
      <rect
        x="6"
        y="5"
        width="44"
        height="44"
        rx="10"
        fill={accent ? '#CCFBF1' : '#FFFFFF'}
        stroke="#1E293B"
        strokeWidth="2.2"
      />
      {pips.map(([cx, cy], i) => (
        <circle
          key={i}
          cx={cx}
          cy={cy - 1}
          r="3.8"
          fill={value === 1 && accent ? '#0F766E' : '#1E293B'}
        />
      ))}
    </svg>
  );
};

export const GoldIngotSvg: React.FC<{ width?: number; highlight?: boolean }> = ({
  width = 56,
  highlight = false,
}) => (
  <svg width={width} height={18} viewBox="0 0 60 20" aria-hidden="true">
    <polygon
      points="6,18 12,4 48,4 54,18"
      fill={highlight ? '#FDE047' : '#FBBF24'}
      stroke="#1E293B"
      strokeWidth="2"
      strokeLinejoin="round"
    />
    <polygon
      points="12,4 16,9 44,9 48,4"
      fill="#FEF3C7"
      stroke="#B45309"
      strokeWidth="1.2"
      strokeLinejoin="round"
    />
    <line
      x1="20"
      y1="13"
      x2="34"
      y2="13"
      stroke="#FFFBEB"
      strokeWidth="1.8"
      strokeLinecap="round"
    />
  </svg>
);

export const SandcastleSvg: React.FC<{ heightPx: number; flagColor?: string }> = ({
  heightPx,
  flagColor = '#E11D48',
}) => {
  const clamped = Math.max(44, Math.min(110, heightPx));
  return (
    <svg width="64" height={clamped + 24} viewBox="0 0 64 100" aria-hidden="true">
      {/* Flag */}
      <line x1="32" y1="6" x2="32" y2="26" stroke="#1E293B" strokeWidth="2.2" strokeLinecap="round" />
      <polygon points="32,7 50,13 32,19" fill={flagColor} stroke="#1E293B" strokeWidth="1.6" strokeLinejoin="round" />
      {/* Battlements */}
      <path
        d="M 10 94 L 15 36 L 22 36 L 22 42 L 28 42 L 28 32 L 36 32 L 36 42 L 42 42 L 42 36 L 49 36 L 54 94 Z"
        fill="#FDE68A"
        stroke="#1E293B"
        strokeWidth="2.2"
        strokeLinejoin="round"
      />
      {/* Arched doorway */}
      <path
        d="M 25 94 L 25 74 Q 32 64 39 74 L 39 94 Z"
        fill="#B45309"
        stroke="#1E293B"
        strokeWidth="2"
      />
      {/* Sand speckles */}
      <circle cx="21" cy="58" r="1.4" fill="#B45309" />
      <circle cx="43" cy="64" r="1.4" fill="#B45309" />
      <circle cx="19" cy="80" r="1.4" fill="#B45309" />
    </svg>
  );
};

export const GiftParcelSvg: React.FC<{
  size: number;
  boxColor: string;
  ribbonColor: string;
}> = ({ size, boxColor, ribbonColor }) => (
  <svg width={size} height={size} viewBox="0 0 64 64" aria-hidden="true">
    {/* Bow loops */}
    <path
      d="M 32 16 C 22 4, 12 12, 23 19 C 26 21, 30 19, 32 16 Z"
      fill={ribbonColor}
      stroke="#1E293B"
      strokeWidth="2"
      strokeLinejoin="round"
    />
    <path
      d="M 32 16 C 42 4, 52 12, 41 19 C 38 21, 34 19, 32 16 Z"
      fill={ribbonColor}
      stroke="#1E293B"
      strokeWidth="2"
      strokeLinejoin="round"
    />
    {/* Box body */}
    <rect
      x="10"
      y="20"
      width="44"
      height="36"
      rx="5"
      fill={boxColor}
      stroke="#1E293B"
      strokeWidth="2.3"
    />
    {/* Lid */}
    <rect
      x="7"
      y="16"
      width="50"
      height="10"
      rx="3"
      fill={boxColor}
      stroke="#1E293B"
      strokeWidth="2.3"
    />
    {/* Vertical & horizontal ribbon */}
    <rect x="28" y="16" width="8" height="40" fill={ribbonColor} stroke="#1E293B" strokeWidth="1.8" />
    <rect x="10" y="34" width="44" height="7" fill={ribbonColor} stroke="#1E293B" strokeWidth="1.8" />
  </svg>
);

export const CafeItemSvg: React.FC<{ kind: 'coffee' | 'sandwich' | 'cake'; size?: number }> = ({
  kind,
  size = 44,
}) => {
  if (kind === 'coffee') {
    return (
      <svg width={size} height={size} viewBox="0 0 56 56" aria-hidden="true">
        <path d="M 20 12 Q 22 7 20 4 M 28 11 Q 30 6 28 3 M 35 12 Q 37 7 35 4" fill="none" stroke="#94A3B8" strokeWidth="2" strokeLinecap="round" />
        <path d="M 12 18 H 40 V 35 C 40 42, 34 46, 26 46 C 18 46, 12 42, 12 35 Z" fill="#FFFBEB" stroke="#1E293B" strokeWidth="2.3" strokeLinejoin="round" />
        <path d="M 40 22 H 45 C 49 22, 49 34, 44 34 H 40" fill="none" stroke="#1E293B" strokeWidth="2.3" strokeLinecap="round" />
        <line x1="8" y1="49" x2="44" y2="49" stroke="#1E293B" strokeWidth="2.4" strokeLinecap="round" />
        <path d="M 15 24 H 37" stroke="#92400E" strokeWidth="3" strokeLinecap="round" />
      </svg>
    );
  }
  if (kind === 'sandwich') {
    return (
      <svg width={size} height={size} viewBox="0 0 56 56" aria-hidden="true">
        <polygon points="8,36 48,36 30,12" fill="#FEF3C7" stroke="#1E293B" strokeWidth="2.3" strokeLinejoin="round" />
        <path d="M 10 38 Q 18 42 26 38 Q 34 42 46 38" fill="none" stroke="#0D9488" strokeWidth="3.2" strokeLinecap="round" />
        <rect x="8" y="40" width="40" height="7" rx="3" fill="#FDE68A" stroke="#1E293B" strokeWidth="2.2" />
      </svg>
    );
  }
  return (
    <svg width={size} height={size} viewBox="0 0 56 56" aria-hidden="true">
      <polygon points="10,28 46,28 46,46 10,46" fill="#FEF3C7" stroke="#1E293B" strokeWidth="2.3" strokeLinejoin="round" />
      <polygon points="10,28 46,28 38,14" fill="#FEE2E2" stroke="#1E293B" strokeWidth="2.3" strokeLinejoin="round" />
      <line x1="11" y1="37" x2="45" y2="37" stroke="#E11D48" strokeWidth="3" />
      <circle cx="36" cy="11" r="4.5" fill="#E11D48" stroke="#1E293B" strokeWidth="2" />
    </svg>
  );
};

export const LighthouseTowerSvg: React.FC<{
  label: string;
  interval: number;
  lit: boolean;
}> = ({ label, interval, lit }) => (
  <svg viewBox="0 0 120 132" className="w-28 h-32 mx-auto select-none" aria-label={`Lighthouse ${label}, flashes every ${interval} seconds, ${lit ? 'flashing now' : 'dark'}`}>
    {/* Glowing beam cones when lit */}
    {lit && (
      <g className="animate-beam-pulse">
        <polygon points="56,30 4,8 4,48" fill="#FDE047" fillOpacity="0.48" />
        <polygon points="64,30 116,8 116,48" fill="#FDE047" fillOpacity="0.48" />
        <circle cx="60" cy="30" r="14" fill="#FDE047" fillOpacity="0.55" />
      </g>
    )}
    {/* Rocky island & sea waves */}
    <path d="M 18 118 Q 60 104 102 118 Z" fill="#CBD5E1" stroke="#1E293B" strokeWidth="2.2" strokeLinejoin="round" />
    <path d="M 8 123 Q 24 118 40 123 T 72 123 T 112 123" fill="none" stroke="#0284C7" strokeWidth="2.4" strokeLinecap="round" />
    {/* Striped tower body */}
    <polygon points="44,112 50,42 70,42 76,112" fill="#FFFFFF" stroke="#1E293B" strokeWidth="2.4" strokeLinejoin="round" />
    <polygon points="48,64 72,64 73.5,80 46.5,80" fill="#E11D48" stroke="#1E293B" strokeWidth="1.6" />
    <polygon points="45.5,94 74.5,94 76,112 44,112" fill="#E11D48" stroke="#1E293B" strokeWidth="1.6" />
    {/* Balcony */}
    <rect x="45" y="38" width="30" height="5" rx="2" fill="#1E293B" />
    {/* Lantern room */}
    <rect
      x="50"
      y="22"
      width="20"
      height="16"
      fill={lit ? '#FEF08A' : '#E2E8F0'}
      stroke="#1E293B"
      strokeWidth="2.2"
    />
    {/* Roof dome */}
    <path d="M 48 22 Q 60 8 72 22 Z" fill="#1E293B" />
    <line x1="60" y1="8" x2="60" y2="14" stroke="#1E293B" strokeWidth="2.2" strokeLinecap="round" />
    {/* Door */}
    <path d="M 55 112 V 101 Q 60 97 65 101 V 112 Z" fill="#FEF3C7" stroke="#1E293B" strokeWidth="1.8" />
  </svg>
);

export const MedievalThroneSvg: React.FC<{
  knightName: string;
  selected: boolean;
}> = ({ knightName, selected }) => (
  <svg viewBox="0 0 84 96" className="w-20 h-24 mx-auto" aria-hidden="true">
    {/* High wooden throne back */}
    <path
      d="M 18 86 V 22 L 26 12 H 58 L 66 22 V 86 Z"
      fill={selected ? '#FEF3C7' : '#F3F2EE'}
      stroke="#1E293B"
      strokeWidth="2.3"
      strokeLinejoin="round"
    />
    <rect x="24" y="24" width="36" height="40" rx="4" fill={selected ? '#FDE68A' : '#FFFFFF'} stroke="#CBD5E1" strokeWidth="1.5" />
    {/* Crowned knight stick figure */}
    <polygon points="33,31 36,24 42,29 48,24 51,31" fill="#F59E0B" stroke="#1E293B" strokeWidth="1.8" strokeLinejoin="round" />
    <circle cx="42" cy="40" r="8.5" fill="#FFFFFF" stroke="#1E293B" strokeWidth="2.2" />
    <circle cx="39" cy="39" r="1.4" fill="#1E293B" />
    <circle cx="45" cy="39" r="1.4" fill="#1E293B" />
    <path d="M 38.5 43.5 Q 42 46.5 45.5 43.5" fill="none" stroke="#1E293B" strokeWidth="1.8" strokeLinecap="round" />
    {/* Tunic & shield */}
    <path d="M 30 68 C 30 53, 54 53, 54 68 Z" fill={selected ? '#0D9488' : '#0284C7'} stroke="#1E293B" strokeWidth="2.2" strokeLinejoin="round" />
    {/* Seat */}
    <rect x="14" y="67" width="56" height="8" rx="3" fill="#D97706" stroke="#1E293B" strokeWidth="2.2" />
    <text x="42" y="88" textAnchor="middle" fontSize="10" fontWeight="700" fill="#1E293B">
      {knightName.replace('Sir ', '')}
    </text>
  </svg>
);

export const GemstoneSvg: React.FC<{ gemType: 'Ruby' | 'Diamond' | 'Emerald' }> = ({
  gemType,
}) => {
  const palette =
    gemType === 'Ruby'
      ? { fill: '#FDA4AF', facet: '#E11D48', mark: 'R' }
      : gemType === 'Diamond'
        ? { fill: '#BAE6FD', facet: '#0284C7', mark: 'D' }
        : { fill: '#99F6E4', facet: '#0D9488', mark: 'E' };
  return (
    <svg viewBox="0 0 72 64" className="w-16 h-14 mx-auto" aria-hidden="true">
      <polygon points="18,10 54,10 66,26 36,58 6,26" fill={palette.fill} stroke="#1E293B" strokeWidth="2.4" strokeLinejoin="round" />
      <polygon points="18,10 54,10 46,26 26,26" fill="#FFFFFF" fillOpacity="0.6" stroke="#1E293B" strokeWidth="1.5" strokeLinejoin="round" />
      <line x1="6" y1="26" x2="66" y2="26" stroke="#1E293B" strokeWidth="1.8" />
      <line x1="26" y1="26" x2="36" y2="58" stroke={palette.facet} strokeWidth="1.6" />
      <line x1="46" y1="26" x2="36" y2="58" stroke={palette.facet} strokeWidth="1.6" />
      <text x="36" y="42" textAnchor="middle" fontSize="14" fontWeight="800" fill="#1E293B" fontFamily="JetBrains Mono, monospace">
        {palette.mark}
      </text>
    </svg>
  );
};

export const ColaBathtubSvg: React.FC<{
  litres: number;
  maxLitres?: number;
}> = ({ litres, maxLitres = 220 }) => {
  const ratio = Math.max(0.12, Math.min(1, litres / maxLitres));
  const liquidHeight = Math.round(ratio * 62);
  const liquidY = 98 - liquidHeight;
  return (
    <svg viewBox="0 0 280 132" className="w-full max-w-[290px] h-32 mx-auto select-none" aria-label={`Bathtub holding ${litres} litres of cola`}>
      {/* Tap & pouring stream */}
      <path d="M 32 36 V 16 C 32 10, 48 10, 48 18 V 24" fill="none" stroke="#64748B" strokeWidth="4" strokeLinecap="round" />
      <line x1="48" y1="26" x2="48" y2={liquidY + 4} stroke="#92400E" strokeWidth="4" strokeDasharray="5 4" strokeLinecap="round" />
      {/* Fizzy cola fill clipped inside tub */}
      <defs>
        <clipPath id="tub-fill-clip">
          <path d="M 28 38 H 252 L 240 94 C 236 106, 224 108, 210 108 H 70 C 56 108, 44 106, 40 94 Z" />
        </clipPath>
      </defs>
      <g clipPath="url(#tub-fill-clip)">
        <rect
          x="24"
          y={liquidY}
          width="236"
          height={liquidHeight + 16}
          fill="#92400E"
          fillOpacity="0.82"
          style={{ transition: 'all 220ms ease-out' }}
        />
        {/* Foam & bubbles */}
        <ellipse cx="140" cy={liquidY} rx="112" ry="5" fill="#FEF3C7" />
        <circle cx="84" cy={liquidY + 14} r="3" fill="#FDE68A" fillOpacity="0.7" />
        <circle cx="152" cy={liquidY + 22} r="2.5" fill="#FDE68A" fillOpacity="0.7" />
        <circle cx="196" cy={liquidY + 12} r="3.5" fill="#FDE68A" fillOpacity="0.7" />
      </g>
      {/* Clawfoot bathtub outline */}
      <path
        d="M 28 38 H 252 L 240 94 C 236 106, 224 108, 210 108 H 70 C 56 108, 44 106, 40 94 Z"
        fill="none"
        stroke="#1E293B"
        strokeWidth="3"
        strokeLinejoin="round"
      />
      <rect x="20" y="34" width="240" height="8" rx="4" fill="#FFFFFF" stroke="#1E293B" strokeWidth="2.5" />
      {/* Feet */}
      <path d="M 64 108 L 56 122 M 216 108 L 224 122" stroke="#1E293B" strokeWidth="4" strokeLinecap="round" />
      {/* Label inside */}
      <text x="140" y="84" textAnchor="middle" fill="#FFFFFF" fontSize="15" fontWeight="800" fontFamily="JetBrains Mono, monospace">
        {litres} L
      </text>
    </svg>
  );
};

export const ClockFaceSvg: React.FC<{
  hours: number;
  mins: number;
  secs: number;
  isMatch?: boolean;
}> = ({ hours, mins, secs, isMatch = false }) => {
  const hourAngle = ((hours % 12) + mins / 60) * 30;
  const minAngle = (mins + secs / 60) * 6;
  const secAngle = secs * 6;
  return (
    <svg viewBox="0 0 124 124" className="w-28 h-28 mx-auto select-none" aria-label={`Clock showing ${hours} hours ${mins} minutes ${secs} seconds`}>
      <circle
        cx="62"
        cy="62"
        r="54"
        fill={isMatch ? '#CCFBF1' : '#FFFFFF'}
        stroke={isMatch ? '#0D9488' : '#1E293B'}
        strokeWidth="3"
      />
      {Array.from({ length: 12 }).map((_, i) => {
        const a = (i * 30 * Math.PI) / 180;
        const x1 = 62 + Math.sin(a) * 44;
        const y1 = 62 - Math.cos(a) * 44;
        const x2 = 62 + Math.sin(a) * 50;
        const y2 = 62 - Math.cos(a) * 50;
        return (
          <line
            key={i}
            x1={x1}
            y1={y1}
            x2={x2}
            y2={y2}
            stroke="#1E293B"
            strokeWidth={i % 3 === 0 ? '2.6' : '1.4'}
            strokeLinecap="round"
          />
        );
      })}
      {/* Hour hand */}
      <line
        x1="62"
        y1="62"
        x2="62"
        y2="34"
        stroke="#1E293B"
        strokeWidth="3.6"
        strokeLinecap="round"
        transform={`rotate(${hourAngle} 62 62)`}
      />
      {/* Minute hand */}
      <line
        x1="62"
        y1="62"
        x2="62"
        y2="22"
        stroke="#0D9488"
        strokeWidth="2.8"
        strokeLinecap="round"
        transform={`rotate(${minAngle} 62 62)`}
      />
      {/* Second hand */}
      <line
        x1="62"
        y1="68"
        x2="62"
        y2="20"
        stroke="#E11D48"
        strokeWidth="1.6"
        strokeLinecap="round"
        transform={`rotate(${secAngle} 62 62)`}
      />
      <circle cx="62" cy="62" r="4" fill="#1E293B" />
    </svg>
  );
};

export const CelebrationStarburst: React.FC<{ burstKey: number }> = ({ burstKey }) => {
  if (burstKey === 0) return null;
  return (
    <svg
      key={burstKey}
      viewBox="0 0 120 120"
      className="w-24 h-24 pointer-events-none absolute -top-4 -right-4 animate-starburst"
      aria-hidden="true"
    >
      <g strokeLinecap="round" strokeWidth="2.6" fill="none">
        <line x1="60" y1="12" x2="60" y2="28" stroke="#F59E0B" />
        <line x1="60" y1="92" x2="60" y2="108" stroke="#0D9488" />
        <line x1="12" y1="60" x2="28" y2="60" stroke="#0284C7" />
        <line x1="92" y1="60" x2="108" y2="60" stroke="#F59E0B" />
        <line x1="25" y1="25" x2="36" y2="36" stroke="#0D9488" />
        <line x1="84" y1="84" x2="95" y2="95" stroke="#E11D48" />
        <line x1="95" y1="25" x2="84" y2="36" stroke="#0284C7" />
        <line x1="36" y1="84" x2="25" y2="95" stroke="#F59E0B" />
      </g>
      <path
        d="M 60 44 L 64 55 L 75 59 L 64 63 L 60 74 L 56 63 L 45 59 L 56 55 Z"
        fill="#F59E0B"
        stroke="#1E293B"
        strokeWidth="2"
        strokeLinejoin="round"
      />
    </svg>
  );
};

/**
 * Crisp miniature warm-sketchbook thumbnail representing each challenge's
 * interactive board type for the 83-puzzle library cards.
 */
export const PuzzleBoardThumbnail: React.FC<{ puzzle: StemPuzzle; size?: number }> = ({
  puzzle,
  size = 44,
}) => {
  const m = puzzle.manipulative;
  const mode = String(puzzle.config.mode ?? '');

  // Coins & Money
  if (m === 'coin_shop' || m === 'coin_rail' || mode === 'fair_coins' || mode === 'esmerelda_coins' || mode === 'coin_table' || mode === 'slick_jim') {
    return (
      <svg width={size} height={size} viewBox="0 0 48 48" aria-hidden="true" className="shrink-0">
        <rect x="2" y="2" width="44" height="44" rx="11" fill="#FFFBEB" stroke="#E5E7EB" strokeWidth="1.5" />
        <circle cx="19" cy="28" r="10" fill="#FDE68A" stroke="#1E293B" strokeWidth="2" />
        <text x="19" y="31.5" textAnchor="middle" fontSize="9" fontWeight="800" fill="#1E293B" fontFamily="JetBrains Mono, monospace">5p</text>
        <circle cx="31" cy="19" r="9" fill="#CCFBF1" stroke="#1E293B" strokeWidth="2" />
        <text x="31" y="22.5" textAnchor="middle" fontSize="8.5" fontWeight="800" fill="#0F766E" fontFamily="JetBrains Mono, monospace">10p</text>
      </svg>
    );
  }

  // Balance Scales & Bars
  if (m === 'partition_scale' || m === 'balance_bars' || mode === 'stickers') {
    return (
      <svg width={size} height={size} viewBox="0 0 48 48" aria-hidden="true" className="shrink-0">
        <rect x="2" y="2" width="44" height="44" rx="11" fill="#FAF9F6" stroke="#E5E7EB" strokeWidth="1.5" />
        <polygon points="24,25 18,38 30,38" fill="#CCFBF1" stroke="#1E293B" strokeWidth="2" strokeLinejoin="round" />
        <line x1="10" y1="22" x2="38" y2="18" stroke="#1E293B" strokeWidth="2.4" strokeLinecap="round" />
        <rect x="8" y="13" width="9" height="7" rx="2" fill="#FBBF24" stroke="#1E293B" strokeWidth="1.8" />
        <rect x="31" y="9" width="9" height="7" rx="2" fill="#0D9488" stroke="#1E293B" strokeWidth="1.8" />
      </svg>
    );
  }

  // Dice & Roly Poly
  if (mode === 'dice_board' || mode === 'roly_poly') {
    return (
      <svg width={size} height={size} viewBox="0 0 48 48" aria-hidden="true" className="shrink-0">
        <rect x="2" y="2" width="44" height="44" rx="11" fill="#F0FDFA" stroke="#E5E7EB" strokeWidth="1.5" />
        <rect x="11" y="11" width="26" height="26" rx="6" fill="#FFFFFF" stroke="#1E293B" strokeWidth="2.2" />
        <circle cx="18" cy="18" r="2.2" fill="#1E293B" />
        <circle cx="30" cy="18" r="2.2" fill="#1E293B" />
        <circle cx="24" cy="24" r="2.2" fill="#0D9488" />
        <circle cx="18" cy="30" r="2.2" fill="#1E293B" />
        <circle cx="30" cy="30" r="2.2" fill="#1E293B" />
      </svg>
    );
  }

  // Clock / Lighthouses / Time
  if (mode === 'millennium' || mode === 'lighthouses') {
    return (
      <svg width={size} height={size} viewBox="0 0 48 48" aria-hidden="true" className="shrink-0">
        <rect x="2" y="2" width="44" height="44" rx="11" fill="#FFFBEB" stroke="#E5E7EB" strokeWidth="1.5" />
        <circle cx="24" cy="24" r="14" fill="#FFFFFF" stroke="#1E293B" strokeWidth="2.2" />
        <line x1="24" y1="24" x2="24" y2="15" stroke="#1E293B" strokeWidth="2.2" strokeLinecap="round" />
        <line x1="24" y1="24" x2="31" y2="27" stroke="#0D9488" strokeWidth="2.2" strokeLinecap="round" />
        <circle cx="24" cy="24" r="2" fill="#D97706" />
      </svg>
    );
  }

  // Symmetry / Mirror
  if (m === 'symmetry_line' || mode === 'folded_shapes' || mode === 'half_and_half') {
    return (
      <svg width={size} height={size} viewBox="0 0 48 48" aria-hidden="true" className="shrink-0">
        <rect x="2" y="2" width="44" height="44" rx="11" fill="#FAF9F6" stroke="#E5E7EB" strokeWidth="1.5" />
        <rect x="9" y="15" width="11" height="18" rx="3" fill="#FEE2E2" stroke="#E11D48" strokeWidth="2" />
        <line x1="24" y1="9" x2="24" y2="39" stroke="#1E293B" strokeWidth="2" strokeDasharray="3 3" />
        <rect x="28" y="15" width="11" height="18" rx="3" fill="#CCFBF1" stroke="#0D9488" strokeWidth="2" />
      </svg>
    );
  }

  // Logic / Story / River / Graph / Bus
  if (m === 'logic_sim' || mode === 'neighbours_graph' || mode === 'path_climb') {
    return (
      <svg width={size} height={size} viewBox="0 0 48 48" aria-hidden="true" className="shrink-0">
        <rect x="2" y="2" width="44" height="44" rx="11" fill="#F0F9FF" stroke="#E5E7EB" strokeWidth="1.5" />
        <line x1="14" y1="30" x2="24" y2="14" stroke="#1E293B" strokeWidth="2" />
        <line x1="24" y1="14" x2="35" y2="29" stroke="#1E293B" strokeWidth="2" />
        <line x1="14" y1="30" x2="35" y2="29" stroke="#0284C7" strokeWidth="2" strokeDasharray="3 2" />
        <circle cx="14" cy="30" r="5" fill="#FFFFFF" stroke="#1E293B" strokeWidth="2" />
        <circle cx="24" cy="14" r="5" fill="#CCFBF1" stroke="#0D9488" strokeWidth="2" />
        <circle cx="35" cy="29" r="5" fill="#FEF3C7" stroke="#D97706" strokeWidth="2" />
      </svg>
    );
  }

  // Grid & Spatial Lab
  if (m === 'grid_lab' || m === 'spatial_sum') {
    return (
      <svg width={size} height={size} viewBox="0 0 48 48" aria-hidden="true" className="shrink-0">
        <rect x="2" y="2" width="44" height="44" rx="11" fill="#FAF9F6" stroke="#E5E7EB" strokeWidth="1.5" />
        {[0, 1, 2].map((r) =>
          [0, 1, 2].map((c) => (
            <rect
              key={`${r}-${c}`}
              x={10 + c * 10}
              y={10 + r * 10}
              width="8"
              height="8"
              rx="2"
              fill={(r + c) % 2 === 0 ? '#CCFBF1' : '#FFFFFF'}
              stroke="#1E293B"
              strokeWidth="1.6"
            />
          )),
        )}
      </svg>
    );
  }

  // Number Tiles / Abacus / Cards / Safe
  return (
    <svg width={size} height={size} viewBox="0 0 48 48" aria-hidden="true" className="shrink-0">
      <rect x="2" y="2" width="44" height="44" rx="11" fill="#F3F2EE" stroke="#E5E7EB" strokeWidth="1.5" />
      <rect x="9" y="12" width="14" height="22" rx="4" fill="#FFFFFF" stroke="#1E293B" strokeWidth="2" />
      <text x="16" y="27" textAnchor="middle" fontSize="11" fontWeight="800" fill="#1E293B" fontFamily="JetBrains Mono, monospace">3</text>
      <rect x="25" y="14" width="14" height="22" rx="4" fill="#CCFBF1" stroke="#0D9488" strokeWidth="2" />
      <text x="32" y="29" textAnchor="middle" fontSize="11" fontWeight="800" fill="#0F766E" fontFamily="JetBrains Mono, monospace">7</text>
    </svg>
  );
};
