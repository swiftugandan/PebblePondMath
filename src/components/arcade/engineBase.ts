// Shared sketchbook canvas helpers, stick-figure renderer, particles & ArcadeEngine contract

export const CANVAS_W = 760;
export const CANVAS_H = 430;

export interface ArcadeHudState {
  score: number;
  combo: number;
  bestCombo: number;
  /** Optional short secondary indicator (e.g. "Lift 82%" or "2 Balloons") */
  statusLabel?: string;
}

export interface ArcadeEngine {
  /** Update simulation by delta-time in seconds (clamped <= 0.05) */
  update: (dt: number) => void;
  /** Draw current frame onto logical CANVAS_W x CANVAS_H context */
  render: (ctx: CanvasRenderingContext2D) => void;
  /** Pointer / touch down in logical canvas coordinates */
  onPointerDown: (x: number, y: number) => void;
  /** Pointer / touch move in logical canvas coordinates */
  onPointerMove: (x: number, y: number) => void;
  /** Pointer / touch up */
  onPointerUp: () => void;
  /** Keyboard key down (e.code) */
  onKeyDown: (code: string) => void;
  /** Keyboard key up (e.code) */
  onKeyUp: (code: string) => void;
  /** Current score / combo readout */
  getHud: () => ArcadeHudState;
  /** Whether the player just wiped out */
  isDead: () => boolean;
  /** Friendly short description of what ended the run */
  deathReason: () => string;
  /** Restore player cleanly after passing the optional Maths Revive */
  revive: () => void;
}

export interface Particle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  r: number;
  color: string;
  life: number;
  maxLife: number;
  kind: 'dot' | 'star' | 'crumb';
}

export interface FloatingPopText {
  x: number;
  y: number;
  text: string;
  color: string;
  life: number;
  maxLife: number;
}

export function spawnBurst(
  particles: Particle[],
  x: number,
  y: number,
  color: string,
  count = 10,
  speed = 160,
  kind: Particle['kind'] = 'dot',
) {
  for (let i = 0; i < count; i++) {
    const angle = (Math.PI * 2 * i) / count + (Math.random() - 0.5) * 0.4;
    const spd = speed * (0.45 + Math.random() * 0.75);
    particles.push({
      x,
      y,
      vx: Math.cos(angle) * spd,
      vy: Math.sin(angle) * spd - 45,
      r: 2.5 + Math.random() * 2.5,
      color,
      life: 0.45 + Math.random() * 0.35,
      maxLife: 0.8,
      kind,
    });
  }
}

export function updateAndDrawParticles(
  ctx: CanvasRenderingContext2D,
  particles: Particle[],
  dt: number,
  gravity = 420,
) {
  for (let i = particles.length - 1; i >= 0; i--) {
    const p = particles[i];
    p.life -= dt;
    if (p.life <= 0) {
      particles.splice(i, 1);
      continue;
    }
    p.vy += gravity * dt;
    p.x += p.vx * dt;
    p.y += p.vy * dt;

    const alpha = Math.max(0, Math.min(1, p.life / p.maxLife));
    ctx.save();
    ctx.globalAlpha = alpha;
    if (p.kind === 'star') {
      ctx.strokeStyle = p.color;
      ctx.lineWidth = 2.2;
      ctx.beginPath();
      ctx.moveTo(p.x - p.r * 1.4, p.y);
      ctx.lineTo(p.x + p.r * 1.4, p.y);
      ctx.moveTo(p.x, p.y - p.r * 1.4);
      ctx.lineTo(p.x, p.y + p.r * 1.4);
      ctx.stroke();
    } else if (p.kind === 'crumb') {
      ctx.fillStyle = p.color;
      ctx.fillRect(p.x - p.r, p.y - p.r * 0.7, p.r * 2, p.r * 1.4);
    } else {
      ctx.fillStyle = p.color;
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }
}

export function updateAndDrawPopTexts(
  ctx: CanvasRenderingContext2D,
  pops: FloatingPopText[],
  dt: number,
) {
  for (let i = pops.length - 1; i >= 0; i--) {
    const p = pops[i];
    p.life -= dt;
    if (p.life <= 0) {
      pops.splice(i, 1);
      continue;
    }
    p.y -= 36 * dt;
    const alpha = Math.max(0, Math.min(1, p.life / (p.maxLife * 0.6)));
    ctx.save();
    ctx.globalAlpha = alpha;
    ctx.font = '700 17px "Plus Jakarta Sans", sans-serif';
    ctx.textAlign = 'center';
    ctx.lineWidth = 4;
    ctx.strokeStyle = '#FAF9F6';
    ctx.strokeText(p.text, p.x, p.y);
    ctx.fillStyle = p.color;
    ctx.fillText(p.text, p.x, p.y);
    ctx.restore();
  }
}

/** Crisp warm sketchbook paper with dot grid */
export function drawNotebookPaper(
  ctx: CanvasRenderingContext2D,
  scrollX = 0,
  scrollY = 0,
) {
  ctx.fillStyle = '#FAF9F6';
  ctx.fillRect(0, 0, CANVAS_W, CANVAS_H);

  const spacing = 26;
  const offX = ((-scrollX % spacing) + spacing) % spacing;
  const offY = ((-scrollY % spacing) + spacing) % spacing;
  ctx.fillStyle = '#DAD7CE';
  for (let x = offX; x < CANVAS_W; x += spacing) {
    for (let y = offY; y < CANVAS_H; y += spacing) {
      ctx.fillRect(x, y, 1.8, 1.8);
    }
  }
}

export type StickPose = 'idle' | 'crouch' | 'jump' | 'run' | 'bop' | 'push' | 'oops';

/** Expressive Goofy Fish ink stick figure with uneven goofy eyes and bouncy limbs */
export function drawStickFigure(
  ctx: CanvasRenderingContext2D,
  x: number,
  feetY: number,
  t: number,
  pose: StickPose,
  opts?: {
    facing?: 1 | -1;
    crouchAmount?: number; // 0..1
    shield?: boolean;
    scale?: number;
  },
) {
  const facing = opts?.facing ?? 1;
  const crouch = Math.max(0, Math.min(1, opts?.crouchAmount ?? 0));
  const scale = opts?.scale ?? 1;

  ctx.save();
  ctx.translate(x, feetY);
  ctx.scale(facing * scale, scale);

  if (opts?.shield) {
    ctx.save();
    ctx.strokeStyle = '#0D9488';
    ctx.lineWidth = 2.4;
    ctx.setLineDash([5, 5]);
    ctx.beginPath();
    ctx.arc(0, -28, 30 + Math.sin(t * 10) * 2.5, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
  }

  ctx.strokeStyle = '#1E293B';
  ctx.lineWidth = 3.1;
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';

  const squashY = pose === 'crouch' ? crouch * 13 : 0;
  const hipY = -16 + squashY;
  const shoulderY = -36 + squashY * 1.1;
  const headY = -48 + squashY * 1.15;
  const swing = Math.sin(t * 13);

  // Legs
  ctx.beginPath();
  if (pose === 'jump' || pose === 'bop') {
    ctx.moveTo(0, hipY);
    ctx.lineTo(-10, hipY + 12);
    ctx.moveTo(0, hipY);
    ctx.lineTo(11, hipY + 10);
  } else if (pose === 'run' || pose === 'push') {
    ctx.moveTo(0, hipY);
    ctx.lineTo(-10 * swing - 2, 0);
    ctx.moveTo(0, hipY);
    ctx.lineTo(10 * swing + 2, 0);
  } else if (pose === 'crouch') {
    ctx.moveTo(0, hipY);
    ctx.lineTo(-12 - crouch * 4, hipY + 7);
    ctx.lineTo(-9, 0);
    ctx.moveTo(0, hipY);
    ctx.lineTo(12 + crouch * 4, hipY + 7);
    ctx.lineTo(9, 0);
  } else {
    ctx.moveTo(0, hipY);
    ctx.lineTo(-8, 0);
    ctx.moveTo(0, hipY);
    ctx.lineTo(8, 0);
  }
  ctx.stroke();

  // Torso
  const leanX = pose === 'push' ? 6 : pose === 'crouch' ? crouch * 4 : 0;
  ctx.beginPath();
  ctx.moveTo(0, hipY);
  ctx.lineTo(leanX, shoulderY);
  ctx.stroke();

  // Arms
  ctx.beginPath();
  if (pose === 'bop') {
    ctx.moveTo(leanX, shoulderY + 3);
    ctx.lineTo(-13, shoulderY - 15);
    ctx.moveTo(leanX, shoulderY + 3);
    ctx.lineTo(14, shoulderY - 18);
  } else if (pose === 'jump') {
    ctx.moveTo(leanX, shoulderY + 3);
    ctx.lineTo(-14, shoulderY - 9);
    ctx.moveTo(leanX, shoulderY + 3);
    ctx.lineTo(15, shoulderY - 11);
  } else if (pose === 'push') {
    ctx.moveTo(leanX, shoulderY + 4);
    ctx.lineTo(leanX + 18, shoulderY + 1);
    ctx.moveTo(leanX, shoulderY + 4);
    ctx.lineTo(leanX + 16, shoulderY + 10);
  } else if (pose === 'crouch') {
    ctx.moveTo(leanX, shoulderY + 4);
    ctx.lineTo(-12 - crouch * 5, shoulderY + 12);
    ctx.moveTo(leanX, shoulderY + 4);
    ctx.lineTo(10, shoulderY + 13);
  } else if (pose === 'run') {
    ctx.moveTo(leanX, shoulderY + 3);
    ctx.lineTo(-11 * swing, shoulderY + 12);
    ctx.moveTo(leanX, shoulderY + 3);
    ctx.lineTo(11 * swing, shoulderY + 12);
  } else {
    const wave = Math.sin(t * 3.5) * 2;
    ctx.moveTo(leanX, shoulderY + 4);
    ctx.lineTo(-12, shoulderY + 13 + wave);
    ctx.moveTo(leanX, shoulderY + 4);
    ctx.lineTo(12, shoulderY + 12 - wave);
  }
  ctx.stroke();

  // Head
  ctx.fillStyle = '#FFFFFF';
  ctx.beginPath();
  ctx.arc(leanX, headY, 11, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  // Goofy uneven eyes
  ctx.fillStyle = '#1E293B';
  ctx.beginPath();
  ctx.arc(leanX - 2.5, headY - 1.5, 2.0, 0, Math.PI * 2);
  ctx.arc(leanX + 4.2, headY - 2.2, 2.9, 0, Math.PI * 2);
  ctx.fill();

  // Mouth
  ctx.lineWidth = 2.1;
  ctx.beginPath();
  if (pose === 'oops') {
    ctx.arc(leanX + 1, headY + 4.2, 3.1, 0, Math.PI * 2);
  } else if (pose === 'crouch') {
    ctx.moveTo(leanX - 3, headY + 4.5);
    ctx.lineTo(leanX + 4, headY + 4.5);
  } else {
    ctx.arc(leanX + 1, headY + 2.5, 4.2, 0.15 * Math.PI, 0.85 * Math.PI);
  }
  ctx.stroke();

  ctx.restore();
}
