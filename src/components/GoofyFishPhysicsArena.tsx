import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  Coins,
  Heart,
  Play,
  RotateCcw,
  Sparkles,
  Trophy,
} from 'lucide-react';
import { generateSprintQuestions } from '../data/sprintQuestions';
import { STRAND_META } from '../data/stemCurriculum';
import { soundFx } from '../lib/doodleSoundFx';
import type { AvatarId, MiniGameId, SprintQuestion } from '../types';
import { GOOFY_MINI_GAMES, getArcadeGameMeta } from './arcade/arcadeCatalog';
import {
  CANVAS_H,
  CANVAS_W,
  type ArcadeEngine,
  type ArcadeHudState,
} from './arcade/engineBase';
import { createArcadeEngine } from './arcade/gamesPart2';
import { StickCharacter } from './StickFigures';

export { GOOFY_MINI_GAMES };

type StagePhase = 'READY' | 'PLAYING' | 'REVIVE_OFFER' | 'GAME_OVER';

interface GoofyFishPhysicsArenaProps {
  gameId: MiniGameId;
  childYearLevel: number;
  childAvatar: AvatarId;
  bestScore: number;
  gameTokens: number;
  onSpendTokenForReplay: () => boolean;
  onExit: () => void;
  onGoEarnTokens: (dest: 'puzzles' | 'fixit') => void;
  onComplete: (result: {
    gameId: MiniGameId;
    score: number;
    bestCombo: number;
    durationSec: number;
    missedRevive?: SprintQuestion;
  }) => void;
}

export const GoofyFishPhysicsArena: React.FC<GoofyFishPhysicsArenaProps> = ({
  gameId,
  childYearLevel,
  childAvatar,
  bestScore,
  gameTokens,
  onSpendTokenForReplay,
  onExit,
  onGoEarnTokens,
  onComplete,
}) => {
  const gameMeta = getArcadeGameMeta(gameId);
  const [phase, setPhase] = useState<StagePhase>('READY');
  const [hud, setHud] = useState<ArcadeHudState>({
    score: 0,
    combo: 0,
    bestCombo: 0,
    statusLabel: gameMeta.controlShort,
  });
  const [reviveUsed, setReviveUsed] = useState(false);
  const [reviveQuestion, setReviveQuestion] = useState<SprintQuestion | null>(null);
  const [reviveWrongFeedback, setReviveWrongFeedback] = useState<{
    chosen: string;
    correct: string;
    explanation: string;
  } | null>(null);
  const [deathText, setDeathText] = useState('');
  const [isNewBest, setIsNewBest] = useState(false);
  const [sessionBest, setSessionBest] = useState(bestScore);

  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const engineRef = useRef<ArcadeEngine>(createArcadeEngine(gameId));
  const phaseRef = useRef<StagePhase>('READY');
  const reviveUsedRef = useRef(false);
  const startTimeRef = useRef<number>(Date.now());
  const reportedRunRef = useRef(false);
  const missedReviveRef = useRef<SprintQuestion | undefined>(undefined);

  // Sync refs
  useEffect(() => {
    phaseRef.current = phase;
  }, [phase]);

  useEffect(() => {
    reviveUsedRef.current = reviveUsed;
  }, [reviveUsed]);

  useEffect(() => {
    setSessionBest((prev) => Math.max(prev, bestScore));
  }, [bestScore]);

  // Reset engine cleanly whenever gameId changes
  useEffect(() => {
    engineRef.current = createArcadeEngine(gameId);
    setPhase('READY');
    setReviveUsed(false);
    setReviveQuestion(null);
    setReviveWrongFeedback(null);
    setDeathText('');
    setIsNewBest(false);
    reportedRunRef.current = false;
    missedReviveRef.current = undefined;
    setHud({
      score: 0,
      combo: 0,
      bestCombo: 0,
      statusLabel: gameMeta.controlShort,
    });
  }, [gameId, gameMeta.controlShort]);

  const finishRun = useCallback(
    (finalHud: ArcadeHudState, missedRevive?: SprintQuestion) => {
      if (reportedRunRef.current) return;
      reportedRunRef.current = true;
      const beat = finalHud.score > sessionBest && finalHud.score > 0;
      setIsNewBest(beat);
      if (beat) {
        setSessionBest(finalHud.score);
        soundFx.fanfare();
      }
      setPhase('GAME_OVER');
      const elapsed = Math.max(1, Math.round((Date.now() - startTimeRef.current) / 1000));
      onComplete({
        gameId,
        score: finalHud.score,
        bestCombo: finalHud.bestCombo,
        durationSec: elapsed,
        missedRevive,
      });
    },
    [gameId, onComplete, sessionBest],
  );

  const startFreshRun = useCallback(() => {
    engineRef.current = createArcadeEngine(gameId);
    setReviveUsed(false);
    reviveUsedRef.current = false;
    setReviveQuestion(null);
    setReviveWrongFeedback(null);
    setDeathText('');
    setIsNewBest(false);
    reportedRunRef.current = false;
    missedReviveRef.current = undefined;
    startTimeRef.current = Date.now();
    setHud(engineRef.current.getHud());
    soundFx.hop();
    setPhase('PLAYING');
  }, [gameId]);

  const handlePlayAgain = () => {
    if (!onSpendTokenForReplay()) return;
    soundFx.token();
    startFreshRun();
  };

  // Answer optional Maths Revive
  const submitReviveAnswer = useCallback(
    (option: string) => {
      if (!reviveQuestion || reviveWrongFeedback) return;
      if (option === reviveQuestion.correctAnswer) {
        setReviveUsed(true);
        reviveUsedRef.current = true;
        setReviveQuestion(null);
        setReviveWrongFeedback(null);
        engineRef.current.revive();
        setHud(engineRef.current.getHud());
        setPhase('PLAYING');
      } else {
        soundFx.splash();
        missedReviveRef.current = reviveQuestion;
        setReviveUsed(true);
        reviveUsedRef.current = true;
        setReviveWrongFeedback({
          chosen: option,
          correct: reviveQuestion.correctAnswer,
          explanation: reviveQuestion.explanation,
        });
      }
    },
    [reviveQuestion, reviveWrongFeedback],
  );

  const skipOrFinishRevive = useCallback(() => {
    const finalHud = engineRef.current.getHud();
    setReviveQuestion(null);
    setReviveWrongFeedback(null);
    finishRun(finalHud, missedReviveRef.current);
  }, [finishRun]);

  // HiDPI Canvas 60fps Delta-Time Loop
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const dpr = Math.min(2, window.devicePixelRatio || 1);
    canvas.width = CANVAS_W * dpr;
    canvas.height = CANVAS_H * dpr;

    let rafId = 0;
    let lastTime = performance.now();
    let hudSyncAccum = 0;

    const loop = (now: number) => {
      const dt = Math.min(0.05, Math.max(0.001, (now - lastTime) / 1000));
      lastTime = now;

      const engine = engineRef.current;
      const curPhase = phaseRef.current;

      if (curPhase === 'PLAYING') {
        engine.update(dt);
        hudSyncAccum += dt;
        if (hudSyncAccum >= 0.08) {
          hudSyncAccum = 0;
          setHud(engine.getHud());
        }

        if (engine.isDead()) {
          const snapHud = engine.getHud();
          setHud(snapHud);
          setDeathText(engine.deathReason());
          if (!reviveUsedRef.current) {
            const [q] = generateSprintQuestions(childYearLevel, 'mixed', 1);
            setReviveQuestion(q ?? null);
            setReviveWrongFeedback(null);
            setPhase('REVIVE_OFFER');
          } else {
            finishRun(snapHud, missedReviveRef.current);
          }
        }
      }

      ctx.save();
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      engine.render(ctx);
      ctx.restore();

      rafId = window.requestAnimationFrame(loop);
    };

    rafId = window.requestAnimationFrame(loop);
    return () => window.cancelAnimationFrame(rafId);
  }, [childYearLevel, finishRun]);

  // Unified Keyboard Input (prevent page scrolling on Space/Arrow keys)
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const cur = phaseRef.current;
      if (
        ['Space', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(e.code) &&
        cur !== 'GAME_OVER'
      ) {
        e.preventDefault();
      }

      if (cur === 'READY') {
        if (e.code === 'Space' || e.code === 'Enter') {
          startFreshRun();
        }
        return;
      }

      if (cur === 'REVIVE_OFFER') {
        if (reviveWrongFeedback) {
          if (e.code === 'Enter' || e.code === 'Space') {
            e.preventDefault();
            skipOrFinishRevive();
          }
          return;
        }
        if (reviveQuestion && e.key >= '1' && e.key <= '4') {
          e.preventDefault();
          const opt = reviveQuestion.options[Number(e.key) - 1];
          if (opt) submitReviveAnswer(opt);
        }
        return;
      }

      if (cur === 'PLAYING') {
        if (!e.repeat) {
          engineRef.current.onKeyDown(e.code);
        }
      }
    };

    const onKeyUp = (e: KeyboardEvent) => {
      if (phaseRef.current === 'PLAYING') {
        engineRef.current.onKeyUp(e.code);
      }
    };

    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
    };
  }, [
    startFreshRun,
    reviveQuestion,
    reviveWrongFeedback,
    submitReviveAnswer,
    skipOrFinishRevive,
  ]);

  // Convert client pointer event to logical 760x430 canvas coordinates
  const toCanvasCoords = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    return {
      x: ((e.clientX - rect.left) / rect.width) * CANVAS_W,
      y: ((e.clientY - rect.top) / rect.height) * CANVAS_H,
    };
  };

  return (
    <div className="space-y-4 max-w-4xl mx-auto">
      {/* Top Bar: Back + Token Wallet */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <button
          type="button"
          onClick={() => {
            soundFx.tap();
            onExit();
          }}
          className="min-h-[44px] inline-flex items-center gap-2 text-sm font-semibold text-slate-600 hover:text-[#0D9488]"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>Back to Games</span>
        </button>

        <div className="flex items-center gap-3 text-xs font-mono tabular-nums text-slate-600">
          <span className="font-semibold text-[#1E293B]">{gameMeta.title}</span>
          <span className="text-slate-300" aria-hidden="true">
            ·
          </span>
          <span className="inline-flex items-center gap-1 font-semibold text-[#B45309]">
            <Coins className="w-3.5 h-3.5 text-[#D97706]" />
            {gameTokens} {gameTokens === 1 ? 'token' : 'tokens'} left
          </span>
        </div>
      </div>

      {/* Main Arcade Cabinet Frame */}
      <div className="sketch-card-ink rounded-3xl overflow-hidden bg-white">
        {/* Unobtrusive Top HUD */}
        <div className="flex flex-wrap items-center justify-between gap-3 px-5 py-3 bg-[#F3F2EE] border-b border-slate-200">
          <div className="flex items-center gap-3.5 text-xs sm:text-sm font-mono tabular-nums">
            <span className="font-bold text-[#1E293B]">
              Score <span className="text-[#0D9488]">{hud.score}</span>
            </span>
            <span className="text-slate-300" aria-hidden="true">
              ·
            </span>
            <span className="text-slate-600">
              Best <strong className="text-[#1E293B]">{Math.max(sessionBest, hud.score)}</strong>
            </span>
            {hud.combo >= 2 && (
              <>
                <span className="text-slate-300" aria-hidden="true">
                  ·
                </span>
                <span className="font-bold text-[#D97706]">Combo ×{hud.combo}</span>
              </>
            )}
          </div>

          <div className="flex items-center gap-3 text-xs font-mono tabular-nums text-slate-600">
            {hud.statusLabel && <span>{hud.statusLabel}</span>}
            <span className="text-slate-300" aria-hidden="true">
              ·
            </span>
            <span
              className={`inline-flex items-center gap-1 font-semibold ${
                reviveUsed ? 'text-slate-400' : 'text-[#0F766E]'
              }`}
            >
              <Heart
                className={`w-3.5 h-3.5 ${
                  reviveUsed ? 'text-slate-300' : 'fill-[#0D9488] text-[#0D9488]'
                }`}
              />
              <span>{reviveUsed ? 'Revive used' : '1× Maths Revive'}</span>
            </span>
          </div>
        </div>

        {/* Interactive Canvas Stage + Clean State Overlays */}
        <div className="relative bg-[#FAF9F6]">
          <canvas
            ref={canvasRef}
            onPointerDown={(e) => {
              if (phase === 'READY') {
                startFreshRun();
                return;
              }
              if (phase !== 'PLAYING') return;
              e.currentTarget.setPointerCapture(e.pointerId);
              const { x, y } = toCanvasCoords(e);
              engineRef.current.onPointerDown(x, y);
            }}
            onPointerMove={(e) => {
              if (phase !== 'PLAYING') return;
              const { x, y } = toCanvasCoords(e);
              engineRef.current.onPointerMove(x, y);
            }}
            onPointerUp={() => {
              if (phase !== 'PLAYING') return;
              engineRef.current.onPointerUp();
            }}
            onPointerCancel={() => {
              if (phase !== 'PLAYING') return;
              engineRef.current.onPointerUp();
            }}
            className="w-full h-auto aspect-[760/430] block touch-none select-none cursor-pointer"
          />

          {/* READY Overlay — Pick up in 3 seconds */}
          {phase === 'READY' && (
            <div className="absolute inset-0 bg-[#FAF9F6]/82 backdrop-blur-[1.5px] flex items-center justify-center p-4 sm:p-6">
              <div className="sketch-card-ink rounded-2xl bg-white p-6 sm:p-7 max-w-md w-full text-center space-y-4">
                <div className="flex justify-center">
                  <StickCharacter avatar={gameMeta.mascotAvatar} mood="hop" size={74} />
                </div>
                <div className="space-y-1.5">
                  <h2 className="text-2xl font-bold text-[#1E293B]">{gameMeta.title}</h2>
                  <p className="text-sm text-slate-600 leading-relaxed">{gameMeta.howToPlay}</p>
                </div>
                <button
                  type="button"
                  onClick={startFreshRun}
                  className="tactile-btn w-full min-h-[50px] inline-flex items-center justify-center gap-2 px-6 py-3 rounded-xl bg-[#0D9488] text-white font-semibold text-base hover:bg-[#0F766E]"
                >
                  <Play className="w-4 h-4 fill-current" />
                  <span>Start Playing</span>
                </button>
                <p className="text-xs text-slate-500">
                  Tap anywhere or press <span className="font-mono font-semibold">Space</span> to begin
                </p>
              </div>
            </div>
          )}

          {/* OPTIONAL MATHS REVIVE Overlay (1 per run, 0 extra tokens) */}
          {phase === 'REVIVE_OFFER' && reviveQuestion && (
            <div className="absolute inset-0 bg-slate-900/45 backdrop-blur-[2px] flex items-center justify-center p-3 sm:p-5 overflow-y-auto">
              <div className="sketch-card-ink rounded-2xl bg-white p-5 sm:p-6 max-w-lg w-full space-y-4">
                <div className="flex items-start justify-between gap-3">
                  <div className="space-y-0.5">
                    <div className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#0D9488]">
                      <Heart className="w-3.5 h-3.5 fill-[#0D9488]" />
                      <span>Second Chance · Free Maths Revive</span>
                    </div>
                    <h3 className="text-lg font-bold text-[#1E293B]">
                      Solve 1 Year {childYearLevel} question to keep playing!
                    </h3>
                    {deathText && <p className="text-xs text-slate-500">{deathText}</p>}
                  </div>
                </div>

                <div className="rounded-xl bg-[#FAF9F6] border border-slate-200 px-4 py-3.5 text-center space-y-1">
                  <div className="text-xs text-slate-500">
                    {STRAND_META[reviveQuestion.strand].kidLabel}
                  </div>
                  <p className="text-lg sm:text-xl font-bold text-[#1E293B]">
                    {reviveQuestion.prompt}
                  </p>
                </div>

                <div className="grid grid-cols-2 gap-2.5">
                  {reviveQuestion.options.map((opt, idx) => {
                    const isCorrectOpt =
                      reviveWrongFeedback && opt === reviveWrongFeedback.correct;
                    const isWrongOpt =
                      reviveWrongFeedback && opt === reviveWrongFeedback.chosen;
                    return (
                      <button
                        key={`${opt}_${idx}`}
                        type="button"
                        disabled={Boolean(reviveWrongFeedback)}
                        onClick={() => submitReviveAnswer(opt)}
                        className={`min-h-[46px] px-3 py-2.5 rounded-xl border-2 font-mono text-base font-bold transition-all flex items-center justify-center gap-2 ${
                          isCorrectOpt
                            ? 'border-[#0D9488] bg-[#CCFBF1] text-[#0F766E]'
                            : isWrongOpt
                              ? 'border-[#E11D48] bg-rose-50 text-[#9F1239]'
                              : reviveWrongFeedback
                                ? 'border-slate-200 bg-slate-50 text-slate-400'
                                : 'border-[#1E293B] bg-white hover:bg-[#CCFBF1]/45 text-[#1E293B]'
                        }`}
                      >
                        <span className="text-xs opacity-60">[{idx + 1}]</span>
                        <span>{opt}</span>
                      </button>
                    );
                  })}
                </div>

                {reviveWrongFeedback ? (
                  <div className="rounded-xl bg-[#FFFBEB] border border-[#FDE68A] p-3.5 flex flex-wrap items-center justify-between gap-3">
                    <div className="space-y-0.5 text-xs text-slate-700">
                      <div className="font-bold text-[#92400E]">
                        Answer: {reviveWrongFeedback.correct} — saved to Practice for +1 Token!
                      </div>
                      <p>{reviveWrongFeedback.explanation}</p>
                    </div>
                    <button
                      type="button"
                      onClick={skipOrFinishRevive}
                      className="tactile-btn min-h-[40px] px-4 rounded-xl bg-[#1E293B] text-white text-xs font-semibold hover:bg-slate-800 inline-flex items-center gap-1"
                    >
                      <span>See Score</span>
                      <ArrowRight className="w-3.5 h-3.5" />
                    </button>
                  </div>
                ) : (
                  <div className="flex items-center justify-end">
                    <button
                      type="button"
                      onClick={skipOrFinishRevive}
                      className="min-h-[40px] px-3 text-xs font-semibold text-slate-500 hover:text-slate-800"
                    >
                      Skip to Score →
                    </button>
                  </div>
                )}
              </div>
            </div>
          )}

          {/* GAME OVER Summary Overlay */}
          {phase === 'GAME_OVER' && (
            <div className="absolute inset-0 bg-[#FAF9F6]/90 backdrop-blur-[2px] flex items-center justify-center p-4 sm:p-6">
              <div className="sketch-card-ink rounded-2xl bg-white p-6 sm:p-7 max-w-md w-full text-center space-y-5">
                <div className="flex justify-center">
                  <StickCharacter
                    avatar={childAvatar}
                    mood={isNewBest ? 'celebrate' : 'happy'}
                    size={76}
                  />
                </div>

                <div className="space-y-1">
                  {isNewBest && (
                    <div className="inline-flex items-center gap-1 text-xs font-bold text-[#D97706]">
                      <Trophy className="w-3.5 h-3.5" />
                      <span>New Personal Best!</span>
                    </div>
                  )}
                  <h2 className="text-2xl font-bold text-[#1E293B]">
                    {isNewBest ? 'Awesome Run!' : 'Nice Run!'}
                  </h2>
                  {deathText && <p className="text-xs text-slate-500">{deathText}</p>}
                </div>

                <div className="grid grid-cols-3 gap-3">
                  <div className="bg-[#F3F2EE] rounded-xl p-3">
                    <div className="font-mono text-2xl font-bold text-[#0D9488] tabular-nums">
                      {hud.score}
                    </div>
                    <div className="text-xs text-slate-500 mt-0.5 capitalize">
                      {gameMeta.scoreUnit}
                    </div>
                  </div>
                  <div className="bg-[#F3F2EE] rounded-xl p-3">
                    <div className="font-mono text-2xl font-bold text-[#1E293B] tabular-nums">
                      {Math.max(sessionBest, hud.score)}
                    </div>
                    <div className="text-xs text-slate-500 mt-0.5">Best</div>
                  </div>
                  <div className="bg-[#F3F2EE] rounded-xl p-3">
                    <div className="font-mono text-2xl font-bold text-[#D97706] tabular-nums">
                      {hud.bestCombo}
                    </div>
                    <div className="text-xs text-slate-500 mt-0.5">Best Combo</div>
                  </div>
                </div>

                {gameTokens >= 1 ? (
                  <div className="flex flex-wrap items-center justify-center gap-2.5">
                    <button
                      type="button"
                      onClick={handlePlayAgain}
                      className="tactile-btn flex-1 min-h-[48px] inline-flex items-center justify-center gap-2 px-5 rounded-xl bg-[#0D9488] text-white font-semibold text-sm hover:bg-[#0F766E] whitespace-nowrap"
                    >
                      <RotateCcw className="w-4 h-4" />
                      <span>Play Again · 1 Token</span>
                    </button>
                    <button
                      type="button"
                      onClick={onExit}
                      className="tactile-btn min-h-[48px] px-5 rounded-xl border border-slate-300 bg-white text-slate-700 font-semibold text-sm hover:bg-slate-50 whitespace-nowrap"
                    >
                      All Games
                    </button>
                  </div>
                ) : (
                  <div className="space-y-3 pt-1">
                    <div className="rounded-xl bg-[#FFFBEB] border border-[#FDE68A] px-3.5 py-2.5 text-xs text-[#92400E] font-medium flex items-center justify-center gap-1.5">
                      <Sparkles className="w-3.5 h-3.5 shrink-0" />
                      <span>0 tokens left — solve a puzzle or practice round to earn more!</span>
                    </div>
                    <div className="grid grid-cols-2 gap-2.5">
                      <button
                        type="button"
                        onClick={() => onGoEarnTokens('puzzles')}
                        className="tactile-btn min-h-[46px] px-4 rounded-xl bg-[#0D9488] text-white font-semibold text-xs hover:bg-[#0F766E]"
                      >
                        Puzzles (+2 Tokens)
                      </button>
                      <button
                        type="button"
                        onClick={() => onGoEarnTokens('fixit')}
                        className="tactile-btn min-h-[46px] px-4 rounded-xl border border-slate-300 bg-white text-[#1E293B] font-semibold text-xs hover:border-[#0D9488]"
                      >
                        Practice (+1 Token)
                      </button>
                    </div>
                  </div>
                )}
              </div>
            </div>
          )}
        </div>

        {/* Quiet 1-line control reminder beneath canvas */}
        <div className="px-5 py-2.5 bg-white border-t border-slate-200 flex flex-wrap items-center justify-between gap-2 text-xs text-slate-500">
          <span>
            <strong className="text-slate-700">Control:</strong> {gameMeta.howToPlay}
          </span>
        </div>
      </div>
    </div>
  );
};
