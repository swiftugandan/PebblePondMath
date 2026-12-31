import React, { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import { Printer, X } from 'lucide-react';
import { STRAND_META } from '../data/stemCurriculum';
import { soundFx } from '../lib/doodleSoundFx';
import type { StemPuzzle } from '../types';

/** High-contrast black-and-white vector schematic tailored to every single one of all 83 puzzles */
const WorksheetDiagram: React.FC<{ puzzle: StemPuzzle }> = ({ puzzle }) => {
  const m = puzzle.manipulative;
  const mode = String(puzzle.config.mode ?? '');

  // 1. Pin / Card / Bucket Combos (#1, #3, #5, #9, #14, #32)
  if (m === 'pin_card_combo') {
    const items = (puzzle.config.items as number[] | undefined) ?? (puzzle.config.pool as number[] | undefined) ?? [1, 2, 3, 4];
    if (mode === 'bowling') {
      return (
        <div className="flex items-end justify-center gap-5 py-1.5">
          {items.map((n) => (
            <svg key={n} width="42" height="72" viewBox="0 0 52 90">
              <path
                d="M 26 8 C 32 8, 34 17, 30 25 C 38 38, 41 62, 34 82 L 18 82 C 11 62, 14 38, 22 25 C 18 17, 20 8, 26 8 Z"
                fill="#FFFFFF"
                stroke="#0F172A"
                strokeWidth="2.4"
              />
              <line x1="19" y1="30" x2="33" y2="30" stroke="#0F172A" strokeWidth="2" />
              <text x="26" y="61" textAnchor="middle" fontSize="20" fontWeight="700" fill="#0F172A" fontFamily="JetBrains Mono, monospace">
                {n}
              </text>
            </svg>
          ))}
        </div>
      );
    }
    if (mode === 'repeat_throws') {
      return (
        <div className="flex items-center justify-center gap-5 py-1.5">
          {items.map((n) => (
            <svg key={n} width="54" height="58" viewBox="0 0 56 60">
              <polygon points="8,14 48,14 42,54 14,54" fill="#FFFFFF" stroke="#0F172A" strokeWidth="2.2" />
              <ellipse cx="28" cy="14" rx="20" ry="5" fill="#FFFFFF" stroke="#0F172A" strokeWidth="2" />
              <text x="28" y="40" textAnchor="middle" fontSize="16" fontWeight="700" fill="#0F172A" fontFamily="JetBrains Mono, monospace">
                {n}
              </text>
            </svg>
          ))}
        </div>
      );
    }
    return (
      <div className="flex flex-wrap items-center justify-center gap-2 py-2">
        {items.map((n) => (
          <div
            key={n}
            className="w-11 h-14 rounded-lg border-2 border-slate-900 bg-white flex items-center justify-center font-mono text-lg font-bold text-slate-900"
          >
            {n}
          </div>
        ))}
      </div>
    );
  }

  // 2. Coins / Stamps / Money Bags / Coin Rail (#2, #16, #26, #37, #55)
  if (m === 'coin_rail') {
    return (
      <div className="space-y-2 py-1">
        <div className="flex items-center justify-center gap-3">
          {[1, 2, 3, 4, 5].map((slot) => (
            <div key={slot} className="flex flex-col items-center gap-1">
              <div className="w-12 h-12 rounded-full border-2 border-slate-900 flex items-center justify-center font-mono text-xs text-slate-500">
                ___p
              </div>
              <span className="text-[10px] font-mono text-slate-600">Slot {slot}</span>
            </div>
          ))}
        </div>
        <div className="text-center font-mono text-[11px] text-slate-700">
          Coins to place once each: 1p · 2p · 5p · 10p · 20p
        </div>
      </div>
    );
  }

  if (m === 'coin_shop') {
    const coins = (puzzle.config.coins as number[] | undefined) ?? [1, 2, 5, 10, 20];
    if (mode === 'money_bags') {
      return (
        <div className="flex items-center justify-center gap-4 py-2">
          {['Bag 1', 'Bag 2', 'Bag 3', 'Bag 4'].map((b) => (
            <svg key={b} width="64" height="66" viewBox="0 0 64 66">
              <path
                d="M 20 16 L 16 7 L 32 13 L 48 7 L 44 16 C 54 24, 56 54, 42 58 L 22 58 C 8 54, 10 24, 20 16 Z"
                fill="#FFFFFF"
                stroke="#0F172A"
                strokeWidth="2.2"
              />
              <line x1="19" y1="17" x2="45" y2="17" stroke="#0F172A" strokeWidth="1.8" />
              <text x="32" y="34" textAnchor="middle" fontSize="9.5" fontWeight="700" fill="#0F172A">{b}</text>
              <text x="32" y="49" textAnchor="middle" fontSize="11" fontFamily="JetBrains Mono, monospace" fill="#475569">___p</text>
            </svg>
          ))}
        </div>
      );
    }
    if (mode === 'stamps') {
      return (
        <div className="flex flex-wrap items-center justify-center gap-3 py-2">
          {coins.map((c) => (
            <div
              key={c}
              className="w-12 h-14 border-2 border-dashed border-slate-900 flex items-center justify-center font-mono text-sm font-bold text-slate-900"
            >
              {c}p
            </div>
          ))}
        </div>
      );
    }
    return (
      <div className="flex flex-wrap items-center justify-center gap-3 py-2">
        {coins.map((c) => (
          <div
            key={c}
            className="w-12 h-12 rounded-full border-2 border-slate-900 flex items-center justify-center font-mono text-sm font-bold text-slate-900"
          >
            {c}p
          </div>
        ))}
      </div>
    );
  }

  // 3. Symmetry Line (#13)
  if (m === 'symmetry_line') {
    return (
      <div className="flex items-center justify-center gap-2 py-2">
        {[1, 2, 3].map((i) => (
          <div key={i} className="w-11 h-11 border-2 border-slate-900 rounded-md" />
        ))}
        <div className="h-14 border-l-2 border-dashed border-slate-900 mx-1" />
        {[4, 5, 6].map((i) => (
          <div key={i} className="w-11 h-11 border-2 border-slate-900 rounded-md" />
        ))}
      </div>
    );
  }

  // 4. Spatial Sum (Cross-Road #17 & Albert Square #68)
  if (m === 'spatial_sum') {
    if (mode === 'cross') {
      return (
        <div className="grid grid-cols-3 gap-1.5 w-36 mx-auto py-1">
          <div />
          <div className="w-10 h-10 rounded-full border-2 border-slate-900" />
          <div />
          <div className="w-10 h-10 rounded-full border-2 border-slate-900" />
          <div className="w-10 h-10 rounded-full border-2 border-slate-900" />
          <div className="w-10 h-10 rounded-full border-2 border-slate-900" />
          <div />
          <div className="w-10 h-10 rounded-full border-2 border-slate-900" />
          <div />
        </div>
      );
    }
    return (
      <div className="grid grid-cols-3 gap-1.5 w-36 mx-auto py-1">
        {[0, 1, 2, 3, 4, 5, 6, 7, 8].map((i) =>
          i === 4 ? (
            <div key={i} className="w-10 h-10 flex items-center justify-center text-[10px] font-bold text-slate-600">
              15
            </div>
          ) : (
            <div key={i} className="w-10 h-10 border-2 border-slate-900 rounded-md" />
          ),
        )}
      </div>
    );
  }

  // 5. Crew Builder (#18, #23, #29, #35, #44, #66, #70, #73, #79)
  if (m === 'crew_builder') {
    const itemA = puzzle.config.itemA as { label?: string; unit?: number } | undefined;
    const itemB = puzzle.config.itemB as { label?: string; unit?: number } | undefined;
    const itemC = puzzle.config.itemC as { label?: string; unit?: number } | undefined;
    const items = [itemA, itemB, itemC].filter(Boolean) as { label?: string; unit?: number }[];
    const totalTarget = puzzle.config.targetTotal as number | undefined;
    const unitName = String(puzzle.config.unitName ?? 'total');
    return (
      <div className="space-y-2 py-1">
        <table className="mx-auto border-collapse text-xs text-center font-mono">
          <thead>
            <tr>
              {items.map((it, i) => (
                <th key={i} className="px-3 py-1.5 border border-slate-900 font-sans font-bold">
                  {it.label ?? `Item ${i + 1}`}
                  {typeof it.unit === 'number' ? ` (${it.unit})` : ''}
                </th>
              ))}
              <th className="px-3 py-1.5 border border-slate-900 font-sans font-bold">
                Target ({totalTarget ?? '?'} {unitName})
              </th>
            </tr>
          </thead>
          <tbody>
            {[0, 1, 2].map((r) => (
              <tr key={r}>
                {items.map((_, i) => (
                  <td key={i} className="h-7 border border-slate-900" />
                ))}
                <td className="h-7 border border-slate-900 text-slate-400">✓ / ✗</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    );
  }

  // 6. Partition Scale (#10, #31, #39)
  if (m === 'partition_scale') {
    const labels =
      (puzzle.config.bucketLabels as string[] | undefined) ??
      (mode === 'cats' ? ['Cat 1', 'Cat 2', 'Cat 3'] : ['Group 1', 'Group 2', 'Group 3']);
    const total = puzzle.config.total as number | undefined;
    return (
      <div className="space-y-1.5 py-1">
        <div className="flex items-center justify-center gap-4">
          {labels.map((lbl) => (
            <div key={lbl} className="w-24 py-2.5 rounded-xl border-2 border-slate-900 text-center">
              <div className="text-[11px] font-bold text-slate-900">{lbl}</div>
              <div className="font-mono text-sm text-slate-500 mt-1">_____</div>
            </div>
          ))}
        </div>
        {typeof total === 'number' && (
          <div className="text-center font-mono text-[11px] text-slate-700">
            Total across all {labels.length}: <strong>{total}</strong>
          </div>
        )}
      </div>
    );
  }

  // 7. Remainder Detective (#28, #30, #38)
  if (m === 'remainder_detective') {
    if (mode === 'detective') {
      return (
        <div className="flex items-center justify-center gap-4 py-1.5">
          <div className="flex items-center gap-1.5">
            <div className="w-12 h-14 border-2 border-slate-900 rounded-md flex items-end justify-center pb-1 text-[10px] font-mono text-slate-500">
              Tens
            </div>
            <div className="w-12 h-14 border-2 border-slate-900 rounded-md flex items-end justify-center pb-1 text-[10px] font-mono text-slate-500">
              Ones
            </div>
          </div>
          <div className="text-xs text-slate-800 space-y-0.5 text-left">
            <div>☐ Even / Odd clue checked</div>
            <div>☐ Digit sum clue checked</div>
            <div>☐ Multiple / factor clue checked</div>
          </div>
        </div>
      );
    }
    const min = Number(puzzle.config.min ?? 1);
    const max = Number(puzzle.config.max ?? 25);
    const step = Math.max(1, Math.round((max - min) / 6));
    const ticks = Array.from({ length: 7 }, (_, i) => Math.min(max, min + i * step));
    return (
      <svg viewBox="0 0 320 56" className="w-full max-w-sm h-14 mx-auto">
        <line x1="20" y1="26" x2="300" y2="26" stroke="#0F172A" strokeWidth="2.2" />
        {ticks.map((v, i) => {
          const x = 20 + i * (280 / 6);
          return (
            <g key={i}>
              <line x1={x} y1="18" x2={x} y2="34" stroke="#0F172A" strokeWidth="2" />
              <text x={x} y="49" textAnchor="middle" fontSize="11" fontFamily="JetBrains Mono, monospace" fill="#0F172A">
                {v}
              </text>
            </g>
          );
        })}
      </svg>
    );
  }

  // 8. Balance Bars (#7, #34, #45, #57, #67)
  if (m === 'balance_bars') {
    if (mode === 'gold_bars') {
      const piles = [10, 6, 5, 3];
      return (
        <svg viewBox="0 0 280 96" className="w-64 h-24 mx-auto">
          <line x1="12" y1="34" x2="268" y2="34" stroke="#0F172A" strokeWidth="1.4" strokeDasharray="4 3" />
          <text x="268" y="29" textAnchor="end" fontSize="9" fontFamily="JetBrains Mono, monospace" fill="#475569">Equal height = 6</text>
          {piles.map((cnt, i) => {
            const x = 28 + i * 62;
            const h = cnt * 7;
            return (
              <g key={i}>
                <rect x={x} y={82 - h} width="38" height={h} fill="#FFFFFF" stroke="#0F172A" strokeWidth="2" />
                <text x={x + 19} y="94" textAnchor="middle" fontSize="11" fontWeight="700" fontFamily="JetBrains Mono, monospace" fill="#0F172A">
                  {cnt}
                </text>
              </g>
            );
          })}
        </svg>
      );
    }
    if (mode === 'esmerelda_coins') {
      return (
        <div className="flex items-center justify-center gap-3 py-1">
          {['Purse 1', 'Purse 2 (+2)', 'Purse 3 (+2)', 'Purse 4 (+2)'].map((lbl) => (
            <div key={lbl} className="px-2.5 py-2 rounded-xl border-2 border-slate-900 text-center">
              <div className="text-[10px] font-bold">{lbl}</div>
              <div className="font-mono text-xs text-slate-600 mt-1">£___</div>
            </div>
          ))}
        </div>
      );
    }
    if (mode === 'sandcastles') {
      return (
        <svg viewBox="0 0 290 92" className="w-72 h-24 mx-auto">
          {[32, 46, 60, 74].map((h, i) => {
            const x = 22 + i * 68;
            return (
              <g key={i}>
                <path
                  d={`M ${x} 82 L ${x + 5} ${82 - h} H ${x + 15} V ${88 - h} H ${x + 25} V ${82 - h} H ${x + 35} L ${x + 40} 82 Z`}
                  fill="#FFFFFF"
                  stroke="#0F172A"
                  strokeWidth="2"
                />
                <text x={x + 20} y="75" textAnchor="middle" fontSize="10" fontFamily="JetBrains Mono, monospace" fill="#0F172A">
                  ___cm
                </text>
              </g>
            );
          })}
        </svg>
      );
    }
    if (mode === 'presents') {
      return (
        <div className="flex flex-wrap items-center justify-center gap-4 py-1 text-xs font-mono">
          {['A + B = 5 kg', 'B + C = 7 kg', 'A + C = 6 kg'].map((eq) => (
            <div key={eq} className="px-3 py-2 rounded-lg border-2 border-slate-900 font-bold">
              {eq}
            </div>
          ))}
        </div>
      );
    }
    if (mode === 'francos_cafe') {
      return (
        <div className="flex flex-wrap items-center justify-center gap-4 py-1 text-xs font-mono">
          {['Coffee + Sandwich = £3.50', 'Sandwich + Cake = £4.20', 'Coffee + Cake = £2.70'].map((eq) => (
            <div key={eq} className="px-3 py-1.5 rounded-lg border-2 border-slate-900 font-bold">
              {eq}
            </div>
          ))}
        </div>
      );
    }
  }

  // 9. Logic Sim — all 10 modes (#19, #22, #36, #41, #46, #48, #51, #69, #74, #75)
  if (m === 'logic_sim') {
    if (mode === 'coloured_shapes') {
      return (
        <div className="flex items-center justify-center gap-5 py-1.5">
          {[1, 2, 3, 4].map((slot) => (
            <div key={slot} className="flex flex-col items-center gap-1">
              <div className="w-12 h-12 rounded-lg border-2 border-slate-900" />
              <span className="font-mono text-[10px] font-bold">Spot {slot}</span>
            </div>
          ))}
        </div>
      );
    }
    if (mode === 'tree_stars') {
      return (
        <svg viewBox="0 0 260 105" className="w-60 h-24 mx-auto">
          <polygon points="130,8 88,42 172,42" fill="#FFFFFF" stroke="#0F172A" strokeWidth="2" />
          <polygon points="130,30 74,68 186,68" fill="#FFFFFF" stroke="#0F172A" strokeWidth="2" />
          <polygon points="130,54 60,92 200,92" fill="#FFFFFF" stroke="#0F172A" strokeWidth="2" />
          <rect x="120" y="92" width="20" height="10" fill="#0F172A" />
          <circle cx="130" cy="30" r="6" fill="#FFFFFF" stroke="#0F172A" strokeWidth="1.6" />
          <circle cx="110" cy="56" r="6" fill="#FFFFFF" stroke="#0F172A" strokeWidth="1.6" />
          <circle cx="150" cy="56" r="6" fill="#FFFFFF" stroke="#0F172A" strokeWidth="1.6" />
        </svg>
      );
    }
    if (mode === 'jewel_split') {
      const gems = [2, 3, 5, 6, 8];
      return (
        <div className="flex items-center justify-center gap-3 py-1.5">
          {gems.map((v) => (
            <svg key={v} width="46" height="42" viewBox="0 0 56 50">
              <polygon points="14,6 42,6 52,20 28,46 4,20" fill="#FFFFFF" stroke="#0F172A" strokeWidth="2.2" />
              <line x1="4" y1="20" x2="52" y2="20" stroke="#0F172A" strokeWidth="1.4" />
              <text x="28" y="34" textAnchor="middle" fontSize="14" fontWeight="700" fontFamily="JetBrains Mono, monospace" fill="#0F172A">
                {v}
              </text>
            </svg>
          ))}
        </div>
      );
    }
    if (mode === 'logic_matrix') {
      const rows = (puzzle.config.rows as string[] | undefined) ?? ['Dawn', 'Mark', 'Josh', 'Tina'];
      const cols = (puzzle.config.cols as string[] | undefined) ?? ['Spider', 'Curly', 'Ace', 'Fudgy'];
      const clues = (puzzle.config.clues as string[] | undefined) ?? [];
      return (
        <div className="space-y-2">
          <div className="text-xs text-slate-800 space-y-0.5">
            {clues.map((c, i) => (
              <div key={i}>{c}</div>
            ))}
          </div>
          <table className="mx-auto border-collapse text-xs text-center">
            <thead>
              <tr>
                <th className="p-1.5 border border-slate-900">Friend</th>
                {cols.map((c) => (
                  <th key={c} className="p-1.5 border border-slate-900">{c}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {rows.map((r) => (
                <tr key={r}>
                  <td className="p-1.5 border border-slate-900 font-bold text-left">{r}</td>
                  {cols.map((c) => (
                    <td key={c} className="w-12 h-7 border border-slate-900" />
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      );
    }
    if (mode === 'river_boat') {
      return (
        <svg viewBox="0 0 320 88" className="w-full max-w-sm h-20 mx-auto">
          <rect x="6" y="12" width="84" height="64" rx="6" fill="#FFFFFF" stroke="#0F172A" strokeWidth="2" />
          <text x="48" y="34" textAnchor="middle" fontSize="10" fontWeight="700" fill="#0F172A">West Bank</text>
          <text x="48" y="54" textAnchor="middle" fontSize="9.5" fontFamily="JetBrains Mono, monospace" fill="#334155">100 · 50 · 50kg</text>
          <path d="M 102 68 Q 130 60 160 68 T 218 68" fill="none" stroke="#0F172A" strokeWidth="1.8" />
          <path d="M 128 52 L 138 64 H 182 L 192 52 Z" fill="#FFFFFF" stroke="#0F172A" strokeWidth="2" />
          <text x="160" y="45" textAnchor="middle" fontSize="9" fontWeight="700" fill="#0F172A">Boat ≤ 100kg</text>
          <rect x="230" y="12" width="84" height="64" rx="6" fill="#FFFFFF" stroke="#0F172A" strokeWidth="2" />
          <text x="272" y="48" textAnchor="middle" fontSize="10" fontWeight="700" fill="#0F172A">East Bank</text>
        </svg>
      );
    }
    if (mode === 'knight_seats') {
      return (
        <div className="flex items-center justify-center gap-4 py-1.5">
          {[1, 2, 3, 4].map((seat) => (
            <div key={seat} className="w-16 py-2 rounded-t-xl border-2 border-slate-900 text-center">
              <div className="text-[10px] font-bold">Throne {seat}</div>
              <div className="font-mono text-xs text-slate-500 mt-1">____</div>
            </div>
          ))}
        </div>
      );
    }
    if (mode === 'lighthouses') {
      return (
        <svg viewBox="0 0 320 76" className="w-full max-w-sm h-20 mx-auto">
          <line x1="20" y1="42" x2="300" y2="42" stroke="#0F172A" strokeWidth="2" />
          {[0, 3, 6, 9, 12, 15, 18, 21, 24].map((t, i) => {
            const x = 20 + i * 35;
            return (
              <g key={t}>
                <line x1={x} y1="35" x2={x} y2="49" stroke="#0F172A" strokeWidth="1.8" />
                <text x={x} y="64" textAnchor="middle" fontSize="9.5" fontFamily="JetBrains Mono, monospace" fill="#0F172A">
                  {t}s
                </text>
              </g>
            );
          })}
          <text x="20" y="20" fontSize="10" fontWeight="700" fill="#0F172A">Mark Lighthouse A flashes above &amp; B flashes below:</text>
        </svg>
      );
    }
    if (mode === 'coin_table') {
      return (
        <div className="flex items-center justify-center gap-3 py-1.5">
          {['H', 'H', 'T', 'H', 'T', 'T'].map((face, i) => (
            <div key={i} className="w-10 h-10 rounded-full border-2 border-slate-900 flex items-center justify-center font-mono text-sm font-bold">
              {face}
            </div>
          ))}
        </div>
      );
    }
    if (mode === 'tennis_logic') {
      return (
        <svg viewBox="0 0 260 84" className="w-60 h-20 mx-auto">
          <rect x="16" y="10" width="228" height="64" fill="#FFFFFF" stroke="#0F172A" strokeWidth="2.2" />
          <line x1="130" y1="6" x2="130" y2="78" stroke="#0F172A" strokeWidth="2.2" strokeDasharray="4 3" />
          <text x="72" y="34" textAnchor="middle" fontSize="10" fontWeight="700" fill="#0F172A">Pair 1</text>
          <text x="72" y="54" textAnchor="middle" fontSize="10" fontFamily="JetBrains Mono, monospace" fill="#475569">____ &amp; ____</text>
          <text x="188" y="34" textAnchor="middle" fontSize="10" fontWeight="700" fill="#0F172A">Pair 2</text>
          <text x="188" y="54" textAnchor="middle" fontSize="10" fontFamily="JetBrains Mono, monospace" fill="#475569">____ &amp; ____</text>
        </svg>
      );
    }
    if (mode === 'bus_routes') {
      return (
        <svg viewBox="0 0 280 108" className="w-64 h-24 mx-auto">
          <line x1="48" y1="54" x2="140" y2="20" stroke="#0F172A" strokeWidth="2" />
          <line x1="140" y1="20" x2="232" y2="54" stroke="#0F172A" strokeWidth="2" />
          <line x1="48" y1="54" x2="140" y2="88" stroke="#0F172A" strokeWidth="2" />
          <line x1="140" y1="88" x2="232" y2="54" stroke="#0F172A" strokeWidth="2" />
          <line x1="140" y1="20" x2="140" y2="88" stroke="#0F172A" strokeWidth="1.6" strokeDasharray="4 3" />
          {[
            { x: 48, y: 54, t: 'A' },
            { x: 140, y: 20, t: 'B' },
            { x: 232, y: 54, t: 'C' },
            { x: 140, y: 88, t: 'D' },
          ].map((v) => (
            <g key={v.t}>
              <circle cx={v.x} cy={v.y} r="13" fill="#FFFFFF" stroke="#0F172A" strokeWidth="2" />
              <text x={v.x} y={v.y + 4} textAnchor="middle" fontSize="11" fontWeight="700" fontFamily="JetBrains Mono, monospace" fill="#0F172A">
                {v.t}
              </text>
            </g>
          ))}
        </svg>
      );
    }
  }

  // 10. Math Workbench — all 11 modes (#8, #42, #49, #50, #63, #64, #65, #71, #76, #80, #81)
  if (m === 'math_workbench') {
    if (mode === 'fair_coins') {
      return (
        <div className="flex items-center justify-center gap-3 py-1.5 font-mono text-sm font-bold">
          <div className="w-12 h-12 rounded-full border-2 border-slate-900 flex items-center justify-center">___p</div>
          <span>+</span>
          <div className="w-12 h-12 rounded-full border-2 border-slate-900 flex items-center justify-center">___p</div>
          <span>+</span>
          <div className="w-12 h-12 rounded-full border-2 border-slate-900 flex items-center justify-center">___p</div>
          <span>= 15p</span>
        </div>
      );
    }
    if (mode === 'stickers') {
      return (
        <svg viewBox="0 0 280 78" className="w-64 h-20 mx-auto">
          <polygon points="140,42 128,68 152,68" fill="#FFFFFF" stroke="#0F172A" strokeWidth="2" />
          <line x1="36" y1="40" x2="244" y2="40" stroke="#0F172A" strokeWidth="2.6" />
          <rect x="40" y="16" width="84" height="22" rx="4" fill="#FFFFFF" stroke="#0F172A" strokeWidth="1.8" />
          <text x="82" y="31" textAnchor="middle" fontSize="10" fontWeight="700" fontFamily="JetBrains Mono, monospace" fill="#0F172A">Left Pan</text>
          <rect x="156" y="16" width="84" height="22" rx="4" fill="#FFFFFF" stroke="#0F172A" strokeWidth="1.8" />
          <text x="198" y="31" textAnchor="middle" fontSize="10" fontWeight="700" fontFamily="JetBrains Mono, monospace" fill="#0F172A">Right Pan</text>
        </svg>
      );
    }
    if (mode === 'boot_sizes') {
      return (
        <table className="mx-auto border-collapse text-xs font-mono text-center">
          <thead>
            <tr>
              <th className="px-3 py-1 border border-slate-900">Foot (cm)</th>
              <th className="px-3 py-1 border border-slate-900">18</th>
              <th className="px-3 py-1 border border-slate-900">20</th>
              <th className="px-3 py-1 border border-slate-900">22</th>
              <th className="px-3 py-1 border border-slate-900">24</th>
            </tr>
          </thead>
          <tbody>
            <tr>
              <td className="px-3 py-1 border border-slate-900 font-bold">Boot Size</td>
              <td className="px-3 py-1 border border-slate-900" />
              <td className="px-3 py-1 border border-slate-900" />
              <td className="px-3 py-1 border border-slate-900" />
              <td className="px-3 py-1 border border-slate-900" />
            </tr>
          </tbody>
        </table>
      );
    }
    if (mode === 'ski_lift') {
      return (
        <svg viewBox="0 0 260 96" className="w-60 h-24 mx-auto">
          <ellipse cx="130" cy="48" rx="95" ry="34" fill="none" stroke="#0F172A" strokeWidth="2.2" strokeDasharray="5 3" />
          <circle cx="130" cy="14" r="13" fill="#FFFFFF" stroke="#0F172A" strokeWidth="2" />
          <text x="130" y="18" textAnchor="middle" fontSize="10" fontWeight="700" fontFamily="JetBrains Mono, monospace" fill="#0F172A">14</text>
          <circle cx="130" cy="82" r="13" fill="#FFFFFF" stroke="#0F172A" strokeWidth="2" />
          <text x="130" y="86" textAnchor="middle" fontSize="10" fontWeight="700" fontFamily="JetBrains Mono, monospace" fill="#0F172A">42</text>
          <line x1="130" y1="27" x2="130" y2="69" stroke="#0F172A" strokeWidth="1.4" strokeDasharray="3 3" />
          <text x="130" y="52" textAnchor="middle" fontSize="9.5" fill="#475569">Opposite chairs</text>
        </svg>
      );
    }
    if (mode === 'jacks_book') {
      return (
        <svg viewBox="0 0 240 84" className="w-56 h-20 mx-auto">
          <rect x="24" y="10" width="96" height="64" rx="4" fill="#FFFFFF" stroke="#0F172A" strokeWidth="2.2" />
          <rect x="120" y="10" width="96" height="64" rx="4" fill="#FFFFFF" stroke="#0F172A" strokeWidth="2.2" />
          <text x="72" y="42" textAnchor="middle" fontSize="11" fontFamily="JetBrains Mono, monospace" fill="#0F172A">Page ___</text>
          <text x="168" y="42" textAnchor="middle" fontSize="11" fontFamily="JetBrains Mono, monospace" fill="#0F172A">Page ___</text>
          <text x="120" y="65" textAnchor="middle" fontSize="9.5" fontWeight="700" fill="#475569">Sum = 157</text>
        </svg>
      );
    }
    if (mode === 'flash_harry') {
      return (
        <table className="mx-auto border-collapse text-xs font-mono text-center">
          <thead>
            <tr>
              <th className="px-3 py-1 border border-slate-900">Day</th>
              <th className="px-3 py-1 border border-slate-900">Start (£)</th>
              <th className="px-3 py-1 border border-slate-900">Spent (£)</th>
              <th className="px-3 py-1 border border-slate-900">Left (£)</th>
            </tr>
          </thead>
          <tbody>
            {[1, 2, 3, 4].map((d) => (
              <tr key={d}>
                <td className="px-3 py-1 border border-slate-900 font-bold">Day {d}</td>
                <td className="px-3 py-1 border border-slate-900" />
                <td className="px-3 py-1 border border-slate-900" />
                <td className="px-3 py-1 border border-slate-900">{d === 4 ? '£0' : ''}</td>
              </tr>
            ))}
          </tbody>
        </table>
      );
    }
    if (mode === 'age_riddles') {
      return (
        <div className="flex flex-wrap items-center justify-center gap-4 py-1 text-xs font-mono">
          {['Person 1: ____ yrs', 'Person 2: ____ yrs', 'Person 3: ____ yrs'].map((lbl) => (
            <div key={lbl} className="px-3 py-2 rounded-lg border-2 border-slate-900 font-bold">
              {lbl}
            </div>
          ))}
        </div>
      );
    }
    if (mode === 'pet_shop') {
      return (
        <table className="mx-auto border-collapse text-xs font-mono text-center">
          <thead>
            <tr>
              <th className="px-3 py-1 border border-slate-900">Pet</th>
              <th className="px-3 py-1 border border-slate-900">Price</th>
              <th className="px-3 py-1 border border-slate-900">How Many?</th>
              <th className="px-3 py-1 border border-slate-900">Cost</th>
            </tr>
          </thead>
          <tbody>
            {[
              ['Dog', '£10'],
              ['Cat', '£3'],
              ['Mouse', '50p'],
            ].map(([pet, price]) => (
              <tr key={pet}>
                <td className="px-3 py-1 border border-slate-900 font-bold">{pet}</td>
                <td className="px-3 py-1 border border-slate-900">{price}</td>
                <td className="px-3 py-1 border border-slate-900" />
                <td className="px-3 py-1 border border-slate-900" />
              </tr>
            ))}
          </tbody>
        </table>
      );
    }
    if (mode === 'slick_jim') {
      return (
        <svg viewBox="0 0 280 72" className="w-64 h-18 mx-auto">
          <circle cx="48" cy="36" r="24" fill="#FFFFFF" stroke="#0F172A" strokeWidth="2.2" />
          <line x1="48" y1="36" x2="48" y2="20" stroke="#0F172A" strokeWidth="2" />
          <line x1="48" y1="36" x2="60" y2="40" stroke="#0F172A" strokeWidth="2" />
          <text x="90" y="30" fontSize="10.5" fontWeight="700" fill="#0F172A">Real time vs Slow watch</text>
          <text x="90" y="48" fontSize="10" fontFamily="JetBrains Mono, monospace" fill="#334155">1 real hr → _____ watch mins</text>
        </svg>
      );
    }
    if (mode === 'cola_bath') {
      return (
        <svg viewBox="0 0 260 88" className="w-60 h-20 mx-auto">
          <path d="M 28 24 H 212 L 200 66 C 196 74, 186 76, 174 76 H 66 C 54 76, 44 74, 40 66 Z" fill="#FFFFFF" stroke="#0F172A" strokeWidth="2.2" />
          <rect x="20" y="20" width="200" height="7" rx="3" fill="#FFFFFF" stroke="#0F172A" strokeWidth="2" />
          <text x="120" y="54" textAnchor="middle" fontSize="11" fontWeight="700" fontFamily="JetBrains Mono, monospace" fill="#0F172A">
            Bath ≈ ____ L · Can = 330 ml
          </text>
        </svg>
      );
    }
    if (mode === 'millennium') {
      return (
        <svg viewBox="0 0 300 76" className="w-72 h-20 mx-auto">
          <circle cx="44" cy="38" r="24" fill="#FFFFFF" stroke="#0F172A" strokeWidth="2.2" />
          <line x1="44" y1="38" x2="44" y2="21" stroke="#0F172A" strokeWidth="2.2" />
          <line x1="44" y1="38" x2="57" y2="38" stroke="#0F172A" strokeWidth="2" />
          <text x="84" y="28" fontSize="10" fontWeight="700" fontFamily="JetBrains Mono, monospace" fill="#0F172A">1,000,000 seconds =</text>
          <text x="84" y="46" fontSize="10" fontFamily="JetBrains Mono, monospace" fill="#334155">____ days  ____ hrs  ____ mins</text>
        </svg>
      );
    }
  }

  // 11. Grid Lab — all 16 modes
  if (m === 'grid_lab') {
    if (mode === 'dice_board') {
      return (
        <div className="flex flex-wrap items-center justify-center gap-5 py-1">
          <div className="grid grid-cols-4 gap-1 w-40">
            {Array.from({ length: 16 }, (_, i) => i + 1).map((sq) => (
              <div
                key={sq}
                className={`h-8 border border-slate-900 flex items-center justify-center font-mono text-[10px] font-bold ${
                  sq === 11 || sq === 15 ? 'bg-slate-200' : 'bg-white'
                }`}
              >
                {sq === 9 ? '9★' : sq === 11 || sq === 15 ? `${sq}S` : sq === 16 ? '16⚑' : sq}
              </div>
            ))}
          </div>
          <div className="flex items-center gap-2 font-mono text-xs">
            <div className="w-10 h-10 rounded-lg border-2 border-slate-900 flex items-center justify-center">R1</div>
            <span>+</span>
            <div className="w-10 h-10 rounded-lg border-2 border-slate-900 flex items-center justify-center">R2</div>
          </div>
        </div>
      );
    }
    if (mode === 'odd_one_out') {
      const sampleTiles = [
        [1, 1, 0, 0, 1, 1, 0, 0, 0],
        [1, 0, 1, 0, 1, 0, 1, 0, 0],
        [0, 1, 0, 1, 1, 1, 0, 0, 0],
        [1, 1, 1, 1, 0, 0, 1, 0, 0],
        [0, 0, 1, 0, 1, 1, 0, 0, 1],
      ];
      return (
        <div className="flex items-center justify-center gap-3 py-1">
          {sampleTiles.map((cells, idx) => (
            <div key={idx} className="flex flex-col items-center gap-1">
              <div className="grid grid-cols-3 gap-0.5 w-11 h-11">
                {cells.map((v, ci) => (
                  <div key={ci} className={`border border-slate-900 ${v ? 'bg-slate-900' : 'bg-white'}`} />
                ))}
              </div>
              <span className="font-mono text-[10px] font-bold">{String.fromCharCode(65 + idx)}</span>
            </div>
          ))}
        </div>
      );
    }
    if (mode === 'path_climb') {
      const nodes = [
        { id: 'S', x: 140, y: 112 },
        { id: 'L1', x: 84, y: 80 },
        { id: 'R1', x: 196, y: 80 },
        { id: 'A', x: 42, y: 48 },
        { id: 'B', x: 90, y: 48 },
        { id: 'M', x: 140, y: 48 },
        { id: 'D', x: 190, y: 48 },
        { id: 'E', x: 238, y: 48 },
        { id: 'C', x: 140, y: 16 },
      ];
      const edges: [string, string][] = [
        ['S', 'L1'], ['S', 'R1'], ['L1', 'A'], ['L1', 'B'], ['L1', 'M'],
        ['R1', 'M'], ['R1', 'D'], ['R1', 'E'], ['A', 'C'], ['B', 'C'],
        ['M', 'C'], ['D', 'C'], ['E', 'C'],
      ];
      const byId = Object.fromEntries(nodes.map((n) => [n.id, n]));
      return (
        <svg viewBox="0 0 280 128" className="w-64 h-28 mx-auto">
          {edges.map(([u, v], i) => (
            <line key={i} x1={byId[u].x} y1={byId[u].y} x2={byId[v].x} y2={byId[v].y} stroke="#0F172A" strokeWidth="1.6" />
          ))}
          {nodes.map((n) => (
            <g key={n.id}>
              <circle cx={n.x} cy={n.y} r="10" fill="#FFFFFF" stroke="#0F172A" strokeWidth="1.8" />
              <text x={n.x} y={n.y + 3.5} textAnchor="middle" fontSize="8.5" fontWeight="700" fontFamily="JetBrains Mono, monospace" fill="#0F172A">
                {n.id}
              </text>
            </g>
          ))}
        </svg>
      );
    }
    if (mode === 'rect_builder') {
      return (
        <div className="grid grid-cols-8 gap-0.5 w-52 mx-auto py-1">
          {Array.from({ length: 48 }).map((_, i) => (
            <div key={i} className="w-6 h-6 border border-slate-900 bg-white" />
          ))}
        </div>
      );
    }
    if (mode === 'roly_poly') {
      return (
        <div className="flex items-center justify-center gap-6 py-1">
          <div className="grid grid-cols-3 gap-1 w-24">
            {[0, 1, 2, 3, 4, 5, 6, 7, 8].map((i) => (
              <div key={i} className="w-7 h-7 border border-slate-900 flex items-center justify-center font-mono text-xs font-bold">
                {i === 0 ? '1' : i === 2 || i === 8 ? '★' : ''}
              </div>
            ))}
          </div>
          <div className="text-[11px] font-mono text-slate-700 space-y-0.5">
            <div>Start: Top = 1, Bottom = 6</div>
            <div>Opposite faces always sum to 7</div>
          </div>
        </div>
      );
    }
    if (mode === 'folded_shapes') {
      return (
        <svg viewBox="0 0 180 80" className="w-44 h-20 mx-auto">
          <rect x="12" y="8" width="64" height="64" fill="#FFFFFF" stroke="#0F172A" strokeWidth="2" />
          <line x1="44" y1="8" x2="44" y2="72" stroke="#0F172A" strokeWidth="1.5" strokeDasharray="3 3" />
          <line x1="12" y1="40" x2="76" y2="40" stroke="#0F172A" strokeWidth="1.5" strokeDasharray="3 3" />
          <text x="94" y="44" fontSize="14" fontWeight="700" fill="#0F172A">→</text>
          <rect x="116" y="18" width="44" height="44" fill="#FFFFFF" stroke="#0F172A" strokeWidth="2" />
          <polygon points="116,18 134,18 116,36" fill="none" stroke="#0F172A" strokeWidth="1.6" strokeDasharray="2 2" />
        </svg>
      );
    }
    if (mode === 'matchbox_3d') {
      return (
        <svg viewBox="0 0 280 84" className="w-64 h-20 mx-auto">
          <polygon points="20,28 110,28 124,18 34,18" fill="#FFFFFF" stroke="#0F172A" strokeWidth="2" />
          <rect x="20" y="28" width="90" height="36" fill="#FFFFFF" stroke="#0F172A" strokeWidth="2" />
          <polygon points="110,28 124,18 124,54 110,64" fill="#E2E8F0" stroke="#0F172A" strokeWidth="2" />
          <text x="65" y="50" textAnchor="middle" fontSize="9.5" fontWeight="700" fill="#0F172A">Tray</text>
          <text x="144" y="48" textAnchor="middle" fontSize="14" fontWeight="700" fill="#0F172A">→</text>
          <polygon points="164,24 248,24 262,14 178,14" fill="#FFFFFF" stroke="#0F172A" strokeWidth="2" />
          <rect x="164" y="24" width="84" height="42" fill="#FFFFFF" stroke="#0F172A" strokeWidth="2" />
          <text x="206" y="49" textAnchor="middle" fontSize="9.5" fontWeight="700" fill="#0F172A">Sleeve</text>
        </svg>
      );
    }
    if (mode === 'crowd_sample') {
      return (
        <div className="space-y-1.5 py-1">
          <div className="grid grid-cols-5 gap-1 w-48 mx-auto">
            {Array.from({ length: 20 }).map((_, i) => (
              <div key={i} className="h-7 border border-slate-900 flex flex-wrap gap-0.5 p-0.5 items-center justify-center">
                {[0, 1, 2, 3, 4, 5].map((d) => (
                  <span key={d} className="w-1 h-1 rounded-full bg-slate-900" />
                ))}
              </div>
            ))}
          </div>
          <div className="text-center font-mono text-[11px] text-slate-700">
            Count 1 square (≈ 15 people) × 20 squares = _______
          </div>
        </div>
      );
    }
    if (mode === 'parity_grid' || mode === 'no_square' || mode === 'half_and_half' || mode === 'sleigh_ride') {
      const cols = mode === 'parity_grid' || mode === 'sleigh_ride' ? 5 : 4;
      const rows = mode === 'parity_grid' ? 5 : 4;
      return (
        <div
          className="grid gap-1 mx-auto py-1"
          style={{ gridTemplateColumns: `repeat(${cols}, 28px)`, width: `${cols * 32}px` }}
        >
          {Array.from({ length: rows * cols }).map((_, i) => (
            <div key={i} className="w-7 h-7 border border-slate-900 bg-white" />
          ))}
        </div>
      );
    }
    if (mode === 'maze_100') {
      const grid = (puzzle.config.grid as number[][] | undefined) ?? [
        [0, 12, 18, 7],
        [16, 13, 9, 21],
        [8, 19, 14, 11],
        [22, 6, 17, 15],
      ];
      return (
        <div className="grid grid-cols-4 gap-1 w-44 mx-auto py-1">
          {grid.flat().map((v, i) => (
            <div key={i} className="h-9 border border-slate-900 flex items-center justify-center font-mono text-xs font-bold">
              {v}
            </div>
          ))}
        </div>
      );
    }
    if (mode === 'shape_counter') {
      const isSpot2 = puzzle.config.variant === 'spot2';
      return (
        <div className="flex items-center justify-center gap-6 py-1">
          {isSpot2 ? (
            <>
              <svg viewBox="0 0 90 90" className="w-20 h-20">
                <rect x="8" y="8" width="74" height="74" fill="none" stroke="#0F172A" strokeWidth="2.2" />
                <line x1="8" y1="8" x2="82" y2="82" stroke="#0F172A" strokeWidth="2" />
                <line x1="82" y1="8" x2="8" y2="82" stroke="#0F172A" strokeWidth="2" />
              </svg>
              <svg viewBox="0 0 90 90" className="w-20 h-20">
                <rect x="8" y="8" width="74" height="74" fill="none" stroke="#0F172A" strokeWidth="2.2" />
                <line x1="33" y1="8" x2="33" y2="82" stroke="#0F172A" strokeWidth="1.8" />
                <line x1="57" y1="8" x2="57" y2="82" stroke="#0F172A" strokeWidth="1.8" />
                <line x1="8" y1="33" x2="82" y2="33" stroke="#0F172A" strokeWidth="1.8" />
                <line x1="8" y1="57" x2="82" y2="57" stroke="#0F172A" strokeWidth="1.8" />
              </svg>
            </>
          ) : (
            <>
              <svg viewBox="0 0 120 85" className="w-28 h-20">
                <polygon points="60,8 10,76 110,76" fill="none" stroke="#0F172A" strokeWidth="2.2" />
                <line x1="60" y1="8" x2="43" y2="76" stroke="#0F172A" strokeWidth="1.8" />
                <line x1="60" y1="8" x2="77" y2="76" stroke="#0F172A" strokeWidth="1.8" />
              </svg>
              <svg viewBox="0 0 126 56" className="w-28 h-14">
                <rect x="6" y="8" width="114" height="40" fill="none" stroke="#0F172A" strokeWidth="2.2" />
                <line x1="44" y1="8" x2="44" y2="48" stroke="#0F172A" strokeWidth="1.8" />
                <line x1="82" y1="8" x2="82" y2="48" stroke="#0F172A" strokeWidth="1.8" />
              </svg>
            </>
          )}
        </div>
      );
    }
    if (mode === 'grid_routes' || mode === 'straw_squares') {
      return (
        <svg viewBox="0 0 180 110" className="w-44 h-24 mx-auto">
          {[0, 1, 2].map((r) => (
            <line key={`h-${r}`} x1="20" y1={18 + r * 36} x2="160" y2={18 + r * 36} stroke="#0F172A" strokeWidth="1.8" />
          ))}
          {[0, 1, 2, 3].map((c) => (
            <line key={`v-${c}`} x1={20 + c * 46.6} y1="18" x2={20 + c * 46.6} y2="90" stroke="#0F172A" strokeWidth="1.8" />
          ))}
        </svg>
      );
    }
  }

  // 12. Tile Graph — all 10 modes
  if (m === 'tile_graph') {
    if (mode === 'crossword') {
      const cells = (puzzle.config.cells as { row: number; col: number; clueLabel: string }[] | undefined) ?? [];
      const clues = (puzzle.config.clues as string[] | undefined) ?? [];
      return (
        <div className="flex flex-wrap items-center justify-center gap-6 py-1">
          <div className="grid grid-cols-3 gap-0.5 w-28">
            {[0, 1, 2].map((r) =>
              [0, 1, 2].map((c) => {
                const cell = cells.find((x) => x.row === r && x.col === c);
                return cell ? (
                  <div key={`${r}-${c}`} className="w-9 h-9 border-2 border-slate-900 relative bg-white">
                    <span className="absolute top-0 left-0.5 text-[8px] font-bold">{cell.clueLabel}</span>
                  </div>
                ) : (
                  <div key={`${r}-${c}`} className="w-9 h-9 bg-slate-900" />
                );
              }),
            )}
          </div>
          <div className="text-[11px] text-slate-800 space-y-0.5 text-left">
            {clues.map((c, i) => (
              <div key={i}>{c}</div>
            ))}
          </div>
        </div>
      );
    }
    if (mode === 'number_lines') {
      return (
        <div className="flex flex-col items-center gap-2 py-1">
          <svg viewBox="0 0 180 110" className="w-44 h-24">
            <line x1="34" y1="22" x2="146" y2="88" stroke="#0F172A" strokeWidth="2" />
            <line x1="146" y1="22" x2="34" y2="88" stroke="#0F172A" strokeWidth="2" />
            {[
              [34, 22], [146, 22], [90, 55], [34, 88], [146, 88],
            ].map(([cx, cy], i) => (
              <circle key={i} cx={cx} cy={cy} r="14" fill="#FFFFFF" stroke="#0F172A" strokeWidth="2" />
            ))}
          </svg>
          <div className="font-mono text-[11px] text-slate-700">Tiles: 3 · 4 · 6 · 7 · 10 (Each line sums to 20)</div>
        </div>
      );
    }
    if (mode === 'ones_twos') {
      return (
        <div className="flex items-center justify-center gap-1.5 py-2 font-mono text-sm font-bold">
          {[2, 2, 2, 1, 1, 1].map((n, i) => (
            <React.Fragment key={i}>
              <span className="w-8 h-8 border-2 border-slate-900 rounded flex items-center justify-center">{n}</span>
              {i < 5 && <span className="w-5 h-5 rounded-full border border-slate-900 text-[10px] flex items-center justify-center">○</span>}
            </React.Fragment>
          ))}
          <span className="pl-1">= ____</span>
        </div>
      );
    }
    if (mode === 'digit_sum_builder') {
      return (
        <div className="space-y-1.5 py-1 text-center font-mono text-xs">
          <div className="font-sans font-bold text-slate-800">List numbers (no zeros) whose digits add up to 5:</div>
          <div className="flex flex-wrap justify-center gap-2">
            {Array.from({ length: 8 }).map((_, i) => (
              <span key={i} className="inline-block w-16 h-7 border-b-2 border-slate-900" />
            ))}
          </div>
        </div>
      );
    }
    if (mode === 'next_door') {
      return (
        <div className="space-y-1.5 py-1">
          <div className="grid grid-cols-10 gap-1 max-w-md mx-auto">
            {Array.from({ length: 10 }, (_, i) => (
              <div key={i} className="h-9 border-2 border-slate-900 flex flex-col items-center justify-start pt-0.5 text-[8px] font-mono text-slate-500">
                #{i + 1}
              </div>
            ))}
          </div>
          <div className="text-center font-mono text-[11px] text-slate-700">Place digits 0, 1, 2, 3, 4, 5, 6, 7, 8, 9 once each</div>
        </div>
      );
    }
    if (mode === 'make_five') {
      return (
        <div className="space-y-1.5 py-1">
          <div className="flex flex-wrap items-center justify-center gap-3">
            {[1, 2, 3, 4, 5].map((n) => (
              <div key={n} className="flex gap-0.5">
                <div className="w-8 h-9 border-2 border-slate-900" />
                <div className="w-8 h-9 border-2 border-slate-900" />
              </div>
            ))}
          </div>
          <div className="text-center font-mono text-[11px] text-slate-700">
            Use digits 0–9 once each to make FIVE 2-digit multiples of 3
          </div>
        </div>
      );
    }
    if (mode === 'neighbours_graph') {
      return (
        <svg viewBox="0 0 260 125" className="w-56 h-28 mx-auto">
          {[
            [35, 62, 95, 62],
            [130, 22, 95, 62],
            [130, 102, 95, 62],
            [95, 62, 165, 62],
            [130, 22, 165, 62],
            [130, 102, 165, 62],
            [165, 62, 225, 62],
            [130, 22, 35, 62],
            [130, 102, 225, 62],
          ].map(([x1, y1, x2, y2], i) => (
            <line key={i} x1={x1} y1={y1} x2={x2} y2={y2} stroke="#0F172A" strokeWidth="1.8" />
          ))}
          {[
            [35, 62],
            [95, 62],
            [130, 22],
            [130, 102],
            [165, 62],
            [225, 62],
          ].map(([cx, cy], i) => (
            <circle key={i} cx={cx} cy={cy} r="13" fill="#FFFFFF" stroke="#0F172A" strokeWidth="2" />
          ))}
        </svg>
      );
    }
    if (mode === 'abacus_25') {
      return (
        <svg viewBox="0 0 210 95" className="w-48 h-24 mx-auto">
          <line x1="20" y1="80" x2="190" y2="80" stroke="#0F172A" strokeWidth="3" />
          {['H', 'T', 'O'].map((lbl, i) => (
            <g key={lbl}>
              <line x1={55 + i * 50} y1="15" x2={55 + i * 50} y2="80" stroke="#0F172A" strokeWidth="2.5" />
              <text x={55 + i * 50} y="93" textAnchor="middle" fontSize="11" fontWeight="700" fill="#0F172A">
                {lbl}
              </text>
            </g>
          ))}
        </svg>
      );
    }
    if (mode === 'shape_puzzle') {
      const rows = [
        ['●', '●', '●', '●', '20'],
        ['●', '■', '●', '■', '24'],
        ['■', '▲', '■', '▲', '22'],
        ['▲', '★', '●', '★', '27'],
      ];
      return (
        <table className="mx-auto border-collapse text-center font-mono text-xs">
          <tbody>
            {rows.map((row, r) => (
              <tr key={r}>
                {row.slice(0, 4).map((cell, c) => (
                  <td key={c} className="w-8 h-8 border border-slate-900 text-sm">
                    {cell}
                  </td>
                ))}
                <td className="pl-2 font-bold">= {row[4]}</td>
              </tr>
            ))}
            <tr className="font-bold">
              <td>21</td>
              <td>25</td>
              <td>21</td>
              <td>26</td>
              <td />
            </tr>
          </tbody>
        </table>
      );
    }
    if (mode === 'circle_sums') {
      return (
        <svg viewBox="0 0 220 96" className="w-52 h-24 mx-auto">
          <circle cx="82" cy="48" r="40" fill="none" stroke="#0F172A" strokeWidth="2" />
          <circle cx="138" cy="48" r="40" fill="none" stroke="#0F172A" strokeWidth="2" />
        </svg>
      );
    }
    if (mode === 'make_200') {
      return (
        <div className="flex flex-col items-center gap-1 font-mono text-xs py-1">
          <div className="text-[11px] text-slate-600">Tiles: 1, 2, 3, 4, 5, 6, 8, 9 (use each once)</div>
          {[0, 1, 2, 3].map((r) => (
            <div key={r} className="flex items-center gap-1">
              <span className="w-4 text-right">{r === 3 ? '+' : ''}</span>
              <div className="w-8 h-8 border border-slate-900" />
              <div className="w-8 h-8 border border-slate-900" />
            </div>
          ))}
          <div className="border-t-2 border-slate-900 pt-1 font-bold text-sm pl-4">= 200</div>
        </div>
      );
    }
  }

  // Fallback (unreachable — all 83 challenges matched above)
  return (
    <div className="rounded-xl border border-slate-400 px-4 py-2.5 text-xs text-slate-800 bg-white">
      <strong>Goal:</strong> {puzzle.goalSummary}
    </div>
  );
};

interface PrintableSheetPackProps {
  puzzles: StemPuzzle[];
  includeClues: boolean;
  includeAnswerKey: boolean;
  childName?: string;
}

/** Pure ink-friendly worksheet pages rendered for both on-screen preview and @media print */
export const PrintableSheetPack: React.FC<PrintableSheetPackProps> = ({
  puzzles,
  includeClues,
  includeAnswerKey,
  childName,
}) => {
  return (
    <div className="bg-white text-slate-950 font-sans">
      {puzzles.map((puzzle, idx) => (
        <section
          key={puzzle.id}
          className={`p-6 sm:p-8 bg-white border border-slate-200 print:border-0 print:p-0 mb-6 print:mb-0 ${
            idx < puzzles.length - 1 || includeAnswerKey ? 'print-page-break' : ''
          }`}
        >
          {/* Header Row */}
          <div className="flex items-start justify-between gap-4 pb-3 border-b-2 border-slate-900">
            <div>
              <div className="text-[11px] font-mono uppercase tracking-wider text-slate-600">
                PebblePond Maths · Challenge #{puzzle.dfeeNumber} · {puzzle.recommendedYears} ·{' '}
                {STRAND_META[puzzle.strand].kidLabel}
              </div>
              <h1 className="text-2xl font-bold text-slate-950 mt-0.5">{puzzle.title}</h1>
            </div>
            <div className="text-right text-xs font-mono text-slate-700 space-y-1 shrink-0">
              <div>
                Name:{' '}
                <span className="inline-block border-b border-slate-900 min-w-[110px] text-left pl-1">
                  {childName ?? ''}
                </span>
              </div>
              <div>
                Date:{' '}
                <span className="inline-block border-b border-slate-900 min-w-[110px]" />
              </div>
            </div>
          </div>

          {/* Story Prompt */}
          <div className="mt-4 text-[15px] leading-relaxed text-slate-900">
            {puzzle.storyPrompt}
          </div>

          {/* Visual Diagram */}
          <div className="mt-4 rounded-xl border border-slate-300 p-3.5 bg-white">
            <WorksheetDiagram puzzle={puzzle} />
          </div>

          {/* Optional Clues 1 & 2 (never Step 3 worked example or full answer) */}
          {includeClues && (
            <div className="mt-3.5 rounded-xl border border-dashed border-slate-500 p-3 text-xs text-slate-800 space-y-1">
              <div className="font-bold uppercase tracking-wide text-[10px] text-slate-600">
                Helpful Clues (No Spoilers)
              </div>
              <div>
                <strong>Clue 1:</strong> {puzzle.hints[0]}
              </div>
              <div>
                <strong>Clue 2:</strong> {puzzle.hints[1]}
              </div>
            </div>
          )}

          {/* Generous Blank Dot-Grid Working-Out Space */}
          <div className="mt-4">
            <div className="text-[11px] font-mono uppercase tracking-wider text-slate-600 mb-1.5">
              Working-Out Space
            </div>
            <div className="print-dot-grid h-[360px] print:h-[430px] rounded-xl border-2 border-slate-400" />
          </div>

          {/* Final Answer Strip */}
          <div className="mt-4 rounded-xl border-2 border-slate-900 p-3 flex items-center justify-between gap-3">
            <span className="text-xs font-bold uppercase tracking-wide text-slate-900">
              My Answer(s):
            </span>
            <div className="flex-1 border-b border-slate-400 h-5" />
          </div>
        </section>
      ))}

      {/* Separate Parent Answer Key Sheet (Parent Space only) */}
      {includeAnswerKey && (
        <section className="p-6 sm:p-8 bg-white border border-slate-200 print:border-0 print:p-0">
          <div className="pb-3 border-b-2 border-slate-900">
            <div className="text-[11px] font-mono uppercase tracking-wider text-slate-600">
              Parent Answer Key · Keep Separate from Student Pages
            </div>
            <h2 className="text-xl font-bold text-slate-950 mt-0.5">
              Official Solutions &amp; Dinner-Table Maths Talk ({puzzles.length} challenge
              {puzzles.length === 1 ? '' : 's'})
            </h2>
          </div>

          <div className="mt-4 divide-y divide-slate-300">
            {puzzles.map((p) => (
              <div key={p.id} className="py-3 space-y-1 text-xs">
                <div className="font-bold text-sm text-slate-950">
                  #{p.dfeeNumber} {p.title}{' '}
                  <span className="font-normal text-slate-600">({p.recommendedYears})</span>
                </div>
                <div className="text-slate-900">
                  <strong>Official Solution:</strong> {p.officialSolution}
                </div>
                <div className="text-slate-700">
                  <strong>Big Idea:</strong> {p.bigIdea}
                </div>
                <div className="text-slate-700">
                  <strong>What If…? Extension:</strong> {p.whatIfPrompt} → <em>{p.whatIfAnswer}</em>
                </div>
              </div>
            ))}
          </div>
        </section>
      )}
    </div>
  );
};

interface PrintPreviewModalProps {
  open: boolean;
  puzzles: StemPuzzle[];
  allowAnswerKey?: boolean;
  childName?: string;
  onClose: () => void;
}

export const PrintPreviewModal: React.FC<PrintPreviewModalProps> = ({
  open,
  puzzles,
  allowAnswerKey = false,
  childName,
  onClose,
}) => {
  const [includeClues, setIncludeClues] = useState(false);
  const [includeAnswerKey, setIncludeAnswerKey] = useState(false);

  useEffect(() => {
    if (!open) {
      setIncludeClues(false);
      setIncludeAnswerKey(false);
    }
  }, [open]);

  if (!open || puzzles.length === 0) return null;

  const triggerPrint = () => {
    soundFx.tap();
    window.print();
  };

  const portalNode = typeof document !== 'undefined' ? document.body : null;

  return (
    <>
      {/* Screen-only Preview Modal */}
      <div
        className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-[2px] flex items-center justify-center p-3 sm:p-5 print:hidden"
        role="dialog"
        aria-modal="true"
        aria-label="Print Worksheet Preview"
      >
        <div className="bg-[#FAF9F6] rounded-3xl border border-slate-300 shadow-2xl max-w-4xl w-full max-h-[92vh] flex flex-col overflow-hidden">
          {/* Modal Toolbar */}
          <div className="px-5 py-4 bg-white border-b border-slate-200 flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="text-lg font-bold text-[#1E293B]">
                Print on Paper ({puzzles.length} worksheet{puzzles.length === 1 ? '' : 's'})
              </h2>
              <p className="text-xs text-slate-600">
                Ink-friendly A4/Letter layout — choose your printer or <strong>Save as PDF</strong> in the print dialog.
              </p>
            </div>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={triggerPrint}
                className="tactile-btn min-h-[44px] px-5 rounded-xl bg-[#0D9488] text-white text-sm font-semibold hover:bg-[#0F766E] inline-flex items-center gap-2"
              >
                <Printer className="w-4 h-4" />
                <span>Print Worksheet{puzzles.length === 1 ? '' : ' Pack'}</span>
              </button>
              <button
                type="button"
                onClick={onClose}
                aria-label="Close print preview"
                className="min-h-[44px] min-w-[44px] rounded-xl border border-slate-200 bg-white text-slate-600 hover:bg-slate-50 inline-flex items-center justify-center"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
          </div>

          {/* Options Strip */}
          <div className="px-5 py-3 bg-[#F3F2EE] border-b border-slate-200 flex flex-wrap items-center gap-5 text-xs">
            <label className="inline-flex items-center gap-2 cursor-pointer font-semibold text-[#1E293B]">
              <input
                type="checkbox"
                checked={includeClues}
                onChange={(e) => setIncludeClues(e.target.checked)}
                className="w-4 h-4 accent-[#0D9488] rounded"
              />
              <span>Include Clues 1 &amp; 2 (no spoilers)</span>
            </label>
            {allowAnswerKey ? (
              <label className="inline-flex items-center gap-2 cursor-pointer font-semibold text-[#1E293B]">
                <input
                  type="checkbox"
                  checked={includeAnswerKey}
                  onChange={(e) => setIncludeAnswerKey(e.target.checked)}
                  className="w-4 h-4 accent-[#0D9488] rounded"
                />
                <span>Attach separate Parent Answer Key at the back</span>
              </label>
            ) : (
              <span className="text-slate-500">
                Need the Answer Key sheet? Print it anytime from Parent Space.
              </span>
            )}
          </div>

          {/* Live Scrollable Sheet Preview */}
          <div className="flex-1 overflow-y-auto p-4 sm:p-6">
            <div className="max-w-3xl mx-auto">
              <PrintableSheetPack
                puzzles={puzzles}
                includeClues={includeClues}
                includeAnswerKey={allowAnswerKey && includeAnswerKey}
                childName={childName}
              />
            </div>
          </div>
        </div>
      </div>

      {/* Dedicated Top-Level Print Portal (visible ONLY during window.print()) */}
      {portalNode &&
        createPortal(
          <div id="pebblepond-print-root" className="hidden print:block">
            <PrintableSheetPack
              puzzles={puzzles}
              includeClues={includeClues}
              includeAnswerKey={allowAnswerKey && includeAnswerKey}
              childName={childName}
            />
          </div>,
          portalNode,
        )}
    </>
  );
};
