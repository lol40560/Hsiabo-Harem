/**
 * Synthesized Web Audio SFX engine (no external audio assets required).
 * Unlocked on user gesture; respects mute, volume, and silent fallback.
 */
class SoundEngine {
  private ctx: AudioContext | null = null;
  private muted = false;
  private volume = 0.65;

  public configure(muted: boolean, volume: number): void {
    this.muted = muted;
    this.volume = Math.max(0, Math.min(1, volume));
  }

  private ensureContext(): AudioContext | null {
    if (this.muted || this.volume <= 0) return null;
    if (typeof window === 'undefined') return null;
    const AudioCtx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return null;
    if (!this.ctx) {
      try {
        this.ctx = new AudioCtx();
      } catch {
        return null;
      }
    }
    if (this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
    return this.ctx;
  }

  private beep(freq: number, durationMs: number, type: OscillatorType = 'sine', gainMult = 0.2): void {
    const ctx = this.ensureContext();
    if (!ctx) return;
    try {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = type;
      osc.frequency.setValueAtTime(freq, ctx.currentTime);
      gain.gain.setValueAtTime(this.volume * gainMult, ctx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + durationMs / 1000);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start();
      osc.stop(ctx.currentTime + durationMs / 1000 + 0.02);
    } catch {
      // Safe silent fallback
    }
  }

  public playClick(): void {
    this.beep(660, 45, 'triangle', 0.14);
  }
  public playFootstep(): void {
    this.beep(140, 35, 'sine', 0.06);
  }
  public playDoor(): void {
    this.beep(320, 90, 'triangle', 0.16);
    setTimeout(() => this.beep(480, 90, 'triangle', 0.14), 70);
  }
  public playBell(): void {
    this.beep(880, 180, 'sine', 0.16);
    setTimeout(() => this.beep(659, 220, 'sine', 0.14), 170);
  }
  public playPage(): void {
    this.beep(520, 40, 'sine', 0.08);
  }
  public playPhone(): void {
    this.beep(784, 70, 'sine', 0.15);
    setTimeout(() => this.beep(1046, 110, 'sine', 0.15), 80);
  }
  public playSuccess(): void {
    this.beep(523, 80, 'triangle', 0.18);
    setTimeout(() => this.beep(659, 80, 'triangle', 0.18), 75);
    setTimeout(() => this.beep(784, 150, 'triangle', 0.2), 150);
  }
  public playError(): void {
    this.beep(220, 120, 'sawtooth', 0.14);
  }
}

export const soundEngine = new SoundEngine();
