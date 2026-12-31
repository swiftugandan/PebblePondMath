import React from 'react';
import type { AvatarId, MiniGameId } from '../../types';

export interface ArcadeGameMeta {
  id: MiniGameId;
  title: string;
  tagline: string;
  controlShort: string;
  howToPlay: string;
  scoreUnit: string;
  accent: string;
  mascotAvatar: AvatarId;
}

export const GOOFY_MINI_GAMES: ArcadeGameMeta[] = [
  {
    id: 'stepping_stones',
    title: 'Stepping Stones',
    tagline: 'Hold to wind up, release to leap dead-center onto river stones for combos.',
    controlShort: 'Hold & release',
    howToPlay: 'Press and hold anywhere (or Space) to charge your jump, then release to land on the next stone.',
    scoreUnit: 'pts',
    accent: '#0284C7',
    mascotAvatar: 'stick_hopper',
  },
  {
    id: 'hop_across',
    title: 'Hop Across',
    tagline: 'Dart across doodle roads and drifting pond logs before the giant pink eraser rubs out the page.',
    controlShort: 'Tap or arrows',
    howToPlay: 'Tap / Space / Up to hop forward. Swipe or use Left / Right keys to sidestep around traffic and onto logs.',
    scoreUnit: 'rows',
    accent: '#E11D48',
    mascotAvatar: 'noodle_runner',
  },
  {
    id: 'keep_rolling',
    title: 'Keep Rolling',
    tagline: 'Roll up smaller sketchbook doodles to grow huge while outrunning the avalanche.',
    controlShort: 'Drag or left / right',
    howToPlay: 'Drag left/right on the slope (or use Left / Right keys) to scoop up smaller items and dodge giant ones.',
    scoreUnit: 'pts',
    accent: '#0D9488',
    mascotAvatar: 'roller_sprout',
  },
  {
    id: 'keep_it_up',
    title: 'Keep It Up',
    tagline: 'Dash underneath the bouncy balloon and keep bopping it off the notebook floor.',
    controlShort: 'Move & tap',
    howToPlay: 'Move your pointer or finger (or Left / Right keys) to sprint under the balloon—tap or press Space to jump-bop.',
    scoreUnit: 'bops',
    accent: '#D97706',
    mascotAvatar: 'goofy_fish',
  },
  {
    id: 'paper_glider',
    title: 'Paper Glider',
    tagline: 'Glide through cosy sketchbook rooms and gold rings—climb too long and you stall!',
    controlShort: 'Hold to climb',
    howToPlay: 'Hold anywhere (or Space / Up) to climb, and release to dive and regain airspeed. Fly through gold rings for +3.',
    scoreUnit: 'pts',
    accent: '#0F766E',
    mascotAvatar: 'space_tripod',
  },
  {
    id: 'chop_stack',
    title: 'Chop Stack',
    tagline: 'Drop swaying wooden planks onto your tower—whatever hangs over gets sliced clean off.',
    controlShort: 'Tap to drop',
    howToPlay: 'Tap anywhere (or Space) when the gliding plank lines up above your stack. Perfect drops keep full width!',
    scoreUnit: 'planks',
    accent: '#B45309',
    mascotAvatar: 'detective_doodle',
  },
];

export function getArcadeGameMeta(id: MiniGameId): ArcadeGameMeta {
  return GOOFY_MINI_GAMES.find((g) => g.id === id) ?? GOOFY_MINI_GAMES[0];
}

/** Custom hand-drawn sketchbook SVG scene thumbnail for each of the 6 Goofy Fish games */
export const ArcadeGameThumbnail: React.FC<{ gameId: MiniGameId }> = ({ gameId }) => {
  return (
    <div className="relative w-full aspect-[16/9] rounded-xl overflow-hidden border border-slate-200 bg-[#FAF9F6]">
      <svg
        viewBox="0 0 320 180"
        className="w-full h-full block"
        role="img"
        aria-label={getArcadeGameMeta(gameId).title}
      >
        {/* Subtle notebook dot grid */}
        <defs>
          <pattern
            id={`dots_${gameId}`}
            x="0"
            y="0"
            width="20"
            height="20"
            patternUnits="userSpaceOnUse"
          >
            <circle cx="10" cy="10" r="1" fill="#D6D3CB" />
          </pattern>
        </defs>
        <rect width="320" height="180" fill="#FAF9F6" />
        <rect width="320" height="180" fill={`url(#dots_${gameId})`} />

        {gameId === 'stepping_stones' && (
          <g stroke="#1E293B" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round">
            {/* Pond water */}
            <rect x="0" y="108" width="320" height="72" fill="#E0F2FE" stroke="none" />
            <path d="M12 126 Q28 120 44 126 T76 126 T108 126" fill="none" stroke="#7DD3FC" strokeWidth="2" />
            <path d="M190 156 Q208 150 226 156 T262 156 T298 156" fill="none" stroke="#7DD3FC" strokeWidth="2" />
            {/* Stones */}
            <ellipse cx="76" cy="138" rx="34" ry="15" fill="#FFFFFF" />
            <ellipse cx="222" cy="136" rx="40" ry="17" fill="#FFFFFF" />
            <ellipse cx="222" cy="136" rx="14" ry="6" fill="#FEF3C7" stroke="#D97706" strokeWidth="1.8" />
            {/* Dotted parabolic arc */}
            <path
              d="M84 96 Q152 24 220 116"
              fill="none"
              stroke="#0D9488"
              strokeWidth="2.2"
              strokeDasharray="5 5"
            />
            {/* Jumping stick figure */}
            <g transform="translate(136, 62)">
              <circle cx="0" cy="-14" r="9" fill="#FFFFFF" />
              <circle cx="-2.5" cy="-15" r="1.6" fill="#1E293B" stroke="none" />
              <circle cx="3.2" cy="-15.5" r="2.2" fill="#1E293B" stroke="none" />
              <path d="M-3 -11 Q0 -8 3.5 -11" fill="none" strokeWidth="1.8" />
              <path d="M0 -5 L0 11 M0 0 L-12 -8 M0 0 L13 -7 M0 11 L-9 21 M0 11 L10 19" fill="none" />
            </g>
          </g>
        )}

        {gameId === 'hop_across' && (
          <g stroke="#1E293B" strokeWidth="2.3" strokeLinecap="round" strokeLinejoin="round">
            {/* River band */}
            <rect x="0" y="24" width="320" height="38" fill="#E0F2FE" stroke="none" />
            <rect x="44" y="33" width="76" height="20" rx="10" fill="#FDE68A" />
            <rect x="192" y="33" width="84" height="20" rx="10" fill="#FDE68A" />
            {/* Road band */}
            <rect x="0" y="76" width="320" height="44" fill="#F1F5F9" stroke="none" />
            <line x1="0" y1="98" x2="320" y2="98" stroke="#CBD5E1" strokeDasharray="10 10" strokeWidth="2" />
            {/* Doodle car */}
            <g transform="translate(198, 82)">
              <rect x="0" y="8" width="54" height="19" rx="5" fill="#CCFBF1" />
              <path d="M10 8 L17 0 L38 0 L44 8" fill="#FFFFFF" />
              <circle cx="13" cy="27" r="4.5" fill="#1E293B" />
              <circle cx="41" cy="27" r="4.5" fill="#1E293B" />
            </g>
            {/* Stick figure hopping */}
            <g transform="translate(122, 92)">
              <circle cx="0" cy="-12" r="8" fill="#FFFFFF" />
              <circle cx="-2.2" cy="-13" r="1.5" fill="#1E293B" stroke="none" />
              <circle cx="2.8" cy="-13.5" r="2" fill="#1E293B" stroke="none" />
              <path d="M0 -4 L0 10 M0 0 L-10 -6 M0 0 L10 -6 M0 10 L-7 18 M0 10 L7 18" fill="none" />
            </g>
            {/* Giant pink eraser sweeping from bottom */}
            <rect x="18" y="138" width="284" height="30" rx="8" fill="#FDA4AF" stroke="#E11D48" />
            <rect x="18" y="138" width="76" height="30" rx="8" fill="#FFFFFF" stroke="#E11D48" />
            <text
              x="196"
              y="157"
              textAnchor="middle"
              fill="#9F1239"
              stroke="none"
              fontSize="11"
              fontWeight="700"
              fontFamily="Plus Jakarta Sans, sans-serif"
            >
              ERASER CHASE
            </text>
          </g>
        )}

        {gameId === 'keep_rolling' && (
          <g stroke="#1E293B" strokeWidth="2.3" strokeLinecap="round" strokeLinejoin="round">
            {/* Avalanche cloud behind */}
            <path
              d="M0 44 Q28 24 58 38 Q90 16 122 36 Q152 22 184 36 L184 0 L0 0 Z"
              fill="#E2E8F0"
              stroke="#94A3B8"
            />
            {/* Slope line */}
            <line x1="12" y1="150" x2="308" y2="164" stroke="#94A3B8" strokeWidth="2" />
            {/* Stick figure pushing */}
            <g transform="translate(106, 118)">
              <circle cx="4" cy="-18" r="8.5" fill="#FFFFFF" />
              <circle cx="2" cy="-19" r="1.5" fill="#1E293B" stroke="none" />
              <circle cx="7" cy="-19.5" r="2.1" fill="#1E293B" stroke="none" />
              <path d="M2 -10 L-4 8 M0 -4 L18 -2 M-4 8 L-14 22 M-4 8 L6 22" fill="none" />
            </g>
            {/* Giant rolled doodle ball with stuck items */}
            <g transform="translate(168, 118)">
              <circle cx="0" cy="0" r="34" fill="#FEF3C7" />
              <path d="M-12 -8 A14 14 0 1 1 8 12" fill="none" stroke="#D97706" strokeWidth="2.2" />
              {/* Stuck daisy & pencil */}
              <circle cx="-22" cy="-22" r="6" fill="#FFFFFF" />
              <circle cx="-22" cy="-22" r="2.5" fill="#F59E0B" stroke="none" />
              <rect x="20" y="-24" width="20" height="6" rx="2" transform="rotate(35 20 -24)" fill="#CCFBF1" />
            </g>
            {/* Small target doodles ahead */}
            <circle cx="256" cy="144" r="7" fill="#FFFFFF" />
            <circle cx="256" cy="144" r="2.5" fill="#0D9488" stroke="none" />
            <rect x="280" y="138" width="16" height="14" rx="3" fill="#FFFFFF" />
          </g>
        )}

        {gameId === 'keep_it_up' && (
          <g stroke="#1E293B" strokeWidth="2.3" strokeLinecap="round" strokeLinejoin="round">
            {/* Floor line */}
            <line x1="20" y1="156" x2="300" y2="156" stroke="#CBD5E1" strokeDasharray="6 6" />
            {/* Wind swirl */}
            <path d="M36 52 Q58 46 72 54 Q82 60 72 66" fill="none" stroke="#94A3B8" strokeWidth="1.8" />
            {/* Bouncy balloon */}
            <g transform="translate(174, 58)">
              <ellipse cx="0" cy="0" rx="22" ry="26" fill="#FEF3C7" stroke="#D97706" strokeWidth="2.4" />
              <path d="M-8 -10 Q-4 -16 4 -14" fill="none" stroke="#FFFFFF" strokeWidth="2.4" />
              <path d="M0 26 Q-5 36 3 44" fill="none" stroke="#94A3B8" strokeWidth="1.8" />
            </g>
            {/* Bop impact lines */}
            <path d="M150 90 L142 84 M198 90 L206 84" stroke="#0D9488" strokeWidth="2.2" />
            {/* Stick figure reaching up to bop */}
            <g transform="translate(166, 130)">
              <circle cx="0" cy="-22" r="9" fill="#FFFFFF" />
              <circle cx="-2.5" cy="-23" r="1.6" fill="#1E293B" stroke="none" />
              <circle cx="3" cy="-24" r="2.2" fill="#1E293B" stroke="none" />
              <path d="M0 -13 L0 6 M0 -8 L-12 -22 M0 -8 L13 -26 M0 6 L-10 22 M0 6 L11 22" fill="none" />
            </g>
          </g>
        )}

        {gameId === 'paper_glider' && (
          <g stroke="#1E293B" strokeWidth="2.3" strokeLinecap="round" strokeLinejoin="round">
            {/* Book stack obstacle */}
            <rect x="230" y="118" width="54" height="18" rx="3" fill="#FFFFFF" />
            <rect x="224" y="136" width="66" height="18" rx="3" fill="#CCFBF1" />
            <rect x="234" y="154" width="52" height="18" rx="3" fill="#FDE68A" />
            {/* Hanging lamp */}
            <line x1="184" y1="0" x2="184" y2="30" stroke="#94A3B8" />
            <path d="M168 42 Q184 22 200 42 Z" fill="#FEF3C7" />
            {/* Golden bonus ring */}
            <ellipse cx="222" cy="74" rx="10" ry="24" fill="none" stroke="#D97706" strokeWidth="3" />
            {/* Dotted glide trail */}
            <path d="M22 108 Q68 122 110 86" fill="none" stroke="#0D9488" strokeDasharray="5 5" strokeWidth="2" />
            {/* Paper airplane */}
            <g transform="translate(128, 78) rotate(-10)">
              <polygon points="-24,-10 28,0 -20,12 -10,0" fill="#FFFFFF" />
              <line x1="-10" y1="0" x2="28" y2="0" stroke="#0D9488" strokeWidth="1.8" />
            </g>
          </g>
        )}

        {gameId === 'chop_stack' && (
          <g stroke="#1E293B" strokeWidth="2.3" strokeLinecap="round" strokeLinejoin="round">
            {/* Stacked planks */}
            <rect x="92" y="142" width="136" height="22" rx="4" fill="#E2E8F0" />
            <rect x="98" y="118" width="124" height="22" rx="4" fill="#CCFBF1" />
            <rect x="104" y="94" width="110" height="22" rx="4" fill="#FEF3C7" />
            {/* Gliding plank above */}
            <rect x="120" y="54" width="110" height="22" rx="4" fill="#FFFFFF" />
            {/* Chopped falling overhang piece */}
            <g transform="translate(244, 96) rotate(24)">
              <rect x="0" y="0" width="24" height="20" rx="3" fill="#FDA4AF" stroke="#E11D48" />
            </g>
            {/* Motion arrows */}
            <path d="M84 65 L108 65 M92 59 L84 65 L92 71" fill="none" stroke="#0D9488" strokeWidth="2" />
            <path d="M266 65 L242 65 M258 59 L266 65 L258 71" fill="none" stroke="#0D9488" strokeWidth="2" />
          </g>
        )}
      </svg>
    </div>
  );
};
