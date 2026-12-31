import React, { useEffect, useMemo, useState } from 'react';
import {
  ArrowRight,
  BookOpen,
  CheckCircle2,
  Coins,
  Eye,
  EyeOff,
  KeyRound,
  Lock,
  MessageCircle,
  Plus,
  Printer,
  Settings,
  Trash2,
  Users,
} from 'lucide-react';
import {
  FULL_DFEE_CATALOG,
  PROBLEM_STRATEGIES,
  STEM_PUZZLES,
  STRAND_META,
  YEAR_BAND_META,
} from '../data/stemCurriculum';
import { soundFx } from '../lib/doodleSoundFx';
import type {
  ActivitySession,
  AvatarId,
  ChildProfile,
  DifficultyLock,
  FamilySettings,
  FixItItem,
  MathStrand,
  PuzzleProgress,
  SprintTimerMode,
  StemPuzzle,
  StrategyId,
  YearBand,
} from '../types';
import { ModernSelect } from './ModernSelect';
import { PrintPreviewModal } from './PrintableWorksheet';
import { AVATAR_OPTIONS, StickCharacter, StrandSketchIcon } from './StickFigures';

interface ParentSpaceProps {
  family: FamilySettings;
  childrenList: ChildProfile[];
  activeChildId: string;
  initialTab?: ParentTab;
  progressMap: Record<string, PuzzleProgress>;
  fixits: FixItItem[];
  sessions: ActivitySession[];
  isCloudSynced: boolean;
  onSelectChild: (childId: string) => void;
  onCreateChild: (child: Omit<ChildProfile, 'id' | 'ownerId' | 'gameTokens' | 'totalStars' | 'currentStreak' | 'lastActiveDate'>) => void;
  onUpdateChildControls: (child: ChildProfile) => void;
  onGiftTokens: (childId: string, amount: number) => void;
  onDeleteChild: (childId: string) => void;
  onUpdatePin: (newPin: string) => void;
  onToggleSound: (enabled: boolean) => void;
  onLaunchPuzzleForChild: (childId: string, puzzle: StemPuzzle) => void;
  onSignInGoogle: () => void;
  onSignOut: () => void;
  onExitParent: () => void;
}

type ParentTab = 'mastery' | 'profiles' | 'answers' | 'controls';

export const ParentSpace: React.FC<ParentSpaceProps> = ({
  family,
  childrenList,
  activeChildId,
  initialTab = 'mastery',
  progressMap,
  fixits,
  sessions,
  isCloudSynced,
  onSelectChild,
  onCreateChild,
  onUpdateChildControls,
  onGiftTokens,
  onDeleteChild,
  onUpdatePin,
  onToggleSound,
  onLaunchPuzzleForChild,
  onSignInGoogle,
  onSignOut,
  onExitParent,
}) => {
  const [unlocked, setUnlocked] = useState(false);
  const [pinInput, setPinInput] = useState('');
  const [pinError, setPinError] = useState('');
  const [claimingNewPin, setClaimingNewPin] = useState(!family.pinClaimed);
  const [setupFirstPin, setSetupFirstPin] = useState<string | null>(null);
  const [showSetupDigits, setShowSetupDigits] = useState(true);
  const [resetGateOpen, setResetGateOpen] = useState(false);
  const [resetChallenge, setResetChallenge] = useState<{ a: number; b: number }>({ a: 14, b: 3 });
  const [resetAnswer, setResetAnswer] = useState('');
  const [resetError, setResetError] = useState('');
  const [parentTab, setParentTab] = useState<ParentTab>(initialTab);

  // Inspecting child in Parent View vs currently active player in Kid View
  const [inspectChildId, setInspectChildId] = useState(activeChildId);
  const inspectedChild =
    childrenList.find((c) => c.id === inspectChildId) ?? childrenList[0];
  const activeChild =
    childrenList.find((c) => c.id === activeChildId) ?? childrenList[0];

  useEffect(() => {
    setParentTab(initialTab);
  }, [initialTab]);

  useEffect(() => {
    if (!unlocked) {
      setClaimingNewPin(!family.pinClaimed);
    }
  }, [family.pinClaimed, unlocked]);

  useEffect(() => {
    setInspectChildId(activeChildId);
  }, [activeChildId]);

  // Add child form state
  const [newName, setNewName] = useState('');
  const [newYear, setNewYear] = useState<number>(3);
  const [newAvatar, setNewAvatar] = useState<AvatarId>('stick_hopper');

  // Answer key filter & printable worksheet pack state
  const [answerSearch, setAnswerSearch] = useState('');
  const [answerBand, setAnswerBand] = useState<YearBand | 'all'>('all');
  const [showFull83, setShowFull83] = useState(false);
  const [selectedPrintIds, setSelectedPrintIds] = useState<string[]>([]);
  const [printPackPuzzles, setPrintPackPuzzles] = useState<StemPuzzle[] | null>(null);

  const toggleSelectPrint = (puzzleId: string) => {
    soundFx.tap();
    setSelectedPrintIds((prev) =>
      prev.includes(puzzleId) ? prev.filter((id) => id !== puzzleId) : [...prev, puzzleId],
    );
  };

  const openPrintPack = (puzzlesToPrint: StemPuzzle[]) => {
    if (puzzlesToPrint.length === 0) return;
    soundFx.tap();
    setPrintPackPuzzles(puzzlesToPrint);
  };

  const openQuick4UnsolvedPack = () => {
    if (!inspectedChild) {
      openPrintPack(STEM_PUZZLES.slice(0, 4));
      return;
    }
    const band: YearBand =
      inspectedChild.yearLevel <= 2 ? 'y1_2' : inspectedChild.yearLevel <= 4 ? 'y3_4' : 'y5_6';
    const unsolvedInBand = STEM_PUZZLES.filter(
      (p) =>
        p.yearBand === band &&
        progressMap[`${inspectedChild.id}_${p.id}`]?.status !== 'completed',
    );
    const unsolvedAny = STEM_PUZZLES.filter(
      (p) => progressMap[`${inspectedChild.id}_${p.id}`]?.status !== 'completed',
    );
    const pool =
      unsolvedInBand.length >= 4
        ? unsolvedInBand
        : unsolvedAny.length > 0
          ? [...unsolvedInBand, ...unsolvedAny.filter((p) => !unsolvedInBand.includes(p))]
          : STEM_PUZZLES;
    openPrintPack(pool.slice(0, 4));
  };

  // Settings PIN change state
  const [nextPinDraft, setNextPinDraft] = useState('');
  const [showNextPin, setShowNextPin] = useState(false);
  const [savedToast, setSavedToast] = useState('');

  const flashSaved = (msg: string) => {
    setSavedToast(msg);
    window.setTimeout(() => setSavedToast(''), 3000);
  };

  // PIN keypad handler (supports both 2-step first-time setup and unlock)
  const pressDigit = (d: string) => {
    if (pinInput.length >= 4) return;
    soundFx.tap();
    const next = pinInput + d;
    setPinInput(next);
    setPinError('');
    if (next.length === 4) {
      if (claimingNewPin) {
        if (!setupFirstPin) {
          // Step 1 complete -> move to Step 2 confirmation
          window.setTimeout(() => {
            setSetupFirstPin(next);
            setPinInput('');
          }, 180);
        } else if (next === setupFirstPin) {
          onUpdatePin(next);
          setClaimingNewPin(false);
          setSetupFirstPin(null);
          setPinInput('');
          setUnlocked(true);
          soundFx.chime();
          flashSaved('Parent PIN saved! You can change it anytime in Goals, Timers & PIN.');
        } else {
          soundFx.splash();
          setPinError('Those two PINs did not match. Enter your 4 digits again to confirm.');
          window.setTimeout(() => setPinInput(''), 350);
        }
      } else if (next === family.parentPin) {
        setPinInput('');
        setUnlocked(true);
        soundFx.chime();
      } else {
        soundFx.splash();
        setPinError('Incorrect PIN. Try again or use "Forgot PIN?" below.');
        window.setTimeout(() => setPinInput(''), 350);
      }
    }
  };

  // Allow typing PIN directly on a physical keyboard while on the lock/setup screen
  useEffect(() => {
    if (unlocked || resetGateOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (/^[0-9]$/.test(e.key)) {
        e.preventDefault();
        pressDigit(e.key);
      } else if (e.key === 'Backspace') {
        e.preventDefault();
        setPinInput((p) => p.slice(0, -1));
        setPinError('');
      } else if (e.key === 'Escape') {
        e.preventDefault();
        setPinInput('');
        setPinError('');
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  });

  const openResetGate = () => {
    soundFx.tap();
    const pairs = [
      { a: 14, b: 3 },
      { a: 12, b: 7 },
      { a: 16, b: 4 },
      { a: 13, b: 6 },
      { a: 15, b: 5 },
    ];
    const pick = pairs[Math.floor(Math.random() * pairs.length)];
    setResetChallenge(pick);
    setResetAnswer('');
    setResetError('');
    setResetGateOpen(true);
  };

  const verifyResetGate = () => {
    const expected = resetChallenge.a * resetChallenge.b;
    if (Number(resetAnswer.trim()) === expected) {
      soundFx.chime();
      setResetGateOpen(false);
      setClaimingNewPin(true);
      setSetupFirstPin(null);
      setPinInput('');
      setPinError('');
      setShowSetupDigits(true);
    } else {
      soundFx.splash();
      setResetError('Not quite right — try multiplying again.');
    }
  };

  // Compute strand mastery metrics for inspectedChild
  const strandStats = useMemo(() => {
    if (!inspectedChild) return [];
    const childSessions = sessions.filter((s) => s.childId === inspectedChild.id);
    const strands: MathStrand[] = ['number', 'logic', 'money', 'shape'];

    return strands.map((strand) => {
      const strandPuzzles = STEM_PUZZLES.filter((p) => p.strand === strand);
      const solvedCount = strandPuzzles.filter(
        (p) => progressMap[`${inspectedChild.id}_${p.id}`]?.status === 'completed',
      ).length;
      const strandSessions = childSessions.filter((s) => s.strand === strand);
      const totalQ = strandSessions.reduce((a, b) => a + b.totalQuestions, 0);
      const totalRight = strandSessions.reduce((a, b) => a + b.score, 0);
      const accuracy = totalQ > 0 ? Math.round((totalRight / totalQ) * 100) : null;
      const puzzlePct =
        strandPuzzles.length > 0 ? Math.round((solvedCount / strandPuzzles.length) * 100) : 0;
      const masteryPct =
        accuracy !== null ? Math.round(puzzlePct * 0.6 + accuracy * 0.4) : puzzlePct;
      const nextUnsolved =
        strandPuzzles.find(
          (p) => progressMap[`${inspectedChild.id}_${p.id}`]?.status !== 'completed',
        ) ?? strandPuzzles[0];

      return {
        strand,
        solvedCount,
        totalPuzzles: strandPuzzles.length,
        accuracy,
        masteryPct,
        nextUnsolved,
      };
    });
  }, [inspectedChild, progressMap, sessions]);

  // Compute pedagogical independence, strategy reflections & recurring Fix-It focus
  const pedagogyInsights = useMemo(() => {
    if (!inspectedChild) return null;
    const childProgress = Object.values(progressMap).filter(
      (p) => p.childId === inspectedChild.id && p.status === 'completed',
    );
    const independentCount = childProgress.filter((p) => p.hintsUsed === 0).length;
    const nudgeCount = childProgress.filter((p) => p.hintsUsed === 1 || p.hintsUsed === 2).length;
    const workedCount = childProgress.filter((p) => p.hintsUsed >= 3).length;

    const strategyCounts: Record<StrategyId, number> = {
      systematic: 0,
      trial: 0,
      patterns: 0,
      clues: 0,
      visualise: 0,
    };
    childProgress.forEach((p) => {
      if (p.reflectionStrategy && p.reflectionStrategy in strategyCounts) {
        strategyCounts[p.reflectionStrategy] += 1;
      }
    });
    const totalReflections = Object.values(strategyCounts).reduce((a, b) => a + b, 0);
    const topStrategy =
      totalReflections > 0
        ? PROBLEM_STRATEGIES.reduce((best, cur) =>
            strategyCounts[cur.id] > strategyCounts[best.id] ? cur : best,
          )
        : null;
    const untriedStrategy = PROBLEM_STRATEGIES.find((s) => strategyCounts[s.id] === 0) ?? null;

    // Recurring Fix-It strand focus
    const childFixItsAll = fixits.filter((f) => f.childId === inspectedChild.id);
    const strandFixCounts: Record<MathStrand, number> = {
      number: 0,
      logic: 0,
      money: 0,
      shape: 0,
    };
    childFixItsAll.forEach((f) => {
      strandFixCounts[f.strand] = (strandFixCounts[f.strand] ?? 0) + (f.resolved ? 1 : 2);
    });
    const topFixStrand = (['number', 'logic', 'money', 'shape'] as MathStrand[]).reduce<
      MathStrand | null
    >((best, s) => {
      if (strandFixCounts[s] === 0) return best;
      if (!best || strandFixCounts[s] > strandFixCounts[best]) return s;
      return best;
    }, null);
    const fixFocusPuzzle = topFixStrand
      ? STEM_PUZZLES.find(
          (p) =>
            p.strand === topFixStrand &&
            progressMap[`${inspectedChild.id}_${p.id}`]?.status !== 'completed',
        ) ?? STEM_PUZZLES.find((p) => p.strand === topFixStrand) ?? null
      : null;

    return {
      totalSolved: childProgress.length,
      independentCount,
      nudgeCount,
      workedCount,
      strategyCounts,
      totalReflections,
      topStrategy,
      untriedStrategy,
      topFixStrand,
      fixFocusPuzzle,
    };
  }, [inspectedChild, progressMap, fixits]);

  if (!unlocked) {
    if (resetGateOpen) {
      return (
        <div className="max-w-md mx-auto py-8">
          <div className="sketch-card-ink rounded-3xl p-6 sm:p-8 text-center space-y-5">
            <div className="w-12 h-12 rounded-xl bg-[#F3F2EE] border border-slate-200 flex items-center justify-center mx-auto">
              <KeyRound className="w-6 h-6 text-[#0D9488]" />
            </div>
            <div className="space-y-1.5">
              <div className="text-xs font-semibold text-[#0F766E]">Quick Adult Check</div>
              <h1 className="text-2xl font-bold text-[#1E293B]">Reset Parent PIN</h1>
              <p className="text-sm text-slate-600">
                Solve this quick question to choose a brand-new 4-digit Parent PIN:
              </p>
            </div>

            <div className="bg-[#F3F2EE] rounded-2xl py-4 px-5 border border-slate-200">
              <span className="font-mono text-2xl font-bold text-[#1E293B] tabular-nums">
                {resetChallenge.a} × {resetChallenge.b} = ?
              </span>
            </div>

            <div className="flex items-center gap-2 max-w-[240px] mx-auto">
              <input
                type="text"
                inputMode="numeric"
                value={resetAnswer}
                onChange={(e) => {
                  setResetAnswer(e.target.value.replace(/[^0-9]/g, ''));
                  setResetError('');
                }}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') verifyResetGate();
                }}
                placeholder="Answer"
                aria-label="Adult verification answer"
                className="flex-1 min-h-[46px] px-4 rounded-xl border border-slate-300 bg-white font-mono text-base text-center font-bold focus:outline-none focus:border-[#0D9488]"
              />
              <button
                type="button"
                onClick={verifyResetGate}
                className="tactile-btn min-h-[46px] px-5 rounded-xl bg-[#0D9488] text-white text-sm font-semibold hover:bg-[#0F766E]"
              >
                Continue
              </button>
            </div>

            {resetError && <p className="text-xs font-semibold text-[#E11D48]">{resetError}</p>}

            <button
              type="button"
              onClick={() => {
                soundFx.tap();
                setResetGateOpen(false);
              }}
              className="min-h-[40px] px-3 text-xs font-semibold text-slate-500 hover:text-slate-800"
            >
              Back to PIN Keypad
            </button>
          </div>
        </div>
      );
    }

    const isConfirmStep = claimingNewPin && Boolean(setupFirstPin);

    return (
      <div className="max-w-md mx-auto py-8">
        <div className="sketch-card-ink rounded-3xl p-6 sm:p-8 text-center space-y-6">
          <div className="w-12 h-12 rounded-xl bg-[#F3F2EE] border border-slate-200 flex items-center justify-center mx-auto">
            {claimingNewPin ? (
              <KeyRound className="w-6 h-6 text-[#0D9488]" />
            ) : (
              <Lock className="w-6 h-6 text-[#1E293B]" />
            )}
          </div>
          <div className="space-y-1.5">
            {claimingNewPin && (
              <div className="text-xs font-mono font-semibold text-[#0F766E]">
                {isConfirmStep ? 'Step 2 of 2 · Confirm PIN' : 'First time here · Step 1 of 2'}
              </div>
            )}
            <h1 className="text-2xl font-bold text-[#1E293B]">
              {claimingNewPin
                ? isConfirmStep
                  ? 'Confirm Your Parent PIN'
                  : 'Create Your Parent PIN'
                : 'Parent Space'}
            </h1>
            <p className="text-sm text-slate-600 leading-relaxed">
              {claimingNewPin
                ? isConfirmStep
                  ? 'Type or tap the same 4 numbers once more to save your Parent PIN.'
                  : 'Pick any 4 numbers you will remember. This keeps answer keys and parent settings separate from child play.'
                : 'Enter your 4-digit Parent PIN using your keyboard or the keypad below.'}
            </p>
          </div>

          {/* 4 PIN boxes (digits visible during setup if toggled on, masked on unlock) */}
          <div className="space-y-2">
            <div className="flex items-center justify-center gap-3">
              {[0, 1, 2, 3].map((i) => {
                const filled = pinInput.length > i;
                return (
                  <div
                    key={i}
                    className={`w-12 h-12 rounded-xl border-2 font-mono text-2xl font-bold flex items-center justify-center ${
                      filled
                        ? 'border-[#0D9488] bg-[#CCFBF1]/40 text-[#1E293B]'
                        : 'border-slate-300 bg-white text-slate-300'
                    }`}
                  >
                    {filled ? (claimingNewPin && showSetupDigits ? pinInput[i] : '●') : ''}
                  </div>
                );
              })}
            </div>
            {claimingNewPin && (
              <button
                type="button"
                onClick={() => setShowSetupDigits((v) => !v)}
                className="inline-flex items-center gap-1 text-xs font-medium text-slate-500 hover:text-slate-800"
              >
                {showSetupDigits ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
                <span>{showSetupDigits ? 'Hide digits' : 'Show digits'}</span>
              </button>
            )}
          </div>

          {pinError && <p className="text-xs font-semibold text-[#E11D48]">{pinError}</p>}

          <div className="grid grid-cols-3 gap-2.5 max-w-[240px] mx-auto">
            {['1', '2', '3', '4', '5', '6', '7', '8', '9', 'Clear', '0', 'Back'].map((key) => (
              <button
                key={key}
                type="button"
                onClick={() => {
                  if (key === 'Clear') {
                    setPinInput('');
                    setPinError('');
                  } else if (key === 'Back') {
                    setPinInput((p) => p.slice(0, -1));
                    setPinError('');
                  } else {
                    pressDigit(key);
                  }
                }}
                className="tactile-btn h-12 rounded-xl border border-slate-300 bg-white hover:bg-slate-50 font-mono text-base font-bold text-[#1E293B] transition-colors"
              >
                {key === 'Back' ? '←' : key}
              </button>
            ))}
          </div>

          <div className="flex flex-wrap items-center justify-center gap-4 pt-1">
            {isConfirmStep ? (
              <button
                type="button"
                onClick={() => {
                  soundFx.tap();
                  setSetupFirstPin(null);
                  setPinInput('');
                  setPinError('');
                }}
                className="min-h-[40px] px-3 text-xs font-semibold text-[#0F766E] hover:underline"
              >
                Pick different digits
              </button>
            ) : !claimingNewPin ? (
              <button
                type="button"
                onClick={openResetGate}
                className="min-h-[40px] px-3 text-xs font-semibold text-[#0F766E] hover:underline"
              >
                Forgot PIN?
              </button>
            ) : null}

            <button
              type="button"
              onClick={onExitParent}
              className="min-h-[40px] px-3 text-xs font-semibold text-slate-500 hover:text-slate-800"
            >
              Back to Home
            </button>
          </div>
        </div>
      </div>
    );
  }

  const childSessions = inspectedChild
    ? sessions.filter((s) => s.childId === inspectedChild.id)
    : [];
  const openFixIts = inspectedChild
    ? fixits.filter((f) => f.childId === inspectedChild.id && !f.resolved)
    : [];

  const filteredAnswers = STEM_PUZZLES.filter((p) => {
    const matchBand = answerBand === 'all' || p.yearBand === answerBand;
    const q = answerSearch.trim().toLowerCase();
    const matchSearch =
      !q ||
      p.title.toLowerCase().includes(q) ||
      String(p.dfeeNumber).includes(q) ||
      p.officialSolution.toLowerCase().includes(q) ||
      p.whatIfPrompt.toLowerCase().includes(q);
    return matchBand && matchSearch;
  });

  const filteredFull83 = FULL_DFEE_CATALOG.filter((item) => {
    const matchBand = answerBand === 'all' || item.yearBand === answerBand;
    const q = answerSearch.trim().toLowerCase();
    const matchSearch =
      !q ||
      item.title.toLowerCase().includes(q) ||
      String(item.number).includes(q) ||
      item.offlinePrompt.toLowerCase().includes(q);
    return matchBand && matchSearch;
  });

  return (
    <div className="space-y-6">
      {/* Header Row */}
      <div className="flex flex-wrap items-center justify-between gap-4 pb-5 border-b border-slate-200">
        <div>
          <h1 className="text-2xl sm:text-3xl font-bold text-[#1E293B]">Parent Space</h1>
          <p className="text-sm text-slate-600 mt-0.5">
            {isCloudSynced
              ? `Synced to cloud as ${family.parentName}`
              : 'Local Preview Mode — sign in with Google to sync across devices.'}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          {isCloudSynced ? (
            <button
              type="button"
              onClick={onSignOut}
              className="px-3.5 py-2 rounded-lg border border-slate-300 bg-white text-xs font-semibold text-slate-700 hover:bg-slate-50"
            >
              Sign Out
            </button>
          ) : (
            <button
              type="button"
              onClick={onSignInGoogle}
              className="px-4 py-2 rounded-lg bg-[#0D9488] text-white text-xs font-semibold hover:bg-[#0F766E]"
            >
              Sign In with Google for Cloud Sync
            </button>
          )}
          <button
            type="button"
            onClick={onExitParent}
            className="tactile-btn min-h-[40px] px-4 py-2 rounded-xl bg-[#1E293B] text-white text-xs font-semibold hover:bg-slate-800 inline-flex items-center gap-1.5"
          >
            <span>Play as {activeChild?.name ?? 'Child'}</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>

      {savedToast && (
        <div className="px-4 py-2.5 rounded-xl bg-[#CCFBF1] border border-[#0D9488] text-[#0F766E] text-xs font-semibold flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4" />
          {savedToast}
        </div>
      )}

      {/* Segmented Parent Navigation */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="inline-flex flex-wrap items-center gap-1 p-1 bg-[#F3F2EE] rounded-xl border border-slate-200">
          {(
            [
              { id: 'mastery', label: 'Mastery & Readiness', icon: CheckCircle2 },
              { id: 'profiles', label: 'Child Profiles', icon: Users },
              { id: 'answers', label: 'Answer Key & What-Ifs', icon: BookOpen },
              { id: 'controls', label: 'Goals, Timers & PIN', icon: Settings },
            ] as const
          ).map(({ id, label, icon: Icon }) => (
            <button
              key={id}
              type="button"
              onClick={() => {
                soundFx.tap();
                setParentTab(id);
              }}
              className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap ${
                parentTab === id
                  ? 'bg-white text-[#1E293B] shadow-sm'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <Icon className="w-3.5 h-3.5" />
              {label}
            </button>
          ))}
        </div>

        {/* Child report selector inside Parent Space */}
        {childrenList.length > 0 && inspectedChild && (
          <div className="flex flex-wrap items-center gap-2.5 text-xs">
            <span className="text-slate-500 font-medium">Viewing report:</span>
            <ModernSelect
              value={inspectedChild.id}
              onChange={(val) => setInspectChildId(val)}
              ariaLabel="Select child report to view"
              size="sm"
              align="right"
              fullWidth={false}
              className="min-w-[176px]"
              options={childrenList.map((c) => ({
                value: c.id,
                label: c.name,
                meta: c.id === activeChildId ? `Y${c.yearLevel} · Playing` : `Year ${c.yearLevel}`,
                icon: <StickCharacter avatar={c.avatarId} size={22} />,
              }))}
            />
            {inspectedChild.id !== activeChildId && (
              <button
                type="button"
                onClick={() => {
                  soundFx.tap();
                  onSelectChild(inspectedChild.id);
                  flashSaved(`${inspectedChild.name} is now the active player.`);
                }}
                className="min-h-[36px] px-2.5 rounded-lg text-xs font-semibold text-[#0F766E] hover:bg-[#CCFBF1]/40 transition-colors whitespace-nowrap"
              >
                Switch active player to {inspectedChild.name}
              </button>
            )}
          </div>
        )}
      </div>

      {/* TAB 1: MASTERY & READINESS */}
      {parentTab === 'mastery' && inspectedChild && (
        <div className="space-y-6">
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
            <div className="sketch-card rounded-2xl p-4">
              <div className="text-xs text-slate-500">Total Stars</div>
              <div className="font-mono text-2xl font-bold text-[#D97706] mt-1 tabular-nums">
                {inspectedChild.totalStars}
              </div>
              <div className="text-xs text-slate-400 mt-1">Year {inspectedChild.yearLevel} learner</div>
            </div>
            <div className="sketch-card rounded-2xl p-4">
              <div className="text-xs text-slate-500">Current Streak</div>
              <div className="font-mono text-2xl font-bold text-[#0D9488] mt-1 tabular-nums">
                {inspectedChild.currentStreak} day{inspectedChild.currentStreak === 1 ? '' : 's'}
              </div>
              <div className="text-xs text-slate-400 mt-1">Last active {inspectedChild.lastActiveDate}</div>
            </div>
            <div className="sketch-card rounded-2xl p-4">
              <div className="text-xs text-slate-500">Sessions Completed</div>
              <div className="font-mono text-2xl font-bold text-[#1E293B] mt-1 tabular-nums">
                {childSessions.length}
              </div>
              <div className="text-xs text-slate-400 mt-1">Puzzles, sprints & retries</div>
            </div>
            <div className="sketch-card rounded-2xl p-4">
              <div className="text-xs text-slate-500">Waiting in Practice</div>
              <div className="font-mono text-2xl font-bold text-[#E11D48] mt-1 tabular-nums">
                {openFixIts.length}
              </div>
              <div className="text-xs text-slate-400 mt-1">Ready for double-star practice</div>
            </div>
          </div>

          <div className="sketch-card rounded-2xl p-6 space-y-5">
            <div>
              <h2 className="text-lg font-bold text-[#1E293B]">
                Skill Mastery by UK KS1/KS2 Math Strand
              </h2>
              <p className="text-xs text-slate-500 mt-0.5">
                Combined from solved interactive UK STEM challenges and timed physics sprint accuracy.
              </p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {strandStats.map((st) => (
                <div
                  key={st.strand}
                  className="rounded-xl border border-slate-200 bg-[#FAF9F6] p-4 space-y-3"
                >
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <StrandSketchIcon strand={st.strand} size={22} />
                      <h3 className="font-bold text-sm text-[#1E293B]">
                        {STRAND_META[st.strand].label}
                      </h3>
                    </div>
                    <span className="font-mono text-sm font-bold text-[#0D9488] tabular-nums">
                      {st.masteryPct}%
                    </span>
                  </div>

                  <div className="w-full h-2.5 rounded-full bg-slate-200 overflow-hidden">
                    <div
                      className="h-full bg-[#0D9488] transition-all duration-300"
                      style={{ width: `${st.masteryPct}%` }}
                    />
                  </div>

                  <div className="flex items-center justify-between text-xs text-slate-600 font-mono tabular-nums">
                    <span>
                      Puzzles: {st.solvedCount}/{st.totalPuzzles}
                    </span>
                    <span>
                      Sprint accuracy: {st.accuracy !== null ? `${st.accuracy}%` : 'No sprints yet'}
                    </span>
                  </div>

                  {st.nextUnsolved && (
                    <button
                      type="button"
                      onClick={() => onLaunchPuzzleForChild(inspectedChild.id, st.nextUnsolved)}
                      className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#0D9488] hover:underline"
                    >
                      Launch next: #{st.nextUnsolved.dfeeNumber} {st.nextUnsolved.title}
                      <ArrowRight className="w-3.5 h-3.5" />
                    </button>
                  )}
                </div>
              ))}
            </div>
          </div>

          {/* Independence & Strategy Habits */}
          {pedagogyInsights && (
            <div className="sketch-card rounded-2xl p-6 space-y-5">
              <div>
                <h2 className="text-lg font-bold text-[#1E293B]">
                  Independence &amp; Strategy Habits
                </h2>
                <p className="text-xs text-slate-500 mt-0.5">
                  How {inspectedChild.name} approaches unfamiliar problems, uses clues, and reflects after solving.
                </p>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                {/* 1. Clue Independence */}
                <div className="rounded-xl border border-slate-200 bg-[#FAF9F6] p-4 space-y-2.5">
                  <div className="text-xs font-bold text-[#1E293B]">Problem-Solving Independence</div>
                  {pedagogyInsights.totalSolved === 0 ? (
                    <p className="text-xs text-slate-500 leading-relaxed">
                      Solve a hands-on puzzle to track independent solves vs. strategy nudges.
                    </p>
                  ) : (
                    <div className="space-y-1.5 text-xs font-mono tabular-nums">
                      <div className="flex justify-between">
                        <span className="font-sans text-slate-600">No clues needed</span>
                        <span className="font-bold text-[#0D9488]">
                          {pedagogyInsights.independentCount}
                        </span>
                      </div>
                      <div className="flex justify-between">
                        <span className="font-sans text-slate-600">Strategy nudges (Clues 1–2)</span>
                        <span className="font-bold text-[#0284C7]">
                          {pedagogyInsights.nudgeCount}
                        </span>
                      </div>
                      <div className="flex justify-between">
                        <span className="font-sans text-slate-600">Used worked example (Step 3)</span>
                        <span className="font-bold text-[#D97706]">
                          {pedagogyInsights.workedCount}
                        </span>
                      </div>
                    </div>
                  )}
                </div>

                {/* 2. Strategy Reflections */}
                <div className="rounded-xl border border-slate-200 bg-[#FAF9F6] p-4 space-y-2.5">
                  <div className="text-xs font-bold text-[#1E293B]">Favourite Strategies</div>
                  {pedagogyInsights.totalReflections === 0 ? (
                    <p className="text-xs text-slate-500 leading-relaxed">
                      After cracking a puzzle, {inspectedChild.name} can tap how they solved it to build their strategy profile.
                    </p>
                  ) : (
                    <div className="space-y-1.5 text-xs">
                      {PROBLEM_STRATEGIES.map((strat) => (
                        <div key={strat.id} className="flex items-center justify-between">
                          <span className="text-slate-600 truncate pr-2">{strat.title}</span>
                          <span className="font-mono font-bold tabular-nums text-[#1E293B]">
                            {pedagogyInsights.strategyCounts[strat.id]}
                          </span>
                        </div>
                      ))}
                      {pedagogyInsights.untriedStrategy && (
                        <p className="text-[11px] text-[#0F766E] pt-1">
                          Next habit to encourage: <strong>{pedagogyInsights.untriedStrategy.title}</strong>
                        </p>
                      )}
                    </div>
                  )}
                </div>

                {/* 3. Recurring Fix-It Focus */}
                <div className="rounded-xl border border-slate-200 bg-[#FAF9F6] p-4 space-y-2.5">
                  <div className="text-xs font-bold text-[#1E293B]">Next Focus Area</div>
                  {pedagogyInsights.topFixStrand && pedagogyInsights.fixFocusPuzzle ? (
                    <div className="space-y-2">
                      <p className="text-xs text-slate-600 leading-relaxed">
                        Most Practice questions have come from{' '}
                        <strong className="text-slate-800">
                          {STRAND_META[pedagogyInsights.topFixStrand].label}
                        </strong>
                        . Try a hands-on puzzle together to build deeper intuition:
                      </p>
                      <button
                        type="button"
                        onClick={() =>
                          onLaunchPuzzleForChild(inspectedChild.id, pedagogyInsights.fixFocusPuzzle!)
                        }
                        className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#0D9488] hover:underline"
                      >
                        Try #{pedagogyInsights.fixFocusPuzzle.dfeeNumber}{' '}
                        {pedagogyInsights.fixFocusPuzzle.title}
                        <ArrowRight className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  ) : (
                    <p className="text-xs text-slate-500 leading-relaxed">
                      No recurring trouble spots yet! Any missed mini-game questions will surface targeted practice here.
                    </p>
                  )}
                </div>
              </div>
            </div>
          )}

          {/* Recent Activity Table */}
          <div className="sketch-card rounded-2xl p-6 space-y-4">
            <h2 className="text-lg font-bold text-[#1E293B]">Recent Activity</h2>
            {childSessions.length === 0 ? (
              <p className="text-sm text-slate-500">
                No completed sessions recorded yet for {inspectedChild.name}. Complete a puzzle or mini-game to populate this table!
              </p>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead className="border-b border-slate-200 text-slate-500">
                    <tr>
                      <th className="py-2 pr-4 font-semibold">Date</th>
                      <th className="py-2 pr-4 font-semibold">Mode</th>
                      <th className="py-2 pr-4 font-semibold">Strand</th>
                      <th className="py-2 pr-4 font-semibold">Score</th>
                      <th className="py-2 font-semibold">Stars</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 font-mono tabular-nums">
                    {childSessions.slice(0, 12).map((s) => (
                      <tr key={s.id}>
                        <td className="py-2.5 pr-4 text-slate-600">{s.dateKey}</td>
                        <td className="py-2.5 pr-4 font-sans font-medium text-slate-800 capitalize">
                          {s.mode === 'fixit' ? 'Practice' : s.mode}
                        </td>
                        <td className="py-2.5 pr-4 font-sans text-slate-600">
                          {STRAND_META[s.strand].shortLabel}
                        </td>
                        <td className="py-2.5 pr-4 text-slate-800">
                          {s.score}/{s.totalQuestions}
                        </td>
                        <td className="py-2.5 text-[#D97706] font-semibold">+{s.starsEarned}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </div>
      )}

      {/* TAB 2: CHILD PROFILES */}
      {parentTab === 'profiles' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          <div className="lg:col-span-7 space-y-3">
            <h2 className="text-lg font-bold text-[#1E293B]">Family Learners ({childrenList.length})</h2>
            {childrenList.map((child) => {
              const isActive = child.id === activeChildId;
              return (
                <div
                  key={child.id}
                  className={`sketch-card rounded-2xl p-4 flex flex-wrap items-center justify-between gap-4 transition-colors ${
                    isActive ? 'border-[#0D9488] bg-[#CCFBF1]/15' : ''
                  }`}
                >
                  <div className="flex items-center gap-3.5">
                    <StickCharacter
                      avatar={child.avatarId}
                      mood={isActive ? 'happy' : 'idle'}
                      size={56}
                    />
                    <div>
                      <div className="flex items-center gap-2">
                        <h3 className="font-bold text-base text-[#1E293B]">{child.name}</h3>
                        {isActive && (
                          <span className="inline-flex items-center gap-1 text-xs font-semibold text-[#0F766E]">
                            <CheckCircle2 className="w-3.5 h-3.5 text-[#0D9488]" />
                            <span>Playing now</span>
                          </span>
                        )}
                      </div>
                      <p className="text-xs text-slate-500 font-mono tabular-nums">
                        Year {child.yearLevel} · {child.totalStars} stars · {child.gameTokens} tokens · Timer {child.sprintTimer}
                      </p>
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    {isActive ? (
                      <button
                        type="button"
                        onClick={onExitParent}
                        className="tactile-btn min-h-[40px] px-3.5 py-1.5 rounded-xl bg-[#0D9488] text-white text-xs font-semibold hover:bg-[#0F766E] inline-flex items-center gap-1.5"
                      >
                        <span>Continue playing</span>
                        <ArrowRight className="w-3.5 h-3.5" />
                      </button>
                    ) : (
                      <button
                        type="button"
                        onClick={() => {
                          soundFx.tap();
                          onSelectChild(child.id);
                          setInspectChildId(child.id);
                          flashSaved(`Switched active learner to ${child.name}.`);
                        }}
                        className="tactile-btn min-h-[40px] px-3.5 py-1.5 rounded-xl border border-slate-300 bg-white text-xs font-semibold text-[#1E293B] hover:border-[#0D9488] hover:text-[#0F766E]"
                      >
                        Play as {child.name}
                      </button>
                    )}
                    {childrenList.length > 1 && (
                      <button
                        type="button"
                        onClick={() => {
                          onDeleteChild(child.id);
                          flashSaved(`Removed ${child.name}.`);
                        }}
                        aria-label={`Delete ${child.name}`}
                        className="p-2 rounded-lg text-slate-400 hover:text-[#E11D48] hover:bg-rose-50"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    )}
                  </div>
                </div>
              );
            })}
          </div>

          <div className="lg:col-span-5 sketch-card rounded-2xl p-6 space-y-4">
            <h2 className="text-lg font-bold text-[#1E293B] flex items-center gap-2">
              <Plus className="w-4 h-4 text-[#0D9488]" />
              Add Child Profile
            </h2>
            <div className="space-y-3">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Child’s Name
                </label>
                <input
                  type="text"
                  maxLength={40}
                  value={newName}
                  onChange={(e) => setNewName(e.target.value)}
                  placeholder="e.g. Amara or Leo"
                  className="w-full px-3.5 py-2 rounded-lg border border-slate-300 bg-white text-sm focus:outline-none focus:border-[#0D9488]"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                  UK Year Group (Ages 6–10+)
                </label>
                <ModernSelect
                  value={newYear}
                  onChange={(y) => setNewYear(y)}
                  ariaLabel="UK Year Group"
                  options={[1, 2, 3, 4, 5, 6].map((y) => ({
                    value: y,
                    label: `Year ${y}`,
                    meta: `Age ${y + 4}–${y + 5}`,
                  }))}
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-2">
                  Pick a Goofy Stick Buddy
                </label>
                <div className="grid grid-cols-3 gap-2">
                  {AVATAR_OPTIONS.map((av) => (
                    <button
                      key={av.id}
                      type="button"
                      onClick={() => setNewAvatar(av.id)}
                      className={`p-2 rounded-xl border-2 flex flex-col items-center gap-1 transition-all ${
                        newAvatar === av.id
                          ? 'border-[#0D9488] bg-[#CCFBF1]/30'
                          : 'border-slate-200 bg-white hover:border-slate-400'
                      }`}
                    >
                      <StickCharacter avatar={av.id} size={44} />
                      <span className="text-[11px] font-semibold text-slate-700 truncate w-full text-center">
                        {av.label}
                      </span>
                    </button>
                  ))}
                </div>
              </div>
              <button
                type="button"
                onClick={() => {
                  const trimmed = newName.trim();
                  if (!trimmed) return;
                  onCreateChild({
                    name: trimmed,
                    avatarId: newAvatar,
                    yearLevel: newYear,
                    dailyPuzzleTarget: 2,
                    dailySprintTarget: 1,
                    difficultyLock: 'unlocked',
                    sprintTimer: newYear <= 2 ? 'untimed' : '60s',
                    arcadeEnabled: true,
                  });
                  setNewName('');
                  flashSaved(`Created profile for ${trimmed}!`);
                }}
                className="w-full py-2.5 rounded-xl bg-[#0D9488] text-white text-sm font-semibold hover:bg-[#0F766E]"
              >
                Create Profile
              </button>
            </div>
          </div>
        </div>
      )}

      {/* TAB 3: STEM CURRICULUM, ANSWER KEY & PRINTABLE PACKS */}
      {parentTab === 'answers' && (
        <div className="space-y-5">
          {/* Printable Worksheet Pack Builder Bar */}
          <div className="sketch-card rounded-2xl p-4 sm:p-5 bg-[#FAF9F6] flex flex-wrap items-center justify-between gap-3">
            <div className="space-y-0.5">
              <div className="text-sm font-bold text-[#1E293B] inline-flex items-center gap-2">
                <Printer className="w-4 h-4 text-[#0D9488]" />
                <span>Print Paper Worksheets &amp; Packs</span>
              </div>
              <p className="text-xs text-slate-600">
                Print any single challenge or tick several below to build an ink-friendly A4 pack with an optional back-page answer key.
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              {inspectedChild && (
                <button
                  type="button"
                  onClick={openQuick4UnsolvedPack}
                  className="tactile-btn min-h-[38px] px-3.5 rounded-xl bg-white border border-slate-300 text-xs font-semibold text-slate-700 hover:border-[#0D9488] hover:text-[#0D9488] inline-flex items-center gap-1.5"
                >
                  <Printer className="w-3.5 h-3.5" />
                  <span>Print 4 Unsolved for {inspectedChild.name}</span>
                </button>
              )}
              {selectedPrintIds.length > 0 && (
                <>
                  <button
                    type="button"
                    onClick={() => {
                      const chosen = STEM_PUZZLES.filter((p) => selectedPrintIds.includes(p.id));
                      openPrintPack(chosen);
                    }}
                    className="tactile-btn min-h-[38px] px-4 rounded-xl bg-[#0D9488] text-white text-xs font-semibold hover:bg-[#0F766E] inline-flex items-center gap-1.5"
                  >
                    <Printer className="w-3.5 h-3.5" />
                    <span>Print Pack ({selectedPrintIds.length})</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setSelectedPrintIds([])}
                    className="min-h-[38px] px-2.5 text-xs font-semibold text-slate-500 hover:text-slate-800"
                  >
                    Clear
                  </button>
                </>
              )}
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-2">
              {(['all', 'y1_2', 'y3_4', 'y5_6'] as const).map((b) => (
                <button
                  key={b}
                  type="button"
                  onClick={() => setAnswerBand(b)}
                  className={`px-3 py-1.5 rounded-lg text-xs font-semibold ${
                    answerBand === b
                      ? 'bg-[#1E293B] text-white'
                      : 'bg-white border border-slate-300 text-slate-700'
                  }`}
                >
                  {b === 'all' ? 'All 83' : YEAR_BAND_META[b].label}
                </button>
              ))}
              <button
                type="button"
                onClick={() => setShowFull83((v) => !v)}
                className={`px-3 py-1.5 rounded-lg text-xs font-semibold border ${
                  showFull83
                    ? 'bg-[#0D9488] text-white border-[#0D9488]'
                    : 'bg-white text-slate-700 border-slate-300'
                }`}
              >
                {showFull83 ? 'Compact 83-Row Table' : 'Switch to Compact 83 Table'}
              </button>
            </div>
            <input
              type="search"
              value={answerSearch}
              onChange={(e) => setAnswerSearch(e.target.value)}
              placeholder="Search title, #number, or answer..."
              className="w-full sm:w-64 px-3.5 py-2 rounded-lg border border-slate-300 bg-white text-sm focus:outline-none focus:border-[#0D9488]"
            />
          </div>

          {!showFull83 ? (
            <div className="space-y-4">
              {filteredAnswers.map((p) => {
                const isSelected = selectedPrintIds.includes(p.id);
                return (
                  <div key={p.id} className="sketch-card rounded-2xl p-5 space-y-3">
                    <div className="flex flex-wrap items-start justify-between gap-3">
                      <div className="flex items-start gap-3">
                        <input
                          type="checkbox"
                          checked={isSelected}
                          onChange={() => toggleSelectPrint(p.id)}
                          aria-label={`Select #${p.dfeeNumber} ${p.title} for printable pack`}
                          className="mt-1 h-4 w-4 rounded border-slate-300 accent-[#0D9488] cursor-pointer"
                        />
                        <div>
                          <div className="text-xs text-slate-500">
                            DfEE #{p.dfeeNumber} · {p.recommendedYears} · {STRAND_META[p.strand].label}
                          </div>
                          <h3 className="text-lg font-bold text-[#1E293B]">{p.title}</h3>
                        </div>
                      </div>
                      <div className="flex flex-wrap items-center gap-2">
                        <button
                          type="button"
                          onClick={() => openPrintPack([p])}
                          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-300 bg-white text-xs font-semibold text-slate-700 hover:border-[#0D9488] hover:text-[#0D9488]"
                        >
                          <Printer className="w-3.5 h-3.5" />
                          <span>Print</span>
                        </button>
                        {inspectedChild && (
                          <button
                            type="button"
                            onClick={() => onLaunchPuzzleForChild(inspectedChild.id, p)}
                            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-300 bg-white text-xs font-semibold text-slate-700 hover:border-[#0D9488] hover:text-[#0D9488]"
                          >
                            Launch for {inspectedChild.name}
                            <ArrowRight className="w-3.5 h-3.5" />
                          </button>
                        )}
                      </div>
                    </div>
                    <p className="text-xs text-slate-600">
                      <strong className="text-slate-800">Teaching Objectives: </strong>
                      {p.teachingObjectives.join(' ')}
                    </p>
                    <div className="bg-[#E0F2FE]/45 border border-[#0284C7]/30 rounded-xl p-3.5 text-xs text-slate-800 flex items-start gap-2">
                      <MessageCircle className="w-4 h-4 text-[#0284C7] shrink-0 mt-0.5" />
                      <div>
                        <strong className="text-[#075985]">Ask Without Giving It Away (Maths Talk): </strong>
                        {p.parentTalkPrompt}
                      </div>
                    </div>
                    <div className="bg-[#CCFBF1]/35 border border-[#0D9488]/30 rounded-xl p-3.5 text-xs text-slate-800">
                      <strong className="text-[#0F766E]">Official Solution: </strong>
                      {p.officialSolution}
                    </div>
                    <div className="bg-[#FEF3C7]/45 border border-[#F59E0B]/30 rounded-xl p-3.5 text-xs text-slate-800 space-y-1">
                      <div>
                        <strong className="text-[#92400E]">Dinner-Table “What If…?” Extension: </strong>
                        {p.whatIfPrompt}
                      </div>
                      <div className="text-slate-600">
                        <strong>Extension Answer: </strong>
                        {p.whatIfAnswer}
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          ) : (
            <div className="sketch-card rounded-2xl overflow-hidden">
              <div className="p-4 bg-[#F3F2EE] border-b border-slate-200 text-xs text-slate-600">
                Complete 83-challenge index from DfEE 0083/2000 (
                <em>Mathematical Challenges for Able Pupils in Key Stages 1 and 2</em>). Every single
                challenge is a live interactive board — click{' '}
                <strong className="text-slate-800">Open Live</strong> to play,{' '}
                <strong className="text-slate-800">Print</strong> for a paper worksheet, or tick
                rows to build a printable pack.
              </div>
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead className="border-b border-slate-200 text-slate-500">
                    <tr>
                      <th className="py-2.5 pl-4 pr-2 font-semibold w-8">Pack</th>
                      <th className="py-2.5 px-3 font-semibold">#</th>
                      <th className="py-2.5 px-3 font-semibold">Challenge</th>
                      <th className="py-2.5 px-3 font-semibold">Band</th>
                      <th className="py-2.5 px-3 font-semibold">Challenge Summary &amp; Quick Answer</th>
                      <th className="py-2.5 px-4 font-semibold">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {filteredFull83.map((row) => {
                      const livePuzzle = STEM_PUZZLES.find(
                        (p) => p.id === row.interactivePuzzleId || p.dfeeNumber === row.number,
                      );
                      const isSelected = livePuzzle ? selectedPrintIds.includes(livePuzzle.id) : false;
                      return (
                        <tr key={row.number} className="hover:bg-slate-50">
                          <td className="py-2.5 pl-4 pr-2">
                            {livePuzzle && (
                              <input
                                type="checkbox"
                                checked={isSelected}
                                onChange={() => toggleSelectPrint(livePuzzle.id)}
                                aria-label={`Select #${row.number} ${row.title} for worksheet pack`}
                                className="h-4 w-4 rounded border-slate-300 accent-[#0D9488] cursor-pointer"
                              />
                            )}
                          </td>
                          <td className="py-2.5 px-3 font-mono font-bold text-slate-500 tabular-nums">
                            #{row.number}
                          </td>
                          <td className="py-2.5 px-3 font-semibold text-slate-900 whitespace-nowrap">
                            {row.title}
                          </td>
                          <td className="py-2.5 px-3 text-slate-500 whitespace-nowrap">
                            {YEAR_BAND_META[row.yearBand].label}
                          </td>
                          <td className="py-2.5 px-3 text-slate-600">
                            <div>{row.offlinePrompt}</div>
                            <div className="text-[#0F766E] font-medium mt-0.5">
                              Answer: {row.quickAnswer}
                            </div>
                          </td>
                          <td className="py-2.5 px-4 whitespace-nowrap">
                            {livePuzzle && (
                              <div className="inline-flex items-center gap-1.5">
                                <button
                                  type="button"
                                  onClick={() => openPrintPack([livePuzzle])}
                                  className="px-2.5 py-1 rounded-md border border-slate-300 bg-white text-slate-700 font-semibold hover:border-[#0D9488] hover:text-[#0D9488] inline-flex items-center gap-1"
                                >
                                  <Printer className="w-3 h-3" />
                                  <span>Print</span>
                                </button>
                                {inspectedChild && (
                                  <button
                                    type="button"
                                    onClick={() => onLaunchPuzzleForChild(inspectedChild.id, livePuzzle)}
                                    className="px-2.5 py-1 rounded-md bg-[#0D9488] text-white font-semibold hover:bg-[#0F766E]"
                                  >
                                    Open Live
                                  </button>
                                )}
                              </div>
                            )}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </div>
      )}

      {/* TAB 4: CONTROLS & GOALS */}
      {parentTab === 'controls' && inspectedChild && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <div className="sketch-card rounded-2xl p-6 space-y-5">
            <h2 className="text-lg font-bold text-[#1E293B]">
              Daily Goals &amp; Learning Controls — {inspectedChild.name}
            </h2>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                  Daily Puzzle Target
                </label>
                <ModernSelect
                  value={inspectedChild.dailyPuzzleTarget}
                  onChange={(val) => {
                    onUpdateChildControls({
                      ...inspectedChild,
                      dailyPuzzleTarget: val,
                    });
                    flashSaved('Updated daily puzzle target.');
                  }}
                  ariaLabel="Daily Puzzle Target"
                  monospace
                  options={[1, 2, 3, 4, 5].map((n) => ({
                    value: n,
                    label: `${n} puzzle${n > 1 ? 's' : ''} / day`,
                  }))}
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                  Daily Game Target
                </label>
                <ModernSelect
                  value={inspectedChild.dailySprintTarget}
                  onChange={(val) => {
                    onUpdateChildControls({
                      ...inspectedChild,
                      dailySprintTarget: val,
                    });
                    flashSaved('Updated daily game target.');
                  }}
                  ariaLabel="Daily Game Target"
                  monospace
                  options={[1, 2, 3, 4, 5].map((n) => ({
                    value: n,
                    label: `${n} game${n > 1 ? 's' : ''} / day`,
                  }))}
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                Year Level Preset
              </label>
              <ModernSelect
                value={inspectedChild.yearLevel}
                onChange={(val) => {
                  onUpdateChildControls({
                    ...inspectedChild,
                    yearLevel: val,
                  });
                  flashSaved('Updated Year level.');
                }}
                ariaLabel="Year Level Preset"
                options={[1, 2, 3, 4, 5, 6].map((y) => ({
                  value: y,
                  label: `Year ${y}`,
                  meta: `Age ${y + 4}–${y + 5}`,
                }))}
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Physics Sprint Timer Mode
              </label>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                {(['untimed', '90s', '60s', '45s'] as SprintTimerMode[]).map((mode) => (
                  <button
                    key={mode}
                    type="button"
                    onClick={() => {
                      onUpdateChildControls({ ...inspectedChild, sprintTimer: mode });
                      flashSaved(`Sprint timer set to ${mode}.`);
                    }}
                    className={`py-2 px-3 rounded-lg text-xs font-semibold border ${
                      inspectedChild.sprintTimer === mode
                        ? 'bg-[#1E293B] text-white border-[#1E293B]'
                        : 'bg-white text-slate-700 border-slate-300'
                    }`}
                  >
                    {mode === 'untimed' ? 'Untimed' : mode}
                  </button>
                ))}
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Challenge Difficulty Lock
              </label>
              <div className="grid grid-cols-2 gap-2">
                {(
                  [
                    { id: 'unlocked', label: 'All Year Bands Open' },
                    { id: 'year-band-only', label: `Lock to Child’s Band` },
                  ] as { id: DifficultyLock; label: string }[]
                ).map((opt) => (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => {
                      onUpdateChildControls({ ...inspectedChild, difficultyLock: opt.id });
                      flashSaved('Updated difficulty lock.');
                    }}
                    className={`py-2 px-3 rounded-lg text-xs font-semibold border ${
                      inspectedChild.difficultyLock === opt.id
                        ? 'bg-[#1E293B] text-white border-[#1E293B]'
                        : 'bg-white text-slate-700 border-slate-300'
                    }`}
                  >
                    {opt.label}
                  </button>
                ))}
              </div>
            </div>

            <div className="space-y-4 pt-3 border-t border-slate-200">
              <div className="flex items-center justify-between gap-3">
                <div>
                  <div className="text-sm font-semibold text-[#1E293B]">Stick-Figure Arcade</div>
                  <div className="text-xs text-slate-500">
                    Allow spending earned Game Tokens on the 6 Goofy Fish arcade games.
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    onUpdateChildControls({
                      ...inspectedChild,
                      arcadeEnabled: !inspectedChild.arcadeEnabled,
                    });
                    flashSaved(
                      inspectedChild.arcadeEnabled
                        ? 'Arcade paused for this child.'
                        : 'Arcade enabled for this child.',
                    );
                  }}
                  className={`min-h-[40px] px-4 py-1.5 rounded-xl text-xs font-semibold shrink-0 ${
                    inspectedChild.arcadeEnabled
                      ? 'bg-[#0D9488] text-white'
                      : 'bg-slate-200 text-slate-700'
                  }`}
                >
                  {inspectedChild.arcadeEnabled ? 'Enabled' : 'Paused'}
                </button>
              </div>

              <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl bg-[#FAF9F6] border border-slate-200 p-3.5">
                <div>
                  <div className="text-xs font-semibold text-[#1E293B] inline-flex items-center gap-1.5">
                    <Coins className="w-3.5 h-3.5 text-[#D97706]" />
                    <span>
                      Game Tokens:{' '}
                      <strong className="font-mono tabular-nums text-[#B45309]">
                        {inspectedChild.gameTokens}
                      </strong>
                    </span>
                  </div>
                  <div className="text-xs text-slate-500 mt-0.5">
                    Earned automatically from puzzles &amp; practice, or gift extras for offline maths.
                  </div>
                </div>
                <div className="flex items-center gap-2">
                  {[1, 3].map((amt) => (
                    <button
                      key={amt}
                      type="button"
                      onClick={() => {
                        soundFx.token();
                        onGiftTokens(inspectedChild.id, amt);
                        flashSaved(`Gifted +${amt} Game Token${amt > 1 ? 's' : ''} to ${inspectedChild.name}.`);
                      }}
                      className="tactile-btn min-h-[38px] px-3 rounded-lg border border-slate-300 bg-white text-xs font-mono font-semibold text-[#1E293B] hover:border-[#0D9488] hover:text-[#0D9488]"
                    >
                      +{amt} Token{amt > 1 ? 's' : ''}
                    </button>
                  ))}
                </div>
              </div>
            </div>
          </div>

          <div className="sketch-card rounded-2xl p-6 space-y-5">
            <h2 className="text-lg font-bold text-[#1E293B] flex items-center gap-2">
              <KeyRound className="w-4 h-4 text-[#0D9488]" />
              Family Audio &amp; Parent PIN
            </h2>

            <div className="flex items-center justify-between pb-4 border-b border-slate-200">
              <div>
                <div className="text-sm font-semibold text-[#1E293B]">Gentle Doodle Sound FX</div>
                <div className="text-xs text-slate-500">
                  Soft wooden taps, hops, splashes, and warm victory chimes.
                </div>
              </div>
              <button
                type="button"
                onClick={() => {
                  onToggleSound(!family.soundEnabled);
                  flashSaved('Updated sound preference.');
                }}
                className={`px-4 py-1.5 rounded-lg text-xs font-semibold ${
                  family.soundEnabled ? 'bg-[#0D9488] text-white' : 'bg-slate-200 text-slate-700'
                }`}
              >
                {family.soundEnabled ? 'Sound On' : 'Muted'}
              </button>
            </div>

            <div className="space-y-3">
              <div>
                <label className="block text-xs font-semibold text-slate-700">
                  Change 4-Digit Parent PIN
                </label>
                <p className="text-xs text-slate-500 mt-0.5">
                  Your PIN locks Parent Space on this device{isCloudSynced ? ' and across synced devices' : ''}. If you ever forget it, use “Forgot PIN?” on the lock screen.
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <div className="relative">
                  <input
                    type={showNextPin ? 'text' : 'password'}
                    inputMode="numeric"
                    maxLength={4}
                    value={nextPinDraft}
                    onChange={(e) => setNextPinDraft(e.target.value.replace(/[^0-9]/g, '').slice(0, 4))}
                    placeholder="4 digits"
                    className="w-40 min-h-[44px] pl-3.5 pr-10 rounded-xl border border-slate-300 bg-white font-mono text-sm tracking-widest focus:outline-none focus:border-[#0D9488]"
                  />
                  <button
                    type="button"
                    onClick={() => setShowNextPin((v) => !v)}
                    aria-label={showNextPin ? 'Hide new PIN' : 'Show new PIN'}
                    className="absolute right-2 top-1/2 -translate-y-1/2 p-1.5 text-slate-400 hover:text-slate-700"
                  >
                    {showNextPin ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
                <button
                  type="button"
                  disabled={nextPinDraft.length !== 4}
                  onClick={() => {
                    onUpdatePin(nextPinDraft);
                    setNextPinDraft('');
                    setShowNextPin(false);
                    flashSaved('New 4-digit Parent PIN saved!');
                  }}
                  className="tactile-btn min-h-[44px] px-5 rounded-xl bg-[#1E293B] text-white text-xs font-semibold hover:bg-slate-800 disabled:opacity-40"
                >
                  Save PIN
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      <PrintPreviewModal
        open={Boolean(printPackPuzzles && printPackPuzzles.length > 0)}
        puzzles={printPackPuzzles ?? []}
        allowAnswerKey={true}
        childName={inspectedChild?.name}
        onClose={() => setPrintPackPuzzles(null)}
      />
    </div>
  );
};
