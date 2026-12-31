import React, { useEffect, useMemo, useState } from 'react';
import {
  ArrowRight,
  BookOpen,
  Check,
  Coins,
  HelpCircle,
  Info,
  Lock,
  Search,
  Sparkles,
  Star,
  Trophy,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react';
import { ArcadeGameThumbnail } from './components/arcade/arcadeCatalog';
import { FixItDeck, StrategyGuide } from './components/FixItAndGuideView';
import { GettingStartedTour } from './components/GettingStartedTour';
import { GOOFY_MINI_GAMES, GoofyFishPhysicsArena } from './components/GoofyFishPhysicsArena';
import { ChildAccountMenu } from './components/ChildAccountMenu';
import { LandingPage } from './components/LandingPage';
import { ParentSpace } from './components/ParentSpace';
import { PuzzleBoardThumbnail } from './components/boards/SketchProps';
import { PuzzleStudio } from './components/PuzzleStudio';
import { StickCharacter, StrandSketchIcon } from './components/StickFigures';
import {
  STEM_PUZZLES,
  STRAND_META,
  YEAR_BAND_META,
  yearLevelToBand,
} from './data/stemCurriculum';
import { soundFx } from './lib/doodleSoundFx';
import {
  createCloudChild,
  createCloudFixIt,
  createCloudSession,
  deleteCloudChild,
  getTodayKey,
  loadLocalState,
  loadOrCreateCloudFamily,
  makeSafeId,
  saveLocalState,
  updateCloudChildControls,
  updateCloudChildRewards,
  updateCloudChildTokens,
  updateCloudFamilyPin,
  updateCloudFamilySound,
  updateCloudFixIt,
  upsertCloudProgress,
  type FamilyState,
} from './lib/familyStore';
import {
  auth,
  onAuthStateChanged,
  signInWithGoogle,
  signOutParent,
  type User,
} from './lib/firebase';
import type {
  ActivitySession,
  AppTab,
  AvatarId,
  ChildProfile,
  FixItItem,
  MathStrand,
  MiniGameId,
  PuzzleProgress,
  SprintQuestion,
  StemPuzzle,
  StrategyId,
  YearBand,
} from './types';

const WELCOME_SEEN_KEY = 'pebblepond_welcome_seen_v1';
const ACTIVE_CHILD_KEY = 'pebblepond_active_child_v1';

function readSavedActiveChildId(): string | null {
  try {
    return window.localStorage.getItem(ACTIVE_CHILD_KEY);
  } catch {
    return null;
  }
}

function writeSavedActiveChildId(childId: string): void {
  try {
    window.localStorage.setItem(ACTIVE_CHILD_KEY, childId);
  } catch {
    // Ignore storage blocks in private browsing
  }
}

function computeNextStreak(child: ChildProfile, todayKey: string): number {
  if (child.lastActiveDate === todayKey) {
    return Math.max(1, child.currentStreak);
  }
  const prev = new Date(`${child.lastActiveDate}T00:00:00`);
  const curr = new Date(`${todayKey}T00:00:00`);
  const diffDays = Math.round((curr.getTime() - prev.getTime()) / 86400000);
  if (diffDays === 1) {
    return child.currentStreak + 1;
  }
  return 1;
}

export default function App() {
  const [user, setUser] = useState<User | null>(null);
  const [authReady, setAuthReady] = useState(false);
  const [cloudLoading, setCloudLoading] = useState(false);
  const [state, setState] = useState<FamilyState>(() => loadLocalState());
  const [activeChildId, setActiveChildId] = useState<string>(() => {
    const local = loadLocalState();
    const saved = readSavedActiveChildId();
    if (saved && local.children.some((c) => c.id === saved)) {
      return saved;
    }
    return local.children[0]?.id ?? 'child_starter_1';
  });
  const [activeTab, setActiveTab] = useState<AppTab>('today');
  const [parentInitialTab, setParentInitialTab] = useState<'mastery' | 'profiles'>('mastery');
  const [activePuzzle, setActivePuzzle] = useState<StemPuzzle | null>(null);
  const [activeMiniGameId, setActiveMiniGameId] = useState<MiniGameId | null>(null);

  const [bandFilter, setBandFilter] = useState<YearBand | 'all'>(() => {
    const local = loadLocalState();
    const saved = readSavedActiveChildId();
    const initialChild =
      (saved ? local.children.find((c) => c.id === saved) : undefined) ?? local.children[0];
    return initialChild ? yearLevelToBand(initialChild.yearLevel) : 'all';
  });
  const [strandFilter, setStrandFilter] = useState<MathStrand | 'all'>('all');
  const [puzzleSearch, setPuzzleSearch] = useState<string>('');
  const [unsolvedOnly, setUnsolvedOnly] = useState<boolean>(false);
  const [tourOpen, setTourOpen] = useState<boolean>(false);
  const [tipsOpen, setTipsOpen] = useState<boolean>(false);
  const [notice, setNotice] = useState<string | null>(null);
  const [showLanding, setShowLanding] = useState<boolean>(() => {
    try {
      return window.localStorage.getItem(WELCOME_SEEN_KEY) !== '1';
    } catch {
      return true;
    }
  });

  // Close open overlays smoothly on Escape
  useEffect(() => {
    if (!tipsOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setTipsOpen(false);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [tipsOpen]);

  // Sync sound engine with family setting
  useEffect(() => {
    soundFx.setEnabled(state.family.soundEnabled);
  }, [state.family.soundEnabled]);

  // Persist local guest mode whenever signed out
  useEffect(() => {
    if (authReady && !user) {
      saveLocalState(state);
    }
  }, [state, user, authReady]);

  // Remember the active child on this device across reloads
  useEffect(() => {
    if (activeChildId) {
      writeSavedActiveChildId(activeChildId);
    }
  }, [activeChildId]);

  // Firebase Auth listener
  useEffect(() => {
    const unsub = onAuthStateChanged(auth, async (fbUser) => {
      setUser(fbUser);
      const savedId = readSavedActiveChildId();
      if (fbUser) {
        setCloudLoading(true);
        try {
          const cloudState = await loadOrCreateCloudFamily(fbUser.uid, fbUser.displayName);
          setState(cloudState);
          setActiveChildId((prev) => {
            if (cloudState.children.some((c) => c.id === prev)) return prev;
            if (savedId && cloudState.children.some((c) => c.id === savedId)) return savedId;
            return cloudState.children[0]?.id ?? '';
          });
        } catch {
          setNotice('Cloud save is taking a break — saving on this device for now.');
        } finally {
          setCloudLoading(false);
          setAuthReady(true);
        }
      } else {
        const local = loadLocalState();
        setState(local);
        setActiveChildId((prev) => {
          if (local.children.some((c) => c.id === prev)) return prev;
          if (savedId && local.children.some((c) => c.id === savedId)) return savedId;
          return local.children[0]?.id ?? '';
        });
        setAuthReady(true);
      }
    });
    return () => unsub();
  }, []);

  const activeChild: ChildProfile = useMemo(() => {
    return state.children.find((c) => c.id === activeChildId) ?? state.children[0];
  }, [state.children, activeChildId]);

  const activeChildBand = yearLevelToBand(activeChild.yearLevel);
  const todayKey = getTodayKey();

  const childSessions = useMemo(
    () => state.sessions.filter((s) => s.childId === activeChild.id),
    [state.sessions, activeChild.id],
  );

  const todayPuzzlesDone = useMemo(
    () => childSessions.filter((s) => s.dateKey === todayKey && s.mode === 'puzzle').length,
    [childSessions, todayKey],
  );

  const todaySprintsDone = useMemo(
    () =>
      childSessions.filter(
        (s) => s.dateKey === todayKey && (s.mode === 'sprint' || s.mode === 'arcade'),
      ).length,
    [childSessions, todayKey],
  );

  const dailyGoalMet =
    todayPuzzlesDone >= activeChild.dailyPuzzleTarget &&
    todaySprintsDone >= activeChild.dailySprintTarget;

  const childFixIts = useMemo(
    () => state.fixits.filter((f) => f.childId === activeChild.id),
    [state.fixits, activeChild.id],
  );

  const openFixItCount = useMemo(
    () => childFixIts.filter((f) => !f.resolved).length,
    [childFixIts],
  );

  const recommendedPuzzle = useMemo(() => {
    const bandPuzzles = STEM_PUZZLES.filter((p) => p.yearBand === activeChildBand);
    const nextInBand = bandPuzzles.find(
      (p) => state.progress[`${activeChild.id}_${p.id}`]?.status !== 'completed',
    );
    if (nextInBand) return nextInBand;
    const nextAny = STEM_PUZZLES.find(
      (p) => state.progress[`${activeChild.id}_${p.id}`]?.status !== 'completed',
    );
    return nextAny ?? bandPuzzles[0] ?? STEM_PUZZLES[0];
  }, [activeChild.id, activeChildBand, state.progress]);

  const nextPuzzleAfterActive = useMemo(() => {
    if (!activePuzzle) return recommendedPuzzle;
    const pool =
      activeChild.difficultyLock === 'year-band-only'
        ? STEM_PUZZLES.filter((p) => p.yearBand === activeChildBand)
        : STEM_PUZZLES;
    const unsolvedOther = pool.find(
      (p) =>
        p.id !== activePuzzle.id &&
        state.progress[`${activeChild.id}_${p.id}`]?.status !== 'completed',
    );
    if (unsolvedOther) return unsolvedOther;
    const idx = pool.findIndex((p) => p.id === activePuzzle.id);
    if (idx >= 0 && pool.length > 1) {
      return pool[(idx + 1) % pool.length];
    }
    return null;
  }, [activePuzzle, activeChild.difficultyLock, activeChild.id, activeChildBand, recommendedPuzzle, state.progress]);

  // Default Puzzles Year tab to the active child's band whenever switching profiles
  useEffect(() => {
    setBandFilter(yearLevelToBand(activeChild.yearLevel));
  }, [activeChild.id, activeChild.yearLevel]);

  const effectiveBandFilter: YearBand | 'all' =
    activeChild.difficultyLock === 'year-band-only' ? activeChildBand : bandFilter;

  const bandCounts = useMemo(() => {
    const counts = { all: STEM_PUZZLES.length, y1_2: 0, y3_4: 0, y5_6: 0 };
    for (const p of STEM_PUZZLES) {
      counts[p.yearBand] += 1;
    }
    return counts;
  }, []);

  const filteredPuzzles = useMemo(() => {
    const q = puzzleSearch.trim().toLowerCase().replace(/^#/, '');
    return STEM_PUZZLES.filter((p) => {
      if (effectiveBandFilter !== 'all' && p.yearBand !== effectiveBandFilter) return false;
      if (strandFilter !== 'all' && p.strand !== strandFilter) return false;
      if (
        unsolvedOnly &&
        state.progress[`${activeChild.id}_${p.id}`]?.status === 'completed'
      ) {
        return false;
      }
      if (q) {
        const matchesNumber = String(p.dfeeNumber) === q || `#${p.dfeeNumber}`.includes(q) || String(p.dfeeNumber).includes(q);
        const matchesText =
          p.title.toLowerCase().includes(q) || p.shortHook.toLowerCase().includes(q);
        if (!matchesNumber && !matchesText) return false;
      }
      return true;
    });
  }, [effectiveBandFilter, strandFilter, unsolvedOnly, puzzleSearch, state.progress, activeChild.id]);

  const showNotice = (msg: string) => {
    setNotice(msg);
    window.setTimeout(() => {
      setNotice((curr) => (curr === msg ? null : curr));
    }, 4500);
  };

  const handleSignInGoogle = async () => {
    try {
      soundFx.tap();
      await signInWithGoogle();
      showNotice('Signed in — your puzzles and stars are now saved in the cloud.');
    } catch {
      showNotice('Sign-in cancelled. You can keep playing on this device anytime.');
    }
  };

  const handleSignOut = async () => {
    try {
      soundFx.tap();
      await signOutParent();
      showNotice('Signed out. Now saving on this device only.');
    } catch {
      showNotice('Could not sign out right now.');
    }
  };

  const handleToggleSound = (enabled: boolean) => {
    soundFx.setEnabled(enabled);
    if (enabled) soundFx.tap();
    setState((prev) => ({
      ...prev,
      family: { ...prev.family, soundEnabled: enabled },
    }));
    if (user) {
      void updateCloudFamilySound(user.uid, enabled);
    }
  };

  const handleUpdatePin = (newPin: string) => {
    setState((prev) => ({
      ...prev,
      family: { ...prev.family, parentPin: newPin, pinClaimed: true },
    }));
    if (user) {
      void updateCloudFamilyPin(user.uid, newPin);
    }
  };

  const handleCreateChild = (
    draft: Omit<
      ChildProfile,
      'id' | 'ownerId' | 'gameTokens' | 'totalStars' | 'currentStreak' | 'lastActiveDate'
    >,
  ) => {
    const newChild: ChildProfile = {
      ...draft,
      id: makeSafeId('child'),
      ownerId: user?.uid ?? 'local_guest',
      gameTokens: 2,
      totalStars: 0,
      currentStreak: 1,
      lastActiveDate: getTodayKey(),
    };
    setState((prev) => ({
      ...prev,
      children: [...prev.children, newChild],
    }));
    setActiveChildId(newChild.id);
    if (user) {
      void createCloudChild(user.uid, newChild);
    }
  };

  const handleUpdateChildControls = (updated: ChildProfile) => {
    setState((prev) => ({
      ...prev,
      children: prev.children.map((c) => (c.id === updated.id ? updated : c)),
    }));
    if (user) {
      void updateCloudChildControls(user.uid, updated);
    }
  };

  const handleGiftTokens = (childId: string, amount: number) => {
    const target = state.children.find((c) => c.id === childId);
    if (!target || amount <= 0) return;
    const nextTokens = Math.min(9999, target.gameTokens + amount);
    setState((prev) => ({
      ...prev,
      children: prev.children.map((c) =>
        c.id === childId ? { ...c, gameTokens: nextTokens } : c,
      ),
    }));
    if (user) {
      void updateCloudChildTokens(user.uid, childId, nextTokens);
    }
  };

  const handleDeleteChild = (childId: string) => {
    if (state.children.length <= 1) return;
    setState((prev) => {
      const remaining = prev.children.filter((c) => c.id !== childId);
      if (activeChildId === childId && remaining[0]) {
        setActiveChildId(remaining[0].id);
      }
      return {
        ...prev,
        children: remaining,
      };
    });
    if (user) {
      void deleteCloudChild(user.uid, childId);
    }
  };

  const handleSavePuzzleProgress = (payload: {
    puzzleId: string;
    solvedWays: string[];
    completed: boolean;
    stars: number;
    hintsUsed: number;
    extensionSolved: boolean;
    reflectionStrategy?: StrategyId;
  }) => {
    const puzzle = STEM_PUZZLES.find((p) => p.id === payload.puzzleId);
    if (!puzzle) return;

    const progressId = `${activeChild.id}_${payload.puzzleId}`;
    const existing = state.progress[progressId];
    const isExisting = Boolean(existing);
    const wasCompleted = existing?.status === 'completed';

    const resolvedStrategy = payload.reflectionStrategy ?? existing?.reflectionStrategy;

    const nextProgress: PuzzleProgress = {
      id: progressId,
      ownerId: user?.uid ?? 'local_guest',
      childId: activeChild.id,
      puzzleId: payload.puzzleId,
      status: payload.completed || wasCompleted ? 'completed' : 'in_progress',
      stars: Math.max(existing?.stars ?? 0, payload.stars),
      hintsUsed: payload.hintsUsed,
      solvedWays: payload.solvedWays,
      extensionSolved: Boolean(existing?.extensionSolved || payload.extensionSolved),
      ...(resolvedStrategy ? { reflectionStrategy: resolvedStrategy } : {}),
    };

    const starGain = Math.max(0, nextProgress.stars - (existing?.stars ?? 0));
    const newlyCompleted = payload.completed && !wasCompleted;
    const extensionBonus = payload.extensionSolved && !existing?.extensionSolved ? 1 : 0;

    // Quietly update daily goal & tokens for Parent Space analytics
    const nextTodayPuzzles = newlyCompleted ? todayPuzzlesDone + 1 : todayPuzzlesDone;
    const justHitGoal =
      !dailyGoalMet &&
      nextTodayPuzzles >= activeChild.dailyPuzzleTarget &&
      todaySprintsDone >= activeChild.dailySprintTarget;

    const tokenGain = (newlyCompleted ? 2 : 0) + (extensionBonus > 0 ? 1 : 0) + (justHitGoal ? 2 : 0);
    const totalStarGain = starGain + extensionBonus;

    let newSession: ActivitySession | null = null;
    if (newlyCompleted) {
      newSession = {
        id: makeSafeId('sess'),
        ownerId: user?.uid ?? 'local_guest',
        childId: activeChild.id,
        mode: 'puzzle',
        gameId: puzzle.id,
        strand: puzzle.strand,
        yearBand: puzzle.yearBand,
        score: payload.solvedWays.length,
        totalQuestions: Math.max(1, puzzle.targetWaysCount),
        bestStreak: payload.solvedWays.length,
        starsEarned: Math.max(1, nextProgress.stars),
        durationSec: 120,
        dateKey: todayKey,
      };
    }

    const updatedChild: ChildProfile = {
      ...activeChild,
      gameTokens: activeChild.gameTokens + tokenGain,
      totalStars: activeChild.totalStars + totalStarGain,
      currentStreak: computeNextStreak(activeChild, todayKey),
      lastActiveDate: todayKey,
    };

    setState((prev) => ({
      ...prev,
      children: prev.children.map((c) => (c.id === activeChild.id ? updatedChild : c)),
      progress: {
        ...prev.progress,
        [progressId]: nextProgress,
      },
      sessions: newSession ? [newSession, ...prev.sessions] : prev.sessions,
    }));

    if (user) {
      void upsertCloudProgress(user.uid, nextProgress, isExisting);
      if (tokenGain > 0 || totalStarGain > 0 || activeChild.lastActiveDate !== todayKey) {
        void updateCloudChildRewards(user.uid, activeChild.id, {
          gameTokens: updatedChild.gameTokens,
          totalStars: updatedChild.totalStars,
          currentStreak: updatedChild.currentStreak,
          lastActiveDate: updatedChild.lastActiveDate,
        });
      }
      if (newSession) {
        void createCloudSession(user.uid, newSession);
      }
    }

    if (tokenGain > 0) {
      soundFx.token();
      showNotice(
        `+${tokenGain} Game Token${tokenGain > 1 ? 's' : ''} earned! Spend tokens in the Games arcade.`,
      );
    }
  };

  const spendOneToken = (): boolean => {
    if (activeChild.gameTokens < 1) {
      showNotice('You need 1 Game Token to play — solve a puzzle (+2) or quick practice (+1)!');
      return false;
    }
    const nextTokens = Math.max(0, activeChild.gameTokens - 1);
    setState((prev) => ({
      ...prev,
      children: prev.children.map((c) =>
        c.id === activeChild.id ? { ...c, gameTokens: nextTokens } : c,
      ),
    }));
    if (user) {
      void updateCloudChildTokens(user.uid, activeChild.id, nextTokens);
    }
    return true;
  };

  const handleLaunchMiniGame = (gameId: MiniGameId) => {
    if (!activeChild.arcadeEnabled) return;
    if (!spendOneToken()) return;
    soundFx.token();
    setActivePuzzle(null);
    setActiveMiniGameId(gameId);
  };

  const handleCompleteMiniGame = (result: {
    gameId: MiniGameId;
    score: number;
    bestCombo: number;
    durationSec: number;
    missedRevive?: SprintQuestion;
  }) => {
    const newSession: ActivitySession = {
      id: makeSafeId('sess'),
      ownerId: user?.uid ?? 'local_guest',
      childId: activeChild.id,
      mode: 'arcade',
      gameId: result.gameId,
      strand: 'logic',
      yearBand: activeChildBand,
      score: Math.min(500, Math.max(0, Math.round(result.score))),
      totalQuestions: 1,
      bestStreak: Math.min(500, Math.max(0, Math.round(result.bestCombo))),
      starsEarned: 0,
      durationSec: Math.min(7200, Math.max(1, result.durationSec)),
      dateKey: todayKey,
    };

    // If a child missed the optional Maths Revive, gently queue it in Practice for +1 Token later
    const existingPrompts = new Set(
      state.fixits
        .filter((f) => f.childId === activeChild.id && !f.resolved)
        .map((f) => f.prompt),
    );
    const newFixIts: FixItItem[] =
      result.missedRevive && !existingPrompts.has(result.missedRevive.prompt)
        ? [
            {
              id: makeSafeId('fix'),
              ownerId: user?.uid ?? 'local_guest',
              childId: activeChild.id,
              strand: result.missedRevive.strand,
              prompt: result.missedRevive.prompt,
              answer: result.missedRevive.correctAnswer,
              explanation: result.missedRevive.explanation,
              yearLevel: result.missedRevive.yearLevel,
              resolved: false,
              attempts: 1,
            },
          ]
        : [];

    setState((prev) => ({
      ...prev,
      sessions: [newSession, ...prev.sessions],
      fixits: [...newFixIts, ...prev.fixits],
    }));

    if (user) {
      void createCloudSession(user.uid, newSession);
      newFixIts.forEach((f) => {
        void createCloudFixIt(user.uid, f);
      });
    }
  };

  const handleCompletePracticeWarmUp = (result: {
    strand: MathStrand;
    score: number;
    totalQuestions: number;
    missed: SprintQuestion[];
  }) => {
    const earnedToken = result.score >= 3 ? 1 : 0;
    const starGain = result.score >= 4 ? 2 : result.score >= 2 ? 1 : 0;

    const existingPrompts = new Set(
      state.fixits
        .filter((f) => f.childId === activeChild.id && !f.resolved)
        .map((f) => f.prompt),
    );
    const newFixIts: FixItItem[] = result.missed
      .filter((m) => !existingPrompts.has(m.prompt))
      .slice(0, 3)
      .map((m) => ({
        id: makeSafeId('fix'),
        ownerId: user?.uid ?? 'local_guest',
        childId: activeChild.id,
        strand: m.strand,
        prompt: m.prompt,
        answer: m.correctAnswer,
        explanation: m.explanation,
        yearLevel: m.yearLevel,
        resolved: false,
        attempts: 1,
      }));

    const warmUpSession: ActivitySession = {
      id: makeSafeId('sess'),
      ownerId: user?.uid ?? 'local_guest',
      childId: activeChild.id,
      mode: 'sprint',
      gameId: 'practice_warmup',
      strand: result.strand,
      yearBand: activeChildBand,
      score: result.score,
      totalQuestions: Math.max(1, result.totalQuestions),
      bestStreak: result.score,
      starsEarned: starGain,
      durationSec: 60,
      dateKey: todayKey,
    };

    const updatedChild: ChildProfile = {
      ...activeChild,
      gameTokens: activeChild.gameTokens + earnedToken,
      totalStars: activeChild.totalStars + starGain,
      currentStreak: computeNextStreak(activeChild, todayKey),
      lastActiveDate: todayKey,
    };

    setState((prev) => ({
      ...prev,
      children: prev.children.map((c) => (c.id === activeChild.id ? updatedChild : c)),
      sessions: [warmUpSession, ...prev.sessions],
      fixits: [...newFixIts, ...prev.fixits],
    }));

    if (user) {
      void createCloudSession(user.uid, warmUpSession);
      void updateCloudChildRewards(user.uid, activeChild.id, {
        gameTokens: updatedChild.gameTokens,
        totalStars: updatedChild.totalStars,
        currentStreak: updatedChild.currentStreak,
        lastActiveDate: updatedChild.lastActiveDate,
      });
      newFixIts.forEach((f) => {
        void createCloudFixIt(user.uid, f);
      });
    }

    if (earnedToken > 0) {
      showNotice('+1 Game Token earned from Quick Warm-Up!');
    }
  };

  const handleResolveFixIt = (item: FixItItem, solved: boolean) => {
    if (item.resolved) return;
    const nextAttempts = Math.min(100, item.attempts + 1);
    const starGain = solved ? 2 : 0;
    const tokenGain = solved ? 1 : 0;

    const updatedChild: ChildProfile = solved
      ? {
          ...activeChild,
          gameTokens: activeChild.gameTokens + tokenGain,
          totalStars: activeChild.totalStars + starGain,
          currentStreak: computeNextStreak(activeChild, todayKey),
          lastActiveDate: todayKey,
        }
      : activeChild;

    const fixSession: ActivitySession | null = solved
      ? {
          id: makeSafeId('sess'),
          ownerId: user?.uid ?? 'local_guest',
          childId: activeChild.id,
          mode: 'fixit',
          gameId: item.id,
          strand: item.strand,
          yearBand: yearLevelToBand(item.yearLevel),
          score: 1,
          totalQuestions: 1,
          bestStreak: 1,
          starsEarned: 2,
          durationSec: 30,
          dateKey: todayKey,
        }
      : null;

    setState((prev) => ({
      ...prev,
      children: prev.children.map((c) => (c.id === activeChild.id ? updatedChild : c)),
      fixits: prev.fixits.map((f) =>
        f.id === item.id ? { ...f, resolved: solved, attempts: nextAttempts } : f,
      ),
      sessions: fixSession ? [fixSession, ...prev.sessions] : prev.sessions,
    }));

    if (user) {
      void updateCloudFixIt(user.uid, item.id, solved, nextAttempts);
      if (solved) {
        void updateCloudChildRewards(user.uid, activeChild.id, {
          gameTokens: updatedChild.gameTokens,
          totalStars: updatedChild.totalStars,
          currentStreak: updatedChild.currentStreak,
          lastActiveDate: updatedChild.lastActiveDate,
        });
        if (fixSession) void createCloudSession(user.uid, fixSession);
      }
    }
  };

  const handleOpenPuzzle = (puzzle: StemPuzzle) => {
    soundFx.tap();
    setTipsOpen(false);
    setActiveMiniGameId(null);
    setActivePuzzle(puzzle);
  };

  const handleSwitchActiveChild = (childId: string, silent = false) => {
    const target = state.children.find((c) => c.id === childId);
    if (!target) return;
    setActiveChildId(childId);
    setTipsOpen(false);
    setActivePuzzle(null);
    setActiveMiniGameId(null);
    if (!silent) {
      showNotice(`Now playing as ${target.name} · Year ${target.yearLevel}`);
    }
  };

  const handleOpenParentProfiles = () => {
    setTipsOpen(false);
    setActivePuzzle(null);
    setActiveMiniGameId(null);
    setParentInitialTab('profiles');
    setActiveTab('parent');
  };

  const handleNavClick = (tab: AppTab) => {
    soundFx.tap();
    setTipsOpen(false);
    setActivePuzzle(null);
    setActiveMiniGameId(null);
    if (tab === 'parent') {
      setParentInitialTab('mastery');
    }
    setActiveTab(tab);
  };

  const isInFocusMode = Boolean(activePuzzle || activeMiniGameId);

  const completedPuzzleTotal = useMemo(
    () =>
      STEM_PUZZLES.filter(
        (p) => state.progress[`${activeChild.id}_${p.id}`]?.status === 'completed',
      ).length,
    [activeChild.id, state.progress],
  );

  const navItems: [AppTab, string][] = [
    ['today', 'Home'],
    ['puzzles', 'Puzzles'],
    ['minigames', 'Games'],
  ];

  const dismissLanding = () => {
    try {
      window.localStorage.setItem(WELCOME_SEEN_KEY, '1');
    } catch {
      // Ignore private-mode storage blocks
    }
    setShowLanding(false);
    window.scrollTo({ top: 0, behavior: 'auto' });
  };

  if (showLanding) {
    return (
      <LandingPage
        soundEnabled={state.family.soundEnabled}
        onToggleSound={handleToggleSound}
        onStartPlaying={() => {
          dismissLanding();
          setActivePuzzle(null);
          setActiveMiniGameId(null);
          setActiveTab('today');
        }}
        onOpenPuzzle={(puzzle) => {
          dismissLanding();
          setActiveMiniGameId(null);
          setActiveTab('puzzles');
          setActivePuzzle(puzzle);
        }}
        onOpenGames={() => {
          dismissLanding();
          setActivePuzzle(null);
          setActiveMiniGameId(null);
          setActiveTab('minigames');
        }}
        onOpenParentSpace={() => {
          dismissLanding();
          setActivePuzzle(null);
          setActiveMiniGameId(null);
          setActiveTab('parent');
        }}
        onStartTour={() => {
          dismissLanding();
          setActivePuzzle(null);
          setActiveMiniGameId(null);
          setActiveTab('today');
          setTourOpen(true);
        }}
      />
    );
  }

  return (
    <div className="min-h-screen bg-[#FAF9F6] text-[#1E293B] flex flex-col">
      {/* Spatially Stable Single-Row Header */}
      <header className="sticky top-0 z-30 bg-[#FAF9F6]/95 backdrop-blur-sm border-b border-slate-200/75">
        <div className="max-w-5xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-3 sm:gap-4">
          {/* Zone 1: Calm Wordmark (no subtitle) */}
          <button
            type="button"
            onClick={() => handleNavClick('today')}
            className="flex items-center gap-2 sm:gap-2.5 shrink-0 text-left group min-h-[44px]"
          >
            <StickCharacter avatar="goofy_fish" mood="happy" size={34} />
            <span className="font-bold text-sm sm:text-lg tracking-tight text-[#1E293B] group-hover:text-[#0D9488] transition-colors whitespace-nowrap">
              PebblePond Maths
            </span>
          </button>

          {/* Zone 2: Spatially Stable 3 Main Links */}
          <nav
            aria-label="Primary navigation"
            className="hidden sm:flex items-center gap-7 text-sm font-semibold"
          >
            {navItems.map(([tab, label]) => {
              const isCurrent = !isInFocusMode && activeTab === tab;
              return (
                <button
                  key={tab}
                  type="button"
                  onClick={() => handleNavClick(tab)}
                  className={`whitespace-nowrap min-h-[44px] inline-flex items-center border-b-2 transition-colors ${
                    isCurrent
                      ? 'border-[#0D9488] text-[#1E293B]'
                      : 'border-transparent text-slate-500 hover:text-[#1E293B]'
                  }`}
                >
                  {label}
                </button>
              );
            })}
          </nav>

          {/* Zone 3: Persistent Active Child Switcher + Quiet Parent Door */}
          <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
            <ChildAccountMenu
              childrenList={state.children}
              activeChild={activeChild}
              onSelectChild={(id) => handleSwitchActiveChild(id)}
              onManageProfiles={handleOpenParentProfiles}
              variant="header"
              align="right"
            />
            <button
              type="button"
              data-tour="parent-space"
              aria-label="Parent Space"
              onClick={() => handleNavClick('parent')}
              className={`shrink-0 whitespace-nowrap min-h-[44px] inline-flex items-center gap-1.5 px-2.5 sm:px-3 rounded-xl text-xs font-semibold transition-colors ${
                !isInFocusMode && activeTab === 'parent'
                  ? 'bg-slate-200/80 text-[#1E293B]'
                  : 'text-slate-500 hover:text-[#1E293B] hover:bg-slate-200/50'
              }`}
            >
              <Lock className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">Parents</span>
            </button>
          </div>
        </div>

        {/* Mobile 3-Link Strip */}
        <nav
          aria-label="Mobile navigation"
          className="sm:hidden border-t border-slate-200/70 px-4 flex items-center justify-around text-sm font-semibold"
        >
          {navItems.map(([tab, label]) => {
            const isCurrent = !isInFocusMode && activeTab === tab;
            return (
              <button
                key={tab}
                type="button"
                onClick={() => handleNavClick(tab)}
                className={`whitespace-nowrap min-h-[44px] px-3 inline-flex items-center border-b-2 transition-colors ${
                  isCurrent
                    ? 'border-[#0D9488] text-[#1E293B]'
                    : 'border-transparent text-slate-500'
                }`}
              >
                {label}
              </button>
            );
          })}
        </nav>
      </header>

      {/* Quiet Notice Strip (Sync / System only) */}
      {notice && (
        <div className="max-w-5xl w-full mx-auto px-4 sm:px-6 pt-4">
          <div className="sketch-card rounded-xl px-4 py-2.5 flex items-center justify-between gap-3 text-xs font-medium text-[#1E293B] bg-[#FFFBEB] border-[#FDE68A]">
            <span className="inline-flex items-center gap-2">
              <Sparkles className="w-4 h-4 text-[#D97706] shrink-0" />
              {notice}
            </span>
            <button
              type="button"
              onClick={() => setNotice(null)}
              className="text-slate-500 hover:text-slate-900 font-semibold min-h-[32px] px-2"
            >
              Dismiss
            </button>
          </div>
        </div>
      )}

      {/* Main Content Container */}
      <main className="flex-1 max-w-5xl w-full mx-auto px-4 sm:px-6 py-7 sm:py-9">
        {cloudLoading ? (
          <div className="sketch-card rounded-2xl p-10 text-center space-y-3 max-w-md mx-auto">
            <div className="flex justify-center">
              <StickCharacter avatar="goofy_fish" mood="thinking" size={76} />
            </div>
            <p className="text-sm font-semibold text-slate-700">Opening your puzzle book...</p>
          </div>
        ) : activePuzzle ? (
          <PuzzleStudio
            key={`${activeChild.id}_${activePuzzle.id}`}
            puzzle={activePuzzle}
            childName={activeChild.name}
            existingProgress={state.progress[`${activeChild.id}_${activePuzzle.id}`]}
            onBack={() => setActivePuzzle(null)}
            onNextPuzzle={
              nextPuzzleAfterActive ? () => handleOpenPuzzle(nextPuzzleAfterActive) : undefined
            }
            onOpenTips={() => {
              soundFx.tap();
              setTipsOpen(true);
            }}
            onSaveProgress={handleSavePuzzleProgress}
          />
        ) : activeMiniGameId ? (
          <GoofyFishPhysicsArena
            key={`${activeChild.id}_${activeMiniGameId}`}
            gameId={activeMiniGameId}
            childYearLevel={activeChild.yearLevel}
            childAvatar={activeChild.avatarId}
            bestScore={childSessions
              .filter((s) => s.mode === 'arcade' && s.gameId === activeMiniGameId)
              .reduce((m, s) => Math.max(m, s.score), 0)}
            gameTokens={activeChild.gameTokens}
            onSpendTokenForReplay={spendOneToken}
            onExit={() => setActiveMiniGameId(null)}
            onGoEarnTokens={(dest) => {
              soundFx.tap();
              setActiveMiniGameId(null);
              setActiveTab(dest);
            }}
            onComplete={handleCompleteMiniGame}
          />
        ) : activeTab === 'today' ? (
          <div className="max-w-3xl mx-auto space-y-6">
            {/* Quiet 1-Line Greeting, Active Learner Switcher, Stars & Tokens */}
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex flex-wrap items-center gap-3">
                <div className="flex items-center gap-2.5">
                  <StickCharacter
                    avatar={activeChild.avatarId}
                    mood="happy"
                    size={42}
                    className="shrink-0"
                  />
                  <div>
                    <h1 className="text-xl sm:text-2xl font-bold text-[#1E293B] leading-tight">
                      Hi, {activeChild.name}
                    </h1>
                    <p className="text-xs text-slate-500 font-mono tabular-nums">
                      Year {activeChild.yearLevel}
                    </p>
                  </div>
                </div>
                <ChildAccountMenu
                  childrenList={state.children}
                  activeChild={activeChild}
                  onSelectChild={(id) => handleSwitchActiveChild(id)}
                  onManageProfiles={handleOpenParentProfiles}
                  variant="home"
                  align="left"
                />
              </div>

              <div className="flex items-center gap-3 text-sm font-mono tabular-nums font-semibold text-slate-600">
                <span className="inline-flex items-center gap-1 text-[#B45309]">
                  <Coins className="w-4 h-4 text-[#D97706]" />
                  {activeChild.gameTokens} {activeChild.gameTokens === 1 ? 'token' : 'tokens'}
                </span>
                <span className="text-slate-300" aria-hidden="true">
                  ·
                </span>
                <span className="inline-flex items-center gap-1 text-[#B45309]">
                  <Star className="w-4 h-4 fill-[#F59E0B] text-[#F59E0B]" />
                  {activeChild.totalStars}
                </span>
                <span className="text-slate-300" aria-hidden="true">
                  ·
                </span>
                <span className="inline-flex items-center gap-1 text-slate-600">
                  <Check className="w-4 h-4 text-[#0D9488]" />
                  {completedPuzzleTotal} solved
                </span>
              </div>
            </div>

            {/* Single Dominant Focal Anchor: Next Up Card */}
            <section
              data-tour="next-up"
              className="sketch-card-ink rounded-3xl p-6 sm:p-8 space-y-5"
            >
              <div className="text-xs font-semibold text-[#0D9488] tracking-wide">Next Up</div>

              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-6">
                <div className="flex items-start gap-4 sm:gap-5">
                  <StickCharacter
                    avatar={recommendedPuzzle.hostAvatar}
                    mood="happy"
                    size={82}
                    className="shrink-0"
                  />
                  <div className="space-y-1.5">
                    <h2 className="text-2xl sm:text-3xl font-bold text-[#1E293B] tracking-tight">
                      {recommendedPuzzle.title}
                    </h2>
                    <p className="text-base sm:text-[17px] text-slate-600 leading-relaxed max-w-lg">
                      {recommendedPuzzle.shortHook}
                    </p>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={() => handleOpenPuzzle(recommendedPuzzle)}
                  className="tactile-btn shrink-0 min-h-[52px] px-7 py-3 rounded-2xl bg-[#0D9488] text-white font-semibold text-base hover:bg-[#0F766E] inline-flex items-center justify-center gap-2 shadow-sm"
                >
                  <span>Start</span>
                  <ArrowRight className="w-4 h-4" />
                </button>
              </div>
            </section>

            {/* Calm Practice Banner (Surfaces ONLY when missed questions wait) */}
            {openFixItCount > 0 && (
              <section className="rounded-2xl bg-[#FFFBEB] border border-[#FDE68A] px-5 py-4 flex flex-wrap items-center justify-between gap-4">
                <div className="flex items-center gap-3.5">
                  <StickCharacter
                    avatar="detective_doodle"
                    mood="thinking"
                    size={42}
                    className="shrink-0"
                  />
                  <div>
                    <div className="text-sm font-bold text-[#1E293B]">
                      Practice · {openFixItCount} tricky question
                      {openFixItCount === 1 ? '' : 's'} waiting
                    </div>
                    <p className="text-xs text-[#92400E] mt-0.5">
                      No timer — crack them for double stars.
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => handleNavClick('fixit')}
                  className="tactile-btn min-h-[44px] px-5 py-2 rounded-xl bg-white border border-[#F59E0B]/60 text-[#92400E] text-sm font-semibold hover:bg-[#FEF3C7]/60 inline-flex items-center gap-1.5"
                >
                  <span>Practise</span>
                  <ArrowRight className="w-4 h-4" />
                </button>
              </section>
            )}

            {/* Two Quiet Doors: Puzzles & Games */}
            <section data-tour="two-doors" className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <button
                type="button"
                onClick={() => handleNavClick('puzzles')}
                className="tactile-btn sketch-card rounded-2xl p-6 text-left hover:border-[#0D9488] group flex flex-col justify-between gap-4 min-h-[144px]"
              >
                <div className="flex items-start gap-4">
                  <div className="w-12 h-12 rounded-xl bg-[#F3F2EE] flex items-center justify-center shrink-0">
                    <StrandSketchIcon strand="number" size={30} />
                  </div>
                  <div className="space-y-1">
                    <h3 className="text-lg font-bold text-[#1E293B] group-hover:text-[#0D9488] transition-colors">
                      Puzzles
                    </h3>
                    <p className="text-sm text-slate-600">
                      {STEM_PUZZLES.length} hands-on boards · {completedPuzzleTotal} done
                    </p>
                  </div>
                </div>
                <span className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#0D9488]">
                  <span>Browse puzzles</span>
                  <ArrowRight className="w-4 h-4" />
                </span>
              </button>

              <button
                type="button"
                onClick={() => handleNavClick('minigames')}
                className="tactile-btn sketch-card rounded-2xl p-6 text-left hover:border-[#0D9488] group flex flex-col justify-between gap-4 min-h-[144px]"
              >
                <div className="flex items-start gap-4">
                  <div className="w-12 h-12 rounded-xl bg-[#F3F2EE] flex items-center justify-center shrink-0">
                    <StickCharacter avatar="stick_hopper" mood="happy" size={38} />
                  </div>
                  <div className="space-y-1">
                    <h3 className="text-lg font-bold text-[#1E293B] group-hover:text-[#0D9488] transition-colors">
                      Games
                    </h3>
                    <p className="text-sm text-slate-600">
                      {activeChild.arcadeEnabled
                        ? `6 playable Goofy Fish games · ${activeChild.gameTokens} token${activeChild.gameTokens === 1 ? '' : 's'} ready`
                        : 'Games are paused in Parents'}
                    </p>
                  </div>
                </div>
                <span className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#0D9488]">
                  <span>{activeChild.arcadeEnabled ? 'Enter arcade' : 'View games'}</span>
                  <ArrowRight className="w-4 h-4" />
                </span>
              </button>
            </section>
          </div>
        ) : activeTab === 'puzzles' ? (
          <div className="space-y-6">
            <div className="flex flex-wrap items-end justify-between gap-4">
              <div>
                <h1 className="text-2xl sm:text-3xl font-bold text-[#1E293B]">Puzzles</h1>
                <p className="text-sm text-slate-600 mt-1">
                  {completedPuzzleTotal} of {STEM_PUZZLES.length} solved — move coins, tiles, and
                  shapes to crack each board.
                </p>
              </div>
              <button
                type="button"
                onClick={() => {
                  soundFx.tap();
                  setTipsOpen(true);
                }}
                className="tactile-btn min-h-[44px] px-4 py-2 rounded-xl border border-slate-300 bg-white text-sm font-semibold text-slate-700 hover:border-[#0D9488] hover:text-[#0D9488] inline-flex items-center gap-2"
              >
                <BookOpen className="w-4 h-4" />
                <span>Puzzle Tips</span>
              </button>
            </div>

            {/* Clean Year, Topic, Search & Unsolved Filters */}
            <div className="space-y-3 py-1">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="flex flex-wrap items-center gap-1.5 text-xs">
                  {activeChild.difficultyLock === 'year-band-only' ? (
                    <span className="font-semibold text-[#0D9488] py-2">
                      {YEAR_BAND_META[activeChildBand].label} ({bandCounts[activeChildBand]})
                    </span>
                  ) : (
                    (
                      [
                        ['all', `All ${bandCounts.all}`],
                        ['y1_2', `Years 1–2 (${bandCounts.y1_2})`],
                        ['y3_4', `Years 3–4 (${bandCounts.y3_4})`],
                        ['y5_6', `Years 5–6 (${bandCounts.y5_6})`],
                      ] as [YearBand | 'all', string][]
                    ).map(([band, label]) => (
                      <button
                        key={band}
                        type="button"
                        onClick={() => {
                          soundFx.tap();
                          setBandFilter(band);
                        }}
                        className={`tactile-btn min-h-[40px] px-3.5 rounded-xl font-semibold transition-colors ${
                          effectiveBandFilter === band
                            ? 'bg-[#1E293B] text-white'
                            : 'bg-white border border-slate-200 text-slate-700 hover:border-slate-300'
                        }`}
                      >
                        {label}
                      </button>
                    ))
                  )}
                </div>

                <div className="flex flex-wrap items-center gap-1.5 text-xs">
                  {(
                    [
                      ['all', 'All Topics'],
                      ['number', STRAND_META.number.kidLabel],
                      ['logic', STRAND_META.logic.kidLabel],
                      ['money', STRAND_META.money.kidLabel],
                      ['shape', STRAND_META.shape.kidLabel],
                    ] as [MathStrand | 'all', string][]
                  ).map(([strand, label]) => (
                    <button
                      key={strand}
                      type="button"
                      onClick={() => {
                        soundFx.tap();
                        setStrandFilter(strand);
                      }}
                      className={`tactile-btn min-h-[40px] px-3.5 rounded-xl font-semibold transition-colors ${
                        strandFilter === strand
                          ? 'bg-[#0D9488] text-white'
                          : 'bg-white border border-slate-200 text-slate-700 hover:border-slate-300'
                      }`}
                    >
                      {label}
                    </button>
                  ))}
                </div>
              </div>

              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="relative flex-1 min-w-[220px] max-w-sm">
                  <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                  <input
                    type="search"
                    value={puzzleSearch}
                    onChange={(e) => setPuzzleSearch(e.target.value)}
                    placeholder="Search #number or puzzle name..."
                    aria-label="Search puzzles by number or name"
                    className="w-full min-h-[42px] pl-10 pr-9 rounded-xl border border-slate-200 bg-white text-sm text-slate-800 placeholder:text-slate-400 focus:outline-none focus:border-[#0D9488]"
                  />
                  {puzzleSearch && (
                    <button
                      type="button"
                      onClick={() => setPuzzleSearch('')}
                      aria-label="Clear puzzle search"
                      className="absolute right-2 top-1/2 -translate-y-1/2 p-1.5 text-slate-400 hover:text-slate-700"
                    >
                      <X className="w-3.5 h-3.5" />
                    </button>
                  )}
                </div>

                <div className="flex items-center gap-3">
                  <button
                    type="button"
                    onClick={() => {
                      soundFx.tap();
                      setUnsolvedOnly((v) => !v);
                    }}
                    className={`tactile-btn min-h-[40px] px-3.5 rounded-xl text-xs font-semibold border transition-colors ${
                      unsolvedOnly
                        ? 'bg-[#CCFBF1]/70 border-[#0D9488] text-[#0F766E]'
                        : 'bg-white border-slate-200 text-slate-700 hover:border-slate-300'
                    }`}
                  >
                    {unsolvedOnly ? 'Showing Unsolved Only' : 'Unsolved Only'}
                  </button>
                  <span className="text-xs font-mono tabular-nums text-slate-500">
                    {filteredPuzzles.length} shown
                  </span>
                </div>
              </div>
            </div>

            {/* Breathable Puzzle Cards Grid */}
            {filteredPuzzles.length === 0 ? (
              <div className="sketch-card rounded-2xl p-8 text-center space-y-3">
                <div className="flex justify-center">
                  <StickCharacter avatar="detective_doodle" mood="thinking" size={64} />
                </div>
                <p className="text-sm font-semibold text-slate-700">
                  No puzzles match those filters right now.
                </p>
                <button
                  type="button"
                  onClick={() => {
                    soundFx.tap();
                    setPuzzleSearch('');
                    setStrandFilter('all');
                    setUnsolvedOnly(false);
                    if (activeChild.difficultyLock !== 'year-band-only') {
                      setBandFilter('all');
                    }
                  }}
                  className="tactile-btn min-h-[40px] px-4 rounded-xl bg-[#0D9488] text-white text-xs font-semibold hover:bg-[#0F766E]"
                >
                  Show all puzzles
                </button>
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
                {filteredPuzzles.map((puzzle) => {
                  const prog = state.progress[`${activeChild.id}_${puzzle.id}`];
                  const isDone = prog?.status === 'completed';
                  const stars = prog?.stars ?? 0;
                  const foundCount = prog?.solvedWays.length ?? 0;

                  return (
                    <button
                      key={puzzle.id}
                      type="button"
                      onClick={() => handleOpenPuzzle(puzzle)}
                      className="tactile-btn sketch-card rounded-2xl p-5 text-left flex flex-col justify-between gap-4 hover:border-[#0D9488] group"
                    >
                      <div className="space-y-3">
                        <div className="flex items-center justify-between text-xs text-slate-500">
                          <span>
                            <span className="font-mono font-semibold text-slate-700">
                              #{puzzle.dfeeNumber}
                            </span>{' '}
                            · {puzzle.recommendedYears} · {STRAND_META[puzzle.strand].kidLabel}
                          </span>
                          {isDone && (
                            <span className="inline-flex items-center gap-1 font-semibold text-[#0D9488]">
                              <Check className="w-4 h-4" />
                            </span>
                          )}
                        </div>

                        <div className="flex items-start gap-3.5">
                          <PuzzleBoardThumbnail puzzle={puzzle} size={48} />
                          <div className="space-y-1">
                            <h2 className="text-base font-bold text-[#1E293B] group-hover:text-[#0D9488] transition-colors">
                              {puzzle.title}
                            </h2>
                            <p className="text-sm text-slate-600 leading-relaxed">
                              {puzzle.shortHook}
                            </p>
                          </div>
                        </div>
                      </div>

                      <div className="pt-3 border-t border-slate-100 flex items-center justify-between text-xs">
                        <span className="font-mono tabular-nums text-slate-500">
                          {isDone
                            ? 'Solved'
                            : foundCount > 0
                              ? `${foundCount} of ${puzzle.targetWaysCount} found`
                              : 'Open →'}
                        </span>
                        <span className="inline-flex items-center gap-0.5">
                          {[1, 2, 3].map((n) => (
                            <Star
                              key={n}
                              className={`w-4 h-4 ${
                                n <= stars
                                  ? 'fill-[#F59E0B] text-[#F59E0B]'
                                  : 'text-slate-200'
                              }`}
                            />
                          ))}
                        </span>
                      </div>
                    </button>
                  );
                })}
              </div>
            )}
          </div>
        ) : activeTab === 'minigames' ? (
          <div className="space-y-6">
            {/* Arcade Header & Token Wallet */}
            <div className="flex flex-wrap items-end justify-between gap-4">
              <div>
                <h1 className="text-2xl sm:text-3xl font-bold text-[#1E293B]">
                  Goofy Fish Arcade
                </h1>
                <p className="text-sm text-slate-600 mt-1">
                  Six real one-input stick-figure games earned by solving maths puzzles and practice rounds.
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-3 text-sm">
                <div className="inline-flex items-center gap-2 font-mono tabular-nums font-bold text-[#B45309]">
                  <Coins className="w-4 h-4 text-[#D97706]" />
                  <span>
                    {activeChild.gameTokens}{' '}
                    {activeChild.gameTokens === 1 ? 'Token' : 'Tokens'}
                  </span>
                </div>
                <span className="text-slate-300" aria-hidden="true">
                  ·
                </span>
                <button
                  type="button"
                  onClick={() => handleNavClick('fixit')}
                  className="min-h-[40px] px-3.5 rounded-xl border border-slate-300 bg-white text-xs font-semibold text-[#1E293B] hover:border-[#0D9488] hover:text-[#0D9488] inline-flex items-center gap-1.5"
                >
                  <span>Earn Tokens</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>

            {/* Zero-Tokens Friendly Guide */}
            {activeChild.arcadeEnabled && activeChild.gameTokens < 1 && (
              <div className="rounded-2xl bg-[#FFFBEB] border border-[#FDE68A] px-5 py-4 flex flex-wrap items-center justify-between gap-4">
                <div className="flex items-center gap-3.5">
                  <StickCharacter avatar="goofy_fish" mood="happy" size={44} className="shrink-0" />
                  <div className="space-y-0.5">
                    <div className="text-sm font-bold text-[#92400E]">
                      Your token jar is empty — earn more by cracking maths!
                    </div>
                    <p className="text-xs text-slate-600">
                      Solve any Puzzle board for +2 Tokens, or complete a 5-question Practice Warm-Up for +1 Token.
                    </p>
                  </div>
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={() => handleNavClick('puzzles')}
                    className="tactile-btn min-h-[42px] px-4 rounded-xl bg-[#0D9488] text-white text-xs font-semibold hover:bg-[#0F766E]"
                  >
                    Solve a Puzzle (+2)
                  </button>
                  <button
                    type="button"
                    onClick={() => handleNavClick('fixit')}
                    className="tactile-btn min-h-[42px] px-4 rounded-xl bg-white border border-[#F59E0B]/60 text-[#92400E] text-xs font-semibold hover:bg-[#FEF3C7]/60"
                  >
                    Quick Practice (+1)
                  </button>
                </div>
              </div>
            )}

            {openFixItCount > 0 && activeChild.gameTokens >= 1 && (
              <div className="rounded-2xl bg-[#FFFBEB] border border-[#FDE68A] px-5 py-3.5 flex flex-wrap items-center justify-between gap-3">
                <span className="text-sm font-medium text-[#92400E]">
                  {openFixItCount} tricky question{openFixItCount === 1 ? '' : 's'} waiting in
                  Practice — each one solved earns +1 Game Token &amp; 2× stars.
                </span>
                <button
                  type="button"
                  onClick={() => handleNavClick('fixit')}
                  className="tactile-btn min-h-[40px] px-4 rounded-xl bg-white border border-[#F59E0B]/60 text-[#92400E] text-xs font-semibold hover:bg-[#FEF3C7]/60 inline-flex items-center gap-1"
                >
                  <span>Go to Practice</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </button>
              </div>
            )}

            {!activeChild.arcadeEnabled ? (
              <div className="sketch-card rounded-2xl p-8 text-center space-y-3 max-w-lg mx-auto">
                <div className="flex justify-center">
                  <StickCharacter avatar="stick_hopper" mood="idle" size={72} />
                </div>
                <h2 className="text-lg font-bold text-[#1E293B]">Games are taking a break</h2>
                <p className="text-sm text-slate-600">
                  A grown-up can switch the arcade back on anytime inside Parents.
                </p>
                <button
                  type="button"
                  onClick={() => handleNavClick('puzzles')}
                  className="tactile-btn min-h-[46px] px-5 rounded-xl bg-[#0D9488] text-white text-sm font-semibold hover:bg-[#0F766E] inline-flex items-center gap-2"
                >
                  <span>Browse Puzzles</span>
                  <ArrowRight className="w-4 h-4" />
                </button>
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
                {GOOFY_MINI_GAMES.map((game) => {
                  const gameSessions = childSessions.filter(
                    (s) => s.mode === 'arcade' && s.gameId === game.id,
                  );
                  const bestScore = gameSessions.reduce((m, s) => Math.max(m, s.score), 0);
                  const hasTokens = activeChild.gameTokens >= 1;

                  return (
                    <div
                      key={game.id}
                      className="sketch-card rounded-2xl p-5 flex flex-col justify-between gap-4 hover:border-[#0D9488] transition-colors"
                    >
                      <div className="space-y-3.5">
                        <ArcadeGameThumbnail gameId={game.id} />

                        <div className="flex items-center justify-between gap-2 text-xs text-slate-500">
                          <span className="font-medium">{game.controlShort}</span>
                          {gameSessions.length > 0 ? (
                            <span className="font-mono tabular-nums font-semibold text-[#1E293B] inline-flex items-center gap-1">
                              <Trophy className="w-3.5 h-3.5 text-[#D97706]" />
                              Best {bestScore} {game.scoreUnit}
                            </span>
                          ) : (
                            <span className="font-mono text-slate-400">New</span>
                          )}
                        </div>

                        <div className="space-y-1">
                          <h2 className="text-lg font-bold text-[#1E293B]">{game.title}</h2>
                          <p className="text-sm text-slate-600 leading-relaxed">{game.tagline}</p>
                        </div>
                      </div>

                      <button
                        type="button"
                        onClick={() =>
                          hasTokens
                            ? handleLaunchMiniGame(game.id)
                            : handleNavClick('puzzles')
                        }
                        className={`tactile-btn w-full min-h-[46px] inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl text-sm font-semibold transition-colors ${
                          hasTokens
                            ? 'bg-[#0D9488] text-white hover:bg-[#0F766E]'
                            : 'bg-[#F3F2EE] text-slate-700 border border-slate-200 hover:border-[#0D9488]'
                        }`}
                      >
                        {hasTokens ? (
                          <>
                            <span>Play · 1 Token</span>
                            <ArrowRight className="w-4 h-4" />
                          </>
                        ) : (
                          <>
                            <span>Earn 1 Token to Play</span>
                            <ArrowRight className="w-4 h-4" />
                          </>
                        )}
                      </button>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        ) : activeTab === 'fixit' ? (
          <FixItDeck
            items={childFixIts}
            childAvatar={activeChild.avatarId}
            childYearLevel={activeChild.yearLevel}
            gameTokens={activeChild.gameTokens}
            onResolveFixIt={handleResolveFixIt}
            onCompleteWarmUp={handleCompletePracticeWarmUp}
            onOpenMiniGames={() => handleNavClick('minigames')}
          />
        ) : activeTab === 'guide' ? (
          <StrategyGuide onLaunchPuzzle={handleOpenPuzzle} />
        ) : (
          <ParentSpace
            family={state.family}
            childrenList={state.children}
            activeChildId={activeChild.id}
            initialTab={parentInitialTab}
            progressMap={state.progress}
            fixits={state.fixits}
            sessions={state.sessions}
            isCloudSynced={Boolean(user)}
            onSelectChild={(id) => handleSwitchActiveChild(id, true)}
            onCreateChild={handleCreateChild}
            onUpdateChildControls={handleUpdateChildControls}
            onGiftTokens={handleGiftTokens}
            onDeleteChild={handleDeleteChild}
            onUpdatePin={handleUpdatePin}
            onToggleSound={handleToggleSound}
            onLaunchPuzzleForChild={(childId, puzzle) => {
              setActiveChildId(childId);
              setActiveTab('puzzles');
              setActivePuzzle(puzzle);
            }}
            onSignInGoogle={handleSignInGoogle}
            onSignOut={handleSignOut}
            onExitParent={() => setActiveTab('today')}
          />
        )}
      </main>

      {/* Quiet Footer Utilities (Sound & On-Demand Quick Tour) */}
      {!isInFocusMode && activeTab !== 'parent' && (
        <footer className="border-t border-slate-200/70 py-4">
          <div className="max-w-5xl mx-auto px-4 sm:px-6 flex items-center justify-center gap-6 text-xs font-medium text-slate-500">
            <button
              type="button"
              onClick={() => handleToggleSound(!state.family.soundEnabled)}
              className="min-h-[40px] px-2.5 rounded-lg inline-flex items-center gap-1.5 hover:text-[#1E293B] transition-colors"
            >
              {state.family.soundEnabled ? (
                <Volume2 className="w-4 h-4" />
              ) : (
                <VolumeX className="w-4 h-4" />
              )}
              <span>{state.family.soundEnabled ? 'Sound On' : 'Sound Off'}</span>
            </button>

            <span className="text-slate-300" aria-hidden="true">
              ·
            </span>

            <button
              type="button"
              onClick={() => {
                soundFx.tap();
                setActivePuzzle(null);
                setActiveMiniGameId(null);
                setActiveTab('today');
                setTourOpen(true);
              }}
              className="min-h-[40px] px-2.5 rounded-lg inline-flex items-center gap-1.5 hover:text-[#1E293B] transition-colors"
            >
              <HelpCircle className="w-4 h-4" />
              <span>Quick Tour</span>
            </button>

            <span className="text-slate-300" aria-hidden="true">
              ·
            </span>

            <button
              type="button"
              onClick={() => {
                soundFx.tap();
                setTipsOpen(false);
                setTourOpen(false);
                setShowLanding(true);
                window.scrollTo({ top: 0, behavior: 'auto' });
              }}
              className="min-h-[40px] px-2.5 rounded-lg inline-flex items-center gap-1.5 hover:text-[#1E293B] transition-colors"
            >
              <Info className="w-4 h-4" />
              <span>About</span>
            </button>
          </div>
        </footer>
      )}

      {/* Calm Puzzle Tips Modal */}
      {tipsOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Puzzle-Solving Tips"
          className="fixed inset-0 z-40 bg-slate-900/40 backdrop-blur-[2px] flex items-center justify-center p-4 sm:p-6"
          onClick={() => setTipsOpen(false)}
        >
          <div
            className="bg-[#FAF9F6] border border-slate-200 rounded-3xl max-w-4xl w-full max-h-[85vh] overflow-y-auto p-6 sm:p-8 shadow-xl relative"
            onClick={(e) => e.stopPropagation()}
          >
            <button
              type="button"
              onClick={() => setTipsOpen(false)}
              aria-label="Close Puzzle Tips"
              className="tactile-btn absolute top-5 right-5 min-h-[44px] min-w-[44px] rounded-xl border border-slate-200 bg-white text-slate-600 hover:text-[#1E293B] inline-flex items-center justify-center"
            >
              <X className="w-5 h-5" />
            </button>
            <StrategyGuide onLaunchPuzzle={handleOpenPuzzle} />
          </div>
        </div>
      )}

      {/* On-Demand Quick Tour (Driver.js) */}
      <GettingStartedTour
        open={tourOpen && authReady && !cloudLoading && !isInFocusMode && activeTab === 'today'}
        childName={activeChild.name}
        childAvatar={activeChild.avatarId}
        onClose={() => setTourOpen(false)}
      />
    </div>
  );
}
