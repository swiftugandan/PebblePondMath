export type MathStrand = 'number' | 'logic' | 'money' | 'shape';
export type YearBand = 'y1_2' | 'y3_4' | 'y5_6';
export type AvatarId =
  | 'goofy_fish'
  | 'stick_hopper'
  | 'detective_doodle'
  | 'space_tripod'
  | 'noodle_runner'
  | 'roller_sprout';
export type SprintTimerMode = 'untimed' | '90s' | '60s' | '45s';
export type DifficultyLock = 'unlocked' | 'year-band-only';
export type StickMood = 'idle' | 'thinking' | 'happy' | 'hop' | 'oops' | 'celebrate';
export type MiniGameId =
  | 'stepping_stones'
  | 'hop_across'
  | 'keep_rolling'
  | 'keep_it_up'
  | 'paper_glider'
  | 'chop_stack';
export type AppTab = 'today' | 'puzzles' | 'minigames' | 'fixit' | 'guide' | 'parent';

export interface FamilySettings {
  ownerId: string;
  parentName: string;
  parentPin: string;
  pinClaimed: boolean;
  soundEnabled: boolean;
}

export interface ChildProfile {
  id: string;
  ownerId: string;
  name: string;
  avatarId: AvatarId;
  yearLevel: number; // 1..6
  dailyPuzzleTarget: number; // 1..10
  dailySprintTarget: number; // 1..10
  difficultyLock: DifficultyLock;
  sprintTimer: SprintTimerMode;
  arcadeEnabled: boolean;
  gameTokens: number;
  totalStars: number;
  currentStreak: number;
  lastActiveDate: string; // YYYY-MM-DD
}

export type StrategyId = 'systematic' | 'trial' | 'patterns' | 'clues' | 'visualise';

export interface PuzzleProgress {
  id: string; // `${childId}_${puzzleId}`
  ownerId: string;
  childId: string;
  puzzleId: string;
  status: 'in_progress' | 'completed';
  stars: number;
  hintsUsed: number;
  solvedWays: string[];
  extensionSolved: boolean;
  reflectionStrategy?: StrategyId;
}

export interface FixItItem {
  id: string;
  ownerId: string;
  childId: string;
  strand: MathStrand;
  prompt: string;
  answer: string;
  explanation: string;
  yearLevel: number;
  resolved: boolean;
  attempts: number;
}

export interface ActivitySession {
  id: string;
  ownerId: string;
  childId: string;
  mode: 'puzzle' | 'sprint' | 'arcade' | 'fixit';
  gameId: string;
  strand: MathStrand;
  yearBand: YearBand;
  score: number;
  totalQuestions: number;
  bestStreak: number;
  starsEarned: number;
  durationSec: number;
  dateKey: string;
}

export type ManipulativeType =
  | 'pin_card_combo'
  | 'coin_shop'
  | 'coin_rail'
  | 'symmetry_line'
  | 'crew_builder'
  | 'spatial_sum'
  | 'partition_scale'
  | 'remainder_detective'
  | 'grid_lab'
  | 'tile_graph'
  | 'logic_sim'
  | 'balance_bars'
  | 'math_workbench';

export interface WhatIfCheck {
  type: 'choice' | 'number';
  options?: string[];
  acceptedAnswers: string[];
  placeholder?: string;
  nudge: string;
}

export interface StemPuzzle {
  id: string;
  dfeeNumber: number;
  title: string;
  yearBand: YearBand;
  recommendedYears: string;
  strand: MathStrand;
  strategy: string;
  hostAvatar: AvatarId;
  manipulative: ManipulativeType;
  shortHook: string;
  storyPrompt: string;
  goalSummary: string;
  targetWaysCount: number;
  /** [Non-spoiler nudge 1, Non-spoiler nudge 2, One worked example (never all answers)] */
  hints: [string, string, string];
  bigIdea: string;
  parentTalkPrompt: string;
  teachingObjectives: string[];
  officialSolution: string;
  whatIfPrompt: string;
  whatIfAnswer: string;
  whatIfCheck: WhatIfCheck;
  config: Record<string, unknown>;
}

export interface CatalogIndexEntry {
  number: number;
  title: string;
  yearBand: YearBand;
  strand: MathStrand;
  interactivePuzzleId?: string;
  offlinePrompt: string;
  quickAnswer: string;
}

export interface SprintQuestion {
  id: string;
  strand: MathStrand;
  prompt: string;
  shortRule: string;
  options: string[];
  correctAnswer: string;
  nudge: string;
  explanation: string;
  yearLevel: number;
}
