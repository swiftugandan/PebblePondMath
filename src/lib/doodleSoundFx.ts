// Zero-dependency gentle study & GoofyFish Web Audio synthesizer

class DoodleSoundEngine {
  private ctx: AudioContext | null = null;
  private enabled = true;

  setEnabled(value: boolean) {
    this.enabled = value;
  }

  isEnabled(): boolean {
    return this.enabled;
  }

  private getCtx(): AudioContext | null {
    if (!this.enabled || typeof window === 'undefined') return null;
    if (!this.ctx) {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
      if (!AudioCtx) return null;
      this.ctx = new AudioCtx();
    }
    if (this.ctx.state === 'suspended') {
      void this.ctx.resume();
    }
    return this.ctx;
  }

  private playTone(
    freq: number,
    duration: number,
    type: OscillatorType = 'triangle',
    gainVal = 0.08,
    delay = 0,
    endFreq?: number,
  ) {
    const ctx = this.getCtx();
    if (!ctx) return;
    const now = ctx.currentTime + delay;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);
    if (endFreq !== undefined) {
      osc.frequency.exponentialRampToValueAtTime(Math.max(40, endFreq), now + duration);
    }
    gain.gain.setValueAtTime(0.001, now);
    gain.gain.linearRampToValueAtTime(gainVal, now + 0.015);
    gain.gain.exponentialRampToValueAtTime(0.0008, now + duration);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + duration + 0.02);
  }

  /** Soft wooden pencil tap */
  tap() {
    this.playTone(520, 0.055, 'triangle', 0.06, 0, 340);
  }

  /** Gentle rub-out eraser sweep */
  erase() {
    this.playTone(260, 0.09, 'sine', 0.05, 0, 170);
  }

  /** Playful boing hop for Stepping Stones & Hop Across */
  hop() {
    this.playTone(280, 0.14, 'sine', 0.08, 0, 620);
  }

  /** Goofy water splash / gentle nudge on miss */
  splash() {
    this.playTone(240, 0.16, 'triangle', 0.065, 0, 115);
    this.playTone(180, 0.12, 'sine', 0.04, 0.06, 95);
  }

  /** Warm major-third chime on discovering a valid way or correct answer */
  chime() {
    this.playTone(523.25, 0.16, 'triangle', 0.08, 0);
    this.playTone(659.25, 0.22, 'triangle', 0.08, 0.075);
  }

  /** Gentle hint sparkle */
  hint() {
    this.playTone(440, 0.12, 'sine', 0.06, 0);
    this.playTone(587.33, 0.18, 'sine', 0.06, 0.06);
  }

  /** Warm reward fanfare on solving a puzzle or completing a sprint */
  fanfare() {
    const notes = [523.25, 659.25, 783.99, 1046.5];
    notes.forEach((n, idx) => {
      this.playTone(n, 0.26, 'triangle', 0.075, idx * 0.085);
    });
  }
}

export const soundFx = new DoodleSoundEngine();
