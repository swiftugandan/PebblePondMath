import React, { useEffect, useState } from 'react';
import { Check, Minus, Plus, RotateCcw } from 'lucide-react';
import { soundFx } from '../../lib/doodleSoundFx';
import { UkCoinSketch } from '../StickFigures';
import type { BoardEngineProps } from './boardTypes';
import { ClockFaceSvg, ColaBathtubSvg } from './SketchProps';

const countDigitsUpTo = (pages: number) => {
  if (pages <= 9) return pages;
  if (pages <= 99) return 9 + (pages - 9) * 2;
  return 9 + 180 + (pages - 99) * 3;
};

const isSquare = (n: number) => {
  const r = Math.round(Math.sqrt(n));
  return r * r === n;
};
const isCube = (n: number) => {
  const r = Math.round(Math.cbrt(n));
  return r * r * r === n;
};

export const MathWorkbenchBoard: React.FC<BoardEngineProps> = ({
  puzzle,
  resetSignal,
  onMarkMove,
  onDiscovery,
  onNudge,
}) => {
  const mode = String(puzzle.config.mode ?? 'stickers');

  // 1. Ride at the fair (#8)
  const [fairCoins, setFairCoins] = useState<number[]>([]);
  const [litAmounts, setLitAmounts] = useState<number[]>([]);
  const [pickedImpossibles, setPickedImpossibles] = useState<number[]>([]);

  // 2. Stickers (#42)
  const [sheetSize, setSheetSize] = useState<number>(5);

  // 3. Boot sizes (#49)
  const [bootStage, setBootStage] = useState<0 | 1>(0);
  const [bootCount, setBootCount] = useState<number>(3);

  // 4. Ski lift (#50)
  const [loopChairs, setLoopChairs] = useState<number>(140);

  // 5. Jack's book (#63)
  const [bookPages, setBookPages] = useState<number>(180);

  // 6. Flash Harry (#64)
  const [harryStep, setHarryStep] = useState<number>(0);
  const [harryGuess, setHarryGuess] = useState<number | null>(null);

  // 7. Age old problems (#65)
  const [ageCase, setAgeCase] = useState<0 | 1 | 2>(0);
  const [ageDial, setAgeDial] = useState<number>(20);

  // 8. Pet shop (#71)
  const [petPercentRevealed, setPetPercentRevealed] = useState<boolean>(false);
  const [petChoice, setPetChoice] = useState<string | null>(null);

  // 9. Slick Jim (#76)
  const [jimRound, setJimRound] = useState<0 | 1>(0);

  // 10. Cola in the bath (#80)
  const [bathLitres, setBathLitres] = useState<number>(170);
  const [canEstimate, setCanEstimate] = useState<string>('515');

  // 11. Millennium (#81)
  const [milStage, setMilStage] = useState<0 | 1>(0);
  const [milHours, setMilHours] = useState<number>(0);
  const [milMins, setMilMins] = useState<number>(30);
  const [milSecs, setMilSecs] = useState<number>(0);
  const [milDay, setMilDay] = useState<1 | 2>(1);

  useEffect(() => {
    setFairCoins([]);
    setLitAmounts([]);
    setPickedImpossibles([]);
    setSheetSize(5);
    setBootStage(0);
    setBootCount(3);
    setLoopChairs(140);
    setBookPages(180);
    setHarryStep(0);
    setHarryGuess(null);
    setAgeCase(0);
    setAgeDial(20);
    setPetPercentRevealed(false);
    setPetChoice(null);
    setJimRound(0);
    setBathLitres(170);
    setCanEstimate('515');
    setMilStage(0);
    setMilHours(0);
    setMilMins(30);
    setMilSecs(0);
    setMilDay(1);
  }, [resetSignal, puzzle.id]);

  // ---------------- MODE 1: RIDE AT THE FAIR (#8) ----------------
  if (mode === 'fair_coins') {
    const coins = [1, 2, 5, 10];
    const impossible = [1, 2, 10, 18, 19];

    const addCoin = (c: number) => {
      onMarkMove();
      soundFx.pop();
      const next = fairCoins.length >= 3 ? [c] : [...fairCoins, c];
      setFairCoins(next);
      if (next.length === 3) {
        const sum = next.reduce((a, b) => a + b, 0);
        if (sum <= 19 && !litAmounts.includes(sum)) {
          setLitAmounts((prev) => [...prev, sum]);
        }
      }
    };

    const toggleImpossible = (n: number) => {
      onMarkMove();
      soundFx.tap();
      setPickedImpossibles((prev) =>
        prev.includes(n) ? prev.filter((x) => x !== n) : [...prev, n],
      );
    };

    const checkFair = () => {
      onMarkMove();
      const sorted = [...pickedImpossibles].sort((a, b) => a - b);
      if (
        sorted.length === impossible.length &&
        sorted.every((v, i) => v === impossible[i])
      ) {
        onDiscovery(
          '1p, 2p, 10p, 18p, 19p',
          'Exact match! 1p, 2p, 10p, 18p, and 19p are the 5 amounts under 20p impossible with 3 UK coins!',
        );
      } else {
        onNudge(
          `You selected ${sorted.length} amount(s): ${sorted.map((x) => `${x}p`).join(', ') || 'none'}. Look for the 5 gaps under 20p that 3 coins can never make!`,
          'thinking',
        );
      }
    };

    return (
      <div className="space-y-4">
        <div className="rounded-2xl bg-[#FAF9F6] p-4 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="text-xs font-bold text-[#1E293B]">
              1. Coin Tester — tap any 3 British coins to light up makeable totals:
            </span>
            <span className="font-mono text-xs font-bold text-[#0F766E]">
              {fairCoins.length ? fairCoins.map((c) => `${c}p`).join(' + ') : 'Pick 3 coins'}{' '}
              {fairCoins.length === 3
                ? `= ${fairCoins.reduce((a, b) => a + b, 0)}p`
                : ''}
            </span>
          </div>
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-2.5">
              {coins.map((c) => (
                <button
                  key={c}
                  type="button"
                  onClick={() => addCoin(c)}
                  className="tactile-btn p-1 rounded-full hover:scale-105 transition-transform"
                  aria-label={`Add ${c}p coin`}
                >
                  <UkCoinSketch pence={c} size={48} />
                </button>
              ))}
              <button
                type="button"
                onClick={() => setFairCoins([])}
                className="tactile-btn min-h-[40px] px-3 rounded-xl border border-slate-300 bg-white text-xs font-semibold text-slate-600"
              >
                Clear 3
              </button>
            </div>
            <div className="flex items-center gap-1.5 min-h-[44px] px-3 py-1.5 rounded-xl bg-white">
              {[0, 1, 2].map((slot) =>
                fairCoins[slot] !== undefined ? (
                  <div key={`${slot}-${fairCoins[slot]}`} className="animate-tile-pop">
                    <UkCoinSketch pence={fairCoins[slot]} size={34} />
                  </div>
                ) : (
                  <span
                    key={slot}
                    className="w-8 h-8 rounded-full border-2 border-dashed border-slate-300 inline-block"
                  />
                ),
              )}
            </div>
          </div>
        </div>

        <div className="space-y-2">
          <div className="text-xs font-bold text-[#1E293B]">
            2. Tap the 5 IMPOSSIBLE amounts under 20p (green = already proved possible):
          </div>
          <div className="grid grid-cols-5 sm:grid-cols-10 gap-2">
            {Array.from({ length: 19 }, (_, i) => i + 1).map((n) => {
              const isLit = litAmounts.includes(n);
              const isPicked = pickedImpossibles.includes(n);
              return (
                <button
                  key={n}
                  type="button"
                  onClick={() => toggleImpossible(n)}
                  className={`tactile-btn min-h-[44px] rounded-xl border-2 font-mono text-xs font-bold transition-all ${
                    isPicked
                      ? 'border-[#E11D48] bg-[#FEE2E2] text-[#9F1239]'
                      : isLit
                        ? 'border-[#0D9488] bg-[#CCFBF1]/45 text-[#0F766E]'
                        : 'border-slate-200 bg-white text-[#1E293B] hover:border-slate-400'
                  }`}
                >
                  {n}p{isPicked ? ' ✗' : isLit ? ' ✓' : ''}
                </button>
              );
            })}
          </div>
        </div>

        <div className="flex justify-center">
          <button
            type="button"
            onClick={checkFair}
            className="tactile-btn min-h-[48px] px-7 rounded-xl bg-[#0D9488] text-white text-sm font-semibold hover:bg-[#0F766E] inline-flex items-center gap-2"
          >
            <Check className="w-4 h-4" />
            <span>Check 5 Impossible Amounts</span>
          </button>
        </div>
      </div>
    );
  }

  // ---------------- MODE 2: STICKERS (#42) ----------------
  if (mode === 'stickers') {
    const leftTotal = 3 * sheetSize + 4;
    const rightTotal = 2 * sheetSize + 12;
    const diff = leftTotal - rightTotal;
    const tiltDeg = Math.max(-10, Math.min(10, diff * 1.6));

    return (
      <div className="space-y-5">
        <div className="bg-[#FAF9F6] rounded-2xl p-5 space-y-3">
          <div
            className="grid grid-cols-2 gap-4 items-center transition-transform duration-300"
            style={{ transform: `rotate(${-tiltDeg}deg)` }}
          >
            <div className="rounded-xl border-2 border-[#0D9488] bg-white p-3.5 text-center space-y-1.5">
              <div className="text-xs font-bold text-[#0F766E]">Sam’s Pan</div>
              <div className="flex items-center justify-center gap-1.5">
                {[0, 1, 2].map((s) => (
                  <span
                    key={s}
                    className="w-7 h-8 rounded-md bg-[#CCFBF1] border-2 border-[#1E293B] font-mono text-[10px] font-bold text-[#0F766E] flex items-center justify-center"
                  >
                    {sheetSize}★
                  </span>
                ))}
                <span className="font-mono text-xs font-bold text-[#D97706]">+4★</span>
              </div>
              <div className="font-mono text-2xl font-bold text-[#1E293B] tabular-nums">
                {leftTotal}
              </div>
            </div>
            <div className="rounded-xl border-2 border-[#0284C7] bg-white p-3.5 text-center space-y-1.5">
              <div className="text-xs font-bold text-[#075985]">Maya’s Pan</div>
              <div className="flex items-center justify-center gap-1.5">
                {[0, 1].map((s) => (
                  <span
                    key={s}
                    className="w-7 h-8 rounded-md bg-[#E0F2FE] border-2 border-[#1E293B] font-mono text-[10px] font-bold text-[#075985] flex items-center justify-center"
                  >
                    {sheetSize}★
                  </span>
                ))}
                <span className="font-mono text-xs font-bold text-[#D97706]">+12★</span>
              </div>
              <div className="font-mono text-2xl font-bold text-[#1E293B] tabular-nums">
                {rightTotal}
              </div>
            </div>
          </div>
          {/* Wooden fulcrum beam */}
          <svg viewBox="0 0 260 38" className="w-64 h-10 mx-auto" aria-hidden="true">
            <line
              x1="28"
              y1="10"
              x2="232"
              y2="10"
              stroke="#1E293B"
              strokeWidth="4"
              strokeLinecap="round"
              transform={`rotate(${-tiltDeg * 0.55} 130 10)`}
            />
            <polygon points="130,10 112,35 148,35" fill={diff === 0 ? '#0D9488' : '#D97706'} stroke="#1E293B" strokeWidth="2.4" strokeLinejoin="round" />
            <circle cx="130" cy="10" r="4" fill="#FFFFFF" stroke="#1E293B" strokeWidth="2" />
          </svg>
          <p className="text-xs font-mono text-center font-bold text-slate-600">
            {diff === 0
              ? '✓ Perfectly balanced!'
              : diff < 0
                ? `Sam has ${-diff} fewer — try bigger sheets!`
                : `Sam has ${diff} more — try smaller sheets!`}
          </p>
        </div>

        <div className="flex flex-wrap items-center justify-center gap-3">
          <span className="text-sm font-semibold text-[#1E293B]">Stickers per sheet:</span>
          <button
            type="button"
            onClick={() => {
              onMarkMove();
              soundFx.tap();
              setSheetSize((v) => Math.max(1, v - 1));
            }}
            className="tactile-btn w-11 h-11 rounded-xl border border-slate-300 bg-white flex items-center justify-center"
            aria-label="Fewer stickers per sheet"
          >
            <Minus className="w-4 h-4" />
          </button>
          <span className="font-mono text-2xl font-bold w-10 text-center tabular-nums">
            {sheetSize}
          </span>
          <button
            type="button"
            onClick={() => {
              onMarkMove();
              soundFx.tap();
              setSheetSize((v) => Math.min(15, v + 1));
            }}
            className="tactile-btn w-11 h-11 rounded-xl border border-slate-300 bg-white flex items-center justify-center"
            aria-label="More stickers per sheet"
          >
            <Plus className="w-4 h-4" />
          </button>
        </div>

        <div className="flex justify-center">
          <button
            type="button"
            onClick={() => {
              onMarkMove();
              if (sheetSize === 8) {
                onDiscovery(
                  '8 per sheet (28 each)',
                  'Balanced! 8 stickers per sheet gives both Sam (3×8+4) and Maya (2×8+12) exactly 28 stickers!',
                );
              } else {
                onNudge(
                  `At ${sheetSize} per sheet, Sam has ${leftTotal} and Maya has ${rightTotal}. Keep nudging until both sides match!`,
                  'thinking',
                );
              }
            }}
            className="tactile-btn min-h-[48px] px-7 rounded-xl bg-[#0D9488] text-white text-sm font-semibold hover:bg-[#0F766E] inline-flex items-center gap-2"
          >
            <Check className="w-4 h-4" />
            <span>Check Sheet Size ({sheetSize})</span>
          </button>
        </div>
      </div>
    );
  }

  // ---------------- MODE 3: BOOT SIZES (#49) ----------------
  if (mode === 'boot_sizes') {
    const stages = [
      {
        title: 'Challenge 1: How many Little Boots (2) match 4 Middle Boots (3)?',
        targetUnits: 12,
        targetDesc: '4 Middle Boots (4 × 3 = 12 units)',
        unitSize: 2,
        unitName: 'Little Boot',
        answerCount: 6,
      },
      {
        title: 'Challenge 2: How many Middle Boots (3) match 3 Big Boots (5)?',
        targetUnits: 15,
        targetDesc: '3 Big Boots (3 × 5 = 15 units)',
        unitSize: 3,
        unitName: 'Middle Boot',
        answerCount: 5,
      },
    ] as const;
    const st = stages[bootStage];
    const currentUnits = bootCount * st.unitSize;

    return (
      <div className="space-y-4">
        <div className="flex gap-2 justify-center">
          {([0, 1] as const).map((i) => (
            <button
              key={i}
              type="button"
              onClick={() => {
                soundFx.tap();
                setBootStage(i);
                setBootCount(3);
              }}
              className={`tactile-btn min-h-[40px] px-4 rounded-xl text-xs font-semibold ${
                bootStage === i
                  ? 'bg-[#1E293B] text-white'
                  : 'bg-white border border-slate-300 text-slate-700'
              }`}
            >
              Challenge {i + 1}
            </button>
          ))}
        </div>

        <p className="text-sm font-bold text-[#1E293B] text-center">{st.title}</p>

        <div className="space-y-3 bg-[#FAF9F6] rounded-2xl p-4">
          <div className="space-y-1">
            <div className="text-xs font-semibold text-slate-600">
              Target Track: {st.targetDesc}
            </div>
            <div className="h-7 rounded-lg bg-[#FEF3C7] border-2 border-[#D97706] flex items-center justify-center font-mono text-xs font-bold text-[#92400E]" style={{ width: `${(st.targetUnits / 18) * 100}%` }}>
              {st.targetUnits} units
            </div>
          </div>

          <div className="space-y-1">
            <div className="text-xs font-semibold text-[#0F766E]">
              Your Row: {bootCount} × {st.unitName} ({st.unitSize} each) = {currentUnits} units
            </div>
            <div className="flex gap-1">
              {Array.from({ length: bootCount }).map((_, idx) => (
                <div
                  key={idx}
                  className="h-7 rounded-lg bg-[#CCFBF1] border-2 border-[#0D9488] flex items-center justify-center font-mono text-[11px] font-bold text-[#0F766E]"
                  style={{ width: `${(st.unitSize / 18) * 100}%`, minWidth: '28px' }}
                >
                  {st.unitSize}
                </div>
              ))}
            </div>
          </div>
        </div>

        <div className="flex items-center justify-center gap-3">
          <button
            type="button"
            onClick={() => {
              onMarkMove();
              soundFx.tap();
              setBootCount((c) => Math.max(1, c - 1));
            }}
            className="tactile-btn w-11 h-11 rounded-xl border border-slate-300 bg-white flex items-center justify-center"
            aria-label="Remove one boot"
          >
            <Minus className="w-4 h-4" />
          </button>
          <span className="font-mono text-xl font-bold text-[#1E293B]">
            {bootCount} {st.unitName}s
          </span>
          <button
            type="button"
            onClick={() => {
              onMarkMove();
              soundFx.tap();
              setBootCount((c) => Math.min(9, c + 1));
            }}
            className="tactile-btn w-11 h-11 rounded-xl border border-slate-300 bg-white flex items-center justify-center"
            aria-label="Add one boot"
          >
            <Plus className="w-4 h-4" />
          </button>
        </div>

        <div className="flex justify-center">
          <button
            type="button"
            onClick={() => {
              onMarkMove();
              if (bootCount === st.answerCount) {
                onDiscovery(
                  `C${bootStage + 1}: ${bootCount} ${st.unitName}s`,
                  `Exact length match (${currentUnits} units)!`,
                );
                if (bootStage === 0) setBootStage(1);
              } else {
                onNudge(
                  `Your row measures ${currentUnits} units, while the target is ${st.targetUnits} units.`,
                  'thinking',
                );
              }
            }}
            className="tactile-btn min-h-[48px] px-7 rounded-xl bg-[#0D9488] text-white text-sm font-semibold hover:bg-[#0F766E] inline-flex items-center gap-2"
          >
            <Check className="w-4 h-4" />
            <span>Check Boot Row</span>
          </button>
        </div>
      </div>
    );
  }

  // ---------------- MODE 4: SKI LIFT (#50) ----------------
  if (mode === 'ski_lift') {
    const oppositeOf10 = 10 + loopChairs / 2;
    const isMatch = oppositeOf10 === 100;

    return (
      <div className="space-y-5">
        <div className="flex flex-col items-center rounded-2xl bg-[#F0F9FF]/60 p-3">
          <svg viewBox="0 0 280 195" className="w-72 h-48 select-none">
            {/* Sketched alpine peaks */}
            <polygon points="10,185 80,68 150,185" fill="#FFFFFF" stroke="#CBD5E1" strokeWidth="2" strokeLinejoin="round" />
            <polygon points="115,185 198,52 272,185" fill="#FAF9F6" stroke="#CBD5E1" strokeWidth="2" strokeLinejoin="round" />
            {/* Cable loop */}
            <ellipse
              cx="140"
              cy="96"
              rx="98"
              ry="68"
              fill="none"
              stroke="#1E293B"
              strokeWidth="2.8"
              strokeDasharray="7 5"
            />
            <line x1="42" y1="96" x2="238" y2="96" stroke="#0D9488" strokeWidth="2" strokeDasharray="3 4" />
            {/* Gondola #10 */}
            <g>
              <line x1="42" y1="74" x2="42" y2="92" stroke="#1E293B" strokeWidth="2.4" />
              <rect x="20" y="84" width="44" height="30" rx="8" fill="#CCFBF1" stroke="#1E293B" strokeWidth="2.4" />
              <text x="42" y="104" textAnchor="middle" fill="#0F766E" fontSize="13" fontWeight="800" fontFamily="JetBrains Mono, monospace">
                #10
              </text>
            </g>
            {/* Opposite gondola */}
            <g>
              <line x1="238" y1="74" x2="238" y2="92" stroke="#1E293B" strokeWidth="2.4" />
              <rect
                x="212"
                y="84"
                width="52"
                height="30"
                rx="8"
                fill={isMatch ? '#CCFBF1' : '#FEF3C7'}
                stroke={isMatch ? '#0D9488' : '#1E293B'}
                strokeWidth="2.4"
              />
              <text x="238" y="104" textAnchor="middle" fill="#1E293B" fontSize="13" fontWeight="800" fontFamily="JetBrains Mono, monospace">
                #{oppositeOf10}
              </text>
            </g>
            <rect x="86" y="76" width="108" height="22" rx="6" fill="#FFFFFF" stroke="#CBD5E1" strokeWidth="1.5" />
            <text x="140" y="91" textAnchor="middle" fill="#475569" fontSize="11" fontWeight="700">
              Half loop = {loopChairs / 2}
            </text>
          </svg>
        </div>

        <div className="max-w-md mx-auto space-y-2">
          <div className="flex items-center justify-between text-xs font-mono">
            <span className="text-slate-600">Total chairs on loop:</span>
            <strong className="text-lg text-[#1E293B]">{loopChairs} chairs</strong>
          </div>
          <input
            type="range"
            min={100}
            max={240}
            step={10}
            value={loopChairs}
            onChange={(e) => {
              onMarkMove();
              setLoopChairs(Number(e.target.value));
            }}
            aria-label="Total ski lift chairs"
            className="w-full accent-[#0D9488]"
          />
          <div className="flex justify-between text-[11px] font-mono text-slate-400">
            <span>100</span>
            <span>140</span>
            <span>180</span>
            <span>220</span>
            <span>240</span>
          </div>
        </div>

        <div className="flex justify-center">
          <button
            type="button"
            onClick={() => {
              onMarkMove();
              if (loopChairs === 180) {
                onDiscovery(
                  '180 chairs',
                  'Bullseye! Halfway is 100 − 10 = 90 chairs, so the full loop holds 90 × 2 = 180 chairs!',
                );
              } else {
                onNudge(
                  `With ${loopChairs} chairs, Chair #10 faces Chair #${oppositeOf10}. Slide until it faces Chair #100!`,
                  'thinking',
                );
              }
            }}
            className="tactile-btn min-h-[48px] px-7 rounded-xl bg-[#0D9488] text-white text-sm font-semibold hover:bg-[#0F766E] inline-flex items-center gap-2"
          >
            <Check className="w-4 h-4" />
            <span>Lock In {loopChairs} Chairs</span>
          </button>
        </div>
      </div>
    );
  }

  // ---------------- MODE 5: JACK'S BOOK (#63) ----------------
  if (mode === 'jacks_book') {
    const digitsUsed = countDigitsUpTo(bookPages);
    const threeDigitPages = Math.max(0, bookPages - 99);

    return (
      <div className="space-y-4">
        {/* Open Stitched Storybook SVG */}
        <div className="flex justify-center">
          <svg viewBox="0 0 280 96" className="w-72 h-24 select-none" aria-hidden="true">
            <path d="M 14 22 Q 76 10 140 24 Q 204 10 266 22 V 82 Q 204 70 140 84 Q 76 70 14 82 Z" fill="#FFFBEB" stroke="#1E293B" strokeWidth="2.4" strokeLinejoin="round" />
            <line x1="140" y1="24" x2="140" y2="84" stroke="#1E293B" strokeWidth="2.2" />
            <text x="76" y="46" textAnchor="middle" fontSize="10" fontWeight="700" fill="#64748B">Pages 1–99</text>
            <text x="76" y="64" textAnchor="middle" fontSize="14" fontWeight="800" fill="#1E293B" fontFamily="JetBrains Mono, monospace">189 digits</text>
            <text x="204" y="46" textAnchor="middle" fontSize="10" fontWeight="700" fill="#0F766E">Pages 100–{bookPages}</text>
            <text x="204" y="64" textAnchor="middle" fontSize="14" fontWeight="800" fill="#0F766E" fontFamily="JetBrains Mono, monospace">+{threeDigitPages * 3} digits</text>
          </svg>
        </div>

        <div className="grid grid-cols-3 gap-2.5 text-center">
          <div className="rounded-xl bg-[#FAF9F6] p-3">
            <div className="text-[11px] text-slate-500">Pages 1–9 (1 digit)</div>
            <div className="font-mono text-lg font-bold text-[#1E293B]">9 digits</div>
          </div>
          <div className="rounded-xl bg-[#FAF9F6] p-3">
            <div className="text-[11px] text-slate-500">Pages 10–99 (2 digits)</div>
            <div className="font-mono text-lg font-bold text-[#1E293B]">180 digits</div>
          </div>
          <div className="rounded-xl bg-[#CCFBF1]/35 p-3">
            <div className="text-[11px] text-[#0F766E]">Pages 100–{bookPages} (3 digits)</div>
            <div className="font-mono text-lg font-bold text-[#0F766E]">
              {threeDigitPages * 3} digits
            </div>
          </div>
        </div>

        <div className="bg-[#FAF9F6] rounded-2xl p-4 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="text-sm font-bold text-[#1E293B]">
              Book Pages: <span className="font-mono text-xl text-[#0F766E]">{bookPages}</span>
            </span>
            <span className="font-mono text-sm font-bold text-[#1E293B]">
              Total digits printed:{' '}
              <span className={digitsUsed === 555 ? 'text-[#0D9488] text-lg' : 'text-lg'}>
                {digitsUsed}
              </span>{' '}
              / 555
            </span>
          </div>
          <input
            type="range"
            min={100}
            max={260}
            value={bookPages}
            onChange={(e) => {
              onMarkMove();
              setBookPages(Number(e.target.value));
            }}
            aria-label="Number of pages in Jack's book"
            className="w-full accent-[#0D9488]"
          />
          <div className="flex justify-center gap-2">
            {[-10, -1, +1, +10].map((d) => (
              <button
                key={d}
                type="button"
                onClick={() => {
                  onMarkMove();
                  soundFx.tap();
                  setBookPages((p) => Math.max(100, Math.min(260, p + d)));
                }}
                className="tactile-btn min-h-[40px] px-3.5 rounded-xl border border-slate-300 bg-white font-mono text-xs font-bold"
              >
                {d > 0 ? `+${d}` : d}
              </button>
            ))}
          </div>
        </div>

        <div className="flex justify-center">
          <button
            type="button"
            onClick={() => {
              onMarkMove();
              if (bookPages === 221) {
                onDiscovery(
                  '221 pages (555 digits)',
                  'Exact page count! 9 + 180 + (122 × 3) = 555 digits across 221 pages!',
                );
              } else {
                onNudge(
                  `${bookPages} pages use ${digitsUsed} digits — you are ${Math.abs(555 - digitsUsed)} digits ${digitsUsed < 555 ? 'short' : 'over'}!`,
                  'thinking',
                );
              }
            }}
            className="tactile-btn min-h-[48px] px-7 rounded-xl bg-[#0D9488] text-white text-sm font-semibold hover:bg-[#0F766E] inline-flex items-center gap-2"
          >
            <Check className="w-4 h-4" />
            <span>Lock In {bookPages} Pages</span>
          </button>
        </div>
      </div>
    );
  }

  // ---------------- MODE 6: FLASH HARRY (#64) ----------------
  if (mode === 'flash_harry') {
    const ledger = [
      { label: 'Start cash in Harry’s purse', delta: 0, balance: 500 },
      { label: '1. Buys saddle for £100', delta: -100, balance: 400 },
      { label: '2. Sells saddle for £200', delta: +200, balance: 600 },
      { label: '3. Buys saddle back for £300', delta: -300, balance: 300 },
      { label: '4. Sells saddle again for £400', delta: +400, balance: 700 },
    ];

    const currentCash = ledger[harryStep].balance;
    return (
      <div className="space-y-4">
        {/* Sketched Cashbox Balance Meter */}
        <div className="rounded-2xl bg-[#FFFBEB]/70 p-4 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <svg width="46" height="40" viewBox="0 0 56 48" aria-hidden="true">
              <rect x="6" y="14" width="44" height="28" rx="6" fill="#FDE68A" stroke="#1E293B" strokeWidth="2.4" />
              <path d="M 18 14 V 10 C 18 6, 38 6, 38 10 V 14" fill="none" stroke="#1E293B" strokeWidth="2.4" />
              <rect x="23" y="24" width="10" height="8" rx="2" fill="#D97706" stroke="#1E293B" strokeWidth="1.8" />
            </svg>
            <div>
              <div className="text-xs font-semibold text-[#92400E]">Harry’s Brass Cashbox</div>
              <div className="font-mono text-2xl font-bold text-[#1E293B] tabular-nums">
                £{currentCash}
              </div>
            </div>
          </div>
          <div className="text-xs font-mono font-bold text-[#0F766E]">
            Start: £500 → Now: £{currentCash} ({currentCash >= 500 ? `+£${currentCash - 500}` : `−£${500 - currentCash}`})
          </div>
        </div>

        <div className="space-y-2">
          {ledger.map((row, idx) => {
            const visible = idx <= harryStep;
            return (
              <div
                key={row.label}
                className={`rounded-xl border px-4 py-2.5 flex items-center justify-between text-xs transition-all ${
                  visible
                    ? idx === harryStep
                      ? 'border-[#0D9488] bg-[#CCFBF1]/35 text-[#1E293B] font-semibold'
                      : 'border-slate-200 bg-white text-slate-700'
                    : 'border-dashed border-slate-200 bg-slate-50 text-slate-400'
                }`}
              >
                <span>{row.label}</span>
                <span className="font-mono font-bold">
                  {visible ? `Cash box: £${row.balance}` : '—'}
                </span>
              </div>
            );
          })}
        </div>

        <div className="flex flex-wrap justify-center gap-2">
          {harryStep < 4 ? (
            <button
              type="button"
              onClick={() => {
                onMarkMove();
                soundFx.pop();
                setHarryStep((s) => Math.min(4, s + 1));
              }}
              className="tactile-btn min-h-[44px] px-5 rounded-xl bg-[#1E293B] text-white text-xs font-semibold"
            >
              Run Next Deal ({harryStep + 1} of 4) →
            </button>
          ) : (
            <button
              type="button"
              onClick={() => setHarryStep(0)}
              className="tactile-btn min-h-[40px] px-4 rounded-xl border border-slate-300 bg-white text-xs font-semibold text-slate-600 inline-flex items-center gap-1"
            >
              <RotateCcw className="w-3.5 h-3.5" /> Replay Deals
            </button>
          )}
        </div>

        <div className="space-y-2 pt-1">
          <div className="text-xs font-bold text-[#1E293B] text-center">
            What was Flash Harry’s true overall profit?
          </div>
          <div className="flex flex-wrap justify-center gap-2">
            {[0, 100, 200, 300].map((opt) => (
              <button
                key={opt}
                type="button"
                onClick={() => {
                  onMarkMove();
                  setHarryGuess(opt);
                  if (opt === 200) {
                    onDiscovery(
                      '£200 overall profit',
                      'Spot on! Cash box went £500 → £700 (Total IN £600 − Total OUT £400 = £200 profit)!',
                    );
                  } else {
                    onNudge(
                      `Step through all 4 deals in the cash box above! Starting at £500 and ending at £700 is a gain of how much?`,
                      'thinking',
                    );
                  }
                }}
                className={`tactile-btn min-h-[46px] px-5 rounded-xl border-2 font-mono text-sm font-bold ${
                  harryGuess === opt
                    ? opt === 200
                      ? 'border-[#0D9488] bg-[#CCFBF1]/60 text-[#0F766E]'
                      : 'border-[#E11D48] bg-[#FEE2E2]/50 text-[#9F1239]'
                    : 'border-slate-300 bg-white text-[#1E293B] hover:border-[#0D9488]'
                }`}
              >
                £{opt}
              </button>
            ))}
          </div>
        </div>
      </div>
    );
  }

  // ---------------- MODE 7: AGE OLD PROBLEMS (#65) ----------------
  if (mode === 'age_riddles') {
    const cases = [
      {
        title: 'Riddle 1 (Grandpa)',
        clue: 'This year my age is a multiple of 8. Next year my age will be a SQUARE number (and I am under 60)!',
        check: (n: number) => n === 48,
        way: 'Riddle 1: 48',
      },
      {
        title: 'Riddle 2 (Cousin Ben)',
        clue: 'Last year my age was a SQUARE number. Next year my age will be a CUBE number!',
        check: (n: number) => n === 26,
        way: 'Riddle 2: 26',
      },
      {
        title: 'Riddle 3 (Little Maya)',
        clue: 'My age this year is a SQUARE number under 20, and last year it was a CUBE number!',
        check: (n: number) => n === 9,
        way: 'Riddle 3: 9',
      },
    ] as const;
    const c = cases[ageCase];

    return (
      <div className="space-y-4">
        <div className="flex flex-wrap justify-center gap-2">
          {([0, 1, 2] as const).map((i) => (
            <button
              key={i}
              type="button"
              onClick={() => {
                soundFx.tap();
                setAgeCase(i);
              }}
              className={`tactile-btn min-h-[40px] px-4 rounded-xl text-xs font-semibold ${
                ageCase === i
                  ? 'bg-[#1E293B] text-white'
                  : 'bg-white border border-slate-300 text-slate-700'
              }`}
            >
              {cases[i].title}
            </button>
          ))}
        </div>

        <div className="bg-[#FAF9F6] rounded-2xl p-4 space-y-3 text-center">
          <div className="flex justify-center">
            <svg width="58" height="52" viewBox="0 0 64 56" aria-hidden="true">
              <rect x="29" y="10" width="6" height="14" rx="2" fill="#CCFBF1" stroke="#1E293B" strokeWidth="2" />
              <path d="M 32 3 Q 36 8 32 11 Q 28 8 32 3 Z" fill="#F59E0B" stroke="#B45309" strokeWidth="1.3" />
              <rect x="10" y="24" width="44" height="24" rx="6" fill="#FEF3C7" stroke="#1E293B" strokeWidth="2.3" />
              <path d="M 10 34 Q 18 40 26 34 T 42 34 T 54 34" fill="none" stroke="#E11D48" strokeWidth="2.4" strokeLinecap="round" />
            </svg>
          </div>
          <p className="text-sm font-semibold text-[#1E293B]">{c.clue}</p>
          <div className="font-mono text-4xl font-bold text-[#0F766E] tabular-nums">
            Age {ageDial}
          </div>
          <input
            type="range"
            min={2}
            max={65}
            value={ageDial}
            onChange={(e) => {
              onMarkMove();
              setAgeDial(Number(e.target.value));
            }}
            aria-label="Age dial"
            className="w-full max-w-sm mx-auto block accent-[#0D9488]"
          />
          <div className="grid grid-cols-3 gap-2 text-xs font-mono">
            <div className="rounded-lg bg-white border border-slate-200 p-2">
              <div className="text-slate-500">Last year ({ageDial - 1})</div>
              <div className="font-bold text-[#1E293B]">
                {isSquare(ageDial - 1) ? 'Square ✓ ' : ''}
                {isCube(ageDial - 1) ? 'Cube ✓' : ''}
                {!isSquare(ageDial - 1) && !isCube(ageDial - 1) ? '—' : ''}
              </div>
            </div>
            <div className="rounded-lg bg-white border border-[#0D9488]/40 p-2">
              <div className="text-slate-500">This year ({ageDial})</div>
              <div className="font-bold text-[#0F766E]">
                {ageDial % 8 === 0 ? '×8 ✓ ' : ''}
                {isSquare(ageDial) ? 'Square ✓ ' : ''}
                {isCube(ageDial) ? 'Cube ✓' : ''}
                {ageDial % 8 !== 0 && !isSquare(ageDial) && !isCube(ageDial) ? '—' : ''}
              </div>
            </div>
            <div className="rounded-lg bg-white border border-slate-200 p-2">
              <div className="text-slate-500">Next year ({ageDial + 1})</div>
              <div className="font-bold text-[#1E293B]">
                {isSquare(ageDial + 1) ? 'Square ✓ ' : ''}
                {isCube(ageDial + 1) ? 'Cube ✓' : ''}
                {!isSquare(ageDial + 1) && !isCube(ageDial + 1) ? '—' : ''}
              </div>
            </div>
          </div>
        </div>

        <div className="flex justify-center">
          <button
            type="button"
            onClick={() => {
              onMarkMove();
              if (c.check(ageDial)) {
                onDiscovery(c.way, `Cracked ${c.title}! Age ${ageDial} satisfies every clue!`);
                if (ageCase < 2) setAgeCase((ageCase + 1) as 0 | 1 | 2);
              } else {
                onNudge(
                  `Check the Last Year / This Year / Next Year badges for age ${ageDial} — spin the dial until all clues light up!`,
                  'thinking',
                );
              }
            }}
            className="tactile-btn min-h-[48px] px-7 rounded-xl bg-[#0D9488] text-white text-sm font-semibold hover:bg-[#0F766E] inline-flex items-center gap-2"
          >
            <Check className="w-4 h-4" />
            <span>Lock In Age {ageDial}</span>
          </button>
        </div>
      </div>
    );
  }

  // ---------------- MODE 8: PET SHOP (#71) ----------------
  if (mode === 'pet_shop') {
    const opts = [
      { id: '0', label: '£0 (Breaks even)' },
      { id: 'gain', label: '+£12 profit' },
      { id: 'loss', label: '−£12 loss' },
      { id: 'loss5', label: '−£5 loss' },
    ];

    return (
      <div className="space-y-4">
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div className="rounded-2xl border border-[#0D9488]/40 bg-white p-4 space-y-2">
            <div className="text-sm font-bold text-[#1E293B]">Item 1: Bought for £60 (+20%)</div>
            <div className="h-4 rounded-full bg-[#CCFBF1] overflow-hidden flex">
              <div className="bg-[#0D9488] h-full w-5/6" />
              <div className="bg-[#14B8A6] h-full w-1/6" />
            </div>
            <div className="text-xs font-mono text-[#0F766E]">
              {petPercentRevealed
                ? '10% = £6 → +20% = +£12 → Sold for £72'
                : 'Tap "Calculate 20% Bars" to see +20% of £60'}
            </div>
          </div>

          <div className="rounded-2xl border border-[#E11D48]/40 bg-white p-4 space-y-2">
            <div className="text-sm font-bold text-[#1E293B]">Item 2: Bought for £60 (−20%)</div>
            <div className="h-4 rounded-full bg-[#FEE2E2] overflow-hidden flex">
              <div className="bg-[#E11D48] h-full w-4/6" />
            </div>
            <div className="text-xs font-mono text-[#9F1239]">
              {petPercentRevealed
                ? '10% = £6 → −20% = −£12 → Sold for £48'
                : 'Tap "Calculate 20% Bars" to see −20% of £60'}
            </div>
          </div>
        </div>

        <div className="flex justify-center">
          <button
            type="button"
            onClick={() => {
              onMarkMove();
              soundFx.pop();
              setPetPercentRevealed(true);
            }}
            className="tactile-btn min-h-[44px] px-5 rounded-xl border border-slate-300 bg-[#FAF9F6] text-xs font-semibold text-[#1E293B]"
          >
            {petPercentRevealed
              ? 'Total Paid: £120 · Total Received: £72 + £48 = £120'
              : 'Calculate 20% Bar Breakdown'}
          </button>
        </div>

        <div className="flex flex-wrap justify-center gap-2">
          {opts.map((o) => (
            <button
              key={o.id}
              type="button"
              onClick={() => {
                onMarkMove();
                setPetChoice(o.id);
                if (o.id === '0') {
                  onDiscovery(
                    '£0 (breaks even)',
                    'Exact! +£12 and −£12 cancel out completely because both started at £60 (£72 + £48 = £120)!',
                  );
                } else {
                  onNudge('Compare Total Paid (£60 + £60) with Total Received (£72 + £48)!', 'thinking');
                }
              }}
              className={`tactile-btn min-h-[46px] px-4 rounded-xl border-2 text-xs font-bold ${
                petChoice === o.id
                  ? o.id === '0'
                    ? 'border-[#0D9488] bg-[#CCFBF1]/50 text-[#0F766E]'
                    : 'border-[#E11D48] bg-[#FEE2E2]/50 text-[#9F1239]'
                  : 'border-slate-300 bg-white text-[#1E293B] hover:border-[#0D9488]'
              }`}
            >
              {o.label}
            </button>
          ))}
        </div>
      </div>
    );
  }

  // ---------------- MODE 9: SLICK JIM (#76) ----------------
  if (mode === 'slick_jim') {
    const rounds = [
      {
        title: 'Round 1: Crisps Multi-Packs',
        left: { name: 'Deal A: 4 packs for £1.00', unit: '100p ÷ 4 = 25p per pack', winner: false },
        right: { name: 'Deal B: 5 packs for £1.20', unit: '120p ÷ 5 = 24p per pack', winner: true },
        way: 'R1: 5 packs £1.20 (24p ea)',
      },
      {
        title: 'Round 2: Cereal Boxes',
        left: { name: 'Deal A: 300g for £1.50', unit: '150p ÷ 3 = 50p per 100g', winner: false },
        right: { name: 'Deal B: 500g for £2.40', unit: '240p ÷ 5 = 48p per 100g', winner: true },
        way: 'R2: 500g £2.40 (48p/100g)',
      },
    ] as const;
    const r = rounds[jimRound];

    return (
      <div className="space-y-4">
        <div className="flex justify-center gap-2">
          {([0, 1] as const).map((i) => (
            <button
              key={i}
              type="button"
              onClick={() => {
                soundFx.tap();
                setJimRound(i);
              }}
              className={`tactile-btn min-h-[40px] px-4 rounded-xl text-xs font-semibold ${
                jimRound === i
                  ? 'bg-[#1E293B] text-white'
                  : 'bg-white border border-slate-300 text-slate-700'
              }`}
            >
              Round {i + 1}
            </button>
          ))}
        </div>

        <p className="text-sm font-bold text-[#1E293B] text-center">{r.title}</p>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          {[r.left, r.right].map((deal) => (
            <button
              key={deal.name}
              type="button"
              onClick={() => {
                onMarkMove();
                if (deal.winner) {
                  onDiscovery(r.way, `Smart shopping! ${deal.name} wins at ${deal.unit}!`);
                  if (jimRound === 0) setJimRound(1);
                } else {
                  onNudge(`Compare unit prices carefully! ${deal.unit} is slightly dearer per unit.`, 'thinking');
                }
              }}
              className="tactile-btn rounded-2xl border-2 border-slate-300 bg-white p-5 text-left hover:border-[#0D9488] space-y-2"
            >
              <div className="text-base font-bold text-[#1E293B]">{deal.name}</div>
              <div className="font-mono text-xs text-[#0F766E] bg-[#F3F2EE] rounded-lg px-2.5 py-1.5 inline-block">
                Unit price: {deal.unit}
              </div>
              <div className="text-xs font-semibold text-slate-500">Tap if this is Better Value</div>
            </button>
          ))}
        </div>
      </div>
    );
  }

  // ---------------- MODE 10: COLA IN THE BATH (#80) ----------------
  if (mode === 'cola_bath') {
    const exactCansForChoice = Math.round(bathLitres / 0.33);

    return (
      <div className="space-y-4">
        <div className="bg-[#FAF9F6] rounded-2xl p-4 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
            <span className="font-bold text-[#1E293B]">
              1. Pick a realistic family bathtub volume (normally 150–200 L):
            </span>
            <span className="font-mono text-base font-bold text-[#0F766E]">{bathLitres} litres</span>
          </div>
          <ColaBathtubSvg litres={bathLitres} maxLitres={220} />
          <input
            type="range"
            min={120}
            max={220}
            step={5}
            value={bathLitres}
            onChange={(e) => {
              onMarkMove();
              const nextL = Number(e.target.value);
              setBathLitres(nextL);
              setCanEstimate(String(Math.round(nextL / 0.33)));
            }}
            aria-label="Bathtub volume in litres"
            className="w-full accent-[#0D9488]"
          />
          <div className="text-center font-mono text-xs font-bold text-[#1E293B]">
            {bathLitres} L ÷ 0.33 L per can ≈ <span className="text-[#0F766E]">{exactCansForChoice} cans</span>
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-center gap-3">
          <label className="text-xs font-bold text-[#1E293B]" htmlFor="cola-est">
            Your final estimate (cans):
          </label>
          <input
            id="cola-est"
            type="number"
            value={canEstimate}
            onChange={(e) => {
              onMarkMove();
              setCanEstimate(e.target.value);
            }}
            className="w-28 min-h-[44px] px-3 rounded-xl border border-slate-300 bg-white font-mono text-base font-bold text-center"
          />
          <button
            type="button"
            onClick={() => {
              onMarkMove();
              const n = Number(canEstimate);
              if (n >= 450 && n <= 620) {
                onDiscovery(
                  `~${n} cans (${bathLitres}L bath)`,
                  `Great Fermi estimation! About ${n} cans (~${bathLitres} litres) sits right in the realistic bathtub range (450–620 cans)!`,
                );
              } else {
                onNudge(
                  `A standard family bathtub holds 150–200 litres (~3 cans per litre), which gives between 450 and 620 cans. Adjust your bath volume or estimate!`,
                  'thinking',
                );
              }
            }}
            className="tactile-btn min-h-[46px] px-6 rounded-xl bg-[#0D9488] text-white text-sm font-semibold hover:bg-[#0F766E] inline-flex items-center gap-2"
          >
            <Check className="w-4 h-4" />
            <span>Submit Estimate</span>
          </button>
        </div>
      </div>
    );
  }

  // ---------------- MODE 11: MILLENNIUM (#81) ----------------
  const pad2 = (n: number) => String(n).padStart(2, '0');

  return (
    <div className="space-y-4">
      <div className="flex justify-center gap-2">
        {([0, 1] as const).map((i) => (
          <button
            key={i}
            type="button"
            onClick={() => {
              soundFx.tap();
              setMilStage(i);
              if (i === 0) {
                setMilDay(1);
                setMilHours(0);
                setMilMins(30);
                setMilSecs(0);
              } else {
                setMilDay(2);
                setMilHours(8);
                setMilMins(0);
                setMilSecs(0);
              }
            }}
            className={`tactile-btn min-h-[40px] px-4 rounded-xl text-xs font-semibold ${
              milStage === i
                ? 'bg-[#1E293B] text-white'
                : 'bg-white border border-slate-300 text-slate-700'
            }`}
          >
            {i === 0 ? 'Stage 1: +2000 seconds' : 'Stage 2: +2000 minutes'}
          </button>
        ))}
      </div>

      <div className="bg-[#FAF9F6] rounded-2xl p-4 text-center space-y-3">
        <div className="text-xs font-semibold text-slate-600">
          {milStage === 0
            ? 'Start: 00:00:00 on 1 Jan 2000 → Set the clock for +2000 SECONDS (2000 ÷ 60 = 33 r 20):'
            : 'Start: 00:00 on 1 Jan 2000 → Set the clock for +2000 MINUTES (33 hr 20 min = 1 day + 9 hr 20 min):'}
        </div>
        <ClockFaceSvg
          hours={milHours}
          mins={milMins}
          secs={milStage === 0 ? milSecs : 0}
          isMatch={
            (milStage === 0 && milDay === 1 && milHours === 0 && milMins === 33 && milSecs === 20) ||
            (milStage === 1 && milDay === 2 && milHours === 9 && milMins === 20)
          }
        />
        <div className="font-mono text-3xl font-bold text-[#1E293B] tabular-nums">
          {milDay} Jan 2000 · {pad2(milHours)}:{pad2(milMins)}
          {milStage === 0 ? `:${pad2(milSecs)}` : ''}
        </div>

        <div className="flex flex-wrap justify-center gap-3 pt-1">
          {milStage === 1 && (
            <div className="flex items-center gap-1.5">
              <span className="text-xs font-semibold text-slate-600">Day:</span>
              {([1, 2] as const).map((d) => (
                <button
                  key={d}
                  type="button"
                  onClick={() => {
                    onMarkMove();
                    setMilDay(d);
                  }}
                  className={`tactile-btn min-h-[40px] px-3 rounded-lg font-mono text-xs font-bold ${
                    milDay === d ? 'bg-[#0D9488] text-white' : 'bg-white border border-slate-300'
                  }`}
                >
                  {d} Jan
                </button>
              ))}
            </div>
          )}

          {milStage === 1 && (
            <div className="flex items-center gap-1.5">
              <span className="text-xs font-semibold text-slate-600">Hr:</span>
              <button
                type="button"
                onClick={() => {
                  onMarkMove();
                  setMilHours((h) => (h + 23) % 24);
                }}
                className="tactile-btn w-11 h-11 rounded-xl border border-slate-300 bg-white font-bold"
              >
                −
              </button>
              <span className="font-mono text-sm font-bold w-6">{pad2(milHours)}</span>
              <button
                type="button"
                onClick={() => {
                  onMarkMove();
                  setMilHours((h) => (h + 1) % 24);
                }}
                className="tactile-btn w-11 h-11 rounded-xl border border-slate-300 bg-white font-bold"
              >
                +
              </button>
            </div>
          )}

          <div className="flex items-center gap-1.5">
            <span className="text-xs font-semibold text-slate-600">Min:</span>
            <button
              type="button"
              onClick={() => {
                onMarkMove();
                setMilMins((m) => (m + 59) % 60);
              }}
              className="tactile-btn w-11 h-11 rounded-xl border border-slate-300 bg-white font-bold"
            >
              −
            </button>
            <span className="font-mono text-sm font-bold w-6">{pad2(milMins)}</span>
            <button
              type="button"
              onClick={() => {
                onMarkMove();
                setMilMins((m) => (m + 1) % 60);
              }}
              className="tactile-btn w-11 h-11 rounded-xl border border-slate-300 bg-white font-bold"
            >
              +
            </button>
          </div>

          {milStage === 0 && (
            <div className="flex items-center gap-1.5">
              <span className="text-xs font-semibold text-slate-600">Sec:</span>
              <button
                type="button"
                onClick={() => {
                  onMarkMove();
                  setMilSecs((s) => (s + 55) % 60);
                }}
                className="tactile-btn w-11 h-11 rounded-xl border border-slate-300 bg-white font-bold"
              >
                −5
              </button>
              <span className="font-mono text-sm font-bold w-6">{pad2(milSecs)}</span>
              <button
                type="button"
                onClick={() => {
                  onMarkMove();
                  setMilSecs((s) => (s + 5) % 60);
                }}
                className="tactile-btn w-11 h-11 rounded-xl border border-slate-300 bg-white font-bold"
              >
                +5
              </button>
            </div>
          )}
        </div>
      </div>

      <div className="flex justify-center">
        <button
          type="button"
          onClick={() => {
            onMarkMove();
            if (milStage === 0) {
              if (milDay === 1 && milHours === 0 && milMins === 33 && milSecs === 20) {
                onDiscovery(
                  '2000s = 00:33:20 (1 Jan)',
                  'Spot on! 2000 seconds = 33 min 20 sec → 00:33:20 on 1 Jan 2000!',
                );
                setMilStage(1);
                setMilDay(2);
                setMilHours(8);
                setMilMins(0);
              } else {
                onNudge('Check 2000 ÷ 60: 33 × 60 = 1980, leaving 20 seconds!', 'thinking');
              }
            } else {
              if (milDay === 2 && milHours === 9 && milMins === 20) {
                onDiscovery(
                  '2000m = 09:20 (2 Jan)',
                  'Brilliant! 33 hours 20 minutes = 1 full day (24h) + 9 hours 20 minutes → 09:20 on 2 Jan 2000!',
                );
              } else {
                onNudge('33 hours 20 minutes minus 24 hours (1 day) leaves 9 hours and 20 minutes on 2 Jan!', 'thinking');
              }
            }
          }}
          className="tactile-btn min-h-[48px] px-7 rounded-xl bg-[#0D9488] text-white text-sm font-semibold hover:bg-[#0F766E] inline-flex items-center gap-2"
        >
          <Check className="w-4 h-4" />
          <span>Check Millennium Clock</span>
        </button>
      </div>
    </div>
  );
};
