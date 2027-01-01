import React, { useEffect, useState } from 'react';
import { ArrowDown, ArrowLeft, ArrowRight, ArrowUp, Check, RotateCcw } from 'lucide-react';
import { soundFx } from '../../lib/doodleSoundFx';
import type { BoardEngineProps } from './boardTypes';
import { SpottedDieSvg, TactileDialStepper } from './SketchProps';

// ---------- Helper: All Square (#77) exact square detector (upright + tilted!) ----------
function findFirstSquare(cells: Set<string>, size: number): string[] | null {
  const pts: [number, number][] = [];
  cells.forEach((k) => {
    const [r, c] = k.split(',').map(Number);
    pts.push([r, c]);
  });
  for (let i = 0; i < pts.length; i++) {
    for (let j = i + 1; j < pts.length; j++) {
      const [r1, c1] = pts[i];
      const [r2, c2] = pts[j];
      const dr = r2 - r1;
      const dc = c2 - c1;
      // Rotate vector (dr, dc) 90° clockwise -> (-dc, dr)
      const r3 = r2 - dc;
      const c3 = c2 + dr;
      const r4 = r1 - dc;
      const c4 = c1 + dr;
      if (
        r3 >= 0 &&
        r3 < size &&
        c3 >= 0 &&
        c3 < size &&
        r4 >= 0 &&
        r4 < size &&
        c4 >= 0 &&
        c4 < size &&
        cells.has(`${r3},${c3}`) &&
        cells.has(`${r4},${c4}`)
      ) {
        return [`${r1},${c1}`, `${r2},${c2}`, `${r3},${c3}`, `${r4},${c4}`];
      }
    }
  }
  return null;
}

// ---------- Helper: Half and Half (#59) connectedness + congruence ----------
function isConnected(cells: Set<string>, size: number): boolean {
  if (cells.size === 0) return false;
  const start = cells.values().next().value as string;
  const visited = new Set<string>([start]);
  const queue = [start];
  while (queue.length > 0) {
    const cur = queue.shift()!;
    const [r, c] = cur.split(',').map(Number);
    for (const [nr, nc] of [
      [r - 1, c],
      [r + 1, c],
      [r, c - 1],
      [r, c + 1],
    ]) {
      const k = `${nr},${nc}`;
      if (nr >= 0 && nr < size && nc >= 0 && nc < size && cells.has(k) && !visited.has(k)) {
        visited.add(k);
        queue.push(k);
      }
    }
  }
  return visited.size === cells.size;
}

function canonicalShapeKey(cells: Set<string>): string {
  const pts = Array.from(cells).map((k) => k.split(',').map(Number) as [number, number]);
  const variants: string[] = [];
  const transforms: ((r: number, c: number) => [number, number])[] = [
    (r, c) => [r, c],
    (r, c) => [c, -r],
    (r, c) => [-r, -c],
    (r, c) => [-c, r],
    (r, c) => [r, -c],
    (r, c) => [-r, c],
    (r, c) => [c, r],
    (r, c) => [-c, -r],
  ];
  for (const tf of transforms) {
    const mapped = pts.map(([r, c]) => tf(r, c));
    const minR = Math.min(...mapped.map((p) => p[0]));
    const minC = Math.min(...mapped.map((p) => p[1]));
    const norm = mapped
      .map(([r, c]) => `${r - minR},${c - minC}`)
      .sort()
      .join(';');
    variants.push(norm);
  }
  variants.sort();
  return variants[0];
}

// ---------- Helper: Straw Squares (#47) square counter + completed rects ----------
function getLatticeSquares(
  edges: Set<string>,
  dots: number,
): { s1: number; s2: number; s3: number; rects: { r: number; c: number; side: number }[] } {
  const hasH = (r: number, c: number) => edges.has(`h-${r}-${c}`);
  const hasV = (r: number, c: number) => edges.has(`v-${r}-${c}`);
  const counts = [0, 0, 0];
  const rects: { r: number; c: number; side: number }[] = [];
  for (let side = 1; side <= dots - 1; side++) {
    for (let r = 0; r <= dots - 1 - side; r++) {
      for (let c = 0; c <= dots - 1 - side; c++) {
        let ok = true;
        for (let k = 0; k < side; k++) {
          if (!hasH(r, c + k) || !hasH(r + side, c + k) || !hasV(r + k, c) || !hasV(r + k, c + side)) {
            ok = false;
            break;
          }
        }
        if (ok) {
          counts[side - 1]++;
          rects.push({ r, c, side });
        }
      }
    }
  }
  return { s1: counts[0], s2: counts[1], s3: counts[2], rects };
}

// ---------- Jack & the Beanstalk (#15) upward vine graph (6 exact paths) ----------
const BEAN_NODES_6 = [
  { id: 'S', label: 'Start', x: 180, y: 218 },
  { id: 'L1', label: 'L1', x: 105, y: 156 },
  { id: 'R1', label: 'R1', x: 255, y: 156 },
  { id: 'A', label: 'A', x: 55, y: 92 },
  { id: 'B', label: 'B', x: 118, y: 92 },
  { id: 'M', label: 'M', x: 180, y: 92 },
  { id: 'D', label: 'D', x: 242, y: 92 },
  { id: 'E', label: 'E', x: 305, y: 92 },
  { id: 'C', label: 'Cloud', x: 180, y: 28 },
];
const BEAN_UP_6: Record<string, string[]> = {
  S: ['L1', 'R1'],
  L1: ['A', 'B', 'M'],
  R1: ['M', 'D', 'E'],
  A: ['C'],
  B: ['C'],
  M: ['C'],
  D: ['C'],
  E: ['C'],
  C: [],
};

// Crowd sample deterministic dots per cell (4 rows x 5 cols = 20 squares, total 304)
const CROWD_COUNTS = [
  [14, 15, 16, 15, 14],
  [15, 16, 15, 16, 15],
  [16, 15, 16, 15, 16],
  [14, 15, 16, 15, 15],
];

// Roly Poly (#27) die roll helper (top, front, right -> opposites are 7-x)
interface DieState {
  r: number;
  c: number;
  top: number;
  front: number;
  right: number;
}
function rollDie(d: DieState, dir: 'U' | 'D' | 'L' | 'R', maxR: number, maxC: number): DieState | null {
  const { r, c, top, front, right } = d;
  const bottom = 7 - top;
  const back = 7 - front;
  const left = 7 - right;
  if (dir === 'R') {
    if (c + 1 >= maxC) return null;
    return { r, c: c + 1, top: left, front, right: top };
  }
  if (dir === 'L') {
    if (c - 1 < 0) return null;
    return { r, c: c - 1, top: right, front, right: bottom };
  }
  if (dir === 'D') {
    if (r + 1 >= maxR) return null;
    return { r: r + 1, c, top: back, front: top, right };
  }
  if (r - 1 < 0) return null;
  return { r: r - 1, c, top: front, front: bottom, right };
}

export const GridLabBoard: React.FC<BoardEngineProps> = ({
  puzzle,
  resetSignal,
  onMarkMove,
  onDiscovery,
  onNudge,
}) => {
  const mode = String(puzzle.config.mode ?? 'parity_grid');

  // 1. Snakes & Ladders (#4)
  const [roll1, setRoll1] = useState<number>(1);
  const [roll2, setRoll2] = useState<number>(6);

  // 2. Odd one out (#12)
  const [oddRound, setOddRound] = useState<0 | 1 | 2>(0);

  // 3. Jack & Beanstalk (#15)
  const [beanPath, setBeanPath] = useState<string[]>(['S']);

  // 4. Square patterns (#21) & Parity Grid (#43) & Half and Half (#59) & All Square (#77)
  const [markedCells, setMarkedCells] = useState<Set<string>>(() => new Set());
  const [paintMode, setPaintMode] = useState<'add' | 'remove' | null>(null);

  // 5. Spot the shapes (#25, #58)
  const [shapeTab, setShapeTab] = useState<0 | 1>(0);
  const [litParts, setLitParts] = useState<number[]>([]);
  const [shapeGuess, setShapeGuess] = useState<number>(4);

  // 6. Roly poly (#27)
  const [dieBoardIdx, setDieBoardIdx] = useState<0 | 1>(0);
  const [die, setDie] = useState<DieState>({ r: 0, c: 0, top: 1, front: 2, right: 3 });

  // 7. Straw squares (#47)
  const [straws, setStraws] = useState<Set<string>>(() => new Set());

  // 8. Folded shapes (#53)
  const [foldRound, setFoldRound] = useState<0 | 1 | 2>(0);

  // 9. Grid routes (#54)
  const [routePts, setRoutePts] = useState<[number, number][]>([[0, 0]]);
  const [tracedRouteKeys, setTracedRouteKeys] = useState<string[]>([]);
  const [tracedRoutePolys, setTracedRoutePolys] = useState<[number, number][][]>([]);
  const [showPascal, setShowPascal] = useState<boolean>(false);
  const [routeTotalGuess, setRouteTotalGuess] = useState<number>(6);

  // 10. Perfect match (#56)
  const [matchEnd, setMatchEnd] = useState<'Red' | 'Blue'>('Red');
  const [matchUp, setMatchUp] = useState<'Upright' | 'Upside-Down'>('Upright');

  // 11. Maze 100 (#62) & Sleigh Ride (#78)
  const [pathCells, setPathCells] = useState<[number, number][]>([[0, 0]]);

  // 12. Crowd sample (#82)
  const [sampleSquare, setSampleSquare] = useState<[number, number] | null>(null);
  const [crowdEst, setCrowdEst] = useState<number>(200);

  useEffect(() => {
    const endPaint = () => setPaintMode(null);
    window.addEventListener('pointerup', endPaint);
    window.addEventListener('pointercancel', endPaint);
    return () => {
      window.removeEventListener('pointerup', endPaint);
      window.removeEventListener('pointercancel', endPaint);
    };
  }, []);

  useEffect(() => {
    setRoll1(1);
    setRoll2(6);
    setOddRound(0);
    setBeanPath(['S']);
    setMarkedCells(new Set());
    setPaintMode(null);
    setShapeTab(0);
    setLitParts([]);
    setShapeGuess(4);
    setDieBoardIdx(0);
    setDie({ r: 0, c: 0, top: 1, front: 2, right: 3 });
    setStraws(new Set());
    setFoldRound(0);
    setRoutePts([[0, 0]]);
    setTracedRouteKeys([]);
    setTracedRoutePolys([]);
    setShowPascal(false);
    setRouteTotalGuess(6);
    setMatchEnd('Red');
    setMatchUp('Upright');
    setPathCells([[0, 0]]);
    setSampleSquare(null);
    setCrowdEst(200);
  }, [resetSignal, puzzle.id]);

  // Shared click-and-drag brush painter helper for grid boards
  const startGridPaint = (r: number, c: number) => {
    onMarkMove();
    soundFx.tap();
    const k = `${r},${c}`;
    const nextAction: 'add' | 'remove' = markedCells.has(k) ? 'remove' : 'add';
    setPaintMode(nextAction);
    setMarkedCells((prev) => {
      const next = new Set(prev);
      if (nextAction === 'remove') next.delete(k);
      else next.add(k);
      return next;
    });
  };

  const continueGridPaint = (r: number, c: number) => {
    if (!paintMode) return;
    const k = `${r},${c}`;
    setMarkedCells((prev) => {
      const has = prev.has(k);
      if ((paintMode === 'add' && has) || (paintMode === 'remove' && !has)) return prev;
      const next = new Set(prev);
      if (paintMode === 'remove') next.delete(k);
      else next.add(k);
      return next;
    });
  };

  // ---------------- 1. SNAKES AND LADDERS (#4) ----------------
  if (mode === 'dice_board') {
    const startSq = 9;
    const goalSq = 16;
    const snakes = [11, 15];
    const midSq = startSq + roll1;
    const endSq = midSq + roll2;
    const hitSnake1 = snakes.includes(midSq);
    const hitSnake2 = snakes.includes(endSq);

    return (
      <div className="space-y-4">
        <div className="grid grid-cols-4 gap-2 max-w-xs mx-auto">
          {Array.from({ length: 16 }, (_, i) => i + 1).map((sq) => {
            const isSnake = snakes.includes(sq);
            const isStart = sq === startSq;
            const isMid = sq === midSq;
            const isEnd = sq === endSq;
            return (
              <div
                key={sq}
                className={`h-14 rounded-xl border-2 font-mono text-xs font-bold flex flex-col items-center justify-center relative ${
                  isSnake
                    ? 'border-[#E11D48] bg-[#FEE2E2]/70 text-[#9F1239]'
                    : isEnd && sq === goalSq && !hitSnake1
                      ? 'border-[#0D9488] bg-[#CCFBF1] text-[#0F766E] animate-tile-pop'
                      : isStart || isMid
                        ? 'border-[#D97706] bg-[#FEF3C7]/70 text-[#92400E]'
                        : 'border-slate-200 bg-white text-slate-600'
                }`}
              >
                <span>{sq}</span>
                {isSnake && (
                  <svg viewBox="0 0 36 16" className="w-8 h-3.5" aria-label="Snake">
                    <path d="M 4 10 Q 10 2, 16 10 T 28 10" fill="none" stroke="#E11D48" strokeWidth="2.6" strokeLinecap="round" />
                    <circle cx="30" cy="9" r="2.6" fill="#E11D48" />
                    <circle cx="30.8" cy="8.4" r="0.8" fill="#FFFFFF" />
                  </svg>
                )}
                {isMid && !isSnake && (
                  <span className="absolute -top-2 -right-1.5 w-5 h-5 rounded-full bg-amber-500 border-2 border-slate-800 text-[9px] font-mono font-bold text-white flex items-center justify-center">
                    1
                  </span>
                )}
                {isEnd && !hitSnake1 && !isSnake && (
                  <span className="absolute -bottom-2 -right-1.5 w-5 h-5 rounded-full bg-[#0D9488] border-2 border-slate-800 text-[9px] font-mono font-bold text-white flex items-center justify-center animate-tile-pop">
                    2
                  </span>
                )}
                {isStart && <span className="text-[9px] font-sans font-bold">Start</span>}
                {sq === goalSq && !isSnake && (
                  <span className="text-[9px] font-sans font-bold text-[#0F766E]">★ Goal</span>
                )}
              </div>
            );
          })}
        </div>

        <div className="flex items-center justify-center gap-4 py-1">
          <button
            type="button"
            onClick={() => {
              onMarkMove();
              soundFx.tap();
              setRoll1((v) => (v % 6) + 1);
            }}
            className="tactile-btn flex flex-col items-center gap-1 rounded-xl p-1.5 hover:bg-teal-50/60"
            title="Tap die to cycle Roll 1"
          >
            <SpottedDieSvg key={`r1-${roll1}`} value={roll1} size={56} accent className="animate-die-tumble" />
            <span className="font-mono text-[11px] font-bold text-slate-600">Roll 1 (tap)</span>
          </button>
          <span className="font-mono text-lg font-bold text-slate-400">+</span>
          <button
            type="button"
            onClick={() => {
              onMarkMove();
              soundFx.tap();
              setRoll2((v) => (v % 6) + 1);
            }}
            className="tactile-btn flex flex-col items-center gap-1 rounded-xl p-1.5 hover:bg-amber-50/60"
            title="Tap die to cycle Roll 2"
          >
            <SpottedDieSvg key={`r2-${roll2}`} value={roll2} size={56} className="animate-die-tumble" />
            <span className="font-mono text-[11px] font-bold text-slate-600">Roll 2 (tap)</span>
          </button>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 max-w-md mx-auto">
          {[
            { label: 'Roll 1', val: roll1, set: setRoll1 },
            { label: 'Roll 2', val: roll2, set: setRoll2 },
          ].map((r) => (
            <div key={r.label} className="rounded-xl bg-[#F3F2EE]/80 p-3 space-y-2">
              <div className="text-xs font-bold text-[#1E293B] text-center">{r.label}: {r.val}</div>
              <div className="grid grid-cols-6 gap-1">
                {[1, 2, 3, 4, 5, 6].map((d) => (
                  <button
                    key={d}
                    type="button"
                    onClick={() => {
                      onMarkMove();
                      soundFx.tap();
                      r.set(d);
                    }}
                    className={`tactile-btn h-11 rounded-lg font-mono text-sm font-bold ${
                      r.val === d
                        ? 'bg-[#0D9488] text-white'
                        : 'bg-white border border-slate-300 text-[#1E293B]'
                    }`}
                  >
                    {d}
                  </button>
                ))}
              </div>
            </div>
          ))}
        </div>

        <div className="text-center font-mono text-xs text-slate-600">
          Hop: 9 → <strong>{midSq}</strong>
          {hitSnake1 ? ' (Snake!)' : ''} → <strong>{endSq}</strong>
        </div>

        <div className="flex justify-center">
          <button
            type="button"
            onClick={() => {
              onMarkMove();
              if (hitSnake1) {
                onNudge(`Oh no! Your first roll (${roll1}) landed right on the snake at square ${midSq}!`, 'oops');
              } else if (endSq !== goalSq) {
                onNudge(`9 + ${roll1} + ${roll2} = ${endSq}. You need to land on EXACTLY 16!`, 'thinking');
              } else if (hitSnake2) {
                onNudge('You hit a snake!', 'oops');
              } else {
                onDiscovery(`Roll (${roll1}, ${roll2})`, `Safe landing on 16 with (${roll1}, ${roll2})!`);
              }
            }}
            className="tactile-btn min-h-[48px] px-7 rounded-xl bg-[#0D9488] text-white text-sm font-semibold hover:bg-[#0F766E] inline-flex items-center gap-2"
          >
            <Check className="w-4 h-4" />
            <span>Test Roll ({roll1}, {roll2})</span>
          </button>
        </div>
      </div>
    );
  }

  // ---------------- 2. ODD ONE OUT (#12) ----------------
  if (mode === 'odd_one_out') {
    const rounds = [
      {
        title: 'Round 1: Compare how many tiny squares are shaded',
        answerIdx: 3,
        tiles: [
          [1, 1, 0, 0, 1, 1, 0, 0, 0], // 4
          [1, 0, 1, 0, 1, 0, 1, 0, 0], // 4
          [0, 1, 0, 1, 1, 1, 0, 0, 0], // 4
          [1, 1, 1, 1, 0, 0, 1, 0, 0], // 5! ODD ONE OUT
          [0, 0, 1, 0, 1, 1, 0, 0, 1], // 4
        ],
        way: 'Round 1: Tile D (5 shaded)',
      },
      {
        title: 'Round 2: Check which tile is NOT left-right symmetrical',
        answerIdx: 1,
        tiles: [
          [1, 0, 1, 0, 1, 0, 1, 0, 1], // sym
          [1, 1, 0, 0, 1, 0, 0, 0, 1], // NOT sym!
          [0, 1, 0, 1, 1, 1, 0, 1, 0], // sym
          [1, 0, 1, 1, 0, 1, 0, 1, 0], // sym
          [1, 1, 1, 0, 1, 0, 0, 1, 0], // sym
        ],
        way: 'Round 2: Tile B (not symmetrical)',
      },
      {
        title: 'Round 3: Four tiles keep all shaded squares touching in ONE joined group',
        answerIdx: 4,
        tiles: [
          [1, 1, 0, 0, 1, 1, 0, 0, 0],
          [0, 1, 0, 1, 1, 1, 0, 0, 0],
          [1, 0, 0, 1, 1, 0, 0, 1, 0],
          [0, 0, 1, 0, 1, 1, 0, 1, 0],
          [1, 1, 0, 0, 0, 0, 0, 1, 1], // Split into 2 separate parts!
        ],
        way: 'Round 3: Tile E (split apart)',
      },
    ] as const;
    const r = rounds[oddRound];
    const letters = ['A', 'B', 'C', 'D', 'E'];

    return (
      <div className="space-y-4">
        <div className="flex justify-center gap-2">
          {([0, 1, 2] as const).map((i) => (
            <button
              key={i}
              type="button"
              onClick={() => {
                soundFx.tap();
                setOddRound(i);
              }}
              className={`tactile-btn min-h-[40px] px-4 rounded-xl text-xs font-semibold ${
                oddRound === i
                  ? 'bg-[#1E293B] text-white'
                  : 'bg-white border border-slate-300 text-slate-700'
              }`}
            >
              Round {i + 1}
            </button>
          ))}
        </div>

        <p className="text-sm font-bold text-[#1E293B] text-center">{r.title}</p>

        <div className="grid grid-cols-2 sm:grid-cols-5 gap-3">
          {r.tiles.map((cells, idx) => (
            <button
              key={letters[idx]}
              type="button"
              onClick={() => {
                onMarkMove();
                if (idx === r.answerIdx) {
                  onDiscovery(r.way, `Eagle eyes! Tile ${letters[idx]} breaks the rule!`);
                  if (oddRound < 2) setOddRound((oddRound + 1) as 0 | 1 | 2);
                } else {
                  onNudge(`Tile ${letters[idx]} follows the rule! Inspect every tile carefully.`, 'thinking');
                }
              }}
              className="tactile-btn rounded-2xl border-2 border-slate-200 bg-white p-3 flex flex-col items-center gap-2 hover:border-[#0D9488]"
            >
              <div className="grid grid-cols-3 gap-1 w-20 h-20">
                {cells.map((v, ci) => (
                  <div
                    key={ci}
                    className={`rounded-sm border ${
                      v ? 'bg-[#0D9488] border-[#0F766E]' : 'bg-[#FAF9F6] border-slate-200'
                    }`}
                  />
                ))}
              </div>
              <span className="font-mono text-xs font-bold text-[#1E293B]">Tile {letters[idx]}</span>
            </button>
          ))}
        </div>
      </div>
    );
  }

  // ---------------- 3. JACK AND THE BEANSTALK (#15) ----------------
  if (mode === 'path_climb') {
    const cur = beanPath[beanPath.length - 1];
    const nextOptions = BEAN_UP_6[cur] ?? [];

    const climbTo = (id: string) => {
      onMarkMove();
      if (!nextOptions.includes(id)) {
        onNudge('Jack can only climb UP onto a glowing connected leaf!', 'thinking');
        return;
      }
      soundFx.pop();
      const next = [...beanPath, id];
      setBeanPath(next);
      if (id === 'C') {
        const key = next.join('→');
        onDiscovery(key, `Jack reached the Giant’s Cloud via ${key}!`);
        setTimeout(() => setBeanPath(['S']), 500);
      }
    };

    return (
      <div className="space-y-3">
        <div className="flex items-center justify-between text-xs font-mono text-slate-600">
          <span>Route: <strong className="text-[#1E293B]">{beanPath.join(' → ')}</strong></span>
          <button
            type="button"
            onClick={() => setBeanPath(['S'])}
            className="tactile-btn px-3 py-1 rounded-lg border border-slate-300 bg-white font-sans font-semibold text-slate-700"
          >
            Restart
          </button>
        </div>
        <svg viewBox="0 -6 360 264" className="w-full max-w-md mx-auto h-auto select-none">
          {/* Fluffy Giant's Cloud Castle at top */}
          <g aria-hidden="true">
            <path
              d="M 118 42 Q 116 24, 136 22 Q 146 8, 166 14 Q 182 4, 198 14 Q 218 8, 226 24 Q 246 26, 242 42 Z"
              fill="#E0F2FE"
              stroke="#1E293B"
              strokeWidth="2"
              strokeLinejoin="round"
            />
            <rect x="166" y="4" width="28" height="14" fill="#FEF3C7" stroke="#1E293B" strokeWidth="1.6" />
            <polygon points="164,4 172,-3 180,4" fill="#E11D48" stroke="#1E293B" strokeWidth="1.4" />
            <polygon points="180,4 188,-3 196,4" fill="#E11D48" stroke="#1E293B" strokeWidth="1.4" />
          </g>
          {/* Garden soil mound at base */}
          <path d="M 122 246 Q 180 220 238 246 Z" fill="#FDE68A" stroke="#1E293B" strokeWidth="2" />
          {/* Beanstalk vines with sketched leaves */}
          {Object.entries(BEAN_UP_6).map(([fromId, tos]) => {
            const fromNode = BEAN_NODES_6.find((n) => n.id === fromId)!;
            return tos.map((toId) => {
              const toNode = BEAN_NODES_6.find((n) => n.id === toId)!;
              const active =
                beanPath.includes(fromId) &&
                beanPath[beanPath.indexOf(fromId) + 1] === toId;
              const mx = (fromNode.x + toNode.x) / 2;
              const my = (fromNode.y + toNode.y) / 2;
              return (
                <g key={`${fromId}-${toId}`}>
                  <line
                    x1={fromNode.x}
                    y1={fromNode.y + 8}
                    x2={toNode.x}
                    y2={toNode.y + 8}
                    stroke={active ? '#0D9488' : '#86EFAC'}
                    strokeWidth={active ? 6 : 3.2}
                    strokeLinecap="round"
                  />
                  <ellipse
                    cx={mx + 6}
                    cy={my + 8}
                    rx="6"
                    ry="3"
                    transform={`rotate(-25 ${mx + 6} ${my + 8})`}
                    fill={active ? '#0D9488' : '#BBF7D0'}
                    stroke="#1E293B"
                    strokeWidth="1.2"
                  />
                </g>
              );
            });
          })}
          {BEAN_NODES_6.map((n) => {
            const isCur = n.id === cur;
            const isNext = nextOptions.includes(n.id);
            const inPath = beanPath.includes(n.id);
            return (
              <g key={n.id} onClick={() => climbTo(n.id)} className="cursor-pointer">
                <circle
                  cx={n.x}
                  cy={n.y + 8}
                  r="20"
                  fill={isCur ? '#0D9488' : isNext ? '#FEF3C7' : inPath ? '#CCFBF1' : '#FFFFFF'}
                  stroke={isCur ? '#0F766E' : isNext ? '#D97706' : '#1E293B'}
                  strokeWidth="2.4"
                />
                <text
                  x={n.x}
                  y={n.y + 12}
                  textAnchor="middle"
                  fill={isCur ? '#FFFFFF' : '#1E293B'}
                  fontSize="11"
                  fontWeight="700"
                  fontFamily="JetBrains Mono, monospace"
                >
                  {n.label}
                </text>
              </g>
            );
          })}
        </svg>
      </div>
    );
  }

  // ---------------- 4. SQUARE PATTERNS (#21) ----------------
  if (mode === 'rect_builder') {
    const rows = 6;
    const cols = 8;

    const checkRect = () => {
      onMarkMove();
      if (markedCells.size === 0) {
        onNudge('Tap squares to shade a solid rectangle of 12 or 16 tiles!', 'thinking');
        return;
      }
      const pts = Array.from(markedCells).map((k) => k.split(',').map(Number));
      const minR = Math.min(...pts.map((p) => p[0]));
      const maxR = Math.max(...pts.map((p) => p[0]));
      const minC = Math.min(...pts.map((p) => p[1]));
      const maxC = Math.max(...pts.map((p) => p[1]));
      const h = maxR - minR + 1;
      const w = maxC - minC + 1;
      const isSolid = h * w === markedCells.size;
      if (!isSolid) {
        onNudge('Fill every gap inside your rectangle so all rows have the exact same length!', 'thinking');
        return;
      }
      const area = h * w;
      if (area !== 12 && area !== 16) {
        onNudge(`That is a neat ${h}×${w} rectangle (${area} tiles). Aim for 12 tiles or 16 tiles!`, 'thinking');
        return;
      }
      const dims = [h, w].sort((a, b) => a - b).join('×');
      onDiscovery(`${area} tiles (${dims})`, `Tidy ${dims} rectangle of ${area} tiles!`);
      setMarkedCells(new Set());
    };

    return (
      <div className="space-y-4">
        <div className="flex items-center justify-between text-xs font-mono text-slate-600">
          <span>Shaded tiles: <strong className="text-[#1E293B]">{markedCells.size}</strong> (target: 12 or 16)</span>
          <button
            type="button"
            onClick={() => setMarkedCells(new Set())}
            className="px-3 py-1 rounded-lg border border-slate-300 bg-white font-sans font-semibold text-slate-700"
          >
            Clear Grid
          </button>
        </div>

        <div className="grid grid-cols-8 gap-1.5 max-w-md mx-auto select-none touch-none">
          {Array.from({ length: rows }).map((_, r) =>
            Array.from({ length: cols }).map((__, c) => {
              const on = markedCells.has(`${r},${c}`);
              return (
                <button
                  key={`${r}-${c}`}
                  type="button"
                  onPointerDown={() => startGridPaint(r, c)}
                  onPointerEnter={() => continueGridPaint(r, c)}
                  className={`aspect-square min-h-[38px] rounded-lg border-2 transition-colors ${
                    on
                      ? 'bg-[#0D9488] border-[#0F766E]'
                      : 'bg-white border-slate-200 hover:border-slate-400'
                  }`}
                  aria-label={`Row ${r + 1} Col ${c + 1}`}
                />
              );
            }),
          )}
        </div>
        <p className="text-center text-[11px] text-slate-500">
          Tap or click-and-drag across squares to paint a solid rectangle!
        </p>

        <div className="flex justify-center">
          <button
            type="button"
            onClick={checkRect}
            className="tactile-btn min-h-[48px] px-7 rounded-xl bg-[#0D9488] text-white text-sm font-semibold hover:bg-[#0F766E] inline-flex items-center gap-2"
          >
            <Check className="w-4 h-4" />
            <span>Record Rectangle ({markedCells.size} tiles)</span>
          </button>
        </div>
      </div>
    );
  }

  // ---------------- 5. SPOT THE SHAPES 1 & 2 (#25, #58) ----------------
  if (mode === 'shape_counter') {
    const isSpot2 = puzzle.config.variant === 'spot2';
    const tasks = isSpot2
      ? [
          { title: 'Figure A: Count ALL triangles inside the crossed square', answer: 8, way: 'Crossed square: 8 triangles' },
          { title: 'Figure B: Count ALL squares inside the 3×3 window grid', answer: 14, way: '3×3 window: 14 squares' },
        ]
      : [
          { title: 'Diagram A: Count ALL triangles (small + combined)', answer: 6, way: 'Diagram A: 6 triangles' },
          { title: 'Diagram B: Count ALL rectangles in the 3-strip bar', answer: 6, way: 'Diagram B: 6 rectangles' },
        ];
    const t = tasks[shapeTab];
    const toggleLit = (id: number) => {
      onMarkMove();
      soundFx.tap();
      setLitParts((prev) => (prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]));
    };

    return (
      <div className="space-y-4">
        <div className="flex justify-center gap-2">
          {([0, 1] as const).map((i) => (
            <button
              key={i}
              type="button"
              onClick={() => {
                soundFx.tap();
                setShapeTab(i);
                setLitParts([]);
                setShapeGuess(isSpot2 ? (i === 0 ? 6 : 10) : 4);
              }}
              className={`tactile-btn min-h-[40px] px-4 rounded-xl text-xs font-semibold ${
                shapeTab === i
                  ? 'bg-[#1E293B] text-white'
                  : 'bg-white border border-slate-300 text-slate-700'
              }`}
            >
              {i === 0 ? 'Diagram A' : 'Diagram B'}
            </button>
          ))}
        </div>

        <p className="text-sm font-bold text-[#1E293B] text-center">{t.title}</p>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 items-center max-w-2xl mx-auto">
          <div className="flex flex-col items-center gap-2 rounded-2xl border border-stone-200 bg-[#FAF9F6] p-4">
            {!isSpot2 && shapeTab === 0 && (
              <svg viewBox="0 0 240 165" className="w-60 h-44 select-none">
                {[
                  { id: 0, pts: '120,15 25,150 90,150' },
                  { id: 1, pts: '120,15 90,150 155,150' },
                  { id: 2, pts: '120,15 155,150 215,150' },
                ].map((s) => (
                  <polygon
                    key={s.id}
                    points={s.pts}
                    onClick={() => toggleLit(s.id)}
                    fill={litParts.includes(s.id) ? '#99F6E4' : '#FFFFFF'}
                    stroke="#1E293B"
                    strokeWidth="3"
                    className="cursor-pointer transition-colors"
                  />
                ))}
              </svg>
            )}
            {!isSpot2 && shapeTab === 1 && (
              <svg viewBox="0 0 260 110" className="w-64 h-28 select-none">
                {[0, 1, 2].map((id) => (
                  <rect
                    key={id}
                    x={15 + id * 76}
                    y={18}
                    width={76}
                    height={72}
                    onClick={() => toggleLit(id)}
                    fill={litParts.includes(id) ? '#99F6E4' : '#FFFFFF'}
                    stroke="#1E293B"
                    strokeWidth="3"
                    className="cursor-pointer transition-colors"
                  />
                ))}
              </svg>
            )}
            {isSpot2 && shapeTab === 0 && (
              <svg viewBox="0 0 180 180" className="w-44 h-44 select-none">
                {[
                  { id: 0, pts: '20,20 160,20 90,90' },
                  { id: 1, pts: '160,20 160,160 90,90' },
                  { id: 2, pts: '160,160 20,160 90,90' },
                  { id: 3, pts: '20,160 20,20 90,90' },
                ].map((s) => (
                  <polygon
                    key={s.id}
                    points={s.pts}
                    onClick={() => toggleLit(s.id)}
                    fill={litParts.includes(s.id) ? '#99F6E4' : '#FFFFFF'}
                    stroke="#1E293B"
                    strokeWidth="3"
                    className="cursor-pointer transition-colors"
                  />
                ))}
              </svg>
            )}
            {isSpot2 && shapeTab === 1 && (
              <div className="grid grid-cols-3 gap-1 w-44 h-44 p-1 bg-[#1E293B] rounded-lg">
                {Array.from({ length: 9 }, (_, id) => (
                  <button
                    key={id}
                    type="button"
                    onClick={() => toggleLit(id)}
                    className={`rounded-xs transition-colors ${litParts.includes(id) ? 'bg-[#99F6E4]' : 'bg-white'}`}
                    aria-label={`Grid cell ${id + 1}`}
                  />
                ))}
              </div>
            )}
            <p className="text-[11px] text-slate-500 text-center">
              Tap pieces to shade them while counting ({litParts.length} shaded right now).
            </p>
          </div>

          <div className="space-y-3">
            <TactileDialStepper
              label="Total Shapes Found"
              value={shapeGuess}
              unit="shapes"
              min={1}
              max={24}
              smallStep={1}
              bigStep={3}
              quickPicks={isSpot2 ? [4, 8, 10, 12, 14] : [3, 4, 5, 6, 8]}
              onChange={(n) => {
                onMarkMove();
                soundFx.tap();
                setShapeGuess(n);
              }}
              helperText="Count singles + combined pairs + the whole outer shape!"
            />
            <button
              type="button"
              onClick={() => {
                onMarkMove();
                if (shapeGuess === t.answer) {
                  onDiscovery(t.way, `Exact count! There are ${t.answer} hidden shapes!`);
                  if (shapeTab === 0) {
                    setShapeTab(1);
                    setLitParts([]);
                    setShapeGuess(isSpot2 ? 10 : 4);
                  }
                } else {
                  onNudge(
                    `Not ${shapeGuess}! Remember to count single shapes, 2-part combined shapes, and the giant outer shape!`,
                    'thinking',
                  );
                }
              }}
              className="w-full tactile-btn min-h-[46px] px-6 rounded-xl bg-[#0D9488] text-white text-sm font-semibold hover:bg-[#0F766E] inline-flex items-center justify-center gap-2"
            >
              <Check className="w-4 h-4" />
              <span>Check Count ({shapeGuess})</span>
            </button>
          </div>
        </div>
      </div>
    );
  }

  // ---------------- 6. ROLY POLY (#27) ----------------
  if (mode === 'roly_poly') {
    const goals: { r: number; c: number; label: string }[] = [
      { r: 0, c: 2, label: 'Board 1: Roll Right twice to Star (0,2)' },
      { r: 2, c: 2, label: 'Board 2: Roll to bottom-right Star (2,2)' },
    ];
    const g = goals[dieBoardIdx];
    const bottomFace = 7 - die.top;

    const doRoll = (dir: 'U' | 'D' | 'L' | 'R') => {
      onMarkMove();
      const next = rollDie(die, dir, 3, 3);
      if (!next) return;
      soundFx.pop();
      setDie(next);
      if (next.r === g.r && next.c === g.c) {
        onDiscovery(
          `Board ${dieBoardIdx + 1}: bottom ${7 - next.top}`,
          `Star reached! Bottom face touching the table is ${7 - next.top} (Top = ${next.top}, opposite sum = 7)!`,
        );
      }
    };

    return (
      <div className="space-y-4">
        <div className="flex justify-center gap-2">
          {([0, 1] as const).map((i) => (
            <button
              key={i}
              type="button"
              onClick={() => {
                soundFx.tap();
                setDieBoardIdx(i);
                setDie({ r: 0, c: 0, top: 1, front: 2, right: 3 });
              }}
              className={`tactile-btn min-h-[40px] px-4 rounded-xl text-xs font-semibold ${
                dieBoardIdx === i
                  ? 'bg-[#1E293B] text-white'
                  : 'bg-white border border-slate-300 text-slate-700'
              }`}
            >
              Board {i + 1}
            </button>
          ))}
        </div>

        <p className="text-xs font-bold text-[#1E293B] text-center">{g.label}</p>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 items-center max-w-lg mx-auto">
          <div className="grid grid-cols-3 gap-2 w-52 mx-auto">
            {[0, 1, 2].map((r) =>
              [0, 1, 2].map((c) => {
                const isDie = die.r === r && die.c === c;
                const isStar = g.r === r && g.c === c;
                return (
                  <div
                    key={`${r}-${c}`}
                    className={`aspect-square rounded-xl border-2 flex items-center justify-center font-mono font-bold ${
                      isDie
                        ? 'border-[#0D9488] bg-[#CCFBF1]/45'
                        : isStar
                          ? 'border-[#D97706] bg-[#FEF3C7] text-[#92400E] text-2xl'
                          : 'border-slate-200 bg-white text-slate-300 text-xs'
                    }`}
                  >
                    {isDie ? (
                      <SpottedDieSvg
                        key={`${die.r}-${die.c}-${die.top}`}
                        value={die.top}
                        size={46}
                        accent
                        className="animate-die-tumble"
                      />
                    ) : isStar ? (
                      '★'
                    ) : (
                      '·'
                    )}
                  </div>
                );
              }),
            )}
          </div>

          <div className="space-y-3 text-center">
            {/* Unfolded 6-face die net */}
            <div className="rounded-xl bg-[#F3F2EE]/80 p-3 space-y-2">
              <div className="text-[11px] font-bold text-slate-600">
                Unfolded Die Net (opposites = 7)
              </div>
              <div className="grid grid-cols-4 gap-1 w-40 mx-auto text-[10px] font-mono font-bold">
                <div />
                <div className="h-9 rounded-md border border-slate-300 bg-white flex flex-col items-center justify-center leading-tight">
                  <span className="text-[8px] text-slate-400">Back</span>
                  <span>{7 - die.front}</span>
                </div>
                <div />
                <div />

                <div className="h-9 rounded-md border border-slate-300 bg-white flex flex-col items-center justify-center leading-tight">
                  <span className="text-[8px] text-slate-400">Left</span>
                  <span>{7 - die.right}</span>
                </div>
                <div className="h-9 rounded-md border-2 border-[#0D9488] bg-[#CCFBF1] text-[#0F766E] flex flex-col items-center justify-center leading-tight">
                  <span className="text-[8px]">Top</span>
                  <span>{die.top}</span>
                </div>
                <div className="h-9 rounded-md border border-slate-300 bg-white flex flex-col items-center justify-center leading-tight">
                  <span className="text-[8px] text-slate-400">Right</span>
                  <span>{die.right}</span>
                </div>
                <div className="h-9 rounded-md border-2 border-[#1E293B] bg-[#FEF3C7] text-[#92400E] flex flex-col items-center justify-center leading-tight">
                  <span className="text-[8px]">Bot</span>
                  <span>{bottomFace}</span>
                </div>

                <div />
                <div className="h-9 rounded-md border border-slate-300 bg-white flex flex-col items-center justify-center leading-tight">
                  <span className="text-[8px] text-slate-400">Front</span>
                  <span>{die.front}</span>
                </div>
                <div />
                <div />
              </div>
            </div>
            <div className="grid grid-cols-3 gap-1.5 w-36 mx-auto">
              <div />
              <button type="button" onClick={() => doRoll('U')} className="tactile-btn h-11 rounded-xl border border-slate-300 bg-white flex items-center justify-center" aria-label="Roll Up"><ArrowUp className="w-4 h-4" /></button>
              <div />
              <button type="button" onClick={() => doRoll('L')} className="tactile-btn h-11 rounded-xl border border-slate-300 bg-white flex items-center justify-center" aria-label="Roll Left"><ArrowLeft className="w-4 h-4" /></button>
              <button type="button" onClick={() => doRoll('D')} className="tactile-btn h-11 rounded-xl border border-slate-300 bg-white flex items-center justify-center" aria-label="Roll Down"><ArrowDown className="w-4 h-4" /></button>
              <button type="button" onClick={() => doRoll('R')} className="tactile-btn h-11 rounded-xl border border-slate-300 bg-white flex items-center justify-center" aria-label="Roll Right"><ArrowRight className="w-4 h-4" /></button>
            </div>
          </div>
        </div>
      </div>
    );
  }

  // ---------------- 7. ODDS AND EVENS (#43) ----------------
  if (mode === 'parity_grid') {
    const size = 5;
    const target = 13;
    const rowCounts = Array.from({ length: size }, (_, r) =>
      Array.from({ length: size }).filter((__, c) => markedCells.has(`${r},${c}`)).length,
    );
    const colCounts = Array.from({ length: size }, (_, c) =>
      Array.from({ length: size }).filter((__, r) => markedCells.has(`${r},${c}`)).length,
    );

    return (
      <div className="space-y-4">
        <div className="text-center font-mono text-xs text-slate-600">
          Counters placed: <strong className={markedCells.size === target ? 'text-[#0D9488]' : 'text-[#1E293B]'}>{markedCells.size} / {target}</strong>
        </div>

        <div className="max-w-xs mx-auto space-y-1.5 select-none touch-none">
          {Array.from({ length: size }).map((_, r) => (
            <div key={r} className="grid grid-cols-6 gap-1.5 items-center">
              {Array.from({ length: size }).map((__, c) => {
                const on = markedCells.has(`${r},${c}`);
                return (
                  <button
                    key={c}
                    type="button"
                    onPointerDown={() => startGridPaint(r, c)}
                    onPointerEnter={() => continueGridPaint(r, c)}
                    className={`aspect-square min-h-[42px] rounded-xl border-2 flex items-center justify-center transition-colors ${
                      on ? 'border-[#0D9488] bg-[#CCFBF1]/40' : 'border-slate-200 bg-white'
                    }`}
                    aria-label={`Row ${r + 1} Col ${c + 1}`}
                  >
                    {on && <span className="w-5 h-5 rounded-full bg-[#0D9488] animate-tile-pop" />}
                  </button>
                );
              })}
              <span
                className={`font-mono text-xs font-bold text-center ${
                  rowCounts[r] % 2 === 1 ? 'text-[#0D9488]' : 'text-[#E11D48]'
                }`}
              >
                {rowCounts[r]} {rowCounts[r] % 2 === 1 ? '✓' : 'E'}
              </span>
            </div>
          ))}
          <div className="grid grid-cols-6 gap-1.5 text-center pt-1">
            {colCounts.map((cnt, c) => (
              <span
                key={c}
                className={`font-mono text-xs font-bold ${
                  cnt % 2 === 1 ? 'text-[#0D9488]' : 'text-[#E11D48]'
                }`}
              >
                {cnt} {cnt % 2 === 1 ? '✓' : 'E'}
              </span>
            ))}
            <span />
          </div>
        </div>

        <div className="flex justify-center">
          <button
            type="button"
            onClick={() => {
              onMarkMove();
              const allOdd =
                rowCounts.every((n) => n % 2 === 1) && colCounts.every((n) => n % 2 === 1);
              if (markedCells.size === target && allOdd) {
                onDiscovery('13 counters all-odd grid', 'Every single row and column has an ODD number of counters!');
              } else {
                onNudge(
                  markedCells.size !== target
                    ? `Place exactly ${target} counters (you have ${markedCells.size}).`
                    : 'Some rows or columns are still Even (red E)! Try adding 2×2 blocks to preserve oddness.',
                  'thinking',
                );
              }
            }}
            className="tactile-btn min-h-[48px] px-7 rounded-xl bg-[#0D9488] text-white text-sm font-semibold hover:bg-[#0F766E] inline-flex items-center gap-2"
          >
            <Check className="w-4 h-4" />
            <span>Check 5×5 Parity</span>
          </button>
        </div>
      </div>
    );
  }

  // ---------------- 8. STRAW SQUARES (#47) ----------------
  if (mode === 'straw_squares') {
    const dots = 4;
    const maxStraws = 20;
    const targetSquares = 9;
    const { s1, s2, s3, rects } = getLatticeSquares(straws, dots);
    const totalSquares = s1 + s2 + s3;

    const toggleEdge = (key: string) => {
      onMarkMove();
      soundFx.tap();
      setStraws((prev) => {
        const next = new Set(prev);
        if (next.has(key)) {
          next.delete(key);
        } else if (next.size < maxStraws) {
          next.add(key);
        } else {
          onNudge(`Maximum ${maxStraws} straws reached! Tap an existing straw to move it.`, 'thinking');
        }
        return next;
      });
    };

    const step = 64;
    const pad = 28;

    return (
      <div className="space-y-4">
        <div className="flex flex-wrap justify-between items-center gap-2 text-xs font-mono">
          <span>Straws used: <strong>{straws.size} / {maxStraws}</strong></span>
          <span className={totalSquares >= targetSquares ? 'text-[#0D9488] font-bold' : 'text-slate-600'}>
            Squares: <strong>{totalSquares}</strong> ({s1} small + {s2} medium + {s3} large) · Goal: {targetSquares}+
          </span>
        </div>

        <svg viewBox="0 0 248 248" className="w-64 h-64 mx-auto select-none">
          {/* Translucent shaded overlays lighting up every completed square */}
          {rects.map((sq, idx) => (
            <rect
              key={`sq-${sq.side}-${sq.r}-${sq.c}-${idx}`}
              x={pad + sq.c * step + (sq.side - 1) * 4}
              y={pad + sq.r * step + (sq.side - 1) * 4}
              width={sq.side * step - (sq.side - 1) * 8}
              height={sq.side * step - (sq.side - 1) * 8}
              rx="6"
              fill={sq.side === 1 ? '#0D9488' : sq.side === 2 ? '#D97706' : '#0284C7'}
              fillOpacity={sq.side === 1 ? 0.18 : sq.side === 2 ? 0.14 : 0.12}
              stroke={sq.side === 2 ? '#D97706' : sq.side === 3 ? '#0284C7' : 'none'}
              strokeWidth={sq.side > 1 ? 1.8 : 0}
              strokeDasharray={sq.side > 1 ? '4 3' : undefined}
            />
          ))}
          {/* Horizontal edges */}
          {Array.from({ length: dots }).map((_, r) =>
            Array.from({ length: dots - 1 }).map((__, c) => {
              const k = `h-${r}-${c}`;
              const on = straws.has(k);
              return (
                <g key={k} onClick={() => toggleEdge(k)} className="cursor-pointer">
                  <line
                    x1={pad + c * step}
                    y1={pad + r * step}
                    x2={pad + (c + 1) * step}
                    y2={pad + r * step}
                    stroke={on ? '#1E293B' : '#E2E8F0'}
                    strokeWidth={on ? 10 : 10}
                    strokeLinecap="round"
                  />
                  {on && (
                    <>
                      <line
                        x1={pad + c * step + 2}
                        y1={pad + r * step}
                        x2={pad + (c + 1) * step - 2}
                        y2={pad + r * step}
                        stroke="#F59E0B"
                        strokeWidth="6"
                        strokeLinecap="round"
                      />
                      <line
                        x1={pad + c * step + 6}
                        y1={pad + r * step}
                        x2={pad + (c + 1) * step - 6}
                        y2={pad + r * step}
                        stroke="#FEF3C7"
                        strokeWidth="2.5"
                        strokeDasharray="6 6"
                      />
                    </>
                  )}
                </g>
              );
            }),
          )}
          {/* Vertical edges */}
          {Array.from({ length: dots - 1 }).map((_, r) =>
            Array.from({ length: dots }).map((__, c) => {
              const k = `v-${r}-${c}`;
              const on = straws.has(k);
              return (
                <g key={k} onClick={() => toggleEdge(k)} className="cursor-pointer">
                  <line
                    x1={pad + c * step}
                    y1={pad + r * step}
                    x2={pad + c * step}
                    y2={pad + (r + 1) * step}
                    stroke={on ? '#1E293B' : '#E2E8F0'}
                    strokeWidth={on ? 10 : 10}
                    strokeLinecap="round"
                  />
                  {on && (
                    <>
                      <line
                        x1={pad + c * step}
                        y1={pad + r * step + 2}
                        x2={pad + c * step}
                        y2={pad + (r + 1) * step - 2}
                        stroke="#F59E0B"
                        strokeWidth="6"
                        strokeLinecap="round"
                      />
                      <line
                        x1={pad + c * step}
                        y1={pad + r * step + 6}
                        x2={pad + c * step}
                        y2={pad + (r + 1) * step - 6}
                        stroke="#FEF3C7"
                        strokeWidth="2.5"
                        strokeDasharray="6 6"
                      />
                    </>
                  )}
                </g>
              );
            }),
          )}
          {/* Corner pins */}
          {Array.from({ length: dots }).map((_, r) =>
            Array.from({ length: dots }).map((__, c) => (
              <circle key={`d-${r}-${c}`} cx={pad + c * step} cy={pad + r * step} r="5.5" fill="#FFFFFF" stroke="#1E293B" strokeWidth="2.4" />
            )),
          )}
        </svg>

        <div className="flex justify-center gap-2">
          <button
            type="button"
            onClick={() => setStraws(new Set())}
            className="tactile-btn min-h-[46px] px-4 rounded-xl border border-slate-300 bg-white text-xs font-semibold text-slate-700"
          >
            Clear Straws
          </button>
          <button
            type="button"
            onClick={() => {
              onMarkMove();
              if (totalSquares >= targetSquares && straws.size <= maxStraws) {
                onDiscovery(
                  `${totalSquares} squares (${straws.size} straws)`,
                  `Superb lattice! ${straws.size} straws created ${totalSquares} squares (${s1} small + ${s2} medium)!`,
                );
              } else {
                onNudge(`You have ${totalSquares} squares so far — pack your squares tightly (like a 2×3 block + 1 more) to hit ${targetSquares}+!`, 'thinking');
              }
            }}
            className="tactile-btn min-h-[46px] px-6 rounded-xl bg-[#0D9488] text-white text-sm font-semibold hover:bg-[#0F766E] inline-flex items-center gap-2"
          >
            <Check className="w-4 h-4" />
            <span>Check Straw Squares</span>
          </button>
        </div>
      </div>
    );
  }

  // ---------------- 9. FOLDED SHAPES (#53) ----------------
  if (mode === 'folded_shapes') {
    const rounds = [
      {
        desc: 'Fold a square in half TWICE (into 4 layers), then snip a triangle off the FOLDED CENTRE corner.',
        answer: 'diamond',
        way: 'R1: Central diamond',
        options: [
          { id: 'diamond', label: 'Central diamond hole' },
          { id: 'corners', label: '4 corner snips' },
          { id: 'two_edges', label: '2 edge notches' },
        ],
      },
      {
        desc: 'Fold a square in half ONCE vertically, then snip a semicircle out of the OPEN right edge.',
        answer: 'two_edges',
        way: 'R2: Two mirrored edge notches',
        options: [
          { id: 'diamond', label: 'One central circle' },
          { id: 'two_edges', label: 'Two mirrored edge notches (left & right)' },
          { id: 'corners', label: 'Four corner holes' },
        ],
      },
      {
        desc: 'Fold a square in half TWICE (4 layers), then punch 1 circle hole right near the OPEN outer corner.',
        answer: 'corners',
        way: 'R3: Four corner circles',
        options: [
          { id: 'diamond', label: 'One centre hole' },
          { id: 'two_edges', label: 'Two middle holes' },
          { id: 'corners', label: 'Four symmetrical corner circles' },
        ],
      },
    ] as const;
    const r = rounds[foldRound];

    const renderPreviewSvg = (id: string) => (
      <svg viewBox="0 0 80 80" className="w-16 h-16">
        <rect x="6" y="6" width="68" height="68" rx="4" fill="#CCFBF1" stroke="#0F766E" strokeWidth="2.5" />
        <line x1="40" y1="6" x2="40" y2="74" stroke="#0D9488" strokeWidth="1.5" strokeDasharray="3 3" />
        <line x1="6" y1="40" x2="74" y2="40" stroke="#0D9488" strokeWidth="1.5" strokeDasharray="3 3" />
        {id === 'diamond' && <polygon points="40,22 58,40 40,58 22,40" fill="#FFFFFF" stroke="#1E293B" strokeWidth="2" />}
        {id === 'two_edges' && (
          <>
            <circle cx="6" cy="40" r="10" fill="#FFFFFF" stroke="#1E293B" strokeWidth="2" />
            <circle cx="74" cy="40" r="10" fill="#FFFFFF" stroke="#1E293B" strokeWidth="2" />
          </>
        )}
        {id === 'corners' && (
          <>
            <circle cx="18" cy="18" r="6" fill="#FFFFFF" stroke="#1E293B" strokeWidth="2" />
            <circle cx="62" cy="18" r="6" fill="#FFFFFF" stroke="#1E293B" strokeWidth="2" />
            <circle cx="18" cy="62" r="6" fill="#FFFFFF" stroke="#1E293B" strokeWidth="2" />
            <circle cx="62" cy="62" r="6" fill="#FFFFFF" stroke="#1E293B" strokeWidth="2" />
          </>
        )}
      </svg>
    );

    return (
      <div className="space-y-4">
        <div className="flex justify-center gap-2">
          {([0, 1, 2] as const).map((i) => (
            <button
              key={i}
              type="button"
              onClick={() => setFoldRound(i)}
              className={`tactile-btn min-h-[40px] px-4 rounded-xl text-xs font-semibold ${
                foldRound === i ? 'bg-[#1E293B] text-white' : 'bg-white border border-slate-300 text-slate-700'
              }`}
            >
              Fold {i + 1}
            </button>
          ))}
        </div>

        <p className="text-sm font-bold text-[#1E293B] text-center max-w-lg mx-auto">{r.desc}</p>

        {/* Live Fold-and-Snip Origami Diagram */}
        <div className="mx-auto max-w-xs rounded-2xl border border-stone-200 bg-[#FAF9F6] p-4 flex flex-col items-center gap-2">
          <svg viewBox="0 0 180 100" className="w-44 h-24 select-none" aria-label="Folded paper and snip preview">
            {foldRound === 0 && (
              <>
                <rect x="44" y="14" width="76" height="72" rx="4" fill="#CCFBF1" stroke="#1E293B" strokeWidth="2.4" />
                <line x1="44" y1="14" x2="120" y2="14" stroke="#0F766E" strokeWidth="4" />
                <line x1="44" y1="14" x2="44" y2="86" stroke="#0F766E" strokeWidth="4" />
                <polygon points="44,14 72,14 44,42" fill="#FFE4E6" stroke="#E11D48" strokeWidth="2" strokeDasharray="4 2" />
                <text x="82" y="64" textAnchor="middle" fontSize="9.5" fontWeight="700" fill="#0F766E">4 layers</text>
                <text x="150" y="34" textAnchor="middle" fontSize="9" fontWeight="700" fill="#E11D48">Snip</text>
                <text x="150" y="46" textAnchor="middle" fontSize="9" fontWeight="700" fill="#E11D48">folded</text>
                <text x="150" y="58" textAnchor="middle" fontSize="9" fontWeight="700" fill="#E11D48">corner</text>
              </>
            )}
            {foldRound === 1 && (
              <>
                <rect x="52" y="12" width="60" height="76" rx="4" fill="#CCFBF1" stroke="#1E293B" strokeWidth="2.4" />
                <line x1="52" y1="12" x2="52" y2="88" stroke="#0F766E" strokeWidth="4.2" />
                <path d="M 112 36 A 14 14 0 0 0 112 64 Z" fill="#FFE4E6" stroke="#E11D48" strokeWidth="2" strokeDasharray="4 2" />
                <text x="80" y="53" textAnchor="middle" fontSize="9.5" fontWeight="700" fill="#0F766E">2 layers</text>
                <text x="148" y="48" textAnchor="middle" fontSize="9" fontWeight="700" fill="#E11D48">Snip open</text>
                <text x="148" y="60" textAnchor="middle" fontSize="9" fontWeight="700" fill="#E11D48">edge</text>
              </>
            )}
            {foldRound === 2 && (
              <>
                <rect x="44" y="14" width="76" height="72" rx="4" fill="#CCFBF1" stroke="#1E293B" strokeWidth="2.4" />
                <line x1="44" y1="14" x2="120" y2="14" stroke="#0F766E" strokeWidth="4" />
                <line x1="44" y1="14" x2="44" y2="86" stroke="#0F766E" strokeWidth="4" />
                <circle cx="102" cy="68" r="9" fill="#FFE4E6" stroke="#E11D48" strokeWidth="2" strokeDasharray="3 2" />
                <text x="72" y="46" textAnchor="middle" fontSize="9.5" fontWeight="700" fill="#0F766E">4 layers</text>
                <text x="148" y="66" textAnchor="middle" fontSize="9" fontWeight="700" fill="#E11D48">Punch</text>
                <text x="148" y="78" textAnchor="middle" fontSize="9" fontWeight="700" fill="#E11D48">outer</text>
              </>
            )}
          </svg>
          <span className="text-[11px] font-semibold text-slate-500">
            Thick teal edge = Folded crease · Red dashed = Scissors cut
          </span>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          {r.options.map((opt) => (
            <button
              key={opt.id}
              type="button"
              onClick={() => {
                onMarkMove();
                if (opt.id === r.answer) {
                  onDiscovery(r.way, `Unfolded perfectly! ${opt.label}!`);
                  if (foldRound < 2) setFoldRound((foldRound + 1) as 0 | 1 | 2);
                } else {
                  onNudge('Trace the dashed mirror lines carefully — where does the cut reflect when opened?', 'thinking');
                }
              }}
              className="tactile-btn rounded-2xl border-2 border-slate-200 bg-white p-4 flex flex-col items-center gap-2 hover:border-[#0D9488]"
            >
              {renderPreviewSvg(opt.id)}
              <span className="text-xs font-bold text-[#1E293B] text-center">{opt.label}</span>
            </button>
          ))}
        </div>
      </div>
    );
  }

  // ---------------- 10. GRID ROUTES (#54) ----------------
  if (mode === 'grid_routes') {
    const cols = 3;
    const rows = 2;
    const [cr, cc] = routePts[routePts.length - 1];
    const pascal = [
      [1, 1, 1, 1],
      [1, 2, 3, 4],
      [1, 3, 6, 10],
    ];

    const stepGrid = (dr: number, dc: number) => {
      onMarkMove();
      const nr = cr + dr;
      const nc = cc + dc;
      if (nr > rows || nc > cols) return;
      soundFx.pop();
      const next: [number, number][] = [...routePts, [nr, nc]];
      setRoutePts(next);
      if (nr === rows && nc === cols) {
        const key = next.map(([r, c]) => `${r}${c}`).join('-');
        if (!tracedRouteKeys.includes(key)) {
          const updated = [...tracedRouteKeys, key];
          setTracedRouteKeys(updated);
          setTracedRoutePolys((prev) => [...prev, next]);
          if (updated.length === 3) {
            onDiscovery('Traced 3 shortest routes', 'Great! You traced 3 distinct shortest routes! Now lock in the grand total of routes!');
          }
        }
        setTimeout(() => setRoutePts([[0, 0]]), 400);
      }
    };

    const sp = 72;
    const pd = 30;

    return (
      <div className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2 text-xs font-mono">
          <span>Routes traced: <strong>{tracedRouteKeys.length} / 3</strong></span>
          <button
            type="button"
            onClick={() => {
              onMarkMove();
              setShowPascal((v) => !v);
            }}
            className="min-h-[40px] px-3.5 py-1.5 rounded-xl border border-[#0D9488]/40 bg-[#CCFBF1]/30 text-[#0F766E] font-sans font-semibold"
          >
            {showPascal ? 'Hide Corner Counts' : 'Show Corner-Sum Helper'}
          </button>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 items-center">
          <div className="space-y-3">
            <svg viewBox="0 0 280 205" className="w-64 h-48 mx-auto select-none">
              {Array.from({ length: rows + 1 }).map((_, r) => (
                <line key={`hr-${r}`} x1={pd} y1={pd + r * sp} x2={pd + cols * sp} y2={pd + r * sp} stroke="#CBD5E1" strokeWidth="3" />
              ))}
              {Array.from({ length: cols + 1 }).map((_, c) => (
                <line key={`vc-${c}`} x1={pd + c * sp} y1={pd} x2={pd + c * sp} y2={pd + rows * sp} stroke="#CBD5E1" strokeWidth="3" />
              ))}
              {/* Faint amber ghost trails of already-traced routes */}
              {tracedRoutePolys.map((poly, pi) => (
                <polyline
                  key={`ghost-${pi}`}
                  points={poly.map(([r, c]) => `${pd + c * sp},${pd + r * sp}`).join(' ')}
                  fill="none"
                  stroke="#D97706"
                  strokeOpacity="0.28"
                  strokeWidth="4"
                  strokeDasharray="5 4"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
              ))}
              {/* Active route */}
              {routePts.slice(0, -1).map(([r1, c1], i) => {
                const [r2, c2] = routePts[i + 1];
                return (
                  <line
                    key={i}
                    x1={pd + c1 * sp}
                    y1={pd + r1 * sp}
                    x2={pd + c2 * sp}
                    y2={pd + r2 * sp}
                    stroke="#0D9488"
                    strokeWidth="6"
                    strokeLinecap="round"
                  />
                );
              })}
              {Array.from({ length: rows + 1 }).map((_, r) =>
                Array.from({ length: cols + 1 }).map((__, c) => {
                  const isCur = r === cr && c === cc;
                  const canStepHere = (r === cr && c === cc + 1) || (r === cr + 1 && c === cc);
                  return (
                    <g
                      key={`pt-${r}-${c}`}
                      onClick={() => {
                        if (canStepHere) stepGrid(r - cr, c - cc);
                      }}
                      className={canStepHere ? 'cursor-pointer' : ''}
                    >
                      {canStepHere && (
                        <circle
                          cx={pd + c * sp}
                          cy={pd + r * sp}
                          r={15}
                          fill="#FEF3C7"
                          stroke="#D97706"
                          strokeWidth="2"
                          strokeDasharray="3 2"
                        />
                      )}
                      <circle
                        cx={pd + c * sp}
                        cy={pd + r * sp}
                        r={isCur ? 11 : 7.5}
                        fill={isCur ? '#0D9488' : r === rows && c === cols ? '#D97706' : '#FFFFFF'}
                        stroke="#1E293B"
                        strokeWidth="2.2"
                      />
                      {showPascal && (
                        <text x={pd + c * sp + 12} y={pd + r * sp - 10} fontSize="12" fontWeight="700" fill="#0F766E" fontFamily="JetBrains Mono, monospace">
                          {pascal[r][c]}
                        </text>
                      )}
                    </g>
                  );
                }),
              )}
            </svg>

            <div className="flex justify-center gap-2">
              <button type="button" onClick={() => stepGrid(0, 1)} disabled={cc >= cols} className="tactile-btn min-h-[44px] px-4 rounded-xl bg-[#1E293B] text-white text-xs font-semibold disabled:opacity-40">
                Step Right →
              </button>
              <button type="button" onClick={() => stepGrid(1, 0)} disabled={cr >= rows} className="tactile-btn min-h-[44px] px-4 rounded-xl bg-[#1E293B] text-white text-xs font-semibold disabled:opacity-40">
                Step Down ↓
              </button>
              <button type="button" onClick={() => setRoutePts([[0, 0]])} className="tactile-btn min-h-[44px] px-3 rounded-xl border border-slate-300 bg-white text-xs font-semibold">
                Reset
              </button>
            </div>
            <p className="text-[11px] text-slate-500 text-center">
              Tap glowing amber corners right on the grid (or use the step buttons) to trace routes!
            </p>
          </div>

          <div className="space-y-3">
            <TactileDialStepper
              label="Total Shortest Routes"
              value={routeTotalGuess}
              unit="routes"
              min={1}
              max={20}
              smallStep={1}
              bigStep={2}
              quickPicks={[6, 8, 10, 12, 15]}
              onChange={(n) => {
                onMarkMove();
                soundFx.tap();
                setRouteTotalGuess(n);
              }}
              helperText="At each corner, add routes coming from the Left + Above."
            />
            <button
              type="button"
              onClick={() => {
                onMarkMove();
                if (routeTotalGuess === 10) {
                  onDiscovery('Total = 10 shortest routes', 'Exact! Pascal’s corner counts reach 4 + 6 = 10 shortest routes!');
                } else {
                  onNudge('Toggle "Show Corner-Sum Helper" and add incoming routes at each corner!', 'thinking');
                }
              }}
              className="w-full tactile-btn min-h-[46px] px-5 rounded-xl bg-[#0D9488] text-white text-sm font-semibold inline-flex items-center justify-center gap-2"
            >
              <Check className="w-4 h-4" />
              <span>Check Grand Total ({routeTotalGuess})</span>
            </button>
          </div>
        </div>
      </div>
    );
  }

  // ---------------- 11. A PERFECT MATCH (#56) ----------------
  if (mode === 'matchbox_3d') {
    const label = `${matchEnd}-first · ${matchUp}`;
    return (
      <div className="space-y-5">
        <div className="bg-[#F3F2EE]/80 rounded-2xl p-5 flex flex-col items-center gap-2">
          <svg
            viewBox="0 0 380 128"
            className="w-full max-w-md h-auto select-none"
            aria-label={`Matchbox tray with ${matchEnd} end leading and ${matchUp} ready to slide into sleeve`}
          >
            {/* Isometric-style Matchbox Tray (Left) */}
            <g key={`${matchEnd}-${matchUp}`} className="animate-tile-pop">
              {/* Top face: open hollow tray if Upright, flat closed base if Upside-Down */}
              <polygon
                points="24,42 146,42 164,28 42,28"
                fill={matchUp === 'Upright' ? '#E2E8F0' : '#FDE68A'}
                stroke="#1E293B"
                strokeWidth="2.3"
                strokeLinejoin="round"
              />
              {matchUp === 'Upright' && (
                <polygon
                  points="34,39 140,39 152,31 46,31"
                  fill="#CBD5E1"
                  stroke="#475569"
                  strokeWidth="1.4"
                />
              )}
              {/* Front wall of tray */}
              <rect
                x="24"
                y="42"
                width="122"
                height="46"
                rx="2"
                fill={matchUp === 'Upright' ? '#FFFFFF' : '#FEF3C7'}
                stroke="#1E293B"
                strokeWidth="2.3"
              />
              {/* Back end cap badge (left strip) */}
              <rect
                x="24"
                y="42"
                width="16"
                height="46"
                fill={matchEnd === 'Red' ? '#BAE6FD' : '#FECDD3'}
                stroke="#1E293B"
                strokeWidth="2"
              />
              {/* Leading right end cap (angled 3D end!) */}
              <polygon
                points="146,42 164,28 164,74 146,88"
                fill={matchEnd === 'Red' ? '#E11D48' : '#0284C7'}
                stroke="#1E293B"
                strokeWidth="2.3"
                strokeLinejoin="round"
              />
              <text x="88" y="69" textAnchor="middle" fontSize="11" fontWeight="700" fill="#1E293B" fontFamily="JetBrains Mono, monospace">
                {matchUp}
              </text>
              <text x="88" y="108" textAnchor="middle" fontSize="10" fontWeight="700" fill="#475569">
                Lead End: {matchEnd}
              </text>
            </g>

            {/* Slide arrow */}
            <path d="M 176 62 H 204 M 196 54 L 205 62 L 196 70" fill="none" stroke="#0D9488" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" />

            {/* Outer Matchbox Sleeve (Right) */}
            <g>
              {/* Top of sleeve */}
              <polygon points="222,36 338,36 356,22 240,22" fill="#FEF3C7" stroke="#1E293B" strokeWidth="2.3" strokeLinejoin="round" />
              {/* Open hollow left mouth of sleeve */}
              <polygon points="222,36 240,22 240,76 222,92" fill="#334155" stroke="#1E293B" strokeWidth="2.3" strokeLinejoin="round" />
              {/* Front face of sleeve with vintage pebblepond label */}
              <rect x="222" y="36" width="116" height="56" rx="2" fill="#FDE68A" stroke="#1E293B" strokeWidth="2.3" />
              <rect x="234" y="45" width="92" height="30" rx="4" fill="#FFFFFF" stroke="#D97706" strokeWidth="1.8" />
              <text x="280" y="64" textAnchor="middle" fontSize="10" fontWeight="800" fill="#92400E" fontFamily="JetBrains Mono, monospace">
                MATCHES
              </text>
              {/* Striker strip on right edge */}
              <polygon points="338,36 356,22 356,78 338,92" fill="#92400E" stroke="#1E293B" strokeWidth="2.3" strokeLinejoin="round" />
              <text x="284" y="108" textAnchor="middle" fontSize="10" fontWeight="700" fill="#92400E">
                Matchbox Sleeve
              </text>
            </g>
          </svg>
        </div>

        <div className="flex flex-wrap justify-center gap-2.5">
          <button
            type="button"
            onClick={() => {
              onMarkMove();
              soundFx.tap();
              setMatchEnd((e) => (e === 'Red' ? 'Blue' : 'Red'));
            }}
            className="tactile-btn min-h-[46px] px-4 rounded-xl border border-slate-300 bg-white text-xs font-bold text-[#1E293B]"
          >
            Flip End-to-End ({matchEnd} leads)
          </button>
          <button
            type="button"
            onClick={() => {
              onMarkMove();
              soundFx.tap();
              setMatchUp((u) => (u === 'Upright' ? 'Upside-Down' : 'Upright'));
            }}
            className="tactile-btn min-h-[46px] px-4 rounded-xl border border-slate-300 bg-white text-xs font-bold text-[#1E293B]"
          >
            Flip Upside-Down ({matchUp})
          </button>
        </div>

        <div className="flex justify-center">
          <button
            type="button"
            onClick={() => {
              onMarkMove();
              onDiscovery(label, `Slid smoothly in! Logged orientation: ${label}!`);
            }}
            className="tactile-btn min-h-[48px] px-7 rounded-xl bg-[#0D9488] text-white text-sm font-semibold hover:bg-[#0F766E] inline-flex items-center gap-2"
          >
            <Check className="w-4 h-4" />
            <span>Slide Tray Into Sleeve</span>
          </button>
        </div>
      </div>
    );
  }

  // ---------------- 12. HALF AND HALF (#59) ----------------
  if (mode === 'half_and_half') {
    const size = 4;

    const checkHalf = () => {
      onMarkMove();
      if (markedCells.size !== 8) {
        onNudge(`Shade EXACTLY 8 squares (half of 16) — you currently shaded ${markedCells.size}.`, 'thinking');
        return;
      }
      const whiteCells = new Set<string>();
      for (let r = 0; r < size; r++) {
        for (let c = 0; c < size; c++) {
          const k = `${r},${c}`;
          if (!markedCells.has(k)) whiteCells.add(k);
        }
      }
      if (!isConnected(markedCells, size) || !isConnected(whiteCells, size)) {
        onNudge('Both the teal half AND the white half must each be ONE connected shape (touching edge-to-edge)!', 'thinking');
        return;
      }
      const tealCanon = canonicalShapeKey(markedCells);
      const whiteCanon = canonicalShapeKey(whiteCells);
      if (tealCanon !== whiteCanon) {
        onNudge('Both halves have 8 squares, but they are NOT the same shape! Try keeping your cut 180°-symmetric around the centre.', 'thinking');
        return;
      }
      const shortId = `Split-${tealCanon.split(';').map((p) => p.replace(',', '')).join('')}`.slice(0, 48);
      onDiscovery(shortId, 'Perfect congruent half! Both pieces are identical twins!');
      setMarkedCells(new Set());
    };

    const whitePreview = new Set<string>();
    for (let r = 0; r < size; r++) {
      for (let c = 0; c < size; c++) {
        const k = `${r},${c}`;
        if (!markedCells.has(k)) whitePreview.add(k);
      }
    }
    const hasEight = markedCells.size === 8;
    const bothConn = hasEight && isConnected(markedCells, size) && isConnected(whitePreview, size);
    const isCongruent = bothConn && canonicalShapeKey(markedCells) === canonicalShapeKey(whitePreview);

    return (
      <div className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2 text-xs font-mono">
          <div className="flex flex-wrap items-center gap-3">
            <span className={hasEight ? 'text-[#0D9488] font-bold' : 'text-slate-600'}>
              {hasEight ? '✓' : '○'} {markedCells.size}/8 squares
            </span>
            <span className={bothConn ? 'text-[#0D9488] font-bold' : 'text-slate-500'}>
              {bothConn ? '✓' : '○'} Both connected
            </span>
            <span className={isCongruent ? 'text-[#0D9488] font-bold' : 'text-slate-500'}>
              {isCongruent ? '✓' : '○'} Identical twins
            </span>
          </div>
          <button type="button" onClick={() => setMarkedCells(new Set())} className="px-3 py-1 rounded-lg border border-slate-300 bg-white font-sans font-semibold text-slate-700">
            Clear Grid
          </button>
        </div>

        <div className="relative max-w-[244px] mx-auto select-none touch-none">
          <div className="grid grid-cols-4 gap-1.5">
            {[0, 1, 2, 3].map((r) =>
              [0, 1, 2, 3].map((c) => {
                const on = markedCells.has(`${r},${c}`);
                return (
                  <button
                    key={`${r}-${c}`}
                    type="button"
                    onPointerDown={() => startGridPaint(r, c)}
                    onPointerEnter={() => continueGridPaint(r, c)}
                    className={`aspect-square min-h-[54px] rounded-xl border-2 transition-colors ${
                      on ? 'bg-[#0D9488] border-[#0F766E]' : 'bg-white border-slate-300 hover:border-[#0D9488]'
                    }`}
                    aria-label={`Row ${r + 1} Col ${c + 1}`}
                  />
                );
              }),
            )}
          </div>
          {/* 180-degree centre symmetry pin */}
          <div
            className="pointer-events-none absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 w-5 h-5 rounded-full bg-amber-400 border-2 border-slate-900 shadow-sm flex items-center justify-center"
            title="180° rotational symmetry centre"
          >
            <span className="w-1.5 h-1.5 rounded-full bg-slate-900" />
          </div>
        </div>
        <p className="text-center text-[11px] text-slate-500">
          Tap or drag to shade 8 connected squares. Notice the golden centre pin for 180° symmetry!
        </p>

        <div className="flex justify-center">
          <button
            type="button"
            onClick={checkHalf}
            className="tactile-btn min-h-[48px] px-7 rounded-xl bg-[#0D9488] text-white text-sm font-semibold hover:bg-[#0F766E] inline-flex items-center gap-2"
          >
            <Check className="w-4 h-4" />
            <span>Check Congruent Split</span>
          </button>
        </div>
      </div>
    );
  }

  // ---------------- 13. MAZE TARGET 100 (#62) ----------------
  if (mode === 'maze_100') {
    const grid = (puzzle.config.grid as number[][] | undefined) ?? [
      [0, 12, 18, 7],
      [16, 13, 9, 21],
      [8, 19, 14, 11],
      [22, 6, 17, 15],
    ];
    const [curR, curC] = pathCells[pathCells.length - 1];
    const runningSum = pathCells.reduce((acc, [r, c]) => acc + grid[r][c], 0);
    const inPath = (r: number, c: number) => pathCells.some(([pr, pc]) => pr === r && pc === c);

    const tapMaze = (r: number, c: number) => {
      onMarkMove();
      if (pathCells.length > 1) {
        const [prevR, prevC] = pathCells[pathCells.length - 2];
        if (r === prevR && c === prevC) {
          soundFx.tap();
          setPathCells((p) => p.slice(0, -1));
          return;
        }
      }
      if (inPath(r, c)) return;
      if (Math.abs(r - curR) + Math.abs(c - curC) !== 1) {
        onNudge('Step onto a neighbouring room (Up, Down, Left, or Right)!', 'thinking');
        return;
      }
      soundFx.pop();
      const next: [number, number][] = [...pathCells, [r, c]];
      const nextSum = runningSum + grid[r][c];
      setPathCells(next);
      if (r === 3 && c === 3) {
        if (nextSum === 100) {
          onDiscovery(
            next.map(([rr, cc]) => grid[rr][cc]).join('+'),
            'Bullseye! You reached Exit on EXACTLY 100!',
          );
        } else {
          onNudge(`You reached Exit with ${nextSum} instead of 100! Tap previous rooms to step back or Reset.`, 'thinking');
        }
      }
    };

    return (
      <div className="space-y-4">
        <div className="flex items-center justify-between text-xs font-mono">
          <span>
            Running Total:{' '}
            <strong className={runningSum === 100 ? 'text-[#0D9488] text-lg' : runningSum > 100 ? 'text-[#E11D48] text-lg' : 'text-[#1E293B] text-lg'}>
              {runningSum}
            </strong>{' '}
            / 100
          </span>
          <button
            type="button"
            onClick={() => setPathCells([[0, 0]])}
            className="px-3 py-1.5 rounded-lg border border-slate-300 bg-white font-sans font-semibold text-slate-700 inline-flex items-center gap-1"
          >
            <RotateCcw className="w-3.5 h-3.5" /> Reset Path
          </button>
        </div>

        <div className="grid grid-cols-4 gap-2 max-w-xs mx-auto">
          {grid.map((row, r) =>
            row.map((val, c) => {
              const visited = inPath(r, c);
              const isCur = r === curR && c === curC;
              const isAdj = !visited && Math.abs(r - curR) + Math.abs(c - curC) === 1;
              return (
                <button
                  key={`${r}-${c}`}
                  type="button"
                  onClick={() => tapMaze(r, c)}
                  className={`tactile-btn aspect-square min-h-[56px] rounded-xl border-2 font-mono text-base font-bold flex flex-col items-center justify-center ${
                    isCur
                      ? 'border-[#0F766E] bg-[#0D9488] text-white'
                      : visited
                        ? 'border-[#0D9488] bg-[#CCFBF1]/60 text-[#0F766E]'
                        : isAdj
                          ? 'border-[#D97706] bg-[#FEF3C7]/45 text-[#1E293B]'
                          : 'border-slate-200 bg-white text-slate-600'
                  }`}
                >
                  <span>{val}</span>
                  {r === 0 && c === 0 && <span className="text-[9px] font-sans">Start</span>}
                  {r === 3 && c === 3 && <span className="text-[9px] font-sans">Exit</span>}
                </button>
              );
            }),
          )}
        </div>
      </div>
    );
  }

  // ---------------- 14. ALL SQUARE (#77) ----------------
  if (mode === 'no_square') {
    const size = 4;
    const foundSquare = findFirstSquare(markedCells, size);

    return (
      <div className="space-y-4">
        <div className="flex items-center justify-between text-xs font-mono">
          <span>Counters: <strong className={markedCells.size >= 10 && !foundSquare ? 'text-[#0D9488]' : 'text-[#1E293B]'}>{markedCells.size} / 10</strong></span>
          <span className={foundSquare ? 'text-[#E11D48] font-bold' : 'text-[#0F766E] font-semibold'}>
            {foundSquare ? '✗ Square detected (check red dots!)' : '✓ Zero squares so far'}
          </span>
        </div>

        <div className="relative max-w-[248px] mx-auto select-none touch-none">
          <div className="grid grid-cols-4 gap-2">
            {[0, 1, 2, 3].map((r) =>
              [0, 1, 2, 3].map((c) => {
                const k = `${r},${c}`;
                const on = markedCells.has(k);
                const inBadSq = foundSquare?.includes(k) ?? false;
                return (
                  <button
                    key={k}
                    type="button"
                    onPointerDown={() => startGridPaint(r, c)}
                    onPointerEnter={() => continueGridPaint(r, c)}
                    className={`aspect-square min-h-[54px] rounded-xl border-2 flex items-center justify-center transition-colors ${
                      inBadSq
                        ? 'border-[#E11D48] bg-[#FEE2E2]'
                        : on
                          ? 'border-[#0D9488] bg-[#CCFBF1]/45'
                          : 'border-slate-200 bg-white hover:border-slate-400'
                    }`}
                    aria-label={`Row ${r + 1} Col ${c + 1}`}
                  >
                    {on && (
                      <span
                        className={`w-6 h-6 rounded-full animate-tile-pop ${
                          inBadSq ? 'bg-[#E11D48]' : 'bg-[#0D9488]'
                        }`}
                      />
                    )}
                  </button>
                );
              }),
            )}
          </div>
          {/* Red SVG polygon connecting the 4 vertices of any upright OR tilted square */}
          {foundSquare && (
            <svg
              viewBox="0 0 248 248"
              className="pointer-events-none absolute inset-0 w-full h-full"
              aria-hidden="true"
            >
              <polygon
                points={foundSquare
                  .map((k) => {
                    const [r, c] = k.split(',').map(Number);
                    return `${28 + c * 64},${28 + r * 64}`;
                  })
                  .join(' ')}
                fill="#E11D48"
                fillOpacity="0.14"
                stroke="#E11D48"
                strokeWidth="3.2"
                strokeLinejoin="round"
              />
            </svg>
          )}
        </div>

        <div className="flex justify-center gap-2">
          <button
            type="button"
            onClick={() => setMarkedCells(new Set())}
            className="tactile-btn min-h-[46px] px-4 rounded-xl border border-slate-300 bg-white text-xs font-semibold text-slate-700"
          >
            Clear
          </button>
          <button
            type="button"
            onClick={() => {
              onMarkMove();
              if (foundSquare) {
                onNudge('Those 4 red counters form a square (remember tilted squares count too!). Remove or shift one!', 'thinking');
              } else if (markedCells.size >= 10) {
                onDiscovery(
                  `${markedCells.size} counters square-free`,
                  `Astonishing! ${markedCells.size} counters placed on 4×4 with zero upright OR tilted squares!`,
                );
              } else {
                onNudge(`Zero squares so far with ${markedCells.size} counters — keep placing until you reach 10!`, 'thinking');
              }
            }}
            className="tactile-btn min-h-[46px] px-6 rounded-xl bg-[#0D9488] text-white text-sm font-semibold hover:bg-[#0F766E] inline-flex items-center gap-2"
          >
            <Check className="w-4 h-4" />
            <span>Check 10 Counters</span>
          </button>
        </div>
      </div>
    );
  }

  // ---------------- 15. SLEIGH RIDE (#78) ----------------
  if (mode === 'sleigh_ride') {
    const rows = 4;
    const cols = 5;
    const [curR, curC] = pathCells[pathCells.length - 1];
    const dist = (pathCells.length - 1) * 10;
    const inPath = (r: number, c: number) => pathCells.some(([pr, pc]) => pr === r && pc === c);

    const tapIgloo = (r: number, c: number) => {
      onMarkMove();
      if (pathCells.length > 1) {
        const [pr, pc] = pathCells[pathCells.length - 2];
        if (r === pr && c === pc) {
          soundFx.tap();
          setPathCells((p) => p.slice(0, -1));
          return;
        }
      }
      if (inPath(r, c)) return;
      if (Math.abs(r - curR) + Math.abs(c - curC) !== 1) {
        onNudge('Steer Santa’s sleigh to an adjacent igloo (10m away)!', 'thinking');
        return;
      }
      soundFx.pop();
      const next: [number, number][] = [...pathCells, [r, c]];
      setPathCells(next);
      if (next.length === rows * cols) {
        onDiscovery('20 igloos in 190m', 'Ho ho ho! All 20 igloos visited in 19 hops × 10m = 190 metres!');
      }
    };

    return (
      <div className="space-y-4">
        <div className="flex items-center justify-between text-xs font-mono">
          <span>Igloos visited: <strong>{pathCells.length} / 20</strong> · Distance: <strong className="text-[#0F766E]">{dist}m</strong></span>
          <button type="button" onClick={() => setPathCells([[0, 0]])} className="px-3 py-1 rounded-lg border border-slate-300 bg-white font-sans font-semibold text-slate-700">
            Restart Sleigh
          </button>
        </div>

        <div className="grid grid-cols-5 gap-2 max-w-sm mx-auto">
          {Array.from({ length: rows }).map((_, r) =>
            Array.from({ length: cols }).map((__, c) => {
              const stepIdx = pathCells.findIndex(([pr, pc]) => pr === r && pc === c);
              const visited = stepIdx !== -1;
              const isCur = r === curR && c === curC;
              const isAdj = !visited && Math.abs(r - curR) + Math.abs(c - curC) === 1;
              return (
                <button
                  key={`${r}-${c}`}
                  type="button"
                  onClick={() => tapIgloo(r, c)}
                  className={`tactile-btn aspect-square min-h-[50px] rounded-xl border-2 font-mono text-xs font-bold flex flex-col items-center justify-center gap-0.5 ${
                    isCur
                      ? 'border-[#0F766E] bg-[#0D9488] text-white animate-tile-pop'
                      : visited
                        ? 'border-[#0D9488] bg-[#CCFBF1]/60 text-[#0F766E]'
                        : isAdj
                          ? 'border-[#D97706] bg-[#FEF3C7]/45 text-[#1E293B]'
                          : 'border-slate-200 bg-white text-slate-500'
                  }`}
                >
                  <svg viewBox="0 0 36 22" className="w-7 h-4" aria-hidden="true">
                    <path
                      d="M 4 20 C 4 6, 32 6, 32 20 Z"
                      fill={isCur ? '#FEF3C7' : visited ? '#FFFFFF' : '#E0F2FE'}
                      stroke={isCur ? '#FFFFFF' : '#1E293B'}
                      strokeWidth="2"
                    />
                    <path
                      d="M 14 20 V 14 Q 18 11 22 14 V 20"
                      fill={isCur ? '#0F766E' : '#1E293B'}
                    />
                  </svg>
                  <span className="text-[10px] leading-none">{visited ? `#${stepIdx + 1}` : '·'}</span>
                </button>
              );
            }),
          )}
        </div>
      </div>
    );
  }

  // ---------------- 16. PEOPLE IN THE CROWD (#82) ----------------
  const selectedDots = sampleSquare ? CROWD_COUNTS[sampleSquare[0]][sampleSquare[1]] : null;

  return (
    <div className="space-y-4">
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
        {/* Left: Exact 5 columns × 4 rows = 20 squares crowd photo with wooden magnifier highlight */}
        <div className="lg:col-span-7 space-y-2.5">
          <div className="text-xs font-bold text-[#1E293B] text-center">
            1. Tap any square on the 5 × 4 crowd photo (20 squares) to inspect it:
          </div>
          <div className="grid grid-cols-5 gap-1.5 max-w-md mx-auto bg-[#F3F2EE] p-3 rounded-2xl border border-stone-200">
            {CROWD_COUNTS.map((row, r) =>
              row.map((cnt, c) => {
                const active = sampleSquare?.[0] === r && sampleSquare?.[1] === c;
                return (
                  <button
                    key={`${r}-${c}`}
                    type="button"
                    onClick={() => {
                      onMarkMove();
                      soundFx.pop();
                      setSampleSquare([r, c]);
                    }}
                    className={`relative tactile-btn aspect-square min-h-[48px] rounded-xl border-2 p-1 flex flex-wrap gap-0.5 items-center justify-center transition-all ${
                      active
                        ? 'border-amber-500 bg-amber-50 clue-linked-ring z-10'
                        : 'border-stone-300 bg-white hover:border-[#0D9488]'
                    }`}
                    aria-label={`Sample square row ${r + 1} col ${c + 1}`}
                  >
                    <svg viewBox="0 0 32 32" className="w-full h-full" aria-hidden="true">
                      {Array.from({ length: Math.min(9, cnt) }).map((_, i) => {
                        const gx = 6 + (i % 3) * 10 + ((r + c + i) % 2);
                        const gy = 7 + Math.floor(i / 3) * 9;
                        return (
                          <g key={i}>
                            <circle cx={gx} cy={gy - 1.5} r="1.8" fill="#1E293B" />
                            <path d={`M ${gx - 2} ${gy + 3.5} Q ${gx} ${gy + 0.5} ${gx + 2} ${gy + 3.5}`} fill="none" stroke="#1E293B" strokeWidth="1.3" strokeLinecap="round" />
                          </g>
                        );
                      })}
                    </svg>
                    {active && (
                      <span className="absolute -top-2 -right-2 px-1.5 py-0.5 rounded-full bg-amber-500 border border-slate-900 font-mono text-[10px] font-extrabold text-white shadow-sm">
                        {cnt}
                      </span>
                    )}
                  </button>
                );
              }),
            )}
          </div>

          {/* Magnified sample lens panel */}
          <div className="rounded-2xl border border-stone-200 bg-[#FAF9F6] p-3.5 text-center space-y-2 max-w-md mx-auto">
            <div className="flex items-center justify-center gap-2 text-xs font-bold text-[#0F766E]">
              <svg width="22" height="22" viewBox="0 0 28 28" aria-hidden="true">
                <circle cx="11" cy="11" r="7.5" fill="#FEF3C7" stroke="#D97706" strokeWidth="2.4" />
                <line x1="16.8" y1="16.8" x2="24" y2="24" stroke="#92400E" strokeWidth="3.6" strokeLinecap="round" />
              </svg>
              <span>
                {sampleSquare
                  ? `Magnified Square (Row ${sampleSquare[0] + 1}, Col ${sampleSquare[1] + 1}): ${selectedDots} people`
                  : 'Tap any square above to slide the magnifying glass over it'}
              </span>
            </div>
            {selectedDots !== null && (
              <div
                key={`${sampleSquare?.[0]}-${sampleSquare?.[1]}`}
                className="flex flex-wrap items-center justify-center gap-1.5 pt-1 animate-tile-pop"
              >
                {Array.from({ length: selectedDots }).map((_, i) => (
                  <span
                    key={i}
                    className="w-6 h-6 rounded-full bg-[#0D9488] border border-[#1E293B] text-white font-mono text-[10px] font-bold inline-flex items-center justify-center"
                  >
                    {i + 1}
                  </span>
                ))}
              </div>
            )}
          </div>
        </div>

        {/* Right: Bespoke Tactile Crowd Estimate Dial (no raw number input, no auto-fill spoiler!) */}
        <div className="lg:col-span-5 space-y-3">
          <TactileDialStepper
            label="Crowd Estimate"
            value={crowdEst}
            unit="people"
            min={50}
            max={600}
            smallStep={10}
            bigStep={50}
            onChange={(n) => {
              onMarkMove();
              soundFx.tap();
              setCrowdEst(n);
            }}
            helperText={
              selectedDots !== null
                ? `1 square (${selectedDots}) × 20 squares = ?`
                : 'Sample 1 square first, then multiply by 20 squares!'
            }
          />
          <button
            type="button"
            onClick={() => {
              onMarkMove();
              if (!sampleSquare) {
                onNudge('Tap a sample square on the 5×4 grid first so you can count it!', 'thinking');
                return;
              }
              if (crowdEst >= 270 && crowdEst <= 340) {
                onDiscovery(
                  `~${crowdEst} people (${selectedDots}×20)`,
                  `Spot-on sampling! ${selectedDots} people × 20 squares ≈ ${crowdEst} people (actual festival crowd = 304)!`,
                );
              } else {
                onNudge(`Multiply your sample square count (${selectedDots}) by all 20 squares!`, 'thinking');
              }
            }}
            className="w-full tactile-btn min-h-[48px] px-6 rounded-xl bg-[#0D9488] text-white text-sm font-semibold hover:bg-[#0F766E] inline-flex items-center justify-center gap-2"
          >
            <Check className="w-4 h-4" />
            <span>Check Estimate ({crowdEst} people)</span>
          </button>
        </div>
      </div>
    </div>
  );
};
