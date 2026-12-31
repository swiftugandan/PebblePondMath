import React, { useMemo, useState } from 'react';
import {
  ArrowDown,
  ArrowRight,
  Check,
  CheckCircle2,
  HelpCircle,
  Lightbulb,
  Lock,
  RotateCcw,
  Star,
  Volume2,
  VolumeX,
} from 'lucide-react';
import parentChildImg from '../assets/images/parent_child_notebook_1798736948443.jpg';
import puzzlesDeskImg from '../assets/images/storybook_puzzles_desk_1798736947310.jpg';
import {
  FULL_DFEE_CATALOG,
  STEM_PUZZLES,
  STRAND_META,
  YEAR_BAND_META,
} from '../data/stemCurriculum';
import { soundFx } from '../lib/doodleSoundFx';
import type { StemPuzzle, StickMood, YearBand } from '../types';
import { StickCharacter, StrandSketchIcon } from './StickFigures';

interface LandingPageProps {
  soundEnabled: boolean;
  onToggleSound: (enabled: boolean) => void;
  onStartPlaying: () => void;
  onOpenPuzzle: (puzzle: StemPuzzle) => void;
  onOpenGames: () => void;
  onOpenParentSpace: () => void;
  onStartTour: () => void;
}

const BAND_FOCUS_COPY: Record<
  YearBand,
  {
    headline: string;
    skills: string[];
  }
> = {
  y1_2: {
    headline: 'Playful counting, UK coins, mirror lines, and early logical combinations.',
    skills: [
      'Finding every way to add small numbers and British coins (1p, 2p, 5p, 10p, 20p)',
      'Spotting odd and even patterns using visual pairs',
      'Building left-to-right symmetry and simple cross-line sums',
    ],
  },
  y3_4: {
    headline: 'Two-digit deduction, remainders, balanced scales, and multi-clue reasoning.',
    skills: [
      'Stacking clues to narrow down mystery 2-digit numbers without guessing',
      'Grouping with remainders (e.g. sharing in 4s and 5s) visually',
      'Using times-table patterns and systematic lists to prove all solutions',
    ],
  },
  y5_6: {
    headline: 'Binary money bags, simultaneous constraints, and spatial corner-sum proofs.',
    skills: [
      'Discovering powers of two (1p, 2p, 4p, 8p) through sealed money bags',
      'Solving two-variable spot puzzles using multiples and remainders',
      'Balancing overlapping corner sums on 8-house rings like Albert Square',
    ],
  },
};

const FEATURED_TASTER_IDS = ['p1_four_pin_bowling', 'p26_rows_of_coins', 'p68_albert_square'];

export const LandingPage: React.FC<LandingPageProps> = ({
  soundEnabled,
  onToggleSound,
  onStartPlaying,
  onOpenPuzzle,
  onOpenGames,
  onOpenParentSpace,
  onStartTour,
}) => {
  // Interactive Hero Mini-Puzzle state (Four-Pin Bowling taster: make 6 in 2 ways!)
  const [pickedPins, setPickedPins] = useState<number[]>([]);
  const [foundWays, setFoundWays] = useState<string[]>([]);
  const [heroMood, setHeroMood] = useState<StickMood>('idle');
  const [heroFeedback, setHeroFeedback] = useState<{
    kind: 'good' | 'nudge';
    text: string;
  } | null>(null);

  // Curriculum explorer tab
  const [selectedBand, setSelectedBand] = useState<YearBand>('y1_2');

  // Resilient image fallback states
  const [deskImgFailed, setDeskImgFailed] = useState(false);
  const [parentImgFailed, setParentImgFailed] = useState(false);

  const heroSum = pickedPins.reduce((acc, n) => acc + n, 0);
  const heroCrackedAll = foundWays.length >= 2;

  const bowlingPuzzle = useMemo(
    () => STEM_PUZZLES.find((p) => p.id === 'p1_four_pin_bowling') ?? STEM_PUZZLES[0],
    [],
  );

  const featuredTasters = useMemo(
    () =>
      FEATURED_TASTER_IDS.map((id) => STEM_PUZZLES.find((p) => p.id === id)).filter(
        (p): p is StemPuzzle => Boolean(p),
      ),
    [],
  );

  const bandInteractivePuzzles = useMemo(
    () => STEM_PUZZLES.filter((p) => p.yearBand === selectedBand),
    [selectedBand],
  );

  const bandCatalogCount = useMemo(
    () => FULL_DFEE_CATALOG.filter((c) => c.yearBand === selectedBand).length,
    [selectedBand],
  );

  const scrollToSection = (id: string) => {
    const el = document.getElementById(id);
    if (el) {
      el.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  };

  const togglePin = (pin: number) => {
    soundFx.tap();
    setHeroFeedback(null);
    setHeroMood('idle');
    setPickedPins((prev) =>
      prev.includes(pin) ? prev.filter((x) => x !== pin) : [...prev, pin],
    );
  };

  const checkHeroThrow = () => {
    if (pickedPins.length < 2) {
      soundFx.splash();
      setHeroMood('thinking');
      setHeroFeedback({
        kind: 'nudge',
        text: 'Tap at least 2 bowling pins to make 6.',
      });
      return;
    }
    if (heroSum !== 6) {
      soundFx.splash();
      setHeroMood('oops');
      setHeroFeedback({
        kind: 'nudge',
        text: `Those pins add up to ${heroSum}. Try a combination that makes 6!`,
      });
      return;
    }
    const sorted = [...pickedPins].sort((a, b) => a - b);
    const key = sorted.join(' + ');
    if (foundWays.includes(key)) {
      soundFx.splash();
      setHeroMood('thinking');
      setHeroFeedback({
        kind: 'nudge',
        text: `You already found ${key} = 6! Can you find the other way to make 6?`,
      });
      return;
    }
    const nextWays = [...foundWays, key];
    setFoundWays(nextWays);
    setPickedPins([]);
    if (nextWays.length >= 2) {
      soundFx.fanfare();
      setHeroMood('celebrate');
      setHeroFeedback({
        kind: 'good',
        text: 'Both ways cracked! 2 + 4 and 1 + 2 + 3 both make 6.',
      });
    } else {
      soundFx.chime();
      setHeroMood('happy');
      setHeroFeedback({
        kind: 'good',
        text: `Spot on: ${key} = 6! Can you find one more way to make 6?`,
      });
    }
  };

  const resetHeroBoard = () => {
    soundFx.erase();
    setPickedPins([]);
    setHeroFeedback(null);
    setHeroMood('idle');
  };

  return (
    <div className="min-h-screen bg-[#FAF9F6] text-[#1E293B] flex flex-col">
      {/* Strict 3-Zone Top Bar Contract */}
      <header className="sticky top-0 z-30 bg-[#FAF9F6]/95 backdrop-blur-sm border-b border-slate-200/80">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-8">
          {/* Zone 1: Single-line Brand Wordmark */}
          <button
            type="button"
            onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}
            className="flex items-center gap-2.5 shrink-0 min-h-[44px] text-left group"
          >
            <StickCharacter avatar="goofy_fish" mood="happy" size={34} />
            <span className="font-bold text-base sm:text-lg tracking-tight text-[#1E293B] group-hover:text-[#0D9488] transition-colors whitespace-nowrap shrink-0">
              PebblePond Maths
            </span>
          </button>

          {/* Zone 2: 4 Concise Single-Line Text Links */}
          <nav
            aria-label="Landing sections"
            className="hidden md:flex items-center gap-7 text-sm font-medium text-slate-600"
          >
            <button
              type="button"
              onClick={() => scrollToSection('try-it')}
              className="hover:text-[#1E293B] hover:underline underline-offset-4 transition-colors whitespace-nowrap shrink-0 min-h-[40px]"
            >
              Try It
            </button>
            <button
              type="button"
              onClick={() => scrollToSection('inside')}
              className="hover:text-[#1E293B] hover:underline underline-offset-4 transition-colors whitespace-nowrap shrink-0 min-h-[40px]"
            >
              Inside the App
            </button>
            <button
              type="button"
              onClick={() => scrollToSection('curriculum')}
              className="hover:text-[#1E293B] hover:underline underline-offset-4 transition-colors whitespace-nowrap shrink-0 min-h-[40px]"
            >
              UK Curriculum
            </button>
            <button
              type="button"
              onClick={() => scrollToSection('parents')}
              className="hover:text-[#1E293B] hover:underline underline-offset-4 transition-colors whitespace-nowrap shrink-0 min-h-[40px]"
            >
              For Parents
            </button>
          </nav>

          {/* Zone 3: 1 Primary CTA */}
          <div className="shrink-0">
            <button
              type="button"
              onClick={() => {
                soundFx.tap();
                onStartPlaying();
              }}
              className="tactile-btn min-h-[44px] px-5 rounded-xl bg-[#0D9488] text-white text-sm font-semibold hover:bg-[#0F766E] transition-colors whitespace-nowrap shrink-0 inline-flex items-center gap-1.5"
            >
              <span>Start Playing</span>
              <ArrowRight className="w-4 h-4" />
            </button>
          </div>
        </div>
      </header>

      <main className="flex-1">
        {/* SECTION 1: PLAYFUL HANDS-ON HERO WITH LIVE 10-SECOND MINI-PUZZLE */}
        <section id="try-it" className="max-w-6xl mx-auto px-4 sm:px-6 pt-10 pb-16 sm:pt-14 sm:pb-24">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-10 items-stretch">
            {/* Left: Crisp Value Proposition */}
            <div className="lg:col-span-6 flex flex-col justify-center space-y-6">
              <div className="flex flex-wrap items-center gap-2 text-xs sm:text-sm font-medium text-slate-500">
                <span>UK Years 1–6</span>
                <span aria-hidden="true">·</span>
                <span>Ages 6–10</span>
                <span aria-hidden="true">·</span>
                <span>Free &amp; Ad-Free</span>
              </div>

              <h1 className="text-[clamp(2.25rem,4.1vw,3.55rem)] font-bold text-[#1E293B] leading-[1.08] tracking-tight max-w-[16ch]">
                Hands-on maths puzzles kids actually want to touch.
              </h1>

              <p className="text-base sm:text-[18px] text-slate-600 leading-[1.6] max-w-[50ch]">
                A calm digital puzzle book built for curious minds. Tap coins, bowling pins, and
                mirror tiles to crack real UK maths challenges at your own pace—with gentle clues
                when you want a nudge.
              </p>

              <div className="flex flex-wrap items-center gap-4 pt-1">
                <button
                  type="button"
                  onClick={() => {
                    soundFx.tap();
                    onStartPlaying();
                  }}
                  className="tactile-btn min-h-[52px] px-7 rounded-2xl bg-[#0D9488] text-white text-base font-semibold hover:bg-[#0F766E] inline-flex items-center gap-2 shadow-sm whitespace-nowrap shrink-0"
                >
                  <span>Start Playing</span>
                  <ArrowRight className="w-4 h-4" />
                </button>

                <button
                  type="button"
                  onClick={() => scrollToSection('curriculum')}
                  className="min-h-[48px] px-3 text-sm font-semibold text-slate-600 hover:text-[#1E293B] inline-flex items-center gap-1.5 transition-colors whitespace-nowrap shrink-0"
                >
                  <span>For parents: UK curriculum guide</span>
                  <ArrowDown className="w-4 h-4" />
                </button>
              </div>

              <div className="pt-4 border-t border-slate-200/80 flex flex-wrap items-center gap-x-6 gap-y-2 text-xs sm:text-sm text-slate-500 font-mono tabular-nums">
                <span>83 interactive boards</span>
                <span aria-hidden="true" className="text-slate-300">
                  ·
                </span>
                <span>Printable paper worksheets</span>
                <span aria-hidden="true" className="text-slate-300">
                  ·
                </span>
                <span>6 playable arcade games</span>
              </div>
            </div>

            {/* Right: Live 10-Second Playable Mini-Puzzle (Dot-grid Sketchbook Sheet) */}
            <div className="lg:col-span-6 flex">
              <div className="w-full sketch-paper rounded-3xl border border-[#D6D3CD] shadow-sm p-5 sm:p-7 flex flex-col justify-between gap-5">
                <div className="flex items-start justify-between gap-4">
                  <div className="space-y-1">
                    <div className="text-xs font-semibold text-[#0F766E]">
                      Try a 10-second puzzle right here
                    </div>
                    <h2 className="text-xl sm:text-2xl font-bold text-[#1E293B]">
                      Four-Pin Bowling
                    </h2>
                    <p className="text-sm sm:text-[15px] text-slate-600 leading-relaxed">
                      Tap pins to knock them down and score{' '}
                      <strong className="font-mono text-[#1E293B]">6</strong>. Can you find both
                      ways?
                    </p>
                  </div>
                  <div className="shrink-0">
                    <StickCharacter avatar="goofy_fish" mood={heroMood} size={66} />
                  </div>
                </div>

                {/* Tactile Sketched Bowling Pins */}
                <div className="grid grid-cols-4 gap-2.5 sm:gap-3 py-2">
                  {[1, 2, 3, 4].map((pin) => {
                    const down = pickedPins.includes(pin);
                    return (
                      <button
                        key={pin}
                        type="button"
                        onClick={() => togglePin(pin)}
                        aria-pressed={down}
                        className={`tactile-btn min-h-[118px] p-2.5 sm:p-3 rounded-2xl border-2 flex flex-col items-center justify-center gap-1.5 transition-transform duration-150 ${
                          down
                            ? 'border-[#0D9488] bg-[#CCFBF1]/45 -rotate-6 translate-y-1'
                            : 'border-slate-300 bg-white hover:-translate-y-1 hover:border-[#1E293B]'
                        }`}
                      >
                        <svg width="42" height="72" viewBox="0 0 52 90" aria-hidden="true">
                          <path
                            d="M 26 8 C 32 8, 34 17, 30 25 C 38 38, 41 62, 34 82 L 18 82 C 11 62, 14 38, 22 25 C 18 17, 20 8, 26 8 Z"
                            fill={down ? '#FEF3C7' : '#FFFFFF'}
                            stroke="#1E293B"
                            strokeWidth="2.8"
                          />
                          <line
                            x1="19"
                            y1="30"
                            x2="33"
                            y2="30"
                            stroke="#E11D48"
                            strokeWidth="2.6"
                          />
                          <text
                            x="26"
                            y="62"
                            textAnchor="middle"
                            fontSize="21"
                            fontWeight="700"
                            fill="#1E293B"
                            fontFamily="JetBrains Mono, monospace"
                          >
                            {pin}
                          </text>
                        </svg>
                        <span
                          className={`text-xs font-semibold ${
                            down ? 'text-[#0F766E]' : 'text-slate-600'
                          }`}
                        >
                          {down ? 'Knocked' : `Pin ${pin}`}
                        </span>
                      </button>
                    );
                  })}
                </div>

                {/* Live Total & Action Bar */}
                <div className="bg-[#F3F2EE] rounded-2xl px-4 py-3 border border-slate-200/90 flex flex-wrap items-center justify-between gap-3">
                  <div className="text-sm text-slate-700 font-medium">
                    Score:{' '}
                    <span
                      className={`font-mono font-bold text-lg tabular-nums ${
                        heroSum === 6 ? 'text-[#0D9488]' : 'text-[#1E293B]'
                      }`}
                    >
                      {heroSum}
                    </span>
                    <span className="font-mono text-xs text-slate-500 ml-1">/ 6</span>
                  </div>

                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={resetHeroBoard}
                      className="tactile-btn min-h-[44px] px-3.5 rounded-xl bg-white border border-slate-300 text-xs font-semibold text-slate-600 hover:bg-slate-50 inline-flex items-center gap-1"
                    >
                      <RotateCcw className="w-3.5 h-3.5" />
                      <span>Reset</span>
                    </button>
                    <button
                      type="button"
                      onClick={checkHeroThrow}
                      className="tactile-btn min-h-[44px] px-5 rounded-xl bg-[#0D9488] text-white text-sm font-semibold hover:bg-[#0F766E] whitespace-nowrap"
                    >
                      Check Throw
                    </button>
                  </div>
                </div>

                {/* Discovered Ways + Gentle Feedback */}
                <div className="space-y-3">
                  <div className="flex flex-wrap items-center justify-between gap-2 text-xs font-mono tabular-nums text-slate-600">
                    <span>Ways to score 6: {foundWays.length}/2</span>
                    <div className="flex items-center gap-3">
                      {[0, 1].map((slot) => (
                        <span
                          key={slot}
                          className={
                            foundWays[slot]
                              ? 'text-[#0F766E] font-bold inline-flex items-center gap-1'
                              : 'text-slate-400'
                          }
                        >
                          {foundWays[slot] ? (
                            <>
                              <Check className="w-3.5 h-3.5" />
                              {foundWays[slot]}
                            </>
                          ) : (
                            `Way ${slot + 1}: ···`
                          )}
                        </span>
                      ))}
                    </div>
                  </div>

                  {heroFeedback && (
                    <div
                      className={`rounded-xl px-3.5 py-2.5 border text-xs sm:text-sm font-medium flex items-center gap-2 ${
                        heroFeedback.kind === 'good'
                          ? 'bg-[#CCFBF1]/45 border-[#0D9488]/40 text-[#0F766E]'
                          : 'bg-[#FFFBEB] border-[#F59E0B]/50 text-[#92400E]'
                      }`}
                    >
                      {heroFeedback.kind === 'good' ? (
                        <CheckCircle2 className="w-4 h-4 shrink-0" />
                      ) : (
                        <Lightbulb className="w-4 h-4 shrink-0" />
                      )}
                      <span>{heroFeedback.text}</span>
                    </div>
                  )}

                  {foundWays.length > 0 && (
                    <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
                      <span className="text-xs font-medium text-slate-500">
                        {heroCrackedAll
                          ? 'Ready to solve scores 5, 6, and 7?'
                          : 'Want to keep going in the full puzzle?'}
                      </span>
                      <button
                        type="button"
                        onClick={() => {
                          soundFx.tap();
                          onOpenPuzzle(bowlingPuzzle);
                        }}
                        className="min-h-[40px] inline-flex items-center gap-1.5 text-sm font-semibold text-[#0F766E] hover:text-[#0D9488] underline underline-offset-4 whitespace-nowrap"
                      >
                        <span>Open full Four-Pin Bowling</span>
                        <ArrowRight className="w-4 h-4" />
                      </button>
                    </div>
                  )}
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* SECTION 2: INSIDE THE POND (ASYMMETRIC 7/5 KID SHOWCASE) */}
        <section
          id="inside"
          className="border-t border-slate-200/80 bg-[#F3F2EE]/55 py-16 sm:py-22"
        >
          <div className="max-w-6xl mx-auto px-4 sm:px-6 space-y-10">
            <div className="max-w-2xl space-y-2">
              <div className="text-xs font-mono font-semibold text-[#0F766E]">
                01. Inside the Pond
              </div>
              <h2 className="text-2xl sm:text-4xl font-bold text-[#1E293B] tracking-tight">
                Three calm ways to fall in love with problem solving.
              </h2>
              <p className="text-base text-slate-600 leading-relaxed">
                No noisy menus or timed panic—just hands-on boards, lighthearted pond games, and
                kind practice when something feels tricky.
              </p>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
              {/* Wide Marquee Feature Card (7 cols): 83 Interactive Puzzle Boards */}
              <div className="lg:col-span-7 sketch-card rounded-3xl overflow-hidden flex flex-col justify-between">
                <div className="aspect-[16/10] w-full bg-[#FAF9F6] border-b border-slate-200/80 overflow-hidden">
                  {deskImgFailed ? (
                    <div className="w-full h-full flex flex-col items-center justify-center gap-3 p-6 bg-[#FAF9F6] text-slate-600">
                      <StickCharacter avatar="goofy_fish" mood="happy" size={84} />
                      <span className="text-sm font-semibold">
                        83 Hands-On UK Maths Puzzle Boards
                      </span>
                    </div>
                  ) : (
                    <img
                      src={puzzlesDeskImg}
                      alt="Watercolor illustration of tactile wooden number tiles, British coins, colorful symmetry squares, an open dot-grid notebook, and the PebblePond fish"
                      referrerPolicy="no-referrer"
                      onError={() => setDeskImgFailed(true)}
                      className="w-full h-full object-cover"
                    />
                  )}
                </div>

                <div className="p-6 sm:p-8 space-y-5 flex-1 flex flex-col justify-between">
                  <div className="space-y-2">
                    <div className="text-xs font-mono font-semibold text-slate-500">
                      All 83 tactile boards · Printable on paper · UK Years 1–6
                    </div>
                    <h3 className="text-xl sm:text-2xl font-bold text-[#1E293B]">
                      Real manipulatives you move with your fingers
                    </h3>
                    <p className="text-sm sm:text-base text-slate-600 leading-relaxed">
                      Swap British coins on a rail, flip mirror tiles, tune cat scales, or unlock
                      Dan the Detective’s safe. Every puzzle includes an optional drawing pad and a
                      clean printable paper worksheet.
                    </p>
                  </div>

                  {/* Direct 1-tap puzzle launchers */}
                  <div className="pt-4 border-t border-slate-200/80 space-y-2.5">
                    <div className="text-xs font-semibold text-slate-500">
                      Jump straight into a puzzle:
                    </div>
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                      {featuredTasters.map((puzzle) => (
                        <button
                          key={puzzle.id}
                          type="button"
                          onClick={() => {
                            soundFx.tap();
                            onOpenPuzzle(puzzle);
                          }}
                          className="tactile-btn text-left p-3 rounded-xl border border-slate-200 bg-[#FAF9F6] hover:border-[#0D9488] hover:bg-white transition-colors flex flex-col justify-between gap-1.5 min-h-[72px]"
                        >
                          <div className="flex items-center justify-between gap-1">
                            <span className="text-[11px] font-mono text-slate-500">
                              {puzzle.recommendedYears}
                            </span>
                            <ArrowRight className="w-3.5 h-3.5 text-[#0D9488] shrink-0" />
                          </div>
                          <span className="text-sm font-bold text-[#1E293B] leading-snug">
                            {puzzle.title}
                          </span>
                        </button>
                      ))}
                    </div>
                  </div>
                </div>
              </div>

              {/* Right Column (5 cols): Two distinct stacked cards */}
              <div className="lg:col-span-5 flex flex-col gap-6">
                {/* Card B: 3 Pond Mini-Games */}
                <div className="sketch-card rounded-3xl p-6 sm:p-7 flex-1 flex flex-col justify-between gap-5">
                  <div className="space-y-2.5">
                    <div className="text-xs font-mono font-semibold text-slate-500">
                      6 one-input Goofy Fish arcade games
                    </div>
                    <h3 className="text-xl font-bold text-[#1E293B]">
                      Real arcade games earned by maths
                    </h3>
                    <p className="text-sm sm:text-[15px] text-slate-600 leading-relaxed">
                      Solve puzzles and practice rounds to earn Game Tokens for{' '}
                      <strong className="text-slate-800">Stepping Stones</strong>,{' '}
                      <strong className="text-slate-800">Hop Across</strong>,{' '}
                      <strong className="text-slate-800">Keep Rolling</strong>,{' '}
                      <strong className="text-slate-800">Keep It Up</strong>,{' '}
                      <strong className="text-slate-800">Paper Glider</strong>, and{' '}
                      <strong className="text-slate-800">Chop Stack</strong>—each with a free
                      Maths Revive.
                    </p>
                  </div>

                  <div className="flex items-center justify-between gap-3 bg-[#FAF9F6] rounded-2xl border border-slate-200/80 px-4 py-3">
                    <div className="flex items-center gap-3">
                      <StickCharacter avatar="stick_hopper" mood="happy" size={48} />
                      <StickCharacter avatar="noodle_runner" mood="idle" size={48} />
                      <StickCharacter avatar="roller_sprout" mood="happy" size={48} />
                    </div>
                    <button
                      type="button"
                      onClick={() => {
                        soundFx.tap();
                        onOpenGames();
                      }}
                      className="min-h-[44px] inline-flex items-center gap-1.5 text-sm font-semibold text-[#0F766E] hover:text-[#0D9488] whitespace-nowrap shrink-0"
                    >
                      <span>Play Games</span>
                      <ArrowRight className="w-4 h-4" />
                    </button>
                  </div>
                </div>

                {/* Card C: Calm Practice with Fresh Twins */}
                <div className="sketch-card rounded-3xl p-6 sm:p-7 flex-1 flex flex-col justify-between gap-4">
                  <div className="space-y-2.5">
                    <div className="text-xs font-mono font-semibold text-slate-500">
                      Mistakes turn into mastery
                    </div>
                    <h3 className="text-xl font-bold text-[#1E293B]">
                      Calm Practice with fresh twins
                    </h3>
                    <p className="text-sm sm:text-[15px] text-slate-600 leading-relaxed">
                      Whenever a child misses a game question, it waits quietly in{' '}
                      <strong className="text-slate-800">Practice</strong> with no countdown clock.
                      Miss once for a gentle strategy clue; miss twice to see how it works and crack
                      a brand-new twin question for double stars.
                    </p>
                  </div>

                  <div className="pt-3 border-t border-slate-200/75 flex items-center justify-between text-xs font-medium text-slate-600">
                    <span>No timer · Non-spoiler clues</span>
                    <span className="font-mono font-semibold text-[#D97706] inline-flex items-center gap-1">
                      <Star className="w-3.5 h-3.5 fill-[#D97706]" />
                      2× Stars
                    </span>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* SECTION 3: CALM PARENT CURRICULUM GUIDE */}
        <section id="curriculum" className="max-w-6xl mx-auto px-4 sm:px-6 py-16 sm:py-24 space-y-16">
          {/* Part A: Interactive UK Year-Band Explorer */}
          <div className="space-y-8">
            <div className="flex flex-col md:flex-row md:items-end justify-between gap-6">
              <div className="max-w-2xl space-y-2">
                <div className="text-xs font-mono font-semibold text-[#0F766E]">
                  02. UK Curriculum Guide
                </div>
                <h2 className="text-2xl sm:text-4xl font-bold text-[#1E293B] tracking-tight">
                  Rooted in the classic UK primary maths challenge book.
                </h2>
                <p className="text-base text-slate-600 leading-relaxed">
                  Adapted from the Department for Education’s{' '}
                  <em>Mathematical Challenges for Able Pupils in Key Stages 1 and 2</em>—covering
                  Number, Money, Logic, and Shape across every primary year band.
                </p>
              </div>

              {/* Interactive Segmented Year-Band Control */}
              <div
                role="tablist"
                aria-label="Explore UK year bands"
                className="inline-flex items-center gap-1 p-1 rounded-2xl bg-[#F3F2EE] border border-slate-200 self-start md:self-auto"
              >
                {(['y1_2', 'y3_4', 'y5_6'] as YearBand[]).map((band) => {
                  const active = selectedBand === band;
                  return (
                    <button
                      key={band}
                      type="button"
                      role="tab"
                      aria-selected={active}
                      onClick={() => {
                        soundFx.tap();
                        setSelectedBand(band);
                      }}
                      className={`min-h-[44px] px-4 rounded-xl text-xs sm:text-sm font-semibold transition-colors whitespace-nowrap shrink-0 ${
                        active
                          ? 'bg-white text-[#1E293B] shadow-sm'
                          : 'text-slate-600 hover:text-[#1E293B]'
                      }`}
                    >
                      {YEAR_BAND_META[band].label}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Selected Year-Band Detail Surface */}
            <div className="sketch-card rounded-3xl p-6 sm:p-8 grid grid-cols-1 lg:grid-cols-12 gap-8">
              <div className="lg:col-span-5 space-y-5">
                <div className="space-y-1.5">
                  <div className="text-xs font-mono text-slate-500 tabular-nums">
                    {YEAR_BAND_META[selectedBand].ages} · {bandInteractivePuzzles.length}{' '}
                    interactive puzzles · {bandCatalogCount} total UK challenges
                  </div>
                  <h3 className="text-xl font-bold text-[#1E293B]">
                    {YEAR_BAND_META[selectedBand].label} Focus
                  </h3>
                  <p className="text-sm sm:text-base text-slate-600 leading-relaxed">
                    {BAND_FOCUS_COPY[selectedBand].headline}
                  </p>
                </div>

                <ul className="space-y-2.5 text-sm text-slate-700 leading-relaxed">
                  {BAND_FOCUS_COPY[selectedBand].skills.map((skill) => (
                    <li key={skill} className="flex items-start gap-2.5">
                      <Check className="w-4 h-4 text-[#0D9488] shrink-0 mt-0.5" />
                      <span>{skill}</span>
                    </li>
                  ))}
                </ul>

                <div className="pt-2 flex flex-wrap items-center gap-x-5 gap-y-2 text-xs text-slate-500">
                  {(['number', 'money', 'logic', 'shape'] as const).map((strand) => (
                    <span key={strand} className="inline-flex items-center gap-1.5">
                      <StrandSketchIcon strand={strand} size={16} />
                      <span>{STRAND_META[strand].kidLabel}</span>
                    </span>
                  ))}
                </div>
              </div>

              <div className="lg:col-span-7 border-t lg:border-t-0 lg:border-l border-slate-200/80 pt-6 lg:pt-0 lg:pl-8 space-y-3">
                <div className="flex items-center justify-between text-xs font-semibold text-slate-500">
                  <span>Interactive puzzles in {YEAR_BAND_META[selectedBand].label}</span>
                  <span>Tap any puzzle to try it</span>
                </div>

                <div className="divide-y divide-slate-200/75">
                  {bandInteractivePuzzles.slice(0, 5).map((puzzle) => (
                    <button
                      key={puzzle.id}
                      type="button"
                      onClick={() => {
                        soundFx.tap();
                        onOpenPuzzle(puzzle);
                      }}
                      className="w-full py-3.5 text-left flex items-center justify-between gap-4 hover:bg-[#FAF9F6] -mx-2 px-2 rounded-xl transition-colors group"
                    >
                      <div className="space-y-0.5 min-w-0">
                        <div className="flex items-center gap-2 text-sm font-bold text-[#1E293B] group-hover:text-[#0F766E] transition-colors">
                          <span className="font-mono text-xs text-slate-400 tabular-nums">
                            #{puzzle.dfeeNumber}
                          </span>
                          <span className="truncate">{puzzle.title}</span>
                        </div>
                        <p className="text-xs sm:text-sm text-slate-600 line-clamp-1">
                          {puzzle.shortHook}
                        </p>
                      </div>
                      <span className="text-xs font-semibold text-[#0F766E] whitespace-nowrap shrink-0 inline-flex items-center gap-1">
                        <span>Try</span>
                        <ArrowRight className="w-3.5 h-3.5" />
                      </span>
                    </button>
                  ))}
                </div>
              </div>
            </div>
          </div>

          {/* Part B: Gentle 3-Step Learning Loop + Editorial Parent-Child Illustration */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-center pt-4">
            <div className="lg:col-span-5">
              <div className="rounded-3xl overflow-hidden border border-slate-200/90 bg-white aspect-[4/3]">
                {parentImgFailed ? (
                  <div className="w-full h-full flex flex-col items-center justify-center gap-3 p-6 bg-[#FAF9F6] text-slate-600">
                    <StickCharacter avatar="detective_doodle" mood="happy" size={84} />
                    <span className="text-sm font-semibold">Calm maths time together</span>
                  </div>
                ) : (
                  <img
                    src={parentChildImg}
                    alt="Warm watercolor illustration of a parent and child smiling calmly together over an open dot-grid maths puzzle notebook at a sunlit wooden table"
                    referrerPolicy="no-referrer"
                    onError={() => setParentImgFailed(true)}
                    className="w-full h-full object-cover"
                  />
                )}
              </div>
            </div>

            <div className="lg:col-span-7 space-y-6">
              <div className="space-y-2">
                <div className="text-xs font-mono font-semibold text-[#0F766E]">
                  Growth-mindset design
                </div>
                <h3 className="text-2xl sm:text-3xl font-bold text-[#1E293B] tracking-tight">
                  Clues that guide thinking without giving away the answer.
                </h3>
              </div>

              <ol className="divide-y divide-slate-200/80">
                <li className="py-4 first:pt-0 space-y-1">
                  <div className="text-sm font-bold text-[#1E293B]">
                    01. Try first on a clean, full-width board
                  </div>
                  <p className="text-sm text-slate-600 leading-relaxed max-w-[60ch]">
                    While solving, the screen stays quiet—just the story, the interactive pieces,
                    and an optional drawing pad for rough working.
                  </p>
                </li>
                <li className="py-4 space-y-1">
                  <div className="text-sm font-bold text-[#1E293B]">
                    02. Three-step clues that reward curiosity
                  </div>
                  <p className="text-sm text-slate-600 leading-relaxed max-w-[60ch]">
                    Asking for Clue 1 or Clue 2 keeps all 3 stars. Only opening the Step 3 worked
                    example adjusts the score to 2 stars—so kids feel safe seeking a strategy nudge.
                  </p>
                </li>
                <li className="py-4 last:pb-0 space-y-1">
                  <div className="text-sm font-bold text-[#1E293B]">
                    03. Optional Extra Twist after they succeed
                  </div>
                  <p className="text-sm text-slate-600 leading-relaxed max-w-[60ch]">
                    Once a puzzle is cracked, children see the big maths idea behind it and can
                    choose an optional “What if?” stretch question for a bonus star.
                  </p>
                </li>
              </ol>
            </div>
          </div>
        </section>

        {/* SECTION 4: FOR PARENTS & CALM CLOSING CTA */}
        <section
          id="parents"
          className="border-t border-slate-200/80 bg-[#F3F2EE]/55 py-16 sm:py-22"
        >
          <div className="max-w-6xl mx-auto px-4 sm:px-6 space-y-12">
            <div className="max-w-2xl space-y-2">
              <div className="text-xs font-mono font-semibold text-[#0F766E]">03. For Parents</div>
              <h2 className="text-2xl sm:text-4xl font-bold text-[#1E293B] tracking-tight">
                Built for quiet focus, not screen-time traps.
              </h2>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-8 pt-2">
              <div className="space-y-2">
                <h3 className="text-lg font-bold text-[#1E293B]">PIN-locked Parent Space</h3>
                <p className="text-sm sm:text-[15px] text-slate-600 leading-relaxed">
                  Choose your own 4-digit PIN the first time you tap <strong>Parents</strong>. Set
                  daily puzzle goals, switch timers on or off, lock a child’s year band, and open
                  the 83-challenge UK answer guide.
                </p>
              </div>

              <div className="space-y-2">
                <h3 className="text-lg font-bold text-[#1E293B]">Play right away, sync anytime</h3>
                <p className="text-sm sm:text-[15px] text-slate-600 leading-relaxed">
                  Start immediately on this device with zero sign-up wall. Parents can optionally
                  sign in with Google inside Parent Space to sync sibling profiles across devices.
                </p>
              </div>

              <div className="space-y-2">
                <h3 className="text-lg font-bold text-[#1E293B]">Calm from top to bottom</h3>
                <p className="text-sm sm:text-[15px] text-slate-600 leading-relaxed">
                  Zero ads, zero loot boxes, zero pop-ups, and gentle hand-drawn audio that mutes in
                  a single tap.
                </p>
              </div>
            </div>

            {/* Clean Closing Conversion Band */}
            <div className="sketch-card-ink rounded-3xl p-7 sm:p-10 flex flex-col lg:flex-row lg:items-center justify-between gap-6">
              <div className="flex items-center gap-4 sm:gap-5">
                <StickCharacter avatar="goofy_fish" mood="happy" size={68} className="shrink-0" />
                <div className="space-y-1">
                  <h3 className="text-xl sm:text-2xl font-bold text-[#1E293B]">
                    Ready to open the puzzle book?
                  </h3>
                  <p className="text-sm sm:text-base text-slate-600">
                    Jump straight into today’s puzzle, or peek inside Parent Space first.
                  </p>
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-3 shrink-0">
                <button
                  type="button"
                  onClick={() => {
                    soundFx.tap();
                    onStartPlaying();
                  }}
                  className="tactile-btn min-h-[48px] px-6 rounded-xl bg-[#0D9488] text-white text-sm font-semibold hover:bg-[#0F766E] inline-flex items-center gap-2 whitespace-nowrap shrink-0"
                >
                  <span>Start Playing</span>
                  <ArrowRight className="w-4 h-4" />
                </button>

                <button
                  type="button"
                  onClick={() => {
                    soundFx.tap();
                    onOpenParentSpace();
                  }}
                  className="tactile-btn min-h-[48px] px-4 rounded-xl border border-slate-300 bg-white text-slate-700 text-sm font-semibold hover:border-slate-400 hover:text-[#1E293B] inline-flex items-center gap-1.5 whitespace-nowrap shrink-0"
                >
                  <Lock className="w-3.5 h-3.5" />
                  <span>Parent Space</span>
                </button>

                <button
                  type="button"
                  onClick={() => {
                    soundFx.tap();
                    onStartTour();
                  }}
                  className="min-h-[48px] px-3 text-sm font-semibold text-slate-600 hover:text-[#1E293B] inline-flex items-center gap-1.5 whitespace-nowrap shrink-0"
                >
                  <HelpCircle className="w-4 h-4" />
                  <span>Quick Tour</span>
                </button>
              </div>
            </div>
          </div>
        </section>
      </main>

      {/* Quiet Footer */}
      <footer className="border-t border-slate-200/80 bg-[#FAF9F6] py-6">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-slate-500">
          <div className="flex flex-wrap items-center justify-center sm:justify-start gap-2">
            <span className="font-semibold text-slate-700">PebblePond Maths</span>
            <span aria-hidden="true">·</span>
            <span>Inspired by UK Primary Mathematical Challenges (DfEE 0083/2000)</span>
          </div>

          <button
            type="button"
            onClick={() => onToggleSound(!soundEnabled)}
            className="min-h-[40px] px-2.5 rounded-lg inline-flex items-center gap-1.5 font-medium text-slate-600 hover:text-[#1E293B] transition-colors whitespace-nowrap shrink-0"
          >
            {soundEnabled ? <Volume2 className="w-4 h-4" /> : <VolumeX className="w-4 h-4" />}
            <span>{soundEnabled ? 'Sound On' : 'Sound Off'}</span>
          </button>
        </div>
      </footer>
    </div>
  );
};
