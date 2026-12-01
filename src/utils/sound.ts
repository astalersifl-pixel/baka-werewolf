class SoundEffects {
  private ctx: AudioContext | null = null;
  public enabled = true;

  private getContext(): AudioContext | null {
    if (!this.enabled || typeof window === 'undefined') return null;
    if (!this.ctx) {
      const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (AudioCtx) {
        this.ctx = new AudioCtx();
      }
    }
    if (this.ctx && this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
    return this.ctx;
  }

  private playTone(
    freq: number,
    duration: number,
    type: OscillatorType = 'sine',
    volume = 0.08,
    delay = 0
  ) {
    const ctx = this.getContext();
    if (!ctx) return;

    const now = ctx.currentTime + delay;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);

    gain.gain.setValueAtTime(0.001, now);
    gain.gain.exponentialRampToValueAtTime(volume, now + 0.02);
    gain.gain.exponentialRampToValueAtTime(0.001, now + duration);

    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + duration + 0.02);
  }

  playCardFlip() {
    this.playTone(360, 0.09, 'triangle', 0.07, 0);
    this.playTone(540, 0.11, 'triangle', 0.06, 0.05);
  }

  playMorningBell() {
    this.playTone(523.25, 0.25, 'sine', 0.07, 0);
    this.playTone(659.25, 0.25, 'sine', 0.07, 0.12);
    this.playTone(783.99, 0.4, 'sine', 0.08, 0.24);
  }

  playVoteStamp() {
    this.playTone(180, 0.12, 'square', 0.05, 0);
    this.playTone(120, 0.18, 'triangle', 0.08, 0.04);
  }

  playNightChime() {
    this.playTone(440, 0.35, 'sine', 0.06, 0);
    this.playTone(329.63, 0.45, 'sine', 0.05, 0.18);
  }

  playPop() {
    this.playTone(580, 0.07, 'sine', 0.05, 0);
  }

  playVictory() {
    const notes = [523.25, 659.25, 783.99, 1046.5];
    notes.forEach((n, idx) => {
      this.playTone(n, 0.28, 'triangle', 0.08, idx * 0.11);
    });
  }

  playSillyWin() {
    const notes = [440, 493.88, 523.25, 415.3, 587.33];
    notes.forEach((n, idx) => {
      this.playTone(n, 0.22, 'sawtooth', 0.04, idx * 0.11);
    });
  }

  playEliminated(reason?: 'KILLED' | 'EXILED' | 'BAITED') {
    if (reason === 'BAITED') {
      this.playTone(392, 0.12, 'sawtooth', 0.07, 0);
      this.playTone(277.18, 0.14, 'sawtooth', 0.07, 0.11);
      this.playTone(146.83, 0.45, 'triangle', 0.1, 0.23);
      return;
    }
    if (reason === 'EXILED') {
      this.playTone(220, 0.18, 'square', 0.06, 0);
      this.playTone(196, 0.2, 'triangle', 0.09, 0.14);
      this.playTone(130.81, 0.55, 'triangle', 0.1, 0.3);
      return;
    }
    // KILLED
    this.playTone(293.66, 0.18, 'sawtooth', 0.06, 0);
    this.playTone(220, 0.22, 'sawtooth', 0.06, 0.15);
    this.playTone(110, 0.65, 'triangle', 0.11, 0.32);
  }
}

export const sfx = new SoundEffects();
