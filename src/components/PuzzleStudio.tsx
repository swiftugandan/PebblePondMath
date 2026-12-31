import React, { useMemo, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  BookOpen,
  Check,
  CheckCircle2,
  Lightbulb,
  Pencil,
  RotateCcw,
  Sparkles,
  Star,
  X,
} from 'lucide-react';
import { PROBLEM_STRATEGIES, STRAND_META } from '../data/stemCurriculum';
import { soundFx } from '../lib/doodleSoundFx';
import type { PuzzleProgress, StemPuzzle, StickMood, StrategyId } from '../types';
import { RoughNotesOverlay } from './RoughNotesOverlay';
import { StickCharacter, UkCoinSketch } from './StickFigures';

interface PuzzleStudioProps {
  puzzle: StemPuzzle;
  existingProgress?: PuzzleProgress;
  onBack: () => void;
  onNextPuzzle?: () => void;
  onOpenTips?: () => void;
  onSaveProgress: (payload: {
    puzzleId: string;
    solvedWays: string[];
    completed: boolean;
    stars: number;
    hintsUsed: number;
    extensionSolved: boolean;
    reflectionStrategy?: StrategyId;
  }) => void;
}

export const PuzzleStudio: React.FC<PuzzleStudioProps> = ({
  puzzle,
  existingProgress,
  onBack,
  onNextPuzzle,
  onOpenTips,
  onSaveProgress,
}) => {
  const [solvedWays, setSolvedWays] = useState<string[]>(existingProgress?.solvedWays ?? []);
  const [hintsRevealed, setHintsRevealed] = useState<number>(existingProgress?.hintsUsed ?? 0);
  const [boardMovesCount, setBoardMovesCount] = useState<number>(0);
  const [clueGateWarned, setClueGateWarned] = useState<boolean>(false);
  const [clueDrawerOpen, setClueDrawerOpen] = useState<boolean>(false);
  const [notesOpen, setNotesOpen] = useState(false);
  const [mood, setMood] = useState<StickMood>('idle');
  const [feedback, setFeedback] = useState<{ kind: 'info' | 'good' | 'nudge'; text: string } | null>(
    null,
  );
  const [completedBanner, setCompletedBanner] = useState<boolean>(
    existingProgress?.status === 'completed',
  );
  const [reflectionStrategy, setReflectionStrategy] = useState<StrategyId | undefined>(
    existingProgress?.reflectionStrategy,
  );
  const [extensionDone, setExtensionDone] = useState<boolean>(
    existingProgress?.extensionSolved ?? false,
  );
  const [extraTwistOpen, setExtraTwistOpen] = useState<boolean>(
    existingProgress?.extensionSolved ?? false,
  );
  const [whatIfInput, setWhatIfInput] = useState<string>('');
  const [whatIfStatus, setWhatIfStatus] = useState<'idle' | 'nudge' | 'solved' | 'revealed'>(
    existingProgress?.extensionSolved ? 'solved' : 'idle',
  );

  // Manipulative-specific states
  // 1. pin_card_combo
  const [pickedNums, setPickedNums] = useState<number[]>([]);
  // 2. coin_shop
  const [coinTray, setCoinTray] = useState<number[]>([]);
  const [bags, setBags] = useState<number[]>([1, 2, 3, 9]);
  // 3. coin_rail
  const [railCoins, setRailCoins] = useState<number[]>([1, 10, 5, 20, 2]);
  const [selectedRailIdx, setSelectedRailIdx] = useState<number | null>(null);
  // 4. symmetry_line
  const [symSquares, setSymSquares] = useState<Array<'red' | 'green' | 'blue'>>([
    'red',
    'blue',
    'green',
    'red',
    'blue',
    'green',
  ]);
  // 5. crew_builder
  const [countA, setCountA] = useState<number>(
    Number((puzzle.config.itemA as { min?: number } | undefined)?.min ?? 1),
  );
  const [countB, setCountB] = useState<number>(
    Number((puzzle.config.itemB as { min?: number } | undefined)?.min ?? 1),
  );
  // 6. spatial_sum
  const isCross = puzzle.config.mode === 'cross';
  const [spatialSlots, setSpatialSlots] = useState<Array<number | null>>(
    isCross ? [null, null, null, null, null] : [null, null, null, null, null, null, null, null],
  );
  const [selectedTile, setSelectedTile] = useState<number | null>(null);
  const [crossStageIdx, setCrossStageIdx] = useState<number>(0);
  // 7. partition_scale
  const [bucketVals, setBucketVals] = useState<number[]>(
    puzzle.config.mode === 'cats' ? [3, 4, 5] : [1, 3, 5],
  );
  // 8. remainder_detective
  const [remVal, setRemVal] = useState<number>(Number(puzzle.config.start ?? 15));
  const [detCaseIdx, setDetCaseIdx] = useState<number>(0);
  const [detTens, setDetTens] = useState<number>(3);
  const [detUnits, setDetUnits] = useState<number>(5);

  // Growth-mindset stars: full 3★ for independent solves OR strategy nudges (Clues 1–2); 2★ if Worked Example (Step 3) is opened
  const starsEarned = useMemo(() => {
    return hintsRevealed >= 3 ? 2 : 3;
  }, [hintsRevealed]);

  const markBoardMove = () => {
    setBoardMovesCount((c) => c + 1);
    if (clueGateWarned) setClueGateWarned(false);
  };

  const recordDiscovery = (wayKey: string, successText: string) => {
    if (solvedWays.includes(wayKey)) {
      soundFx.splash();
      setMood('thinking');
      setFeedback({ kind: 'nudge', text: `You already found "${wayKey}"! Try a different way.` });
      return;
    }
    const nextWays = [...solvedWays, wayKey];
    setSolvedWays(nextWays);
    const nowDone = nextWays.length >= puzzle.targetWaysCount;
    if (nowDone) {
      soundFx.fanfare();
      setMood('celebrate');
      setCompletedBanner(true);
      setFeedback({
        kind: 'good',
        text: `${successText} Puzzle cracked — you earned ${starsEarned} stars!`,
      });
    } else {
      soundFx.chime();
      setMood('happy');
      setFeedback({
        kind: 'good',
        text: `${successText} (${nextWays.length} of ${puzzle.targetWaysCount} found!)`,
      });
    }
    onSaveProgress({
      puzzleId: puzzle.id,
      solvedWays: nextWays,
      completed: nowDone || completedBanner,
      stars: nowDone ? Math.max(existingProgress?.stars ?? 0, starsEarned) : existingProgress?.stars ?? 0,
      hintsUsed: hintsRevealed,
      extensionSolved: extensionDone,
      reflectionStrategy,
    });
  };

  const revealNextHint = () => {
    if (hintsRevealed >= 3) return;
    // Gentle two-tap productive-struggle gate before opening Clue 1 on an untouched board
    if (hintsRevealed === 0 && boardMovesCount === 0 && solvedWays.length === 0 && !clueGateWarned) {
      soundFx.tap();
      setMood('thinking');
      setClueGateWarned(true);
      return;
    }
    setClueGateWarned(false);
    soundFx.hint();
    setMood('thinking');
    setHintsRevealed((h) => Math.min(3, h + 1));
  };

  const markExtensionSolved = () => {
    soundFx.fanfare();
    setExtensionDone(true);
    setMood('celebrate');
    onSaveProgress({
      puzzleId: puzzle.id,
      solvedWays,
      completed: completedBanner,
      stars: Math.max(existingProgress?.stars ?? 0, completedBanner ? starsEarned : 0),
      hintsUsed: hintsRevealed,
      extensionSolved: true,
      reflectionStrategy,
    });
  };

  const handleSelectReflection = (stratId: StrategyId) => {
    soundFx.tap();
    setReflectionStrategy(stratId);
    onSaveProgress({
      puzzleId: puzzle.id,
      solvedWays,
      completed: completedBanner,
      stars: Math.max(existingProgress?.stars ?? 0, completedBanner ? starsEarned : 0),
      hintsUsed: hintsRevealed,
      extensionSolved: extensionDone,
      reflectionStrategy: stratId,
    });
  };

  const checkWhatIfAnswer = (rawInput: string) => {
    const clean = rawInput.trim().toLowerCase().replace(/\s+/g, '');
    if (!clean) return;
    const accepted = puzzle.whatIfCheck.acceptedAnswers.map((a) =>
      a.trim().toLowerCase().replace(/\s+/g, ''),
    );
    const unitPattern = /(p|cm|kg|eggs?|nuts?|breadcrumbs?|crumbs?)$/i;
    const cleanNoUnit = clean.replace(unitPattern, '');
    const isMatch = accepted.some(
      (acc) => clean === acc || (cleanNoUnit.length > 0 && cleanNoUnit === acc.replace(unitPattern, '')),
    );
    if (isMatch) {
      setWhatIfStatus('solved');
      if (!extensionDone) {
        markExtensionSolved();
      } else {
        soundFx.chime();
      }
    } else {
      soundFx.splash();
      setMood('thinking');
      setWhatIfStatus('nudge');
    }
  };

  // ==================== MANIPULATIVE RENDERERS ====================

  const renderPinCardCombo = () => {
    const mode = String(puzzle.config.mode);
    const items = (puzzle.config.items as number[]) || [];
    const targets = (puzzle.config.targets as number[]) || [12];
    const exactPick = puzzle.config.exactPick as number | undefined;
    const sum = pickedNums.reduce((a, b) => a + b, 0);

    const toggleItem = (n: number) => {
      soundFx.tap();
      markBoardMove();
      setMood('idle');
      setPickedNums((prev) => {
        if (prev.includes(n)) return prev.filter((x) => x !== n);
        if (exactPick && prev.length >= exactPick) return prev;
        return [...prev, n];
      });
    };

    const handleCheck = () => {
      if (exactPick && pickedNums.length !== exactPick) {
        soundFx.splash();
        setMood('oops');
        setFeedback({ kind: 'nudge', text: `Pick exactly ${exactPick} cards first!` });
        return;
      }
      if (!exactPick && pickedNums.length < 2) {
        soundFx.splash();
        setMood('oops');
        setFeedback({ kind: 'nudge', text: 'Knock down at least 2 pins first!' });
        return;
      }
      if (!targets.includes(sum)) {
        soundFx.splash();
        setMood('oops');
        setFeedback({
          kind: 'nudge',
          text: `Your total is ${sum}. Aim for ${targets.join(', ')}!`,
        });
        return;
      }
      const sorted = [...pickedNums].sort((a, b) => a - b);
      const key =
        mode === 'bowling' ? `Score ${sum}: ${sorted.join(' + ')}` : `${sorted.join(' + ')} = ${sum}`;
      recordDiscovery(key, `Nice one: ${key}!`);
      setPickedNums([]);
    };

    return (
      <div className="space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-3 bg-[#F3F2EE] px-4 py-3 rounded-xl border border-slate-200">
          <div className="text-sm text-slate-700">
            Total:{' '}
            <span className="font-mono font-bold text-lg text-[#0D9488] tabular-nums">{sum}</span>
            {exactPick && (
              <span className="ml-3 text-xs text-slate-500 font-mono tabular-nums">
                ({pickedNums.length}/{exactPick} cards)
              </span>
            )}
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => {
                soundFx.erase();
                setPickedNums([]);
              }}
              className="tactile-btn min-h-[44px] px-3.5 text-xs font-semibold text-slate-600 bg-white border border-slate-300 rounded-xl hover:bg-slate-50"
            >
              Clear
            </button>
            <button
              type="button"
              onClick={handleCheck}
              className="tactile-btn min-h-[44px] px-5 text-sm font-semibold text-white bg-[#0D9488] rounded-xl hover:bg-[#0F766E]"
            >
              {mode === 'bowling' ? 'Check Throw' : 'Check Hand'}
            </button>
          </div>
        </div>

        {mode === 'bowling' && (
          <div className="grid grid-cols-3 gap-2.5">
            {targets.map((t) => {
              const foundForTarget = solvedWays.filter((w) => w.startsWith(`Score ${t}:`)).length;
              const doneTarget = foundForTarget >= 2;
              return (
                <div
                  key={t}
                  className={`px-3 py-2 rounded-xl border text-center font-mono text-xs tabular-nums ${
                    doneTarget
                      ? 'bg-[#CCFBF1]/50 border-[#0D9488] text-[#0F766E] font-bold'
                      : 'bg-white border-slate-200 text-slate-700'
                  }`}
                >
                  Score {t}: {foundForTarget}/2 {doneTarget ? '✓' : ''}
                </div>
              );
            })}
          </div>
        )}

        {mode === 'bowling' ? (
          <div className="flex items-end justify-center gap-6 py-6">
            {items.map((pin) => {
              const down = pickedNums.includes(pin);
              return (
                <button
                  key={pin}
                  type="button"
                  onClick={() => toggleItem(pin)}
                  className={`group flex flex-col items-center gap-2 p-3 rounded-xl border-2 transition-transform duration-150 ${
                    down
                      ? 'border-[#0D9488] bg-[#CCFBF1]/40 -rotate-12 translate-y-2'
                      : 'border-slate-300 bg-white hover:-translate-y-1 hover:border-slate-800'
                  }`}
                >
                  <svg width="52" height="90" viewBox="0 0 52 90" aria-hidden="true">
                    <path
                      d="M 26 8 C 32 8, 34 17, 30 25 C 38 38, 41 62, 34 82 L 18 82 C 11 62, 14 38, 22 25 C 18 17, 20 8, 26 8 Z"
                      fill={down ? '#FEF3C7' : '#FFFFFF'}
                      stroke="#1E293B"
                      strokeWidth="2.6"
                    />
                    <line x1="19" y1="30" x2="33" y2="30" stroke="#E11D48" strokeWidth="2.5" />
                    <text
                      x="26"
                      y="62"
                      textAnchor="middle"
                      fontSize="20"
                      fontWeight="700"
                      fill="#1E293B"
                      fontFamily="JetBrains Mono, monospace"
                    >
                      {pin}
                    </text>
                  </svg>
                  <span className="text-xs font-semibold text-slate-700">
                    {down ? 'Knocked!' : `Pin ${pin}`}
                  </span>
                </button>
              );
            })}
          </div>
        ) : (
          <div className="grid grid-cols-5 gap-3 py-4">
            {items.map((card) => {
              const active = pickedNums.includes(card);
              return (
                <button
                  key={card}
                  type="button"
                  onClick={() => toggleItem(card)}
                  className={`h-24 rounded-xl border-2 font-mono text-2xl font-bold tabular-nums transition-all duration-150 flex flex-col items-center justify-center ${
                    active
                      ? 'border-[#0D9488] bg-[#CCFBF1]/50 text-[#0F766E] -translate-y-1 shadow-[3px_3px_0_0_#0D9488]'
                      : 'border-[#1E293B] bg-white text-[#1E293B] hover:-translate-y-0.5 shadow-[2px_2px_0_0_#CBD5E1]'
                  }`}
                >
                  <span>{card}</span>
                  <span className="text-[11px] font-sans font-medium text-slate-500 mt-1">
                    {active ? 'Picked' : 'Tap'}
                  </span>
                </button>
              );
            })}
          </div>
        )}
      </div>
    );
  };

  const renderCoinShop = () => {
    const mode = String(puzzle.config.mode);

    if (mode === 'money_bags') {
      const sum = bags.reduce((a, b) => a + b, 0);
      // Compute every subset sum payable with the 4 bags
      const payable = new Set<number>();
      for (let mask = 1; mask < 16; mask++) {
        let s = 0;
        for (let i = 0; i < 4; i++) {
          if (mask & (1 << i)) s += bags[i];
        }
        payable.add(s);
      }
      const coveredCount = Array.from({ length: 15 }, (_, idx) => idx + 1).filter((v) =>
        payable.has(v),
      ).length;

      const adjustBag = (idx: number, delta: number) => {
        soundFx.tap();
        markBoardMove();
        setMood('idle');
        setBags((prev) => {
          const next = [...prev];
          next[idx] = Math.max(1, Math.min(12, next[idx] + delta));
          return next;
        });
      };

      const checkBags = () => {
        if (sum !== 15) {
          soundFx.splash();
          setMood('oops');
          setFeedback({
            kind: 'nudge',
            text: `Your 4 bags add up to ${sum}p — Ram has 15p in total!`,
          });
          return;
        }
        if (coveredCount < 15) {
          const missing = Array.from({ length: 15 }, (_, i) => i + 1).find((v) => !payable.has(v));
          soundFx.splash();
          setMood('thinking');
          setFeedback({
            kind: 'nudge',
            text: `Close! Your bags total 15p, but you cannot make ${missing}p without opening a bag.`,
          });
          return;
        }
        const key = [...bags].sort((a, b) => a - b).map((v) => `${v}p`).join(', ');
        recordDiscovery(key, `Spot on! ${key} can pay every amount from 1p to 15p!`);
      };

      return (
        <div className="space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-3 bg-[#F3F2EE] px-4 py-3 rounded-xl border border-slate-200">
            <div className="text-sm text-slate-700">
              Total in bags:{' '}
              <span
                className={`font-mono font-bold text-lg tabular-nums ${
                  sum === 15 ? 'text-[#0D9488]' : 'text-[#D97706]'
                }`}
              >
                {sum}p / 15p
              </span>
              <span className="ml-3 text-xs text-slate-600 font-mono tabular-nums">
                Amounts you can pay: {coveredCount}/15
              </span>
            </div>
            <button
              type="button"
              onClick={checkBags}
              className="tactile-btn min-h-[44px] px-5 text-sm font-semibold text-white bg-[#0D9488] rounded-xl hover:bg-[#0F766E]"
            >
              Check Bags
            </button>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
            {bags.map((val, idx) => (
              <div
                key={idx}
                className="sketch-card rounded-xl p-4 flex flex-col items-center gap-3"
              >
                <span className="text-xs font-semibold text-slate-500">Bag {idx + 1}</span>
                <svg width="56" height="58" viewBox="0 0 56 58" aria-hidden="true">
                  <path
                    d="M 18 14 L 14 6 L 28 11 L 42 6 L 38 14 C 48 22, 50 48, 38 52 L 18 52 C 6 48, 8 22, 18 14 Z"
                    fill="#FEF3C7"
                    stroke="#1E293B"
                    strokeWidth="2.4"
                  />
                  <line x1="17" y1="15" x2="39" y2="15" stroke="#D97706" strokeWidth="2.4" />
                  <text
                    x="28"
                    y="39"
                    textAnchor="middle"
                    fontSize="16"
                    fontWeight="700"
                    fill="#1E293B"
                    fontFamily="JetBrains Mono, monospace"
                  >
                    {val}p
                  </text>
                </svg>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => adjustBag(idx, -1)}
                    className="tactile-btn w-11 h-11 rounded-xl border border-slate-300 bg-white font-bold text-base text-slate-700 hover:bg-slate-100"
                  >
                    −
                  </button>
                  <button
                    type="button"
                    onClick={() => adjustBag(idx, 1)}
                    className="tactile-btn w-11 h-11 rounded-xl border border-slate-300 bg-white font-bold text-base text-slate-700 hover:bg-slate-100"
                  >
                    +
                  </button>
                </div>
              </div>
            ))}
          </div>

          <div>
            <p className="text-xs font-semibold text-slate-600 mb-2">
              Amounts from 1p to 15p your closed bags can pay:
            </p>
            <div className="grid grid-cols-5 sm:grid-cols-8 gap-1.5">
              {Array.from({ length: 15 }, (_, i) => i + 1).map((price) => {
                const ok = payable.has(price);
                return (
                  <div
                    key={price}
                    className={`py-1.5 text-center rounded-lg border font-mono text-xs font-semibold tabular-nums ${
                      ok
                        ? 'bg-[#CCFBF1] border-[#0D9488] text-[#0F766E]'
                        : 'bg-slate-50 border-slate-200 text-slate-400'
                    }`}
                  >
                    {price}p {ok ? '✓' : '·'}
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      );
    }

    const coins = (puzzle.config.coins as number[]) || [1, 2, 5];
    const targetPence = Number(puzzle.config.targetPence ?? 6);
    const exactCount = puzzle.config.exactCount as number | undefined;
    const maxCoins = Number(puzzle.config.maxCoins ?? 10);
    const isStamps = mode === 'stamps';
    const currentSum = coinTray.reduce((a, b) => a + b, 0);

    const addCoin = (val: number) => {
      if (coinTray.length >= maxCoins) return;
      soundFx.tap();
      markBoardMove();
      setMood('idle');
      setCoinTray((prev) => [...prev, val]);
    };

    const removeAt = (idx: number) => {
      soundFx.erase();
      setCoinTray((prev) => prev.filter((_, i) => i !== idx));
    };

    const checkPayment = () => {
      if (currentSum !== targetPence) {
        soundFx.splash();
        setMood('oops');
        setFeedback({
          kind: 'nudge',
          text: `Your total is ${currentSum}p — aim for exactly ${targetPence}p!`,
        });
        return;
      }
      if (exactCount && coinTray.length !== exactCount) {
        soundFx.splash();
        setMood('oops');
        setFeedback({
          kind: 'nudge',
          text: `Total is ${targetPence}p, but Tilly used EXACTLY ${exactCount} stamps (you have ${coinTray.length})!`,
        });
        return;
      }
      const sorted = [...coinTray].sort((a, b) => b - a);
      const key = sorted.map((c) => `${c}p`).join(' + ');
      recordDiscovery(key, `Exact match: ${key} = ${targetPence}p!`);
      setCoinTray([]);
    };

    return (
      <div className="space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-3 bg-[#F3F2EE] px-4 py-3 rounded-xl border border-slate-200">
          <div className="text-sm text-slate-700 flex flex-wrap items-center gap-3">
            <span>
              Total:{' '}
              <span
                className={`font-mono font-bold text-lg tabular-nums ${
                  currentSum === targetPence ? 'text-[#0D9488]' : 'text-[#1E293B]'
                }`}
              >
                {currentSum}p / {targetPence}p
              </span>
            </span>
            {exactCount && (
              <span className="font-mono text-xs text-slate-600 tabular-nums">
                Stamps: {coinTray.length}/{exactCount}
              </span>
            )}
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => {
                soundFx.erase();
                setCoinTray([]);
              }}
              className="tactile-btn min-h-[44px] px-3.5 text-xs font-semibold text-slate-600 bg-white border border-slate-300 rounded-xl hover:bg-slate-50"
            >
              Clear
            </button>
            <button
              type="button"
              onClick={checkPayment}
              className="tactile-btn min-h-[44px] px-5 text-sm font-semibold text-white bg-[#0D9488] rounded-xl hover:bg-[#0F766E]"
            >
              {isStamps ? 'Post Parcel' : 'Pay Exact Amount'}
            </button>
          </div>
        </div>

        {/* Picker buttons */}
        <div>
          <p className="text-xs font-semibold text-slate-600 mb-2">
            Tap to add {isStamps ? 'stamps to the parcel' : 'coins to the tray'}:
          </p>
          <div className="flex flex-wrap items-center gap-3">
            {coins.map((c) => (
              <button
                key={c}
                type="button"
                onClick={() => addCoin(c)}
                className="inline-flex items-center gap-2 px-3.5 py-2.5 rounded-xl border-2 border-[#1E293B] bg-white hover:-translate-y-0.5 transition-transform shadow-[2px_2px_0_0_#CBD5E1]"
              >
                {isStamps ? (
                  <span className="w-10 h-10 rounded border-2 border-dashed border-[#0D9488] bg-[#CCFBF1]/40 flex items-center justify-center font-mono font-bold text-sm text-[#1E293B]">
                    {c}p
                  </span>
                ) : (
                  <UkCoinSketch pence={c} size={42} />
                )}
                <span className="text-sm font-semibold text-slate-800">+ {c}p</span>
              </button>
            ))}
          </div>
        </div>

        {/* Active tray */}
        <div className="min-h-[120px] rounded-xl border-2 border-dashed border-slate-300 bg-white/80 p-4 flex flex-wrap items-center gap-2.5">
          {coinTray.length === 0 ? (
            <p className="text-sm text-slate-400 mx-auto">
              Tap {isStamps ? 'stamps' : 'coins'} above to make {targetPence}p. Tap a piece here to take it off.
            </p>
          ) : (
            coinTray.map((val, idx) => (
              <button
                key={`${val}_${idx}`}
                type="button"
                onClick={() => removeAt(idx)}
                title="Click to remove"
                className="hover:scale-95 transition-transform"
              >
                {isStamps ? (
                  <span className="inline-flex items-center justify-center w-12 h-12 rounded-md border-2 border-dashed border-[#0D9488] bg-[#FEF3C7] font-mono font-bold text-sm text-[#1E293B]">
                    {val}p
                  </span>
                ) : (
                  <UkCoinSketch pence={val} size={46} />
                )}
              </button>
            ))
          )}
        </div>
      </div>
    );
  };

  const renderCoinRail = () => {
    const firstThree = railCoins[0] + railCoins[1] + railCoins[2];
    const lastThree = railCoins[2] + railCoins[3] + railCoins[4];
    const doubleCheck = railCoins[4] === railCoins[0] * 2;
    const allGood = firstThree === 27 && lastThree === 31 && doubleCheck;

    const handleSlotClick = (idx: number) => {
      soundFx.tap();
      markBoardMove();
      if (selectedRailIdx === null) {
        setSelectedRailIdx(idx);
        return;
      }
      if (selectedRailIdx === idx) {
        setSelectedRailIdx(null);
        return;
      }
      const next = [...railCoins];
      [next[selectedRailIdx], next[idx]] = [next[idx], next[selectedRailIdx]];
      setRailCoins(next);
      setSelectedRailIdx(null);

      const f3 = next[0] + next[1] + next[2];
      const l3 = next[2] + next[3] + next[4];
      const dbl = next[4] === next[0] * 2;
      if (f3 === 27 && l3 === 31 && dbl) {
        const key = next.map((c) => `${c}p`).join(', ');
        recordDiscovery(key, `Every clue matches! Order: ${key}`);
      }
    };

    return (
      <div className="space-y-6">
        <p className="text-sm text-slate-600">
          Tap one coin, then tap another coin to swap their spots on the rail.
        </p>

        <div className="grid grid-cols-5 gap-3 py-4">
          {railCoins.map((val, idx) => {
            const selected = selectedRailIdx === idx;
            return (
              <button
                key={`${val}_${idx}`}
                type="button"
                onClick={() => handleSlotClick(idx)}
                className={`p-3 rounded-xl border-2 flex flex-col items-center gap-2 transition-all ${
                  selected
                    ? 'border-[#0D9488] bg-[#CCFBF1]/50 -translate-y-1'
                    : 'border-slate-300 bg-white hover:border-slate-800'
                }`}
              >
                <span className="text-[11px] font-mono text-slate-400">Slot {idx + 1}</span>
                <UkCoinSketch pence={val} size={52} selected={selected} />
              </button>
            );
          })}
        </div>

        <div className="space-y-2.5 bg-[#F3F2EE] p-4 rounded-xl border border-slate-200 text-sm">
          <div className="flex items-center justify-between">
            <span className="text-slate-700">1. First three coins total 27p</span>
            <span
              className={`font-mono font-semibold tabular-nums ${
                firstThree === 27 ? 'text-[#0D9488]' : 'text-slate-600'
              }`}
            >
              {firstThree}p {firstThree === 27 ? '✓ Match' : ''}
            </span>
          </div>
          <div className="flex items-center justify-between">
            <span className="text-slate-700">2. Last three coins total 31p</span>
            <span
              className={`font-mono font-semibold tabular-nums ${
                lastThree === 31 ? 'text-[#0D9488]' : 'text-slate-600'
              }`}
            >
              {lastThree}p {lastThree === 31 ? '✓ Match' : ''}
            </span>
          </div>
          <div className="flex items-center justify-between">
            <span className="text-slate-700">3. Last coin is DOUBLE the first coin</span>
            <span
              className={`font-mono font-semibold tabular-nums ${
                doubleCheck ? 'text-[#0D9488]' : 'text-slate-600'
              }`}
            >
              {railCoins[0]}p → {railCoins[4]}p {doubleCheck ? '✓ Match' : ''}
            </span>
          </div>
          {allGood && (
            <p className="pt-2 text-xs font-semibold text-[#0F766E]">
              All three clues match at the same time!
            </p>
          )}
        </div>
      </div>
    );
  };

  const renderSymmetryLine = () => {
    const counts = {
      red: symSquares.filter((c) => c === 'red').length,
      green: symSquares.filter((c) => c === 'green').length,
      blue: symSquares.filter((c) => c === 'blue').length,
    };
    const balanced = counts.red === 2 && counts.green === 2 && counts.blue === 2;
    const isMirror =
      symSquares[0] === symSquares[5] &&
      symSquares[1] === symSquares[4] &&
      symSquares[2] === symSquares[3];

    const cycle = (idx: number) => {
      soundFx.tap();
      markBoardMove();
      setMood('idle');
      const order: Array<'red' | 'green' | 'blue'> = ['red', 'green', 'blue'];
      setSymSquares((prev) => {
        const next = [...prev];
        next[idx] = order[(order.indexOf(prev[idx]) + 1) % 3];
        return next;
      });
    };

    const styleMap = {
      red: { bg: '#FEE2E2', border: '#E11D48', text: '#9F1239', letter: 'R' },
      green: { bg: '#CCFBF1', border: '#0D9488', text: '#115E59', letter: 'G' },
      blue: { bg: '#E0F2FE', border: '#0284C7', text: '#075985', letter: 'B' },
    };

    const checkSym = () => {
      if (!balanced) {
        soundFx.splash();
        setMood('oops');
        setFeedback({
          kind: 'nudge',
          text: `You need 2 Red, 2 Green, and 2 Blue (currently ${counts.red}R, ${counts.green}G, ${counts.blue}B).`,
        });
        return;
      }
      if (!isMirror) {
        soundFx.splash();
        setMood('thinking');
        setFeedback({
          kind: 'nudge',
          text: 'Check the dotted mirror line: Square 1 must match 6, 2 matches 5, and 3 matches 4!',
        });
        return;
      }
      const key = symSquares.map((c) => styleMap[c].letter).join('');
      recordDiscovery(key, `Mirror pattern found: ${key}!`);
    };

    return (
      <div className="space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-3 bg-[#F3F2EE] px-4 py-3 rounded-xl border border-slate-200 text-sm">
          <div className="flex items-center gap-3 font-mono text-xs tabular-nums">
            <span className={counts.red === 2 ? 'text-[#0D9488] font-bold' : 'text-slate-600'}>
              Red: {counts.red}/2
            </span>
            <span>·</span>
            <span className={counts.green === 2 ? 'text-[#0D9488] font-bold' : 'text-slate-600'}>
              Green: {counts.green}/2
            </span>
            <span>·</span>
            <span className={counts.blue === 2 ? 'text-[#0D9488] font-bold' : 'text-slate-600'}>
              Blue: {counts.blue}/2
            </span>
            <span>·</span>
            <span className={isMirror ? 'text-[#0D9488] font-bold' : 'text-slate-500'}>
              {isMirror ? 'Mirror ✓' : 'Not a mirror yet'}
            </span>
          </div>
          <button
            type="button"
            onClick={checkSym}
            className="tactile-btn min-h-[44px] px-5 text-sm font-semibold text-white bg-[#0D9488] rounded-xl hover:bg-[#0F766E]"
          >
            Check Mirror Line
          </button>
        </div>

        <div className="flex items-center justify-center gap-2 sm:gap-3 py-8">
          {symSquares.slice(0, 3).map((col, idx) => (
            <button
              key={idx}
              type="button"
              onClick={() => cycle(idx)}
              className="w-14 h-14 sm:w-16 sm:h-16 rounded-xl border-2 font-mono font-bold text-lg transition-transform hover:-translate-y-0.5 flex flex-col items-center justify-center"
              style={{
                backgroundColor: styleMap[col].bg,
                borderColor: styleMap[col].border,
                color: styleMap[col].text,
              }}
            >
              <span>{styleMap[col].letter}</span>
              <span className="text-[10px] font-sans font-medium">{idx + 1}</span>
            </button>
          ))}
          <div className="h-20 border-l-2 border-dashed border-[#1E293B] mx-1 sm:mx-2 flex items-center">
            <span className="sr-only">Mirror line</span>
          </div>
          {symSquares.slice(3, 6).map((col, offset) => {
            const idx = offset + 3;
            return (
              <button
                key={idx}
                type="button"
                onClick={() => cycle(idx)}
                className="w-14 h-14 sm:w-16 sm:h-16 rounded-xl border-2 font-mono font-bold text-lg transition-transform hover:-translate-y-0.5 flex flex-col items-center justify-center"
                style={{
                  backgroundColor: styleMap[col].bg,
                  borderColor: styleMap[col].border,
                  color: styleMap[col].text,
                }}
              >
                <span>{styleMap[col].letter}</span>
                <span className="text-[10px] font-sans font-medium">{idx + 1}</span>
              </button>
            );
          })}
        </div>
        <p className="text-center text-xs text-slate-500">
          Tap any square to switch its colour: Red (R), Green (G), or Blue (B).
        </p>
      </div>
    );
  };

  const renderCrewBuilder = () => {
    const unitName = String(puzzle.config.unitName ?? 'units');
    const targetTotal = Number(puzzle.config.targetTotal ?? 23);
    const itemA = puzzle.config.itemA as { name: string; value: number; min: number; max: number };
    const itemB = puzzle.config.itemB as { name: string; value: number; min: number; max: number };
    const totalA = countA * itemA.value;
    const totalB = countB * itemB.value;
    const grand = totalA + totalB;

    const renderUnitPictorial = (value: number, accent: string) => {
      const lowerUnit = unitName.toLowerCase();
      if (lowerUnit.includes('star')) {
        // Fireworks: 3 or 4 crisp gold stars
        return (
          <svg width="36" height="24" viewBox="0 0 36 24" aria-hidden="true">
            {Array.from({ length: value }).map((_, i) => {
              const cx = value === 3 ? 7 + i * 11 : 6 + i * 8;
              const cy = i % 2 === 0 ? 9 : 15;
              return (
                <path
                  key={i}
                  d={`M ${cx} ${cy - 4.2} L ${cx + 1.3} ${cy - 1.3} L ${cx + 4.2} ${cy} L ${cx + 1.3} ${cy + 1.3} L ${cx} ${cy + 4.2} L ${cx - 1.3} ${cy + 1.3} L ${cx - 4.2} ${cy} L ${cx - 1.3} ${cy - 1.3} Z`}
                  fill="#F59E0B"
                  stroke="#1E293B"
                  strokeWidth="1"
                />
              );
            })}
          </svg>
        );
      }
      if (lowerUnit.includes('wheel')) {
        // Toy Shop: 3 or 5 sketched wheels
        return (
          <svg width="40" height="22" viewBox="0 0 40 22" aria-hidden="true">
            {Array.from({ length: value }).map((_, i) => {
              const cols = value <= 3 ? 3 : 3;
              const row = Math.floor(i / cols);
              const col = i % cols;
              const cx = 8 + col * 12 + (row === 1 ? 6 : 0);
              const cy = value <= 3 ? 11 : 6 + row * 10;
              return (
                <g key={i}>
                  <circle cx={cx} cy={cy} r="4.2" fill="#FFFFFF" stroke="#1E293B" strokeWidth="1.5" />
                  <circle cx={cx} cy={cy} r="1.2" fill={accent} />
                </g>
              );
            })}
          </svg>
        );
      }
      if (lowerUnit.includes('leg')) {
        // Spaceship: little alien dome with 2 or 3 visible legs
        return (
          <svg width="34" height="24" viewBox="0 0 34 24" aria-hidden="true">
            <ellipse cx="17" cy="9" rx="9" ry="6" fill="#FFFFFF" stroke="#1E293B" strokeWidth="1.6" />
            <circle cx="14.5" cy="8.5" r="1.2" fill="#1E293B" />
            <circle cx="19.5" cy="8.5" r="1.2" fill="#1E293B" />
            {Array.from({ length: value }).map((_, i) => {
              const x = value === 2 ? 12 + i * 10 : 10 + i * 7;
              return (
                <line
                  key={i}
                  x1={x}
                  y1="14"
                  x2={x + (i === 0 ? -2 : i === value - 1 ? 2 : 0)}
                  y2="22"
                  stroke="#1E293B"
                  strokeWidth="1.8"
                  strokeLinecap="round"
                />
              );
            })}
          </svg>
        );
      }
      // Spots (Zids 4 spots, Zods 9 spots) or generic countable dots
      const cols = value <= 4 ? 2 : 3;
      const rows = Math.ceil(value / cols);
      return (
        <svg width="32" height="26" viewBox="0 0 32 26" aria-hidden="true">
          {Array.from({ length: value }).map((_, i) => {
            const col = i % cols;
            const row = Math.floor(i / cols);
            const cx = cols === 2 ? 10 + col * 12 : 6 + col * 10;
            const cy = rows <= 2 ? 8 + row * 10 : 5 + row * 8;
            return (
              <circle
                key={i}
                cx={cx}
                cy={cy}
                r={value > 6 ? 2.6 : 3.2}
                fill={accent}
                stroke="#1E293B"
                strokeWidth="1"
              />
            );
          })}
        </svg>
      );
    };

    const checkCrew = () => {
      if (grand !== targetTotal) {
        soundFx.splash();
        setMood('oops');
        setFeedback({
          kind: 'nudge',
          text: `Current total is ${grand} ${unitName} (${
            grand < targetTotal ? `${targetTotal - grand} too few` : `${grand - targetTotal} too many`
          }).`,
        });
        return;
      }
      const key = `${countA} ${itemA.name}s + ${countB} ${itemB.name}s`;
      recordDiscovery(key, `Spot on! ${key} = ${targetTotal} ${unitName}!`);
    };

    return (
      <div className="space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-3 bg-[#F3F2EE] px-4 py-3 rounded-xl border border-slate-200">
          <div className="font-mono text-sm text-slate-700 tabular-nums">
            ({countA} × {itemA.value}) + ({countB} × {itemB.value}) ={' '}
            <span
              className={`text-lg font-bold ${
                grand === targetTotal ? 'text-[#0D9488]' : 'text-[#1E293B]'
              }`}
            >
              {grand} / {targetTotal} {unitName}
            </span>
          </div>
          <button
            type="button"
            onClick={checkCrew}
            className="tactile-btn min-h-[44px] px-5 text-sm font-semibold text-white bg-[#0D9488] rounded-xl hover:bg-[#0F766E]"
          >
            Check Answer
          </button>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          {[
            { item: itemA, count: countA, setCount: setCountA, accent: '#0D9488', tint: '#CCFBF1' },
            { item: itemB, count: countB, setCount: setCountB, accent: '#0284C7', tint: '#E0F2FE' },
          ].map(({ item, count, setCount, accent, tint }) => (
            <div key={item.name} className="sketch-card rounded-xl p-4 space-y-3">
              <div className="flex items-center justify-between">
                <div>
                  <h4 className="font-semibold text-slate-900">{item.name}</h4>
                  <p className="text-xs text-slate-500 font-mono">
                    {item.value} {unitName} each · min {item.min}
                  </p>
                </div>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      soundFx.tap();
                      markBoardMove();
                      setCount((c) => Math.max(item.min, c - 1));
                    }}
                    className="w-10 h-10 rounded-lg border border-slate-300 bg-white font-bold text-slate-700 hover:bg-slate-100"
                  >
                    −
                  </button>
                  <span className="w-7 text-center font-mono font-bold text-lg tabular-nums">
                    {count}
                  </span>
                  <button
                    type="button"
                    onClick={() => {
                      soundFx.tap();
                      markBoardMove();
                      setCount((c) => Math.min(item.max, c + 1));
                    }}
                    className="w-10 h-10 rounded-lg border border-slate-300 bg-white font-bold text-slate-700 hover:bg-slate-100"
                  >
                    +
                  </button>
                </div>
              </div>

              {/* Pictorial CPA units so children can visually skip-count */}
              <div className="flex flex-wrap gap-2 min-h-[68px] p-2.5 rounded-lg bg-slate-50 border border-slate-200">
                {Array.from({ length: count }).map((_, idx) => (
                  <div
                    key={idx}
                    className="px-2 py-1.5 rounded-lg border flex flex-col items-center justify-center gap-0.5"
                    style={{ backgroundColor: tint, borderColor: accent, color: '#1E293B' }}
                  >
                    {renderUnitPictorial(item.value, accent)}
                    <span className="font-mono text-[11px] font-bold leading-none">
                      {item.value}
                    </span>
                  </div>
                ))}
              </div>
              <p className="text-xs text-slate-600 font-mono tabular-nums">
                Total here: {count * item.value} {unitName}
              </p>
            </div>
          ))}
        </div>
      </div>
    );
  };

  const renderSpatialSum = () => {
    const pool = (puzzle.config.pool as number[]) || [1, 2, 3, 4, 5];
    const usedSet = new Set(spatialSlots.filter((v): v is number => v !== null));

    const placeOnSlot = (slotIdx: number) => {
      soundFx.tap();
      markBoardMove();
      if (spatialSlots[slotIdx] !== null && selectedTile === null) {
        setSpatialSlots((prev) => {
          const next = [...prev];
          next[slotIdx] = null;
          return next;
        });
        return;
      }
      if (selectedTile !== null) {
        setSpatialSlots((prev) => {
          const next = prev.map((v) => (v === selectedTile ? null : v));
          next[slotIdx] = selectedTile;
          return next;
        });
        setSelectedTile(null);
      }
    };

    if (isCross) {
      const targetSums = (puzzle.config.targetSums as number[]) || [10, 8];
      const activeTarget = targetSums[crossStageIdx] ?? 10;
      // Slots: 0=Top, 1=Left, 2=Centre, 3=Right, 4=Bottom
      const across = (spatialSlots[1] ?? 0) + (spatialSlots[2] ?? 0) + (spatialSlots[3] ?? 0);
      const down = (spatialSlots[0] ?? 0) + (spatialSlots[2] ?? 0) + (spatialSlots[4] ?? 0);
      const allFilled = spatialSlots.every((v) => v !== null);

      const checkCross = () => {
        if (!allFilled) {
          soundFx.splash();
          setMood('oops');
          setFeedback({ kind: 'nudge', text: 'Place all 5 numbers onto the 5 plates first!' });
          return;
        }
        if (across !== activeTarget || down !== activeTarget) {
          soundFx.splash();
          setMood('thinking');
          setFeedback({
            kind: 'nudge',
            text: `Across is ${across} and Down is ${down}. Make BOTH lines add up to ${activeTarget}!`,
          });
          return;
        }
        const key = `Line sum ${activeTarget} (centre ${spatialSlots[2]})`;
        recordDiscovery(key, `Yes! Both lines add up to ${activeTarget}!`);
        if (crossStageIdx === 0 && targetSums.length > 1) {
          setCrossStageIdx(1);
          setSpatialSlots([null, null, null, null, null]);
        }
      };

      const renderPlate = (slotIdx: number, label: string) => {
        const val = spatialSlots[slotIdx];
        return (
          <button
            type="button"
            onClick={() => placeOnSlot(slotIdx)}
            className={`w-16 h-16 rounded-full border-2 font-mono text-xl font-bold tabular-nums flex flex-col items-center justify-center transition-all ${
              val !== null
                ? 'border-[#0D9488] bg-[#CCFBF1]/60 text-[#0F766E]'
                : selectedTile !== null
                  ? 'border-dashed border-[#0D9488] bg-[#CCFBF1]/20'
                  : 'border-slate-400 bg-white text-slate-400'
            }`}
          >
            <span>{val ?? '?'}</span>
            <span className="text-[9px] font-sans font-normal text-slate-500">{label}</span>
          </button>
        );
      };

      return (
        <div className="space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-3 bg-[#F3F2EE] px-4 py-3 rounded-xl border border-slate-200">
            <div className="flex items-center gap-2">
              {targetSums.map((t, idx) => (
                <button
                  key={t}
                  type="button"
                  onClick={() => {
                    setCrossStageIdx(idx);
                    setSpatialSlots([null, null, null, null, null]);
                  }}
                  className={`px-3 py-1 rounded-lg text-xs font-semibold ${
                    crossStageIdx === idx
                      ? 'bg-[#1E293B] text-white'
                      : 'bg-white text-slate-600 border border-slate-300'
                  }`}
                >
                  Target {t}
                </button>
              ))}
              <span className="text-xs font-mono text-slate-600 ml-2 tabular-nums">
                Across: {across} · Down: {down}
              </span>
            </div>
            <button
              type="button"
              onClick={checkCross}
              className="tactile-btn min-h-[44px] px-5 text-sm font-semibold text-white bg-[#0D9488] rounded-xl hover:bg-[#0F766E]"
            >
              Check Cross
            </button>
          </div>

          <div className="flex flex-col items-center gap-3 py-2">
            <div>{renderPlate(0, 'Top')}</div>
            <div className="flex items-center gap-3">
              {renderPlate(1, 'Left')}
              {renderPlate(2, 'Centre')}
              {renderPlate(3, 'Right')}
            </div>
            <div>{renderPlate(4, 'Bottom')}</div>
          </div>

          <div className="flex flex-wrap items-center justify-center gap-2.5 pt-2">
            {pool.map((n) => {
              const used = usedSet.has(n);
              const sel = selectedTile === n;
              return (
                <button
                  key={n}
                  type="button"
                  disabled={used}
                  onClick={() => {
                    soundFx.tap();
                    setSelectedTile(sel ? null : n);
                  }}
                  className={`w-12 h-12 rounded-xl border-2 font-mono font-bold text-lg ${
                    used
                      ? 'border-slate-200 bg-slate-100 text-slate-300 cursor-not-allowed'
                      : sel
                        ? 'border-[#0D9488] bg-[#0D9488] text-white -translate-y-0.5'
                        : 'border-[#1E293B] bg-white text-[#1E293B] hover:-translate-y-0.5'
                  }`}
                >
                  {n}
                </button>
              );
            })}
          </div>
          <p className="text-center text-xs text-slate-500">
            Tap a number tile below, then tap a plate. Tap a filled plate to clear it.
          </p>
        </div>
      );
    }

    // Albert Square (8 houses around a 3x3 ring: 0=TL, 1=TM, 2=TR, 3=ML, 4=MR, 5=BL, 6=BM, 7=BR)
    const targetSide = Number(puzzle.config.targetSideSum ?? 15);
    const topSum = (spatialSlots[0] ?? 0) + (spatialSlots[1] ?? 0) + (spatialSlots[2] ?? 0);
    const botSum = (spatialSlots[5] ?? 0) + (spatialSlots[6] ?? 0) + (spatialSlots[7] ?? 0);
    const leftSum = (spatialSlots[0] ?? 0) + (spatialSlots[3] ?? 0) + (spatialSlots[5] ?? 0);
    const rightSum = (spatialSlots[2] ?? 0) + (spatialSlots[4] ?? 0) + (spatialSlots[7] ?? 0);

    const checkSquare = () => {
      if (spatialSlots.some((v) => v === null)) {
        soundFx.splash();
        setMood('oops');
        setFeedback({ kind: 'nudge', text: 'Place all 8 house numbers (1 to 8) around Albert Square!' });
        return;
      }
      if (
        topSum === targetSide &&
        botSum === targetSide &&
        leftSum === targetSide &&
        rightSum === targetSide
      ) {
        const key = spatialSlots.join('-');
        recordDiscovery(key, 'Every side of Albert Square totals 15!');
      } else {
        soundFx.splash();
        setMood('thinking');
        setFeedback({
          kind: 'nudge',
          text: `Top=${topSum}, Bottom=${botSum}, Left=${leftSum}, Right=${rightSum}. Aim for 15 on all four sides!`,
        });
      }
    };

    const renderHouse = (slotIdx: number) => {
      const val = spatialSlots[slotIdx];
      return (
        <button
          type="button"
          onClick={() => placeOnSlot(slotIdx)}
          className={`h-16 rounded-xl border-2 font-mono text-xl font-bold tabular-nums flex flex-col items-center justify-center transition-all ${
            val !== null
              ? 'border-[#0D9488] bg-[#CCFBF1]/60 text-[#0F766E]'
              : selectedTile !== null
                ? 'border-dashed border-[#0D9488] bg-white'
                : 'border-slate-400 bg-white text-slate-400'
          }`}
        >
          {val ?? '?'}
        </button>
      );
    };

    return (
      <div className="space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-3 bg-[#F3F2EE] px-4 py-3 rounded-xl border border-slate-200 text-xs font-mono tabular-nums">
          <div className="flex flex-wrap gap-3">
            <span className={topSum === targetSide ? 'text-[#0D9488] font-bold' : 'text-slate-600'}>
              Top: {topSum}/15
            </span>
            <span className={botSum === targetSide ? 'text-[#0D9488] font-bold' : 'text-slate-600'}>
              Bottom: {botSum}/15
            </span>
            <span className={leftSum === targetSide ? 'text-[#0D9488] font-bold' : 'text-slate-600'}>
              Left: {leftSum}/15
            </span>
            <span className={rightSum === targetSide ? 'text-[#0D9488] font-bold' : 'text-slate-600'}>
              Right: {rightSum}/15
            </span>
          </div>
          <button
            type="button"
            onClick={checkSquare}
            className="tactile-btn min-h-[44px] px-5 font-sans text-sm font-semibold text-white bg-[#0D9488] rounded-xl hover:bg-[#0F766E]"
          >
            Check Square
          </button>
        </div>

        <div className="max-w-xs mx-auto grid grid-cols-3 gap-3 py-2">
          {renderHouse(0)}
          {renderHouse(1)}
          {renderHouse(2)}
          {renderHouse(3)}
          <div className="h-16 rounded-xl bg-[#F3F2EE] border border-dashed border-slate-300 flex items-center justify-center text-[11px] font-semibold text-slate-500">
            Square Park
          </div>
          {renderHouse(4)}
          {renderHouse(5)}
          {renderHouse(6)}
          {renderHouse(7)}
        </div>

        <div className="flex flex-wrap items-center justify-center gap-2">
          {pool.map((n) => {
            const used = usedSet.has(n);
            const sel = selectedTile === n;
            return (
              <button
                key={n}
                type="button"
                disabled={used}
                onClick={() => {
                  soundFx.tap();
                  setSelectedTile(sel ? null : n);
                }}
                className={`w-11 h-11 rounded-xl border-2 font-mono font-bold text-base ${
                  used
                    ? 'border-slate-200 bg-slate-100 text-slate-300 cursor-not-allowed'
                    : sel
                      ? 'border-[#0D9488] bg-[#0D9488] text-white'
                      : 'border-[#1E293B] bg-white text-[#1E293B]'
                }`}
              >
                {n}
              </button>
            );
          })}
        </div>
      </div>
    );
  };

  const renderPartitionScale = () => {
    const mode = String(puzzle.config.mode);

    if (mode === 'cats') {
      const pairs = puzzle.config.pairs as { a: number; b: number; target: number; label: string }[];
      const allBalanced = pairs.every((p) => bucketVals[p.a] + bucketVals[p.b] === p.target);
      const allDistinct = new Set(bucketVals).size === 3;

      const checkCats = () => {
        if (!allBalanced || !allDistinct) {
          soundFx.splash();
          setMood('thinking');
          setFeedback({
            kind: 'nudge',
            text: 'Keep tuning the cats until all three scales read 7kg, 8kg, and 11kg!',
          });
          return;
        }
        const key = `Cat 1: ${bucketVals[0]}kg, Cat 2: ${bucketVals[1]}kg, Cat 3: ${bucketVals[2]}kg`;
        recordDiscovery(key, `All three scales balance! ${key}`);
      };

      return (
        <div className="space-y-5">
          <div className="grid grid-cols-3 gap-3">
            {['Cat 1', 'Cat 2', 'Cat 3'].map((name, idx) => (
              <div key={name} className="sketch-card rounded-xl p-4 flex flex-col items-center gap-2.5">
                <span className="text-sm font-semibold text-slate-800">{name}</span>
                <span className="font-mono text-2xl font-bold text-[#0D9488] tabular-nums">
                  {bucketVals[idx]}kg
                </span>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      soundFx.tap();
                      markBoardMove();
                      setBucketVals((prev) => prev.map((v, i) => (i === idx ? Math.max(1, v - 1) : v)));
                    }}
                    className="tactile-btn w-11 h-11 rounded-xl border border-slate-300 bg-white font-bold text-base hover:bg-slate-100"
                  >
                    −
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      soundFx.tap();
                      markBoardMove();
                      setBucketVals((prev) => prev.map((v, i) => (i === idx ? Math.min(10, v + 1) : v)));
                    }}
                    className="tactile-btn w-11 h-11 rounded-xl border border-slate-300 bg-white font-bold text-base hover:bg-slate-100"
                  >
                    +
                  </button>
                </div>
              </div>
            ))}
          </div>

          <div className="space-y-2.5 bg-[#F3F2EE] p-4 rounded-xl border border-slate-200">
            {pairs.map((p) => {
              const actual = bucketVals[p.a] + bucketVals[p.b];
              const ok = actual === p.target;
              return (
                <div key={p.label} className="flex items-center justify-between text-sm">
                  <span className="font-medium text-slate-700">
                    {p.label} (target {p.target}kg)
                  </span>
                  <span
                    className={`font-mono font-bold tabular-nums ${
                      ok ? 'text-[#0D9488]' : 'text-slate-600'
                    }`}
                  >
                    {actual}kg {ok ? '✓ Balanced' : actual < p.target ? 'Too light' : 'Too heavy'}
                  </span>
                </div>
              );
            })}
          </div>

          <div className="flex justify-end">
            <button
              type="button"
              onClick={checkCats}
              className="tactile-btn min-h-[44px] px-5 text-sm font-semibold text-white bg-[#0D9488] rounded-xl hover:bg-[#0F766E]"
            >
              Check Scales
            </button>
          </div>
        </div>
      );
    }

    // Odd-number bucket partition (#10 Birds' Eggs, #31 Three Monkeys)
    const total = Number(puzzle.config.total ?? 25);
    const buckets = (puzzle.config.buckets as string[]) || ['A', 'B', 'C'];
    const mustBeDistinct = Boolean(puzzle.config.mustBeDistinct);
    const itemLabel = String(puzzle.config.itemLabel ?? 'items');
    const sum = bucketVals.reduce((a, b) => a + b, 0);
    const allOdd = bucketVals.every((v) => v % 2 === 1);
    const isDistinct = new Set(bucketVals).size === bucketVals.length;

    const checkPartition = () => {
      if (sum !== total) {
        soundFx.splash();
        setMood('oops');
        setFeedback({ kind: 'nudge', text: `Total is ${sum} ${itemLabel} — aim for exactly ${total}!` });
        return;
      }
      if (!allOdd) {
        soundFx.splash();
        setMood('oops');
        setFeedback({ kind: 'nudge', text: 'Every bucket must have an ODD number (1, 3, 5, 7...)!' });
        return;
      }
      if (mustBeDistinct && !isDistinct) {
        soundFx.splash();
        setMood('oops');
        setFeedback({ kind: 'nudge', text: 'Each monkey must eat a DIFFERENT odd number!' });
        return;
      }
      const sorted = [...bucketVals].sort((a, b) => a - b);
      const key = sorted.join(' + ');
      recordDiscovery(key, `Great split: ${key} = ${total} ${itemLabel}!`);
    };

    return (
      <div className="space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-3 bg-[#F3F2EE] px-4 py-3 rounded-xl border border-slate-200 text-sm">
          <div className="font-mono tabular-nums">
            Total:{' '}
            <span className={`font-bold text-lg ${sum === total ? 'text-[#0D9488]' : 'text-[#1E293B]'}`}>
              {sum} / {total} {itemLabel}
            </span>
          </div>
          <button
            type="button"
            onClick={checkPartition}
            className="tactile-btn min-h-[44px] px-5 text-sm font-semibold text-white bg-[#0D9488] rounded-xl hover:bg-[#0F766E]"
          >
            Check Split
          </button>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          {buckets.map((label, idx) => {
            const v = bucketVals[idx];
            const odd = v % 2 === 1;
            const pairCount = Math.floor(v / 2);
            return (
              <div key={label} className="sketch-card rounded-xl p-4 flex flex-col items-center gap-2.5">
                <span className="text-sm font-semibold text-slate-800">{label}</span>
                <span className="font-mono text-2xl font-bold tabular-nums text-[#1E293B]">{v}</span>
                <span className={`text-[11px] font-semibold ${odd ? 'text-[#0D9488]' : 'text-[#E11D48]'}`}>
                  {odd ? 'Odd ✓ (1 left over)' : 'Even (all in pairs)'}
                </span>

                {/* Pictorial CPA odd/even visual: neat pairs + amber lone odd unit */}
                <div className="w-full min-h-[44px] rounded-lg bg-slate-50 border border-slate-200 p-2 flex flex-wrap items-center justify-center gap-1.5">
                  {Array.from({ length: pairCount }).map((_, pIdx) => (
                    <span
                      key={pIdx}
                      className="inline-flex items-center gap-0.5 px-1 py-0.5 rounded bg-white border border-slate-200"
                      aria-hidden="true"
                    >
                      <span className="w-2.5 h-3 rounded-full bg-[#0D9488]/75 border border-[#1E293B]/60 inline-block" />
                      <span className="w-2.5 h-3 rounded-full bg-[#0D9488]/75 border border-[#1E293B]/60 inline-block" />
                    </span>
                  ))}
                  {odd && (
                    <span
                      className="inline-flex items-center px-1.5 py-0.5 rounded bg-[#FEF3C7] border border-[#D97706]"
                      title="Lone odd piece"
                      aria-hidden="true"
                    >
                      <span className="w-2.5 h-3 rounded-full bg-[#F59E0B] border border-[#92400E] inline-block" />
                    </span>
                  )}
                </div>

                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => {
                      soundFx.tap();
                      markBoardMove();
                      setBucketVals((prev) => prev.map((x, i) => (i === idx ? Math.max(1, x - 2) : x)));
                    }}
                    className="tactile-btn min-h-[44px] min-w-[44px] px-2 text-xs font-bold rounded-xl border border-slate-300 bg-white font-mono hover:bg-slate-100"
                  >
                    −2
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      soundFx.tap();
                      markBoardMove();
                      setBucketVals((prev) => prev.map((x, i) => (i === idx ? Math.max(1, x - 1) : x)));
                    }}
                    className="tactile-btn min-h-[44px] min-w-[44px] px-2 text-xs font-bold rounded-xl border border-slate-300 bg-white font-mono hover:bg-slate-100"
                  >
                    −1
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      soundFx.tap();
                      markBoardMove();
                      setBucketVals((prev) => prev.map((x, i) => (i === idx ? Math.min(total - 2, x + 1) : x)));
                    }}
                    className="tactile-btn min-h-[44px] min-w-[44px] px-2 text-xs font-bold rounded-xl border border-slate-300 bg-white font-mono hover:bg-slate-100"
                  >
                    +1
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      soundFx.tap();
                      markBoardMove();
                      setBucketVals((prev) => prev.map((x, i) => (i === idx ? Math.min(total - 2, x + 2) : x)));
                    }}
                    className="tactile-btn min-h-[44px] min-w-[44px] px-2 text-xs font-bold rounded-xl border border-slate-300 bg-white font-mono hover:bg-slate-100"
                  >
                    +2
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    );
  };

  const renderRemainderDetective = () => {
    const mode = String(puzzle.config.mode);

    if (mode === 'detective') {
      const cases = puzzle.config.cases as {
        id: string;
        title: string;
        answer: number;
        clues: { label: string; test: string }[];
      }[];
      const activeCase = cases[detCaseIdx] ?? cases[0];
      const num = detTens * 10 + detUnits;

      const evalClue = (test: string): boolean => {
        if (test === 'lt50') return num < 50;
        if (test === 'sum12') return detTens + detUnits === 12;
        if (test === 'diff4') return Math.abs(detTens - detUnits) === 4;
        if (test === 'gt50') return num > 50;
        if (test === 'odd') return num % 2 === 1;
        if (test === 'half') return detTens === detUnits * 2 || detUnits === detTens * 2;
        return false;
      };

      const checkSafe = () => {
        if (num !== activeCase.answer) {
          soundFx.splash();
          setMood('thinking');
          setFeedback({ kind: 'nudge', text: `Check the clues below — ${num} doesn’t pass every clue yet!` });
          return;
        }
        const key = `${activeCase.title}: ${num}`;
        recordDiscovery(key, `Case cracked! The mystery number is ${num}!`);
        if (detCaseIdx === 0 && cases.length > 1) {
          setDetCaseIdx(1);
          setDetTens(5);
          setDetUnits(5);
        }
      };

      return (
        <div className="space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-2 bg-[#F3F2EE] px-4 py-3 rounded-xl border border-slate-200">
            <div className="flex items-center gap-2">
              {cases.map((c, idx) => (
                <button
                  key={c.id}
                  type="button"
                  onClick={() => setDetCaseIdx(idx)}
                  className={`px-3 py-1 rounded-lg text-xs font-semibold ${
                    detCaseIdx === idx
                      ? 'bg-[#1E293B] text-white'
                      : 'bg-white text-slate-600 border border-slate-300'
                  }`}
                >
                  Case {idx + 1}
                </button>
              ))}
            </div>
            <button
              type="button"
              onClick={checkSafe}
              className="tactile-btn min-h-[44px] px-5 text-sm font-semibold text-white bg-[#0D9488] rounded-xl hover:bg-[#0F766E]"
            >
              Unlock Safe
            </button>
          </div>

          <div className="flex items-center justify-center gap-6 py-4">
            {[
              { label: 'Tens digit', val: detTens, setVal: setDetTens, min: 1, max: 9 },
              { label: 'Ones digit', val: detUnits, setVal: setDetUnits, min: 0, max: 9 },
            ].map(({ label, val, setVal, min, max }) => (
              <div key={label} className="sketch-card-ink rounded-xl p-4 flex flex-col items-center gap-2 w-32">
                <span className="text-xs font-semibold text-slate-500">{label}</span>
                <button
                  type="button"
                  onClick={() => {
                    soundFx.tap();
                    markBoardMove();
                    setVal((v) => (v >= max ? min : v + 1));
                  }}
                  className="tactile-btn w-full min-h-[44px] rounded-xl bg-[#F3F2EE] hover:bg-slate-200 font-bold text-slate-700"
                >
                  ▲
                </button>
                <span className="font-mono text-4xl font-bold tabular-nums text-[#1E293B]">{val}</span>
                <button
                  type="button"
                  onClick={() => {
                    soundFx.tap();
                    markBoardMove();
                    setVal((v) => (v <= min ? max : v - 1));
                  }}
                  className="tactile-btn w-full min-h-[44px] rounded-xl bg-[#F3F2EE] hover:bg-slate-200 font-bold text-slate-700"
                >
                  ▼
                </button>
              </div>
            ))}
          </div>

          <div className="space-y-2 bg-[#F3F2EE] p-4 rounded-xl border border-slate-200">
            <p className="text-xs font-semibold text-slate-500 mb-1">{activeCase.title}</p>
            {activeCase.clues.map((clue) => {
              const pass = evalClue(clue.test);
              return (
                <div key={clue.label} className="flex items-center justify-between text-sm">
                  <span className="text-slate-700">{clue.label}</span>
                  <span className={`font-mono text-xs font-bold ${pass ? 'text-[#0D9488]' : 'text-slate-400'}`}>
                    {pass ? '✓ Passes' : 'Not yet'}
                  </span>
                </div>
              );
            })}
          </div>
        </div>
      );
    }

    // Remainder Egg / Breadcrumb Grouper (#30 Susie the Snake, #38 Maisie the Mouse)
    const min = Number(puzzle.config.min ?? 4);
    const max = Number(puzzle.config.max ?? 25);
    const divA = Number(puzzle.config.divA ?? 4);
    const remA = Number(puzzle.config.remA ?? 3);
    const divB = Number(puzzle.config.divB ?? 5);
    const remB = Number(puzzle.config.remB ?? 4);
    const itemName = String(puzzle.config.itemName ?? 'eggs');
    const answer = Number(puzzle.config.answer ?? 19);

    const groupsA = Math.floor(remVal / divA);
    const leftA = remVal % divA;
    const groupsB = Math.floor(remVal / divB);
    const leftB = remVal % divB;
    const passA = leftA === remA;
    const passB = leftB === remB;

    const checkRem = () => {
      if (remVal !== answer) {
        soundFx.splash();
        setMood('thinking');
        setFeedback({
          kind: 'nudge',
          text: `${remVal} leaves ${leftA} in ${divA}s and ${leftB} in ${divB}s. We want ${remA} left in ${divA}s and ${remB} left in ${divB}s!`,
        });
        return;
      }
      recordDiscovery(`${remVal} ${itemName}`, `Spot on! ${remVal} ${itemName} fits BOTH boxes!`);
    };

    return (
      <div className="space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-3 bg-[#F3F2EE] px-4 py-3 rounded-xl border border-slate-200">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => {
                soundFx.tap();
                markBoardMove();
                setRemVal((v) => Math.max(min, v - 1));
              }}
              className="w-10 h-10 rounded-lg border border-slate-300 bg-white font-bold hover:bg-slate-100"
            >
              −
            </button>
            <span className="font-mono text-2xl font-bold tabular-nums text-[#1E293B]">
              {remVal} {itemName}
            </span>
            <button
              type="button"
              onClick={() => {
                soundFx.tap();
                markBoardMove();
                setRemVal((v) => Math.min(max, v + 1));
              }}
              className="w-10 h-10 rounded-lg border border-slate-300 bg-white font-bold hover:bg-slate-100"
            >
              +
            </button>
          </div>
          <button
            type="button"
            onClick={checkRem}
            className="tactile-btn min-h-[44px] px-5 text-sm font-semibold text-white bg-[#0D9488] rounded-xl hover:bg-[#0F766E]"
          >
            Check {remVal}
          </button>
        </div>

        <input
          type="range"
          min={min}
          max={max}
          value={remVal}
          onChange={(e) => {
            markBoardMove();
            setRemVal(Number(e.target.value));
          }}
          aria-label={`Test number of ${itemName}`}
          className="w-full accent-[#0D9488]"
        />

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          {[
            { div: divA, targetRem: remA, groups: groupsA, left: leftA, pass: passA },
            { div: divB, targetRem: remB, groups: groupsB, left: leftB, pass: passB },
          ].map((tray) => (
            <div
              key={tray.div}
              className={`rounded-xl border-2 p-4 space-y-3 ${
                tray.pass ? 'border-[#0D9488] bg-[#CCFBF1]/25' : 'border-slate-200 bg-white'
              }`}
            >
              <div className="flex items-center justify-between text-xs font-semibold">
                <span className="text-slate-700">
                  {tray.groups} full {tray.div}-packs
                </span>
                <span className={`font-mono ${tray.pass ? 'text-[#0D9488]' : 'text-slate-500'}`}>
                  {tray.left} left (need {tray.targetRem}) {tray.pass ? '✓' : ''}
                </span>
              </div>
              {/* Pictorial CPA dot-group packs + highlighted leftover dots */}
              <div className="flex flex-wrap items-center gap-2">
                {Array.from({ length: tray.groups }).map((_, gi) => (
                  <div
                    key={gi}
                    className="p-1.5 rounded-lg border border-slate-300 bg-slate-50 flex flex-wrap gap-1 max-w-[54px] justify-center"
                    title={`Full group of ${tray.div}`}
                  >
                    {Array.from({ length: tray.div }).map((__, di) => (
                      <span
                        key={di}
                        className="w-2.5 h-2.5 rounded-full bg-[#0D9488] border border-[#1E293B]/60 inline-block"
                      />
                    ))}
                  </div>
                ))}
                {tray.left > 0 && (
                  <div
                    className="p-1.5 rounded-lg border-2 border-[#D97706] bg-[#FEF3C7] flex items-center gap-1"
                    title={`${tray.left} left over`}
                  >
                    {Array.from({ length: tray.left }).map((_, li) => (
                      <span
                        key={li}
                        className="w-2.5 h-2.5 rounded-full bg-[#F59E0B] border border-[#92400E] inline-block"
                      />
                    ))}
                    <span className="font-mono text-[11px] font-bold text-[#92400E] ml-0.5">
                      +{tray.left}
                    </span>
                  </div>
                )}
              </div>
            </div>
          ))}
        </div>
      </div>
    );
  };

  const renderActiveManipulative = () => {
    switch (puzzle.manipulative) {
      case 'pin_card_combo':
        return renderPinCardCombo();
      case 'coin_shop':
        return renderCoinShop();
      case 'coin_rail':
        return renderCoinRail();
      case 'symmetry_line':
        return renderSymmetryLine();
      case 'crew_builder':
        return renderCrewBuilder();
      case 'spatial_sum':
        return renderSpatialSum();
      case 'partition_scale':
        return renderPartitionScale();
      case 'remainder_detective':
        return renderRemainderDetective();
      default:
        return null;
    }
  };

  const resetBoard = () => {
    soundFx.erase();
    setPickedNums([]);
    setCoinTray([]);
    setBags([1, 2, 3, 9]);
    setRailCoins([1, 10, 5, 20, 2]);
    setSelectedRailIdx(null);
    setSymSquares(['red', 'blue', 'green', 'red', 'blue', 'green']);
    setCountA(Number((puzzle.config.itemA as { min?: number } | undefined)?.min ?? 1));
    setCountB(Number((puzzle.config.itemB as { min?: number } | undefined)?.min ?? 1));
    setSpatialSlots(
      isCross
        ? [null, null, null, null, null]
        : [null, null, null, null, null, null, null, null],
    );
    setSelectedTile(null);
    setBucketVals(puzzle.config.mode === 'cats' ? [3, 4, 5] : [1, 3, 5]);
    setRemVal(Number(puzzle.config.start ?? 15));
    setDetTens(3);
    setDetUnits(5);
    setFeedback(null);
    setMood('idle');
  };

  const progressRatio = Math.min(100, Math.round((solvedWays.length / Math.max(1, puzzle.targetWaysCount)) * 100));
  const earnedStarsDisplay = Math.max(existingProgress?.stars ?? 0, starsEarned);

  return (
    <div className="max-w-4xl mx-auto space-y-5">
      {/* Clean Distraction-Free Top Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <button
          type="button"
          onClick={onBack}
          className="min-h-[44px] px-1 inline-flex items-center gap-1.5 text-sm font-semibold text-slate-600 hover:text-[#0D9488] transition-colors"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>Back</span>
        </button>

        {/* Visual Progress Dots (or slim bar for >8 ways) */}
        <div
          className="flex items-center gap-2.5"
          aria-label={`Found ${solvedWays.length} of ${puzzle.targetWaysCount}`}
        >
          {puzzle.targetWaysCount <= 8 ? (
            <div className="flex items-center gap-1.5">
              {Array.from({ length: puzzle.targetWaysCount }).map((_, idx) => {
                const filled = idx < solvedWays.length;
                return (
                  <span
                    key={idx}
                    className={`w-3 h-3 rounded-full transition-colors ${
                      filled
                        ? 'bg-[#0D9488]'
                        : 'border-2 border-slate-300 bg-white'
                    }`}
                  />
                );
              })}
            </div>
          ) : (
            <div className="w-28 h-2 rounded-full bg-slate-200 overflow-hidden">
              <div
                className="h-full bg-[#0D9488] transition-all duration-300"
                style={{ width: `${progressRatio}%` }}
              />
            </div>
          )}
          <span className="font-mono text-xs font-semibold text-slate-500 tabular-nums">
            {solvedWays.length} of {puzzle.targetWaysCount}
          </span>
        </div>

        {/* Quiet On-Demand Helper Buttons (Clear Board stays safely inside board) */}
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => {
              soundFx.tap();
              setNotesOpen((o) => !o);
            }}
            className={`tactile-btn min-h-[44px] inline-flex items-center gap-1.5 px-3.5 rounded-xl text-xs font-semibold border whitespace-nowrap ${
              notesOpen
                ? 'bg-[#1E293B] text-white border-[#1E293B]'
                : 'bg-white text-slate-700 border-slate-200 hover:border-slate-300'
            }`}
          >
            <Pencil className="w-3.5 h-3.5" />
            <span>{notesOpen ? 'Hide Draw' : 'Draw'}</span>
          </button>
          <button
            type="button"
            onClick={() => {
              soundFx.tap();
              setClueDrawerOpen((o) => !o);
            }}
            className={`tactile-btn min-h-[44px] inline-flex items-center gap-1.5 px-3.5 rounded-xl text-xs font-semibold border whitespace-nowrap ${
              clueDrawerOpen
                ? 'bg-[#FFFBEB] text-[#92400E] border-[#F59E0B]'
                : 'bg-white text-slate-700 border-slate-200 hover:border-[#D97706]'
            }`}
          >
            <Lightbulb className="w-3.5 h-3.5 text-[#D97706]" />
            <span>{hintsRevealed > 0 ? `Clue (${hintsRevealed}/3)` : 'Clue'}</span>
          </button>
        </div>
      </div>

      {/* Full-Width Centered Puzzle Sheet (Dot-grid reserved strictly here) */}
      <div className="relative sketch-paper rounded-3xl border border-slate-200/90 shadow-sm p-5 sm:p-8 space-y-6">
        <RoughNotesOverlay open={notesOpen} onClose={() => setNotesOpen(false)} />

        {/* Story Header (Generous 17-18px measure for ages 6-10) */}
        <div className="flex items-start justify-between gap-5 pb-5 border-b border-slate-200/80">
          <div className="space-y-2">
            <div className="text-xs font-semibold text-slate-500">
              {STRAND_META[puzzle.strand].kidLabel} · {puzzle.recommendedYears}
            </div>
            <h1 className="text-2xl sm:text-3xl font-bold text-[#1E293B] tracking-tight">
              {puzzle.title}
            </h1>
            <p className="text-[17px] sm:text-lg text-slate-700 leading-[1.6] max-w-[58ch]">
              {puzzle.storyPrompt}
            </p>
          </div>
          <div className="hidden sm:block shrink-0 pt-1">
            <StickCharacter avatar={puzzle.hostAvatar} mood={mood} size={78} />
          </div>
        </div>

        {/* Collapsible On-Demand Clue Drawer */}
        {clueDrawerOpen && (
          <div className="rounded-2xl bg-[#FFFBEB] border border-[#FDE68A] p-4 sm:p-5 space-y-3.5">
            <div className="flex items-center justify-between gap-3">
              <div>
                <h2 className="text-sm font-bold text-[#92400E] flex items-center gap-1.5">
                  <Lightbulb className="w-4 h-4 text-[#D97706]" />
                  <span>Need a Clue? ({hintsRevealed}/3)</span>
                </h2>
                <p className="text-xs text-[#92400E]/80 mt-0.5">
                  Clues 1 &amp; 2 keep all 3★. Only Step 3 shows a worked example (2★).
                </p>
              </div>
              <button
                type="button"
                onClick={() => setClueDrawerOpen(false)}
                aria-label="Close Clue Drawer"
                className="min-h-[36px] min-w-[36px] rounded-lg text-[#92400E]/70 hover:bg-[#FEF3C7] inline-flex items-center justify-center"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {clueGateWarned && hintsRevealed === 0 && (
              <div className="text-xs text-[#92400E] bg-white/80 border border-[#F59E0B]/50 rounded-xl p-3 leading-relaxed">
                Try one move on the board first! Tap <strong>Show Clue 1</strong> again if you still want a peek.
              </div>
            )}

            {hintsRevealed > 0 && (
              <ol className="space-y-2">
                {puzzle.hints.slice(0, hintsRevealed).map((hint, idx) => (
                  <li
                    key={idx}
                    className={`text-sm text-slate-800 leading-relaxed rounded-xl p-3.5 border ${
                      idx === 2
                        ? 'bg-white border-slate-200'
                        : 'bg-white/85 border-[#FDE68A]'
                    }`}
                  >
                    <span className="font-bold text-[#92400E] mr-1.5">
                      {idx === 2 ? 'Worked Example:' : `Clue ${idx + 1}:`}
                    </span>
                    {hint}
                  </li>
                ))}
              </ol>
            )}

            <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
              <button
                type="button"
                disabled={hintsRevealed >= 3}
                onClick={revealNextHint}
                className="tactile-btn min-h-[44px] px-4 rounded-xl text-xs font-semibold border border-[#F59E0B]/60 bg-white text-[#92400E] hover:bg-[#FEF3C7]/60 disabled:opacity-45 disabled:cursor-not-allowed"
              >
                {hintsRevealed === 0
                  ? 'Show Clue 1 (Keeps all 3★)'
                  : hintsRevealed === 1
                    ? 'Show Clue 2 (Keeps all 3★)'
                    : hintsRevealed === 2
                      ? 'Show One Worked Example (2★)'
                      : 'All 3 Steps Shown'}
              </button>

              {onOpenTips && (
                <button
                  type="button"
                  onClick={onOpenTips}
                  className="min-h-[40px] px-2 inline-flex items-center gap-1.5 text-xs font-semibold text-[#92400E]/85 hover:text-[#92400E] underline underline-offset-2"
                >
                  <BookOpen className="w-3.5 h-3.5" />
                  <span>Open Puzzle Tips</span>
                </button>
              )}
            </div>
          </div>
        )}

        {/* Active Interactive Manipulative Stage */}
        <div className="space-y-4">
          {renderActiveManipulative()}

          <div className="flex justify-end pt-1">
            <button
              type="button"
              onClick={resetBoard}
              className="min-h-[40px] px-3 rounded-xl inline-flex items-center gap-1.5 text-xs font-medium text-slate-500 hover:text-slate-800 hover:bg-slate-100 transition-colors"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>Clear Board</span>
            </button>
          </div>
        </div>

        {/* Inline Feedback */}
        {feedback && (
          <div
            className={`px-4 py-3.5 rounded-2xl border text-sm font-medium flex items-center gap-2.5 ${
              feedback.kind === 'good'
                ? 'bg-[#CCFBF1]/45 border-[#0D9488]/50 text-[#0F766E]'
                : 'bg-[#FFFBEB] border-[#F59E0B]/50 text-[#92400E]'
            }`}
          >
            {feedback.kind === 'good' ? (
              <CheckCircle2 className="w-4 h-4 shrink-0" />
            ) : (
              <Lightbulb className="w-4 h-4 shrink-0" />
            )}
            <span>{feedback.text}</span>
          </div>
        )}

        {/* Compact Found-So-Far Strip (Only appears once at least 1 way is found) */}
        {solvedWays.length > 0 && (
          <div className="pt-4 border-t border-slate-200/80 space-y-2">
            <div className="text-xs font-semibold text-slate-500">Found so far</div>
            <div className="flex flex-wrap gap-2">
              {solvedWays.map((way) => (
                <span
                  key={way}
                  className="inline-flex items-center gap-1.5 text-xs font-mono bg-[#F3F2EE] px-3 py-1.5 rounded-xl text-slate-800"
                >
                  <Check className="w-3.5 h-3.5 text-[#0D9488] shrink-0" />
                  <span>{way}</span>
                </span>
              ))}
            </div>
          </div>
        )}
      </div>

      {/* 2-Beat Post-Solve Celebration (Appears ONLY after solving) */}
      {completedBanner && (
        <section className="sketch-card-ink rounded-3xl p-6 sm:p-8 space-y-6">
          {/* Beat 1: Celebration + Big Maths Idea + 1-Tap Reflection */}
          <div className="flex flex-col sm:flex-row sm:items-start gap-5">
            <StickCharacter
              avatar={puzzle.hostAvatar}
              mood="celebrate"
              size={72}
              className="shrink-0"
            />
            <div className="space-y-3 flex-1">
              <div className="flex flex-wrap items-center gap-3">
                <h2 className="text-xl sm:text-2xl font-bold text-[#1E293B]">Puzzle Solved!</h2>
                <span className="inline-flex items-center gap-0.5">
                  {[1, 2, 3].map((s) => (
                    <Star
                      key={s}
                      className={`w-5 h-5 ${
                        s <= earnedStarsDisplay
                          ? 'fill-[#F59E0B] text-[#F59E0B]'
                          : 'text-slate-200'
                      }`}
                    />
                  ))}
                </span>
              </div>

              <div className="rounded-2xl bg-[#F3F2EE] p-4 space-y-1">
                <div className="text-xs font-bold text-[#0F766E]">Big Maths Idea</div>
                <p className="text-sm sm:text-base text-slate-700 leading-relaxed max-w-[58ch]">
                  {puzzle.bigIdea}
                </p>
              </div>
            </div>
          </div>

          {/* 1-Tap Metacognitive Reflection */}
          <div className="space-y-2.5">
            <div className="text-sm font-semibold text-slate-700">How did you crack it?</div>
            <div className="flex flex-wrap gap-2">
              {PROBLEM_STRATEGIES.map((strat) => {
                const picked = reflectionStrategy === strat.id;
                return (
                  <button
                    key={strat.id}
                    type="button"
                    onClick={() => handleSelectReflection(strat.id)}
                    className={`tactile-btn min-h-[42px] px-3.5 rounded-xl text-xs font-semibold border transition-colors ${
                      picked
                        ? 'bg-[#1E293B] text-white border-[#1E293B]'
                        : 'bg-white text-slate-700 border-slate-200 hover:border-[#0D9488]'
                    }`}
                  >
                    {strat.title}
                  </button>
                );
              })}
            </div>
            {reflectionStrategy && (
              <p className="text-xs text-[#0F766E] font-medium">Saved!</p>
            )}
          </div>

          {/* Beat 1 Primary Action + Opt-In Beat 2 Toggle */}
          <div className="flex flex-wrap items-center gap-3 pt-1">
            {onNextPuzzle ? (
              <button
                type="button"
                onClick={onNextPuzzle}
                className="tactile-btn min-h-[48px] px-6 rounded-xl bg-[#0D9488] text-white text-sm font-semibold hover:bg-[#0F766E] inline-flex items-center gap-2"
              >
                <span>Next Puzzle</span>
                <ArrowRight className="w-4 h-4" />
              </button>
            ) : (
              <button
                type="button"
                onClick={onBack}
                className="tactile-btn min-h-[48px] px-6 rounded-xl bg-[#0D9488] text-white text-sm font-semibold hover:bg-[#0F766E] inline-flex items-center gap-2"
              >
                <span>Back to Puzzles</span>
                <ArrowRight className="w-4 h-4" />
              </button>
            )}

            <button
              type="button"
              onClick={() => {
                soundFx.tap();
                setExtraTwistOpen((o) => !o);
              }}
              className={`tactile-btn min-h-[48px] px-5 rounded-xl border text-sm font-semibold inline-flex items-center gap-2 ${
                extensionDone
                  ? 'border-[#0D9488]/40 bg-[#CCFBF1]/35 text-[#0F766E]'
                  : 'border-slate-300 bg-white text-slate-700 hover:border-[#D97706] hover:text-[#92400E]'
              }`}
            >
              <Sparkles className="w-4 h-4 text-[#D97706]" />
              <span>
                {extensionDone
                  ? 'Extra Twist Done (+1★)'
                  : extraTwistOpen
                    ? 'Hide Extra Twist'
                    : 'Try Extra Twist (+1★)'}
              </span>
            </button>
          </div>

          {/* Beat 2: Opt-In Interactive Extra Twist */}
          {extraTwistOpen && (
            <div className="pt-5 border-t border-slate-200 space-y-3.5">
              <div className="flex items-center justify-between">
                <h3 className="text-base font-bold text-[#1E293B] flex items-center gap-1.5">
                  <Sparkles className="w-4 h-4 text-[#D97706]" />
                  <span>Extra Twist</span>
                </h3>
                {extensionDone && (
                  <span className="text-xs font-semibold text-[#0D9488]">+1★ Done ✓</span>
                )}
              </div>
              <p className="text-sm sm:text-base text-slate-700 leading-relaxed max-w-[58ch]">
                {puzzle.whatIfPrompt}
              </p>

              {whatIfStatus === 'solved' || whatIfStatus === 'revealed' ? (
                <div
                  className={`text-sm p-4 rounded-2xl border leading-relaxed ${
                    whatIfStatus === 'solved'
                      ? 'bg-[#CCFBF1]/45 border-[#0D9488]/40 text-[#0F766E]'
                      : 'bg-[#F3F2EE] border-slate-200 text-slate-700'
                  }`}
                >
                  <span className="font-bold block mb-1">
                    {whatIfStatus === 'solved' ? 'Spot on! (+1 bonus star)' : 'Here is how it works:'}
                  </span>
                  {puzzle.whatIfAnswer}
                </div>
              ) : (
                <div className="space-y-3">
                  {puzzle.whatIfCheck.type === 'choice' && puzzle.whatIfCheck.options ? (
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                      {puzzle.whatIfCheck.options.map((opt) => (
                        <button
                          key={opt}
                          type="button"
                          onClick={() => checkWhatIfAnswer(opt)}
                          className="tactile-btn min-h-[48px] text-left px-4 py-2.5 rounded-xl border border-slate-300 bg-white text-sm font-semibold text-slate-800 hover:border-[#0D9488] hover:bg-[#CCFBF1]/20"
                        >
                          {opt}
                        </button>
                      ))}
                    </div>
                  ) : (
                    <div className="flex items-center gap-2.5 max-w-md">
                      <input
                        type="text"
                        value={whatIfInput}
                        onChange={(e) => setWhatIfInput(e.target.value)}
                        onKeyDown={(e) => {
                          if (e.key === 'Enter') checkWhatIfAnswer(whatIfInput);
                        }}
                        placeholder={puzzle.whatIfCheck.placeholder ?? 'Type your answer...'}
                        className="flex-1 min-h-[46px] px-4 rounded-xl border border-slate-300 bg-white font-mono text-sm focus:outline-none focus:border-[#0D9488]"
                      />
                      <button
                        type="button"
                        onClick={() => checkWhatIfAnswer(whatIfInput)}
                        className="tactile-btn min-h-[46px] px-5 rounded-xl bg-[#0D9488] text-white text-sm font-semibold hover:bg-[#0F766E]"
                      >
                        Check
                      </button>
                    </div>
                  )}

                  {whatIfStatus === 'nudge' && (
                    <div className="space-y-2">
                      <p className="text-sm text-[#92400E] bg-[#FFFBEB] border border-[#FDE68A] rounded-xl p-3.5 leading-relaxed">
                        <strong>Try this: </strong>
                        {puzzle.whatIfCheck.nudge}
                      </p>
                      <button
                        type="button"
                        onClick={() => {
                          soundFx.tap();
                          setWhatIfStatus('revealed');
                        }}
                        className="min-h-[36px] text-xs font-semibold text-slate-500 hover:text-slate-800 underline"
                      >
                        Show the answer instead
                      </button>
                    </div>
                  )}
                </div>
              )}
            </div>
          )}
        </section>
      )}
    </div>
  );
};
