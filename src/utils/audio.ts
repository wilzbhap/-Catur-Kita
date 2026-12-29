// Web Audio API sound effects + menu-only warm lounge backsound

class ChessAudioManager {
  private ctx: AudioContext | null = null;
  private menuLoopTimer: number | null = null;
  private menuGain: GainNode | null = null;
  private isMenuPlaying = false;
  private stepIdx = 0;

  private ensureContext(): AudioContext | null {
    if (typeof window === 'undefined') return null;
    if (!this.ctx) {
      const AC = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (!AC) return null;
      this.ctx = new AC();
    }
    if (this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
    return this.ctx;
  }

  public unlock(): void {
    this.ensureContext();
  }

  // Soft wooden chess move & UI effects
  public playSfx(
    type: 'move' | 'capture' | 'check' | 'castle' | 'gameover' | 'tick' | 'correct' | 'wrong' | 'click',
    enabled = true
  ): void {
    if (!enabled) return;
    const ctx = this.ensureContext();
    if (!ctx) return;

    const now = ctx.currentTime;

    const playTone = (
      freqStart: number,
      freqEnd: number,
      dur: number,
      vol: number,
      wave: OscillatorType = 'triangle',
      delay = 0
    ) => {
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = wave;
      osc.frequency.setValueAtTime(freqStart, now + delay);
      osc.frequency.exponentialRampToValueAtTime(Math.max(40, freqEnd), now + delay + dur);
      g.gain.setValueAtTime(0.0001, now + delay);
      g.gain.linearRampToValueAtTime(vol, now + delay + 0.012);
      g.gain.exponentialRampToValueAtTime(0.0001, now + delay + dur);
      osc.connect(g);
      g.connect(ctx.destination);
      osc.start(now + delay);
      osc.stop(now + delay + dur + 0.02);
    };

    switch (type) {
      case 'move':
        playTone(220, 120, 0.08, 0.22, 'triangle');
        playTone(540, 260, 0.04, 0.07, 'sine');
        break;
      case 'capture':
        playTone(170, 75, 0.12, 0.28, 'sawtooth');
        playTone(420, 160, 0.06, 0.1, 'triangle', 0.015);
        break;
      case 'castle':
        playTone(210, 115, 0.075, 0.2, 'triangle');
        playTone(250, 130, 0.085, 0.2, 'triangle', 0.09);
        break;
      case 'check':
        playTone(587.33, 523.25, 0.14, 0.18, 'triangle');
        playTone(880, 784, 0.22, 0.14, 'sine', 0.06);
        break;
      case 'gameover':
        playTone(392, 392, 0.18, 0.18, 'triangle', 0);
        playTone(493.88, 493.88, 0.18, 0.18, 'triangle', 0.12);
        playTone(587.33, 587.33, 0.34, 0.2, 'triangle', 0.24);
        break;
      case 'tick':
        playTone(920, 480, 0.035, 0.12, 'square');
        break;
      case 'correct':
        playTone(523.25, 523.25, 0.12, 0.18, 'triangle', 0);
        playTone(659.25, 659.25, 0.2, 0.18, 'triangle', 0.09);
        break;
      case 'wrong':
        playTone(220, 165, 0.22, 0.16, 'sawtooth', 0);
        break;
      case 'click':
        playTone(480, 320, 0.04, 0.08, 'sine');
        break;
    }
  }

  // Calm menu-only lo-fi chord & marimba loop
  public startMenuMusic(): void {
    if (this.isMenuPlaying) return;
    const ctx = this.ensureContext();
    if (!ctx) return;

    this.isMenuPlaying = true;
    const master = ctx.createGain();
    master.gain.setValueAtTime(0.0001, ctx.currentTime);
    master.gain.linearRampToValueAtTime(0.11, ctx.currentTime + 0.6);
    master.connect(ctx.destination);
    this.menuGain = master;

    // Warm Cmaj7 -> Am7 -> Fmaj7 -> G6 lounge progression
    const chords = [
      [261.63, 329.63, 392.0, 493.88],
      [220.0, 261.63, 329.63, 392.0],
      [174.61, 220.0, 261.63, 329.63],
      [196.0, 246.94, 293.66, 329.63],
    ];
    const melody = [
      523.25, 0, 659.25, 587.33,
      523.25, 0, 493.88, 392.0,
      440.0, 0, 523.25, 659.25,
      587.33, 493.88, 392.0, 0,
    ];

    const playBeat = () => {
      if (!this.isMenuPlaying || !this.ctx || !this.menuGain) return;
      const t = this.ctx.currentTime;
      const step = this.stepIdx % 16;
      const chordIdx = Math.floor(step / 4);

      // Soft pad on start of each bar
      if (step % 4 === 0) {
        chords[chordIdx].forEach((freq) => {
          if (!this.ctx || !this.menuGain) return;
          const osc = this.ctx.createOscillator();
          const g = this.ctx.createGain();
          osc.type = 'sine';
          osc.frequency.setValueAtTime(freq, t);
          g.gain.setValueAtTime(0.0001, t);
          g.gain.linearRampToValueAtTime(0.11, t + 0.18);
          g.gain.exponentialRampToValueAtTime(0.0001, t + 2.2);
          osc.connect(g);
          g.connect(this.menuGain);
          osc.start(t);
          osc.stop(t + 2.3);
        });
      }

      // Gentle marimba pluck
      const note = melody[step];
      if (note > 0) {
        const osc = this.ctx.createOscillator();
        const g = this.ctx.createGain();
        osc.type = 'triangle';
        osc.frequency.setValueAtTime(note, t);
        g.gain.setValueAtTime(0.0001, t);
        g.gain.linearRampToValueAtTime(0.24, t + 0.015);
        g.gain.exponentialRampToValueAtTime(0.0001, t + 0.48);
        osc.connect(g);
        g.connect(this.menuGain);
        osc.start(t);
        osc.stop(t + 0.52);
      }

      this.stepIdx += 1;
    };

    playBeat();
    this.menuLoopTimer = window.setInterval(playBeat, 560);
  }

  public stopMenuMusic(): void {
    this.isMenuPlaying = false;
    if (this.menuLoopTimer !== null) {
      window.clearInterval(this.menuLoopTimer);
      this.menuLoopTimer = null;
    }
    if (this.menuGain && this.ctx) {
      const g = this.menuGain;
      const now = this.ctx.currentTime;
      try {
        g.gain.cancelScheduledValues(now);
        g.gain.setValueAtTime(Math.max(0.0001, g.gain.value), now);
        g.gain.exponentialRampToValueAtTime(0.0001, now + 0.28);
      } catch {
        // Ignore teardown issues
      }
      this.menuGain = null;
    }
  }

  public getIsMenuMusicActive(): boolean {
    return this.isMenuPlaying;
  }
}

export const audioManager = new ChessAudioManager();
