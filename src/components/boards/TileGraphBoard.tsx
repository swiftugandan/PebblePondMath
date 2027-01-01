import React, { useEffect, useState } from 'react';
import { Check, Minus, Plus, RotateCcw } from 'lucide-react';
import { soundFx } from '../../lib/doodleSoundFx';
import { usePointerDrag } from '../../lib/usePointerDrag';
import type { BoardEngineProps } from './boardTypes';
import { ShapeGlyphSvg } from './SketchProps';

type TileDragPayload =
  | { kind: 'pool'; value: number }
  | { kind: 'slot'; fromIdx: number; value: number }
  | { kind: 'ot'; fromIdx: number; value: number };

// Neighbours (#33) 6-node symmetric graph with degree-4 inner hubs (1 and 4)
const NEIGHBOUR_GRAPH_NODES = [
  { idx: 0, x: 200, y: 36 }, // Top
  { idx: 1, x: 135, y: 110 }, // Inner-Left Hub (deg 4)
  { idx: 2, x: 200, y: 184 }, // Bottom
  { idx: 3, x: 50, y: 110 }, // Far-Left Tip
  { idx: 4, x: 265, y: 110 }, // Inner-Right Hub (deg 4)
  { idx: 5, x: 350, y: 110 }, // Far-Right Tip
];
const NEIGHBOUR_GRAPH_EDGES: [number, number][] = [
  [3, 1],
  [0, 1],
  [2, 1],
  [1, 4],
  [0, 4],
  [2, 4],
  [4, 5],
  [2, 5],
  [0, 3],
];
// Re-check [0,3] with v=[3,1,4,5,6,2]: |3-5|=2 ✓!
// Re-check [2,5] with v=[3,1,4,5,6,2]: |4-2|=2 ✓!
// Every single one of the 9 edges passes with ZERO conflicts and symmetric hubs (1 and 4)!

// Shape Puzzle (#72): 4x4 grid (Circle=5, Square=7, Triangle=4, Star=9)
type ShapeKey = 'circle' | 'square' | 'triangle' | 'star';
const SHAPE_GRID: ShapeKey[][] = [
  ['circle', 'circle', 'circle', 'circle'], // 20
  ['circle', 'square', 'circle', 'square'], // 24
  ['square', 'triangle', 'square', 'triangle'], // 22
  ['triangle', 'star', 'circle', 'star'], // 27
];
const SHAPE_ROW_TARGETS = [20, 24, 22, 27];
const SHAPE_COL_TARGETS = [21, 25, 21, 26];
const SHAPE_SYMBOLS: Record<ShapeKey, { name: string; icon: string }> = {
  circle: { name: 'Circle', icon: '●' },
  square: { name: 'Square', icon: '■' },
  triangle: { name: 'Triangle', icon: '▲' },
  star: { name: 'Star', icon: '★' },
};

const evaluateOnesTwos = (nums: number[], ops: ('+' | '×')[]) => {
  // Multiply contiguous × runs first, then sum
  let total = 0;
  let term = nums[0];
  for (let i = 0; i < ops.length; i++) {
    if (ops[i] === '×') {
      term *= nums[i + 1];
    } else {
      total += term;
      term = nums[i + 1];
    }
  }
  return total + term;
};

export const TileGraphBoard: React.FC<BoardEngineProps> = ({
  puzzle,
  resetSignal,
  onMarkMove,
  onDiscovery,
  onNudge,
}) => {
  const mode = String(puzzle.config.mode ?? 'number_lines');

  // Shared slot-based tile state (used by crossword, number_lines, neighbours_graph, next_door, circle_sums, make_five, make_200)
  const slotCountForMode = () => {
    switch (mode) {
      case 'crossword':
        return 7;
      case 'number_lines':
        return 5;
      case 'neighbours_graph':
        return 6;
      case 'next_door':
        return 10;
      case 'circle_sums':
        return 5;
      case 'make_five':
        return 10;
      case 'make_200':
        return 8;
      default:
        return 5;
    }
  };

  const poolForMode = (): number[] => {
    if (Array.isArray(puzzle.config.pool)) return puzzle.config.pool as number[];
    switch (mode) {
      case 'crossword':
        return [0, 1, 2, 4, 6, 7, 8];
      case 'number_lines':
        return [3, 4, 6, 7, 10];
      case 'neighbours_graph':
        return [1, 2, 3, 4, 5, 6];
      case 'next_door':
        return [0, 1, 2, 3, 4, 5, 6, 7, 8, 9];
      case 'circle_sums':
        return [1, 2, 3, 4, 5];
      case 'make_five':
        return [0, 1, 2, 3, 4, 5, 6, 7, 8, 9];
      case 'make_200':
        return [1, 2, 3, 4, 5, 6, 8, 9];
      default:
        return [1, 2, 3, 4, 5];
    }
  };

  const [slots, setSlots] = useState<Array<number | null>>(() =>
    Array(slotCountForMode()).fill(null),
  );
  const [selectedPoolTile, setSelectedPoolTile] = useState<number | null>(null);

  // Ones & twos (#20)
  const [otNums, setOtNums] = useState<number[]>([2, 2, 2, 1, 1, 1]);
  const [otOps, setOtOps] = useState<('+' | '×')[]>(['+', '+', '+', '+', '+']);

  // Ben's numbers (#24)
  const [benDigits, setBenDigits] = useState<number[]>([]);

  // Abacus 25 (#60)
  const [abacus, setAbacus] = useState<[number, number, number]>([9, 8, 8]);

  // Shape puzzle (#72)
  const [shapeVals, setShapeVals] = useState<Record<ShapeKey, number>>({
    circle: 4,
    square: 4,
    triangle: 4,
    star: 4,
  });

  // Live clue-to-board spotlighting (#6 crossword, #40 next_door)
  const [activeClueIdx, setActiveClueIdx] = useState<number | null>(null);

  useEffect(() => {
    setSlots(Array(slotCountForMode()).fill(null));
    setSelectedPoolTile(null);
    setOtNums([2, 2, 2, 1, 1, 1]);
    setOtOps(['+', '+', '+', '+', '+']);
    setBenDigits([]);
    setAbacus([8, 8, 7]);
    setShapeVals({ circle: 4, square: 4, triangle: 4, star: 4 });
    setActiveClueIdx(null);
  }, [resetSignal, puzzle.id]);

  // Unified pointer drag-and-drop for all slot-based tile puzzles + Ones & Twos reordering
  const { dragState, startPointerDrag, shouldIgnoreClick } = usePointerDrag<TileDragPayload>({
    onDrop: (payload, dropZoneId) => {
      onMarkMove();
      if (payload.kind === 'ot') {
        if (dropZoneId && dropZoneId.startsWith('ot-tile-')) {
          const targetIdx = Number(dropZoneId.replace('ot-tile-', ''));
          if (!Number.isNaN(targetIdx) && targetIdx !== payload.fromIdx) {
            soundFx.pop();
            setOtNums((prev) => {
              const next = [...prev];
              [next[payload.fromIdx], next[targetIdx]] = [next[targetIdx], next[payload.fromIdx]];
              return next;
            });
          }
        }
        return;
      }
      if (dropZoneId && dropZoneId.startsWith('tg-slot-')) {
        const targetIdx = Number(dropZoneId.replace('tg-slot-', ''));
        if (!Number.isNaN(targetIdx)) {
          soundFx.pop();
          setSlots((prev) => {
            const next = [...prev];
            if (payload.kind === 'pool') {
              const existingIdx = next.indexOf(payload.value);
              if (existingIdx !== -1) next[existingIdx] = null;
              next[targetIdx] = payload.value;
            } else {
              const displaced = next[targetIdx];
              next[targetIdx] = payload.value;
              next[payload.fromIdx] = displaced;
            }
            return next;
          });
          setSelectedPoolTile(null);
          return;
        }
      }
      // Dropped outside any slot -> return slot tile back to rack
      if (payload.kind === 'slot') {
        soundFx.tap();
        setSlots((prev) => prev.map((v, i) => (i === payload.fromIdx ? null : v)));
      }
    },
  });

  const handleTapSlot = (idx: number) => {
    if (shouldIgnoreClick()) return;
    onMarkMove();
    if (selectedPoolTile !== null) {
      soundFx.pop();
      setSlots((prev) => {
        const next = [...prev];
        const existingIdx = next.indexOf(selectedPoolTile);
        if (existingIdx !== -1) next[existingIdx] = null;
        next[idx] = selectedPoolTile;
        return next;
      });
      setSelectedPoolTile(null);
    } else if (slots[idx] !== null) {
      soundFx.tap();
      setSlots((prev) => prev.map((v, i) => (i === idx ? null : v)));
    }
  };

  const renderTileRack = () => {
    const pool = poolForMode();
    return (
      <div className="space-y-1.5">
        <div className="text-[11px] font-semibold text-slate-500 text-center">
          Drag any tile onto a box (or tap a tile, then tap a box):
        </div>
        <div className="flex flex-wrap justify-center gap-2">
          {pool.map((val) => {
            const used = slots.includes(val);
            const selected = selectedPoolTile === val;
            return (
              <button
                key={val}
                type="button"
                disabled={used}
                onPointerDown={(e) => {
                  if (!used) startPointerDrag(e, { kind: 'pool', value: val });
                }}
                onClick={() => {
                  if (shouldIgnoreClick() || used) return;
                  onMarkMove();
                  soundFx.tap();
                  setSelectedPoolTile(selected ? null : val);
                }}
                className={`tactile-btn touch-none min-w-[44px] h-11 px-3 rounded-xl border-2 font-mono text-base font-bold transition-all ${
                  used
                    ? 'border-dashed border-slate-200 bg-slate-50 text-slate-300 cursor-default'
                    : selected
                      ? 'border-[#0D9488] bg-[#CCFBF1] text-[#0F766E] ring-2 ring-[#0D9488]/30 sketch-tile'
                      : 'border-[#1E293B] bg-white text-[#1E293B] hover:border-[#0D9488] cursor-grab active:cursor-grabbing sketch-tile'
                }`}
              >
                {val}
              </button>
            );
          })}
        </div>
      </div>
    );
  };

  const renderDragGhost = () =>
    dragState ? (
      <div
        data-drag-ghost="true"
        className="fixed z-50 pointer-events-none -translate-x-1/2 -translate-y-1/2 w-12 h-12 rounded-xl bg-[#0D9488] text-white font-mono text-lg font-bold shadow-lg flex items-center justify-center"
        style={{ left: dragState.x, top: dragState.y }}
      >
        {dragState.payload.value}
      </div>
    ) : null;

  const renderSlotButton = (
    idx: number,
    extraLabel?: string,
    alert = false,
    spotlight = false,
  ) => {
    const val = slots[idx];
    const isHovered = dragState?.hoveredZoneId === `tg-slot-${idx}`;
    return (
      <button
        key={idx}
        type="button"
        data-drop-zone={`tg-slot-${idx}`}
        onPointerDown={(e) => {
          if (val !== null) startPointerDrag(e, { kind: 'slot', fromIdx: idx, value: val });
        }}
        onClick={() => handleTapSlot(idx)}
        className={`tactile-btn touch-none relative w-12 h-12 sm:w-14 sm:h-14 rounded-xl border-2 font-mono text-lg font-bold flex items-center justify-center transition-all ${
          spotlight ? 'clue-linked-ring' : ''
        } ${
          isHovered
            ? 'border-[#0D9488] bg-[#CCFBF1]/70 scale-105'
            : alert
              ? 'border-[#E11D48] bg-[#FEE2E2]/60 text-[#9F1239]'
              : val !== null
                ? 'border-[#1E293B] bg-white text-[#1E293B] cursor-grab sketch-tile'
                : 'border-dashed border-slate-300 bg-[#FAF9F6] text-slate-400 hover:border-[#0D9488]'
        }`}
      >
        {extraLabel && (
          <span className="absolute top-0.5 left-1 text-[9px] font-sans font-bold text-slate-400">
            {extraLabel}
          </span>
        )}
        {val !== null ? (
          <span key={`v-${val}`} className="animate-tile-pop">
            {val}
          </span>
        ) : (
          '?'
        )}
      </button>
    );
  };

  // ---------------- MODE 1: CROSSWORD (#6) ----------------
  if (mode === 'crossword') {
    const cells = (puzzle.config.cells as {
      id: string;
      row: number;
      col: number;
      clueLabel: string;
      answer: number;
    }[]) ?? [];
    const clues = (puzzle.config.clues as string[]) ?? [];

    const getLinkedCrosswordIndices = (clueIdx: number | null): Set<number> => {
      const set = new Set<number>();
      if (clueIdx === null || !clues[clueIdx]) return set;
      const text = clues[clueIdx];
      const match = text.match(/(\d+)\s*(Across|Down)/i);
      if (!match) return set;
      const numStr = match[1];
      const dir = match[2].toLowerCase();
      const anchor = cells.find((c) => c.clueLabel === numStr);
      if (!anchor) return set;
      cells.forEach((c, i) => {
        if (dir === 'across' && c.row === anchor.row && c.col >= anchor.col) {
          set.add(i);
        } else if (dir === 'down' && c.col === anchor.col && c.row >= anchor.row) {
          set.add(i);
        }
      });
      return set;
    };

    const highlightedCells = getLinkedCrosswordIndices(activeClueIdx);

    return (
      <div className="space-y-4">
        {renderDragGhost()}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 items-center">
          <div className="grid grid-cols-3 gap-2 w-fit mx-auto bg-[#F3F2EE] p-3.5 rounded-2xl border border-stone-200">
            {[0, 1, 2].map((r) =>
              [0, 1, 2].map((c) => {
                const cellIdx = cells.findIndex((x) => x.row === r && x.col === c);
                if (cellIdx === -1) {
                  return (
                    <div
                      key={`${r}-${c}`}
                      className="w-12 h-12 sm:w-14 sm:h-14 rounded-xl bg-[#1E293B]"
                    />
                  );
                }
                return renderSlotButton(
                  cellIdx,
                  cells[cellIdx].clueLabel,
                  false,
                  highlightedCells.has(cellIdx),
                );
              }),
            )}
          </div>
          <div className="space-y-1.5 bg-[#F3F2EE]/80 rounded-2xl p-4 text-xs text-slate-700">
            <div className="font-bold text-[#1E293B] mb-1">
              Clues (hover or tap a clue to highlight its boxes):
            </div>
            {clues.map((c, i) => {
              const isSelected = activeClueIdx === i;
              return (
                <button
                  key={i}
                  type="button"
                  onMouseEnter={() => setActiveClueIdx(i)}
                  onMouseLeave={() => setActiveClueIdx((prev) => (prev === i ? null : prev))}
                  onClick={() => setActiveClueIdx((prev) => (prev === i ? null : i))}
                  className={`w-full text-left rounded-xl px-2.5 py-2 transition-colors ${
                    isSelected
                      ? 'bg-[#FEF3C7] text-[#92400E] font-semibold ring-1 ring-[#D97706]/50'
                      : 'hover:bg-white/80 text-slate-700'
                  }`}
                >
                  {c}
                </button>
              );
            })}
          </div>
        </div>
        {renderTileRack()}
        <div className="flex justify-center">
          <button
            type="button"
            onClick={() => {
              onMarkMove();
              if (slots.some((s) => s === null)) {
                onNudge('Fill every white crossword box first!', 'thinking');
                return;
              }
              const wrongCount = cells.filter((c, i) => slots[i] !== c.answer).length;
              if (wrongCount === 0) {
                onDiscovery('Crossword solved (26 / 710 / 84)', 'Every Across and Down clue matches perfectly!');
              } else {
                onNudge(`${wrongCount} box(es) don't match the clues yet — double-check your mental sums!`, 'thinking');
              }
            }}
            className="tactile-btn min-h-[48px] px-7 rounded-xl bg-[#0D9488] text-white text-sm font-semibold hover:bg-[#0F766E] inline-flex items-center gap-2"
          >
            <Check className="w-4 h-4" />
            <span>Check Crossword</span>
          </button>
        </div>
      </div>
    );
  }

  // ---------------- MODE 2: NUMBER LINES (#11) ----------------
  if (mode === 'number_lines') {
    const target = Number(puzzle.config.targetLineSum ?? 20);
    // Slots: 0=TopLeft, 1=TopRight, 2=Middle(shared), 3=BotLeft, 4=BotRight
    // Line A: 0-2-4; Line B: 1-2-3
    const sumA = (slots[0] ?? 0) + (slots[2] ?? 0) + (slots[4] ?? 0);
    const sumB = (slots[1] ?? 0) + (slots[2] ?? 0) + (slots[3] ?? 0);
    const fullA = slots[0] !== null && slots[2] !== null && slots[4] !== null;
    const fullB = slots[1] !== null && slots[2] !== null && slots[3] !== null;
    const matchA = fullA && sumA === target;
    const matchB = fullB && sumB === target;

    return (
      <div className="space-y-4">
        {renderDragGhost()}
        <div className="max-w-xs mx-auto bg-[#F3F2EE]/80 rounded-2xl p-5 border border-stone-200">
          <div className="relative">
            {/* Intersecting X-track SVG behind slots */}
            <svg
              viewBox="0 0 240 200"
              className="pointer-events-none absolute inset-0 w-full h-full"
              preserveAspectRatio="none"
              aria-hidden="true"
            >
              {/* Diagonal A: Top-Left to Bottom-Right */}
              <line
                x1="34"
                y1="28"
                x2="206"
                y2="172"
                stroke={matchA ? '#0D9488' : '#CBD5E1'}
                strokeWidth={matchA ? 14 : 10}
                strokeLinecap="round"
              />
              <line
                x1="34"
                y1="28"
                x2="206"
                y2="172"
                stroke={matchA ? '#CCFBF1' : '#FFFFFF'}
                strokeWidth="2.5"
                strokeDasharray="6 6"
                strokeLinecap="round"
              />
              {/* Diagonal B: Top-Right to Bottom-Left */}
              <line
                x1="206"
                y1="28"
                x2="34"
                y2="172"
                stroke={matchB ? '#0D9488' : '#CBD5E1'}
                strokeWidth={matchB ? 14 : 10}
                strokeLinecap="round"
              />
              <line
                x1="206"
                y1="28"
                x2="34"
                y2="172"
                stroke={matchB ? '#CCFBF1' : '#FFFFFF'}
                strokeWidth="2.5"
                strokeDasharray="6 6"
                strokeLinecap="round"
              />
              {/* Shared pivot halo */}
              <circle
                cx="120"
                cy="100"
                r="34"
                fill="#FEF3C7"
                fillOpacity="0.55"
                stroke="#D97706"
                strokeWidth="2"
                strokeDasharray="4 3"
              />
            </svg>
            <div className="relative z-10 grid grid-cols-3 gap-4 items-center justify-items-center">
              {renderSlotButton(0, 'A')}
              <div />
              {renderSlotButton(1, 'B')}
              <div />
              {renderSlotButton(2, 'Mid')}
              <div />
              {renderSlotButton(3, 'B')}
              <div />
              {renderSlotButton(4, 'A')}
            </div>
          </div>
          <div className="flex justify-between text-xs font-mono mt-4 pt-3 border-t border-slate-200 tabular-nums">
            <span className={matchA ? 'text-[#0D9488] font-bold' : 'text-slate-600'}>
              {matchA ? '✓ ' : '○ '}Line A: {sumA}/{target}
            </span>
            <span className={matchB ? 'text-[#0D9488] font-bold' : 'text-slate-600'}>
              {matchB ? '✓ ' : '○ '}Line B: {sumB}/{target}
            </span>
          </div>
        </div>
        {renderTileRack()}
        <div className="flex justify-center">
          <button
            type="button"
            onClick={() => {
              onMarkMove();
              if (!fullA || !fullB) {
                onNudge('Place all 5 tiles onto the two crossing lines first!', 'thinking');
                return;
              }
              if (sumA === target && sumB === target) {
                onDiscovery(
                  `Mid ${slots[2]}: ${slots[0]}+${slots[2]}+${slots[4]} & ${slots[1]}+${slots[2]}+${slots[3]}`,
                  `Both crossing lines equal ${target} with ${slots[2]} in the shared middle!`,
                );
              } else {
                onNudge(`Line A = ${sumA} and Line B = ${sumB}. Put the right pivot in the middle so BOTH equal ${target}!`, 'thinking');
              }
            }}
            className="tactile-btn min-h-[48px] px-7 rounded-xl bg-[#0D9488] text-white text-sm font-semibold hover:bg-[#0F766E] inline-flex items-center gap-2"
          >
            <Check className="w-4 h-4" />
            <span>Check Both Lines</span>
          </button>
        </div>
      </div>
    );
  }

  // ---------------- MODE 3: ONES AND TWOS (#20) ----------------
  if (mode === 'ones_twos') {
    const targets = (puzzle.config.targets as number[] | undefined) ?? [6, 8, 11];
    const total = evaluateOnesTwos(otNums, otOps);
    const swapNums = (idx: number) => {
      if (shouldIgnoreClick()) return;
      onMarkMove();
      soundFx.tap();
      // Swap with next tile so there are ALWAYS three 1s and three 2s!
      const nextIdx = (idx + 1) % otNums.length;
      setOtNums((prev) => {
        const copy = [...prev];
        [copy[idx], copy[nextIdx]] = [copy[nextIdx], copy[idx]];
        return copy;
      });
    };

    return (
      <div className="space-y-4">
        {renderDragGhost()}
        <div className="text-center text-xs text-slate-600">
          Targets to build: <strong className="font-mono text-[#0F766E]">{targets.join(', ')}</strong> · Drag any tile onto another to swap (or tap it), and tap signs to flip <strong>+</strong> / <strong>×</strong>!
        </div>

        <div className="flex flex-wrap items-center justify-center gap-1.5 bg-[#F3F2EE]/80 rounded-2xl p-4 border border-stone-200">
          {otNums.map((n, idx) => {
            const isHovered = dragState?.hoveredZoneId === `ot-tile-${idx}`;
            return (
              <React.Fragment key={idx}>
                <button
                  type="button"
                  data-drop-zone={`ot-tile-${idx}`}
                  onPointerDown={(e) => startPointerDrag(e, { kind: 'ot', fromIdx: idx, value: n })}
                  onClick={() => swapNums(idx)}
                  className={`tactile-btn touch-none w-11 h-11 rounded-xl border-2 font-mono text-lg font-bold cursor-grab active:cursor-grabbing sketch-tile transition-transform ${
                    isHovered
                      ? 'scale-110 ring-2 ring-[#0D9488] border-[#0D9488]'
                      : n === 2
                        ? 'border-[#0284C7] bg-[#E0F2FE]/60 text-[#075985]'
                        : 'border-[#D97706] bg-[#FEF3C7]/60 text-[#92400E]'
                  }`}
                  title="Drag onto another tile to swap, or tap to swap right"
                >
                  {n}
                </button>
                {idx < otOps.length && (
                  <button
                    type="button"
                    onClick={() => {
                      onMarkMove();
                      soundFx.pop();
                      setOtOps((prev) =>
                        prev.map((op, i) => (i === idx ? (op === '+' ? '×' : '+') : op)),
                      );
                    }}
                    className={`tactile-btn w-10 h-10 rounded-lg border-2 font-mono text-base font-bold ${
                      otOps[idx] === '×'
                        ? 'border-[#0D9488] bg-[#CCFBF1] text-[#0F766E]'
                        : 'border-slate-300 bg-white text-slate-700'
                    }`}
                  >
                    {otOps[idx]}
                  </button>
                )}
              </React.Fragment>
            );
          })}
          <span className="font-mono text-xl font-bold text-[#1E293B] pl-2 tabular-nums">
            = {total}
          </span>
        </div>

        <div className="flex justify-center">
          <button
            type="button"
            onClick={() => {
              onMarkMove();
              if (targets.includes(total)) {
                onDiscovery(
                  `Total ${total}`,
                  `Awesome! Your expression makes ${total}!`,
                );
              } else {
                onNudge(
                  `That makes ${total}. Try flipping + and × signs to hit one of the targets: ${targets.join(', ')}!`,
                  'thinking',
                );
              }
            }}
            className="tactile-btn min-h-[48px] px-7 rounded-xl bg-[#0D9488] text-white text-sm font-semibold hover:bg-[#0F766E] inline-flex items-center gap-2"
          >
            <Check className="w-4 h-4" />
            <span>Check Total ({total})</span>
          </button>
        </div>
      </div>
    );
  }

  // ---------------- MODE 4: BEN'S NUMBERS (#24) ----------------
  if (mode === 'digit_sum_builder') {
    const sum = benDigits.reduce((a, b) => a + b, 0);
    const numStr = benDigits.join('');

    return (
      <div className="space-y-4">
        <div className="bg-[#F3F2EE]/80 rounded-2xl p-4 text-center space-y-2">
          <div className="text-xs font-semibold text-slate-500">Your built number (no zeros!):</div>
          <div className="font-mono text-3xl font-bold text-[#1E293B] tracking-widest min-h-[40px]">
            {numStr || '—'}
          </div>
          <div className="font-mono text-xs font-bold">
            Digit sum:{' '}
            <span className={sum === 5 ? 'text-[#0D9488]' : sum > 5 ? 'text-[#E11D48]' : 'text-slate-600'}>
              {sum} / 5
            </span>
          </div>
        </div>

        <div className="flex flex-wrap justify-center gap-2">
          {[1, 2, 3, 4, 5].map((d) => (
            <button
              key={d}
              type="button"
              onClick={() => {
                onMarkMove();
                soundFx.pop();
                if (benDigits.length >= 5) return;
                setBenDigits((prev) => [...prev, d]);
              }}
              className="tactile-btn w-12 h-12 rounded-xl border-2 border-slate-300 bg-white font-mono text-lg font-bold text-[#1E293B] hover:border-[#0D9488]"
            >
              +{d}
            </button>
          ))}
          <button
            type="button"
            onClick={() => {
              soundFx.tap();
              setBenDigits([]);
            }}
            className="tactile-btn min-h-[48px] px-4 rounded-xl border border-slate-300 bg-[#F3F2EE] text-xs font-semibold text-slate-700 inline-flex items-center gap-1"
          >
            <RotateCcw className="w-3.5 h-3.5" /> Clear
          </button>
        </div>

        <div className="flex justify-center">
          <button
            type="button"
            onClick={() => {
              onMarkMove();
              if (benDigits.length > 0 && sum === 5) {
                onDiscovery(numStr, `Nice! ${numStr} has digits adding to 5!`);
                setBenDigits([]);
              } else {
                onNudge(`Your digits currently add up to ${sum} — aim for an exact digit sum of 5!`, 'thinking');
              }
            }}
            className="tactile-btn min-h-[48px] px-7 rounded-xl bg-[#0D9488] text-white text-sm font-semibold hover:bg-[#0F766E] inline-flex items-center gap-2"
          >
            <Check className="w-4 h-4" />
            <span>Record {numStr || 'Number'}</span>
          </button>
        </div>
      </div>
    );
  }

  // ---------------- MODE 5: NEIGHBOURS GRAPH (#33) ----------------
  if (mode === 'neighbours_graph') {
    const conflicts = NEIGHBOUR_GRAPH_EDGES.filter(([u, v]) => {
      const a = slots[u];
      const b = slots[v];
      return a !== null && b !== null && Math.abs(a - b) === 1;
    });

    return (
      <div className="space-y-4">
        {renderDragGhost()}
        <div className="relative max-w-md mx-auto">
          <svg viewBox="0 0 400 220" className="w-full h-auto">
            {NEIGHBOUR_GRAPH_EDGES.map(([u, v]) => {
              const nu = NEIGHBOUR_GRAPH_NODES[u];
              const nv = NEIGHBOUR_GRAPH_NODES[v];
              const a = slots[u];
              const b = slots[v];
              const clash = a !== null && b !== null && Math.abs(a - b) === 1;
              return (
                <line
                  key={`${u}-${v}`}
                  x1={nu.x}
                  y1={nu.y}
                  x2={nv.x}
                  y2={nv.y}
                  stroke={clash ? '#E11D48' : '#94A3B8'}
                  strokeWidth={clash ? 4.5 : 2.5}
                />
              );
            })}
          </svg>
          {NEIGHBOUR_GRAPH_NODES.map((node) => {
            const hasClash = conflicts.some(([u, v]) => u === node.idx || v === node.idx);
            const val = slots[node.idx];
            const isHovered = dragState?.hoveredZoneId === `tg-slot-${node.idx}`;
            return (
              <button
                key={node.idx}
                type="button"
                data-drop-zone={`tg-slot-${node.idx}`}
                onPointerDown={(e) => {
                  if (val !== null) {
                    startPointerDrag(e, { kind: 'slot', fromIdx: node.idx, value: val });
                  }
                }}
                onClick={() => handleTapSlot(node.idx)}
                style={{
                  left: `${(node.x / 400) * 100}%`,
                  top: `${(node.y / 220) * 100}%`,
                }}
                className={`tactile-btn touch-none absolute -translate-x-1/2 -translate-y-1/2 w-12 h-12 rounded-full border-2 font-mono text-lg font-bold flex items-center justify-center ${
                  isHovered
                    ? 'border-[#0D9488] bg-[#CCFBF1] scale-110'
                    : hasClash
                      ? 'border-[#E11D48] bg-[#FEE2E2] text-[#9F1239]'
                      : val !== null
                        ? 'border-[#0D9488] bg-white text-[#1E293B]'
                        : 'border-dashed border-slate-400 bg-[#FAF9F6] text-slate-400'
                }`}
              >
                {val ?? '?'}
              </button>
            );
          })}
        </div>

        <div className="text-center text-xs font-mono">
          {conflicts.length > 0 ? (
            <span className="text-[#E11D48] font-bold">
              ✗ {conflicts.length} consecutive neighbour clash(es) highlighted in red!
            </span>
          ) : (
            <span className="text-[#0F766E] font-semibold">
              {slots.every((s) => s !== null)
                ? '✓ Zero consecutive neighbours!'
                : 'Put 1 and 6 into the two busiest inner circles!'}
            </span>
          )}
        </div>

        {renderTileRack()}

        <div className="flex justify-center">
          <button
            type="button"
            onClick={() => {
              onMarkMove();
              if (slots.some((s) => s === null)) {
                onNudge('Place all six tiles (1 to 6) into the circles first!', 'thinking');
                return;
              }
              if (conflicts.length === 0) {
                onDiscovery(
                  slots.join('-'),
                  'Peaceful neighbourhood! Not a single pair of consecutive digits touches!',
                );
              } else {
                onNudge('Fix the red lines where consecutive digits touch — remember 1 and 6 belong in the inner hubs!', 'thinking');
              }
            }}
            className="tactile-btn min-h-[48px] px-7 rounded-xl bg-[#0D9488] text-white text-sm font-semibold hover:bg-[#0F766E] inline-flex items-center gap-2"
          >
            <Check className="w-4 h-4" />
            <span>Check Neighbours</span>
          </button>
        </div>
      </div>
    );
  }

  // ---------------- MODE 6: NEXT DOOR NUMBERS (#40) ----------------
  if (mode === 'next_door') {
    const idxOf = (n: number) => slots.indexOf(n);
    const clueChecks = [
      {
        label: '1. 0 sits in Box 1 and 9 sits in Box 10.',
        ok: slots[0] === 0 && slots[9] === 9,
        linkedSlots: [0, 9],
      },
      {
        label: '2. 5 sits right in Box 5.',
        ok: slots[4] === 5,
        linkedSlots: [4],
      },
      {
        label: '3. Between 0 and 5 sit 2, then 1, then 3 (in that exact order).',
        ok: slots[1] === 2 && slots[2] === 1 && slots[3] === 3,
        linkedSlots: [1, 2, 3],
      },
      {
        label: '4. 4 sits immediately after 5 (Box 6), and 6 sits next to 4 (Box 7).',
        ok: slots[5] === 4 && slots[6] === 6,
        linkedSlots: [5, 6],
      },
      {
        label: '5. 7 sits between 6 and 8 (so 7 is in Box 8 and 8 is in Box 9).',
        ok: idxOf(7) === 7 && idxOf(8) === 8,
        linkedSlots: [7, 8],
      },
    ];
    const activeNextDoorSlots = new Set<number>(
      activeClueIdx !== null && clueChecks[activeClueIdx]
        ? clueChecks[activeClueIdx].linkedSlots
        : [],
    );

    return (
      <div className="space-y-4">
        {renderDragGhost()}
        <div className="grid grid-cols-5 sm:grid-cols-10 gap-2 justify-items-center">
          {slots.map((_, i) => renderSlotButton(i, `#${i + 1}`, false, activeNextDoorSlots.has(i)))}
        </div>

        <div className="space-y-1.5">
          {clueChecks.map((c, i) => {
            const isSelected = activeClueIdx === i;
            return (
              <button
                key={i}
                type="button"
                onMouseEnter={() => setActiveClueIdx(i)}
                onMouseLeave={() => setActiveClueIdx((prev) => (prev === i ? null : prev))}
                onClick={() => setActiveClueIdx((prev) => (prev === i ? null : i))}
                className={`w-full text-left rounded-xl border px-3 py-2 text-xs font-medium flex items-center gap-2 transition-colors ${
                  isSelected
                    ? 'border-[#D97706] bg-[#FEF3C7]/70 text-[#92400E]'
                    : c.ok
                      ? 'border-[#0D9488]/40 bg-[#CCFBF1]/35 text-[#0F766E]'
                      : 'border-slate-200 bg-white text-slate-700 hover:border-slate-300'
                }`}
              >
                <span className="font-mono font-bold">{c.ok ? '✓' : '○'}</span>
                <span>{c.label}</span>
              </button>
            );
          })}
        </div>

        {renderTileRack()}

        <div className="flex justify-center">
          <button
            type="button"
            onClick={() => {
              onMarkMove();
              if (clueChecks.every((c) => c.ok)) {
                onDiscovery(
                  slots.join(''),
                  'Every single digit 0–9 clicked into its exact box!',
                );
              } else {
                onNudge('Check any clue still marked ○ — drag tiles directly between boxes to swap!', 'thinking');
              }
            }}
            className="tactile-btn min-h-[48px] px-7 rounded-xl bg-[#0D9488] text-white text-sm font-semibold hover:bg-[#0F766E] inline-flex items-center gap-2"
          >
            <Check className="w-4 h-4" />
            <span>Check 10-Digit Row</span>
          </button>
        </div>
      </div>
    );
  }

  // ---------------- MODE 7: CIRCLE SUMS (#52) ----------------
  if (mode === 'circle_sums') {
    // Left ring: slots 0, 1, 2 (2 is shared middle); Right ring: slots 2, 3, 4
    const leftSum = (slots[0] ?? 0) + (slots[1] ?? 0) + (slots[2] ?? 0);
    const rightSum = (slots[2] ?? 0) + (slots[3] ?? 0) + (slots[4] ?? 0);
    const allPlaced = slots.every((s) => s !== null);
    const balanced = allPlaced && leftSum === rightSum;

    return (
      <div className="space-y-4">
        {renderDragGhost()}
        <div className="relative max-w-[520px] mx-auto bg-[#F3F2EE]/80 rounded-2xl border border-stone-200 overflow-hidden">
          {/* True interlocking Venn SVG rings mathematically fitted around [L,L] [Mid] [R,R] */}
          <svg
            viewBox="0 0 520 180"
            className="pointer-events-none absolute inset-0 w-full h-full"
            preserveAspectRatio="none"
            aria-hidden="true"
          >
            {/* Left Ring */}
            <ellipse
              cx="168"
              cy="90"
              rx="156"
              ry="78"
              fill="#CCFBF1"
              fillOpacity={balanced ? '0.45' : '0.28'}
              stroke={balanced ? '#0D9488' : '#0F766E'}
              strokeWidth="3"
            />
            {/* Right Ring */}
            <ellipse
              cx="352"
              cy="90"
              rx="156"
              ry="78"
              fill="#E0F2FE"
              fillOpacity={balanced ? '0.45' : '0.32'}
              stroke={balanced ? '#0D9488' : '#0284C7'}
              strokeWidth="3"
            />
            {/* Exact Shared Venn Lens Overlap */}
            <path
              d="M 260 27 A 156 78 0 0 1 260 153 A 156 78 0 0 1 260 27 Z"
              fill="#FEF3C7"
              fillOpacity="0.82"
              stroke="#D97706"
              strokeWidth="2.4"
            />
          </svg>
          <div className="relative z-10 grid grid-cols-[1fr_auto_1fr] items-center gap-2 px-6 py-7 min-h-[176px]">
            <div className="flex items-center justify-center gap-2.5 pr-4">
              {renderSlotButton(0, 'L')}
              {renderSlotButton(1, 'L')}
            </div>
            <div className="flex flex-col items-center justify-center gap-1 px-2">
              <span className="text-[10px] font-bold uppercase tracking-wider text-[#92400E] bg-[#FEF3C7]/90 px-1.5 py-0.5 rounded">
                Shared
              </span>
              {renderSlotButton(2, 'Mid')}
            </div>
            <div className="flex items-center justify-center gap-2.5 pl-4">
              {renderSlotButton(3, 'R')}
              {renderSlotButton(4, 'R')}
            </div>
          </div>
        </div>

        <div className="flex justify-center gap-6 font-mono text-sm tabular-nums">
          <span className={balanced ? 'text-[#0D9488] font-bold' : 'text-[#0F766E] font-bold'}>
            {balanced ? '✓ ' : ''}Left Ring = {leftSum}
          </span>
          <span className={balanced ? 'text-[#0D9488] font-bold' : 'text-[#075985] font-bold'}>
            {balanced ? '✓ ' : ''}Right Ring = {rightSum}
          </span>
        </div>

        {renderTileRack()}

        <div className="flex justify-center">
          <button
            type="button"
            onClick={() => {
              onMarkMove();
              if (!allPlaced) {
                onNudge('Place all 5 tiles (1–5) into the two overlapping rings first!', 'thinking');
                return;
              }
              if (leftSum === rightSum) {
                onDiscovery(
                  `Ring sum ${leftSum} (Mid ${slots[2]})`,
                  `Balanced! Both rings add up to ${leftSum} with ${slots[2]} in the overlap!`,
                );
              } else {
                onNudge(`Left ring = ${leftSum} and Right ring = ${rightSum}. Try putting an ODD digit (1, 3, or 5) in the middle!`, 'thinking');
              }
            }}
            className="tactile-btn min-h-[48px] px-7 rounded-xl bg-[#0D9488] text-white text-sm font-semibold hover:bg-[#0F766E] inline-flex items-center gap-2"
          >
            <Check className="w-4 h-4" />
            <span>Check Equal Ring Sum</span>
          </button>
        </div>
      </div>
    );
  }

  // ---------------- MODE 8: ABACUS 25 (#60) ----------------
  if (mode === 'abacus_25') {
    const totalBeads = abacus[0] + abacus[1] + abacus[2];
    const numStr = `${abacus[0]}${abacus[1]}${abacus[2]}`;
    const rodNames = ['Hundreds', 'Tens', 'Ones'];

    const changeBeads = (rod: number, delta: number) => {
      onMarkMove();
      soundFx.pop();
      setAbacus((prev) => {
        const next: [number, number, number] = [...prev];
        next[rod] = Math.max(0, Math.min(9, next[rod] + delta));
        return next;
      });
    };

    return (
      <div className="space-y-4">
        <div className="flex justify-between items-center text-xs font-mono text-slate-600">
          <span>
            Number shown: <strong className="text-lg text-[#1E293B]">{numStr}</strong>
          </span>
          <span>
            Total beads:{' '}
            <strong className={totalBeads === 25 ? 'text-[#0D9488] text-lg' : 'text-[#E11D48] text-lg'}>
              {totalBeads} / 25
            </strong>
          </span>
        </div>

        <div className="max-w-md mx-auto">
          {/* Wooden Abacus Frame */}
          <div className="rounded-2xl border-2 border-[#92400E] bg-[#FEF3C7]/45 overflow-hidden">
            {/* Top timber beam */}
            <div className="h-3 bg-[#B45309] border-b-2 border-[#1E293B]" />
            <div className="grid grid-cols-3 gap-2 px-3 pt-3 pb-2">
              {abacus.map((count, rod) => {
                const beadBg =
                  rod === 0
                    ? 'bg-[#0D9488] border-[#0F766E]'
                    : rod === 1
                      ? 'bg-[#F59E0B] border-[#B45309]'
                      : 'bg-[#0284C7] border-[#0369A1]';
                return (
                  <div key={rodNames[rod]} className="flex flex-col items-center gap-2">
                    <span className="text-xs font-bold text-[#1E293B]">{rodNames[rod]}</span>
                    <div className="relative h-40 w-14 flex flex-col-reverse items-center justify-start gap-1 py-1">
                      {/* Wooden rod */}
                      <div className="absolute inset-y-0 w-2 bg-[#D97706]/55 border-x border-[#92400E]/60 rounded-full" />
                      {Array.from({ length: count }).map((_, b) => (
                        <div
                          key={b}
                          className={`relative z-10 w-11 h-3.5 rounded-full border-2 ${beadBg} shadow-[inset_0_2px_0_rgba(255,255,255,0.45)] animate-tile-pop`}
                        />
                      ))}
                    </div>
                  </div>
                );
              })}
            </div>
            {/* Bottom timber plinth */}
            <div className="bg-[#B45309] border-t-2 border-[#1E293B] px-3 py-2.5 grid grid-cols-3 gap-2">
              {abacus.map((count, rod) => (
                <div key={rodNames[rod]} className="flex items-center justify-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => changeBeads(rod, -1)}
                    className="tactile-btn w-11 h-11 rounded-xl border-2 border-[#1E293B] bg-[#FAF9F6] text-[#1E293B] flex items-center justify-center"
                    aria-label={`Remove bead from ${rodNames[rod]}`}
                  >
                    <Minus className="w-4 h-4" />
                  </button>
                  <span className="font-mono text-base font-bold w-5 text-center text-white">
                    {count}
                  </span>
                  <button
                    type="button"
                    onClick={() => changeBeads(rod, 1)}
                    className="tactile-btn w-11 h-11 rounded-xl border-2 border-[#1E293B] bg-[#FAF9F6] text-[#1E293B] flex items-center justify-center"
                    aria-label={`Add bead to ${rodNames[rod]}`}
                  >
                    <Plus className="w-4 h-4" />
                  </button>
                </div>
              ))}
            </div>
          </div>
        </div>

        <div className="flex justify-center">
          <button
            type="button"
            onClick={() => {
              onMarkMove();
              if (totalBeads === 25) {
                onDiscovery(numStr, `Recorded ${numStr} (${abacus.join(' + ')} = 25 beads)!`);
              } else {
                onNudge(`You have ${totalBeads} beads on the rods — adjust until you have EXACTLY 25 beads!`, 'thinking');
              }
            }}
            className="tactile-btn min-h-[48px] px-7 rounded-xl bg-[#0D9488] text-white text-sm font-semibold hover:bg-[#0F766E] inline-flex items-center gap-2"
          >
            <Check className="w-4 h-4" />
            <span>Record {numStr}</span>
          </button>
        </div>
      </div>
    );
  }

  // ---------------- MODE 9: MAKE FIVE NUMBERS (#61) ----------------
  if (mode === 'make_five') {
    const pairs = [0, 1, 2, 3, 4].map((p) => {
      const t = slots[p * 2];
      const u = slots[p * 2 + 1];
      const complete = t !== null && u !== null;
      const val = complete ? t * 10 + u : null;
      const valid = complete && t !== 0 && val !== null && val % 3 === 0;
      return { p, t, u, complete, val, valid };
    });

    return (
      <div className="space-y-4">
        {renderDragGhost()}
        <div className="grid grid-cols-2 sm:grid-cols-5 gap-3">
          {pairs.map(({ p, complete, val, valid }) => (
            <div
              key={p}
              className={`rounded-2xl border p-2.5 flex flex-col items-center gap-2 ${
                complete
                  ? valid
                    ? 'border-[#0D9488] bg-[#CCFBF1]/25'
                    : 'border-[#E11D48] bg-[#FEE2E2]/30'
                  : 'border-slate-200 bg-[#FAF9F6]'
              }`}
            >
              <div className="flex gap-1">
                {renderSlotButton(p * 2, 'T')}
                {renderSlotButton(p * 2 + 1, 'O')}
              </div>
              <span className="font-mono text-[11px] font-bold">
                {!complete ? '—' : valid ? `${val} (÷3 ✓)` : `${val} (✗)`}
              </span>
            </div>
          ))}
        </div>

        {renderTileRack()}

        <div className="flex justify-center">
          <button
            type="button"
            onClick={() => {
              onMarkMove();
              if (slots.some((s) => s === null)) {
                onNudge('Place all 10 digits (0–9) into the five 2-digit boxes first!', 'thinking');
                return;
              }
              if (pairs.every((x) => x.valid)) {
                const nums = pairs.map((x) => x.val).join(', ');
                onDiscovery(nums, `Five clean multiples of 3 using every digit 0–9 once: ${nums}!`);
              } else {
                onNudge('Make sure NO number starts with 0 and EVERY pair’s digits add up to a multiple of 3!', 'thinking');
              }
            }}
            className="tactile-btn min-h-[48px] px-7 rounded-xl bg-[#0D9488] text-white text-sm font-semibold hover:bg-[#0F766E] inline-flex items-center gap-2"
          >
            <Check className="w-4 h-4" />
            <span>Check All 5 Multiples of 3</span>
          </button>
        </div>
      </div>
    );
  }

  // ---------------- MODE 10: SHAPE PUZZLE (#72) ----------------
  if (mode === 'shape_puzzle') {
    const rowSums = SHAPE_GRID.map((row) => row.reduce((acc, k) => acc + shapeVals[k], 0));
    const colSums = [0, 1, 2, 3].map((c) =>
      SHAPE_GRID.reduce((acc, row) => acc + shapeVals[row[c]], 0),
    );
    const shapeKeys: ShapeKey[] = ['circle', 'square', 'triangle', 'star'];

    return (
      <div className="space-y-4">
        <div className="overflow-x-auto">
          <table className="mx-auto border-collapse text-center">
            <tbody>
              {SHAPE_GRID.map((row, r) => {
                const rowOk = rowSums[r] === SHAPE_ROW_TARGETS[r];
                return (
                  <tr key={r}>
                    {row.map((cell, c) => {
                      const colOk = colSums[c] === SHAPE_COL_TARGETS[c];
                      return (
                        <td
                          key={c}
                          className={`w-13 h-13 border border-slate-300 p-1.5 transition-colors ${
                            rowOk || colOk ? 'bg-[#CCFBF1]/30' : 'bg-white'
                          }`}
                        >
                          <div className="flex items-center justify-center">
                            <ShapeGlyphSvg glyph={SHAPE_SYMBOLS[cell].icon} size={30} />
                          </div>
                        </td>
                      );
                    })}
                    <td className="pl-3 font-mono text-xs font-bold whitespace-nowrap tabular-nums">
                      <span className={rowOk ? 'text-[#0D9488]' : 'text-slate-600'}>
                        {rowOk ? '✓ ' : '○ '}= {SHAPE_ROW_TARGETS[r]} ({rowSums[r]})
                      </span>
                    </td>
                  </tr>
                );
              })}
              <tr>
                {SHAPE_COL_TARGETS.map((target, c) => {
                  const colOk = colSums[c] === target;
                  return (
                    <td key={c} className="pt-2 font-mono text-xs font-bold tabular-nums">
                      <div className={colOk ? 'text-[#0D9488]' : 'text-slate-600'}>
                        {colOk ? '✓ ' : ''}{target}
                      </div>
                      <div className="text-[10px] text-slate-400">({colSums[c]})</div>
                    </td>
                  );
                })}
                <td />
              </tr>
            </tbody>
          </table>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
          {shapeKeys.map((k) => (
            <div
              key={k}
              className="rounded-xl border border-slate-200 bg-white p-3 flex flex-col items-center gap-1.5"
            >
              <div className="flex items-center gap-1.5 text-sm font-bold text-[#1E293B]">
                <ShapeGlyphSvg glyph={SHAPE_SYMBOLS[k].icon} size={24} />
                <span>{SHAPE_SYMBOLS[k].name}</span>
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => {
                    onMarkMove();
                    soundFx.tap();
                    setShapeVals((prev) => ({ ...prev, [k]: Math.max(1, prev[k] - 1) }));
                  }}
                  className="tactile-btn w-11 h-11 rounded-xl border border-slate-300 bg-[#FAF9F6] font-bold"
                  aria-label={`Decrease ${SHAPE_SYMBOLS[k].name} value`}
                >
                  −
                </button>
                <span className="font-mono text-lg font-bold w-6 text-center tabular-nums">
                  {shapeVals[k]}
                </span>
                <button
                  type="button"
                  onClick={() => {
                    onMarkMove();
                    soundFx.tap();
                    setShapeVals((prev) => ({ ...prev, [k]: Math.min(12, prev[k] + 1) }));
                  }}
                  className="tactile-btn w-11 h-11 rounded-xl border border-slate-300 bg-[#FAF9F6] font-bold"
                  aria-label={`Increase ${SHAPE_SYMBOLS[k].name} value`}
                >
                  +
                </button>
              </div>
            </div>
          ))}
        </div>

        <div className="flex justify-center">
          <button
            type="button"
            onClick={() => {
              onMarkMove();
              const okRows = rowSums.every((v, i) => v === SHAPE_ROW_TARGETS[i]);
              const okCols = colSums.every((v, i) => v === SHAPE_COL_TARGETS[i]);
              if (okRows && okCols) {
                onDiscovery(
                  `●${shapeVals.circle} ■${shapeVals.square} ▲${shapeVals.triangle} ★${shapeVals.star}`,
                  'Every row AND every column matches! Circle=5, Square=7, Triangle=4, Star=9!',
                );
              } else {
                onNudge('Start with Row 1 (4 Circles = 20) to lock in Circle = 5, then unlock the rest!', 'thinking');
              }
            }}
            className="tactile-btn min-h-[48px] px-7 rounded-xl bg-[#0D9488] text-white text-sm font-semibold hover:bg-[#0F766E] inline-flex items-center gap-2"
          >
            <Check className="w-4 h-4" />
            <span>Check Shape Values</span>
          </button>
        </div>
      </div>
    );
  }

  // ---------------- MODE 11: MAKE 200 (#83) ----------------
  const nums200 = [0, 1, 2, 3].map((r) => {
    const t = slots[r * 2];
    const u = slots[r * 2 + 1];
    return t !== null && u !== null ? t * 10 + u : null;
  });
  const total200 = nums200.reduce<number>((acc, n) => acc + (n ?? 0), 0);
  const tensSum = [0, 2, 4, 6].reduce((acc, idx) => acc + (slots[idx] ?? 0), 0);
  const unitsSum = [1, 3, 5, 7].reduce((acc, idx) => acc + (slots[idx] ?? 0), 0);

  return (
    <div className="space-y-4">
      {renderDragGhost()}
      <div className="max-w-xs mx-auto bg-[#FAF9F6] rounded-2xl p-4 space-y-2">
        <div className="grid grid-cols-2 gap-2 text-center text-[11px] font-mono text-slate-500">
          <span>Tens ({tensSum})</span>
          <span>Units ({unitsSum})</span>
        </div>
        {[0, 1, 2, 3].map((r) => (
          <div key={r} className="flex items-center justify-center gap-2">
            <span className="font-mono text-xs text-slate-400 w-4">{r === 3 ? '+' : ''}</span>
            {renderSlotButton(r * 2)}
            {renderSlotButton(r * 2 + 1)}
          </div>
        ))}
        <div className="border-t-2 border-[#1E293B] pt-2 text-center font-mono text-2xl font-bold text-[#1E293B]">
          = <span className={total200 === 200 ? 'text-[#0D9488]' : ''}>{total200}</span>
        </div>
      </div>

      {renderTileRack()}

      <div className="flex justify-center">
        <button
          type="button"
          onClick={() => {
            onMarkMove();
            if (slots.some((s) => s === null)) {
              onNudge('Place all 8 tiles (1, 2, 3, 4, 5, 6, 8, 9) into the four 2-digit rows first!', 'thinking');
              return;
            }
            if (total200 === 200) {
              const sortedNums = (nums200 as number[]).slice().sort((a, b) => a - b);
              const key = sortedNums.join('+');
              onDiscovery(key, `Exact 200! ${sortedNums.join(' + ')} = 200!`);
            } else {
              onNudge(
                `Your sum is ${total200} (Tens = ${tensSum}, Units = ${unitsSum}). Aim for Tens = 18 and Units = 20!`,
                'thinking',
              );
            }
          }}
          className="tactile-btn min-h-[48px] px-7 rounded-xl bg-[#0D9488] text-white text-sm font-semibold hover:bg-[#0F766E] inline-flex items-center gap-2"
        >
          <Check className="w-4 h-4" />
          <span>Check Sum ({total200})</span>
        </button>
      </div>
    </div>
  );
};
