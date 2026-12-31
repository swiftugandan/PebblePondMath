import type { MiniGameId } from '../../types';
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
import {
  createHopAcrossEngine,
  createKeepRollingEngine,
  createSteppingStonesEngine,
} from './gamesPart1';

// ============================================================================
// 4. KEEP IT UP — Dash under the bouncy balloon and keep it off the floor!
// ============================================================================
export function createKeepItUpEngine(): ArcadeEngine {
  interface Balloon {
    x: number;
    y: number;
    vx: number;
    vy: number;
    rx: number;
    ry: number;
    fill: string;
    stroke: string;
    rot: number;
    cooldown: number;
  }

  const FLOOR_Y = 392;
  const WALL_PAD = 36;
  const BALLOON_GRAV = 340;

  let t = 0;
  let score = 0;
  let combo = 0;
  let bestCombo = 0;
  let dead = false;
  let reason = 'The balloon touched the notebook floor!';
  let shieldTimer = 0;
  let secondSpawned = false;

  // Player stick figure
  let px = CANVAS_W / 2;
  let py = FLOOR_Y;
  let pvy = 0;
  let facing: 1 | -1 = 1;
  let bopPoseTimer = 0;

  // Controls
  let pointerX: number | null = null;
  let leftHeld = false;
  let rightHeld = false;

  // Gentle breeze gusts
  let windForce = 0;
  let windTimer = 3.5;

  const balloons: Balloon[] = [
    {
      x: CANVAS_W / 2 + 24,
      y: 120,
      vx: 75,
      vy: -40,
      rx: 26,
      ry: 31,
      fill: '#FEF3C7',
      stroke: '#D97706',
      rot: 0,
      cooldown: 0,
    },
  ];

  const particles: Particle[] = [];
  const pops: FloatingPopText[] = [];

  const jumpBop = () => {
    if (dead) return;
    if (py >= FLOOR_Y - 2) {
      pvy = -440;
      bopPoseTimer = 0.28;
      soundFx.whoosh();
    }
  };

  return {
    update(dt) {
      t += dt;
      if (shieldTimer > 0) shieldTimer = Math.max(0, shieldTimer - dt);
      if (bopPoseTimer > 0) bopPoseTimer = Math.max(0, bopPoseTimer - dt);

      // Periodic playful breeze gusts
      windTimer -= dt;
      if (windTimer <= 0) {
        windForce = (Math.random() - 0.5) * 140;
        windTimer = 3.2 + Math.random() * 2.5;
      }

      // Stick figure horizontal dash
      const moveSpeed = 520;
      let prevX = px;
      if (leftHeld && !rightHeld) {
        px -= moveSpeed * dt;
        pointerX = null;
      } else if (rightHeld && !leftHeld) {
        px += moveSpeed * dt;
        pointerX = null;
      } else if (pointerX !== null) {
        const dx = pointerX - px;
        px += Math.max(-moveSpeed * dt * 1.35, Math.min(moveSpeed * dt * 1.35, dx * 11 * dt));
      }
      px = Math.max(WALL_PAD + 14, Math.min(CANVAS_W - WALL_PAD - 14, px));
      if (px - prevX > 0.6) facing = 1;
      if (px - prevX < -0.6) facing = -1;

      // Vertical jump
      if (py < FLOOR_Y || pvy < 0) {
        pvy += 1280 * dt;
        py += pvy * dt;
        if (py >= FLOOR_Y) {
          py = FLOOR_Y;
          pvy = 0;
        }
      }

      if (dead) return;

      // Spawn cheeky 2nd balloon at score 10!
      if (!secondSpawned && score >= 10) {
        secondSpawned = true;
        balloons.push({
          x: CANVAS_W / 2 + (px < CANVAS_W / 2 ? 140 : -140),
          y: 78,
          vx: (px < CANVAS_W / 2 ? -1 : 1) * 65,
          vy: -30,
          rx: 24,
          ry: 29,
          fill: '#CCFBF1',
          stroke: '#0D9488',
          rot: 0,
          cooldown: 0.4,
        });
        soundFx.perfect(4);
        pops.push({
          x: CANVAS_W / 2,
          y: 110,
          text: '2nd Balloon!',
          color: '#0D9488',
          life: 1.2,
          maxLife: 1.2,
        });
      }

      // Update balloons
      const hitCenterX = px;
      const hitCenterY = py - 44;

      for (const b of balloons) {
        if (b.cooldown > 0) b.cooldown = Math.max(0, b.cooldown - dt);

        b.vx += windForce * dt * 0.45;
        b.vx *= Math.pow(0.86, dt); // soft air drag
        b.vy += BALLOON_GRAV * dt;
        b.vy = Math.min(340, b.vy);
        b.x += b.vx * dt;
        b.y += b.vy * dt;
        b.rot = Math.max(-0.35, Math.min(0.35, b.vx * 0.0022));

        // Walls & ceiling bounce
        if (b.x - b.rx < WALL_PAD) {
          b.x = WALL_PAD + b.rx;
          b.vx = Math.abs(b.vx) * 0.85 + 25;
        } else if (b.x + b.rx > CANVAS_W - WALL_PAD) {
          b.x = CANVAS_W - WALL_PAD - b.rx;
          b.vx = -Math.abs(b.vx) * 0.85 - 25;
        }
        if (b.y - b.ry < 22) {
          b.y = 22 + b.ry;
          b.vy = Math.abs(b.vy) * 0.55;
        }

        // Bop collision with stick figure hands/head!
        const dx = b.x - hitCenterX;
        const dy = b.y - hitCenterY;
        const reach = py < FLOOR_Y - 4 ? 46 : 36;
        if (b.cooldown <= 0 && b.vy > -80 && Math.hypot(dx, dy) < b.rx + reach) {
          b.cooldown = 0.22;
          const jumpBonus = py < FLOOR_Y - 4 ? 75 : 0;
          b.vy = -(375 + jumpBonus + Math.min(55, score * 1.6));
          b.vx = dx * 5.2 + (Math.random() - 0.5) * 70;
          bopPoseTimer = 0.24;
          score += 1;
          combo += 1;
          bestCombo = Math.max(bestCombo, combo);
          soundFx.boing(combo);
          spawnBurst(particles, b.x, b.y + b.ry * 0.6, b.stroke, 9, 155, 'star');
          if (score % 5 === 0) {
            pops.push({
              x: b.x,
              y: b.y - 34,
              text: `${score} bops!`,
              color: '#D97706',
              life: 0.85,
              maxLife: 0.85,
            });
          }
        }

        // Floor hit check
        if (b.y + b.ry >= FLOOR_Y) {
          if (shieldTimer > 0) {
            // Revive trampoline bounce
            b.y = FLOOR_Y - b.ry - 2;
            b.vy = -420;
            soundFx.boing(1);
          } else {
            dead = true;
            reason = 'Balloon touched the floor — sprint under it to keep bopping!';
            soundFx.splash();
            spawnBurst(particles, b.x, FLOOR_Y - 10, b.stroke, 18, 220, 'dot');
          }
        }
      }
    },

    render(ctx) {
      drawNotebookPaper(ctx);

      // Cozy room margins
      ctx.strokeStyle = '#E2E8F0';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(WALL_PAD, 18);
      ctx.lineTo(WALL_PAD, FLOOR_Y);
      ctx.moveTo(CANVAS_W - WALL_PAD, 18);
      ctx.lineTo(CANVAS_W - WALL_PAD, FLOOR_Y);
      ctx.stroke();

      // Floor line (turns teal trampoline during revive shield!)
      ctx.strokeStyle = shieldTimer > 0 ? '#0D9488' : '#94A3B8';
      ctx.lineWidth = shieldTimer > 0 ? 3.5 : 2.2;
      ctx.setLineDash(shieldTimer > 0 ? [] : [8, 8]);
      ctx.beginPath();
      ctx.moveTo(WALL_PAD, FLOOR_Y);
      ctx.lineTo(CANVAS_W - WALL_PAD, FLOOR_Y);
      ctx.stroke();
      ctx.setLineDash([]);

      // Animated breeze curls
      if (Math.abs(windForce) > 32) {
        const dir = windForce > 0 ? 1 : -1;
        ctx.strokeStyle = '#CBD5E1';
        ctx.lineWidth = 1.8;
        for (let i = 0; i < 3; i++) {
          const wx = ((t * 90 * dir + i * 240) % CANVAS_W + CANVAS_W) % CANVAS_W;
          const wy = 90 + i * 65;
          ctx.beginPath();
          ctx.moveTo(wx, wy);
          ctx.quadraticCurveTo(wx + 22 * dir, wy - 7, wx + 40 * dir, wy);
          ctx.stroke();
        }
      }

      // Draw balloons & floor shadows
      for (const b of balloons) {
        const heightRatio = Math.max(0.25, 1 - (FLOOR_Y - b.y) / 360);
        ctx.fillStyle = 'rgba(30, 41, 59, 0.08)';
        ctx.beginPath();
        ctx.ellipse(b.x, FLOOR_Y + 3, b.rx * heightRatio, 4, 0, 0, Math.PI * 2);
        ctx.fill();

        ctx.save();
        ctx.translate(b.x, b.y);
        ctx.rotate(b.rot);

        // Wavy balloon string
        ctx.strokeStyle = '#94A3B8';
        ctx.lineWidth = 1.8;
        ctx.beginPath();
        ctx.moveTo(0, b.ry);
        ctx.quadraticCurveTo(-5 + Math.sin(t * 5) * 4, b.ry + 16, 2, b.ry + 28);
        ctx.stroke();

        // Balloon body
        ctx.fillStyle = b.fill;
        ctx.strokeStyle = b.stroke;
        ctx.lineWidth = 2.8;
        ctx.beginPath();
        ctx.ellipse(0, 0, b.rx, b.ry, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();

        // Highlight shine
        ctx.strokeStyle = '#FFFFFF';
        ctx.lineWidth = 2.6;
        ctx.beginPath();
        ctx.arc(-6, -8, 9, Math.PI * 1.05, Math.PI * 1.55);
        ctx.stroke();

        // Knot
        ctx.fillStyle = b.stroke;
        ctx.beginPath();
        ctx.moveTo(-4, b.ry + 3);
        ctx.lineTo(4, b.ry + 3);
        ctx.lineTo(0, b.ry - 2);
        ctx.closePath();
        ctx.fill();
        ctx.restore();
      }

      // Draw stick figure
      const isMoving = Math.abs((pointerX ?? px) - px) > 8 || leftHeld || rightHeld;
      drawStickFigure(
        ctx,
        px,
        py,
        t,
        dead ? 'oops' : bopPoseTimer > 0 || py < FLOOR_Y - 2 ? 'bop' : isMoving ? 'run' : 'idle',
        { facing, shield: shieldTimer > 0 },
      );

      updateAndDrawParticles(ctx, particles, 1 / 60, 220);
      updateAndDrawPopTexts(ctx, pops, 1 / 60);
    },

    onPointerDown(x) {
      pointerX = x;
      jumpBop();
    },
    onPointerMove(x) {
      pointerX = x;
    },
    onPointerUp() {},
    onKeyDown(code) {
      if (code === 'ArrowLeft' || code === 'KeyA') leftHeld = true;
      if (code === 'ArrowRight' || code === 'KeyD') rightHeld = true;
      if (code === 'Space' || code === 'ArrowUp' || code === 'KeyW') jumpBop();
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
        statusLabel: balloons.length > 1 ? '2 Balloons!' : 'Keep it floating',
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
      shieldTimer = 2.2;
      balloons.forEach((b, i) => {
        b.y = 140 + i * 24;
        b.vy = -220;
        b.vx = (i === 0 ? 1 : -1) * 55;
      });
      soundFx.fanfare();
      spawnBurst(particles, px, py - 40, '#0D9488', 16, 190, 'star');
    },
  };
}

// ============================================================================
// 5. PAPER GLIDER — Hold to climb, release to glide. Climb too long & you stall!
// ============================================================================
export function createPaperGliderEngine(): ArcadeEngine {
  interface Obstacle {
    x: number;
    topH: number; // Hanging lamp depth from ceiling
    botH: number; // Book stack height from floor
    passed: boolean;
    ringY: number | null;
    ringCollected: boolean;
  }

  const PLANE_X = 165;
  const CEIL_Y = 22;
  const FLOOR_Y = 406;

  let t = 0;
  let score = 0;
  let combo = 0;
  let bestCombo = 0;
  let dead = false;
  let reason = 'Crumpled the paper plane!';
  let shieldTimer = 0;

  let planeY = 205;
  let planeVy = 0;
  let lift = 1.0; // 0..1 airspeed / lift gauge
  let stallTimer = 0;
  let climbing = false;
  let scrollX = 0;
  let spawnDist = 0;

  const trail: { x: number; y: number }[] = [];
  const obstacles: Obstacle[] = [];
  const particles: Particle[] = [];
  const pops: FloatingPopText[] = [];

  const spawnObstacle = (xPos: number) => {
    const gap = Math.max(134, 174 - Math.min(36, score * 0.9));
    const minTop = 44;
    const maxTop = FLOOR_Y - CEIL_Y - gap - 54;
    const topH = minTop + Math.random() * Math.max(40, maxTop - minTop);
    const botH = FLOOR_Y - CEIL_Y - topH - gap;
    const hasRing = Math.random() < 0.72;
    obstacles.push({
      x: xPos,
      topH,
      botH,
      passed: false,
      ringY: hasRing ? CEIL_Y + topH + gap * (0.32 + Math.random() * 0.36) : null,
      ringCollected: false,
    });
  };

  spawnObstacle(520);
  spawnObstacle(840);

  return {
    update(dt) {
      t += dt;
      if (shieldTimer > 0) shieldTimer = Math.max(0, shieldTimer - dt);

      const speed = 205 + Math.min(85, score * 1.6);
      scrollX += speed * dt;

      if (stallTimer > 0) {
        stallTimer = Math.max(0, stallTimer - dt);
        planeVy += 520 * dt;
        lift = Math.min(1, lift + dt * 0.52);
      } else if (climbing) {
        lift = Math.max(0, lift - dt * 0.58);
        if (lift <= 0.04) {
          stallTimer = 0.62;
          planeVy = 115;
          soundFx.splash();
          pops.push({
            x: PLANE_X + 18,
            y: planeY - 26,
            text: 'STALL! Release to glide',
            color: '#E11D48',
            life: 0.9,
            maxLife: 0.9,
          });
        } else {
          planeVy += (-480 - planeVy) * Math.min(1, dt * 5.2);
          planeVy = Math.max(-230, planeVy);
        }
      } else {
        // Gentle glide recovers lift quickly
        lift = Math.min(1, lift + dt * 0.72);
        planeVy += (175 - planeVy) * Math.min(1, dt * 4.4);
      }

      if (dead) return;

      planeY += planeVy * dt;
      trail.push({ x: PLANE_X - 20, y: planeY });
      for (const pt of trail) pt.x -= speed * dt;
      while (trail.length > 28) trail.shift();

      // Ceiling & floor bounds
      if ((planeY < CEIL_Y + 12 || planeY > FLOOR_Y - 12) && shieldTimer <= 0) {
        dead = true;
        reason =
          planeY < CEIL_Y + 12
            ? 'Clipped the ceiling — release early to glide!'
            : 'Landed on the floor — hold gently to climb!';
        soundFx.splash();
        spawnBurst(particles, PLANE_X, planeY, '#0F766E', 14, 180, 'dot');
        return;
      }
      planeY = Math.max(CEIL_Y + 14, Math.min(FLOOR_Y - 14, planeY));

      // Spawn & move obstacles
      spawnDist += speed * dt;
      if (spawnDist >= 305) {
        spawnDist = 0;
        spawnObstacle(CANVAS_W + 70);
      }

      for (let i = obstacles.length - 1; i >= 0; i--) {
        const ob = obstacles[i];
        ob.x -= speed * dt;
        if (ob.x < -100) {
          obstacles.splice(i, 1);
          continue;
        }

        // Passing obstacle scores +1
        if (!ob.passed && ob.x + 28 < PLANE_X) {
          ob.passed = true;
          score += 1;
          soundFx.tap();
        }

        // Golden ring pickup!
        if (ob.ringY !== null && !ob.ringCollected) {
          if (Math.abs(ob.x - PLANE_X) < 28 && Math.abs(ob.ringY - planeY) < 34) {
            ob.ringCollected = true;
            score += 3;
            combo += 1;
            bestCombo = Math.max(bestCombo, combo);
            lift = Math.min(1, lift + 0.35);
            soundFx.perfect(combo);
            spawnBurst(particles, ob.x, ob.ringY, '#D97706', 14, 190, 'star');
            pops.push({
              x: ob.x,
              y: ob.ringY - 30,
              text: 'Gold Ring! +3',
              color: '#D97706',
              life: 0.85,
              maxLife: 0.85,
            });
          }
        }

        // Obstacle collision (lamp top or book stack bottom)
        if (shieldTimer <= 0 && Math.abs(ob.x - PLANE_X) < 34) {
          const hitTop = planeY - 9 < CEIL_Y + ob.topH;
          const hitBot = planeY + 9 > FLOOR_Y - ob.botH;
          if (hitTop || hitBot) {
            dead = true;
            reason = hitTop
              ? 'Bumped a hanging lamp!'
              : 'Clipped a stack of books!';
            soundFx.splash();
            spawnBurst(particles, PLANE_X, planeY, '#E11D48', 15, 190, 'star');
            return;
          }
        }
      }
    },

    render(ctx) {
      drawNotebookPaper(ctx, scrollX * 0.5, 0);

      // Subtle ceiling & floor notebook lines
      ctx.strokeStyle = '#94A3B8';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(0, CEIL_Y);
      ctx.lineTo(CANVAS_W, CEIL_Y);
      ctx.moveTo(0, FLOOR_Y);
      ctx.lineTo(CANVAS_W, FLOOR_Y);
      ctx.stroke();

      // Draw obstacles (hanging lamps + stacked books + golden rings)
      for (const ob of obstacles) {
        // Hanging lamp
        ctx.strokeStyle = '#64748B';
        ctx.lineWidth = 2.4;
        ctx.beginPath();
        ctx.moveTo(ob.x, CEIL_Y);
        ctx.lineTo(ob.x, CEIL_Y + ob.topH - 18);
        ctx.stroke();

        ctx.fillStyle = '#FEF3C7';
        ctx.strokeStyle = '#1E293B';
        ctx.lineWidth = 2.4;
        ctx.beginPath();
        ctx.moveTo(ob.x - 28, CEIL_Y + ob.topH);
        ctx.quadraticCurveTo(ob.x, CEIL_Y + ob.topH - 28, ob.x + 28, CEIL_Y + ob.topH);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();

        // Book stack from floor
        const bookH = 22;
        const count = Math.max(1, Math.ceil(ob.botH / bookH));
        const bookColors = ['#FFFFFF', '#CCFBF1', '#FDE68A', '#E0F2FE'];
        for (let b = 0; b < count; b++) {
          const by = FLOOR_Y - (b + 1) * bookH;
          const clampedTop = Math.max(FLOOR_Y - ob.botH, by);
          const bh = Math.min(bookH, by + bookH - clampedTop);
          if (bh <= 2) continue;
          const w = 56 + ((b * 13) % 14);
          ctx.fillStyle = bookColors[b % bookColors.length];
          ctx.strokeStyle = '#1E293B';
          ctx.lineWidth = 2.2;
          ctx.beginPath();
          ctx.roundRect(ob.x - w / 2, clampedTop, w, bh, 3);
          ctx.fill();
          ctx.stroke();
        }

        // Golden ring
        if (ob.ringY !== null && !ob.ringCollected) {
          ctx.strokeStyle = '#D97706';
          ctx.lineWidth = 3.5;
          ctx.beginPath();
          ctx.ellipse(ob.x, ob.ringY, 11, 27, 0, 0, Math.PI * 2);
          ctx.stroke();
        }
      }

      // Dotted paper glide trail
      if (trail.length > 2) {
        ctx.strokeStyle = '#0D9488';
        ctx.lineWidth = 2;
        ctx.setLineDash([5, 6]);
        ctx.beginPath();
        trail.forEach((pt, idx) => {
          if (idx === 0) ctx.moveTo(pt.x, pt.y);
          else ctx.lineTo(pt.x, pt.y);
        });
        ctx.stroke();
        ctx.setLineDash([]);
      }

      // Paper airplane
      ctx.save();
      ctx.translate(PLANE_X, planeY);
      const tilt = Math.max(-0.55, Math.min(0.65, planeVy * 0.0022)) + (stallTimer > 0 ? Math.sin(t * 32) * 0.14 : 0);
      ctx.rotate(tilt);

      if (shieldTimer > 0) {
        ctx.strokeStyle = '#0D9488';
        ctx.lineWidth = 2.2;
        ctx.setLineDash([4, 4]);
        ctx.beginPath();
        ctx.arc(0, 0, 32, 0, Math.PI * 2);
        ctx.stroke();
        ctx.setLineDash([]);
      }

      ctx.fillStyle = '#FFFFFF';
      ctx.strokeStyle = '#1E293B';
      ctx.lineWidth = 2.6;
      ctx.lineJoin = 'round';
      ctx.beginPath();
      ctx.moveTo(-24, -10);
      ctx.lineTo(28, 0);
      ctx.lineTo(-20, 12);
      ctx.lineTo(-11, 0);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      ctx.strokeStyle = '#0D9488';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(-11, 0);
      ctx.lineTo(26, 0);
      ctx.stroke();
      ctx.restore();

      // Compact on-canvas Airspeed / Lift Gauge (top-left, clear of plane)
      ctx.save();
      ctx.fillStyle = '#FFFFFF';
      ctx.strokeStyle = '#1E293B';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.roundRect(18, 34, 124, 24, 8);
      ctx.fill();
      ctx.stroke();

      const lowLift = lift < 0.28 || stallTimer > 0;
      ctx.fillStyle = lowLift ? '#E11D48' : '#0D9488';
      ctx.beginPath();
      ctx.roundRect(22, 38, 116 * lift, 16, 5);
      ctx.fill();

      ctx.fillStyle = lift > 0.45 ? '#FFFFFF' : '#1E293B';
      ctx.font = '700 10px "JetBrains Mono", monospace';
      ctx.textAlign = 'center';
      ctx.fillText(stallTimer > 0 ? 'STALL!' : 'LIFT', 80, 50);
      ctx.restore();

      updateAndDrawParticles(ctx, particles, 1 / 60, 180);
      updateAndDrawPopTexts(ctx, pops, 1 / 60);
    },

    onPointerDown() {
      climbing = true;
      soundFx.whoosh();
    },
    onPointerMove() {},
    onPointerUp() {
      climbing = false;
    },
    onKeyDown(code) {
      if (code === 'Space' || code === 'ArrowUp' || code === 'KeyW') {
        if (!climbing) soundFx.whoosh();
        climbing = true;
      }
    },
    onKeyUp(code) {
      if (code === 'Space' || code === 'ArrowUp' || code === 'KeyW') {
        climbing = false;
      }
    },
    getHud() {
      return {
        score,
        combo,
        bestCombo,
        statusLabel: stallTimer > 0 ? 'Stall!' : `Lift ${Math.round(lift * 100)}%`,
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
      planeY = 205;
      planeVy = 0;
      lift = 1.0;
      stallTimer = 0;
      climbing = false;
      shieldTimer = 2.1;
      for (let i = obstacles.length - 1; i >= 0; i--) {
        if (Math.abs(obstacles[i].x - PLANE_X) < 170) {
          obstacles.splice(i, 1);
        }
      }
      soundFx.fanfare();
      spawnBurst(particles, PLANE_X, planeY, '#0D9488', 16, 180, 'star');
    },
  };
}

// ============================================================================
// 6. CHOP STACK — Drop swaying planks cleanly; whatever hangs over gets sliced!
// ============================================================================
export function createChopStackEngine(): ArcadeEngine {
  interface Plank {
    x: number; // left edge
    w: number;
    level: number;
    color: string;
    perfectFlash: number;
  }
  interface FallingScrap {
    x: number;
    y: number;
    w: number;
    vx: number;
    vy: number;
    rot: number;
    vrot: number;
    color: string;
  }

  const PLANK_H = 26;
  const BASE_Y = 374;
  const PALETTE = ['#CCFBF1', '#FEF3C7', '#E0F2FE', '#FCE7F3', '#EDE9FE', '#DCFCE7'];

  let t = 0;
  let score = 0;
  let combo = 0;
  let bestCombo = 0;
  let dead = false;
  let reason = 'Missed the stack!';

  const stack: Plank[] = [
    { x: CANVAS_W / 2 - 110, w: 220, level: 0, color: '#E2E8F0', perfectFlash: 0 },
  ];
  const scraps: FallingScrap[] = [];
  const particles: Particle[] = [];
  const pops: FloatingPopText[] = [];

  let activeX = 120;
  let activeW = 220;
  let activeDir = 1;
  let activeColor = PALETTE[0];
  let cameraLift = 0;
  let targetCameraLift = 0;

  const levelToY = (lvl: number) => BASE_Y - lvl * PLANK_H + cameraLift;

  const spawnNextPlank = (width: number) => {
    activeW = width;
    activeDir = stack.length % 2 === 1 ? 1 : -1;
    activeX = activeDir === 1 ? 65 : CANVAS_W - 65 - width;
    activeColor = PALETTE[stack.length % PALETTE.length];
    targetCameraLift = Math.max(0, (stack.length - 6) * PLANK_H);
  };

  spawnNextPlank(220);

  const dropPlank = () => {
    if (dead) return;
    const top = stack[stack.length - 1];
    const nextLevel = top.level + 1;
    const plankY = levelToY(nextLevel);
    const delta = activeX - top.x;

    // Overlap interval
    const overlapLeft = Math.max(activeX, top.x);
    const overlapRight = Math.min(activeX + activeW, top.x + top.w);
    const overlapW = overlapRight - overlapLeft;

    if (overlapW <= 4) {
      // Total miss — whole plank tumbles off!
      scraps.push({
        x: activeX,
        y: plankY,
        w: activeW,
        vx: delta > 0 ? 75 : -75,
        vy: -40,
        rot: 0,
        vrot: delta > 0 ? 2.4 : -2.4,
        color: activeColor,
      });
      dead = true;
      reason = 'Plank missed the tower completely!';
      soundFx.splash();
      return;
    }

    if (Math.abs(delta) <= 7.5) {
      // PERFECT DROP!
      combo += 1;
      bestCombo = Math.max(bestCombo, combo);
      let newW = top.w;
      let newX = top.x;
      if (combo >= 3 && newW < 220) {
        // Streak bonus widens plank slightly!
        const bonus = Math.min(12, 220 - newW);
        newW += bonus;
        newX -= bonus / 2;
      }
      stack.push({
        x: newX,
        w: newW,
        level: nextLevel,
        color: activeColor,
        perfectFlash: 1,
      });
      const pts = combo >= 3 ? 2 : 1;
      score += pts;
      soundFx.perfect(combo);
      spawnBurst(particles, newX + newW / 2, plankY, '#D97706', 14, 185, 'star');
      pops.push({
        x: newX + newW / 2,
        y: plankY - 22,
        text: combo > 1 ? `Perfect ×${combo}!` : 'Perfect!',
        color: '#D97706',
        life: 0.9,
        maxLife: 0.9,
      });
      spawnNextPlank(newW);
    } else {
      // CHOP the hanging overhang!
      combo = 0;
      const cutW = activeW - overlapW;
      const cutX = delta < 0 ? activeX : overlapRight;
      scraps.push({
        x: cutX,
        y: plankY,
        w: cutW,
        vx: delta < 0 ? -95 : 95,
        vy: -50,
        rot: 0,
        vrot: delta < 0 ? -3.1 : 3.1,
        color: '#FDA4AF',
      });
      stack.push({
        x: overlapLeft,
        w: overlapW,
        level: nextLevel,
        color: activeColor,
        perfectFlash: 0,
      });
      score += 1;
      soundFx.chop();
      spawnBurst(
        particles,
        delta < 0 ? overlapLeft : overlapRight,
        plankY + PLANK_H / 2,
        '#E11D48',
        8,
        140,
        'crumb',
      );
      spawnNextPlank(overlapW);
    }
  };

  return {
    update(dt) {
      t += dt;
      cameraLift += (targetCameraLift - cameraLift) * Math.min(1, dt * 6);

      // Update perfect flashes
      for (const p of stack) {
        if (p.perfectFlash > 0) p.perfectFlash = Math.max(0, p.perfectFlash - dt * 2.4);
      }

      // Update falling chopped overhang scraps
      for (let i = scraps.length - 1; i >= 0; i--) {
        const s = scraps[i];
        s.vy += 840 * dt;
        s.x += s.vx * dt;
        s.y += s.vy * dt;
        s.rot += s.vrot * dt;
        if (s.y > CANVAS_H + 120) scraps.splice(i, 1);
      }

      if (dead) return;

      // Glide active plank left and right smoothly
      const speed = 215 + Math.min(255, stack.length * 10);
      activeX += activeDir * speed * dt;
      if (activeX <= 44) {
        activeX = 44;
        activeDir = 1;
      } else if (activeX + activeW >= CANVAS_W - 44) {
        activeX = CANVAS_W - 44 - activeW;
        activeDir = -1;
      }
    },

    render(ctx) {
      drawNotebookPaper(ctx, 0, -cameraLift);

      // Faint sketched clouds as tower climbs high
      ctx.save();
      ctx.strokeStyle = '#CBD5E1';
      ctx.lineWidth = 2;
      for (let i = 0; i < 4; i++) {
        const cy = 90 + i * 95 + (cameraLift * 0.25) % 120;
        const cx = 80 + ((i * 195) % (CANVAS_W - 160));
        ctx.beginPath();
        ctx.arc(cx, cy, 16, Math.PI, Math.PI * 2);
        ctx.arc(cx + 20, cy - 4, 20, Math.PI, Math.PI * 2);
        ctx.arc(cx + 40, cy, 14, Math.PI, Math.PI * 2);
        ctx.stroke();
      }
      ctx.restore();

      // Ground line
      const groundY = BASE_Y + PLANK_H + cameraLift;
      if (groundY < CANVAS_H + 20) {
        ctx.strokeStyle = '#94A3B8';
        ctx.lineWidth = 2.2;
        ctx.beginPath();
        ctx.moveTo(40, groundY);
        ctx.lineTo(CANVAS_W - 40, groundY);
        ctx.stroke();
      }

      // Draw stacked planks
      for (const p of stack) {
        const py = levelToY(p.level);
        if (py > CANVAS_H + 40) continue;
        ctx.fillStyle = p.color;
        ctx.strokeStyle = p.perfectFlash > 0 ? '#D97706' : '#1E293B';
        ctx.lineWidth = p.perfectFlash > 0 ? 3.2 : 2.4;
        ctx.beginPath();
        ctx.roundRect(p.x, py, p.w, PLANK_H - 2, 5);
        ctx.fill();
        ctx.stroke();

        if (p.perfectFlash > 0) {
          ctx.save();
          ctx.globalAlpha = p.perfectFlash * 0.45;
          ctx.fillStyle = '#FEF08A';
          ctx.beginPath();
          ctx.roundRect(p.x - 4, py - 2, p.w + 8, PLANK_H + 2, 6);
          ctx.fill();
          ctx.restore();
        }
      }

      // Stick figure cheering beside the top of the stack (on left edge of base or top)
      const top = stack[stack.length - 1];
      const topY = levelToY(top.level);
      drawStickFigure(
        ctx,
        Math.max(52, top.x - 28),
        Math.min(CANVAS_H - 12, topY + PLANK_H),
        t,
        dead ? 'oops' : combo >= 2 ? 'bop' : 'idle',
        { scale: 0.72 },
      );

      // Active gliding plank above top
      if (!dead) {
        const activeY = levelToY(top.level + 1);
        ctx.fillStyle = activeColor;
        ctx.strokeStyle = '#1E293B';
        ctx.lineWidth = 2.6;
        ctx.beginPath();
        ctx.roundRect(activeX, activeY, activeW, PLANK_H - 2, 5);
        ctx.fill();
        ctx.stroke();

        // Helpful subtle center guide tick
        ctx.strokeStyle = '#0D9488';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(activeX + activeW / 2, activeY + 4);
        ctx.lineTo(activeX + activeW / 2, activeY + PLANK_H - 6);
        ctx.stroke();
      }

      // Tumbling chopped overhang scraps
      for (const s of scraps) {
        ctx.save();
        ctx.translate(s.x + s.w / 2, s.y + PLANK_H / 2);
        ctx.rotate(s.rot);
        ctx.fillStyle = s.color;
        ctx.strokeStyle = '#E11D48';
        ctx.lineWidth = 2.2;
        ctx.beginPath();
        ctx.roundRect(-s.w / 2, -PLANK_H / 2, s.w, PLANK_H - 2, 4);
        ctx.fill();
        ctx.stroke();
        ctx.restore();
      }

      updateAndDrawParticles(ctx, particles, 1 / 60, 260);
      updateAndDrawPopTexts(ctx, pops, 1 / 60);
    },

    onPointerDown() {
      dropPlank();
    },
    onPointerMove() {},
    onPointerUp() {},
    onKeyDown(code) {
      if (code === 'Space' || code === 'ArrowDown' || code === 'Enter') {
        dropPlank();
      }
    },
    onKeyUp() {},
    getHud() {
      return {
        score,
        combo,
        bestCombo,
        statusLabel: `Width ${Math.round(activeW)}px`,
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
      const top = stack[stack.length - 1];
      spawnNextPlank(Math.max(72, top.w));
      soundFx.fanfare();
      spawnBurst(particles, top.x + top.w / 2, levelToY(top.level), '#0D9488', 16, 180, 'star');
    },
  };
}

export function createArcadeEngine(gameId: MiniGameId): ArcadeEngine {
  switch (gameId) {
    case 'stepping_stones':
      return createSteppingStonesEngine();
    case 'hop_across':
      return createHopAcrossEngine();
    case 'keep_rolling':
      return createKeepRollingEngine();
    case 'keep_it_up':
      return createKeepItUpEngine();
    case 'paper_glider':
      return createPaperGliderEngine();
    case 'chop_stack':
      return createChopStackEngine();
  }
}
