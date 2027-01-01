import React, { useEffect, useState } from 'react';
import { ArrowLeftRight, Check, RotateCcw } from 'lucide-react';
import { soundFx } from '../../lib/doodleSoundFx';
import { usePointerDrag } from '../../lib/usePointerDrag';
import type { BoardEngineProps } from './boardTypes';
import {
  GemstoneSvg,
  LighthouseTowerSvg,
  MedievalThroneSvg,
  PirateChestSvg,
} from './SketchProps';

type LogicDragPayload =
  | { kind: 'swatch'; color: ShapeColor }
  | { kind: 'jewel'; idx: number; gemType: 'Ruby' | 'Diamond' | 'Emerald' }
  | { kind: 'boat'; id: BoatPerson; label: string; pType: 'W' | 'M' }
  | { kind: 'knight'; fromIdx: number; name: string };

type ShapeColor = 'red' | 'blue' | 'white' | 'grey';
const SHAPE_COLORS: Record<
  ShapeColor,
  { label: string; letter: string; bg: string; border: string; text: string }
> = {
  red: { label: 'Red', letter: 'R', bg: '#FEE2E2', border: '#E11D48', text: '#9F1239' },
  blue: { label: 'Blue', letter: 'B', bg: '#E0F2FE', border: '#0284C7', text: '#075985' },
  white: { label: 'White', letter: 'W', bg: '#FFFFFF', border: '#64748B', text: '#1E293B' },
  grey: { label: 'Grey', letter: 'G', bg: '#E2E8F0', border: '#475569', text: '#1E293B' },
};

const COLOR_ORDER: ShapeColor[] = ['red', 'blue', 'white', 'grey'];

type BoatPerson = 'W1' | 'W2' | 'M1' | 'M2';
const BOAT_PEOPLE: { id: BoatPerson; label: string; type: 'W' | 'M' }[] = [
  { id: 'W1', label: 'Woman 1', type: 'W' },
  { id: 'W2', label: 'Woman 2', type: 'W' },
  { id: 'M1', label: 'Man 1', type: 'M' },
  { id: 'M2', label: 'Man 2', type: 'M' },
];

const BUS_NODES: { id: string; x: number; y: number }[] = [
  { id: 'A', x: 60, y: 110 },
  { id: 'B', x: 145, y: 38 },
  { id: 'C', x: 255, y: 38 },
  { id: 'D', x: 340, y: 110 },
  { id: 'E', x: 255, y: 182 },
  { id: 'F', x: 145, y: 182 },
];

// Graph with 2 undirected Hamiltonian cycles -> 4 directed tours from A:
// Outer ring: A-B-C-D-E-F-A, and Inner cross: A-B-E-D-C-F-A (plus reverses)
const BUS_EDGES: [string, string][] = [
  ['A', 'B'],
  ['B', 'C'],
  ['C', 'D'],
  ['D', 'E'],
  ['E', 'F'],
  ['F', 'A'],
  ['B', 'E'],
  ['C', 'F'],
];

const areBusConnected = (a: string, b: string) =>
  BUS_EDGES.some(([u, v]) => (u === a && v === b) || (u === b && v === a));

export const LogicSimBoard: React.FC<BoardEngineProps> = ({
  puzzle,
  resetSignal,
  onMarkMove,
  onDiscovery,
  onNudge,
}) => {
  const mode = String(puzzle.config.mode ?? 'coloured_shapes');

  // 1. Coloured shapes (#19)
  const [shapeColors, setShapeColors] = useState<ShapeColor[]>(['white', 'grey', 'red', 'blue']);

  // 2. Christmas tree (#22)
  const [stars, setStars] = useState<('R' | 'Y')[]>(['R', 'R', 'R', 'R']);

  // 3. Treasure hunt (#36)
  const [jewels, setJewels] = useState<('Jed' | 'Jake')[]>(['Jed', 'Jed', 'Jed']);

  // 4. Nick-names 4x4 logic matrix (#41)
  const [gridMarks, setGridMarks] = useState<Record<string, '' | 'X' | 'O'>>({});

  // 5. Sail away river boat (#46)
  const [bankSide, setBankSide] = useState<Record<BoatPerson, 'L' | 'R'>>({
    W1: 'L',
    W2: 'L',
    M1: 'L',
    M2: 'L',
  });
  const [boatSide, setBoatSide] = useState<'L' | 'R'>('L');
  const [inBoat, setInBoat] = useState<BoatPerson[]>([]);
  const [crossings, setCrossings] = useState<number>(0);

  // 6. King Arnold (#48)
  const [knights, setKnights] = useState<string[]>(['Sir Al', 'Sir Bo', 'Sir Cy']);
  const [pickedKnightIdx, setPickedKnightIdx] = useState<number | null>(null);

  // 7. Lighthouses (#51)
  const [secClock, setSecClock] = useState<number>(0);

  // 8. Coins on the table (#69)
  const [tableTotal, setTableTotal] = useState<number>(6);
  const [flippedTwo, setFlippedTwo] = useState<boolean>(false);

  // 9. Anyone for tennis (#74)
  const [playing, setPlaying] = useState<{ Sam: boolean; Ben: boolean; Jo: boolean; Mia: boolean }>(
    { Sam: false, Ben: false, Jo: false, Mia: false },
  );

  // 10. Bus routes (#75)
  const [busPath, setBusPath] = useState<string[]>(['A']);

  // Live clue-to-board spotlighting (#19, #41, #74)
  const [activeClueIdx, setActiveClueIdx] = useState<number | null>(null);

  useEffect(() => {
    setShapeColors(['white', 'grey', 'red', 'blue']);
    setStars(['R', 'R', 'R', 'R']);
    setJewels(['Jed', 'Jed', 'Jed']);
    setGridMarks({});
    setBankSide({ W1: 'L', W2: 'L', M1: 'L', M2: 'L' });
    setBoatSide('L');
    setInBoat([]);
    setCrossings(0);
    setKnights(['Sir Al', 'Sir Bo', 'Sir Cy']);
    setPickedKnightIdx(null);
    setSecClock(0);
    setTableTotal(6);
    setFlippedTwo(false);
    setPlaying({ Sam: false, Ben: false, Jo: false, Mia: false });
    setBusPath(['A']);
    setActiveClueIdx(null);
  }, [resetSignal, puzzle.id]);

  // Helper for boarding/disembarking river boat (shared by drag & tap)
  const tryMoveTraveller = (id: BoatPerson, target: 'boat' | 'bank-L' | 'bank-R') => {
    onMarkMove();
    const currentlyInBoat = inBoat.includes(id);
    if (target === 'boat') {
      if (currentlyInBoat) return;
      if (bankSide[id] !== boatSide) {
        onNudge('The boat is on the other bank! Row it back first.', 'thinking');
        return;
      }
      const nextBoat = [...inBoat, id];
      const men = nextBoat.filter((x) => x.startsWith('M')).length;
      const women = nextBoat.filter((x) => x.startsWith('W')).length;
      if ((men === 1 && women === 0) || (men === 0 && women <= 2)) {
        soundFx.pop();
        setInBoat(nextBoat);
      } else {
        onNudge(
          'Boat rule: holds EITHER 1 man alone OR up to 2 women (never a man with anyone else)!',
          'thinking',
        );
      }
      return;
    }
    // Disembarking onto a bank
    if (currentlyInBoat) {
      const targetSide = target === 'bank-L' ? 'L' : 'R';
      if (targetSide !== boatSide) {
        onNudge('Row the boat across first before stepping onto the far bank!', 'thinking');
        return;
      }
      soundFx.tap();
      setInBoat((prev) => prev.filter((x) => x !== id));
    }
  };

  // Unified pointer drag-and-drop across LogicSimBoard modes
  const { dragState, startPointerDrag, shouldIgnoreClick } = usePointerDrag<LogicDragPayload>({
    onDrop: (payload, dropZoneId) => {
      if (!dropZoneId) return;
      if (payload.kind === 'swatch' && dropZoneId.startsWith('shape-card-')) {
        const idx = Number(dropZoneId.replace('shape-card-', ''));
        if (!Number.isNaN(idx)) {
          onMarkMove();
          soundFx.pop();
          setShapeColors((prev) => prev.map((c, i) => (i === idx ? payload.color : c)));
        }
        return;
      }
      if (payload.kind === 'jewel' && (dropZoneId === 'chest-Jed' || dropZoneId === 'chest-Jake')) {
        const targetOwner = dropZoneId === 'chest-Jed' ? 'Jed' : 'Jake';
        onMarkMove();
        soundFx.pop();
        setJewels((prev) => prev.map((owner, i) => (i === payload.idx ? targetOwner : owner)));
        return;
      }
      if (
        payload.kind === 'boat' &&
        (dropZoneId === 'boat' || dropZoneId === 'bank-L' || dropZoneId === 'bank-R')
      ) {
        tryMoveTraveller(payload.id, dropZoneId);
        return;
      }
      if (payload.kind === 'knight' && dropZoneId.startsWith('throne-')) {
        const targetIdx = Number(dropZoneId.replace('throne-', ''));
        if (!Number.isNaN(targetIdx) && targetIdx !== payload.fromIdx) {
          onMarkMove();
          soundFx.pop();
          setKnights((prev) => {
            const next = [...prev];
            [next[payload.fromIdx], next[targetIdx]] = [next[targetIdx], next[payload.fromIdx]];
            return next;
          });
          setPickedKnightIdx(null);
        }
      }
    },
  });

  const renderLogicDragGhost = () => {
    if (!dragState) return null;
    const p = dragState.payload;
    if (p.kind === 'swatch') {
      const st = SHAPE_COLORS[p.color];
      return (
        <div
          data-drag-ghost="true"
          className="fixed z-50 pointer-events-none -translate-x-1/2 -translate-y-1/2 w-12 h-12 rounded-full border-2 shadow-lg flex items-center justify-center font-mono text-sm font-extrabold"
          style={{
            left: dragState.x,
            top: dragState.y,
            backgroundColor: st.bg,
            borderColor: st.border,
            color: st.text,
          }}
        >
          {st.letter}
        </div>
      );
    }
    if (p.kind === 'jewel') {
      return (
        <div
          data-drag-ghost="true"
          className="fixed z-50 pointer-events-none -translate-x-1/2 -translate-y-1/2 drop-shadow-lg scale-110"
          style={{ left: dragState.x, top: dragState.y }}
        >
          <GemstoneSvg gemType={p.gemType} size={46} />
        </div>
      );
    }
    if (p.kind === 'boat') {
      return (
        <div
          data-drag-ghost="true"
          className={`fixed z-50 pointer-events-none -translate-x-1/2 -translate-y-1/2 px-3.5 py-2 rounded-xl border-2 text-xs font-bold shadow-lg ${
            p.pType === 'W'
              ? 'border-[#0D9488] bg-[#CCFBF1] text-[#0F766E]'
              : 'border-[#0284C7] bg-[#E0F2FE] text-[#075985]'
          }`}
          style={{ left: dragState.x, top: dragState.y }}
        >
          {p.label}
        </div>
      );
    }
    return (
      <div
        data-drag-ghost="true"
        className="fixed z-50 pointer-events-none -translate-x-1/2 -translate-y-1/2 px-3.5 py-2 rounded-xl border-2 border-[#D97706] bg-[#FEF3C7] text-xs font-bold text-[#92400E] shadow-lg"
        style={{ left: dragState.x, top: dragState.y }}
      >
        {p.name}
      </div>
    );
  };

  // ---------------- MODE 1: COLOURED SHAPES (#19) ----------------
  if (mode === 'coloured_shapes') {
    const shapes = (puzzle.config.shapes as string[] | undefined) ?? [
      'Square',
      'Circle',
      'Triangle',
      'Diamond',
    ];
    const clues = (puzzle.config.clues as string[] | undefined) ?? [];
    const distinct = new Set(shapeColors).size === 4;
    const redFirst = shapeColors[0] === 'red';
    const blueIdx = shapeColors.indexOf('blue');
    const blueBetweenWG =
      blueIdx > 0 &&
      blueIdx < 3 &&
      ((shapeColors[blueIdx - 1] === 'white' && shapeColors[blueIdx + 1] === 'grey') ||
        (shapeColors[blueIdx - 1] === 'grey' && shapeColors[blueIdx + 1] === 'white'));
    const greyNotNextRed =
      Math.abs(shapeColors.indexOf('grey') - shapeColors.indexOf('red')) > 1;
    const clueOk = [redFirst, blueBetweenWG, greyNotNextRed, distinct];

    const renderShapeSvg = (shape: string, col: ShapeColor) => {
      const st = SHAPE_COLORS[col];
      return (
        <svg viewBox="0 0 64 64" className="w-14 h-14">
          {shape === 'Square' && (
            <rect x="10" y="10" width="44" height="44" rx="6" fill={st.bg} stroke={st.border} strokeWidth="3" />
          )}
          {shape === 'Circle' && (
            <circle cx="32" cy="32" r="22" fill={st.bg} stroke={st.border} strokeWidth="3" />
          )}
          {shape === 'Triangle' && (
            <polygon points="32,8 56,54 8,54" fill={st.bg} stroke={st.border} strokeWidth="3" strokeLinejoin="round" />
          )}
          {shape === 'Diamond' && (
            <polygon points="32,6 56,32 32,58 8,32" fill={st.bg} stroke={st.border} strokeWidth="3" strokeLinejoin="round" />
          )}
          <text
            x="32"
            y="38"
            textAnchor="middle"
            fill={st.text}
            fontSize="16"
            fontWeight="700"
            fontFamily="JetBrains Mono, monospace"
          >
            {st.letter}
          </text>
        </svg>
      );
    };

    const linkedShapeIndices = new Set<number>();
    if (activeClueIdx === 0) {
      linkedShapeIndices.add(0);
    } else if (activeClueIdx === 1) {
      shapeColors.forEach((c, idx) => {
        if (c === 'blue' || c === 'white' || c === 'grey') linkedShapeIndices.add(idx);
      });
    } else if (activeClueIdx === 2) {
      shapeColors.forEach((c, idx) => {
        if (c === 'red' || c === 'grey') linkedShapeIndices.add(idx);
      });
    } else if (activeClueIdx === 3) {
      shapes.forEach((_, idx) => linkedShapeIndices.add(idx));
    }

    return (
      <div className="space-y-4">
        {renderLogicDragGhost()}

        {/* Draggable Sketchbook Colour Swatches */}
        <div className="rounded-2xl bg-[#FAF9F6] border border-stone-200 px-3.5 py-3 flex flex-col items-center gap-2.5">
          <span className="text-xs font-semibold text-slate-600">
            Drag a colour paint drop onto any shape (or tap a shape):
          </span>
          <div className="flex flex-wrap items-center justify-center gap-2.5">
            {COLOR_ORDER.map((col) => {
              const st = SHAPE_COLORS[col];
              return (
                <div
                  key={col}
                  onPointerDown={(e) => startPointerDrag(e, { kind: 'swatch', color: col })}
                  className="tactile-btn touch-none min-h-[44px] px-3.5 rounded-xl border-2 font-mono text-xs font-bold flex items-center gap-2 cursor-grab active:cursor-grabbing sketch-tile select-none"
                  style={{
                    backgroundColor: st.bg,
                    borderColor: st.border,
                    color: st.text,
                  }}
                >
                  <span
                    className="w-3.5 h-3.5 rounded-full border border-slate-800 inline-block"
                    style={{ backgroundColor: st.border }}
                  />
                  <span>
                    {st.label} ({st.letter})
                  </span>
                </div>
              );
            })}
          </div>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
          {shapes.map((shape, idx) => {
            const col = shapeColors[idx];
            const st = SHAPE_COLORS[col];
            const isHovered = dragState?.hoveredZoneId === `shape-card-${idx}`;
            const isLinked = linkedShapeIndices.has(idx);
            return (
              <button
                key={shape}
                type="button"
                data-drop-zone={`shape-card-${idx}`}
                onClick={() => {
                  if (shouldIgnoreClick()) return;
                  onMarkMove();
                  soundFx.tap();
                  const next = COLOR_ORDER[(COLOR_ORDER.indexOf(col) + 1) % COLOR_ORDER.length];
                  setShapeColors((prev) => prev.map((c, i) => (i === idx ? next : c)));
                }}
                className={`tactile-btn rounded-2xl border-2 bg-white p-3.5 flex flex-col items-center gap-2 transition-all ${
                  isLinked ? 'clue-linked-ring' : ''
                } ${
                  isHovered
                    ? 'border-[#0D9488] bg-[#CCFBF1]/45 scale-105'
                    : 'border-slate-200 hover:border-[#0D9488]'
                }`}
              >
                {renderShapeSvg(shape, col)}
                <div className="text-xs font-bold text-[#1E293B]">{shape}</div>
                <div className="text-[11px] font-mono font-semibold text-slate-600">
                  {st.label} ({st.letter}) · Tap/Drop
                </div>
              </button>
            );
          })}
        </div>

        <div className="space-y-2">
          {clues.map((c, i) => {
            const isSelected = activeClueIdx === i;
            return (
              <button
                key={i}
                type="button"
                onMouseEnter={() => setActiveClueIdx(i)}
                onMouseLeave={() => setActiveClueIdx((prev) => (prev === i ? null : prev))}
                onClick={() => setActiveClueIdx((prev) => (prev === i ? null : i))}
                className={`w-full text-left rounded-xl border px-3.5 py-2.5 text-xs font-medium flex items-center gap-2 transition-colors ${
                  isSelected
                    ? 'border-[#D97706] bg-[#FEF3C7]/70 text-[#92400E]'
                    : clueOk[i]
                      ? 'border-[#0D9488]/40 bg-[#CCFBF1]/35 text-[#0F766E]'
                      : 'border-slate-200 bg-white text-slate-700 hover:border-slate-300'
                }`}
              >
                <span className="font-mono font-bold">{clueOk[i] ? '✓' : '○'}</span>
                <span>{c}</span>
              </button>
            );
          })}
        </div>

        <div className="flex justify-center">
          <button
            type="button"
            onClick={() => {
              onMarkMove();
              if (clueOk.every(Boolean)) {
                onDiscovery(
                  shapeColors.map((c) => SHAPE_COLORS[c].letter).join('-'),
                  'Every detective clue matches! Red Square, White Circle, Blue Triangle, Grey Diamond!',
                );
              } else {
                onNudge('Some clues still have ○ — drag a colour drop onto a shape or tap to cycle!', 'thinking');
              }
            }}
            className="tactile-btn min-h-[48px] px-7 rounded-xl bg-[#0D9488] text-white text-sm font-semibold hover:bg-[#0F766E] inline-flex items-center gap-2"
          >
            <Check className="w-4 h-4" />
            <span>Check Coloured Shapes</span>
          </button>
        </div>
      </div>
    );
  }

  // ---------------- MODE 2: CHRISTMAS TREE (#22) ----------------
  if (mode === 'tree_stars') {
    const positions = [
      { label: 'Top', x: 110, y: 30 },
      { label: 'Left', x: 72, y: 95 },
      { label: 'Right', x: 148, y: 95 },
      { label: 'Bottom', x: 110, y: 155 },
    ];

    return (
      <div className="space-y-5">
        <div className="flex flex-col items-center">
          <svg viewBox="0 0 220 220" className="w-60 h-60 select-none">
            {/* Layered pine boughs */}
            <polygon points="110,16 58,82 162,82" fill="#CCFBF1" stroke="#1E293B" strokeWidth="2.5" strokeLinejoin="round" />
            <polygon points="110,56 44,132 176,132" fill="#99F6E4" stroke="#1E293B" strokeWidth="2.5" strokeLinejoin="round" />
            <polygon points="110,98 30,180 190,180" fill="#CCFBF1" stroke="#1E293B" strokeWidth="2.5" strokeLinejoin="round" />
            {/* Scalloped garland */}
            <path d="M 62 94 Q 110 112 158 94" fill="none" stroke="#D97706" strokeWidth="2" strokeDasharray="4 4" />
            <path d="M 46 144 Q 110 164 174 144" fill="none" stroke="#D97706" strokeWidth="2" strokeDasharray="4 4" />
            {/* Wooden trunk & pot */}
            <rect x="96" y="180" width="28" height="28" rx="4" fill="#D97706" stroke="#1E293B" strokeWidth="2.4" />
            {positions.map((pos, idx) => {
              const isRed = stars[idx] === 'R';
              return (
                <g
                  key={pos.label}
                  onClick={() => {
                    onMarkMove();
                    soundFx.tap();
                    setStars((prev) => prev.map((s, i) => (i === idx ? (s === 'R' ? 'Y' : 'R') : s)));
                  }}
                  className="cursor-pointer"
                >
                  <polygon
                    points={`${pos.x},${pos.y - 23} ${pos.x + 7},${pos.y - 7} ${pos.x + 23},${pos.y - 5} ${pos.x + 11},${pos.y + 6} ${pos.x + 14},${pos.y + 22} ${pos.x},${pos.y + 13} ${pos.x - 14},${pos.y + 22} ${pos.x - 11},${pos.y + 6} ${pos.x - 23},${pos.y - 5} ${pos.x - 7},${pos.y - 7}`}
                    fill={isRed ? '#FDA4AF' : '#FDE047'}
                    stroke={isRed ? '#9F1239' : '#92400E'}
                    strokeWidth="2.3"
                    strokeLinejoin="round"
                  />
                  <text
                    x={pos.x}
                    y={pos.y + 6}
                    textAnchor="middle"
                    fill={isRed ? '#881337' : '#78350F'}
                    fontSize="13"
                    fontWeight="800"
                    fontFamily="JetBrains Mono, monospace"
                  >
                    {stars[idx]}
                  </text>
                </g>
              );
            })}
          </svg>
          <p className="text-xs text-slate-600">
            Tap any star on the tree to flip between <strong>Red (R)</strong> and <strong>Yellow (Y)</strong>.
          </p>
        </div>

        <div className="flex justify-center">
          <button
            type="button"
            onClick={() => {
              onMarkMove();
              const code = stars.join('-');
              onDiscovery(code, `Recorded tree design ${code}!`);
            }}
            className="tactile-btn min-h-[48px] px-7 rounded-xl bg-[#0D9488] text-white text-sm font-semibold hover:bg-[#0F766E] inline-flex items-center gap-2"
          >
            <Check className="w-4 h-4" />
            <span>Record Tree Design ({stars.join('-')})</span>
          </button>
        </div>
      </div>
    );
  }

  // ---------------- MODE 3: TREASURE HUNT (#36) ----------------
  if (mode === 'jewel_split') {
    const names: { name: 'Ruby' | 'Diamond' | 'Emerald'; color: string }[] = [
      { name: 'Ruby', color: 'border-[#E11D48] bg-[#FEE2E2]/70 text-[#9F1239]' },
      { name: 'Diamond', color: 'border-[#0284C7] bg-[#E0F2FE]/70 text-[#075985]' },
      { name: 'Emerald', color: 'border-[#0D9488] bg-[#CCFBF1]/70 text-[#0F766E]' },
    ];
    const jedList = names.filter((_, i) => jewels[i] === 'Jed').map((n) => n.name[0]);
    const jakeList = names.filter((_, i) => jewels[i] === 'Jake').map((n) => n.name[0]);
    const summaryKey = `Jed:${jedList.length ? jedList.join('') : 'None'} | Jake:${jakeList.length ? jakeList.join('') : 'None'}`;

    const renderChestColumn = (owner: 'Jed' | 'Jake', title: string) => {
      const zoneId = `chest-${owner}`;
      const isHovered = dragState?.hoveredZoneId === zoneId;
      const ownedGems = names
        .map((n, idx) => ({ ...n, idx }))
        .filter((item) => jewels[item.idx] === owner);

      return (
        <div
          data-drop-zone={zoneId}
          className={`rounded-2xl border-2 p-4 flex flex-col items-center gap-3 transition-all ${
            isHovered
              ? 'border-[#0D9488] bg-[#CCFBF1]/40 scale-[1.01]'
              : 'border-amber-200 bg-[#FAF9F6]'
          }`}
        >
          <PirateChestSvg ownerName={title} highlighted={isHovered} />
          <div className="text-xs font-bold text-[#92400E] text-center">
            {title} ({ownedGems.length} {ownedGems.length === 1 ? 'jewel' : 'jewels'})
          </div>
          <div className="flex flex-wrap justify-center gap-2 min-h-[82px] items-center w-full">
            {ownedGems.map((g) => (
              <button
                key={g.name}
                type="button"
                onPointerDown={(e) =>
                  startPointerDrag(e, { kind: 'jewel', idx: g.idx, gemType: g.name })
                }
                onClick={() => {
                  if (shouldIgnoreClick()) return;
                  onMarkMove();
                  soundFx.pop();
                  setJewels((prev) =>
                    prev.map((curr, i) =>
                      i === g.idx ? (curr === 'Jed' ? 'Jake' : 'Jed') : curr,
                    ),
                  );
                }}
                className={`tactile-btn touch-none rounded-xl border-2 px-3 py-2 flex flex-col items-center gap-0.5 cursor-grab active:cursor-grabbing sketch-tile animate-tile-pop ${g.color}`}
                title="Drag to the other chest, or tap to move"
              >
                <GemstoneSvg gemType={g.name} size={36} />
                <span className="text-[11px] font-bold">{g.name}</span>
              </button>
            ))}
            {ownedGems.length === 0 && (
              <span className="text-xs font-medium text-slate-400 italic">
                Empty chest (0 jewels) — drop a gem here!
              </span>
            )}
          </div>
        </div>
      );
    };

    return (
      <div className="space-y-4">
        {renderLogicDragGhost()}
        <p className="text-xs text-slate-600 text-center">
          Drag any jewel into <strong>Jed’s</strong> or <strong>Jake’s</strong> treasure chest (or tap a gem to switch chests). Remember: an empty chest counts as a valid way!
        </p>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          {renderChestColumn('Jed', "Jed's Chest")}
          {renderChestColumn('Jake', "Jake's Chest")}
        </div>

        <div className="flex justify-center">
          <button
            type="button"
            onClick={() => {
              onMarkMove();
              onDiscovery(summaryKey, `Logged treasure share (${summaryKey})!`);
            }}
            className="tactile-btn min-h-[48px] px-7 rounded-xl bg-[#0D9488] text-white text-sm font-semibold hover:bg-[#0F766E] inline-flex items-center gap-2"
          >
            <Check className="w-4 h-4" />
            <span>Save This Share</span>
          </button>
        </div>
      </div>
    );
  }

  // ---------------- MODE 4: NICK-NAMES 4x4 LOGIC MATRIX (#41) ----------------
  if (mode === 'logic_matrix') {
    const rows = (puzzle.config.rows as string[]) ?? ['Dawn', 'Mark', 'Josh', 'Tina'];
    const cols = (puzzle.config.cols as string[]) ?? ['Spider', 'Curly', 'Ace', 'Fudgy'];
    const solution = (puzzle.config.solution as Record<string, string>) ?? {};
    const clues = (puzzle.config.clues as string[]) ?? [];

    const activeClueText = activeClueIdx !== null ? (clues[activeClueIdx] ?? '') : '';
    const highlightedRows = new Set(
      rows.filter((r) => activeClueText.toLowerCase().includes(r.toLowerCase())),
    );
    const highlightedCols = new Set(
      cols.filter((c) => activeClueText.toLowerCase().includes(c.toLowerCase())),
    );

    const cycleCell = (r: string, c: string) => {
      onMarkMove();
      soundFx.tap();
      const key = `${r}:${c}`;
      setGridMarks((prev) => {
        const cur = prev[key] ?? '';
        const next = cur === '' ? 'X' : cur === 'X' ? 'O' : '';
        return { ...prev, [key]: next };
      });
    };

    const checkMatrix = () => {
      onMarkMove();
      let allRight = true;
      for (const r of rows) {
        const pickedCols = cols.filter((c) => gridMarks[`${r}:${c}`] === 'O');
        if (pickedCols.length !== 1 || pickedCols[0] !== solution[r]) {
          allRight = false;
        }
      }
      if (allRight) {
        onDiscovery(
          'Mark=Spider, Tina=Curly, Josh=Ace, Dawn=Fudgy',
          'Case closed! Every friend matches their exact nickname!',
        );
      } else {
        onNudge(
          'Place exactly one ✓ in every row and column that matches all 4 clues! Tap a cell once for ✗, twice for ✓.',
          'thinking',
        );
      }
    };

    return (
      <div className="space-y-4">
        <div className="space-y-1.5 bg-[#F3F2EE] rounded-2xl p-3.5 text-xs text-slate-700">
          <div className="font-bold text-[#1E293B] mb-1">
            Clues (hover or tap a clue to highlight those friends &amp; nicknames):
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

        <div className="overflow-x-auto">
          <table className="w-full max-w-md mx-auto border-collapse text-center">
            <thead>
              <tr>
                <th className="p-2 text-xs text-slate-500 text-left">Friend</th>
                {cols.map((c) => (
                  <th
                    key={c}
                    className={`p-2 text-xs font-bold rounded-t-lg transition-colors ${
                      highlightedCols.has(c)
                        ? 'bg-[#FEF3C7] text-[#92400E]'
                        : 'text-[#1E293B]'
                    }`}
                  >
                    {c}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {rows.map((r) => {
                const rowHot = highlightedRows.has(r);
                return (
                  <tr key={r}>
                    <td
                      className={`p-2 text-xs font-bold text-left rounded-l-lg transition-colors ${
                        rowHot ? 'bg-[#FEF3C7] text-[#92400E]' : 'text-[#1E293B]'
                      }`}
                    >
                      {r}
                    </td>
                    {cols.map((c) => {
                      const mark = gridMarks[`${r}:${c}`] ?? '';
                      const cellHot =
                        (rowHot && highlightedCols.has(c)) ||
                        (rowHot && highlightedCols.size === 0) ||
                        (highlightedCols.has(c) && highlightedRows.size === 0);
                      return (
                        <td key={c} className="p-1">
                          <button
                            type="button"
                            onClick={() => cycleCell(r, c)}
                            className={`tactile-btn w-12 h-12 rounded-xl border-2 font-mono text-lg font-bold transition-all ${
                              cellHot ? 'clue-linked-ring' : ''
                            } ${
                              mark === 'O'
                                ? 'border-[#0D9488] bg-[#CCFBF1]/50 text-[#0F766E]'
                                : mark === 'X'
                                  ? 'border-slate-300 bg-slate-100 text-slate-400'
                                  : 'border-slate-200 bg-white text-slate-300 hover:border-slate-400'
                            }`}
                            aria-label={`${r} is ${c}: ${mark === 'O' ? 'yes' : mark === 'X' ? 'no' : 'blank'}`}
                          >
                            {mark === 'O' ? '✓' : mark === 'X' ? '✗' : ''}
                          </button>
                        </td>
                      );
                    })}
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
        <p className="text-[11px] text-slate-500 text-center">
          Tap a box once for <strong>✗ (no)</strong>, twice for <strong>✓ (yes)</strong>, three times to clear.
        </p>

        <div className="flex justify-center">
          <button
            type="button"
            onClick={checkMatrix}
            className="tactile-btn min-h-[48px] px-7 rounded-xl bg-[#0D9488] text-white text-sm font-semibold hover:bg-[#0F766E] inline-flex items-center gap-2"
          >
            <Check className="w-4 h-4" />
            <span>Check Nick-names</span>
          </button>
        </div>
      </div>
    );
  }

  // ---------------- MODE 5: SAIL AWAY RIVER BOAT (#46) ----------------
  if (mode === 'river_boat') {
    const leftBank = BOAT_PEOPLE.filter((p) => bankSide[p.id] === 'L' && !inBoat.includes(p.id));
    const rightBank = BOAT_PEOPLE.filter((p) => bankSide[p.id] === 'R' && !inBoat.includes(p.id));

    const toggleBoard = (id: BoatPerson) => {
      if (shouldIgnoreClick()) return;
      if (inBoat.includes(id)) {
        tryMoveTraveller(id, boatSide === 'L' ? 'bank-L' : 'bank-R');
      } else {
        tryMoveTraveller(id, 'boat');
      }
    };

    const rowAcross = () => {
      onMarkMove();
      if (inBoat.length === 0) {
        onNudge('At least 1 person must board the boat to row across!', 'thinking');
        return;
      }
      soundFx.splash();
      const dest: 'L' | 'R' = boatSide === 'L' ? 'R' : 'L';
      const nextSides = { ...bankSide };
      inBoat.forEach((p) => {
        nextSides[p] = dest;
      });
      const nextCrossings = crossings + 1;
      setBankSide(nextSides);
      setBoatSide(dest);
      setInBoat([]);
      setCrossings(nextCrossings);

      if (BOAT_PEOPLE.every((p) => nextSides[p.id] === 'R')) {
        onDiscovery(
          `All 4 crossed in ${nextCrossings} trips`,
          `Ahoy! Everyone reached the Far Bank safely in ${nextCrossings} crossings!`,
        );
      }
    };

    return (
      <div className="space-y-4">
        {renderLogicDragGhost()}
        <div className="flex items-center justify-between text-xs font-mono text-slate-600">
          <span>
            Boat at: <strong className="text-[#0F766E]">{boatSide === 'L' ? 'Start Bank' : 'Far Bank'}</strong>
          </span>
          <span>
            Crossings: <strong className="text-[#1E293B]">{crossings}</strong> (best: 9)
          </span>
        </div>

        {/* Illustrated River Crossing Scene */}
        <div className="rounded-2xl bg-[#E0F2FE]/45 p-3 overflow-hidden">
          <svg viewBox="0 0 420 112" className="w-full h-28 select-none" aria-label={`River scene: boat is at ${boatSide === 'L' ? 'Start Bank' : 'Far Bank'}`}>
            {/* Left & Right grassy banks */}
            <path d="M 0 112 V 42 Q 46 36 86 48 L 96 112 Z" fill="#CCFBF1" stroke="#1E293B" strokeWidth="2.2" />
            <path d="M 420 112 V 42 Q 374 36 334 48 L 324 112 Z" fill="#CCFBF1" stroke="#1E293B" strokeWidth="2.2" />
            {/* River waves */}
            <path d="M 98 66 Q 130 58 162 66 T 226 66 T 290 66 T 326 66" fill="none" stroke="#0284C7" strokeWidth="2" strokeLinecap="round" />
            <path d="M 108 92 Q 146 84 184 92 T 260 92 T 320 92" fill="none" stroke="#0284C7" strokeWidth="2" strokeLinecap="round" strokeOpacity="0.6" />
            {/* Stick figures on Left Bank */}
            {leftBank.map((p, i) => {
              const cx = 20 + i * 19;
              return (
                <g key={p.id}>
                  <circle cx={cx} cy={24} r="5.5" fill={p.type === 'W' ? '#FEF3C7' : '#E0F2FE'} stroke="#1E293B" strokeWidth="1.8" />
                  <line x1={cx} y1={30} x2={cx} y2={42} stroke="#1E293B" strokeWidth="2" strokeLinecap="round" />
                  <text x={cx} y={56} textAnchor="middle" fontSize="9" fontWeight="800" fill="#1E293B">{p.id}</text>
                </g>
              );
            })}
            {/* Stick figures on Right Bank */}
            {rightBank.map((p, i) => {
              const cx = 342 + i * 19;
              return (
                <g key={p.id}>
                  <circle cx={cx} cy={24} r="5.5" fill={p.type === 'W' ? '#FEF3C7' : '#E0F2FE'} stroke="#1E293B" strokeWidth="1.8" />
                  <line x1={cx} y1={30} x2={cx} y2={42} stroke="#1E293B" strokeWidth="2" strokeLinecap="round" />
                  <text x={cx} y={56} textAnchor="middle" fontSize="9" fontWeight="800" fill="#0F766E">{p.id}</text>
                </g>
              );
            })}
            {/* Wooden rowing boat gliding smoothly between banks */}
            <g
              style={{
                transform: `translateX(${boatSide === 'L' ? 0 : 122}px)`,
                transition: 'transform 380ms cubic-bezier(0.16, 1, 0.3, 1)',
              }}
            >
              {inBoat.map((id, i) => {
                const cx = 136 + i * 24;
                const isW = id.startsWith('W');
                return (
                  <g key={id}>
                    <circle cx={cx} cy={52} r="6" fill={isW ? '#FEF3C7' : '#E0F2FE'} stroke="#1E293B" strokeWidth="2" />
                    <text x={cx} y={55} textAnchor="middle" fontSize="7.5" fontWeight="800" fill="#1E293B">{id}</text>
                  </g>
                );
              })}
              <path d="M 110 62 H 190 L 178 82 H 122 Z" fill="#D97706" stroke="#1E293B" strokeWidth="2.4" strokeLinejoin="round" />
              <line x1="146" y1="68" x2="132" y2="88" stroke="#1E293B" strokeWidth="2.4" strokeLinecap="round" />
              <ellipse cx="130" cy="90" rx="5" ry="2.5" fill="#FEF3C7" stroke="#1E293B" strokeWidth="1.6" />
            </g>
          </svg>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 items-stretch">
          <div
            data-drop-zone="bank-L"
            className={`rounded-2xl border-2 p-3.5 space-y-2 transition-colors ${
              dragState?.hoveredZoneId === 'bank-L'
                ? 'border-[#0D9488] bg-[#CCFBF1]/35'
                : 'border-transparent bg-[#FAF9F6]'
            }`}
          >
            <div className="text-xs font-bold text-slate-600">Start Bank</div>
            <div className="flex flex-wrap gap-2">
              {leftBank.map((p) => (
                <button
                  key={p.id}
                  type="button"
                  onPointerDown={(e) =>
                    startPointerDrag(e, { kind: 'boat', id: p.id, label: p.label, pType: p.type })
                  }
                  onClick={() => toggleBoard(p.id)}
                  className={`tactile-btn touch-none min-h-[44px] px-3 rounded-xl border-2 text-xs font-bold cursor-grab active:cursor-grabbing ${
                    p.type === 'W'
                      ? 'border-[#0D9488] bg-[#CCFBF1]/40 text-[#0F766E]'
                      : 'border-[#0284C7] bg-[#E0F2FE]/50 text-[#075985]'
                  }`}
                >
                  {p.label}
                </button>
              ))}
              {leftBank.length === 0 && <span className="text-xs text-slate-400">Empty</span>}
            </div>
          </div>

          <div
            data-drop-zone="boat"
            className={`rounded-2xl border-2 p-3.5 flex flex-col justify-between gap-3 transition-colors ${
              dragState?.hoveredZoneId === 'boat'
                ? 'border-[#0D9488] bg-[#CCFBF1]/45'
                : 'border-[#0284C7]/40 bg-[#E0F2FE]/35'
            }`}
          >
            <div className="text-xs font-bold text-[#075985] text-center">
              Rowing Boat ({boatSide === 'L' ? '← Start' : 'Far →'})
            </div>
            <div className="flex flex-wrap justify-center gap-2 min-h-[46px] items-center">
              {inBoat.map((id) => {
                const p = BOAT_PEOPLE.find((x) => x.id === id)!;
                return (
                  <button
                    key={id}
                    type="button"
                    onPointerDown={(e) =>
                      startPointerDrag(e, { kind: 'boat', id: p.id, label: p.label, pType: p.type })
                    }
                    onClick={() => toggleBoard(id)}
                    className="tactile-btn touch-none animate-tile-pop min-h-[40px] px-3 rounded-xl bg-white border-2 border-[#1E293B] text-xs font-bold text-[#1E293B] cursor-grab active:cursor-grabbing"
                  >
                    {p.label} ×
                  </button>
                );
              })}
              {inBoat.length === 0 && (
                <span className="text-xs text-slate-500 text-center">
                  Drag or tap travellers to board
                </span>
              )}
            </div>
            <button
              type="button"
              onClick={rowAcross}
              className="tactile-btn min-h-[44px] w-full rounded-xl bg-[#0D9488] text-white text-xs font-semibold hover:bg-[#0F766E] inline-flex items-center justify-center gap-1.5"
            >
              <ArrowLeftRight className="w-4 h-4" />
              <span>Row {boatSide === 'L' ? 'to Far Bank →' : '← to Start Bank'}</span>
            </button>
          </div>

          <div
            data-drop-zone="bank-R"
            className={`rounded-2xl border-2 p-3.5 space-y-2 transition-colors ${
              dragState?.hoveredZoneId === 'bank-R'
                ? 'border-[#0D9488] bg-[#CCFBF1]/35'
                : 'border-transparent bg-[#FAF9F6]'
            }`}
          >
            <div className="text-xs font-bold text-[#0F766E]">Far Bank (Goal)</div>
            <div className="flex flex-wrap gap-2">
              {rightBank.map((p) => (
                <button
                  key={p.id}
                  type="button"
                  onPointerDown={(e) =>
                    startPointerDrag(e, { kind: 'boat', id: p.id, label: p.label, pType: p.type })
                  }
                  onClick={() => toggleBoard(p.id)}
                  className={`tactile-btn touch-none min-h-[44px] px-3 rounded-xl border-2 text-xs font-bold cursor-grab active:cursor-grabbing ${
                    p.type === 'W'
                      ? 'border-[#0D9488] bg-[#CCFBF1]/40 text-[#0F766E]'
                      : 'border-[#0284C7] bg-[#E0F2FE]/50 text-[#075985]'
                  }`}
                >
                  {p.label}
                </button>
              ))}
              {rightBank.length === 0 && <span className="text-xs text-slate-400">Nobody yet</span>}
            </div>
          </div>
        </div>
      </div>
    );
  }

  // ---------------- MODE 6: KING ARNOLD KNIGHTS (#48) ----------------
  if (mode === 'knight_seats') {
    const handleTapKnight = (idx: number) => {
      if (shouldIgnoreClick()) return;
      onMarkMove();
      if (pickedKnightIdx === null) {
        soundFx.tap();
        setPickedKnightIdx(idx);
        return;
      }
      if (pickedKnightIdx === idx) {
        setPickedKnightIdx(null);
        return;
      }
      soundFx.pop();
      setKnights((prev) => {
        const next = [...prev];
        [next[pickedKnightIdx], next[idx]] = [next[idx], next[pickedKnightIdx]];
        return next;
      });
      setPickedKnightIdx(null);
    };

    return (
      <div className="space-y-5">
        {renderLogicDragGhost()}
        <p className="text-xs text-slate-600 text-center">
          Drag any knight onto another throne to swap seats (or tap two thrones to swap).
        </p>
        <div className="grid grid-cols-3 gap-3 max-w-md mx-auto">
          {knights.map((k, idx) => {
            const isHovered = dragState?.hoveredZoneId === `throne-${idx}`;
            return (
              <button
                key={k}
                type="button"
                data-drop-zone={`throne-${idx}`}
                onPointerDown={(e) =>
                  startPointerDrag(e, { kind: 'knight', fromIdx: idx, name: k })
                }
                onClick={() => handleTapKnight(idx)}
                className={`tactile-btn touch-none rounded-2xl border-2 p-3 flex flex-col items-center gap-1 justify-center cursor-grab active:cursor-grabbing transition-all ${
                  isHovered
                    ? 'border-[#0D9488] bg-[#CCFBF1]/45 scale-105'
                    : pickedKnightIdx === idx
                      ? 'border-[#D97706] bg-[#FEF3C7]/60 ring-2 ring-[#D97706]/30'
                      : 'border-slate-200 bg-white hover:border-[#0D9488]'
                }`}
              >
                <span className="text-[11px] font-mono text-slate-500">Throne {idx + 1}</span>
                <MedievalThroneSvg knightName={k} selected={pickedKnightIdx === idx || isHovered} />
                <span className="text-[11px] font-semibold text-[#0F766E]">
                  {pickedKnightIdx === idx ? 'Tap to swap' : k}
                </span>
              </button>
            );
          })}
        </div>

        <div className="flex justify-center">
          <button
            type="button"
            onClick={() => {
              onMarkMove();
              const order = knights.map((k) => k.replace('Sir ', '')).join('-');
              onDiscovery(order, `Recorded seating order: ${knights.join(', ')}!`);
            }}
            className="tactile-btn min-h-[48px] px-7 rounded-xl bg-[#0D9488] text-white text-sm font-semibold hover:bg-[#0F766E] inline-flex items-center gap-2"
          >
            <Check className="w-4 h-4" />
            <span>Record Order ({knights.map((k) => k.replace('Sir ', '')).join('-')})</span>
          </button>
        </div>
      </div>
    );
  }

  // ---------------- MODE 7: LIGHTHOUSES (#51) ----------------
  if (mode === 'lighthouses') {
    const intervals = [6, 8, 10];
    const flashes = intervals.map((iv) => secClock > 0 && secClock % iv === 0);
    const allFlash = flashes.every(Boolean);

    return (
      <div className="space-y-5">
        <div className="grid grid-cols-3 gap-3 max-w-xl mx-auto">
          {intervals.map((iv, i) => {
            const lit = secClock === 0 || secClock % iv === 0;
            const letter = ['A', 'B', 'C'][i];
            return (
              <div
                key={iv}
                className={`rounded-2xl p-3 text-center transition-all ${
                  lit
                    ? 'bg-[#FEF3C7]/65 ring-2 ring-[#D97706]/45'
                    : 'bg-[#FAF9F6]'
                }`}
              >
                <LighthouseTowerSvg label={letter} interval={iv} lit={lit} />
                <div className="text-xs font-bold text-[#1E293B] mt-1">
                  Lighthouse {letter}
                </div>
                <div className="font-mono text-xs text-slate-600">every {iv}s</div>
                <div className="text-xs font-mono font-bold mt-1">
                  {lit ? (
                    <span className="text-[#B45309]">★ FLASH!</span>
                  ) : (
                    <span className="text-slate-400">Dark</span>
                  )}
                </div>
              </div>
            );
          })}
        </div>

        <div className="text-center space-y-3">
          <div className="font-mono text-3xl font-bold text-[#1E293B] tabular-nums">
            {secClock} seconds
          </div>
          <div className="flex flex-wrap justify-center gap-2">
            {[-10, +2, +6, +8, +10, +20].map((step) => (
              <button
                key={step}
                type="button"
                onClick={() => {
                  onMarkMove();
                  soundFx.tap();
                  setSecClock((t) => Math.max(0, Math.min(240, t + step)));
                }}
                className="tactile-btn min-h-[44px] px-3.5 rounded-xl border border-slate-300 bg-white font-mono text-xs font-bold text-[#1E293B] hover:border-[#0D9488]"
              >
                {step > 0 ? `+${step}s` : `${step}s`}
              </button>
            ))}
            <button
              type="button"
              onClick={() => {
                soundFx.tap();
                setSecClock(0);
              }}
              className="tactile-btn min-h-[44px] px-3 rounded-xl border border-slate-200 bg-[#F3F2EE] text-xs font-semibold text-slate-600"
            >
              0s
            </button>
          </div>
        </div>

        <div className="flex justify-center">
          <button
            type="button"
            onClick={() => {
              onMarkMove();
              if (allFlash && secClock === 120) {
                onDiscovery(
                  '120 seconds (2 min)',
                  'All three harbour beams flash together at 120 seconds (2 minutes) — the Lowest Common Multiple of 6, 8, and 10!',
                );
              } else if (allFlash && secClock > 120) {
                onNudge(
                  `${secClock}s makes all three flash together, too — can you find the FIRST time after 0s?`,
                  'thinking',
                );
              } else {
                onNudge(
                  secClock === 0
                    ? 'Step the clock forward past 0s until all three lighthouses flash together!'
                    : `At ${secClock}s, not all three divide evenly (${intervals.map((iv) => `${secClock}÷${iv}`).join(', ')}). Keep stepping!`,
                  'thinking',
                );
              }
            }}
            className="tactile-btn min-h-[48px] px-7 rounded-xl bg-[#0D9488] text-white text-sm font-semibold hover:bg-[#0F766E] inline-flex items-center gap-2"
          >
            <Check className="w-4 h-4" />
            <span>Lock In {secClock}s</span>
          </button>
        </div>
      </div>
    );
  }

  // ---------------- MODE 8: COINS ON THE TABLE (#69) ----------------
  if (mode === 'coin_table') {
    const startHeads = tableTotal / 2;
    const headsNow = flippedTwo ? startHeads + 2 : startHeads;
    const isTwoThirds = headsNow * 3 === tableTotal * 2;

    return (
      <div className="space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-3 bg-[#F3F2EE] rounded-2xl px-4 py-3">
          <span className="text-sm font-semibold text-[#1E293B]">
            Test total coins on the table (even count):
          </span>
          <div className="flex items-center gap-2">
            {[6, 8, 10, 12, 14, 16, 18].map((n) => (
              <button
                key={n}
                type="button"
                onClick={() => {
                  onMarkMove();
                  soundFx.tap();
                  setTableTotal(n);
                  setFlippedTwo(false);
                }}
                className={`tactile-btn min-h-[40px] px-3 rounded-xl font-mono text-xs font-bold ${
                  tableTotal === n
                    ? 'bg-[#1E293B] text-white'
                    : 'bg-white border border-slate-300 text-slate-700'
                }`}
              >
                {n}
              </button>
            ))}
          </div>
        </div>

        <div className="flex flex-wrap justify-center gap-2.5 py-2">
          {Array.from({ length: tableTotal }).map((_, idx) => {
            const isHead = idx < headsNow;
            const justFlipped = flippedTwo && idx >= startHeads && idx < headsNow;
            return (
              <svg
                key={`${idx}-${isHead ? 'H' : 'T'}`}
                width="46"
                height="46"
                viewBox="0 0 46 46"
                className={justFlipped ? 'animate-tile-pop' : ''}
                aria-label={`Coin ${idx + 1}: ${isHead ? 'Heads' : 'Tails'}`}
              >
                <circle
                  cx="23"
                  cy="23"
                  r="20"
                  fill={justFlipped ? '#FDE68A' : isHead ? '#CCFBF1' : '#F1F5F9'}
                  stroke={justFlipped ? '#B45309' : isHead ? '#0F766E' : '#475569'}
                  strokeWidth="2.4"
                />
                <circle
                  cx="23"
                  cy="23"
                  r="15.5"
                  fill="none"
                  stroke={justFlipped ? '#D97706' : isHead ? '#0D9488' : '#94A3B8'}
                  strokeWidth="1.2"
                  strokeDasharray={isHead ? undefined : '3 2'}
                />
                <text
                  x="23"
                  y="28"
                  textAnchor="middle"
                  fontSize="14"
                  fontWeight="800"
                  fontFamily="JetBrains Mono, monospace"
                  fill={justFlipped ? '#92400E' : isHead ? '#0F766E' : '#475569'}
                >
                  {isHead ? 'H' : 'T'}
                </text>
              </svg>
            );
          })}
        </div>

        <div className="flex flex-wrap items-center justify-center gap-3">
          <button
            type="button"
            onClick={() => {
              onMarkMove();
              soundFx.pop();
              setFlippedTwo((v) => !v);
            }}
            className="tactile-btn min-h-[46px] px-5 rounded-xl border-2 border-[#D97706] bg-[#FEF3C7]/60 text-[#92400E] text-sm font-semibold"
          >
            {flippedTwo ? 'Undo Flip 2 Tails' : 'Flip 2 Tails → Heads'}
          </button>
          <span className="font-mono text-sm font-bold text-[#1E293B]">
            Heads now: {headsNow}/{tableTotal}
            {isTwoThirds && flippedTwo ? ' (= 2/3!)' : ''}
          </span>
        </div>

        <div className="flex justify-center">
          <button
            type="button"
            onClick={() => {
              onMarkMove();
              if (tableTotal === 12 && flippedTwo && isTwoThirds) {
                onDiscovery(
                  '12 coins (6/12 -> 8/12 = 2/3)',
                  'Spot on! With 12 coins, flipping 2 Tails lifts Heads from 6/12 (1/2) to 8/12 (2/3)!',
                );
              } else {
                onNudge(
                  !flippedTwo
                    ? 'Tap "Flip 2 Tails → Heads" first to test if the new fraction equals 2/3!'
                    : `With ${tableTotal} coins, flipping 2 gives ${headsNow}/${tableTotal}, which is not 2/3. Try another total!`,
                  'thinking',
                );
              }
            }}
            className="tactile-btn min-h-[48px] px-7 rounded-xl bg-[#0D9488] text-white text-sm font-semibold hover:bg-[#0F766E] inline-flex items-center gap-2"
          >
            <Check className="w-4 h-4" />
            <span>Check {tableTotal} Coins</span>
          </button>
        </div>
      </div>
    );
  }

  // ---------------- MODE 9: ANYONE FOR TENNIS? (#74) ----------------
  if (mode === 'tennis_logic') {
    const { Sam, Ben, Jo, Mia } = playing;
    const anyPlaying = Sam || Ben || Jo || Mia;
    // Uniquely satisfied by { Ben: true, Jo: true, Sam: false, Mia: false }:
    const rules: { text: string; ok: boolean; players: (keyof typeof playing)[] }[] = [
      { text: '1. Sam: "If I play, then Ben must play."', ok: !Sam || Ben, players: ['Sam', 'Ben'] },
      { text: '2. Ben: "If I play, then Jo must play."', ok: !Ben || Jo, players: ['Ben', 'Jo'] },
      { text: '3. Jo: "If I play, then Mia will NOT play."', ok: !Jo || !Mia, players: ['Jo', 'Mia'] },
      {
        text: '4. Mia: "If Ben does NOT play, I play — and Sam only plays if Mia plays."',
        ok: (Ben || Mia) && (!Sam || Mia),
        players: ['Mia', 'Ben', 'Sam'],
      },
      {
        text: '5. At least two friends turn up for a match!',
        ok: [Sam, Ben, Jo, Mia].filter(Boolean).length >= 2,
        players: ['Sam', 'Ben', 'Jo', 'Mia'],
      },
    ];

    const names: (keyof typeof playing)[] = ['Sam', 'Ben', 'Jo', 'Mia'];
    const highlightedPlayers = new Set<keyof typeof playing>(
      activeClueIdx !== null && rules[activeClueIdx] ? rules[activeClueIdx].players : [],
    );

    return (
      <div className="space-y-4">
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
          {names.map((name) => {
            const onCourt = playing[name];
            const isLinked = highlightedPlayers.has(name);
            return (
              <button
                key={name}
                type="button"
                onClick={() => {
                  onMarkMove();
                  soundFx.tap();
                  setPlaying((prev) => ({ ...prev, [name]: !prev[name] }));
                }}
                className={`tactile-btn rounded-2xl border-2 p-3.5 flex flex-col items-center gap-1.5 transition-all ${
                  isLinked ? 'clue-linked-ring' : ''
                } ${
                  onCourt
                    ? 'border-[#0D9488] bg-[#CCFBF1]/45 text-[#0F766E]'
                    : 'border-slate-200 bg-white text-slate-600'
                }`}
              >
                <svg width="36" height="36" viewBox="0 0 40 40" aria-hidden="true">
                  <ellipse
                    cx="17"
                    cy="15"
                    rx="9"
                    ry="11"
                    fill={onCourt ? '#FEF08A' : '#F1F5F9'}
                    stroke="#1E293B"
                    strokeWidth="2"
                    transform="rotate(-25 17 15)"
                  />
                  <line x1="22" y1="24" x2="32" y2="35" stroke="#1E293B" strokeWidth="3" strokeLinecap="round" />
                  {onCourt && <circle cx="31" cy="12" r="4.5" fill="#A3E635" stroke="#1E293B" strokeWidth="1.6" />}
                </svg>
                <div className="text-base font-bold">{name}</div>
                <div className="text-xs font-mono font-bold">
                  {onCourt ? '✓ Playing' : '✗ Home'}
                </div>
              </button>
            );
          })}
        </div>

        <div className="space-y-2">
          {rules.map((r, i) => {
            const isSelected = activeClueIdx === i;
            return (
              <button
                key={i}
                type="button"
                onMouseEnter={() => setActiveClueIdx(i)}
                onMouseLeave={() => setActiveClueIdx((prev) => (prev === i ? null : prev))}
                onClick={() => setActiveClueIdx((prev) => (prev === i ? null : i))}
                className={`w-full text-left rounded-xl border px-3.5 py-2.5 text-xs font-medium flex items-center gap-2 transition-colors ${
                  isSelected
                    ? 'border-[#D97706] bg-[#FEF3C7]/70 text-[#92400E]'
                    : r.ok
                      ? 'border-[#0D9488]/40 bg-[#CCFBF1]/35 text-[#0F766E]'
                      : 'border-[#E11D48]/40 bg-[#FEE2E2]/40 text-[#9F1239]'
                }`}
              >
                <span className="font-mono font-bold">{r.ok ? '✓' : '✗'}</span>
                <span>{r.text}</span>
              </button>
            );
          })}
        </div>

        <div className="flex justify-center">
          <button
            type="button"
            onClick={() => {
              onMarkMove();
              if (anyPlaying && rules.every((r) => r.ok)) {
                onDiscovery(
                  names.filter((n) => playing[n]).join(' & '),
                  'Game, set, and match! Only Ben and Jo satisfy every single conditional promise!',
                );
              } else {
                onNudge('One or more rules has an ✗! Toggle friends IN or OUT until all 5 rules turn green.', 'thinking');
              }
            }}
            className="tactile-btn min-h-[48px] px-7 rounded-xl bg-[#0D9488] text-white text-sm font-semibold hover:bg-[#0F766E] inline-flex items-center gap-2"
          >
            <Check className="w-4 h-4" />
            <span>Check Tennis Team</span>
          </button>
        </div>
      </div>
    );
  }

  // ---------------- MODE 10: BUS ROUTES (#75) ----------------
  const currentTown = busPath[busPath.length - 1];
  const isCompleteLoop = busPath.length === 7 && currentTown === 'A';

  const tapTown = (id: string) => {
    onMarkMove();
    if (isCompleteLoop) return;
    if (id === currentTown) return;
    if (!areBusConnected(currentTown, id)) {
      onNudge(`No direct road between Town ${currentTown} and Town ${id}!`, 'thinking');
      return;
    }
    if (id === 'A') {
      if (busPath.length === 6) {
        soundFx.chime();
        const finished = [...busPath, 'A'];
        setBusPath(finished);
        const routeStr = finished.join('-');
        onDiscovery(routeStr, `Complete 6-town loop logged: ${routeStr}!`);
        setTimeout(() => setBusPath(['A']), 550);
      } else {
        onNudge('Visit ALL 5 other towns (B, C, D, E, F) before returning to Town A!', 'thinking');
      }
      return;
    }
    if (busPath.includes(id)) {
      onNudge(`Your bus already visited Town ${id}! Each town can only be visited once.`, 'thinking');
      return;
    }
    soundFx.pop();
    setBusPath((prev) => [...prev, id]);
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2 text-xs font-mono text-slate-600">
        <span>
          Current route: <strong className="text-[#1E293B]">{busPath.join(' → ')}</strong>
        </span>
        <button
          type="button"
          onClick={() => {
            soundFx.tap();
            setBusPath(['A']);
          }}
          className="tactile-btn px-3 py-1.5 rounded-lg border border-slate-300 bg-white font-sans text-xs font-semibold text-slate-700 inline-flex items-center gap-1"
        >
          <RotateCcw className="w-3.5 h-3.5" />
          <span>Restart from A</span>
        </button>
      </div>

      <div className="max-w-md mx-auto rounded-2xl bg-[#FAF9F6] p-3">
        <svg viewBox="0 0 400 220" className="w-full h-auto select-none">
          {BUS_EDGES.map(([u, v]) => {
            const nu = BUS_NODES.find((n) => n.id === u)!;
            const nv = BUS_NODES.find((n) => n.id === v)!;
            let inRoute = false;
            for (let i = 0; i < busPath.length - 1; i++) {
              if (
                (busPath[i] === u && busPath[i + 1] === v) ||
                (busPath[i] === v && busPath[i + 1] === u)
              ) {
                inRoute = true;
              }
            }
            return (
              <g key={`${u}-${v}`}>
                <line
                  x1={nu.x}
                  y1={nu.y}
                  x2={nv.x}
                  y2={nv.y}
                  stroke={inRoute ? '#0D9488' : '#CBD5E1'}
                  strokeWidth={inRoute ? 7 : 5}
                  strokeLinecap="round"
                />
                <line
                  x1={nu.x}
                  y1={nu.y}
                  x2={nv.x}
                  y2={nv.y}
                  stroke="#FFFFFF"
                  strokeWidth="1.5"
                  strokeDasharray="4 6"
                  strokeLinecap="round"
                />
              </g>
            );
          })}
          {BUS_NODES.map((node) => {
            const isCurrent = node.id === currentTown;
            const visited = busPath.includes(node.id);
            const reachable =
              areBusConnected(currentTown, node.id) &&
              (!visited || (node.id === 'A' && busPath.length === 6));
            return (
              <g key={node.id} onClick={() => tapTown(node.id)} className="cursor-pointer">
                <circle
                  cx={node.x}
                  cy={node.y}
                  r="22"
                  fill={
                    isCurrent
                      ? '#0D9488'
                      : reachable
                        ? '#FEF3C7'
                        : visited
                          ? '#CCFBF1'
                          : '#FFFFFF'
                  }
                  stroke={
                    isCurrent ? '#1E293B' : reachable ? '#D97706' : '#475569'
                  }
                  strokeWidth="2.6"
                />
                <text
                  x={node.x}
                  y={node.y + 6}
                  textAnchor="middle"
                  fill={isCurrent ? '#FFFFFF' : '#1E293B'}
                  fontSize="16"
                  fontWeight="800"
                  fontFamily="JetBrains Mono, monospace"
                >
                  {node.id}
                </text>
                {isCurrent && (
                  <g transform={`translate(${node.x - 14}, ${node.y - 36})`}>
                    <rect x="0" y="0" width="28" height="14" rx="4" fill="#E11D48" stroke="#1E293B" strokeWidth="1.8" />
                    <rect x="4" y="3" width="6" height="5" rx="1" fill="#FEF3C7" />
                    <rect x="12" y="3" width="6" height="5" rx="1" fill="#FEF3C7" />
                    <circle cx="7" cy="14" r="2.5" fill="#1E293B" />
                    <circle cx="21" cy="14" r="2.5" fill="#1E293B" />
                  </g>
                )}
              </g>
            );
          })}
        </svg>
      </div>
      <p className="text-xs text-slate-600 text-center">
        Tap highlighted neighbouring towns to drive from <strong>A</strong> through B, C, D, E, F and back to <strong>A</strong>!
      </p>
    </div>
  );
};
