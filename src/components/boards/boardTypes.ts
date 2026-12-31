import type { StemPuzzle, StickMood } from '../../types';

export interface BoardEngineProps {
  puzzle: StemPuzzle;
  solvedWays: string[];
  resetSignal: number;
  onMarkMove: () => void;
  onDiscovery: (wayKey: string, successText: string) => void;
  onNudge: (text: string, mood?: StickMood) => void;
}
