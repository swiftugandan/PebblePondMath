import React from 'react';
import type { AvatarId, MathStrand, StickMood } from '../types';

export const AVATAR_OPTIONS: { id: AvatarId; label: string; tagline: string }[] = [
  { id: 'goofy_fish', label: 'Pebble Fish', tagline: 'Friendly pond thinker' },
  { id: 'stick_hopper', label: 'Stick Hopper', tagline: 'Bouncy stone jumper' },
  { id: 'detective_doodle', label: 'Detective Dan', tagline: 'Clue-hunting sleuth' },
  { id: 'space_tripod', label: 'Zeno Tripod', tagline: 'Three-legged alien' },
  { id: 'noodle_runner', label: 'Noodle Runner', tagline: 'Eraser-dodging sprinter' },
  { id: 'roller_sprout', label: 'Roller Sprout', tagline: 'Pebble-rolling pal' },
];

interface StickCharacterProps {
  avatar: AvatarId;
  mood?: StickMood;
  size?: number;
  className?: string;
}

export const StickCharacter: React.FC<StickCharacterProps> = ({
  avatar,
  mood = 'idle',
  size = 76,
  className = '',
}) => {
  const animClass =
    mood === 'celebrate' || mood === 'hop'
      ? 'animate-hop'
      : mood === 'happy'
        ? 'animate-wiggle'
        : 'animate-bob';

  const renderMouth = (cx: number, cy: number) => {
    if (mood === 'celebrate' || mood === 'happy') {
      return (
        <path
          d={`M ${cx - 6} ${cy} Q ${cx} ${cy + 7} ${cx + 6} ${cy}`}
          fill="none"
          stroke="#1E293B"
          strokeWidth="2.4"
          strokeLinecap="round"
        />
      );
    }
    if (mood === 'oops') {
      return (
        <circle
          cx={cx}
          cy={cy + 2}
          r="3.2"
          fill="none"
          stroke="#E11D48"
          strokeWidth="2.2"
        />
      );
    }
    if (mood === 'thinking') {
      return (
        <path
          d={`M ${cx - 4} ${cy + 2} Q ${cx} ${cy} ${cx + 5} ${cy + 3}`}
          fill="none"
          stroke="#1E293B"
          strokeWidth="2.2"
          strokeLinecap="round"
        />
      );
    }
    return (
      <path
        d={`M ${cx - 4.5} ${cy} Q ${cx} ${cy + 4} ${cx + 5} ${cy - 0.5}`}
        fill="none"
        stroke="#1E293B"
        strokeWidth="2.2"
        strokeLinecap="round"
      />
    );
  };

  if (avatar === 'goofy_fish') {
    const fishMouth =
      mood === 'celebrate' || mood === 'happy' ? (
        <path
          d="M 66 52 Q 71 57.5 76 51"
          fill="none"
          stroke="#1E293B"
          strokeWidth="2.4"
          strokeLinecap="round"
        />
      ) : mood === 'oops' ? (
        <circle cx="72" cy="52" r="2.8" fill="none" stroke="#E11D48" strokeWidth="2.2" />
      ) : mood === 'thinking' ? (
        <path
          d="M 67 53 Q 71 51 75 53"
          fill="none"
          stroke="#1E293B"
          strokeWidth="2.2"
          strokeLinecap="round"
        />
      ) : (
        <path
          d="M 67 52 Q 71.5 55.5 75.5 51.5"
          fill="none"
          stroke="#1E293B"
          strokeWidth="2.2"
          strokeLinecap="round"
        />
      );

    return (
      <svg
        width={size}
        height={size}
        viewBox="0 0 96 96"
        className={`${animClass} ${className}`}
        aria-label="Pebble Fish pond mascot"
      >
        {/* Tiny doodle bubbles */}
        <circle cx="83" cy="28" r="3.2" fill="#E0F2FE" stroke="#0284C7" strokeWidth="1.8" />
        <circle cx="88" cy="18" r="2" fill="#E0F2FE" stroke="#0284C7" strokeWidth="1.6" />

        {/* Celebrate sparkles */}
        {mood === 'celebrate' && (
          <g stroke="#D97706" strokeWidth="2.2" strokeLinecap="round">
            <path d="M 20 20 L 24 24 M 24 20 L 20 24" />
            <path d="M 70 15 L 74 19 M 74 15 L 70 19" />
          </g>
        )}

        {/* Dorsal (top) fin */}
        <path
          d="M 38 31 C 41 18, 54 18, 58 30"
          fill="#FEF3C7"
          stroke="#1E293B"
          strokeWidth="2.6"
          strokeLinecap="round"
          strokeLinejoin="round"
        />

        {/* Small lower pelvic fin */}
        <path
          d="M 41 63 C 39 70, 46 72, 51 64"
          fill="#CCFBF1"
          stroke="#1E293B"
          strokeWidth="2.4"
          strokeLinecap="round"
          strokeLinejoin="round"
        />

        {/* Flowing forked tail fin */}
        <path
          d="M 27 48 C 20 38, 13 32, 9 34 C 13 42, 14 46, 15 48 C 14 50, 13 54, 9 62 C 13 64, 20 58, 27 48 Z"
          fill="#CCFBF1"
          stroke="#1E293B"
          strokeWidth="2.8"
          strokeLinejoin="round"
        />

        {/* Plump sketched fish body */}
        <path
          d="M 25 48 C 30 27, 67 26, 79 47 C 68 68, 30 68, 25 48 Z"
          fill="#FFFFFF"
          stroke="#1E293B"
          strokeWidth="2.8"
          strokeLinecap="round"
          strokeLinejoin="round"
        />

        {/* Soft gill curve & dainty scale ticks */}
        <path
          d="M 55 37 C 51 44, 51 52, 55 59"
          fill="none"
          stroke="#94A3B8"
          strokeWidth="2"
          strokeLinecap="round"
        />
        <path
          d="M 41 43 Q 44 47 41 51 M 34 45 Q 37 48 34 51"
          fill="none"
          stroke="#CBD5E1"
          strokeWidth="2"
          strokeLinecap="round"
        />

        {/* Side pectoral fin */}
        <path
          d="M 47 49 C 40 51, 39 58, 45 58 C 50 58, 51 52, 47 49 Z"
          fill="#FEF3C7"
          stroke="#1E293B"
          strokeWidth="2.2"
          strokeLinejoin="round"
        />

        {/* Friendly expressive side-profile eye with highlight */}
        <circle cx="65" cy="43" r="5.4" fill="#FFFFFF" stroke="#1E293B" strokeWidth="2.3" />
        <circle cx="66.5" cy="43" r="2.7" fill="#1E293B" />
        <circle cx="67.5" cy="41.7" r="1" fill="#FFFFFF" />

        {/* Warm cheek dot & mouth */}
        <circle cx="61" cy="52" r="2.8" fill="#FDE68A" />
        {fishMouth}

        {/* Gentle pond ripples underneath */}
        <path
          d="M 20 77 Q 34 73 48 77 T 76 77"
          fill="none"
          stroke="#38BDF8"
          strokeWidth="2.2"
          strokeLinecap="round"
        />
        <path
          d="M 31 83 Q 48 80 65 83"
          fill="none"
          stroke="#BAE6FD"
          strokeWidth="2"
          strokeLinecap="round"
        />
      </svg>
    );
  }

  if (avatar === 'space_tripod') {
    return (
      <svg
        width={size}
        height={size}
        viewBox="0 0 96 96"
        className={`${animClass} ${className}`}
        aria-label="Zeno Tripod stick alien"
      >
        {/* Antennae */}
        <path d="M 40 24 L 33 11 M 56 24 L 63 11" stroke="#1E293B" strokeWidth="2.6" strokeLinecap="round" />
        <circle cx="32" cy="10" r="3.2" fill="#0D9488" stroke="#1E293B" strokeWidth="2" />
        <circle cx="64" cy="10" r="3.2" fill="#D97706" stroke="#1E293B" strokeWidth="2" />
        {/* Head/Body dome */}
        <ellipse cx="48" cy="40" rx="18" ry="16" fill="#E0F2FE" stroke="#1E293B" strokeWidth="2.8" />
        {/* Three goofy eyes */}
        <circle cx="40" cy="37" r="2.8" fill="#1E293B" />
        <circle cx="48" cy="34" r="3.4" fill="#FFFFFF" stroke="#1E293B" strokeWidth="2" />
        <circle cx="48" cy="34" r="1.4" fill="#1E293B" />
        <circle cx="56" cy="37" r="2.8" fill="#1E293B" />
        {renderMouth(48, 45)}
        {/* Waving stick arms */}
        <path
          d={mood === 'celebrate' ? 'M 31 44 L 16 28 M 65 44 L 80 28' : 'M 31 44 L 19 52 M 65 44 L 77 36'}
          stroke="#1E293B"
          strokeWidth="2.8"
          strokeLinecap="round"
        />
        {/* 3 Tripod legs! */}
        <path
          d="M 38 55 L 28 82 L 34 82 M 48 56 L 48 84 L 54 84 M 58 55 L 68 82 L 74 82"
          fill="none"
          stroke="#1E293B"
          strokeWidth="2.8"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </svg>
    );
  }

  // Humanoid goofy stick figures: stick_hopper, detective_doodle, noodle_runner, roller_sprout
  const armsPath =
    mood === 'celebrate'
      ? 'M 48 48 L 24 30 M 48 48 L 72 30'
      : mood === 'thinking'
        ? 'M 48 48 L 32 56 M 48 48 L 62 36 L 56 32'
        : mood === 'hop'
          ? 'M 48 47 L 26 38 M 48 47 L 70 36'
          : 'M 48 48 L 28 56 M 48 48 L 70 42';

  const legsPath =
    mood === 'hop' || mood === 'celebrate'
      ? 'M 48 64 L 32 76 L 38 82 M 48 64 L 64 74 L 60 82'
      : 'M 48 64 L 36 84 L 42 84 M 48 64 L 60 84 L 66 84';

  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 96 96"
      className={`${animClass} ${className}`}
      aria-label={`${avatar} stick figure`}
    >
      {/* Accessory per avatar */}
      {avatar === 'detective_doodle' && (
        <g>
          <path d="M 33 19 L 63 19" stroke="#1E293B" strokeWidth="3" strokeLinecap="round" />
          <path d="M 38 19 C 38 10, 58 10, 58 19" fill="#FEF3C7" stroke="#1E293B" strokeWidth="2.5" />
          {/* Magnifying glass */}
          <circle cx="74" cy="40" r="7" fill="#E0F2FE" stroke="#1E293B" strokeWidth="2.4" />
          <path d="M 69 45 L 64 51" stroke="#1E293B" strokeWidth="2.6" strokeLinecap="round" />
        </g>
      )}
      {avatar === 'noodle_runner' && (
        <path
          d="M 34 22 L 62 22 L 74 17 M 62 22 L 72 26"
          fill="none"
          stroke="#0D9488"
          strokeWidth="3"
          strokeLinecap="round"
        />
      )}
      {avatar === 'roller_sprout' && (
        <g>
          <path d="M 48 16 L 48 8" stroke="#0D9488" strokeWidth="2.6" strokeLinecap="round" />
          <path d="M 48 11 C 40 4, 34 10, 42 14" fill="#CCFBF1" stroke="#1E293B" strokeWidth="2" />
          <path d="M 48 11 C 56 4, 62 10, 54 14" fill="#CCFBF1" stroke="#1E293B" strokeWidth="2" />
        </g>
      )}
      {avatar === 'stick_hopper' && (
        <path d="M 44 16 C 46 10, 51 9, 53 15" fill="none" stroke="#1E293B" strokeWidth="2.5" strokeLinecap="round" />
      )}

      {/* Goofy round sketch head */}
      <circle cx="48" cy="29" r="13.5" fill="#FFFFFF" stroke="#1E293B" strokeWidth="2.8" />
      {/* Uneven expressive goofy eyes */}
      <circle cx="43" cy="27" r="2.6" fill="#1E293B" />
      <circle cx="53.5" cy="26.5" r="3.4" fill="#FFFFFF" stroke="#1E293B" strokeWidth="2" />
      <circle cx="54" cy="26.5" r="1.4" fill="#1E293B" />
      {renderMouth(48, 34)}

      {/* Spine */}
      <path d="M 48 42.5 L 48 64" stroke="#1E293B" strokeWidth="3" strokeLinecap="round" />
      {/* Arms */}
      <path d={armsPath} fill="none" stroke="#1E293B" strokeWidth="2.8" strokeLinecap="round" strokeLinejoin="round" />
      {/* Legs */}
      <path d={legsPath} fill="none" stroke="#1E293B" strokeWidth="2.8" strokeLinecap="round" strokeLinejoin="round" />

      {/* Sparkles when celebrating */}
      {mood === 'celebrate' && (
        <g stroke="#D97706" strokeWidth="2.2" strokeLinecap="round">
          <path d="M 18 20 L 22 24 M 22 20 L 18 24" />
          <path d="M 76 18 L 80 22 M 80 18 L 76 22" />
        </g>
      )}
    </svg>
  );
};

/** Hand-sketched strand doodle icons */
export const StrandSketchIcon: React.FC<{ strand: MathStrand; size?: number }> = ({
  strand,
  size = 24,
}) => {
  if (strand === 'money') {
    return (
      <svg width={size} height={size} viewBox="0 0 28 28" aria-hidden="true">
        <circle cx="14" cy="14" r="10.5" fill="#FEF3C7" stroke="#1E293B" strokeWidth="2" />
        <text x="14" y="18" textAnchor="middle" fontSize="11" fontWeight="700" fill="#1E293B" fontFamily="monospace">
          p
        </text>
      </svg>
    );
  }
  if (strand === 'shape') {
    return (
      <svg width={size} height={size} viewBox="0 0 28 28" aria-hidden="true">
        <polygon points="14,3 25,23 3,23" fill="#CCFBF1" stroke="#1E293B" strokeWidth="2" strokeLinejoin="round" />
        <line x1="14" y1="3" x2="14" y2="23" stroke="#0D9488" strokeWidth="1.6" strokeDasharray="2 2" />
      </svg>
    );
  }
  if (strand === 'logic') {
    return (
      <svg width={size} height={size} viewBox="0 0 28 28" aria-hidden="true">
        <circle cx="12" cy="12" r="7.5" fill="#E0F2FE" stroke="#1E293B" strokeWidth="2" />
        <path d="M 18 18 L 25 25" stroke="#1E293B" strokeWidth="2.6" strokeLinecap="round" />
      </svg>
    );
  }
  return (
    <svg width={size} height={size} viewBox="0 0 28 28" aria-hidden="true">
      <rect x="4" y="4" width="20" height="20" rx="4" fill="#F1F5F9" stroke="#1E293B" strokeWidth="2" />
      <text x="14" y="18" textAnchor="middle" fontSize="11" fontWeight="700" fill="#1E293B" fontFamily="monospace">
        12
      </text>
    </svg>
  );
};

/** Sketched UK coin SVG */
export const UkCoinSketch: React.FC<{ pence: number; size?: number; selected?: boolean }> = ({
  pence,
  size = 48,
  selected = false,
}) => {
  const isCopper = pence <= 2;
  const isHex = pence === 20 || pence === 50;
  const fill = isCopper ? '#FDE68A' : '#E2E8F0';
  const stroke = selected ? '#0D9488' : '#1E293B';
  return (
    <svg width={size} height={size} viewBox="0 0 56 56" aria-label={`${pence}p coin`}>
      {isHex ? (
        <polygon
          points="28,4 46,12 52,30 41,49 15,49 4,30 10,12"
          fill={fill}
          stroke={stroke}
          strokeWidth={selected ? 3.2 : 2.4}
          strokeLinejoin="round"
        />
      ) : (
        <circle
          cx="28"
          cy="28"
          r="23"
          fill={fill}
          stroke={stroke}
          strokeWidth={selected ? 3.2 : 2.4}
        />
      )}
      <text
        x="28"
        y="33"
        textAnchor="middle"
        fontSize="15"
        fontWeight="700"
        fill="#1E293B"
        fontFamily="JetBrains Mono, monospace"
      >
        {pence}p
      </text>
    </svg>
  );
};
