import React, { useCallback, useEffect, useRef, useState } from 'react';
import { ArrowLeft, ArrowRight, Play, RotateCcw, Sparkles, Trophy } from 'lucide-react';
import { generateSprintQuestions } from '../data/sprintQuestions';
import { STRAND_META } from '../data/stemCurriculum';
import { soundFx } from '../lib/doodleSoundFx';
import type {
  AvatarId,
  MathStrand,
  MiniGameId,
  SprintQuestion,
  SprintTimerMode,
} from '../types';
import { StickCharacter } from './StickFigures';

export const GOOFY_MINI_GAMES: {
  id: MiniGameId;
  title: string;
  tagline: string;
  howToPlay: string;
  accent: string;
}[] = [
  {
    id: 'stepping_stones',
    title: 'Stepping Stones Hop',
    tagline: 'Leap across the pond onto the stone with the right answer!',
    howToPlay: 'Tap one of the 4 stones (or press keys 1 to 4) to jump.',
    accent: '#0284C7',
  },
  {
    id: 'hop_across',
    title: 'Outrun the Eraser',
    tagline: 'Hop into the right lane before the giant pink eraser catches up!',
    howToPlay: 'Tap a lane (or press keys 1 to 4) to stay ahead of the eraser.',
    accent: '#E11D48',
  },
  {
    id: 'keep_rolling',
    title: 'Rolling Number Ball',
    tagline: 'Roll your pebble into the right target to make it bigger!',
    howToPlay: 'Tap a target (or press keys 1 to 4) to steer and grow your ball.',
    accent: '#0D9488',
  },
];

interface GoofyFishPhysicsArenaProps {
  gameId: MiniGameId;
  mode: 'sprint' | 'arcade';
  childYearLevel: number;
  childAvatar: AvatarId;
  timerMode: SprintTimerMode;
  onExit: () => void;
  onOpenPractice?: () => void;
  onComplete: (result: {
    gameId: MiniGameId;
    mode: 'sprint' | 'arcade';
    strand: MathStrand;
    score: number;
    totalQuestions: number;
    bestStreak: number;
    durationSec: number;
    missed: SprintQuestion[];
  }) => void;
}

interface MissReviewState {
  chosen: string;
  correctAnswer: string;
  explanation: string;
  nextIdx: number;
  finalScore: number;
  finalBest: number;
  finalMissed: SprintQuestion[];
}

function timerSeconds(mode: SprintTimerMode): number | null {
  if (mode === 'untimed') return null;
  if (mode === '90s') return 90;
  if (mode === '45s') return 45;
  return 60;
}

export const GoofyFishPhysicsArena: React.FC<GoofyFishPhysicsArenaProps> = ({
  gameId,
  mode,
  childYearLevel,
  childAvatar,
  timerMode,
  onExit,
  onOpenPractice,
  onComplete,
}) => {
  const gameMeta = GOOFY_MINI_GAMES.find((g) => g.id === gameId) ?? GOOFY_MINI_GAMES[0];
  const timedOption: SprintTimerMode = timerMode === 'untimed' ? '60s' : timerMode;
  const [activeTimerMode, setActiveTimerMode] = useState<SprintTimerMode>(
    mode === 'arcade' ? 'untimed' : timerMode,
  );
  const [phase, setPhase] = useState<'READY' | 'PLAYING' | 'SUMMARY'>('READY');
  const [strandFilter, setStrandFilter] = useState<MathStrand | 'mixed'>('mixed');
  const [questions, setQuestions] = useState<SprintQuestion[]>([]);
  const [qIndex, setQIndex] = useState(0);
  const [score, setScore] = useState(0);
  const [streak, setStreak] = useState(0);
  const [bestStreak, setBestStreak] = useState(0);
  const [missed, setMissed] = useState<SprintQuestion[]>([]);
  const [timeLeft, setTimeLeft] = useState<number | null>(timerSeconds(activeTimerMode));
  const [lastOutcome, setLastOutcome] = useState<{ ok: boolean; text: string } | null>(null);
  const [missReview, setMissReview] = useState<MissReviewState | null>(null);
  const startTimeRef = useRef<number>(Date.now());
  const finishedRef = useRef(false);
  const lockedRef = useRef(false);
  const missTimerRef = useRef<number | null>(null);

  // Canvas animation state (kept in ref for smooth 60fps zero-re-render physics!)
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const animStateRef = useRef({
    t: 0,
    stickX: 110,
    stickY: 220,
    jumpProgress: 1, // 0..1 when leaping
    jumpFromX: 110,
    jumpFromY: 220,
    jumpToX: 110,
    jumpToY: 220,
    splashTimer: 0,
    sparkleTimer: 0,
    ballRadius: 16,
    targetLane: 1,
    eraserProgress: 0.08,
    scrollOffset: 0,
  });

  const currentQuestion = questions[qIndex] ?? null;

  const finishRun = useCallback(
    (finalScore: number, finalTotal: number, finalBest: number, finalMissed: SprintQuestion[]) => {
      if (finishedRef.current) return;
      finishedRef.current = true;
      soundFx.fanfare();
      setPhase('SUMMARY');
      const elapsed = Math.max(1, Math.round((Date.now() - startTimeRef.current) / 1000));
      onComplete({
        gameId,
        mode,
        strand: strandFilter === 'mixed' ? 'number' : strandFilter,
        score: finalScore,
        totalQuestions: Math.max(1, finalTotal),
        bestStreak: finalBest,
        durationSec: elapsed,
        missed: finalMissed,
      });
    },
    [gameId, mode, onComplete, strandFilter],
  );

  // Clear pending miss-review timeout on unmount
  useEffect(() => {
    return () => {
      if (missTimerRef.current !== null) {
        window.clearTimeout(missTimerRef.current);
      }
    };
  }, []);

  const advanceAfterMiss = useCallback(
    (review: MissReviewState) => {
      if (missTimerRef.current !== null) {
        window.clearTimeout(missTimerRef.current);
        missTimerRef.current = null;
      }
      setMissReview(null);
      if (review.nextIdx >= questions.length) {
        lockedRef.current = true;
        finishRun(review.finalScore, questions.length, review.finalBest, review.finalMissed);
      } else {
        lockedRef.current = false;
        setQIndex(review.nextIdx);
      }
    },
    [questions.length, finishRun],
  );

  const startRun = () => {
    if (missTimerRef.current !== null) {
      window.clearTimeout(missTimerRef.current);
      missTimerRef.current = null;
    }
    const roundLen = mode === 'arcade' ? 12 : 10;
    const qs = generateSprintQuestions(childYearLevel, strandFilter, roundLen);
    setQuestions(qs);
    setQIndex(0);
    setScore(0);
    setStreak(0);
    setBestStreak(0);
    setMissed([]);
    setLastOutcome(null);
    setMissReview(null);
    setTimeLeft(timerSeconds(mode === 'arcade' ? 'untimed' : activeTimerMode));
    startTimeRef.current = Date.now();
    finishedRef.current = false;
    lockedRef.current = false;
    animStateRef.current = {
      t: 0,
      stickX: 110,
      stickY: 220,
      jumpProgress: 1,
      jumpFromX: 110,
      jumpFromY: 220,
      jumpToX: 110,
      jumpToY: 220,
      splashTimer: 0,
      sparkleTimer: 0,
      ballRadius: 16,
      targetLane: 1,
      eraserProgress: 0.08,
      scrollOffset: 0,
    };
    soundFx.hop();
    setPhase('PLAYING');
  };

  // Countdown timer (paused cleanly during brief miss-learning hold)
  useEffect(() => {
    if (phase !== 'PLAYING' || timeLeft === null || missReview !== null) return;
    if (timeLeft <= 0) {
      finishRun(score, Math.max(1, qIndex), bestStreak, missed);
      return;
    }
    const id = window.setTimeout(() => {
      setTimeLeft((t) => (t !== null ? Math.max(0, t - 1) : null));
    }, 1000);
    return () => window.clearTimeout(id);
  }, [phase, timeLeft, missReview, finishRun, score, qIndex, bestStreak, missed]);

  const submitChoice = useCallback(
    (optionIndex: number) => {
      if (phase !== 'PLAYING' || !currentQuestion || lockedRef.current || missReview !== null) return;
      const chosen = currentQuestion.options[optionIndex];
      if (!chosen) return;
      const isCorrect = chosen === currentQuestion.correctAnswer;
      const anim = animStateRef.current;

      // Trigger stick-figure physics animation
      anim.targetLane = optionIndex;
      anim.jumpFromX = anim.stickX;
      anim.jumpFromY = anim.stickY;
      anim.jumpToX = 180 + optionIndex * 135;
      anim.jumpToY = gameId === 'stepping_stones' ? 195 : 175;
      anim.jumpProgress = 0;

      let nextScore = score;
      let nextStreak = streak;
      let nextBest = bestStreak;
      let nextMissed = missed;
      const nextIdx = qIndex + 1;

      if (isCorrect) {
        soundFx.hop();
        setTimeout(() => soundFx.chime(), 110);
        nextScore = score + 1;
        nextStreak = streak + 1;
        nextBest = Math.max(bestStreak, nextStreak);
        anim.sparkleTimer = 28;
        anim.ballRadius = Math.min(44, anim.ballRadius + 3.2);
        anim.eraserProgress = Math.max(0.05, anim.eraserProgress - 0.14);
        anim.scrollOffset += 65;
        setLastOutcome({ ok: true, text: `Nice! ${currentQuestion.explanation}` });
        setScore(nextScore);
        setStreak(nextStreak);
        setBestStreak(nextBest);
        setMissed(nextMissed);

        if (nextIdx >= questions.length) {
          lockedRef.current = true;
          window.setTimeout(() => {
            finishRun(nextScore, questions.length, nextBest, nextMissed);
          }, 480);
        } else {
          setQIndex(nextIdx);
        }
      } else {
        soundFx.splash();
        nextStreak = 0;
        nextMissed = [...missed, currentQuestion];
        anim.splashTimer = 34;
        anim.eraserProgress = Math.min(0.65, anim.eraserProgress + 0.12);
        setScore(nextScore);
        setStreak(nextStreak);
        setBestStreak(nextBest);
        setMissed(nextMissed);
        setLastOutcome(null);

        // Pause-to-learn hold: in Calm (untimed) mode, wait patiently for child to tap Next; in Timed mode, pause clock for 3.5s
        lockedRef.current = true;
        const reviewPayload: MissReviewState = {
          chosen,
          correctAnswer: currentQuestion.correctAnswer,
          explanation: currentQuestion.explanation,
          nextIdx,
          finalScore: nextScore,
          finalBest: nextBest,
          finalMissed: nextMissed,
        };
        setMissReview(reviewPayload);
        if (activeTimerMode !== 'untimed') {
          missTimerRef.current = window.setTimeout(() => {
            advanceAfterMiss(reviewPayload);
          }, 3500);
        }
      }
    },
    [
      phase,
      currentQuestion,
      missReview,
      activeTimerMode,
      gameId,
      score,
      streak,
      bestStreak,
      missed,
      qIndex,
      questions.length,
      finishRun,
      advanceAfterMiss,
    ],
  );

  // Keyboard shortcuts 1–4 (and Enter/Space to skip miss hold immediately)
  useEffect(() => {
    if (phase !== 'PLAYING') return;
    const onKey = (e: KeyboardEvent) => {
      if (missReview) {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          advanceAfterMiss(missReview);
        }
        return;
      }
      if (e.key >= '1' && e.key <= '4') {
        e.preventDefault();
        submitChoice(Number(e.key) - 1);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [phase, missReview, advanceAfterMiss, submitChoice]);

  // 60fps GoofyFish HTML5 Canvas Physics Loop
  useEffect(() => {
    if (phase !== 'PLAYING') return;
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let rafId = 0;
    const W = 720;
    const H = 290;

    const drawStickFigure = (
      x: number,
      y: number,
      t: number,
      inAir: boolean,
      splashing: boolean,
    ) => {
      ctx.save();
      ctx.translate(x, y);
      ctx.strokeStyle = '#1E293B';
      ctx.lineWidth = 3.2;
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';

      const wobble = Math.sin(t * 0.14) * (inAir ? 4 : 1.5);
      // Head
      ctx.fillStyle = '#FFFFFF';
      ctx.beginPath();
      ctx.arc(0, -34, 11, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      // Goofy uneven eyes
      ctx.fillStyle = '#1E293B';
      ctx.beginPath();
      ctx.arc(-3.5, -35, 2.2, 0, Math.PI * 2);
      ctx.arc(4, -35.5, 3, 0, Math.PI * 2);
      ctx.fill();

      // Mouth
      ctx.beginPath();
      if (splashing) {
        ctx.arc(0, -29, 3, 0, Math.PI * 2);
      } else {
        ctx.arc(0, -31, 4.5, 0.1 * Math.PI, 0.9 * Math.PI);
      }
      ctx.stroke();

      // Body
      ctx.beginPath();
      ctx.moveTo(0, -23);
      ctx.lineTo(0, -4);
      ctx.stroke();

      // Arms
      ctx.beginPath();
      if (inAir) {
        ctx.moveTo(0, -18);
        ctx.lineTo(-14, -30 + wobble);
        ctx.moveTo(0, -18);
        ctx.lineTo(14, -30 - wobble);
      } else {
        ctx.moveTo(0, -18);
        ctx.lineTo(-13, -10 + wobble);
        ctx.moveTo(0, -18);
        ctx.lineTo(15, -15 - wobble);
      }
      ctx.stroke();

      // Legs
      ctx.beginPath();
      if (inAir) {
        ctx.moveTo(0, -4);
        ctx.lineTo(-10, 8);
        ctx.moveTo(0, -4);
        ctx.lineTo(11, 6);
      } else {
        ctx.moveTo(0, -4);
        ctx.lineTo(-8, 12);
        ctx.moveTo(0, -4);
        ctx.lineTo(8, 12);
      }
      ctx.stroke();
      ctx.restore();
    };

    const tick = () => {
      const a = animStateRef.current;
      a.t += 1;

      if (a.jumpProgress < 1) {
        a.jumpProgress = Math.min(1, a.jumpProgress + 0.085);
        const p = a.jumpProgress;
        a.stickX = a.jumpFromX + (a.jumpToX - a.jumpFromX) * p;
        const baseY = a.jumpFromY + (a.jumpToY - a.jumpFromY) * p;
        a.stickY = baseY - Math.sin(p * Math.PI) * 68;
      } else {
        a.stickX += (115 - a.stickX) * 0.03;
      }
      if (a.splashTimer > 0) a.splashTimer -= 1;
      if (a.sparkleTimer > 0) a.sparkleTimer -= 1;
      if (gameId === 'hop_across') {
        a.eraserProgress = Math.min(0.72, a.eraserProgress + 0.0005);
      }

      // Clear & warm drawing paper dot grid
      ctx.clearRect(0, 0, W, H);
      ctx.fillStyle = '#FAF9F6';
      ctx.fillRect(0, 0, W, H);
      ctx.fillStyle = '#D8D5CE';
      for (let gx = 18; gx < W; gx += 26) {
        for (let gy = 18; gy < H; gy += 26) {
          ctx.fillRect(gx, gy, 1.5, 1.5);
        }
      }

      const options = currentQuestion?.options ?? [];

      if (gameId === 'stepping_stones') {
        // Calm pond water band
        ctx.fillStyle = '#E0F2FE';
        ctx.fillRect(0, 145, W, 145);
        // Gentle sketched waves
        ctx.strokeStyle = '#7DD3FC';
        ctx.lineWidth = 2;
        for (let wy = 168; wy < 275; wy += 32) {
          ctx.beginPath();
          for (let wx = 0; wx < W; wx += 48) {
            const shift = (a.t * 0.6 + wy) % 48;
            ctx.moveTo(wx - shift, wy);
            ctx.quadraticCurveTo(wx + 12 - shift, wy - 5, wx + 24 - shift, wy);
          }
          ctx.stroke();
        }
        // Left mossy bank
        ctx.fillStyle = '#CCFBF1';
        ctx.strokeStyle = '#1E293B';
        ctx.lineWidth = 2.4;
        ctx.beginPath();
        ctx.ellipse(65, 225, 78, 52, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();

        // 4 floating river stepping stones
        options.forEach((opt, idx) => {
          const sx = 180 + idx * 135;
          const bob = Math.sin(a.t * 0.06 + idx * 1.4) * 4;
          const sy = 212 + bob;
          ctx.fillStyle = '#FFFFFF';
          ctx.strokeStyle = '#1E293B';
          ctx.lineWidth = 2.6;
          ctx.beginPath();
          ctx.ellipse(sx, sy, 48, 26, 0, 0, Math.PI * 2);
          ctx.fill();
          ctx.stroke();

          ctx.fillStyle = '#64748B';
          ctx.font = '600 11px "JetBrains Mono", monospace';
          ctx.textAlign = 'center';
          ctx.fillText(`[${idx + 1}]`, sx, sy - 9);

          ctx.fillStyle = '#1E293B';
          ctx.font = '700 17px "JetBrains Mono", monospace';
          ctx.fillText(opt, sx, sy + 11);
        });
      } else if (gameId === 'hop_across') {
        // 4 vertical sketched lanes
        options.forEach((opt, idx) => {
          const lx = 135 + idx * 145;
          ctx.fillStyle = idx % 2 === 0 ? '#FFFFFF' : '#F3F2EE';
          ctx.fillRect(lx - 58, 24, 116, 242);
          ctx.strokeStyle = '#CBD5E1';
          ctx.lineWidth = 1.5;
          ctx.strokeRect(lx - 58, 24, 116, 242);

          // Moving sketched log/car badge carrying option
          const cy = 115 + Math.sin(a.t * 0.05 + idx) * 14;
          ctx.fillStyle = '#FFFFFF';
          ctx.strokeStyle = '#1E293B';
          ctx.lineWidth = 2.5;
          ctx.beginPath();
          ctx.roundRect(lx - 44, cy - 24, 88, 48, 10);
          ctx.fill();
          ctx.stroke();

          ctx.fillStyle = '#0D9488';
          ctx.font = '600 11px "JetBrains Mono", monospace';
          ctx.textAlign = 'center';
          ctx.fillText(`Lane ${idx + 1}`, lx, cy - 6);

          ctx.fillStyle = '#1E293B';
          ctx.font = '700 17px "JetBrains Mono", monospace';
          ctx.fillText(opt, lx, cy + 14);
        });

        // Giant playful pink pencil eraser sweeping from bottom
        const eraserY = H - a.eraserProgress * 120;
        ctx.fillStyle = '#FDA4AF';
        ctx.strokeStyle = '#E11D48';
        ctx.lineWidth = 2.6;
        ctx.beginPath();
        ctx.roundRect(24, eraserY, W - 48, 44, 10);
        ctx.fill();
        ctx.stroke();
        ctx.fillStyle = '#9F1239';
        ctx.font = '700 12px "Plus Jakarta Sans", sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText('GIANT PINK ERASER — KEEP HOPPING!', W / 2, eraserY + 26);
      } else {
        // Keep Rolling Number Ball slope!
        ctx.strokeStyle = '#94A3B8';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(20, 235);
        ctx.lineTo(W - 20, 255);
        ctx.stroke();

        // Growing rolled snowball pushed by stick figure
        const ballX = a.stickX + a.ballRadius + 14;
        const ballY = a.stickY + 12 - a.ballRadius;
        ctx.fillStyle = '#FEF3C7';
        ctx.strokeStyle = '#1E293B';
        ctx.lineWidth = 2.8;
        ctx.beginPath();
        ctx.arc(ballX, ballY, a.ballRadius, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        // Rolling spiral inside ball
        ctx.save();
        ctx.translate(ballX, ballY);
        ctx.rotate(a.t * 0.08);
        ctx.beginPath();
        ctx.arc(0, 0, Math.max(4, a.ballRadius * 0.45), 0, Math.PI * 1.4);
        ctx.stroke();
        ctx.restore();

        // 4 rolling targets ahead
        options.forEach((opt, idx) => {
          const tx = 210 + idx * 128;
          const ty = 132 + Math.sin(a.t * 0.07 + idx * 1.2) * 8;
          ctx.fillStyle = '#FFFFFF';
          ctx.strokeStyle = '#0D9488';
          ctx.lineWidth = 2.5;
          ctx.beginPath();
          ctx.arc(tx, ty, 36, 0, Math.PI * 2);
          ctx.fill();
          ctx.stroke();
          ctx.fillStyle = '#1E293B';
          ctx.font = '700 16px "JetBrains Mono", monospace';
          ctx.textAlign = 'center';
          ctx.fillText(opt, tx, ty + 6);
        });
      }

      // Draw stick figure
      drawStickFigure(
        a.stickX,
        a.stickY,
        a.t,
        a.jumpProgress < 1,
        a.splashTimer > 0,
      );

      // Doodle sparkles on hit
      if (a.sparkleTimer > 0) {
        ctx.strokeStyle = '#D97706';
        ctx.lineWidth = 2.6;
        for (let i = 0; i < 6; i++) {
          const ang = (Math.PI * 2 * i) / 6 + a.t * 0.08;
          const r = 24 + (28 - a.sparkleTimer) * 1.4;
          const px = a.stickX + Math.cos(ang) * r;
          const py = a.stickY - 22 + Math.sin(ang) * r;
          ctx.beginPath();
          ctx.moveTo(px - 4, py);
          ctx.lineTo(px + 4, py);
          ctx.moveTo(px, py - 4);
          ctx.lineTo(px, py + 4);
          ctx.stroke();
        }
      }

      // Goofy water splash droplets on miss
      if (a.splashTimer > 0) {
        ctx.fillStyle = '#0284C7';
        for (let i = 0; i < 7; i++) {
          const ang = -Math.PI * 0.15 - (i / 6) * Math.PI * 0.7;
          const dist = (34 - a.splashTimer) * 2.2;
          const px = a.stickX + Math.cos(ang) * dist;
          const py = a.stickY + Math.sin(ang) * dist;
          ctx.beginPath();
          ctx.arc(px, py, 3.2, 0, Math.PI * 2);
          ctx.fill();
        }
      }

      rafId = window.requestAnimationFrame(tick);
    };

    rafId = window.requestAnimationFrame(tick);
    return () => window.cancelAnimationFrame(rafId);
  }, [phase, gameId, currentQuestion]);

  // Handle clicking directly on the canvas to pick the nearest drawn stone/lane/target 0..3
  const handleCanvasClick = (e: React.MouseEvent<HTMLCanvasElement>) => {
    if (phase !== 'PLAYING' || !currentQuestion || lockedRef.current) return;
    const rect = e.currentTarget.getBoundingClientRect();
    const clickX = ((e.clientX - rect.left) / rect.width) * 720;
    const centers =
      gameId === 'stepping_stones'
        ? [180, 315, 450, 585]
        : gameId === 'hop_across'
          ? [135, 280, 425, 570]
          : [210, 338, 466, 594];
    let bestIdx = 0;
    let bestDist = Infinity;
    centers.forEach((cx, i) => {
      const d = Math.abs(clickX - cx);
      if (d < bestDist) {
        bestDist = d;
        bestIdx = i;
      }
    });
    submitChoice(bestIdx);
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <button
          type="button"
          onClick={onExit}
          className="min-h-[44px] inline-flex items-center gap-2 text-sm font-semibold text-slate-600 hover:text-[#0D9488]"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>Back to Games</span>
        </button>
        <div className="text-xs font-mono text-slate-500">
          Year {childYearLevel}
        </div>
      </div>

      {phase === 'READY' && (
        <div className="sketch-card-ink rounded-3xl p-6 sm:p-8 max-w-2xl mx-auto text-center space-y-6">
          <div className="flex justify-center">
            <StickCharacter avatar={childAvatar} mood="hop" size={92} />
          </div>
          <div className="space-y-2">
            <h2 className="text-2xl sm:text-3xl font-bold text-[#1E293B]">{gameMeta.title}</h2>
            <p className="text-base text-slate-600">{gameMeta.tagline}</p>
            <p className="text-xs text-slate-500">{gameMeta.howToPlay}</p>
          </div>

          <div className="space-y-2.5">
            <p className="text-xs font-semibold text-slate-600">Pick a Topic:</p>
            <div className="flex flex-wrap items-center justify-center gap-2">
              {(['mixed', 'number', 'money', 'logic', 'shape'] as const).map((s) => (
                <button
                  key={s}
                  type="button"
                  onClick={() => {
                    soundFx.tap();
                    setStrandFilter(s);
                  }}
                  className={`tactile-btn min-h-[42px] px-4 rounded-xl text-xs font-semibold transition-colors ${
                    strandFilter === s
                      ? 'bg-[#1E293B] text-white'
                      : 'bg-[#F3F2EE] text-slate-700 hover:bg-slate-200'
                  }`}
                >
                  {s === 'mixed' ? 'Mix of All' : STRAND_META[s].kidLabel}
                </button>
              ))}
            </div>
          </div>

          <div className="space-y-2">
            <p className="text-xs font-semibold text-slate-600">Pick Your Pace:</p>
            <div className="inline-flex items-center gap-1.5 p-1 rounded-xl bg-[#F3F2EE] border border-slate-200">
              <button
                type="button"
                onClick={() => {
                  soundFx.tap();
                  setActiveTimerMode('untimed');
                }}
                className={`tactile-btn min-h-[42px] px-4 rounded-lg text-xs font-semibold transition-colors ${
                  activeTimerMode === 'untimed'
                    ? 'bg-[#1E293B] text-white'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                No Timer (Calm)
              </button>
              <button
                type="button"
                onClick={() => {
                  soundFx.tap();
                  setActiveTimerMode(timedOption);
                }}
                className={`tactile-btn min-h-[42px] px-4 rounded-lg text-xs font-semibold transition-colors ${
                  activeTimerMode !== 'untimed'
                    ? 'bg-[#1E293B] text-white'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                Timed ({timedOption})
              </button>
            </div>
            <div className="text-xs text-slate-500">
              {activeTimerMode === 'untimed'
                ? 'Take all the time you need — misses pause until you tap Next.'
                : 'Clock pauses briefly on misses so you can see why.'}
            </div>
          </div>

          <button
            type="button"
            onClick={startRun}
            className="tactile-btn min-h-[52px] inline-flex items-center gap-2 px-8 py-3 rounded-2xl bg-[#0D9488] text-white font-semibold text-base hover:bg-[#0F766E]"
          >
            <Play className="w-4 h-4 fill-current" />
            <span>Play Now</span>
          </button>
        </div>
      )}

      {phase === 'PLAYING' && currentQuestion && (
        <div className="sketch-card-ink rounded-3xl overflow-hidden max-w-4xl mx-auto">
          {/* Unobtrusive Top HUD */}
          <div className="flex flex-wrap items-center justify-between gap-4 px-5 py-3.5 bg-[#F3F2EE] border-b border-slate-200">
            <div className="flex items-center gap-4 text-xs font-mono font-semibold tabular-nums text-slate-700">
              <span>
                Q {qIndex + 1}/{questions.length}
              </span>
              <span aria-hidden="true">·</span>
              <span className="text-[#0D9488]">Score: {score}</span>
              <span aria-hidden="true">·</span>
              <span className="text-[#D97706]">Streak: {streak}</span>
            </div>
            <div className="font-mono text-sm font-bold tabular-nums text-[#1E293B]">
              {timeLeft === null ? 'No Timer' : `${timeLeft}s`}
            </div>
          </div>

          {/* Active Prompt */}
          <div className="px-6 py-4 bg-white border-b border-slate-200 text-center">
            <p className="text-xs font-semibold text-[#0D9488] mb-1">
              {STRAND_META[currentQuestion.strand].kidLabel}
            </p>
            <h3 className="text-xl sm:text-2xl font-bold text-[#1E293B]">{currentQuestion.prompt}</h3>
          </div>

          {/* 60fps GoofyFish Stick-Figure Physics Canvas */}
          <div className="bg-[#FAF9F6] p-3">
            <canvas
              ref={canvasRef}
              width={720}
              height={290}
              onClick={handleCanvasClick}
              className="w-full h-auto rounded-xl border border-slate-200 cursor-pointer block"
            />
          </div>

          {/* Large Touch-Friendly Answer Controls (Synced with Canvas + Keys 1–4) */}
          <div className="p-5 bg-white border-t border-slate-200 space-y-3">
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
              {currentQuestion.options.map((opt, idx) => {
                const isRightOption = missReview && opt === missReview.correctAnswer;
                const isWrongChosen = missReview && opt === missReview.chosen && opt !== missReview.correctAnswer;
                return (
                  <button
                    key={`${opt}_${idx}`}
                    type="button"
                    disabled={Boolean(missReview)}
                    onClick={() => submitChoice(idx)}
                    className={`py-3.5 px-4 rounded-xl border-2 transition-all font-mono text-lg font-bold flex items-center justify-center gap-2 ${
                      isRightOption
                        ? 'border-[#0D9488] bg-[#CCFBF1] text-[#0F766E]'
                        : isWrongChosen
                          ? 'border-[#E11D48] bg-rose-50 text-[#9F1239]'
                          : missReview
                            ? 'border-slate-200 bg-slate-50 text-slate-400'
                            : 'border-[#1E293B] bg-white hover:bg-[#CCFBF1]/40 hover:-translate-y-0.5 text-[#1E293B] shadow-[2px_2px_0_0_#CBD5E1]'
                    }`}
                  >
                    <span className="text-xs opacity-60">[{idx + 1}]</span>
                    <span>{opt}</span>
                  </button>
                );
              })}
            </div>

            {missReview ? (
              <div className="rounded-2xl bg-[#FFFBEB] border border-[#FDE68A] px-4 py-3.5 flex flex-wrap items-center justify-between gap-3">
                <div className="space-y-1 text-left">
                  <div className="text-sm font-bold text-[#92400E]">
                    Look why — the answer is {missReview.correctAnswer}
                  </div>
                  <p className="text-sm text-slate-700 leading-relaxed">{missReview.explanation}</p>
                  <p className="text-xs text-[#92400E]/80">
                    Saved to Practice ·{' '}
                    {activeTimerMode === 'untimed'
                      ? 'Tap Next when you are ready.'
                      : 'Tap Next or wait a moment.'}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => advanceAfterMiss(missReview)}
                  className="tactile-btn min-h-[46px] inline-flex items-center gap-1.5 px-5 rounded-xl bg-[#1E293B] text-white text-sm font-semibold hover:bg-slate-800 shrink-0"
                >
                  <span>Next</span>
                  <ArrowRight className="w-4 h-4" />
                </button>
              </div>
            ) : (
              lastOutcome && (
                <p
                  className={`text-sm text-center font-medium ${
                    lastOutcome.ok ? 'text-[#0F766E]' : 'text-[#9F1239]'
                  }`}
                >
                  {lastOutcome.text}
                </p>
              )
            )}
          </div>
        </div>
      )}

      {phase === 'SUMMARY' && (
        <div className="sketch-card-ink rounded-3xl p-6 sm:p-8 max-w-2xl mx-auto text-center space-y-6">
          <div className="flex justify-center">
            <StickCharacter avatar={childAvatar} mood="celebrate" size={96} />
          </div>
          <div className="space-y-1">
            <h2 className="text-2xl sm:text-3xl font-bold text-[#1E293B]">Nice Run!</h2>
            <p className="text-sm text-slate-600">{gameMeta.title}</p>
          </div>

          <div className="grid grid-cols-3 gap-4 py-2">
            <div className="bg-[#F3F2EE] rounded-2xl p-4">
              <div className="font-mono text-2xl font-bold text-[#0D9488] tabular-nums">
                {score}/{questions.length}
              </div>
              <div className="text-xs text-slate-500 mt-1">Right</div>
            </div>
            <div className="bg-[#F3F2EE] rounded-2xl p-4">
              <div className="font-mono text-2xl font-bold text-[#D97706] tabular-nums">
                {bestStreak}
              </div>
              <div className="text-xs text-slate-500 mt-1">Best Streak</div>
            </div>
            <div className="bg-[#F3F2EE] rounded-2xl p-4">
              <div className="font-mono text-2xl font-bold text-[#1E293B] tabular-nums flex items-center justify-center gap-1">
                <Trophy className="w-5 h-5 text-[#D97706]" />
                <span>+{score >= 8 ? 3 : score >= 5 ? 2 : 1}★</span>
              </div>
              <div className="text-xs text-slate-500 mt-1">Stars Earned</div>
            </div>
          </div>

          {missed.length > 0 && (
            <div className="text-left bg-[#FFFBEB] border border-[#FDE68A] rounded-2xl p-4 flex flex-wrap items-center justify-between gap-4">
              <div className="space-y-1">
                <p className="text-sm font-bold text-[#92400E] flex items-center gap-1.5">
                  <Sparkles className="w-4 h-4 shrink-0" />
                  <span>
                    {missed.length} tricky question{missed.length > 1 ? 's' : ''} saved to Practice
                  </span>
                </p>
                <p className="text-xs text-slate-600">
                  Practise them with no timer for double stars.
                </p>
              </div>
              {onOpenPractice && (
                <button
                  type="button"
                  onClick={onOpenPractice}
                  className="tactile-btn min-h-[44px] px-4 rounded-xl bg-white border border-[#F59E0B]/60 text-[#92400E] text-xs font-semibold hover:bg-[#FEF3C7]/60 inline-flex items-center gap-1.5 shrink-0"
                >
                  <span>Go to Practice</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </button>
              )}
            </div>
          )}

          <div className="flex flex-wrap items-center justify-center gap-3">
            <button
              type="button"
              onClick={startRun}
              className="tactile-btn min-h-[48px] inline-flex items-center gap-2 px-6 rounded-xl bg-[#0D9488] text-white font-semibold text-sm hover:bg-[#0F766E]"
            >
              <RotateCcw className="w-4 h-4" />
              <span>Play Again</span>
            </button>
            <button
              type="button"
              onClick={onExit}
              className="tactile-btn min-h-[48px] px-6 rounded-xl border border-slate-300 bg-white text-slate-700 font-semibold text-sm hover:bg-slate-50"
            >
              Back to Games
            </button>
          </div>
        </div>
      )}
    </div>
  );
};
