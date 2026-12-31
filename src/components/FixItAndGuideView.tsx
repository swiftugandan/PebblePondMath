import React, { useState } from 'react';
import { ArrowRight, CheckCircle2, HelpCircle, Lightbulb, RefreshCw, Sparkles, Star } from 'lucide-react';
import { deriveNonSpoilerNudge, generateTwinQuestion } from '../data/sprintQuestions';
import { PROBLEM_STRATEGIES, STEM_PUZZLES, STRAND_META } from '../data/stemCurriculum';
import { soundFx } from '../lib/doodleSoundFx';
import type { AvatarId, FixItItem, SprintQuestion, StemPuzzle } from '../types';
import { StickCharacter, StrandSketchIcon } from './StickFigures';

interface FixItDeckProps {
  items: FixItItem[];
  childAvatar: AvatarId;
  onResolveFixIt: (item: FixItItem, solved: boolean) => void;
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
  onResolveFixIt,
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
        text: `Worked answer: ${item.answer} (${item.explanation}). Now try this fresh twin to earn your +2 stars!`,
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
        soundFx.fanfare();
        setFeedback((prev) => ({
          ...prev,
          [item.id]: {
            ok: true,
            kind: 'win',
            text: `Cracked the fresh twin! +2 bonus stars. ${twin.explanation}`,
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
      soundFx.fanfare();
      setFeedback((prev) => ({
        ...prev,
        [item.id]: {
          ok: true,
          kind: 'win',
          text: `Spot on! +2 bonus stars. ${item.explanation}`,
        },
      }));
      onResolveFixIt(item, true);
      return;
    }

    soundFx.splash();
    onResolveFixIt(item, false);

    if (stage === 'original') {
      // First miss: non-spoiler strategy nudge ONLY (never leaks final answer!)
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
      // Second miss: show worked explanation + serve a fresh twin question
      launchFreshTwin(item);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-bold text-[#1E293B]">Practice</h1>
          <p className="text-sm text-slate-600 mt-1">
            Missed a game question? Practise it here with no timer—get a clue if you miss, or crack a fresh twin for double stars.
          </p>
        </div>
        <div className="text-xs font-mono text-slate-500 tabular-nums">
          {openItems.length} waiting · {resolvedCount} cracked
        </div>
      </div>

      {openItems.length === 0 ? (
        <div className="sketch-card rounded-2xl p-8 text-center space-y-4 max-w-xl mx-auto">
          <div className="flex justify-center">
            <StickCharacter avatar={childAvatar} mood="happy" size={88} />
          </div>
          <h2 className="text-xl font-bold text-[#1E293B]">Practice is all done!</h2>
          <p className="text-sm text-slate-600">
            No tricky questions waiting right now. Play a game to earn more stars.
          </p>
          <button
            type="button"
            onClick={onOpenMiniGames}
            className="tactile-btn min-h-[48px] inline-flex items-center gap-2 px-6 py-2.5 rounded-xl bg-[#0D9488] text-white text-sm font-semibold hover:bg-[#0F766E]"
          >
            <span>Play a Game</span>
            <ArrowRight className="w-4 h-4" />
          </button>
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
                      <span className="font-mono font-bold text-[#0D9488]">· Fresh Twin Check</span>
                    )}
                  </div>
                  <span className="font-mono text-[#D97706] font-semibold flex items-center gap-1">
                    <Star className="w-3.5 h-3.5 fill-[#D97706]" />
                    2× Stars
                  </span>
                </div>

                {stage === 'twin' && (
                  <div className="rounded-xl bg-[#F3F2EE] border border-slate-200 p-3 text-xs text-slate-700 space-y-1">
                    <div className="font-semibold text-slate-900">
                      How the first one worked ({item.prompt}):
                    </div>
                    <div>
                      Answer: <strong className="font-mono">{item.answer}</strong> — {item.explanation}
                    </div>
                  </div>
                )}

                <p className="text-lg font-bold text-[#1E293B]">{activePrompt}</p>

                <div className="flex items-center gap-2">
                  <input
                    type="text"
                    value={inputs[item.id] ?? ''}
                    onChange={(e) => setInputs((prev) => ({ ...prev, [item.id]: e.target.value }))}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter') checkFixIt(item);
                    }}
                    placeholder={stage === 'twin' ? 'Answer the fresh twin...' : 'Type your answer...'}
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
