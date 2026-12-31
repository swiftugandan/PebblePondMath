import { soundFx } from '../../lib/doodleSoundFx';
import {
  CANVAS_H,
  CANVAS_W,
  drawNotebookPaper,
  drawStickFigure,
  spawnBurst,
  updateAndDrawParticles,
  updateAndDrawPopTexts,
  type ArcadeEngine,
  type FloatingPopText,
  type Particle,
} from './engineBase';

// ============================================================================
// 1. STEPPING STONES — Hold to wind up, release to leap for bullseye combos!
// ============================================================================
export function createSteppingStonesEngine(): ArcadeEngine {
  interface Stone {
    x: number;
    y: number;
    rx: number;
    phase: number;
  }

  const WATER_Y = 278;
  const STONE_Y = 312;
  const ANCHOR_X = 148;
  const GRAVITY = 1320;

  let t = 0;
  let score = 0;
  let combo = 0;
  let bestCombo = 0;
  let dead = false;
  let reason = 'Splashed into the pond!';
  let shieldTimer = 0;

  let cameraX = 0;
  let targetCameraX = 0;
  let stones: Stone[] = [];
  let currentStoneIdx = 0;

  // Player state
  let px = ANCHOR_X;
  let py = STONE_Y - 12;
  let vx = 0;
  let vy = 0;
  let state: 'STANDING' | 'CHARGING' | 'JUMPING' | 'SPLASHED' = 'STANDING';
  let charge = 0;
  let chargeDir = 1;

  const particles: Particle[] = [];
  const pops: FloatingPopText[] = [];

  const spawnNextStone = () => {
    const prev = stones[stones.length - 1];
    const diff = Math.min(1, score / 28);
    const minDist = 145;
    const maxDist = 335 + diff * 55;
    const dist = minDist + Math.random() * (maxDist - minDist);
    const rx = Math.max(30, 56 - diff * 18 + (Math.random() - 0.5) * 14);
    stones.push({
      x: prev.x + dist,
      y: STONE_Y + (Math.random() - 0.5) * 10,
      rx,
      phase: Math.random() * Math.PI * 2,
    });
  };

  // Seed initial stones
  stones = [{ x: ANCHOR_X, y: STONE_Y, rx: 56, phase: 0 }];
  for (let i = 0; i < 5; i++) spawnNextStone();

  const beginCharge = () => {
    if (dead || state !== 'STANDING') return;
    state = 'CHARGING';
    charge = 0.08;
    chargeDir = 1;
  };

  const releaseJump = () => {
    if (dead || state !== 'CHARGING') return;
    state = 'JUMPING';
    const power = Math.max(0.08, Math.min(1, charge));
    vx = 165 + power * 430;
    vy = -450 - power * 210;
    soundFx.boing(combo);
  };

  return {
    update(dt) {
      t += dt;
      if (shieldTimer > 0) shieldTimer = Math.max(0, shieldTimer - dt);

      // Smooth camera follow
      cameraX += (targetCameraX - cameraX) * Math.min(1, dt * 6.5);

      if (state === 'STANDING') {
        const st = stones[currentStoneIdx];
        const bob = Math.sin(t * 2.8 + st.phase) * 3.2;
        px = st.x;
        py = st.y + bob - 11;
      } else if (state === 'CHARGING') {
        const st = stones[currentStoneIdx];
        const bob = Math.sin(t * 2.8 + st.phase) * 3.2;
        px = st.x;
        py = st.y + bob - 11;
        charge += chargeDir * dt * 0.92;
        if (charge >= 1) {
          charge = 1;
          chargeDir = -1;
        } else if (charge <= 0.12) {
          charge = 0.12;
          chargeDir = 1;
        }
      } else if (state === 'JUMPING') {
        vy += GRAVITY * dt;
        px += vx * dt;
        py += vy * dt;

        // Check landing when descending near stone height
        if (vy > 0 && py >= STONE_Y - 12) {
          let landedIdx = -1;
          for (let i = currentStoneIdx; i < stones.length; i++) {
            const s = stones[i];
            if (Math.abs(px - s.x) <= s.rx + 10) {
              landedIdx = i;
              break;
            }
          }

          if (landedIdx > currentStoneIdx) {
            const s = stones[landedIdx];
            const distFromCenter = Math.abs(px - s.x);
            const isBullseye = distFromCenter <= Math.max(12, s.rx * 0.34);
            const stonesSkipped = landedIdx - currentStoneIdx;

            currentStoneIdx = landedIdx;
            px = s.x;
            py = s.y - 11;
            vx = 0;
            vy = 0;
            state = 'STANDING';
            targetCameraX = s.x - ANCHOR_X;

            if (isBullseye) {
              combo += 1;
              bestCombo = Math.max(bestCombo, combo);
              const pts = 1 + Math.min(3, combo) + (stonesSkipped > 1 ? 1 : 0);
              score += pts;
              soundFx.perfect(combo);
              spawnBurst(particles, px - cameraX, py - 12, '#D97706', 14, 190, 'star');
              pops.push({
                x: px - cameraX,
                y: py - 58,
                text: combo > 1 ? `Bullseye ×${combo}! +${pts}` : `Bullseye! +${pts}`,
                color: '#D97706',
                life: 1.0,
                maxLife: 1.0,
              });
            } else {
              combo = 0;
              const pts = stonesSkipped;
              score += pts;
              soundFx.hop();
              spawnBurst(particles, px - cameraX, py, '#0D9488', 8, 120, 'dot');
              pops.push({
                x: px - cameraX,
                y: py - 54,
                text: stonesSkipped > 1 ? `Double Leap! +${pts}` : '+1',
                color: '#0D9488',
                life: 0.75,
                maxLife: 0.75,
              });
            }

            while (stones.length - currentStoneIdx < 6) {
              spawnNextStone();
            }
          } else if (landedIdx === currentStoneIdx) {
            // Tiny hop landed back on same stone
            const s = stones[currentStoneIdx];
            px = s.x;
            py = s.y - 11;
            vx = 0;
            vy = 0;
            state = 'STANDING';
            soundFx.tap();
          } else if (py >= WATER_Y + 26) {
            // Splash into the pond!
            state = 'SPLASHED';
            dead = true;
            reason =
              px < (stones[currentStoneIdx + 1]?.x ?? px + 100)
                ? 'Just a bit short — hold slightly longer!'
                : 'Overshot the stone — release a little sooner!';
            soundFx.splash();
            spawnBurst(particles, px - cameraX, WATER_Y + 12, '#0284C7', 16, 210, 'dot');
          }
        }
      }
    },

    render(ctx) {
      drawNotebookPaper(ctx, cameraX * 0.45, 0);

      // Gentle clouds sketched in sky
      ctx.save();
      ctx.strokeStyle = '#CBD5E1';
      ctx.lineWidth = 2;
      for (let i = 0; i < 4; i++) {
        const cx = ((i * 250 - cameraX * 0.18) % (CANVAS_W + 160) + CANVAS_W + 160) % (CANVAS_W + 160) - 80;
        const cy = 58 + (i % 2) * 34;
        ctx.beginPath();
        ctx.arc(cx, cy, 18, Math.PI, Math.PI * 2);
        ctx.arc(cx + 22, cy - 4, 22, Math.PI, Math.PI * 2);
        ctx.arc(cx + 44, cy, 16, Math.PI, Math.PI * 2);
        ctx.stroke();
      }
      ctx.restore();

      // Pond water band
      ctx.fillStyle = '#E0F2FE';
      ctx.fillRect(0, WATER_Y, CANVAS_W, CANVAS_H - WATER_Y);
      ctx.strokeStyle = '#38BDF8';
      ctx.lineWidth = 2.2;
      ctx.beginPath();
      ctx.moveTo(0, WATER_Y);
      ctx.lineTo(CANVAS_W, WATER_Y);
      ctx.stroke();

      // Animated sketched water ripples
      ctx.strokeStyle = '#7DD3FC';
      ctx.lineWidth = 1.8;
      for (let wy = WATER_Y + 26; wy < CANVAS_H - 12; wy += 36) {
        ctx.beginPath();
        const drift = (t * 28 + wy * 0.7 + cameraX * 0.5) % 64;
        for (let wx = -64; wx < CANVAS_W + 64; wx += 64) {
          ctx.moveTo(wx - drift, wy);
          ctx.quadraticCurveTo(wx + 16 - drift, wy - 5, wx + 32 - drift, wy);
        }
        ctx.stroke();
      }

      // Draw stepping stones
      stones.forEach((s, idx) => {
        const sx = s.x - cameraX;
        if (sx < -100 || sx > CANVAS_W + 100) return;
        const bob = Math.sin(t * 2.8 + s.phase) * 3.2;
        const sy = s.y + bob;

        // Water shadow ring
        ctx.strokeStyle = '#93C5FD';
        ctx.lineWidth = 1.6;
        ctx.beginPath();
        ctx.ellipse(sx, sy + 7, s.rx + 6, 17, 0, 0, Math.PI * 2);
        ctx.stroke();

        // Main pebble stone
        ctx.fillStyle = idx === currentStoneIdx ? '#F8FAFC' : '#FFFFFF';
        ctx.strokeStyle = '#1E293B';
        ctx.lineWidth = 2.8;
        ctx.beginPath();
        ctx.ellipse(sx, sy, s.rx, 17, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();

        // Bullseye target ring on upcoming stones
        if (idx > currentStoneIdx) {
          ctx.fillStyle = '#FEF3C7';
          ctx.strokeStyle = '#D97706';
          ctx.lineWidth = 1.8;
          ctx.beginPath();
          ctx.ellipse(sx, sy, Math.max(11, s.rx * 0.34), 6.5, 0, 0, Math.PI * 2);
          ctx.fill();
          ctx.stroke();
        }
      });

      // Charging arc preview (first ~48% of jump so player learns timing naturally)
      if (state === 'CHARGING') {
        const power = Math.max(0.08, Math.min(1, charge));
        const pvx = 165 + power * 430;
        const pvy = -450 - power * 210;
        ctx.save();
        ctx.fillStyle = '#0D9488';
        for (let step = 1; step <= 8; step++) {
          const st = step * 0.048;
          const ax = px - cameraX + pvx * st;
          const ay = py - 24 + pvy * st + 0.5 * GRAVITY * st * st;
          ctx.globalAlpha = 1 - step * 0.095;
          ctx.beginPath();
          ctx.arc(ax, ay, 3.6 - step * 0.25, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.restore();

        // Compact power meter beside feet
        const barX = px - cameraX - 30;
        const barY = py + 22;
        ctx.fillStyle = '#FFFFFF';
        ctx.strokeStyle = '#1E293B';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.roundRect(barX, barY, 60, 9, 5);
        ctx.fill();
        ctx.fillStyle = power > 0.85 ? '#D97706' : '#0D9488';
        ctx.beginPath();
        ctx.roundRect(barX + 2, barY + 2, 56 * power, 5, 3);
        ctx.fill();
        ctx.stroke();
      }

      // Draw stick figure
      const screenX = px - cameraX;
      drawStickFigure(
        ctx,
        screenX,
        state === 'SPLASHED' ? WATER_Y + 22 : py,
        t,
        state === 'CHARGING'
          ? 'crouch'
          : state === 'JUMPING'
            ? 'jump'
            : state === 'SPLASHED'
              ? 'oops'
              : 'idle',
        { crouchAmount: charge, shield: shieldTimer > 0 },
      );

      updateAndDrawParticles(ctx, particles, 1 / 60);
      updateAndDrawPopTexts(ctx, pops, 1 / 60);
    },

    onPointerDown() {
      beginCharge();
    },
    onPointerMove() {},
    onPointerUp() {
      releaseJump();
    },
    onKeyDown(code) {
      if (code === 'Space' || code === 'ArrowUp' || code === 'KeyW') {
        beginCharge();
      }
    },
    onKeyUp(code) {
      if (code === 'Space' || code === 'ArrowUp' || code === 'KeyW') {
        releaseJump();
      }
    },
    getHud() {
      return {
        score,
        combo,
        bestCombo,
        statusLabel: state === 'CHARGING' ? `Charge ${Math.round(charge * 100)}%` : 'Hold & release',
      };
    },
    isDead() {
      return dead;
    },
    deathReason() {
      return reason;
    },
    revive() {
      const safe = stones[currentStoneIdx];
      dead = false;
      state = 'STANDING';
      px = safe.x;
      py = safe.y - 11;
      vx = 0;
      vy = 0;
      charge = 0;
      shieldTimer = 1.6;
      soundFx.fanfare();
      spawnBurst(particles, px - cameraX, py - 24, '#0D9488', 14, 170, 'star');
    },
  };
}

// ============================================================================
// 2. HOP ACROSS — Dodge cars & ride pond logs ahead of the Giant Pink Eraser!
// ============================================================================
export function createHopAcrossEngine(): ArcadeEngine {
  type RowKind = 'grass' | 'road' | 'river';
  interface Mover {
    x: number;
    w: number;
    color: string;
  }
  interface LaneRow {
    index: number;
    kind: RowKind;
    speed: number; // px/sec, signed
    movers: Mover[];
    flowers: number[];
  }

  const ROW_H = 52;
  const COLS = 9;
  const COL_W = 74;
  const BOARD_LEFT = (CANVAS_W - COLS * COL_W) / 2;

  let t = 0;
  let score = 0;
  let combo = 0;
  let bestCombo = 0;
  let dead = false;
  let reason = 'Caught by the giant pink eraser!';
  let shieldTimer = 0;

  let playerRow = 1;
  let playerX = BOARD_LEFT + 4 * COL_W + COL_W / 2;
  let hopAnim = 0; // 0..1
  let hopFromX = playerX;
  let hopFromRow = playerRow;
  let hopToX = playerX;
  let hopToRow = playerRow;
  let facing: 1 | -1 = 1;

  // Camera tracks row in world coords (higher row = further up screen)
  let cameraRow = 1;
  let eraserRow = -2.2;

  // Pointer swipe tracking
  let pointerStart: { x: number; y: number } | null = null;

  const rows = new Map<number, LaneRow>();
  const particles: Particle[] = [];
  const pops: FloatingPopText[] = [];

  const ensureRow = (idx: number): LaneRow => {
    const existing = rows.get(idx);
    if (existing) return existing;

    let kind: RowKind = 'grass';
    if (idx >= 3) {
      const prevKind = rows.get(idx - 1)?.kind ?? 'grass';
      const r = Math.random();
      if (idx % 6 === 0) {
        kind = 'grass';
      } else if (prevKind === 'river' && r < 0.45) {
        kind = 'river';
      } else if (r < 0.48) {
        kind = 'road';
      } else if (r < 0.82) {
        kind = 'river';
      } else {
        kind = 'grass';
      }
    }

    const diff = Math.min(1, idx / 45);
    const dir = idx % 2 === 0 ? 1 : -1;
    let speed = 0;
    const movers: Mover[] = [];
    const flowers: number[] = [];

    if (kind === 'grass') {
      for (let i = 0; i < 3; i++) {
        flowers.push(BOARD_LEFT + 30 + Math.random() * (COLS * COL_W - 60));
      }
    } else if (kind === 'road') {
      speed = dir * (78 + diff * 85 + Math.random() * 45);
      const count = 2 + (Math.random() < 0.45 ? 1 : 0);
      const spacing = (CANVAS_W + 180) / count;
      const palette = ['#CCFBF1', '#FEF3C7', '#E0F2FE', '#FCE7F3'];
      for (let i = 0; i < count; i++) {
        movers.push({
          x: i * spacing + Math.random() * 55,
          w: Math.random() < 0.35 ? 88 : 64,
          color: palette[(idx + i) % palette.length],
        });
      }
    } else {
      // River with wide, friendly drifting logs
      speed = dir * (58 + diff * 52 + Math.random() * 32);
      const count = 3;
      const spacing = (CANVAS_W + 220) / count;
      for (let i = 0; i < count; i++) {
        movers.push({
          x: i * spacing + Math.random() * 35,
          w: 118 + Math.random() * 34,
          color: '#FDE68A',
        });
      }
    }

    const lane: LaneRow = { index: idx, kind, speed, movers, flowers };
    rows.set(idx, lane);
    return lane;
  };

  for (let r = -2; r <= 16; r++) ensureRow(r);

  const rowToScreenY = (rowIdx: number) => CANVAS_H - 115 - (rowIdx - cameraRow) * ROW_H;

  const tryHop = (dCol: number, dRow: number) => {
    if (dead) return;
    const nextRow = Math.max(Math.ceil(eraserRow + 0.5), hopToRow + dRow);
    const minX = BOARD_LEFT + COL_W * 0.5;
    const maxX = BOARD_LEFT + (COLS - 0.5) * COL_W;
    const nextX = Math.max(minX, Math.min(maxX, hopToX + dCol * COL_W));

    if (dCol < 0) facing = -1;
    if (dCol > 0) facing = 1;

    hopFromX = playerX;
    hopFromRow = playerRow;
    hopToX = nextX;
    hopToRow = nextRow;
    hopAnim = 0.01;
    soundFx.hop();

    if (nextRow > score) {
      const gained = nextRow - score;
      score = nextRow;
      combo += gained;
      bestCombo = Math.max(bestCombo, combo);
      if (score % 10 === 0) {
        soundFx.perfect(3);
        pops.push({
          x: nextX,
          y: rowToScreenY(nextRow) - 42,
          text: `${score} rows!`,
          color: '#0D9488',
          life: 0.9,
          maxLife: 0.9,
        });
      }
    }

    for (let r = nextRow; r <= nextRow + 12; r++) ensureRow(r);
  };

  return {
    update(dt) {
      t += dt;
      if (shieldTimer > 0) shieldTimer = Math.max(0, shieldTimer - dt);

      // Update movers in nearby rows
      for (const lane of rows.values()) {
        if (lane.index < cameraRow - 5 || lane.index > cameraRow + 12) continue;
        if (lane.speed === 0) continue;
        for (const m of lane.movers) {
          m.x += lane.speed * dt;
          if (lane.speed > 0 && m.x > CANVAS_W + 80) m.x = -m.w - 60;
          if (lane.speed < 0 && m.x + m.w < -80) m.x = CANVAS_W + 60;
        }
      }

      // Hop interpolation
      if (hopAnim > 0) {
        hopAnim = Math.min(1, hopAnim + dt * 9.5);
        playerX = hopFromX + (hopToX - hopFromX) * hopAnim;
        playerRow = hopFromRow + (hopToRow - hopFromRow) * hopAnim;
        if (hopAnim >= 1) {
          hopAnim = 0;
          playerX = hopToX;
          playerRow = hopToRow;
        }
      }

      // Smooth camera upward
      const desiredCam = Math.max(cameraRow, playerRow - 1.5);
      cameraRow += (desiredCam - cameraRow) * Math.min(1, dt * 6);

      // Giant pink eraser sweeps upward relentlessly!
      const eraserSpeed = 0.56 + Math.min(0.65, score * 0.012);
      const minEraserLag = cameraRow - 3.6;
      eraserRow = Math.max(minEraserLag, eraserRow + eraserSpeed * dt);

      // Shed occasional pink eraser crumbs
      if (Math.random() < dt * 14) {
        particles.push({
          x: 40 + Math.random() * (CANVAS_W - 80),
          y: rowToScreenY(eraserRow),
          vx: (Math.random() - 0.5) * 45,
          vy: 25 + Math.random() * 40,
          r: 3 + Math.random() * 2,
          color: '#FB7185',
          life: 0.55,
          maxLife: 0.55,
          kind: 'crumb',
        });
      }

      if (dead) return;

      // Collisions on landed row
      const curRowIdx = Math.round(playerRow);
      const lane = ensureRow(curRowIdx);
      const airborne = hopAnim > 0.15 && hopAnim < 0.85;

      if (!airborne) {
        if (lane.kind === 'river') {
          let onLog = false;
          for (const log of lane.movers) {
            if (playerX >= log.x - 10 && playerX <= log.x + log.w + 10) {
              onLog = true;
              // Ride the drifting log!
              playerX += lane.speed * dt;
              hopToX = playerX;
              break;
            }
          }
          if (!onLog && shieldTimer <= 0) {
            dead = true;
            reason = 'Splashed into the stream — hop onto a drifting log!';
            soundFx.splash();
            spawnBurst(particles, playerX, rowToScreenY(playerRow), '#0284C7', 16, 190, 'dot');
            return;
          }
          if ((playerX < 18 || playerX > CANVAS_W - 18) && shieldTimer <= 0) {
            dead = true;
            reason = 'Drifted right off the edge of the notebook page!';
            soundFx.splash();
            return;
          }
        } else if (lane.kind === 'road' && shieldTimer <= 0) {
          for (const car of lane.movers) {
            if (playerX > car.x - 10 && playerX < car.x + car.w + 10) {
              dead = true;
              reason = 'Bumped by a doodle car — wait for a clear gap!';
              soundFx.splash();
              spawnBurst(particles, playerX, rowToScreenY(playerRow), '#E11D48', 14, 200, 'star');
              return;
            }
          }
        }
      }

      if (playerRow <= eraserRow + 0.12 && shieldTimer <= 0) {
        dead = true;
        reason = 'Rubbed out by the Giant Pink Eraser — keep hopping!';
        soundFx.erase();
        spawnBurst(particles, playerX, rowToScreenY(playerRow), '#FB7185', 16, 180, 'crumb');
      }
    },

    render(ctx) {
      drawNotebookPaper(ctx, 0, -cameraRow * ROW_H);

      const minVis = Math.floor(cameraRow - 4);
      const maxVis = Math.ceil(cameraRow + 10);

      for (let r = minVis; r <= maxVis; r++) {
        const lane = ensureRow(r);
        const yCenter = rowToScreenY(r);
        const yTop = yCenter - ROW_H / 2;

        if (lane.kind === 'grass') {
          ctx.fillStyle = r % 2 === 0 ? '#ECFDF5' : '#F0FDF4';
          ctx.fillRect(0, yTop, CANVAS_W, ROW_H);
          ctx.strokeStyle = '#D1FAE5';
          ctx.lineWidth = 1;
          ctx.beginPath();
          ctx.moveTo(0, yTop);
          ctx.lineTo(CANVAS_W, yTop);
          ctx.stroke();

          // Tiny sketchy clover tufts
          ctx.strokeStyle = '#0D9488';
          ctx.lineWidth = 1.6;
          for (const fx of lane.flowers) {
            ctx.beginPath();
            ctx.moveTo(fx, yCenter + 12);
            ctx.lineTo(fx - 4, yCenter + 4);
            ctx.moveTo(fx, yCenter + 12);
            ctx.lineTo(fx + 4, yCenter + 5);
            ctx.stroke();
          }
        } else if (lane.kind === 'road') {
          ctx.fillStyle = '#F1F5F9';
          ctx.fillRect(0, yTop, CANVAS_W, ROW_H);
          ctx.strokeStyle = '#CBD5E1';
          ctx.lineWidth = 1.8;
          ctx.setLineDash([12, 12]);
          ctx.beginPath();
          ctx.moveTo(0, yCenter);
          ctx.lineTo(CANVAS_W, yCenter);
          ctx.stroke();
          ctx.setLineDash([]);

          // Sketchbook doodle cars
          for (const car of lane.movers) {
            ctx.save();
            ctx.fillStyle = car.color;
            ctx.strokeStyle = '#1E293B';
            ctx.lineWidth = 2.4;
            ctx.beginPath();
            ctx.roundRect(car.x, yTop + 10, car.w, ROW_H - 20, 8);
            ctx.fill();
            ctx.stroke();
            // Windshield
            const frontX = lane.speed > 0 ? car.x + car.w - 18 : car.x + 6;
            ctx.fillStyle = '#FFFFFF';
            ctx.fillRect(frontX, yTop + 15, 12, ROW_H - 30);
            ctx.strokeRect(frontX, yTop + 15, 12, ROW_H - 30);
            ctx.restore();
          }
        } else {
          // Pond river
          ctx.fillStyle = '#E0F2FE';
          ctx.fillRect(0, yTop, CANVAS_W, ROW_H);
          ctx.strokeStyle = '#7DD3FC';
          ctx.lineWidth = 1.5;
          const waveShift = (t * 24) % 48;
          ctx.beginPath();
          for (let wx = -48; wx < CANVAS_W + 48; wx += 48) {
            ctx.moveTo(wx + waveShift, yCenter);
            ctx.quadraticCurveTo(wx + 12 + waveShift, yCenter - 4, wx + 24 + waveShift, yCenter);
          }
          ctx.stroke();

          // Drifting wooden logs
          for (const log of lane.movers) {
            ctx.fillStyle = log.color;
            ctx.strokeStyle = '#1E293B';
            ctx.lineWidth = 2.4;
            ctx.beginPath();
            ctx.roundRect(log.x, yTop + 9, log.w, ROW_H - 18, 12);
            ctx.fill();
            ctx.stroke();
            // Wood grain line
            ctx.strokeStyle = '#D97706';
            ctx.lineWidth = 1.5;
            ctx.beginPath();
            ctx.moveTo(log.x + 14, yCenter);
            ctx.lineTo(log.x + log.w - 14, yCenter);
            ctx.stroke();
          }
        }
      }

      // Draw stick figure with crisp jump arc
      const arcLift = hopAnim > 0 ? Math.sin(hopAnim * Math.PI) * 24 : 0;
      const py = rowToScreenY(playerRow) + 12 - arcLift;
      drawStickFigure(ctx, playerX, py, t, dead ? 'oops' : hopAnim > 0 ? 'jump' : 'idle', {
        facing,
        scale: 0.82,
        shield: shieldTimer > 0,
      });

      // Giant Pink Eraser sweeping from the bottom & rubbing out the page behind it!
      const eraserY = rowToScreenY(eraserRow);
      if (eraserY < CANVAS_H + 60) {
        // Blank erased paper behind eraser
        ctx.fillStyle = '#FFFFFF';
        ctx.fillRect(0, eraserY + 26, CANVAS_W, CANVAS_H - eraserY + 80);

        // Pink rubber eraser body
        ctx.save();
        ctx.fillStyle = '#FDA4AF';
        ctx.strokeStyle = '#E11D48';
        ctx.lineWidth = 2.8;
        ctx.beginPath();
        ctx.roundRect(18, eraserY - 6, CANVAS_W - 36, 46, 12);
        ctx.fill();
        ctx.stroke();

        // White cardboard sleeve on left side of eraser
        ctx.fillStyle = '#FFFFFF';
        ctx.beginPath();
        ctx.roundRect(18, eraserY - 6, 165, 46, [12, 0, 0, 12]);
        ctx.fill();
        ctx.stroke();

        ctx.fillStyle = '#9F1239';
        ctx.font = '700 13px "Plus Jakarta Sans", sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText('GIANT PINK ERASER — KEEP HOPPING!', CANVAS_W / 2 + 62, eraserY + 22);
        ctx.restore();
      }

      updateAndDrawParticles(ctx, particles, 1 / 60, 260);
      updateAndDrawPopTexts(ctx, pops, 1 / 60);
    },

    onPointerDown(x, y) {
      pointerStart = { x, y };
    },
    onPointerMove(x, y) {
      if (!pointerStart) return;
      const dx = x - pointerStart.x;
      const dy = y - pointerStart.y;
      if (Math.hypot(dx, dy) > 36) {
        if (Math.abs(dx) > Math.abs(dy)) {
          tryHop(dx > 0 ? 1 : -1, 0);
        } else {
          tryHop(0, dy < 0 ? 1 : -1);
        }
        pointerStart = null;
      }
    },
    onPointerUp() {
      if (!pointerStart) return;
      const { x } = pointerStart;
      pointerStart = null;
      if (x < playerX - 110) {
        tryHop(-1, 0);
      } else if (x > playerX + 110) {
        tryHop(1, 0);
      } else {
        tryHop(0, 1);
      }
    },
    onKeyDown(code) {
      if (code === 'Space' || code === 'ArrowUp' || code === 'KeyW') {
        tryHop(0, 1);
      } else if (code === 'ArrowLeft' || code === 'KeyA') {
        tryHop(-1, 0);
      } else if (code === 'ArrowRight' || code === 'KeyD') {
        tryHop(1, 0);
      } else if (code === 'ArrowDown' || code === 'KeyS') {
        tryHop(0, -1);
      }
    },
    onKeyUp() {},
    getHud() {
      const lead = Math.max(0, Math.round((playerRow - eraserRow) * 10) / 10);
      return {
        score,
        combo,
        bestCombo,
        statusLabel: lead < 1.3 ? 'Eraser close!' : `Lead ${lead.toFixed(1)} rows`,
      };
    },
    isDead() {
      return dead;
    },
    deathReason() {
      return reason;
    },
    revive() {
      dead = false;
      const safeRow = Math.max(1, Math.round(playerRow));
      // Turn current row into a calm safe bridge
      rows.set(safeRow, {
        index: safeRow,
        kind: 'grass',
        speed: 0,
        movers: [],
        flowers: [180, 400, 610],
      });
      playerRow = safeRow;
      hopToRow = safeRow;
      playerX = Math.max(BOARD_LEFT + COL_W, Math.min(CANVAS_W - BOARD_LEFT - COL_W, playerX));
      hopToX = playerX;
      hopAnim = 0;
      eraserRow = safeRow - 3.6;
      shieldTimer = 2.0;
      soundFx.fanfare();
      spawnBurst(particles, playerX, rowToScreenY(playerRow), '#0D9488', 16, 180, 'star');
    },
  };
}

// ============================================================================
// 3. KEEP ROLLING — Roll up doodles to grow huge while outrunning the avalanche!
// ============================================================================
export function createKeepRollingEngine(): ArcadeEngine {
  type PropKind = 'daisy' | 'clip' | 'pencil' | 'mug' | 'duck' | 'bike' | 'bus';
  interface SlopeItem {
    x: number;
    y: number;
    r: number;
    tier: number;
    kind: PropKind;
    color: string;
    collected?: boolean;
  }
  interface StuckDoodle {
    angle: number;
    distRatio: number;
    color: string;
    r: number;
  }

  let t = 0;
  let score = 0;
  let combo = 0;
  let bestCombo = 0;
  let dead = false;
  let reason = 'Swallowed by the doodle avalanche!';
  let shieldTimer = 0;

  let ballX = CANVAS_W / 2;
  let ballY = 278;
  let ballR = 20;
  let visualR = 20;
  let rollAngle = 0;
  let avalancheY = 48;
  let scrollY = 0;
  let speedBoost = 0;
  let spawnTimer = 0;

  let pointerActive = false;
  let pointerTargetX = CANVAS_W / 2;
  let leftHeld = false;
  let rightHeld = false;

  const items: SlopeItem[] = [];
  const stuck: StuckDoodle[] = [];
  const particles: Particle[] = [];
  const pops: FloatingPopText[] = [];

  const PROP_TABLE: { kind: PropKind; r: number; tier: number; color: string }[] = [
    { kind: 'daisy', r: 11, tier: 1, color: '#FEF08A' },
    { kind: 'clip', r: 12, tier: 1, color: '#94A3B8' },
    { kind: 'pencil', r: 16, tier: 2, color: '#FDE68A' },
    { kind: 'mug', r: 19, tier: 2, color: '#CCFBF1' },
    { kind: 'duck', r: 23, tier: 3, color: '#FCD34D' },
    { kind: 'bike', r: 30, tier: 4, color: '#BAE6FD' },
    { kind: 'bus', r: 38, tier: 5, color: '#FDA4AF' },
  ];

  const spawnItem = (yPos = CANVAS_H + 40) => {
    // Always spawn mostly scoopable items + occasional larger hazard to dodge!
    const wantBigHazard = Math.random() < 0.24;
    const pool = PROP_TABLE.filter((p) =>
      wantBigHazard ? p.r > ballR * 1.12 : p.r <= ballR * 1.05,
    );
    const chosen =
      pool.length > 0
        ? pool[Math.floor(Math.random() * pool.length)]
        : PROP_TABLE[0];

    items.push({
      x: 68 + Math.random() * (CANVAS_W - 136),
      y: yPos,
      r: chosen.r,
      tier: chosen.tier,
      kind: chosen.kind,
      color: chosen.color,
    });
  };

  for (let i = 0; i < 6; i++) {
    spawnItem(360 + i * 70);
  }

  return {
    update(dt) {
      t += dt;
      if (shieldTimer > 0) shieldTimer = Math.max(0, shieldTimer - dt);
      if (speedBoost > 0) speedBoost = Math.max(0, speedBoost - dt);

      const baseSpeed = 165 + Math.min(130, score * 1.8) + speedBoost * 85;
      scrollY += baseSpeed * dt;
      rollAngle += (baseSpeed / Math.max(16, visualR)) * dt;
      visualR += (Math.min(46, ballR) - visualR) * Math.min(1, dt * 7);

      // Steering (drag/pointer or keyboard)
      const steerSpeed = 380;
      if (leftHeld && !rightHeld) {
        ballX -= steerSpeed * dt;
      } else if (rightHeld && !leftHeld) {
        ballX += steerSpeed * dt;
      } else if (pointerActive) {
        const dx = pointerTargetX - ballX;
        ballX += Math.max(-steerSpeed * dt * 1.35, Math.min(steerSpeed * dt * 1.35, dx * 9 * dt));
      }
      ballX = Math.max(46, Math.min(CANVAS_W - 46, ballX));

      // Avalanche creeps steadily from top unless you keep scooping!
      const creep = 17 + Math.min(20, score * 0.25) - (speedBoost > 0 ? 38 : 0);
      avalancheY = Math.max(24, avalancheY + creep * dt);

      // Spawn new slope items
      spawnTimer -= dt;
      if (spawnTimer <= 0) {
        spawnItem();
        spawnTimer = Math.max(0.32, 0.62 - Math.min(0.24, score * 0.004));
      }

      if (dead) return;

      // Move & collide items
      for (let i = items.length - 1; i >= 0; i--) {
        const it = items[i];
        it.y -= baseSpeed * dt;
        if (it.y < -60) {
          items.splice(i, 1);
          continue;
        }

        const dx = it.x - ballX;
        const dy = it.y - ballY;
        const dist = Math.hypot(dx, dy);
        if (dist < visualR + it.r - 4) {
          const canRollUp = ballR >= it.r * 0.92;
          if (canRollUp) {
            items.splice(i, 1);
            score += it.tier;
            combo += 1;
            bestCombo = Math.max(bestCombo, combo);
            ballR = Math.min(48, ballR + 0.85 + it.tier * 0.35);
            speedBoost = Math.min(0.95, speedBoost + 0.32);
            avalancheY = Math.max(24, avalancheY - 9);
            soundFx.pop(combo);

            if (stuck.length < 14) {
              stuck.push({
                angle: Math.atan2(dy, dx) - rollAngle,
                distRatio: 0.72 + Math.random() * 0.22,
                color: it.color,
                r: Math.min(9, it.r * 0.38),
              });
            }
            spawnBurst(particles, it.x, it.y, '#0D9488', 7, 140, 'dot');
            if (it.tier >= 3) {
              pops.push({
                x: ballX,
                y: ballY - visualR - 18,
                text: `Rolled up! +${it.tier}`,
                color: '#0D9488',
                life: 0.75,
                maxLife: 0.75,
              });
            }
          } else if (shieldTimer <= 0) {
            // Bonked a bigger obstacle! Avalanche surges closer
            items.splice(i, 1);
            combo = 0;
            avalancheY += 42;
            speedBoost = 0;
            soundFx.splash();
            spawnBurst(particles, it.x, it.y, '#E11D48', 12, 180, 'star');
            pops.push({
              x: ballX,
              y: ballY - visualR - 16,
              text: 'Too big! Dodge!',
              color: '#E11D48',
              life: 0.8,
              maxLife: 0.8,
            });
          }
        }
      }

      if (avalancheY + 22 >= ballY - visualR && shieldTimer <= 0) {
        dead = true;
        reason = 'Caught by the doodle avalanche — roll up smaller items to boost ahead!';
        soundFx.splash();
        spawnBurst(particles, ballX, ballY, '#94A3B8', 18, 220, 'dot');
      }
    },

    render(ctx) {
      drawNotebookPaper(ctx, 0, scrollY);

      // Speed wind lines on slope
      ctx.strokeStyle = '#E2E8F0';
      ctx.lineWidth = 1.6;
      for (let i = 0; i < 8; i++) {
        const lx = 55 + i * 95;
        const ly = ((i * 80 - scrollY * 1.15) % CANVAS_H + CANVAS_H) % CANVAS_H;
        ctx.beginPath();
        ctx.moveTo(lx, ly);
        ctx.lineTo(lx, ly + 28);
        ctx.stroke();
      }

      // Draw slope items
      for (const it of items) {
        const tooBig = it.r > ballR * 1.08;
        ctx.save();
        ctx.translate(it.x, it.y);

        if (tooBig) {
          ctx.strokeStyle = '#FDA4AF';
          ctx.lineWidth = 2;
          ctx.setLineDash([4, 4]);
          ctx.beginPath();
          ctx.arc(0, 0, it.r + 6, 0, Math.PI * 2);
          ctx.stroke();
          ctx.setLineDash([]);
        }

        ctx.fillStyle = it.color;
        ctx.strokeStyle = '#1E293B';
        ctx.lineWidth = 2.3;

        if (it.kind === 'daisy') {
          ctx.beginPath();
          ctx.arc(0, 0, it.r, 0, Math.PI * 2);
          ctx.fill();
          ctx.stroke();
          ctx.fillStyle = '#D97706';
          ctx.beginPath();
          ctx.arc(0, 0, 4, 0, Math.PI * 2);
          ctx.fill();
        } else if (it.kind === 'pencil') {
          ctx.rotate(-0.4);
          ctx.fillRect(-it.r, -5, it.r * 2, 10);
          ctx.strokeRect(-it.r, -5, it.r * 2, 10);
        } else if (it.kind === 'bus') {
          ctx.beginPath();
          ctx.roundRect(-it.r, -it.r * 0.65, it.r * 2, it.r * 1.3, 8);
          ctx.fill();
          ctx.stroke();
          ctx.fillStyle = '#FFFFFF';
          ctx.fillRect(-it.r + 8, -it.r * 0.4, it.r * 0.7, it.r * 0.42);
          ctx.fillRect(6, -it.r * 0.4, it.r * 0.7, it.r * 0.42);
        } else {
          ctx.beginPath();
          ctx.arc(0, 0, it.r, 0, Math.PI * 2);
          ctx.fill();
          ctx.stroke();
          ctx.fillStyle = '#1E293B';
          ctx.font = '700 10px "JetBrains Mono", monospace';
          ctx.textAlign = 'center';
          ctx.fillText(it.kind.slice(0, 3).toUpperCase(), 0, 4);
        }
        ctx.restore();
      }

      // Stick figure sprinting just behind (above) the rolling ball
      drawStickFigure(ctx, ballX, ballY - visualR + 10, t, dead ? 'oops' : 'run', {
        scale: 0.78,
        shield: shieldTimer > 0,
      });

      // Rolling snowball/pebble with stuck doodles
      ctx.save();
      ctx.translate(ballX, ballY);
      ctx.fillStyle = '#FEF3C7';
      ctx.strokeStyle = '#1E293B';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(0, 0, visualR, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      // Inner rolling spiral
      ctx.rotate(rollAngle);
      ctx.strokeStyle = '#D97706';
      ctx.lineWidth = 2.2;
      ctx.beginPath();
      ctx.arc(0, 0, visualR * 0.52, 0, Math.PI * 1.45);
      ctx.stroke();

      // Rolled-up doodles stuck around ball!
      for (const s of stuck) {
        const sx = Math.cos(s.angle) * visualR * s.distRatio;
        const sy = Math.sin(s.angle) * visualR * s.distRatio;
        ctx.fillStyle = s.color;
        ctx.strokeStyle = '#1E293B';
        ctx.lineWidth = 1.8;
        ctx.beginPath();
        ctx.arc(sx, sy, s.r, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
      }
      ctx.restore();

      // Roaring doodle avalanche chasing from top
      ctx.save();
      ctx.fillStyle = '#E2E8F0';
      ctx.strokeStyle = '#64748B';
      ctx.lineWidth = 2.6;
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.lineTo(CANVAS_W, 0);
      ctx.lineTo(CANVAS_W, avalancheY);
      for (let ax = CANVAS_W; ax >= 0; ax -= 54) {
        const puff = Math.sin(t * 7 + ax * 0.04) * 8;
        ctx.quadraticCurveTo(ax - 27, avalancheY + 26 + puff, ax - 54, avalancheY + puff * 0.4);
      }
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = '#475569';
      ctx.font = '700 12px "Plus Jakarta Sans", sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('DOODLE AVALANCHE', CANVAS_W / 2, Math.max(18, avalancheY - 6));
      ctx.restore();

      updateAndDrawParticles(ctx, particles, 1 / 60, 120);
      updateAndDrawPopTexts(ctx, pops, 1 / 60);
    },

    onPointerDown(x) {
      pointerActive = true;
      pointerTargetX = x;
    },
    onPointerMove(x) {
      pointerTargetX = x;
    },
    onPointerUp() {
      pointerActive = false;
    },
    onKeyDown(code) {
      if (code === 'ArrowLeft' || code === 'KeyA') leftHeld = true;
      if (code === 'ArrowRight' || code === 'KeyD') rightHeld = true;
    },
    onKeyUp(code) {
      if (code === 'ArrowLeft' || code === 'KeyA') leftHeld = false;
      if (code === 'ArrowRight' || code === 'KeyD') rightHeld = false;
    },
    getHud() {
      return {
        score,
        combo,
        bestCombo,
        statusLabel: `Size ${Math.round(ballR)}cm`,
      };
    },
    isDead() {
      return dead;
    },
    deathReason() {
      return reason;
    },
    revive() {
      dead = false;
      avalancheY = 30;
      shieldTimer = 2.2;
      speedBoost = 0.8;
      // Clear big hazards right in front of the ball
      for (let i = items.length - 1; i >= 0; i--) {
        if (Math.abs(items[i].y - ballY) < 130 && items[i].r > ballR) {
          items.splice(i, 1);
        }
      }
      soundFx.fanfare();
      spawnBurst(particles, ballX, ballY, '#0D9488', 16, 180, 'star');
    },
  };
}
