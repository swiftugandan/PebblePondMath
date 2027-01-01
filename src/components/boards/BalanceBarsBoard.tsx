import React, { useEffect, useState } from 'react';
import { ArrowRight, Check, Minus, Plus, RotateCcw } from 'lucide-react';
import { soundFx } from '../../lib/doodleSoundFx';
import type { BoardEngineProps } from './boardTypes';
import {
  CafeItemSvg,
  GiftParcelSvg,
  GoldIngotSvg,
  SandcastleSvg,
} from './SketchProps';

const formatPounds = (pence: number) => `£${(pence / 100).toFixed(2)}`;

export const BalanceBarsBoard: React.FC<BoardEngineProps> = ({
  puzzle,
  resetSignal,
  onMarkMove,
  onDiscovery,
  onNudge,
}) => {
  const mode = String(puzzle.config.mode ?? 'gold_bars');

  // 1. Gold bars (#7)
  const initialGold = (puzzle.config.initialPiles as number[] | undefined) ?? [9, 6, 4, 1];
  const [goldPiles, setGoldPiles] = useState<number[]>(initialGold);
  const [goldFrom, setGoldFrom] = useState<number | null>(null);
  const [goldAmount, setGoldAmount] = useState<number>(1);
  const [goldMoves, setGoldMoves] = useState<number>(0);

  // 2. Queen Esmerelda's coins (#34)
  const [coinPiles, setCoinPiles] = useState<number[]>([5, 5, 5, 5]);

  // 3. Sandcastles (#45)
  const [day1Castles, setDay1Castles] = useState<number>(20);

  // 4. Presents (#57)
  const [presents, setPresents] = useState<number[]>([3, 3, 5, 4, 6]);

  // 5. Franco's café (#67) in pence (step 50p)
  const [cafePence, setCafePence] = useState<number[]>([300, 200, 250]);

  useEffect(() => {
    setGoldPiles(initialGold);
    setGoldFrom(null);
    setGoldAmount(1);
    setGoldMoves(0);
    setCoinPiles([5, 5, 5, 5]);
    setDay1Castles(20);
    setPresents([3, 3, 5, 4, 6]);
    setCafePence([300, 200, 250]);
  }, [resetSignal, puzzle.id]);

  // ---------------- MODE 1: GOLD BARS (#7) ----------------
  if (mode === 'gold_bars') {
    const targetH = Number(puzzle.config.targetHeight ?? 5);
    const maxMoves = Number(puzzle.config.maxMoves ?? 2);
    const isLevel = goldPiles.every((p) => p === targetH);

    const handleSelectPile = (idx: number) => {
      onMarkMove();
      if (goldFrom === null) {
        if (goldPiles[idx] <= 0) return;
        soundFx.tap();
        setGoldFrom(idx);
        setGoldAmount(Math.min(Math.max(1, goldPiles[idx] - targetH), goldPiles[idx]));
        return;
      }
      if (goldFrom === idx) {
        soundFx.tap();
        setGoldFrom(null);
        return;
      }
      const moveAmt = Math.min(goldAmount, goldPiles[goldFrom]);
      if (moveAmt <= 0) return;
      soundFx.pop();
      const next = [...goldPiles];
      next[goldFrom] -= moveAmt;
      next[idx] += moveAmt;
      const nextMoves = goldMoves + 1;
      setGoldPiles(next);
      setGoldMoves(nextMoves);
      setGoldFrom(null);

      if (next.every((p) => p === targetH)) {
        if (nextMoves <= maxMoves) {
          onDiscovery(
            `Leveled to ${targetH} in ${nextMoves} moves`,
            `Brilliant! All four gold piles stand at ${targetH} bars in just ${nextMoves} moves!`,
          );
        } else {
          onNudge(
            `You leveled all 4 piles to ${targetH}, but it took ${nextMoves} moves! Reset and try finishing in just ${maxMoves} moves.`,
            'thinking',
          );
        }
      } else if (nextMoves >= maxMoves) {
        onNudge(
          `That was move ${nextMoves} of ${maxMoves}, and the piles aren't level yet (${next.join(', ')}). Tap Reset Piles to try a sharper 2-move plan!`,
          'thinking',
        );
      }
    };

    return (
      <div className="space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-2 text-xs font-mono text-slate-600">
          <span>
            Moves used:{' '}
            <strong className={goldMoves > maxMoves ? 'text-[#E11D48]' : 'text-[#1E293B]'}>
              {goldMoves} / {maxMoves}
            </strong>
          </span>
          <span>
            Total bars: <strong className="text-[#1E293B]">20</strong> · Equal target:{' '}
            <strong className="text-[#0D9488]">{targetH} each</strong>
          </span>
        </div>

        <div className="grid grid-cols-4 gap-3 sm:gap-4 items-end min-h-[210px] pt-4 px-2">
          {goldPiles.map((count, idx) => {
            const isSource = goldFrom === idx;
            const isTargetable = goldFrom !== null && goldFrom !== idx;
            return (
              <button
                key={idx}
                type="button"
                onClick={() => handleSelectPile(idx)}
                className={`tactile-btn flex flex-col items-center justify-end p-3 rounded-2xl border-2 min-h-[190px] transition-all ${
                  isSource
                    ? 'border-[#D97706] bg-[#FEF3C7]/60 ring-2 ring-[#D97706]/30'
                    : isTargetable
                      ? 'border-[#0D9488] border-dashed bg-[#CCFBF1]/25 hover:bg-[#CCFBF1]/45'
                      : count === targetH
                        ? 'border-[#0D9488] bg-[#CCFBF1]/20'
                        : 'border-slate-200 bg-white hover:border-slate-300'
                }`}
              >
                <div className="flex flex-col-reverse gap-0.5 mb-2.5 w-full items-center">
                  {Array.from({ length: count }).map((_, b) => (
                    <div
                      key={b}
                      className={
                        isSource && b >= count - goldAmount
                          ? 'animate-tile-pop -translate-y-1 transition-transform'
                          : 'transition-transform'
                      }
                    >
                      <GoldIngotSvg
                        width={54}
                        highlight={isSource && b >= count - goldAmount}
                      />
                    </div>
                  ))}
                </div>
                <span className="font-mono text-lg font-bold text-[#1E293B] tabular-nums">
                  {count}
                </span>
                <span className="text-[11px] font-semibold text-slate-500 mt-0.5">
                  {isSource ? 'Lifting' : isTargetable ? 'Drop here' : `Pile ${idx + 1}`}
                </span>
              </button>
            );
          })}
        </div>

        {goldFrom !== null ? (
          <div className="flex flex-wrap items-center justify-between gap-3 bg-[#FEF3C7]/50 border border-[#D97706]/40 rounded-2xl px-4 py-3">
            <div className="text-sm font-semibold text-[#1E293B] flex items-center gap-2">
              <span>Move how many bars from Pile {goldFrom + 1}?</span>
              <div className="inline-flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => setGoldAmount((a) => Math.max(1, a - 1))}
                  className="tactile-btn w-11 h-11 rounded-xl border border-slate-300 bg-white flex items-center justify-center"
                  aria-label="Decrease bars to move"
                >
                  <Minus className="w-4 h-4" />
                </button>
                <span className="font-mono text-base font-bold w-7 text-center">{goldAmount}</span>
                <button
                  type="button"
                  onClick={() => setGoldAmount((a) => Math.min(goldPiles[goldFrom], a + 1))}
                  className="tactile-btn w-11 h-11 rounded-xl border border-slate-300 bg-white flex items-center justify-center"
                  aria-label="Increase bars to move"
                >
                  <Plus className="w-4 h-4" />
                </button>
              </div>
            </div>
            <span className="text-xs font-semibold text-[#0F766E] inline-flex items-center gap-1">
              Now tap destination pile <ArrowRight className="w-3.5 h-3.5" />
            </span>
          </div>
        ) : (
          <p className="text-xs text-slate-600 text-center">
            {isLevel
              ? 'All 4 piles are level at 5 bars!'
              : 'Tap a tall pile first, choose how many bars to lift, then tap a short pile to drop them.'}
          </p>
        )}

        <div className="flex justify-center">
          <button
            type="button"
            onClick={() => {
              soundFx.tap();
              setGoldPiles(initialGold);
              setGoldFrom(null);
              setGoldMoves(0);
            }}
            className="tactile-btn min-h-[44px] px-4 rounded-xl border border-slate-300 bg-white text-xs font-semibold text-slate-700 hover:bg-slate-50 inline-flex items-center gap-1.5"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span>Reset Piles</span>
          </button>
        </div>
      </div>
    );
  }

  // ---------------- MODE 2: QUEEN ESMERELDA'S COINS (#34) ----------------
  if (mode === 'esmerelda_coins') {
    const total = coinPiles.reduce((a, b) => a + b, 0);
    const clues = [
      { label: 'Total across all 4 piles = 20 coins', ok: total === 20 },
      { label: `Pile 1 + Pile 2 = 11 (now ${coinPiles[0] + coinPiles[1]})`, ok: coinPiles[0] + coinPiles[1] === 11 },
      { label: `Pile 2 + Pile 3 = 8 (now ${coinPiles[1] + coinPiles[2]})`, ok: coinPiles[1] + coinPiles[2] === 8 },
      { label: `Pile 3 + Pile 4 = 9 (now ${coinPiles[2] + coinPiles[3]})`, ok: coinPiles[2] + coinPiles[3] === 9 },
      { label: 'Pile 1 has 1 MORE coin than Pile 2', ok: coinPiles[0] === coinPiles[1] + 1 },
    ];

    const adjustCoin = (idx: number, delta: number) => {
      onMarkMove();
      soundFx.tap();
      setCoinPiles((prev) =>
        prev.map((v, i) => (i === idx ? Math.max(1, Math.min(12, v + delta)) : v)),
      );
    };

    const checkEsmerelda = () => {
      onMarkMove();
      if (clues.every((c) => c.ok)) {
        onDiscovery(
          coinPiles.join('-'),
          `Royal match! The piles are ${coinPiles.join(', ')} — every single clue fits!`,
        );
      } else {
        const failed = clues.find((c) => !c.ok);
        onNudge(`Almost there — check this clue: "${failed?.label}".`, 'thinking');
      }
    };

    return (
      <div className="space-y-5">
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
          {coinPiles.map((val, idx) => (
            <div
              key={idx}
              className="rounded-2xl border border-slate-200 bg-white p-3.5 flex flex-col items-center gap-2"
            >
              <span className="text-xs font-bold text-[#92400E]">Royal Pile {idx + 1}</span>
              <div className="flex flex-wrap justify-center gap-1 min-h-[54px] items-center">
                {Array.from({ length: val }).map((_, c) => (
                  <svg
                    key={c}
                    width="20"
                    height="20"
                    viewBox="0 0 24 24"
                    className="animate-tile-pop"
                    aria-hidden="true"
                  >
                    <circle cx="12" cy="12" r="10" fill="#FDE68A" stroke="#1E293B" strokeWidth="2" />
                    <circle cx="12" cy="12" r="6.5" fill="none" stroke="#B45309" strokeWidth="1.2" />
                    <text
                      x="12"
                      y="15.5"
                      textAnchor="middle"
                      fontSize="9"
                      fontWeight="800"
                      fill="#92400E"
                    >
                      £
                    </text>
                  </svg>
                ))}
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => adjustCoin(idx, -1)}
                  className="tactile-btn w-10 h-10 rounded-xl border border-slate-300 bg-[#FAF9F6] flex items-center justify-center hover:border-[#0D9488]"
                  aria-label={`Remove coin from Pile ${idx + 1}`}
                >
                  <Minus className="w-4 h-4" />
                </button>
                <span className="font-mono text-xl font-bold w-7 text-center tabular-nums">
                  {val}
                </span>
                <button
                  type="button"
                  onClick={() => adjustCoin(idx, 1)}
                  className="tactile-btn w-10 h-10 rounded-xl border border-slate-300 bg-[#FAF9F6] flex items-center justify-center hover:border-[#0D9488]"
                  aria-label={`Add coin to Pile ${idx + 1}`}
                >
                  <Plus className="w-4 h-4" />
                </button>
              </div>
            </div>
          ))}
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
          {clues.map((c, i) => (
            <div
              key={i}
              className={`rounded-xl border px-3.5 py-2.5 text-xs font-medium flex items-center gap-2 ${
                c.ok
                  ? 'border-[#0D9488]/40 bg-[#CCFBF1]/35 text-[#0F766E]'
                  : 'border-slate-200 bg-white text-slate-600'
              }`}
            >
              <span className="font-mono font-bold">{c.ok ? '✓' : '○'}</span>
              <span>{c.label}</span>
            </div>
          ))}
        </div>

        <div className="flex justify-center">
          <button
            type="button"
            onClick={checkEsmerelda}
            className="tactile-btn min-h-[48px] px-7 rounded-xl bg-[#0D9488] text-white text-sm font-semibold hover:bg-[#0F766E] inline-flex items-center gap-2"
          >
            <Check className="w-4 h-4" />
            <span>Check Royal Piles</span>
          </button>
        </div>
      </div>
    );
  }

  // ---------------- MODE 3: SANDCASTLES (#45) ----------------
  if (mode === 'sandcastles') {
    const days = [0, 1, 2, 3, 4].map((d) => Math.max(0, day1Castles - d * 4));
    const total = days.reduce((a, b) => a + b, 0);
    const target = Number(puzzle.config.targetTotal ?? 80);

    return (
      <div className="space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-3 bg-[#F3F2EE] rounded-2xl px-4 py-3">
          <span className="text-sm font-semibold text-[#1E293B]">
            Day 1 sandcastles (drops by 4 each day):
          </span>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => {
                onMarkMove();
                soundFx.tap();
                setDay1Castles((v) => Math.max(16, v - 1));
              }}
              className="tactile-btn w-11 h-11 rounded-xl border border-slate-300 bg-white flex items-center justify-center"
              aria-label="Decrease Day 1 sandcastles"
            >
              <Minus className="w-4 h-4" />
            </button>
            <span className="font-mono text-2xl font-bold w-10 text-center tabular-nums">
              {day1Castles}
            </span>
            <button
              type="button"
              onClick={() => {
                onMarkMove();
                soundFx.tap();
                setDay1Castles((v) => Math.min(36, v + 1));
              }}
              className="tactile-btn w-11 h-11 rounded-xl border border-slate-300 bg-white flex items-center justify-center"
              aria-label="Increase Day 1 sandcastles"
            >
              <Plus className="w-4 h-4" />
            </button>
          </div>
        </div>

        <div className="rounded-2xl bg-[#FFFBEB]/60 border-b-4 border-[#FDE68A] px-2 pt-4 pb-3">
          <div className="grid grid-cols-5 gap-1.5 sm:gap-3 items-end min-h-[168px]">
            {days.map((count, idx) => {
              const flagColors = ['#E11D48', '#0D9488', '#0284C7', '#D97706', '#7C3AED'];
              return (
                <div key={idx} className="flex flex-col items-center gap-1">
                  <span className="font-mono text-sm font-bold text-[#1E293B] tabular-nums">
                    {count}
                  </span>
                  <div className="transition-transform duration-200">
                    <SandcastleSvg
                      heightPx={Math.round(42 + count * 2.1)}
                      flagColor={flagColors[idx % flagColors.length]}
                    />
                  </div>
                  <span className="text-xs font-semibold text-slate-600">Day {idx + 1}</span>
                </div>
              );
            })}
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
          <div className="font-mono text-sm text-slate-700">
            5-Day Total:{' '}
            <strong
              className={
                total === target
                  ? 'text-[#0D9488] text-lg'
                  : 'text-[#1E293B] text-lg'
              }
            >
              {total}
            </strong>{' '}
            / {target}
          </div>
          <button
            type="button"
            onClick={() => {
              onMarkMove();
              if (total === target) {
                onDiscovery(
                  days.join(','),
                  `Spot on! ${days.join(' + ')} = ${target} sandcastles (Day 1 = ${day1Castles})!`,
                );
              } else {
                onNudge(
                  total < target
                    ? `Total is ${total}, which is ${target - total} too low. Bump Day 1 up!`
                    : `Total is ${total}, which is ${total - target} too high. Lower Day 1!`,
                  'thinking',
                );
              }
            }}
            className="tactile-btn min-h-[48px] px-7 rounded-xl bg-[#0D9488] text-white text-sm font-semibold hover:bg-[#0F766E] inline-flex items-center gap-2"
          >
            <Check className="w-4 h-4" />
            <span>Check 5-Day Total</span>
          </button>
        </div>
      </div>
    );
  }

  // ---------------- MODE 4: PRESENTS (#57) ----------------
  if (mode === 'presents') {
    const labels = ['A', 'B', 'C', 'D', 'E'];
    const total = presents.reduce((a, b) => a + b, 0);
    const clues = [
      { label: `A + B = £6 (now £${presents[0] + presents[1]})`, ok: presents[0] + presents[1] === 6 },
      { label: `B + C = £10 (now £${presents[1] + presents[2]})`, ok: presents[1] + presents[2] === 10 },
      { label: `C + D = £7 (now £${presents[2] + presents[3]})`, ok: presents[2] + presents[3] === 7 },
      { label: `D + E = £9 (now £${presents[3] + presents[4]})`, ok: presents[3] + presents[4] === 9 },
      { label: `All 5 presents = £21 (now £${total})`, ok: total === 21 },
    ];

    const adjustGift = (idx: number, delta: number) => {
      onMarkMove();
      soundFx.tap();
      setPresents((prev) =>
        prev.map((v, i) => (i === idx ? Math.max(1, Math.min(12, v + delta)) : v)),
      );
    };

    return (
      <div className="space-y-5">
        <div className="grid grid-cols-2 sm:grid-cols-5 gap-2.5">
          {presents.map((price, idx) => {
            const palette = [
              { box: '#CCFBF1', ribbon: '#0D9488' },
              { box: '#E0F2FE', ribbon: '#0284C7' },
              { box: '#FEF3C7', ribbon: '#D97706' },
              { box: '#FEE2E2', ribbon: '#E11D48' },
              { box: '#F3E8FF', ribbon: '#7C3AED' },
            ][idx];
            return (
              <div
                key={labels[idx]}
                className="rounded-2xl bg-[#FAF9F6] p-3 flex flex-col items-center gap-1.5"
              >
                <span className="text-xs font-bold text-[#0F766E]">Present {labels[idx]}</span>
                <GiftParcelSvg
                  size={44 + Math.min(18, price * 2)}
                  boxColor={palette.box}
                  ribbonColor={palette.ribbon}
                />
                <span className="font-mono text-xl font-bold text-[#1E293B] tabular-nums">
                  £{price}
                </span>
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => adjustGift(idx, -1)}
                  className="tactile-btn w-10 h-10 rounded-xl border border-slate-300 bg-[#FAF9F6] flex items-center justify-center"
                  aria-label={`Lower Present ${labels[idx]}`}
                >
                  <Minus className="w-4 h-4" />
                </button>
                <button
                  type="button"
                  onClick={() => adjustGift(idx, 1)}
                  className="tactile-btn w-10 h-10 rounded-xl border border-slate-300 bg-[#FAF9F6] flex items-center justify-center"
                  aria-label={`Raise Present ${labels[idx]}`}
                >
                  <Plus className="w-4 h-4" />
                </button>
              </div>
            </div>
            );
          })}
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
          {clues.map((c, i) => (
            <div
              key={i}
              className={`rounded-xl border px-3.5 py-2.5 text-xs font-medium flex items-center gap-2 ${
                c.ok
                  ? 'border-[#0D9488]/40 bg-[#CCFBF1]/35 text-[#0F766E]'
                  : 'border-slate-200 bg-white text-slate-600'
              }`}
            >
              <span className="font-mono font-bold">{c.ok ? '✓' : '○'}</span>
              <span>{c.label}</span>
            </div>
          ))}
        </div>

        <div className="flex justify-center">
          <button
            type="button"
            onClick={() => {
              onMarkMove();
              if (clues.every((c) => c.ok)) {
                onDiscovery(
                  `A£${presents[0]} B£${presents[1]} C£${presents[2]} D£${presents[3]} E£${presents[4]}`,
                  'Every price tag fits all five pair clues — brilliant deduction!',
                );
              } else {
                const bad = clues.find((c) => !c.ok);
                onNudge(`Not quite yet — check "${bad?.label}".`, 'thinking');
              }
            }}
            className="tactile-btn min-h-[48px] px-7 rounded-xl bg-[#0D9488] text-white text-sm font-semibold hover:bg-[#0F766E] inline-flex items-center gap-2"
          >
            <Check className="w-4 h-4" />
            <span>Check All 5 Prices</span>
          </button>
        </div>
      </div>
    );
  }

  // ---------------- MODE 5: FRANCO'S CAFE (#67) ----------------
  const items = ['Curry', 'Tea', 'Pudding'];
  const receipts = [
    {
      label: 'Curry + Tea = £5.00',
      now: cafePence[0] + cafePence[1],
      target: 500,
    },
    {
      label: 'Curry + Pudding = £6.50',
      now: cafePence[0] + cafePence[2],
      target: 650,
    },
    {
      label: 'Tea + Pudding = £4.50',
      now: cafePence[1] + cafePence[2],
      target: 450,
    },
  ];

  const adjustCafe = (idx: number, delta: number) => {
    onMarkMove();
    soundFx.tap();
    setCafePence((prev) =>
      prev.map((v, i) => (i === idx ? Math.max(50, Math.min(600, v + delta)) : v)),
    );
  };

  return (
    <div className="space-y-5">
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
        {items.map((name, idx) => {
          const iconKind = idx === 0 ? 'sandwich' : idx === 1 ? 'coffee' : 'cake';
          return (
            <div
              key={name}
              className="rounded-2xl bg-[#FAF9F6] p-4 flex flex-col items-center gap-2"
            >
              <CafeItemSvg kind={iconKind} size={46} />
              <span className="text-sm font-bold text-[#1E293B]">{name}</span>
              <span className="font-mono text-2xl font-bold text-[#0F766E] tabular-nums">
                {formatPounds(cafePence[idx])}
              </span>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => adjustCafe(idx, -50)}
                className="tactile-btn min-h-[44px] px-3 rounded-xl border border-slate-300 bg-[#FAF9F6] text-xs font-mono font-bold"
              >
                −50p
              </button>
              <button
                type="button"
                onClick={() => adjustCafe(idx, 50)}
                className="tactile-btn min-h-[44px] px-3 rounded-xl border border-slate-300 bg-[#FAF9F6] text-xs font-mono font-bold"
              >
                +50p
              </button>
            </div>
          </div>
          );
        })}
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
        {receipts.map((r) => {
          const ok = r.now === r.target;
          return (
            <div
              key={r.label}
              className={`rounded-xl border px-3.5 py-3 text-xs flex flex-col gap-1 ${
                ok
                  ? 'border-[#0D9488] bg-[#CCFBF1]/35 text-[#0F766E]'
                  : 'border-slate-200 bg-white text-slate-700'
              }`}
            >
              <span className="font-semibold">
                {ok ? '✓ ' : '○ '}
                {r.label}
              </span>
              <span className="font-mono text-slate-500">Now: {formatPounds(r.now)}</span>
            </div>
          );
        })}
      </div>

      <div className="flex justify-center">
        <button
          type="button"
          onClick={() => {
            onMarkMove();
            if (receipts.every((r) => r.now === r.target)) {
              onDiscovery(
                `Curry ${formatPounds(cafePence[0])}, Tea ${formatPounds(cafePence[1])}, Pud ${formatPounds(cafePence[2])}`,
                'Menu restored! Every receipt matches to the penny!',
              );
            } else {
              onNudge(
                'Check all three receipts — try adding all three receipt totals (£16.00) and halving to find Curry + Tea + Pudding = £8.00!',
                'thinking',
              );
            }
          }}
          className="tactile-btn min-h-[48px] px-7 rounded-xl bg-[#0D9488] text-white text-sm font-semibold hover:bg-[#0F766E] inline-flex items-center gap-2"
        >
          <Check className="w-4 h-4" />
          <span>Check Menu Prices</span>
        </button>
      </div>
    </div>
  );
};
