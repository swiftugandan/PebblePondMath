import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  limit,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
} from 'firebase/firestore';
import { db, handleFirestoreError, OperationType } from './firebase';
import type {
  ActivitySession,
  AvatarId,
  ChildProfile,
  FamilySettings,
  FixItItem,
  PuzzleProgress,
  StrategyId,
} from '../types';

const VALID_STRATEGY_IDS: StrategyId[] = ['systematic', 'trial', 'patterns', 'clues', 'visualise'];
const LOCAL_STORAGE_KEY = 'pebblepond_maths_local_v1';

export interface FamilyState {
  family: FamilySettings;
  children: ChildProfile[];
  progress: Record<string, PuzzleProgress>; // keyed by `${childId}_${puzzleId}`
  fixits: FixItItem[];
  sessions: ActivitySession[];
}

export function getTodayKey(): string {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function makeSafeId(prefix: string): string {
  const rand = Math.random().toString(36).slice(2, 10);
  const ts = Date.now().toString(36);
  return `${prefix}_${ts}_${rand}`.replace(/[^a-zA-Z0-9_-]/g, '');
}

export function clampInt(val: number, min: number, max: number): number {
  const n = Math.round(Number.isFinite(val) ? val : min);
  return Math.max(min, Math.min(max, n));
}

export function sanitizeStr(val: string, maxLen: number, fallback = 'Item'): string {
  const trimmed = val.trim().slice(0, maxLen);
  return trimmed.length > 0 ? trimmed : fallback;
}

export function defaultLocalState(): FamilyState {
  const today = getTodayKey();
  const defaultChild: ChildProfile = {
    id: 'child_starter_1',
    ownerId: 'local_guest',
    name: 'Milo',
    avatarId: 'goofy_fish',
    yearLevel: 3,
    dailyPuzzleTarget: 2,
    dailySprintTarget: 1,
    difficultyLock: 'unlocked',
    sprintTimer: '60s',
    arcadeEnabled: true,
    gameTokens: 2,
    totalStars: 0,
    currentStreak: 1,
    lastActiveDate: today,
  };
  return {
    family: {
      ownerId: 'local_guest',
      parentName: 'Family Preview',
      parentPin: '1234',
      pinClaimed: false,
      soundEnabled: true,
    },
    children: [defaultChild],
    progress: {},
    fixits: [],
    sessions: [],
  };
}

export function loadLocalState(): FamilyState {
  try {
    const raw = localStorage.getItem(LOCAL_STORAGE_KEY);
    if (!raw) return defaultLocalState();
    const parsed = JSON.parse(raw) as FamilyState;
    if (!parsed?.family || !Array.isArray(parsed.children) || parsed.children.length === 0) {
      return defaultLocalState();
    }
    return parsed;
  } catch {
    return defaultLocalState();
  }
}

export function saveLocalState(state: FamilyState): void {
  try {
    localStorage.setItem(LOCAL_STORAGE_KEY, JSON.stringify(state));
  } catch {
    // Ignore storage quota errors in preview mode
  }
}

export async function loadOrCreateCloudFamily(
  uid: string,
  displayName: string | null,
): Promise<FamilyState> {
  const familyPath = `families/${uid}`;
  const familyRef = doc(db, 'families', uid);
  let family: FamilySettings;

  try {
    const snap = await getDoc(familyRef);
    if (snap.exists()) {
      const d = snap.data();
      family = {
        ownerId: uid,
        parentName: String(d.parentName || displayName || 'Parent'),
        parentPin: String(d.parentPin || '1234'),
        pinClaimed: Boolean(d.pinClaimed),
        soundEnabled: d.soundEnabled !== false,
      };
    } else {
      family = {
        ownerId: uid,
        parentName: sanitizeStr(displayName || 'Parent', 80, 'Parent'),
        parentPin: '1234',
        pinClaimed: false,
        soundEnabled: true,
      };
      await setDoc(familyRef, {
        ...family,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, familyPath);
  }

  // Load children
  const childrenPath = `families/${uid}/children`;
  let children: ChildProfile[] = [];
  try {
    const q = query(
      collection(db, 'families', uid, 'children'),
      where('ownerId', '==', uid),
      limit(20),
    );
    const snap = await getDocs(q);
    children = snap.docs.map((docSnap) => {
      const d = docSnap.data();
      return {
        id: docSnap.id,
        ownerId: uid,
        name: String(d.name || 'Explorer'),
        avatarId: (d.avatarId as AvatarId) || 'goofy_fish',
        yearLevel: clampInt(Number(d.yearLevel ?? 3), 1, 6),
        dailyPuzzleTarget: clampInt(Number(d.dailyPuzzleTarget ?? 2), 1, 10),
        dailySprintTarget: clampInt(Number(d.dailySprintTarget ?? 1), 1, 10),
        difficultyLock: d.difficultyLock === 'year-band-only' ? 'year-band-only' : 'unlocked',
        sprintTimer: ['untimed', '90s', '60s', '45s'].includes(d.sprintTimer)
          ? d.sprintTimer
          : '60s',
        arcadeEnabled: d.arcadeEnabled !== false,
        gameTokens: clampInt(Number(d.gameTokens ?? 2), 0, 9999),
        totalStars: clampInt(Number(d.totalStars ?? 0), 0, 99999),
        currentStreak: clampInt(Number(d.currentStreak ?? 0), 0, 3650),
        lastActiveDate: String(d.lastActiveDate || getTodayKey()),
      };
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, childrenPath);
  }

  if (children.length === 0) {
    const starter: ChildProfile = {
      id: makeSafeId('child'),
      ownerId: uid,
      name: 'Milo',
      avatarId: 'goofy_fish',
      yearLevel: 3,
      dailyPuzzleTarget: 2,
      dailySprintTarget: 1,
      difficultyLock: 'unlocked',
      sprintTimer: '60s',
      arcadeEnabled: true,
      gameTokens: 2,
      totalStars: 0,
      currentStreak: 1,
      lastActiveDate: getTodayKey(),
    };
    await createCloudChild(uid, starter);
    children = [starter];
  }

  // Load progress
  const progressPath = `families/${uid}/progress`;
  const progress: Record<string, PuzzleProgress> = {};
  try {
    const q = query(
      collection(db, 'families', uid, 'progress'),
      where('ownerId', '==', uid),
      limit(200),
    );
    const snap = await getDocs(q);
    snap.docs.forEach((docSnap) => {
      const d = docSnap.data();
      const rawStrat = typeof d.reflectionStrategy === 'string' ? d.reflectionStrategy : undefined;
      const reflectionStrategy =
        rawStrat && VALID_STRATEGY_IDS.includes(rawStrat as StrategyId)
          ? (rawStrat as StrategyId)
          : undefined;
      progress[docSnap.id] = {
        id: docSnap.id,
        ownerId: uid,
        childId: String(d.childId),
        puzzleId: String(d.puzzleId),
        status: d.status === 'completed' ? 'completed' : 'in_progress',
        stars: clampInt(Number(d.stars ?? 0), 0, 3),
        hintsUsed: clampInt(Number(d.hintsUsed ?? 0), 0, 3),
        solvedWays: Array.isArray(d.solvedWays)
          ? d.solvedWays.slice(0, 20).map((s) => String(s).slice(0, 80))
          : [],
        extensionSolved: Boolean(d.extensionSolved),
        ...(reflectionStrategy ? { reflectionStrategy } : {}),
      };
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, progressPath);
  }

  // Load fixits
  const fixitsPath = `families/${uid}/fixits`;
  let fixits: FixItItem[] = [];
  try {
    const q = query(
      collection(db, 'families', uid, 'fixits'),
      where('ownerId', '==', uid),
      limit(100),
    );
    const snap = await getDocs(q);
    fixits = snap.docs.map((docSnap) => {
      const d = docSnap.data();
      return {
        id: docSnap.id,
        ownerId: uid,
        childId: String(d.childId),
        strand: d.strand,
        prompt: String(d.prompt),
        answer: String(d.answer),
        explanation: String(d.explanation),
        yearLevel: clampInt(Number(d.yearLevel ?? 3), 1, 6),
        resolved: Boolean(d.resolved),
        attempts: clampInt(Number(d.attempts ?? 1), 1, 100),
      };
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, fixitsPath);
  }

  // Load sessions
  const sessionsPath = `families/${uid}/sessions`;
  let sessions: ActivitySession[] = [];
  try {
    const q = query(
      collection(db, 'families', uid, 'sessions'),
      where('ownerId', '==', uid),
      limit(150),
    );
    const snap = await getDocs(q);
    sessions = snap.docs.map((docSnap) => {
      const d = docSnap.data();
      return {
        id: docSnap.id,
        ownerId: uid,
        childId: String(d.childId),
        mode: d.mode,
        gameId: String(d.gameId),
        strand: d.strand,
        yearBand: d.yearBand,
        score: clampInt(Number(d.score ?? 0), 0, 500),
        totalQuestions: clampInt(Number(d.totalQuestions ?? 1), 1, 500),
        bestStreak: clampInt(Number(d.bestStreak ?? 0), 0, 500),
        starsEarned: clampInt(Number(d.starsEarned ?? 0), 0, 10),
        durationSec: clampInt(Number(d.durationSec ?? 0), 0, 7200),
        dateKey: String(d.dateKey || getTodayKey()),
      };
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, sessionsPath);
  }

  return { family, children, progress, fixits, sessions };
}

export async function updateCloudFamilyPin(uid: string, pin: string): Promise<void> {
  const path = `families/${uid}`;
  if (!/^[0-9]{4}$/.test(pin)) return;
  try {
    await updateDoc(doc(db, 'families', uid), {
      parentPin: pin,
      pinClaimed: true,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function updateCloudFamilySound(uid: string, soundEnabled: boolean): Promise<void> {
  const path = `families/${uid}`;
  try {
    await updateDoc(doc(db, 'families', uid), {
      soundEnabled,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function createCloudChild(uid: string, child: ChildProfile): Promise<void> {
  const path = `families/${uid}/children/${child.id}`;
  try {
    await setDoc(doc(db, 'families', uid, 'children', child.id), {
      ownerId: uid,
      name: sanitizeStr(child.name, 40, 'Explorer'),
      avatarId: child.avatarId,
      yearLevel: clampInt(child.yearLevel, 1, 6),
      dailyPuzzleTarget: clampInt(child.dailyPuzzleTarget, 1, 10),
      dailySprintTarget: clampInt(child.dailySprintTarget, 1, 10),
      difficultyLock: child.difficultyLock,
      sprintTimer: child.sprintTimer,
      arcadeEnabled: Boolean(child.arcadeEnabled),
      gameTokens: clampInt(child.gameTokens, 0, 9999),
      totalStars: clampInt(child.totalStars, 0, 99999),
      currentStreak: clampInt(child.currentStreak, 0, 3650),
      lastActiveDate: child.lastActiveDate,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function updateCloudChildControls(
  uid: string,
  child: ChildProfile,
): Promise<void> {
  const path = `families/${uid}/children/${child.id}`;
  try {
    await updateDoc(doc(db, 'families', uid, 'children', child.id), {
      name: sanitizeStr(child.name, 40, 'Explorer'),
      avatarId: child.avatarId,
      yearLevel: clampInt(child.yearLevel, 1, 6),
      dailyPuzzleTarget: clampInt(child.dailyPuzzleTarget, 1, 10),
      dailySprintTarget: clampInt(child.dailySprintTarget, 1, 10),
      difficultyLock: child.difficultyLock,
      sprintTimer: child.sprintTimer,
      arcadeEnabled: Boolean(child.arcadeEnabled),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function updateCloudChildRewards(
  uid: string,
  childId: string,
  rewards: {
    gameTokens: number;
    totalStars: number;
    currentStreak: number;
    lastActiveDate: string;
  },
): Promise<void> {
  const path = `families/${uid}/children/${childId}`;
  try {
    await updateDoc(doc(db, 'families', uid, 'children', childId), {
      gameTokens: clampInt(rewards.gameTokens, 0, 9999),
      totalStars: clampInt(rewards.totalStars, 0, 99999),
      currentStreak: clampInt(rewards.currentStreak, 0, 3650),
      lastActiveDate: rewards.lastActiveDate,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function updateCloudChildTokens(
  uid: string,
  childId: string,
  gameTokens: number,
): Promise<void> {
  const path = `families/${uid}/children/${childId}`;
  try {
    await updateDoc(doc(db, 'families', uid, 'children', childId), {
      gameTokens: clampInt(gameTokens, 0, 9999),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function deleteCloudChild(uid: string, childId: string): Promise<void> {
  const path = `families/${uid}/children/${childId}`;
  try {
    await deleteDoc(doc(db, 'families', uid, 'children', childId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function upsertCloudProgress(
  uid: string,
  item: PuzzleProgress,
  isExisting: boolean,
): Promise<void> {
  const path = `families/${uid}/progress/${item.id}`;
  const ref = doc(db, 'families', uid, 'progress', item.id);
  const safeWays = item.solvedWays.slice(0, 20).map((s) => String(s).slice(0, 80));
  const safeStrat =
    item.reflectionStrategy && VALID_STRATEGY_IDS.includes(item.reflectionStrategy)
      ? item.reflectionStrategy
      : undefined;
  try {
    if (isExisting) {
      await updateDoc(ref, {
        status: item.status,
        stars: clampInt(item.stars, 0, 3),
        hintsUsed: clampInt(item.hintsUsed, 0, 3),
        solvedWays: safeWays,
        extensionSolved: Boolean(item.extensionSolved),
        ...(safeStrat ? { reflectionStrategy: safeStrat } : {}),
        updatedAt: serverTimestamp(),
      });
    } else {
      await setDoc(ref, {
        ownerId: uid,
        childId: item.childId,
        puzzleId: item.puzzleId,
        status: item.status,
        stars: clampInt(item.stars, 0, 3),
        hintsUsed: clampInt(item.hintsUsed, 0, 3),
        solvedWays: safeWays,
        extensionSolved: Boolean(item.extensionSolved),
        ...(safeStrat ? { reflectionStrategy: safeStrat } : {}),
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }
  } catch (error) {
    handleFirestoreError(error, isExisting ? OperationType.UPDATE : OperationType.CREATE, path);
  }
}

export async function createCloudFixIt(uid: string, item: FixItItem): Promise<void> {
  const path = `families/${uid}/fixits/${item.id}`;
  try {
    await setDoc(doc(db, 'families', uid, 'fixits', item.id), {
      ownerId: uid,
      childId: item.childId,
      strand: item.strand,
      prompt: sanitizeStr(item.prompt, 240, 'Math question'),
      answer: sanitizeStr(item.answer, 40, '0'),
      explanation: sanitizeStr(item.explanation, 320, 'Check carefully and try again.'),
      yearLevel: clampInt(item.yearLevel, 1, 6),
      resolved: false,
      attempts: clampInt(item.attempts, 1, 100),
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function updateCloudFixIt(
  uid: string,
  fixItId: string,
  resolved: boolean,
  attempts: number,
): Promise<void> {
  const path = `families/${uid}/fixits/${fixItId}`;
  try {
    await updateDoc(doc(db, 'families', uid, 'fixits', fixItId), {
      resolved,
      attempts: clampInt(attempts, 1, 100),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function createCloudSession(uid: string, session: ActivitySession): Promise<void> {
  const path = `families/${uid}/sessions/${session.id}`;
  try {
    await setDoc(doc(db, 'families', uid, 'sessions', session.id), {
      ownerId: uid,
      childId: session.childId,
      mode: session.mode,
      gameId: session.gameId.replace(/[^a-zA-Z0-9_-]/g, '').slice(0, 64),
      strand: session.strand,
      yearBand: session.yearBand,
      score: clampInt(session.score, 0, 500),
      totalQuestions: clampInt(session.totalQuestions, 1, 500),
      bestStreak: clampInt(session.bestStreak, 0, 500),
      starsEarned: clampInt(session.starsEarned, 0, 10),
      durationSec: clampInt(session.durationSec, 0, 7200),
      dateKey: session.dateKey,
      createdAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}
