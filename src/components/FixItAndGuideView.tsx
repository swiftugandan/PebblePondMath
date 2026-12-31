import React, { useState } from 'react';
import {
  ArrowRight,
  CheckCircle2,
  Coins,
  HelpCircle,
  Lightbulb,
  Play,
  RefreshCw,
  Sparkles,
  Star,
} from 'lucide-react';
import {
  deriveNonSpoilerNudge,
  generateSprintQuestions,
  generateTwinQuestion,
} from '../data/sprintQuestions';
import { PROBLEM_STRATEGIES, STEM_PUZZLES, STRAND_META } from '../data/stemCurriculum';
import { soundFx } from '../lib/doodleSoundFx';
import type { AvatarId, FixItItem, MathStrand, SprintQuestion, StemPuzzle } from '../types';
import { StickCharacter, StrandSketchIcon } from './StickFigures';

interface FixItDeckProps {
  items: FixItItem[];
  childAvatar: AvatarId;
  childYearLevel: number;
  gameTokens: number;
  onResolveFixIt: (item: FixItItem, solved: boolean) => void;
  onCompleteWarmUp: (result: {
    strand: MathStrand;
    score: number;
    totalQuestions: number;
    missed: SprintQuestion[];
  }) => void;
  onOpenMiniGames: () => void;
}

type FixStage = 'original' | 'nudged' | 'twin';

function answersMatch(rawInput: string, expected: string, prompt?: string): boolean {
  const raw = rawInput.trim().toLowerCase().replace(/\s+/g, '');
  const target = expected.trim().toLowerCase().replace(/\s+/g, '');
  const rawNoUnit = raw.replace(/p$|cm$|kg$/i, '');
  const targetNoUnit = target.replace(/p$|cm$|kg$/i, '');
  if (raw === target || (rawNoUnit.length > 0 && rawNoUnit === targetNoUnit)) {
    return true;
  }
  // Allow hyphen-free pattern input (e.g. "GBR" for "G-B-R")
  const rawLetters = raw.replace(/-/g, '');
  const targetLetters = target.replace(/-/g, '');
  if (rawLetters.length > 0 && rawLetters === targetLetters) {
    return true;
  }
  // Backward-compatible mathematical check for any legacy multi-answer prompts saved earlier
  if (prompt) {
    const n = Number(rawNoUnit);
    const isPosInt = Number.isInteger(n) && n > 0;
    const multMatch = prompt.match(/jump onto a multiple of (\d+)/i);
    if (multMatch && isPosInt && n % Number(multMatch[1]) === 0) return true;
    const remMatch = prompt.match(/leaves (\d+) left over when divided by (\d+)/i);
    if (remMatch && isPosInt && n % Number(remMatch[2]) === Number(remMatch[1])) return true;
    const digitSumMatch = prompt.match(/which 2-digit number has digits that add up to (\d+)/i);
    if (
      digitSumMatch &&
      isPosInt &&
      n >= 10 &&
      n <= 99 &&
      Math.floor(n / 10) + (n % 10) === Number(digitSumMatch[1])
    ) {
      return true;
    }
    if (/which pattern mirrors left to right/i.test(prompt) && /^[rgb]{6}$/.test(rawLetters)) {
      const rev = rawLetters.split('').reverse().join('');
      if (rawLetters === rev) return true;
    }
  }
  return false;
}

export const FixItDeck: React.FC<FixItDeckProps> = ({
  items,
  childAvatar,
  childYearLevel,
  gameTokens,
  onResolveFixIt,
  onCompleteWarmUp,
  onOpenMiniGames,
}) => {
  const openItems = items.filter((i) => !i.resolved);
  const resolvedCount = items.filter((i) => i.resolved).length;
  const [inputs, setInputs] = useState<Record<string, string>>({});
  const [stageMap, setStageMap] = useState<Record<string, FixStage>>({});
  const [twinMap, setTwinMap] = useState<Record<string, SprintQuestion>>({});
  const [feedback, setFeedback] = useState<
    Record<string, { ok: boolean; kind: 'win' | 'nudge' | 'worked'; text: string }>
  >({});

  // Quick 5-Question Token Warm-Up state
  const [warmUpTopic, setWarmUpTopic] = useState<MathStrand | 'mixed'>('mixed');
  const [warmUpQuestions, setWarmUpQuestions] = useState<SprintQuestion[]>([]);
  const [warmUpIdx, setWarmUpIdx] = useState(0);
  const [warmUpScore, setWarmUpScore] = useState(0);
  const [warmUpMissed, setWarmUpMissed] = useState<SprintQuestion[]>([]);
  const [warmUpFeedback, setWarmUpFeedback] = useState<{
    ok: boolean;
    chosen: string;
    correct: string;
    explanation: string;
  } | null>(null);
  const [warmUpDone, setWarmUpDone] = useState<{ score: number; earnedToken: boolean } | null>(null);

  const startWarmUp = () => {
    const qs = generateSprintQuestions(childYearLevel, warmUpTopic, 5);
    setWarmUpQuestions(qs);
    setWarmUpIdx(0);
    setWarmUpScore(0);
    setWarmUpMissed([]);
    setWarmUpFeedback(null);
    setWarmUpDone(null);
    soundFx.hop();
  };

  const answerWarmUp = (opt: string) => {
    const q = warmUpQuestions[warmUpIdx];
    if (!q || warmUpFeedback) return;
    const isRight = opt === q.correctAnswer;
    const nextScore = isRight ? warmUpScore + 1 : warmUpScore;
    const nextMissed = isRight ? warmUpMissed : [...warmUpMissed, q];
    setWarmUpScore(nextScore);
    setWarmUpMissed(nextMissed);

    if (isRight) {
      soundFx.chime();
    } else {
      soundFx.splash();
    }

    setWarmUpFeedback({
      ok: isRight,
      chosen: opt,
      correct: q.correctAnswer,
      explanation: q.explanation,
    });
  };

  const nextWarmUpStep = () => {
    if (warmUpIdx + 1 >= warmUpQuestions.length) {
      const earnedToken = warmUpScore >= 3;
      if (earnedToken) {
        soundFx.token();
      } else {
        soundFx.chime();
      }
      setWarmUpDone({ score: warmUpScore, earnedToken });
      onCompleteWarmUp({
        strand: warmUpTopic === 'mixed' ? 'number' : warmUpTopic,
        score: warmUpScore,
        totalQuestions: warmUpQuestions.length,
        missed: warmUpMissed,
      });
      setWarmUpQuestions([]);
      setWarmUpFeedback(null);
    } else {
      setWarmUpIdx((i) => i + 1);
      setWarmUpFeedback(null);
    }
  };

  const launchFreshTwin = (item: FixItItem) => {
    const twin = generateTwinQuestion(item.strand, item.yearLevel, item.prompt);
    setTwinMap((prev) => ({ ...prev, [item.id]: twin }));
    setStageMap((prev) => ({ ...prev, [item.id]: 'twin' }));
    setInputs((prev) => ({ ...prev, [item.id]: '' }));
    setFeedback((prev) => ({
      ...prev,
      [item.id]: {
        ok: false,
        kind: 'worked',
        text: `Worked answer: ${item.answer} (${item.explanation}). Now try this fresh twin to earn +1 Token & +2 Stars!`,
      },
    }));
  };

  const checkFixIt = (item: FixItItem) => {
    const stage: FixStage = stageMap[item.id] ?? 'original';
    const raw = inputs[item.id] ?? '';
    if (!raw.trim()) return;

    if (stage === 'twin') {
      const twin = twinMap[item.id];
      if (!twin) return;
      if (answersMatch(raw, twin.correctAnswer, twin.prompt)) {
        soundFx.token();
        setFeedback((prev) => ({
          ...prev,
          [item.id]: {
            ok: true,
            kind: 'win',
            text: `Cracked the fresh twin! +1 Game Token & +2 Stars. ${twin.explanation}`,
          },
        }));
        onResolveFixIt(item, true);
      } else {
        soundFx.splash();
        setFeedback((prev) => ({
          ...prev,
          [item.id]: {
            ok: false,
            kind: 'nudge',
            text: `Not quite yet — try this clue: ${twin.nudge}`,
          },
        }));
        onResolveFixIt(item, false);
      }
      return;
    }

    // Original or nudged stage
    if (answersMatch(raw, item.answer, item.prompt)) {
      soundFx.token();
      setFeedback((prev) => ({
        ...prev,
        [item.id]: {
          ok: true,
          kind: 'win',
          text: `Spot on! +1 Game Token & +2 Stars. ${item.explanation}`,
        },
      }));
      onResolveFixIt(item, true);
      return;
    }

    soundFx.splash();
    onResolveFixIt(item, false);

    if (stage === 'original') {
      const nudge = deriveNonSpoilerNudge(item.strand, item.prompt);
      setStageMap((prev) => ({ ...prev, [item.id]: 'nudged' }));
      setFeedback((prev) => ({
        ...prev,
        [item.id]: {
          ok: false,
          kind: 'nudge',
          text: `Clue: ${nudge}`,
        },
      }));
    } else {
      launchFreshTwin(item);
    }
  };

  const activeWarmUpQ = warmUpQuestions[warmUpIdx] ?? null;

  return (
    <div className="space-y-8">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-bold text-[#1E293B]">Practice</h1>
          <p className="text-sm text-slate-600 mt-1">
            Practise calmly with no timer—earn Game Tokens for the arcade and bonus stars along the way.
          </p>
        </div>
        <div className="flex items-center gap-3 text-xs font-mono text-slate-500 tabular-nums">
          <span>
            {openItems.length} waiting · {resolvedCount} cracked
          </span>
          <span className="text-slate-300" aria-hidden="true">
            ·
          </span>
          <span className="inline-flex items-center gap-1 font-semibold text-[#B45309]">
            <Coins className="w-3.5 h-3.5 text-[#D97706]" />
            {gameTokens} {gameTokens === 1 ? 'token' : 'tokens'}
          </span>
        </div>
      </div>

      {/* Quick 5-Question Token Warm-Up (Always available to earn arcade tokens!) */}
      <section className="sketch-card-ink rounded-3xl p-6 sm:p-7 space-y-5">
        {activeWarmUpQ ? (
          <div className="space-y-5">
            <div className="flex flex-wrap items-center justify-between gap-3 text-xs font-mono tabular-nums text-slate-600">
              <span>
                Quick Warm-Up · Question {warmUpIdx + 1} of {warmUpQuestions.length}
              </span>
              <span className="text-[#0D9488] font-bold">Right: {warmUpScore}</span>
            </div>

            <div className="rounded-2xl bg-[#FAF9F6] border border-slate-200 px-5 py-4 text-center space-y-1">
              <div className="text-xs font-semibold text-[#0D9488]">
                {STRAND_META[activeWarmUpQ.strand].kidLabel} · Year {childYearLevel}
              </div>
              <h2 className="text-xl sm:text-2xl font-bold text-[#1E293B]">
                {activeWarmUpQ.prompt}
              </h2>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
              {activeWarmUpQ.options.map((opt, idx) => {
                const isRight = warmUpFeedback && opt === warmUpFeedback.correct;
                const isWrong =
                  warmUpFeedback &&
                  opt === warmUpFeedback.chosen &&
                  opt !== warmUpFeedback.correct;
                return (
                  <button
                    key={`${opt}_${idx}`}
                    type="button"
                    disabled={Boolean(warmUpFeedback)}
                    onClick={() => answerWarmUp(opt)}
                    className={`min-h-[50px] px-4 py-3 rounded-xl border-2 font-mono text-base font-bold transition-all ${
                      isRight
                        ? 'border-[#0D9488] bg-[#CCFBF1] text-[#0F766E]'
                        : isWrong
                          ? 'border-[#E11D48] bg-rose-50 text-[#9F1239]'
                          : warmUpFeedback
                            ? 'border-slate-200 bg-slate-50 text-slate-400'
                            : 'border-[#1E293B] bg-white hover:bg-[#CCFBF1]/45 text-[#1E293B]'
                    }`}
                  >
                    {opt}
                  </button>
                );
              })}
            </div>

            {warmUpFeedback && (
              <div
                className={`rounded-2xl border p-4 flex flex-wrap items-center justify-between gap-3 ${
                  warmUpFeedback.ok
                    ? 'bg-[#CCFBF1]/40 border-[#0D9488]/40 text-[#0F766E]'
                    : 'bg-[#FFFBEB] border-[#FDE68A] text-[#92400E]'
                }`}
              >
                <div className="space-y-0.5 text-sm">
                  <div className="font-bold">
                    {warmUpFeedback.ok
                      ? 'Spot on!'
                      : `Good try — the answer is ${warmUpFeedback.correct}`}
                  </div>
                  <p className="text-xs text-slate-700">{warmUpFeedback.explanation}</p>
                </div>
                <button
                  type="button"
                  onClick={nextWarmUpStep}
                  className="tactile-btn min-h-[44px] px-5 rounded-xl bg-[#1E293B] text-white text-sm font-semibold hover:bg-slate-800 inline-flex items-center gap-1.5"
                >
                  <span>{warmUpIdx + 1 >= warmUpQuestions.length ? 'Finish' : 'Next'}</span>
                  <ArrowRight className="w-4 h-4" />
                </button>
              </div>
            )}
          </div>
        ) : warmUpDone ? (
          <div className="flex flex-col sm:flex-row items-center justify-between gap-5">
            <div className="flex items-center gap-4">
              <StickCharacter
                avatar={childAvatar}
                mood={warmUpDone.earnedToken ? 'celebrate' : 'happy'}
                size={68}
              />
              <div className="space-y-1">
                <h2 className="text-xl font-bold text-[#1E293B]">
                  You got {warmUpDone.score} out of 5!
                </h2>
                <p className="text-sm text-slate-600">
                  {warmUpDone.earnedToken
                    ? '+1 Game Token & +1 Star added to your wallet — ready for the arcade!'
                    : 'Score 3 or more to earn a Game Token. Try another quick set anytime!'}
                </p>
              </div>
            </div>
            <div className="flex flex-wrap items-center gap-2.5">
              <button
                type="button"
                onClick={startWarmUp}
                className="tactile-btn min-h-[46px] px-5 rounded-xl border border-slate-300 bg-white text-[#1E293B] text-sm font-semibold hover:border-[#0D9488]"
              >
                Another 5 Questions
              </button>
              <button
                type="button"
                onClick={onOpenMiniGames}
                className="tactile-btn min-h-[46px] px-5 rounded-xl bg-[#0D9488] text-white text-sm font-semibold hover:bg-[#0F766E] inline-flex items-center gap-1.5"
              >
                <span>Play Arcade</span>
                <ArrowRight className="w-4 h-4" />
              </button>
            </div>
          </div>
        ) : (
          <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-5">
            <div className="space-y-2">
              <div className="text-xs font-semibold text-[#D97706] inline-flex items-center gap-1.5">
                <Coins className="w-3.5 h-3.5" />
                <span>Earn +1 Game Token · 5 Calm Questions · Year {childYearLevel}</span>
              </div>
              <h2 className="text-xl font-bold text-[#1E293B]">Quick Maths Warm-Up</h2>
              <p className="text-sm text-slate-600 max-w-xl">
                Answer 5 untimed questions (get at least 3 right) to earn an instant Game Token for any Goofy Fish arcade game.
              </p>
              <div className="flex flex-wrap items-center gap-1.5 pt-1">
                {(['mixed', 'number', 'money', 'logic', 'shape'] as const).map((s) => (
                  <button
                    key={s}
                    type="button"
                    onClick={() => {
                      soundFx.tap();
                      setWarmUpTopic(s);
                    }}
                    className={`min-h-[36px] px-3 rounded-lg text-xs font-semibold transition-colors ${
                      warmUpTopic === s
                        ? 'bg-[#1E293B] text-white'
                        : 'bg-[#F3F2EE] text-slate-700 hover:bg-slate-200'
                    }`}
                  >
                    {s === 'mixed' ? 'Mix of All' : STRAND_META[s].kidLabel}
                  </button>
                ))}
              </div>
            </div>

            <button
              type="button"
              onClick={startWarmUp}
              className="tactile-btn min-h-[50px] px-6 py-3 rounded-2xl bg-[#0D9488] text-white text-sm font-semibold hover:bg-[#0F766E] inline-flex items-center justify-center gap-2 shrink-0 whitespace-nowrap"
            >
              <Play className="w-4 h-4 fill-current" />
              <span>Start 5-Question Warm-Up</span>
            </button>
          </div>
        )}
      </section>

      {/* Waiting Fix-It Retry Deck */}
      <section className="space-y-4">
        <div className="flex items-center justify-between">
          <h2 className="text-lg font-bold text-[#1E293B]">Tricky Question Retry Deck</h2>
          <span className="text-xs text-slate-500">Each card cracked earns +1 Token &amp; 2× Stars</span>
        </div>

        {openItems.length === 0 ? (
          <div className="sketch-card rounded-2xl p-7 text-center space-y-3">
            <div className="flex justify-center">
              <StickCharacter avatar={childAvatar} mood="happy" size={72} />
            </div>
            <h3 className="text-lg font-bold text-[#1E293B]">Retry deck is clear!</h3>
            <p className="text-sm text-slate-600 max-w-md mx-auto">
              Any question you miss in a Quick Warm-Up or Arcade Maths Revive shows up here so you can master it for extra tokens.
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {openItems.map((item) => {
              const stage: FixStage = stageMap[item.id] ?? 'original';
              const twin = twinMap[item.id];
              const fb = feedback[item.id];
              const activePrompt = stage === 'twin' && twin ? twin.prompt : item.prompt;

              return (
                <div key={item.id} className="sketch-card rounded-2xl p-5 space-y-4">
                  <div className="flex items-center justify-between text-xs text-slate-500">
                    <div className="flex items-center gap-2">
                      <StrandSketchIcon strand={item.strand} size={18} />
                      <span>{STRAND_META[item.strand].kidLabel}</span>
                      {stage === 'twin' && (
                        <span className="font-mono font-bold text-[#0D9488]">
                          · Fresh Twin Check
                        </span>
                      )}
                    </div>
                    <span className="font-mono text-[#B45309] font-semibold flex items-center gap-1.5">
                      <span>+1 Token</span>
                      <span aria-hidden="true">·</span>
                      <span className="inline-flex items-center gap-0.5">
                        <Star className="w-3.5 h-3.5 fill-[#D97706] text-[#D97706]" />
                        2×
                      </span>
                    </span>
                  </div>

                  {stage === 'twin' && (
                    <div className="rounded-xl bg-[#F3F2EE] border border-slate-200 p-3 text-xs text-slate-700 space-y-1">
                      <div className="font-semibold text-slate-900">
                        How the first one worked ({item.prompt}):
                      </div>
                      <div>
                        Answer: <strong className="font-mono">{item.answer}</strong> —{' '}
                        {item.explanation}
                      </div>
                    </div>
                  )}

                  <p className="text-lg font-bold text-[#1E293B]">{activePrompt}</p>

                  <div className="flex items-center gap-2">
                    <input
                      type="text"
                      value={inputs[item.id] ?? ''}
                      onChange={(e) =>
                        setInputs((prev) => ({ ...prev, [item.id]: e.target.value }))
                      }
                      onKeyDown={(e) => {
                        if (e.key === 'Enter') checkFixIt(item);
                      }}
                      placeholder={
                        stage === 'twin' ? 'Answer the fresh twin...' : 'Type your answer...'
                      }
                      className="flex-1 min-h-[46px] px-4 rounded-xl border border-slate-300 bg-white font-mono text-sm focus:outline-none focus:border-[#0D9488]"
                    />
                    <button
                      type="button"
                      onClick={() => checkFixIt(item)}
                      className="tactile-btn min-h-[46px] px-5 rounded-xl bg-[#0D9488] text-white text-sm font-semibold hover:bg-[#0F766E] whitespace-nowrap"
                    >
                      Check
                    </button>
                  </div>

                  {stage === 'nudged' && (
                    <div className="flex justify-end">
                      <button
                        type="button"
                        onClick={() => {
                          soundFx.tap();
                          launchFreshTwin(item);
                        }}
                        className="inline-flex items-center gap-1 text-xs font-semibold text-slate-500 hover:text-[#0D9488]"
                      >
                        <RefreshCw className="w-3 h-3" />
                        Show me how &amp; try a fresh twin
                      </button>
                    </div>
                  )}

                  {fb && (
                    <p
                      className={`text-xs font-medium flex items-start gap-1.5 rounded-lg p-2.5 border ${
                        fb.ok
                          ? 'bg-[#CCFBF1]/45 border-[#0D9488]/40 text-[#0F766E]'
                          : fb.kind === 'worked'
                            ? 'bg-[#F3F2EE] border-slate-200 text-slate-700'
                            : 'bg-[#FEF3C7]/55 border-[#F59E0B]/40 text-[#92400E]'
                      }`}
                    >
                      {fb.ok ? (
                        <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5" />
                      ) : fb.kind === 'nudge' ? (
                        <Lightbulb className="w-4 h-4 shrink-0 mt-0.5" />
                      ) : (
                        <HelpCircle className="w-4 h-4 shrink-0 mt-0.5" />
                      )}
                      <span>{fb.text}</span>
                    </p>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </section>
    </div>
  );
};

interface StrategyGuideProps {
  onLaunchPuzzle: (puzzle: StemPuzzle) => void;
}

export const StrategyGuide: React.FC<StrategyGuideProps> = ({ onLaunchPuzzle }) => {
  const [search, setSearch] = useState('');
  const q = search.trim().toLowerCase();

  const filteredStrategies = PROBLEM_STRATEGIES.filter(
    (s) =>
      !q ||
      s.title.toLowerCase().includes(q) ||
      s.summary.toLowerCase().includes(q) ||
      s.example.toLowerCase().includes(q),
  );

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-bold text-[#1E293B]">
            Puzzle-Solving Tips
          </h1>
          <p className="text-sm text-slate-600 mt-1">
            Five handy ways to crack tricky maths puzzles. Tap any puzzle below to try it out.
          </p>
        </div>
        <input
          type="search"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Search tips..."
          className="w-full sm:w-64 px-3.5 py-2 rounded-lg border border-slate-300 bg-white text-sm focus:outline-none focus:border-[#0D9488]"
        />
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
        {filteredStrategies.map((strat, index) => {
          const linkedPuzzles = strat.puzzleIds
            .map((id) => STEM_PUZZLES.find((p) => p.id === id))
            .filter((p): p is StemPuzzle => Boolean(p));

          return (
            <div key={strat.id} className="sketch-card rounded-2xl p-6 space-y-4">
              <div className="space-y-1">
                <div className="text-xs font-mono text-[#0D9488] font-semibold">
                  0{index + 1}. Tip
                </div>
                <h2 className="text-xl font-bold text-[#1E293B]">{strat.title}</h2>
                <p className="text-sm text-slate-600 leading-relaxed">{strat.summary}</p>
              </div>

              <div className="bg-[#F3F2EE] rounded-xl p-3.5 text-xs text-slate-700 leading-relaxed flex items-start gap-2">
                <Sparkles className="w-4 h-4 text-[#D97706] shrink-0 mt-0.5" />
                <span>
                  <strong className="text-slate-900">Example: </strong>
                  {strat.example}
                </span>
              </div>

              <div className="pt-1">
                <p className="text-xs font-semibold text-slate-500 mb-2">Try it here:</p>
                <div className="flex flex-wrap gap-2">
                  {linkedPuzzles.map((p) => (
                    <button
                      key={p.id}
                      type="button"
                      onClick={() => {
                        soundFx.tap();
                        onLaunchPuzzle(p);
                      }}
                      className="tactile-btn min-h-[40px] inline-flex items-center gap-1.5 px-3.5 rounded-xl border border-slate-300 bg-white text-xs font-semibold text-slate-800 hover:border-[#0D9488] hover:text-[#0D9488]"
                    >
                      <span>{p.title}</span>
                      <ArrowRight className="w-3 h-3" />
                    </button>
                  ))}
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};
