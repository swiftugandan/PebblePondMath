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
      d="M 18 90 V 22 L 26 12 H 58 L 66 22 V 90 Z"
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
    <text x="42" y="86" textAnchor="middle" fontSize="9.5" fontWeight="700" fill="#1E293B">
      {knightName.replace('Sir ', '')}
    </text>
  </svg>
);

export const GemstoneSvg: React.FC<{
  gemType: 'Ruby' | 'Diamond' | 'Emerald';
  size?: number;
}> = ({ gemType, size }) => {
  const palette =
    gemType === 'Ruby'
      ? { fill: '#FDA4AF', facet: '#E11D48', mark: 'R' }
      : gemType === 'Diamond'
        ? { fill: '#BAE6FD', facet: '#0284C7', mark: 'D' }
        : { fill: '#99F6E4', facet: '#0D9488', mark: 'E' };
  const svgWidth = size ?? 64;
  const svgHeight = Math.round(svgWidth * (64 / 72));
  return (
    <svg
      viewBox="0 0 72 64"
      width={svgWidth}
      height={svgHeight}
      className="mx-auto shrink-0"
      aria-hidden="true"
    >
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

export const CatIllustrationSvg: React.FC<{
  variant: 0 | 1 | 2;
  weightKg?: number;
  size?: number;
}> = ({ variant, weightKg = 4, size = 76 }) => {
  const scaleFactor = 0.86 + Math.min(8, Math.max(1, weightKg)) * 0.032;
  const bodyFill = variant === 0 ? '#FDBA74' : variant === 1 ? '#334155' : '#FEF3C7';
  const patchFill = variant === 0 ? '#EA580C' : variant === 1 ? '#FFFFFF' : '#D97706';
  const earInner = variant === 1 ? '#FDA4AF' : '#FED7AA';
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 88 88"
      className="mx-auto select-none transition-transform duration-150"
      style={{ transform: `scale(${scaleFactor.toFixed(3)})`, transformOrigin: '50% 88%' }}
      aria-hidden="true"
    >
      {/* Curled tail */}
      <path
        d="M 62 66 C 78 64, 80 46, 70 44 C 65 43, 64 49, 68 51"
        fill="none"
        stroke={variant === 1 ? '#334155' : '#1E293B'}
        strokeWidth="5"
        strokeLinecap="round"
      />
      <path
        d="M 62 66 C 78 64, 80 46, 70 44 C 65 43, 64 49, 68 51"
        fill="none"
        stroke={bodyFill}
        strokeWidth="2.4"
        strokeLinecap="round"
      />
      {/* Sitting body */}
      <path
        d="M 25 74 C 22 54, 29 41, 44 41 C 59 41, 66 54, 63 74 Z"
        fill={bodyFill}
        stroke="#1E293B"
        strokeWidth="2.4"
        strokeLinejoin="round"
      />
      {/* Markings */}
      {variant === 0 && (
        <g stroke={patchFill} strokeWidth="2.2" strokeLinecap="round">
          <line x1="30" y1="53" x2="38" y2="55" />
          <line x1="29" y1="61" x2="37" y2="62" />
          <line x1="50" y1="55" x2="58" y2="53" />
        </g>
      )}
      {variant === 1 && (
        <ellipse cx="44" cy="60" rx="8" ry="12" fill="#FFFFFF" />
      )}
      {variant === 2 && (
        <>
          <circle cx="34" cy="57" r="6" fill="#D97706" fillOpacity="0.7" />
          <circle cx="53" cy="63" r="5.5" fill="#334155" fillOpacity="0.75" />
        </>
      )}
      {/* Ears */}
      <polygon points="27,31 24,14 38,24" fill={bodyFill} stroke="#1E293B" strokeWidth="2.3" strokeLinejoin="round" />
      <polygon points="61,31 64,14 50,24" fill={bodyFill} stroke="#1E293B" strokeWidth="2.3" strokeLinejoin="round" />
      <polygon points="28,27 27,19 34,24" fill={earInner} />
      <polygon points="60,27 61,19 54,24" fill={earInner} />
      {/* Head */}
      <ellipse cx="44" cy="34" rx="18" ry="15" fill={bodyFill} stroke="#1E293B" strokeWidth="2.4" />
      {variant === 1 && <path d="M 35 38 Q 44 46 53 38 Q 48 48 44 48 Q 40 48 35 38 Z" fill="#FFFFFF" />}
      {variant === 2 && <path d="M 27 28 Q 34 21 40 27 Q 34 34 27 28 Z" fill="#D97706" fillOpacity="0.8" />}
      {/* Eyes, nose & whiskers */}
      <circle cx="37" cy="32" r="2.2" fill={variant === 1 ? '#FDE047' : '#1E293B'} />
      <circle cx="51" cy="32" r="2.2" fill={variant === 1 ? '#FDE047' : '#1E293B'} />
      <polygon points="41.5,36 46.5,36 44,39" fill="#FB7185" />
      <path d="M 40 40.5 Q 44 43 48 40.5" fill="none" stroke="#1E293B" strokeWidth="1.6" strokeLinecap="round" />
      <g stroke="#1E293B" strokeWidth="1.4" strokeLinecap="round">
        <line x1="20" y1="34" x2="30" y2="35" />
        <line x1="21" y1="39" x2="30" y2="38" />
        <line x1="68" y1="34" x2="58" y2="35" />
        <line x1="67" y1="39" x2="58" y2="38" />
      </g>
      {/* Front paws */}
      <ellipse cx="37" cy="74" rx="5.5" ry="3.5" fill={variant === 1 ? '#FFFFFF' : bodyFill} stroke="#1E293B" strokeWidth="2" />
      <ellipse cx="51" cy="74" rx="5.5" ry="3.5" fill={variant === 1 ? '#FFFFFF' : bodyFill} stroke="#1E293B" strokeWidth="2" />
    </svg>
  );
};

export const MiniCatBalanceScaleSvg: React.FC<{
  catA: 0 | 1 | 2;
  catB: 0 | 1 | 2;
  actualKg: number;
  targetKg: number;
}> = ({ catA, catB, actualKg, targetKg }) => {
  const diff = actualKg - targetKg;
  const tilt = Math.max(-11, Math.min(11, -diff * 3.2));
  const balanced = diff === 0;
  const catColor = (c: 0 | 1 | 2) => (c === 0 ? '#FDBA74' : c === 1 ? '#334155' : '#FEF3C7');
  return (
    <svg viewBox="0 0 220 96" className="w-full max-w-[230px] h-24 mx-auto select-none" aria-hidden="true">
      {/* Fulcrum & brass base */}
      <path d="M 86 88 H 134 L 122 76 H 98 Z" fill="#D97706" stroke="#1E293B" strokeWidth="2.1" strokeLinejoin="round" />
      <line x1="110" y1="34" x2="110" y2="76" stroke="#1E293B" strokeWidth="3.2" strokeLinecap="round" />
      {/* Rotating beam */}
      <g
        style={{
          transform: `rotate(${tilt}deg)`,
          transformOrigin: '110px 42px',
          transition: 'transform 190ms cubic-bezier(0.16, 1, 0.3, 1)',
        }}
      >
        <line x1="36" y1="42" x2="184" y2="42" stroke="#1E293B" strokeWidth="3.4" strokeLinecap="round" />
        {/* Left pan holding BOTH cats together */}
        <path d="M 20 56 Q 52 64 84 56 Z" fill="#FDE68A" stroke="#1E293B" strokeWidth="2" strokeLinejoin="round" />
        <line x1="52" y1="42" x2="52" y2="56" stroke="#1E293B" strokeWidth="2" />
        {/* Mini cat A */}
        <g transform="translate(26, 26)">
          <polygon points="4,12 3,4 10,9" fill={catColor(catA)} stroke="#1E293B" strokeWidth="1.6" />
          <polygon points="18,12 19,4 12,9" fill={catColor(catA)} stroke="#1E293B" strokeWidth="1.6" />
          <circle cx="11" cy="18" r="9.5" fill={catColor(catA)} stroke="#1E293B" strokeWidth="1.8" />
          <circle cx="8" cy="17" r="1.3" fill={catA === 1 ? '#FDE047' : '#1E293B'} />
          <circle cx="14" cy="17" r="1.3" fill={catA === 1 ? '#FDE047' : '#1E293B'} />
        </g>
        {/* Plus glyph */}
        <text x="52" y="47" textAnchor="middle" fontSize="11" fontWeight="800" fill="#1E293B">+</text>
        {/* Mini cat B */}
        <g transform="translate(56, 26)">
          <polygon points="4,12 3,4 10,9" fill={catColor(catB)} stroke="#1E293B" strokeWidth="1.6" />
          <polygon points="18,12 19,4 12,9" fill={catColor(catB)} stroke="#1E293B" strokeWidth="1.6" />
          <circle cx="11" cy="18" r="9.5" fill={catColor(catB)} stroke="#1E293B" strokeWidth="1.8" />
          <circle cx="8" cy="17" r="1.3" fill={catB === 1 ? '#FDE047' : '#1E293B'} />
          <circle cx="14" cy="17" r="1.3" fill={catB === 1 ? '#FDE047' : '#1E293B'} />
        </g>

        {/* Right pan holding target brass weight */}
        <path d="M 142 56 Q 168 64 194 56 Z" fill="#FDE68A" stroke="#1E293B" strokeWidth="2" strokeLinejoin="round" />
        <line x1="168" y1="42" x2="168" y2="56" stroke="#1E293B" strokeWidth="2" />
        <path
          d="M 152 55 L 156 32 H 180 L 184 55 Z"
          fill={balanced ? '#0D9488' : '#F59E0B'}
          stroke="#1E293B"
          strokeWidth="2"
          strokeLinejoin="round"
        />
        <circle cx="168" cy="28" r="4.5" fill="#FDE68A" stroke="#1E293B" strokeWidth="1.8" />
        <text x="168" y="48" textAnchor="middle" fontSize="10.5" fontWeight="800" fill="#FFFFFF" fontFamily="JetBrains Mono, monospace">
          {targetKg}kg
        </text>
      </g>
      <circle cx="110" cy="42" r="4.5" fill={balanced ? '#0D9488' : '#D97706'} stroke="#1E293B" strokeWidth="2" />
    </svg>
  );
};

export const PirateChestSvg: React.FC<{
  ownerName: string;
  highlighted?: boolean;
}> = ({ ownerName, highlighted = false }) => (
  <svg viewBox="0 0 120 74" className="w-28 h-16 mx-auto select-none" aria-hidden="true">
    {/* Open wooden lid */}
    <path
      d="M 16 28 C 20 8, 100 8, 104 28 Z"
      fill="#92400E"
      stroke="#1E293B"
      strokeWidth="2.3"
      strokeLinejoin="round"
    />
    <path d="M 24 28 C 27 14, 93 14, 96 28 Z" fill="#451A03" />
    {/* Chest box */}
    <rect
      x="14"
      y="28"
      width="92"
      height="38"
      rx="5"
      fill={highlighted ? '#D97706' : '#B45309'}
      stroke="#1E293B"
      strokeWidth="2.4"
    />
    {/* Brass bands & lock */}
    <rect x="28" y="28" width="8" height="38" fill="#FBBF24" stroke="#1E293B" strokeWidth="1.7" />
    <rect x="84" y="28" width="8" height="38" fill="#FBBF24" stroke="#1E293B" strokeWidth="1.7" />
    <rect x="52" y="34" width="16" height="14" rx="3" fill="#FDE047" stroke="#1E293B" strokeWidth="2" />
    <circle cx="60" cy="40" r="2.2" fill="#1E293B" />
    <line x1="60" y1="42" x2="60" y2="45" stroke="#1E293B" strokeWidth="2" strokeLinecap="round" />
    <text x="60" y="61" textAnchor="middle" fontSize="9.5" fontWeight="800" fill="#FFFBEB">
      {ownerName}
    </text>
  </svg>
);

export const BeanBagBucketSvg: React.FC<{
  value: number;
  count: number;
  highlighted?: boolean;
}> = ({ value, count, highlighted = false }) => (
  <svg viewBox="0 0 112 96" className="w-24 h-20 mx-auto select-none" aria-hidden="true">
    {/* Stacked bean-bags peeking out top */}
    {Array.from({ length: Math.min(3, count) }).map((_, i) => (
      <rect
        key={i}
        x={28 + i * 16}
        y={10 + (i % 2) * 3}
        width="26"
        height="16"
        rx="6"
        fill={i % 2 === 0 ? '#0D9488' : '#F59E0B'}
        stroke="#1E293B"
        strokeWidth="2"
        transform={`rotate(${(i - 1) * 8} ${41 + i * 16} 18)`}
      />
    ))}
    {/* Wire handle */}
    <path d="M 22 30 Q 56 4 90 30" fill="none" stroke="#64748B" strokeWidth="2.4" strokeLinecap="round" />
    {/* Bucket body */}
    <polygon
      points="18,28 94,28 84,86 28,86"
      fill={highlighted ? '#CCFBF1' : count > 0 ? '#FEF3C7' : '#FFFFFF'}
      stroke={highlighted ? '#0D9488' : '#1E293B'}
      strokeWidth="2.5"
      strokeLinejoin="round"
    />
    {/* Rim */}
    <rect x="14" y="24" width="84" height="8" rx="4" fill="#F3F2EE" stroke="#1E293B" strokeWidth="2.2" />
    {/* Score medallion */}
    <circle cx="56" cy="58" r="16" fill="#FFFFFF" stroke="#1E293B" strokeWidth="2" />
    <text x="56" y="64" textAnchor="middle" fontSize="16" fontWeight="800" fill="#1E293B" fontFamily="JetBrains Mono, monospace">
      {value}
    </text>
  </svg>
);

export const BeanBagSvg: React.FC<{ size?: number }> = ({ size = 44 }) => (
  <svg width={size} height={Math.round(size * 0.72)} viewBox="0 0 60 44" aria-hidden="true">
    <path
      d="M 10 14 Q 30 6 50 14 Q 56 26 48 36 Q 30 41 12 36 Q 4 26 10 14 Z"
      fill="#0D9488"
      stroke="#1E293B"
      strokeWidth="2.4"
      strokeLinejoin="round"
    />
    <path d="M 14 22 Q 30 18 46 22" fill="none" stroke="#99F6E4" strokeWidth="2" strokeDasharray="4 3" strokeLinecap="round" />
  </svg>
);

export const BirdNestSvg: React.FC<{ eggs: number; color: string; label: string }> = ({
  eggs,
  color,
  label,
}) => (
  <svg viewBox="0 0 116 74" className="w-28 h-16 mx-auto select-none" aria-hidden="true">
    {/* Speckled eggs */}
    {Array.from({ length: Math.min(9, eggs) }).map((_, i) => {
      const col = i % 5;
      const row = Math.floor(i / 5);
      const cx = 28 + col * 15 + row * 7;
      const cy = 34 - row * 12;
      return (
        <g key={i} className="animate-tile-pop">
          <ellipse cx={cx} cy={cy} rx="7.5" ry="9.5" fill={color} stroke="#1E293B" strokeWidth="1.9" />
          <circle cx={cx - 2} cy={cy - 2} r="1.2" fill="#1E293B" fillOpacity="0.45" />
          <circle cx={cx + 2} cy={cy + 2} r="1.1" fill="#1E293B" fillOpacity="0.45" />
        </g>
      );
    })}
    {/* Woven twig nest */}
    <path
      d="M 14 38 C 16 62, 100 62, 102 38 Q 58 46 14 38 Z"
      fill="#D97706"
      fillOpacity="0.32"
      stroke="#1E293B"
      strokeWidth="2.3"
      strokeLinejoin="round"
    />
    <path d="M 22 47 Q 58 55 94 47 M 28 53 Q 58 59 88 53" fill="none" stroke="#92400E" strokeWidth="2" strokeLinecap="round" />
    <text x="58" y="70" textAnchor="middle" fontSize="10" fontWeight="700" fill="#475569">
      {label}
    </text>
  </svg>
);

export const MonkeyBasketSvg: React.FC<{ nuts: number; color: string; label: string }> = ({
  nuts,
  color,
  label,
}) => (
  <svg viewBox="0 0 116 74" className="w-28 h-16 mx-auto select-none" aria-hidden="true">
    {/* Peanuts / coconuts */}
    {Array.from({ length: Math.min(12, nuts) }).map((_, i) => {
      const col = i % 6;
      const row = Math.floor(i / 6);
      const cx = 24 + col * 13 + row * 6;
      const cy = 36 - row * 10;
      return (
        <ellipse
          key={i}
          cx={cx}
          cy={cy}
          rx="6"
          ry="4.8"
          fill={color}
          stroke="#1E293B"
          strokeWidth="1.7"
        />
      );
    })}
    {/* Woven basket */}
    <polygon points="16,38 100,38 90,60 26,60" fill="#FEF3C7" stroke="#1E293B" strokeWidth="2.3" strokeLinejoin="round" />
    <line x1="20" y1="48" x2="96" y2="48" stroke="#D97706" strokeWidth="1.8" />
    <line x1="40" y1="38" x2="44" y2="60" stroke="#D97706" strokeWidth="1.6" />
    <line x1="58" y1="38" x2="58" y2="60" stroke="#D97706" strokeWidth="1.6" />
    <line x1="76" y1="38" x2="72" y2="60" stroke="#D97706" strokeWidth="1.6" />
    <text x="58" y="71" textAnchor="middle" fontSize="10" fontWeight="700" fill="#475569">
      {label}
    </text>
  </svg>
);

export const BootSvg: React.FC<{
  kind: 'little' | 'middle' | 'big';
  unitWidthPx: number;
}> = ({ kind, unitWidthPx }) => {
  const fill = kind === 'little' ? '#CCFBF1' : kind === 'middle' ? '#FEF3C7' : '#BAE6FD';
  const sole = kind === 'little' ? '#0D9488' : kind === 'middle' ? '#D97706' : '#0284C7';
  const label = kind === 'little' ? 'Little (2)' : kind === 'middle' ? 'Middle (3)' : 'Big (5)';
  return (
    <svg
      width={unitWidthPx}
      height={54}
      viewBox="0 0 100 54"
      preserveAspectRatio="none"
      className="shrink-0 animate-tile-pop"
      aria-label={label}
    >
      <path
        d="M 8 8 H 42 V 28 L 86 30 C 94 31, 95 44, 86 44 H 8 Z"
        fill={fill}
        stroke="#1E293B"
        strokeWidth="2.4"
        strokeLinejoin="round"
      />
      <rect x="7" y="42" width="84" height="7" rx="3" fill={sole} stroke="#1E293B" strokeWidth="2" />
      <line x1="42" y1="16" x2="52" y2="16" stroke="#1E293B" strokeWidth="2" strokeLinecap="round" />
      <line x1="42" y1="22" x2="54" y2="22" stroke="#1E293B" strokeWidth="2" strokeLinecap="round" />
    </svg>
  );
};

export const PetAnimalSvg: React.FC<{ kind: 'puppy' | 'kitten'; size?: number }> = ({
  kind,
  size = 56,
}) => {
  if (kind === 'puppy') {
    return (
      <svg width={size} height={size} viewBox="0 0 64 64" aria-hidden="true">
        {/* Floppy ears */}
        <ellipse cx="14" cy="34" rx="7" ry="14" fill="#92400E" stroke="#1E293B" strokeWidth="2.2" transform="rotate(14 14 34)" />
        <ellipse cx="50" cy="34" rx="7" ry="14" fill="#92400E" stroke="#1E293B" strokeWidth="2.2" transform="rotate(-14 50 34)" />
        {/* Head */}
        <circle cx="32" cy="33" r="19" fill="#FDE68A" stroke="#1E293B" strokeWidth="2.3" />
        <ellipse cx="32" cy="39" rx="9" ry="7" fill="#FFFBEB" />
        <circle cx="25" cy="29" r="2.3" fill="#1E293B" />
        <circle cx="39" cy="29" r="2.3" fill="#1E293B" />
        <ellipse cx="32" cy="36" rx="3.8" ry="2.6" fill="#1E293B" />
        <path d="M 28 41 Q 32 45 36 41" fill="none" stroke="#1E293B" strokeWidth="2" strokeLinecap="round" />
      </svg>
    );
  }
  return (
    <svg width={size} height={size} viewBox="0 0 64 64" aria-hidden="true">
      <polygon points="15,28 13,10 27,20" fill="#FED7AA" stroke="#1E293B" strokeWidth="2.2" strokeLinejoin="round" />
      <polygon points="49,28 51,10 37,20" fill="#FED7AA" stroke="#1E293B" strokeWidth="2.2" strokeLinejoin="round" />
      <circle cx="32" cy="35" r="18" fill="#FED7AA" stroke="#1E293B" strokeWidth="2.3" />
      <circle cx="25" cy="33" r="2.2" fill="#1E293B" />
      <circle cx="39" cy="33" r="2.2" fill="#1E293B" />
      <polygon points="29.5,37 34.5,37 32,40" fill="#FB7185" />
      <path d="M 28 42 Q 32 45 36 42" fill="none" stroke="#1E293B" strokeWidth="1.8" strokeLinecap="round" />
    </svg>
  );
};

export const ColaCanStackSvg: React.FC<{ cans: number }> = ({ cans }) => {
  const fullLitres = Math.floor(cans / 3);
  return (
    <div className="h-full flex flex-col items-center justify-center gap-2.5 rounded-2xl border border-stone-200 bg-[#FAF9F6] px-4 py-4">
      <div className="flex items-end gap-1.5" aria-hidden="true">
        {[0, 1, 2].map((idx) => (
          <svg key={idx} width="26" height="38" viewBox="0 0 28 40">
            <rect x="4" y="5" width="20" height="31" rx="4" fill="#E11D48" stroke="#1E293B" strokeWidth="2" />
            <ellipse cx="14" cy="6" rx="9" ry="2.5" fill="#E2E8F0" stroke="#1E293B" strokeWidth="1.6" />
            <path d="M 6 19 Q 14 14 22 19 Q 14 24 6 19 Z" fill="#FFFFFF" />
          </svg>
        ))}
        <span className="font-mono text-xs font-bold text-slate-600 pb-2 px-1">≈ 1 L</span>
      </div>
      <div className="text-xs text-slate-600 font-medium text-center">
        3 cans (3 × 330 ml = 990 ml) ≈ 1 litre · Your guess ≈{' '}
        <span className="font-mono font-bold text-slate-900 tabular-nums">{fullLitres} L</span>
      </div>
    </div>
  );
};

export const ShapeGlyphSvg: React.FC<{
  glyph: string;
  size?: number;
}> = ({ glyph, size = 30 }) => {
  if (glyph === '●') {
    return (
      <svg width={size} height={size} viewBox="0 0 36 36" aria-label="Circle">
        <circle cx="18" cy="18" r="12" fill="#CCFBF1" stroke="#0F766E" strokeWidth="2.6" />
      </svg>
    );
  }
  if (glyph === '■') {
    return (
      <svg width={size} height={size} viewBox="0 0 36 36" aria-label="Square">
        <rect x="6" y="6" width="24" height="24" rx="4" fill="#FEF3C7" stroke="#B45309" strokeWidth="2.6" />
      </svg>
    );
  }
  if (glyph === '▲') {
    return (
      <svg width={size} height={size} viewBox="0 0 36 36" aria-label="Triangle">
        <polygon points="18,5 32,30 4,30" fill="#BAE6FD" stroke="#0369A1" strokeWidth="2.6" strokeLinejoin="round" />
      </svg>
    );
  }
  return (
    <svg width={size} height={size} viewBox="0 0 36 36" aria-label="Star">
      <polygon
        points="18,4 22,13 32,14 24.5,21 26.5,31 18,26 9.5,31 11.5,21 4,14 14,13"
        fill="#FFE4E6"
        stroke="#BE123C"
        strokeWidth="2.4"
        strokeLinejoin="round"
      />
    </svg>
  );
};

export const TactileDialStepper: React.FC<{
  label: string;
  value: number;
  unit?: string;
  min: number;
  max: number;
  smallStep?: number;
  bigStep?: number;
  onChange: (next: number) => void;
  helperText?: string;
  quickPicks?: number[];
}> = ({
  label,
  value,
  unit = '',
  min,
  max,
  smallStep = 1,
  bigStep,
  onChange,
  helperText,
  quickPicks,
}) => {
  const clamp = (n: number) => Math.max(min, Math.min(max, n));
  return (
    <div className="rounded-2xl border border-stone-200 bg-white p-4 shadow-sm space-y-3">
      <div className="text-center">
        <div className="text-xs font-bold uppercase tracking-wider text-slate-500">{label}</div>
        <div className="mt-1 font-mono text-3xl sm:text-4xl font-extrabold text-slate-900 tabular-nums">
          {value}
          {unit ? <span className="ml-1.5 text-lg font-bold text-slate-500">{unit}</span> : null}
        </div>
      </div>

      <div className="flex flex-wrap items-center justify-center gap-2">
        {bigStep ? (
          <button
            type="button"
            onClick={() => onChange(clamp(value - bigStep))}
            disabled={value <= min}
            className="tactile-btn min-h-[44px] min-w-[56px] px-3 rounded-xl border border-stone-300 bg-[#FAF9F6] font-mono text-sm font-bold text-slate-800 hover:border-slate-500 disabled:opacity-40"
          >
            −{bigStep}
          </button>
        ) : null}
        <button
          type="button"
          onClick={() => onChange(clamp(value - smallStep))}
          disabled={value <= min}
          className="tactile-btn min-h-[44px] min-w-[52px] px-3.5 rounded-xl border-2 border-slate-300 bg-white font-mono text-base font-bold text-slate-900 hover:border-teal-600 disabled:opacity-40"
        >
          −{smallStep}
        </button>
        <button
          type="button"
          onClick={() => onChange(clamp(value + smallStep))}
          disabled={value >= max}
          className="tactile-btn min-h-[44px] min-w-[52px] px-3.5 rounded-xl border-2 border-slate-300 bg-white font-mono text-base font-bold text-slate-900 hover:border-teal-600 disabled:opacity-40"
        >
          +{smallStep}
        </button>
        {bigStep ? (
          <button
            type="button"
            onClick={() => onChange(clamp(value + bigStep))}
            disabled={value >= max}
            className="tactile-btn min-h-[44px] min-w-[56px] px-3 rounded-xl border border-stone-300 bg-[#FAF9F6] font-mono text-sm font-bold text-slate-800 hover:border-slate-500 disabled:opacity-40"
          >
            +{bigStep}
          </button>
        ) : null}
      </div>

      {quickPicks && quickPicks.length > 0 && (
        <div className="flex flex-wrap items-center justify-center gap-1.5 pt-1">
          {quickPicks.map((qp) => (
            <button
              key={qp}
              type="button"
              onClick={() => onChange(clamp(qp))}
              className={`tactile-btn min-h-[36px] px-2.5 rounded-lg border font-mono text-xs font-bold tabular-nums ${
                value === qp
                  ? 'border-teal-600 bg-teal-50 text-teal-800'
                  : 'border-stone-200 bg-[#FAF9F6] text-slate-600 hover:border-slate-400'
              }`}
            >
              {qp}
            </button>
          ))}
        </div>
      )}

      {helperText && (
        <div className="rounded-xl bg-[#F3F2EE] px-3 py-2 text-center font-mono text-xs font-semibold text-slate-700">
          {helperText}
        </div>
      )}
    </div>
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
  const id = puzzle.id;

  // Bowling / Bean-bag Buckets
  if (id.includes('bowling') || mode === 'bowling' || mode === 'repeat_throws') {
    return (
      <svg width={size} height={size} viewBox="0 0 48 48" aria-hidden="true" className="shrink-0">
        <rect x="2" y="2" width="44" height="44" rx="11" fill="#F0FDFA" stroke="#E5E7EB" strokeWidth="1.5" />
        <polygon points="14,16 34,16 31,37 17,37" fill="#FEF3C7" stroke="#1E293B" strokeWidth="2.1" strokeLinejoin="round" />
        <circle cx="24" cy="27" r="5" fill="#FFFFFF" stroke="#0D9488" strokeWidth="1.8" />
        <path d="M 16 14 Q 24 7 32 14" fill="none" stroke="#1E293B" strokeWidth="2" strokeLinecap="round" />
      </svg>
    );
  }

  // Kieron's Cats
  if (id.includes('cat') || mode === 'cats') {
    return (
      <svg width={size} height={size} viewBox="0 0 48 48" aria-hidden="true" className="shrink-0">
        <rect x="2" y="2" width="44" height="44" rx="11" fill="#FFFBEB" stroke="#E5E7EB" strokeWidth="1.5" />
        <polygon points="14,22 13,12 21,18" fill="#FDBA74" stroke="#1E293B" strokeWidth="2" strokeLinejoin="round" />
        <polygon points="34,22 35,12 27,18" fill="#FDBA74" stroke="#1E293B" strokeWidth="2" strokeLinejoin="round" />
        <circle cx="24" cy="27" r="11" fill="#FDBA74" stroke="#1E293B" strokeWidth="2.1" />
        <circle cx="20" cy="26" r="1.6" fill="#1E293B" />
        <circle cx="28" cy="26" r="1.6" fill="#1E293B" />
        <polygon points="22.5,29 25.5,29 24,31" fill="#FB7185" />
      </svg>
    );
  }

  // Vault Safe / Detective
  if (m === 'remainder_detective') {
    return (
      <svg width={size} height={size} viewBox="0 0 48 48" aria-hidden="true" className="shrink-0">
        <rect x="2" y="2" width="44" height="44" rx="11" fill="#F3F2EE" stroke="#E5E7EB" strokeWidth="1.5" />
        <rect x="10" y="10" width="28" height="28" rx="6" fill="#FEF3C7" stroke="#1E293B" strokeWidth="2.2" />
        <circle cx="24" cy="24" r="8" fill="#FFFFFF" stroke="#1E293B" strokeWidth="2" />
        <line x1="24" y1="18" x2="24" y2="30" stroke="#0D9488" strokeWidth="2" strokeLinecap="round" />
        <line x1="18" y1="24" x2="30" y2="24" stroke="#0D9488" strokeWidth="2" strokeLinecap="round" />
      </svg>
    );
  }

  // Pirate Treasure / Gems
  if (mode === 'jewel_split') {
    return (
      <svg width={size} height={size} viewBox="0 0 48 48" aria-hidden="true" className="shrink-0">
        <rect x="2" y="2" width="44" height="44" rx="11" fill="#FFFBEB" stroke="#E5E7EB" strokeWidth="1.5" />
        <polygon points="15,15 33,15 39,23 24,38 9,23" fill="#BAE6FD" stroke="#1E293B" strokeWidth="2.1" strokeLinejoin="round" />
        <line x1="9" y1="23" x2="39" y2="23" stroke="#1E293B" strokeWidth="1.6" />
      </svg>
    );
  }

  // Gold Bars / Sandcastles / Café / Presents
  if (mode === 'gold_bars' || mode === 'sandcastles' || mode === 'presents' || mode === 'francos_cafe') {
    return (
      <svg width={size} height={size} viewBox="0 0 48 48" aria-hidden="true" className="shrink-0">
        <rect x="2" y="2" width="44" height="44" rx="11" fill="#FFFBEB" stroke="#E5E7EB" strokeWidth="1.5" />
        <polygon points="9,35 14,24 34,24 39,35" fill="#FBBF24" stroke="#1E293B" strokeWidth="2" strokeLinejoin="round" />
        <polygon points="13,24 17,15 31,15 35,24" fill="#FDE047" stroke="#1E293B" strokeWidth="2" strokeLinejoin="round" />
      </svg>
    );
  }

  // Cola Bathtub / Crowd / Boot / Pet Shop
  if (mode === 'cola_bath' || mode === 'crowd_sample' || mode === 'boot_sizes' || mode === 'pet_shop') {
    return (
      <svg width={size} height={size} viewBox="0 0 48 48" aria-hidden="true" className="shrink-0">
        <rect x="2" y="2" width="44" height="44" rx="11" fill="#F0F9FF" stroke="#E5E7EB" strokeWidth="1.5" />
        <circle cx="21" cy="21" r="10" fill="#FFFFFF" stroke="#1E293B" strokeWidth="2.2" />
        <circle cx="21" cy="21" r="6" fill="#CCFBF1" />
        <line x1="28.5" y1="28.5" x2="38" y2="38" stroke="#D97706" strokeWidth="3.8" strokeLinecap="round" />
      </svg>
    );
  }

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

  // Crew Builder (Animals, Rockets, Fish, Ducks)
  if (m === 'crew_builder') {
    return (
      <svg width={size} height={size} viewBox="0 0 48 48" aria-hidden="true" className="shrink-0">
        <rect x="2" y="2" width="44" height="44" rx="11" fill="#F0FDFA" stroke="#E5E7EB" strokeWidth="1.5" />
        <circle cx="17" cy="20" r="6" fill="#CCFBF1" stroke="#1E293B" strokeWidth="2" />
        <circle cx="31" cy="20" r="6" fill="#FEF3C7" stroke="#1E293B" strokeWidth="2" />
        <circle cx="24" cy="31" r="6" fill="#BAE6FD" stroke="#1E293B" strokeWidth="2" />
      </svg>
    );
  }

  // Logic / Story / River / Graph / Bus
  if (m === 'logic_sim' || mode === 'neighbours_graph' || mode === 'path_climb' || mode === 'sleigh_ride') {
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

  // Number Tiles / Abacus / Cards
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
