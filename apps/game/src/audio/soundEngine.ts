import { AUDIO_CONTRACT } from '@hsiabo/content';

export type AudioBusName = 'master' | 'bgm' | 'sfx' | 'ui' | 'ambience';

export interface AudioContractTelemetry {
  unlocked: boolean;
  muted: boolean;
  masterVolume: number;
  pausedByVisibility: boolean;
  activeBgmContext: string | null;
  pendingBgmContext: string | null;
  lastTransitionFadeMs: { fadeOutMs: number; fadeInMs: number } | null;
  lastSfxId: string | null;
  lastSaveTransitionAt: number | null;
  busGains: Record<AudioBusName, number>;
  approvedAudioFilesCount: number;
  releaseStatus: string;
}

interface BgmContextInput {
  playScreen: 'invite' | 'menu' | 'world';
  route: 'landing' | 'play';
  mapId?: string;
  timeTheme?: 'morning' | 'afternoon' | 'dusk' | 'night';
  inJapan?: boolean;
  activeSceneCategory?: string | null;
  activeModal?: string;
}

/**
 * Contract-driven Web Audio SFX & BGM bus engine.
 * Enforces owner-approval gating: never fetches or plays external/unapproved audio files.
 * Uses synthesized Web Audio fallback for SFX and safe silent fallback for BGM until approved assets exist.
 */
class SoundEngine {
  private ctx: AudioContext | null = null;
  private busGainsNodes: Partial<Record<AudioBusName, GainNode>> = {};
  private muted = false;
  private volume = 0.65;
  private busVolumes: Record<AudioBusName, number> = {
    master: AUDIO_CONTRACT.buses.master.defaultGain,
    bgm: AUDIO_CONTRACT.buses.bgm.defaultGain,
    sfx: AUDIO_CONTRACT.buses.sfx.defaultGain,
    ui: AUDIO_CONTRACT.buses.ui.defaultGain,
    ambience: AUDIO_CONTRACT.buses.ambience.defaultGain
  };

  private unlocked = false;
  private pausedByVisibility = false;
  private activeBgmContext: string | null = null;
  private pendingBgmContext: string | null = null;
  private lastTransitionFadeMs: { fadeOutMs: number; fadeInMs: number } | null = null;
  private lastSfxId: string | null = null;
  private lastSaveTransitionAt: number | null = null;

  public configure(muted: boolean, volume: number): void {
    this.muted = muted;
    this.volume = Math.max(0, Math.min(1, volume));
    this.busVolumes.master = this.volume;
    this.syncGainNodes();
  }

  public setBusVolume(bus: AudioBusName, volume: number): void {
    const clamped = Math.max(0, Math.min(1, volume));
    this.busVolumes[bus] = clamped;
    if (bus === 'master') {
      this.volume = clamped;
    }
    this.syncGainNodes();
  }

  public unlock(): boolean {
    this.unlocked = true;
    const ctx = this.ensureContext(true);
    if (ctx && ctx.state === 'suspended') {
      ctx.resume().catch(() => {});
    }
    if (this.pendingBgmContext) {
      const queued = this.pendingBgmContext;
      this.pendingBgmContext = null;
      this.transitionBgm(queued);
    }
    return Boolean(ctx);
  }

  public pauseForVisibility(): void {
    this.pausedByVisibility = true;
    const masterNode = this.busGainsNodes.master;
    if (this.ctx && masterNode) {
      try {
        masterNode.gain.setTargetAtTime(0, this.ctx.currentTime, 0.04);
      } catch {
        // Ignore
      }
    }
    if (this.ctx && this.ctx.state === 'running') {
      this.ctx.suspend().catch(() => {});
    }
  }

  public resumeFromVisibility(): void {
    this.pausedByVisibility = false;
    if (this.muted || this.volume <= 0) return;
    if (this.ctx && this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
    this.syncGainNodes();
  }

  public resolveBgmContext(input: BgmContextInput): string {
    if (input.route === 'landing' || input.playScreen !== 'world') {
      return 'bgm/title_sakura';
    }
    if (input.activeModal === 'rizz') return 'bgm/minigame_rizz';
    if (input.activeModal === 'vex') return 'bgm/minigame_vex';
    if (input.activeModal === 'vocab' || input.activeModal === 'annotation') return 'bgm/minigame_quiz';

    if (input.activeSceneCategory === 'endings') return 'bgm/vn_ending';
    if (input.activeSceneCategory) return 'bgm/vn_daily';

    if (input.inJapan || input.mapId?.startsWith('japan_')) return 'bgm/japan_spring';
    if (input.mapId === 'bedroom') {
      return input.timeTheme === 'night' || input.timeTheme === 'dusk'
        ? 'bgm/home_night'
        : 'bgm/home_morning';
    }
    if (
      input.mapId &&
      [
        'school_gate',
        'classroom',
        'corridor',
        'school_library',
        'cafeteria',
        'science_lab',
        'english_classroom',
        'vex_lab',
        'sports_field',
        'courtyard'
      ].includes(input.mapId)
    ) {
      return input.timeTheme === 'dusk' || input.timeTheme === 'night'
        ? 'bgm/campus_dusk'
        : 'bgm/campus_day';
    }
    return 'bgm/city_taipei';
  }

  public transitionBgm(
    contextId: string,
    opts?: { fadeOutMs?: number; fadeInMs?: number }
  ): void {
    const spec = (AUDIO_CONTRACT.bgm as Record<string, {
      fadeInMs: number;
      fadeOutMs: number;
      approvalStatus: string;
      approvedPath: string | null;
    }>)[contextId];
    if (!spec) return;

    const fadeOutMs = opts?.fadeOutMs ?? spec.fadeOutMs;
    const fadeInMs = opts?.fadeInMs ?? spec.fadeInMs;
    this.lastTransitionFadeMs = { fadeOutMs, fadeInMs };

    if (!this.unlocked) {
      this.pendingBgmContext = contextId;
      this.activeBgmContext = contextId;
      return;
    }

    if (this.activeBgmContext === contextId) return;
    this.activeBgmContext = contextId;
    // Only approved local files may be decoded/played. Currently all BGM entries have approvalStatus !== 'approved'.
    if (spec.approvalStatus === 'approved' && spec.approvedPath) {
      // Reserved for post-v3.6B approved OGG/MP3 streaming
    }
  }

  public handleSaveLoadTransition(targetContextId: string): void {
    this.lastSaveTransitionAt = Date.now();
    this.transitionBgm(targetContextId, { fadeOutMs: 250, fadeInMs: 350 });
  }

  public getTelemetry(): AudioContractTelemetry {
    const sfxApproved = Object.values(AUDIO_CONTRACT.sfx).filter(
      (e) => e.approvalStatus === 'approved' && e.approvedPath
    ).length;
    const bgmApproved = Object.values(AUDIO_CONTRACT.bgm).filter(
      (e) => e.approvalStatus === 'approved' && e.approvedPath
    ).length;

    return {
      unlocked: this.unlocked,
      muted: this.muted,
      masterVolume: this.volume,
      pausedByVisibility: this.pausedByVisibility,
      activeBgmContext: this.activeBgmContext,
      pendingBgmContext: this.pendingBgmContext,
      lastTransitionFadeMs: this.lastTransitionFadeMs,
      lastSfxId: this.lastSfxId,
      lastSaveTransitionAt: this.lastSaveTransitionAt,
      busGains: { ...this.busVolumes },
      approvedAudioFilesCount: sfxApproved + bgmApproved,
      releaseStatus: AUDIO_CONTRACT.releaseStatus
    };
  }

  private ensureContext(allowWhenLocked = false): AudioContext | null {
    if (this.muted || this.volume <= 0 || this.pausedByVisibility) return null;
    if (!allowWhenLocked && typeof window === 'undefined') return null;
    if (typeof window === 'undefined') return null;
    const AudioCtx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return null;
    if (!this.ctx) {
      try {
        this.ctx = new AudioCtx();
        const master = this.ctx.createGain();
        master.connect(this.ctx.destination);
        this.busGainsNodes.master = master;
        for (const bus of ['bgm', 'sfx', 'ui', 'ambience'] as const) {
          const g = this.ctx.createGain();
          g.connect(master);
          this.busGainsNodes[bus] = g;
        }
        this.syncGainNodes();
      } catch {
        return null;
      }
    }
    if (this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
    return this.ctx;
  }

  private syncGainNodes(): void {
    if (!this.ctx) return;
    const now = this.ctx.currentTime;
    const masterGain = this.muted || this.pausedByVisibility ? 0 : this.busVolumes.master;
    this.busGainsNodes.master?.gain.setValueAtTime(masterGain, now);
    for (const bus of ['bgm', 'sfx', 'ui', 'ambience'] as const) {
      this.busGainsNodes[bus]?.gain.setValueAtTime(this.busVolumes[bus], now);
    }
  }

  private beep(
    freq: number,
    durationMs: number,
    type: OscillatorType = 'sine',
    gainMult = 0.2,
    bus: Exclude<AudioBusName, 'master'> = 'ui'
  ): void {
    const ctx = this.ensureContext();
    if (!ctx) return;
    try {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      const targetBus = this.busGainsNodes[bus] ?? ctx.destination;
      osc.type = type;
      osc.frequency.setValueAtTime(freq, ctx.currentTime);
      gain.gain.setValueAtTime(this.volume * gainMult, ctx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + durationMs / 1000);
      osc.connect(gain);
      gain.connect(targetBus);
      osc.start();
      osc.stop(ctx.currentTime + durationMs / 1000 + 0.02);
    } catch {
      // Safe silent fallback
    }
  }

  public playSfx(logicalId: keyof typeof AUDIO_CONTRACT.sfx | string): void {
    this.lastSfxId = logicalId;
    const entry = (AUDIO_CONTRACT.sfx as Record<string, { synthMethod?: string }>)[logicalId];
    const method = entry?.synthMethod;
    switch (method) {
      case 'playFootstep':
        this.playFootstep();
        break;
      case 'playDoor':
        this.playDoor();
        break;
      case 'playBell':
        this.playBell();
        break;
      case 'playPage':
        this.playPage();
        break;
      case 'playPhone':
        this.playPhone();
        break;
      case 'playSuccess':
        this.playSuccess();
        break;
      case 'playError':
        this.playError();
        break;
      default:
        this.playClick();
        break;
    }
  }

  public playClick(): void {
    this.lastSfxId = 'sfx/ui_click';
    this.beep(660, 45, 'triangle', 0.14, 'ui');
  }
  public playFootstep(): void {
    this.lastSfxId = 'sfx/world_footstep';
    this.beep(140, 35, 'sine', 0.06, 'sfx');
  }
  public playDoor(): void {
    this.lastSfxId = 'sfx/world_door';
    this.beep(320, 90, 'triangle', 0.16, 'sfx');
    setTimeout(() => this.beep(480, 90, 'triangle', 0.14, 'sfx'), 70);
  }
  public playBell(): void {
    this.lastSfxId = 'sfx/school_bell';
    this.beep(880, 180, 'sine', 0.16, 'ambience');
    setTimeout(() => this.beep(659, 220, 'sine', 0.14, 'ambience'), 170);
  }
  public playPage(): void {
    this.lastSfxId = 'sfx/ui_page';
    this.beep(520, 40, 'sine', 0.08, 'ui');
  }
  public playPhone(): void {
    this.lastSfxId = 'sfx/phone_notify';
    this.beep(784, 70, 'sine', 0.15, 'ui');
    setTimeout(() => this.beep(1046, 110, 'sine', 0.15, 'ui'), 80);
  }
  public playSuccess(): void {
    this.lastSfxId = 'sfx/ui_success';
    this.beep(523, 80, 'triangle', 0.18, 'ui');
    setTimeout(() => this.beep(659, 80, 'triangle', 0.18, 'ui'), 75);
    setTimeout(() => this.beep(784, 150, 'triangle', 0.2, 'ui'), 150);
  }
  public playError(): void {
    this.lastSfxId = 'sfx/ui_error';
    this.beep(220, 120, 'sawtooth', 0.14, 'ui');
  }
}

export const soundEngine = new SoundEngine();
