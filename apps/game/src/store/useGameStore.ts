import {
  ACHIEVEMENTS_CONFIG,
  ALL_SCENES,
  AssetResolver,
  ASSET_REGISTRY,
  DEFAULT_PRODUCTION_PACK,
  MEMORIES_BY_ID,
  SCENES_BY_ID,
  type AssetPackManifest,
  type CharacterId,
  type ResolvedAsset,
  type ViewportTier
} from '@hsiabo/content';
import {
  advanceActiveScene,
  advanceCampusScheduleAction,
  applyMemoryGiftAcceptance,
  applyScratchHeadCosmetic,
  attendClassAction,
  bookOutingOrDateAction,
  branchFromReplayableSave,
  canUseMessagingOnDevice,
  cancelActiveScene,
  cancelOrRescheduleBookingAction,
  chooseFirstLunchAction,
  commitRizzResult,
  commitVexMatchAction,
  configureAutopilotAction,
  createDefaultAccountMeta,
  createNewGameState,
  createNgPlusFromState,
  createReplayableSnapshot,
  declineCalendarEventAction,
  dismissFirstDayGuideAction,
  eatMealAction,
  executeBookingAction,
  exportSaveJson,
  getDayIndex,
  getEventsForDay,
  getNpcSchedules,
  hsrDailyAction,
  hsrSimulated648Action,
  importSaveJson,
  markMessageThreadRead,
  movePlayerToMap,
  munAction,
  passCampusScheduleStop,
  planOrDepartJapanAction,
  rescheduleCalendarEventAction,
  resolveVocabAskBehind,
  restNapAction,
  secretStudyAction,
  selectActiveSceneChoice,
  setDifficultyAction,
  setPlayerPositionInMap,
  sleepUntilMorningAction,
  startDynamicBoysGroupChatAction,
  startGroupSceneAction,
  startMixedCampusSceneAction,
  startNgPlusSceneAction,
  startOptInRemoteGroupChatAction,
  startOptionalArcChapterAction,
  startScene,
  startVocabQuizAction,
  stepAutopilotAction,
  submitAnnotationAction,
  submitVocabQuizAction,
  talkToNpcAction,
  triggerAnyEligibleEnding,
  attendSpecialCalendarEventAction,
  vexPrepAction,
  waitMinutes,
  workAnnotationAction,
  type AccountMeta,
  type CommandResult,
  type Difficulty,
  type Facing,
  type GameState
} from '@hsiabo/game-core';
import {
  createLocalPreviewClient,
  SaveSlotChangedError,
  SLOT_IDS,
  type CheckpointRecord,
  type CloudSyncConflict,
  type CorruptBackupRecord,
  type FriendEntry,
  type LeaderboardEntry,
  type PreviewUserProfile,
  type SaveSlotRecord,
  type SocialFeedItem
} from '@hsiabo/cloud-client';
import { create } from 'zustand';
import { soundEngine } from '../audio/soundEngine';
import { FEATURE_GATES, isFeatureUnlocked, type FeatureId } from '../ui/featureGates';
import { localizeAutopilotSuggestion } from '../ui/hudLocalization';
import { resolvePresentationTheme } from '../ui/theme/themeResolver';
import type { TextureCacheMetrics } from '../world/textureCacheManager';

export type ModalId =
  | 'none'
  | 'map'
  | 'phone'
  | 'computer'
  | 'character_select'
  | 'social'
  | 'items'
  | 'calendar'
  | 'wallet'
  | 'menu'
  | 'interaction'
  | 'vocab'
  | 'rizz'
  | 'annotation'
  | 'vex'
  | 'hsr'
  | 'conflict'
  | 'ending_summary'
  | 'sleep_report'
  | 'dev_qa';

export interface InteractionTarget {
  kind: 'npc' | 'prop' | 'portal';
  id: string;
  label: string;
  interactionType?: string;
}

export type CameraMode = 'auto' | 'follow' | 'overview';

export interface ConfirmDialogRequest {
  title: string;
  message: string;
  confirmLabel?: string;
  cancelLabel?: string;
  tone?: 'default' | 'danger';
  onConfirm: () => void;
}

export interface ToastItem {
  id: string;
  text: string;
  tone: 'info' | 'success' | 'warning' | 'error';
  reward?: { kind: 'memory' | 'achievement'; assetKey?: string };
}

const cloud = createLocalPreviewClient();
export const gameAssetResolver = new AssetResolver(ASSET_REGISTRY, './', DEFAULT_PRODUCTION_PACK);

export interface GameStoreState {
  route: 'landing' | 'play';
  playScreen: 'invite' | 'menu' | 'world';
  initialized: boolean;
  user: PreviewUserProfile | null;
  activeSlotId: string;
  slots: SaveSlotRecord[];
  checkpoints: CheckpointRecord[];
  corruptBackups: CorruptBackupRecord[];
  activeDeviceId: 'device_a' | 'device_b';
  pendingSyncConflict: CloudSyncConflict | null;
  friends: FriendEntry[];
  feed: SocialFeedItem[];
  leaderboard: LeaderboardEntry[];
  leaderboardCategory: LeaderboardEntry['category'];
  leaderboardScope: 'global' | 'friends';

  gameState: GameState | null;
  accountMeta: AccountMeta;

  activeModal: ModalId;
  menuNgPlusSourceSlotId: string | null;
  menuInitialView: 'slots' | 'gallery' | 'ng_plus';
  savedEnding: { sceneId: string; slotId: string; dayIndex: number } | null;
  savingEnding: boolean;
  startingNgPlus: boolean;
  phoneInitialApp: string | null;
  computerInitialApp: string | null;
  lastPhoneApp: string;
  selectedThreadId: string;
  worldRenderTick: number;
  interactionTarget: InteractionTarget | null;
  nearbyInteraction: InteractionTarget | null;
  rightRailCollapsed: boolean;
  cameraMode: CameraMode;
  cameraZoomOffset: number;
  cameraControlTick: number;
  confirmDialog: ConfirmDialogRequest | null;
  toasts: ToastItem[];
  pendingIntroCharacterId: string | null;
  seenFeatureGuides: Record<string, boolean>;
  pendingUnlockQueue: FeatureId[];
  activeFeatureGuide: FeatureId | null;
  newUnlockedFeatures: Record<string, boolean>;

  // Developer Mode & World Debug (hidden in standard play)
  developerMode: boolean;
  showWorldDebug: boolean;
  vnProtoMode: VnProtoMode;

  // Asset swap & telemetry
  assetOverrides: Record<string, string>;
  assetTick: number;
  productionPack: AssetPackManifest;
  phaserTextureStats: TextureCacheMetrics;

  // Actions
  initApp: () => Promise<void>;
  navigateTo: (route: 'landing' | 'play') => void;
  setPlayScreen: (screen: 'invite' | 'menu' | 'world') => void;
  pushToast: (text: string, tone?: ToastItem['tone'], reward?: ToastItem['reward']) => void;
  dismissToast: (id: string) => void;

  // Auth & Invite
  signInAsGuest: () => Promise<void>;
  signInPreviewProfile: (profileId: 'preview_a' | 'preview_b') => Promise<void>;
  linkGuestSaves: (profileId: 'preview_a' | 'preview_b') => Promise<void>;
  signOutUser: () => Promise<void>;
  redeemInviteCode: (code: string) => Promise<{ ok: boolean; message: string }>;

  // Saves & Sync
  refreshSlotsAndSocial: () => Promise<void>;
  startNewGame: (opts?: {
    slotId?: string;
    name?: string;
    difficulty?: Difficulty;
    fictionalRomanceEnabled?: boolean;
    giaFictionalPeerApproved?: boolean;
  }) => Promise<void>;
  loadFromSlot: (slotId: string) => Promise<void>;
  saveToSlot: (slotId?: string) => Promise<void>;
  saveReplayableBookmark: (targetSlotId?: string, label?: string) => Promise<{ ok: boolean; slotId?: string; message: string }>;
  toggleSlotReplayable: (slotId: string) => Promise<void>;
  replayFromSlot: (sourceSlotId: string, destinationSlotId?: string) => Promise<void>;
  continueAfterEnding: () => Promise<void>;
  renameSaveSlot: (slotId: string, name: string) => Promise<void>;
  deleteSaveSlot: (slotId: string) => Promise<void>;
  deleteAllSaveSlots: () => Promise<void>;
  createManualCheckpoint: (label: string) => Promise<void>;
  restoreCheckpoint: (cp: CheckpointRecord, expectedSlot: SaveSlotRecord | null) => Promise<void>;
  exportCurrentSave: () => string | null;
  importSaveFromText: (slotId: string, jsonText: string) => Promise<{ ok: boolean; message: string }>;
  switchPreviewDevice: (deviceId: 'device_a' | 'device_b') => Promise<void>;
  pushToPreviewCloud: () => Promise<void>;
  simulateDivergentDeviceEdit: () => Promise<void>;
  resolveSyncConflict: (resolution: 'keep_local' | 'keep_remote' | 'fork_both') => Promise<void>;

  // Social Preview
  sendFriendReq: (handle: string) => Promise<void>;
  respondFriendReq: (targetUserId: string, accept: boolean) => Promise<void>;
  blockFriendUser: (targetUserId: string) => Promise<void>;
  reportFriendUser: (targetUserId: string, reason: string) => Promise<void>;
  shareAchievementToFeed: (achievementId: string, name: string) => Promise<void>;
  setLeaderboardFilter: (cat: LeaderboardEntry['category'], scope: 'global' | 'friends') => Promise<void>;

  // UI Modal Controls
  openModal: (modal: ModalId, opts?: {
    phoneApp?: string;
    computerApp?: string;
    ngPlusSourceSlotId?: string;
    menuView?: 'gallery' | 'ng_plus';
  }) => void;
  toggleModal: (modal: ModalId) => void;
  closeModal: () => void;
  setLastPhoneApp: (app: string) => void;
  setSelectedThreadId: (threadId: string) => void;
  markThreadRead: (threadId: string) => void;
  quickSaveCurrent: () => Promise<void>;
  quickLoadCurrent: () => Promise<void>;
  toggleRightRail: () => void;
  setCameraMode: (mode: CameraMode) => void;
  nudgeCameraZoom: (delta: number) => void;
  resetCameraView: () => void;
  openConfirmDialog: (req: ConfirmDialogRequest) => void;
  closeConfirmDialog: () => void;
  setInteractionTarget: (target: InteractionTarget | null) => void;
  setNearbyInteraction: (target: InteractionTarget | null) => void;
  dismissIntroCard: () => void;
  notifyLockedFeature: (featureId: FeatureId, customHint?: string) => void;
  queueFeatureUnlock: (featureId: FeatureId) => void;
  dismissUnlockBanner: (featureId?: FeatureId) => void;
  openFeatureGuide: (featureId: FeatureId) => void;
  closeFeatureGuide: () => void;
  triggerFirstUseGuideIfNeeded: (featureId: FeatureId) => void;
  markFeatureNewSeen: (featureId: FeatureId) => void;

  // World & Gameplay Commands
  updatePlayerPosition: (cell: [number, number], facing: Facing) => void;
  moveToMap: (mapId: string, spawnCell: [number, number], isPortal?: boolean) => void;
  waitTime: (minutes: number) => void;
  attendClass: (eventId: string) => void;
  advanceCampusSchedule: () => void;
  passCampusStop: (eventId: string) => void;
  chooseFirstLunch: (choice: 'pheona' | 'friends' | 'rest') => void;
  dismissFirstDayGuide: () => void;
  setDayOneTutorialFlag: (flag: 'skipped' | 'character_seen' | 'phone_later', value: boolean) => void;
  commitRizz: (payload: { classEventId: string; targetCharacter: CharacterId; score: number; misses: number; simulated?: boolean }) => void;
  startVocabQuiz: (opts: { classEventId?: string; isGraded: boolean }) => void;
  answerVocabAskBehind: (choice: 'refuse' | 'help' | 'report') => void;
  submitVocabQuiz: (answers: Record<string, string | number>, isGraded: boolean) => void;
  workAnnotation: (minutes: 30 | 60, optionIndex?: number, autoStudy?: boolean) => void;
  submitAnnotation: () => void;
  secretStudy: (minutes: 30 | 60) => void;
  vexPrep: (focus: 'mechanical' | 'autonomous' | 'driver' | 'team' | 'equipment' | 'full_team') => void;
  commitVexMatch: (payload: { score: number; opponentScore: number; simulated: boolean; calendarEventId?: string }) => void;
  performMun: (action: 'register' | 'research' | 'write_paper' | 'practice_speech' | 'attend_day1' | 'attend_day2' | 'aftermath') => void;
  playHsrDaily: () => void;
  playHsr648: () => void;
  eatMeal: (cost?: number, options?: { receiptInPanel?: boolean }) => void;
  restNap: () => void;
  sleepMorning: () => void;
  bookOuting: (payload: { character: CharacterId; sceneId: string; day: number; minuteOfDay: number }) => void;
  executeBooking: (bookingId: string) => void;
  cancelOrRescheduleBooking: (bookingId: string, newSlot?: { day: number; minuteOfDay: number }) => void;
  declineCalendarEvent: (eventId: string) => void;
  rescheduleCalendarEvent: (eventId: string, newDay: number, newMinute: number) => void;
  talkToNpc: (
    charId: string,
    kind: 'stage_chat' | 'route_next' | 'route_finale' | 'generic_chat' | 'claim_gift' | 'qvb_meme',
    contextMode?: 'in_person' | 'phone',
    deviceOrigin?: 'phone' | 'computer' | 'world'
  ) => void;
  startOptionalArcChapter: (
    sceneId: string,
    opts?: { contextMode?: 'in_person' | 'phone'; insideActivity?: boolean; deviceOrigin?: 'phone' | 'computer' | 'world' }
  ) => void;
  startDynamicBoysGroupChat: (deviceOrigin?: 'phone' | 'computer') => void;
  startOptInRemoteGroupChat: (deviceOrigin?: 'phone' | 'computer') => void;
  startMixedCampusScene: (preferredSceneId?: string) => void;
  startNgPlusScene: (opts: {
    characterId?: CharacterId;
    contextMode: 'in_person' | 'phone' | 'boys_group';
    deviceOrigin?: 'phone' | 'computer' | 'world';
  }) => void;
  attendSpecialCalendarEvent: (eventId: string) => void;
  planOrDepartJapan: (mode: 'approve_plan' | 'self_fund' | 'depart') => void;
  startGroupScene: (sceneId: string, deviceOrigin?: 'phone' | 'computer') => void;
  checkAndTriggerEnding: () => void;
  startNgPlus: (slotId: string, expectedSlot: SaveSlotRecord | null, sourceSlotId?: string) => Promise<void>;
  toggleAutopilot: (enabled: boolean) => void;
  stepAutopilot: () => void;
  configureAutopilot: (config: Partial<{
    priority: 'balanced' | 'academic' | 'social' | 'gaming' | 'vex_mun';
    reserveFreeMinutes: number;
    freeTimeMode: 'continuous' | 'total';
    sleepBeforeMinute: number;
  }>) => void;
  changeDifficulty: (diff: Difficulty) => void;
  scratchHead: () => void;

  // VN controls
  advanceSceneNode: () => void;
  chooseSceneOption: (originalIndex: number) => void;
  cancelCurrentScene: () => void;
  replaySceneReadOnly: (sceneId: string) => void;
  launchSceneDirectForQa: (sceneId: string) => void;

  // Settings & Assets & QA
  updateSettings: (partial: Partial<AccountMeta['settings']>) => Promise<void>;
  resolveAsset: (logicalKey: string, viewportTier?: ViewportTier) => ResolvedAsset;
  setAssetOverride: (logicalKey: string, url: string | null) => void;
  applyProductionPack: (pack: AssetPackManifest | null) => void;
  setPhaserTextureStats: (metrics: TextureCacheMetrics) => void;
  loadQaScenario: (scenarioId: string) => Promise<void>;
  setDeveloperMode: (enabled: boolean) => void;
  setShowWorldDebug: (enabled: boolean) => void;
  setVnProtoMode: (mode: VnProtoMode, explicit?: boolean) => void;
  mobileStep: (dc: number, dr: number) => void;
}

export type VnProtoMode = 'classic' | 'aokana' | 'senren';

function hasUrlVnProtoOverride(): boolean {
  if (typeof window === 'undefined') return false;
  return new URLSearchParams(window.location.search).has('vnProto');
}

function resolveInitialVnProtoMode(): VnProtoMode {
  if (typeof window === 'undefined') return 'aokana';
  const raw = new URLSearchParams(window.location.search).get('vnProto')?.toLowerCase();
  if (raw === 'classic' || raw === '0' || raw === 'false') return 'classic';
  if (raw === 'senren' || raw === '2') return 'senren';
  if (raw === 'aokana' || raw === '1' || raw === 'true') return 'aokana';
  return 'aokana';
}

function syncSound(meta: AccountMeta) {
  soundEngine.configure(
    meta.settings.muted,
    meta.settings.audioVolume,
    meta.settings.bgmVolume ?? 0.55
  );
}

function syncBgmFromState(state: {
  route: 'landing' | 'play';
  playScreen: 'invite' | 'menu' | 'world';
  gameState: GameState | null;
  accountMeta: AccountMeta;
  activeModal: string;
}) {
  const gs = state.gameState;
  const theme = resolvePresentationTheme(
    gs?.virtualMinute ?? 420,
    gs?.inJapan ?? false,
    state.accountMeta.settings.presentationThemeMode ?? 'follow_time'
  );
  const activeSceneCat = gs?.activeScene ? SCENES_BY_ID[gs.activeScene.sceneId]?.category ?? 'dialogue' : null;
  const ctx = soundEngine.resolveBgmContext({
    route: state.route,
    playScreen: state.playScreen,
    mapId: gs?.currentMapId,
    timeTheme: theme.timeTheme,
    inJapan: gs?.inJapan,
    activeSceneCategory: activeSceneCat,
    activeModal: state.activeModal
  });
  soundEngine.transitionBgm(ctx);
}

export const useGameStore = create<GameStoreState>((set, get) => {
  const reportProtectedSaveError = (error: unknown) => {
    if (error instanceof SaveSlotChangedError) {
      get().pushToast('槽位已變更。請重新查看存檔再試一次。', 'warning');
      void get().refreshSlotsAndSocial();
    } else {
      get().pushToast('無法寫入存檔，請再試一次。', 'error');
    }
  };

  const applyCoreCommand = (
    fn: (state: GameState, meta: AccountMeta) => { result: CommandResult; meta: AccountMeta },
    options?: { openSleepReport?: boolean; receiptInPanel?: boolean }
  ) => {
    const { gameState, accountMeta } = get();
    if (!gameState) return;
    const { result, meta } = fn(gameState, accountMeta);

    // Sync unlocked endings & CGs on real gameplay commits
    let nextMeta = meta;
    const completedIds = Object.keys(result.state.completedScenes);
    const endingIds = completedIds.filter((id) => SCENES_BY_ID[id]?.category === 'endings');
    if (endingIds.length > 0) {
      const mergedEndings = Array.from(new Set([...nextMeta.unlockedEndings, ...endingIds]));
      const hasMajorEnd = mergedEndings.some((id) => SCENES_BY_ID[id]?.endingType !== 'global_bad');
      nextMeta = {
        ...nextMeta,
        unlockedEndings: mergedEndings,
        ngPlusUnlocked: nextMeta.ngPlusUnlocked || hasMajorEnd
      };
    }

    // Also add CG keys for completed scenes into galleryCgIds
    const newlyUnlockedCgs = completedIds
      .map((id) => `cg/${id}.webp`)
      .filter((cgKey) => Boolean(ASSET_REGISTRY.entries[cgKey]) && !nextMeta.galleryCgIds.includes(cgKey));
    if (newlyUnlockedCgs.length > 0) {
      nextMeta = {
        ...nextMeta,
        galleryCgIds: [...nextMeta.galleryCgIds, ...newlyUnlockedCgs]
      };
    }

    const prevMet = new Set(gameState.metCharacterIds ?? ['melody']);
    const newlyMet = result.state.activeScene?.replayMode
      ? undefined
      : (result.state.metCharacterIds ?? []).find((id) => !prevMet.has(id));

    set((s) => ({
      gameState: result.state,
      accountMeta: nextMeta,
      pendingIntroCharacterId: newlyMet ?? s.pendingIntroCharacterId
    }));

    if (result.ok) {
      soundEngine.playSuccess();
      const memoryId = result.newlyAwardedMemoryId;
      if (memoryId) {
        get().pushToast(MEMORIES_BY_ID[memoryId]?.name ?? result.message, 'success', {
          kind: 'memory',
          assetKey: `memory.${memoryId}`
        });
      } else if (!options?.openSleepReport && !options?.receiptInPanel) {
        get().pushToast(localizeAutopilotSuggestion(result.message), 'success');
      }
    } else {
      soundEngine.playError();
      get().pushToast(localizeAutopilotSuggestion(result.message), 'warning');
    }
    if (!options?.openSleepReport) {
      for (const n of result.notifications.slice(0, 3)) {
        get().pushToast(localizeAutopilotSuggestion(n), 'info');
      }
    }
    const achievements = ACHIEVEMENTS_CONFIG.filter((a) => result.unlockedAchievements?.includes(a.id));
    if (achievements.length > 0) {
      get().pushToast(achievements.map((a) => a.name).join('、'), 'success', { kind: 'achievement' });
    }
    if (options?.openSleepReport && result.ok) {
      // Never leave sleep/interaction dialog open across sleep->dream->morning transition (B2)
      set({
        activeModal: result.state.activeScene ? 'none' : 'sleep_report',
        interactionTarget: null
      });
    } else if (result.state.activeScene) {
      const curModal = get().activeModal;
      if (curModal === 'interaction' || curModal === 'character_select') {
        set({ activeModal: 'none', interactionTarget: null });
      }
    }

    // Autosave asynchronously (skip if active slot is a locked replayable bookmark)
    const activeSlotRec = get().slots.find((s) => s.slotId === get().activeSlotId);
    const isProtectedBookmark = Boolean(activeSlotRec?.state.replayableBookmark || result.state.replayableBookmark);
    if (nextMeta.settings.autoSaveEnabled && result.ok && !isProtectedBookmark) {
      void get().saveToSlot(get().activeSlotId);
    }
    const uid = get().user?.userId ?? 'local_guest';
    void cloud.saves.saveAccountMeta(uid, nextMeta);
  };

  return {
    route: typeof window !== 'undefined' && window.location.pathname.includes('/play') ? 'play' : 'landing',
    playScreen: 'invite',
    initialized: false,
    user: null,
    activeSlotId: 'slot_1',
    menuNgPlusSourceSlotId: null,
    menuInitialView: 'slots',
    savedEnding: null,
    savingEnding: false,
    startingNgPlus: false,
    slots: [],
    checkpoints: [],
    corruptBackups: [],
    activeDeviceId: 'device_a',
    pendingSyncConflict: null,
    friends: [],
    feed: [],
    leaderboard: [],
    leaderboardCategory: 'rizz',
    leaderboardScope: 'global',

    gameState: null,
    accountMeta: createDefaultAccountMeta(),

    activeModal: 'none',
    phoneInitialApp: null,
    computerInitialApp: null,
    lastPhoneApp: 'home',
    selectedThreadId: 'boys_group',
    worldRenderTick: 0,
    interactionTarget: null,
    nearbyInteraction: null,
    rightRailCollapsed: false,
    cameraMode: 'auto',
    cameraZoomOffset: 0,
    cameraControlTick: 0,
    confirmDialog: null,
    toasts: [],
    pendingIntroCharacterId: null,
    seenFeatureGuides: {},
    pendingUnlockQueue: [],
    activeFeatureGuide: null,
    newUnlockedFeatures: {},

    developerMode:
      typeof window !== 'undefined' && window.localStorage.getItem('hsiabo_dev_mode') === 'true',
    showWorldDebug: false,
    vnProtoMode: resolveInitialVnProtoMode(),

    assetOverrides: {},
    assetTick: 0,
    productionPack: DEFAULT_PRODUCTION_PACK,
    phaserTextureStats: {
      count: 0,
      loadedKeys: [],
      estimatedDecodedBytes: 0,
      estimatedDecodedMb: 0,
      cacheHits: 0,
      cacheMisses: 0,
      evictions: 0,
      failedLoads: 0
    },

    initApp: async () => {
      if (get().initialized) return;
      if (typeof window !== 'undefined' && typeof fetch === 'function') {
        try {
          const resp = await fetch('./assets/production-pack.json', { cache: 'no-cache' });
          if (resp.ok) {
            const pack = (await resp.json()) as AssetPackManifest;
            if (pack && typeof pack === 'object' && pack.entries) {
              gameAssetResolver.applyProductionPack(pack);
              set({ productionPack: pack });
            }
          }
        } catch {
          // Keep bundled DEFAULT_PRODUCTION_PACK
        }
      }
      let user = await cloud.auth.getCurrentUser();
      const deviceId = (await cloud.sync.getActiveDeviceId()) as 'device_a' | 'device_b';
      if (!user) {
        user = await cloud.auth.signInAsGuest();
      }
      const meta = await cloud.saves.getAccountMeta(user.userId);
      syncSound(meta);
      const slots = await cloud.saves.listSlots(user.userId);
      const backups = await cloud.saves.listCorruptBackups();
      set({
        initialized: true,
        user,
        accountMeta: meta,
        vnProtoMode: hasUrlVnProtoOverride()
          ? get().vnProtoMode
          : meta.settings.vnPresentationMode ?? 'aokana',
        slots,
        corruptBackups: backups,
        activeDeviceId: deviceId,
        playScreen: user.inviteRedeemed ? 'menu' : 'invite'
      });
      await get().refreshSlotsAndSocial();
    },

    navigateTo: (route) => {
      if (typeof window !== 'undefined') {
        const target = route === 'play' ? '/play' : '/';
        if (window.location.pathname !== target) {
          window.history.pushState({}, '', target);
        }
      }
      set({ route });
    },

    setPlayScreen: (playScreen) => set({ playScreen }),

    pushToast: (text, tone = 'info', reward) => {
      const id = `toast_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`;
      set((s) => ({
        toasts: [...s.toasts.slice(-3), { id, text, tone, reward }]
      }));
      setTimeout(() => {
        get().dismissToast(id);
      }, reward ? 6200 : 4200);
    },

    dismissToast: (id) =>
      set((s) => ({ toasts: s.toasts.filter((t) => t.id !== id) })),

    signInAsGuest: async () => {
      const user = await cloud.auth.signInAsGuest();
      const meta = await cloud.saves.getAccountMeta(user.userId);
      syncSound(meta);
      set({
        user,
        accountMeta: meta,
        vnProtoMode: hasUrlVnProtoOverride()
          ? get().vnProtoMode
          : meta.settings.vnPresentationMode ?? 'aokana',
        playScreen: 'menu'
      });
      await get().refreshSlotsAndSocial();
      get().pushToast('已切換為本機訪客模式（Local Only）', 'info');
    },

    signInPreviewProfile: async (profileId) => {
      const user = await cloud.auth.signInLocalPreviewProfile(profileId);
      const meta = await cloud.saves.getAccountMeta(user.userId);
      syncSound(meta);
      set({
        user,
        accountMeta: meta,
        vnProtoMode: hasUrlVnProtoOverride()
          ? get().vnProtoMode
          : meta.settings.vnPresentationMode ?? 'aokana',
        gameState: null,
        playScreen: user.inviteRedeemed ? 'menu' : 'invite'
      });
      await get().refreshSlotsAndSocial();
      get().pushToast(`已登入本地預覽帳號：${user.displayName}`, 'success');
    },

    linkGuestSaves: async (profileId) => {
      const res = await cloud.auth.linkGuestSavesToProfile(profileId);
      const meta = await cloud.saves.getAccountMeta(res.user.userId);
      set({
        user: res.user,
        accountMeta: meta,
        vnProtoMode: hasUrlVnProtoOverride()
          ? get().vnProtoMode
          : meta.settings.vnPresentationMode ?? 'aokana',
        playScreen: res.user.inviteRedeemed ? 'menu' : 'invite'
      });
      await get().refreshSlotsAndSocial();
      get().pushToast(
        `已將訪客存檔匯入 ${res.importedSlotIds.length} 個新槽位（未覆蓋既有進度）`,
        'success'
      );
    },

    signOutUser: async () => {
      await cloud.auth.signOut();
      const guest = await cloud.auth.signInAsGuest();
      const meta = await cloud.saves.getAccountMeta(guest.userId);
      set({
        user: guest,
        accountMeta: meta,
        gameState: null,
        activeModal: 'none',
        playScreen: 'invite'
      });
      await get().refreshSlotsAndSocial();
      get().pushToast('已登出並隱藏帳號私密進度', 'info');
    },

    redeemInviteCode: async (code) => {
      const uid = get().user?.userId ?? 'local_guest';
      const res = await cloud.invite.redeemCode(code, uid);
      if (res.ok && get().user) {
        set({
          user: { ...get().user!, inviteRedeemed: true },
          playScreen: 'menu'
        });
      }
      return res;
    },

    refreshSlotsAndSocial: async () => {
      const uid = get().user?.userId ?? 'local_guest';
      const [slots, backups, friends, feed, leaderboard] = await Promise.all([
        cloud.saves.listSlots(uid),
        cloud.saves.listCorruptBackups(),
        cloud.social.listFriends(uid),
        cloud.social.listFeed(uid, 'all'),
        cloud.social.listLeaderboard(uid, get().leaderboardCategory, get().leaderboardScope)
      ]);
      const activeSlotId = get().activeSlotId;
      const checkpoints = await cloud.saves.listCheckpoints(uid, activeSlotId);
      if ((get().user?.userId ?? 'local_guest') !== uid) return;
      set((s) => ({
        slots, corruptBackups: backups, friends, feed, leaderboard,
        ...(s.activeSlotId === activeSlotId && {
          checkpoints: checkpoints.filter((cp) => cp.state.timelineId === s.gameState?.timelineId)
        })
      }));
    },

    startNewGame: async (opts) => {
      const uid = get().user?.userId ?? 'local_guest';
      const slotId = opts?.slotId ?? 'slot_1';
      const fresh = createNewGameState({
        name: opts?.name ?? `時間線 ${slotId.replace('slot_', '#')}`,
        difficulty: opts?.difficulty ?? 'normal',
        fictionalRomanceEnabled: opts?.fictionalRomanceEnabled ?? false,
        giaFictionalPeerApproved: opts?.giaFictionalPeerApproved ?? false,
        startWithIntroScene: true
      });
      fresh.flags['day1_tutorial_enabled'] = true;
      // Enter the opening VN scene immediately and clear transient menu toasts;
      // persist slot and refresh secondary lists asynchronously without blocking the first frame.
      set({
        activeSlotId: slotId,
        gameState: fresh,
        route: 'play',
        playScreen: 'world',
        activeModal: 'none',
        toasts: [],
        seenFeatureGuides: {},
        pendingUnlockQueue: [],
        activeFeatureGuide: null,
        newUnlockedFeatures: {}
      });
      syncBgmFromState({
        route: 'play',
        playScreen: 'world',
        gameState: fresh,
        accountMeta: get().accountMeta,
        activeModal: 'none'
      });
      void cloud.saves.saveSlot(uid, slotId, fresh).then(() => get().refreshSlotsAndSocial());
      if (!fresh.activeScene) {
        get().pushToast('新時間線已建立！歡迎來到 Hsiabo 的日常。', 'success');
      }
    },

    loadFromSlot: async (slotId) => {
      const uid = get().user?.userId ?? 'local_guest';
      const rec = await cloud.saves.loadSlot(uid, slotId);
      if (!rec) {
        get().pushToast('找不到該槽位存檔', 'error');
        return;
      }
      const cps = await cloud.saves.listCheckpoints(uid, slotId);
      let savedGuides: Record<string, boolean> = {};
      if (typeof window !== 'undefined' && rec.state.timelineId) {
        try {
          const raw = window.localStorage.getItem(`hsiabo_guides_${rec.state.timelineId}`);
          if (raw) savedGuides = JSON.parse(raw) as Record<string, boolean>;
        } catch {
          savedGuides = {};
        }
      }
      // Legacy save migration: Gia unlocks after first VEX, and clear premature Big J Day-1 DM
      const migratedState = { ...rec.state };
      const giaUnlocked =
        Boolean(migratedState.completedScenes?.['common.11']) ||
        Object.keys(migratedState.completedScenes ?? {}).some((sid) => sid.startsWith('gia.')) ||
        ((migratedState.messages?.threads?.dm_gia?.messages?.length ?? 0) > 0);
      const rawMet = Array.isArray(migratedState.metCharacterIds)
        ? [...migratedState.metCharacterIds]
        : ['melody'];
      const existingMet = rawMet.filter((id) => id !== 'gia' || giaUnlocked);
      if (!existingMet.includes('melody')) existingMet.unshift('melody');
      if (giaUnlocked && !existingMet.includes('gia')) existingMet.push('gia');
      migratedState.metCharacterIds = existingMet;

      const bigJMet = existingMet.includes('big_j');
      const melody02Done = Boolean(migratedState.completedScenes?.['melody.route.02']);
      if (!bigJMet && !melody02Done && migratedState.messages?.threads?.dm_big_j) {
        const prevThread = migratedState.messages.threads.dm_big_j;
        const filteredMsgs = (prevThread.messages ?? []).filter((m) => m.id !== 'm_init_big_j');
        if (filteredMsgs.length !== (prevThread.messages ?? []).length) {
          migratedState.messages = {
            ...migratedState.messages,
            threads: {
              ...migratedState.messages.threads,
              dm_big_j: {
                ...prevThread,
                messages: filteredMsgs,
                unreadCount: filteredMsgs.length === 0 ? 0 : prevThread.unreadCount
              }
            }
          };
        }
      }

      set({
        activeSlotId: slotId,
        gameState: migratedState,
        checkpoints: cps.filter((cp) => cp.state.timelineId === migratedState.timelineId),
        route: 'play',
        playScreen: 'world',
        activeModal: 'none',
        seenFeatureGuides: savedGuides,
        pendingUnlockQueue: [],
        activeFeatureGuide: null,
        newUnlockedFeatures: {}
      });
      const theme = resolvePresentationTheme(
        rec.state.virtualMinute,
        rec.state.inJapan,
        get().accountMeta.settings.presentationThemeMode ?? 'follow_time'
      );
      soundEngine.handleSaveLoadTransition(
        soundEngine.resolveBgmContext({
          route: 'play',
          playScreen: 'world',
          mapId: rec.state.currentMapId,
          timeTheme: theme.timeTheme,
          inJapan: rec.state.inJapan
        })
      );
      get().pushToast(`已載入：${rec.name} (Day ${rec.dayIndex})`, 'success');
    },

    saveToSlot: async (slotId) => {
      const { user, gameState, activeSlotId } = get();
      if (!gameState) return;
      const uid = user?.userId ?? 'local_guest';
      const targetSlot = slotId ?? activeSlotId;
      await cloud.saves.saveSlot(uid, targetSlot, gameState);
      await get().refreshSlotsAndSocial();
    },

    saveReplayableBookmark: async (targetSlotId, label) => {
      const { user, gameState, slots } = get();
      if (!gameState) {
        return { ok: false, message: '目前沒有進行中的存檔可建立重播書籤。' };
      }
      const uid = user?.userId ?? 'local_guest';
      const freeSlot = SLOT_IDS.find((id) => !slots.some((s) => s.slotId === id));
      const destSlot = targetSlotId ?? freeSlot;
      if (!destSlot) {
        const msg = '10 個存檔槽位已滿，請先刪除一個槽位，或在「存檔與讀取」手動鎖定現有槽位。';
        get().pushToast(msg, 'warning');
        return { ok: false, message: msg };
      }
      const day = getDayIndex(gameState.virtualMinute);
      const hh = String(Math.floor((gameState.virtualMinute % 1440) / 60)).padStart(2, '0');
      const mm = String(gameState.virtualMinute % 60).padStart(2, '0');
      const defaultName = `重播書籤 D${day} ${hh}:${mm}`;
      const snapshot = createReplayableSnapshot(gameState, {
        name: label?.trim() || defaultName,
        reopenWorldline: true
      });
      await cloud.saves.saveSlot(uid, destSlot, snapshot);
      await get().refreshSlotsAndSocial();
      const slotNum = destSlot.replace('slot_', '#');
      const msg = `已建立可重播手動存檔「${snapshot.name}」（槽位 ${slotNum}，已鎖定防自動覆寫）`;
      get().pushToast(msg, 'success');
      return { ok: true, slotId: destSlot, message: msg };
    },

    toggleSlotReplayable: async (slotId) => {
      const uid = get().user?.userId ?? 'local_guest';
      const rec = await cloud.saves.loadSlot(uid, slotId);
      if (!rec) return;
      const nextLocked = !rec.state.replayableBookmark;
      const nextState: GameState = nextLocked
        ? createReplayableSnapshot(rec.state, { name: rec.name, reopenWorldline: true })
        : { ...rec.state, replayableBookmark: false };
      await cloud.saves.saveSlot(uid, slotId, nextState);
      if (get().activeSlotId === slotId && get().gameState) {
        set({ gameState: { ...get().gameState!, replayableBookmark: nextLocked } });
      }
      await get().refreshSlotsAndSocial();
      get().pushToast(
        nextLocked
          ? `已鎖定「${rec.name}」為可重播存檔（自動存檔不會覆寫）`
          : `已解除「${rec.name}」的重播鎖定`,
        'info'
      );
    },

    replayFromSlot: async (sourceSlotId, destinationSlotId) => {
      const uid = get().user?.userId ?? 'local_guest';
      const rec = await cloud.saves.loadSlot(uid, sourceSlotId);
      if (!rec) {
        get().pushToast('找不到該槽位存檔', 'error');
        return;
      }
      const slots = get().slots;
      const branched = branchFromReplayableSave(rec.state, { reopenWorldline: true });
      const freeSlot = SLOT_IDS.find((id) => id !== sourceSlotId && !slots.some((s) => s.slotId === id));
      const targetSlot = destinationSlotId && destinationSlotId !== sourceSlotId ? destinationSlotId : freeSlot;

      if (targetSlot) {
        await cloud.saves.saveSlot(uid, targetSlot, branched);
        await get().refreshSlotsAndSocial();
        await get().loadFromSlot(targetSlot);
        get().pushToast(
          `已從「${rec.name}」（Day ${rec.dayIndex}）開啟新續玩進度至槽位 ${targetSlot.replace('slot_', '#')}，原存檔完整保留！`,
          'success'
        );
      } else {
        // All 10 slots full: run in memory from the reopened branch while keeping sourceSlotId untouched
        set({
          activeSlotId: sourceSlotId,
          gameState: { ...branched, replayableBookmark: true },
          route: 'play',
          playScreen: 'world',
          activeModal: 'none',
          pendingUnlockQueue: [],
          activeFeatureGuide: null,
          newUnlockedFeatures: {}
        });
        get().pushToast(
          `已從「${rec.name}」（Day ${rec.dayIndex}）開始重玩（10 槽已滿，原存檔受保護不自動覆寫，需要保存請手動覆蓋其他槽位）`,
          'info'
        );
      }
    },

    continueAfterEnding: async () => {
      const gs = get().gameState;
      if (!gs) return;
      const reopened: GameState = {
        ...gs,
        worldlineEnded: false,
        activeScene: null,
        flags: { ...gs.flags, continued_after_ending: true }
      };
      set({
        gameState: reopened,
        activeModal: 'none',
        playScreen: 'world'
      });
      const activeSlotRec = get().slots.find((s) => s.slotId === get().activeSlotId);
      if (!activeSlotRec?.state.replayableBookmark) {
        await get().saveToSlot(get().activeSlotId);
      }
      get().pushToast(`已回到第 ${getDayIndex(reopened.virtualMinute)} 天，可繼續探索或接續未來新增劇情！`, 'success');
    },

    renameSaveSlot: async (slotId, name) => {
      const uid = get().user?.userId ?? 'local_guest';
      await cloud.saves.renameSlot(uid, slotId, name);
      if (get().activeSlotId === slotId && get().gameState) {
        set({ gameState: { ...get().gameState!, name } });
      }
      await get().refreshSlotsAndSocial();
    },

    deleteSaveSlot: async (slotId) => {
      const uid = get().user?.userId ?? 'local_guest';
      const target = get().slots.find((s) => s.slotId === slotId);
      await cloud.saves.deleteSlot(uid, slotId);
      if (typeof window !== 'undefined' && target?.timelineId) {
        try {
          window.localStorage.removeItem(`hsiabo_guides_${target.timelineId}`);
        } catch {
          // ignore storage errors
        }
      }
      if (get().activeSlotId === slotId) {
        set({ gameState: null, checkpoints: [] });
      }
      await get().refreshSlotsAndSocial();
      get().pushToast(
        target ? `已刪除存檔「${target.name}」` : `已刪除槽位 ${slotId.replace('slot_', '#')}`,
        'info'
      );
    },

    deleteAllSaveSlots: async () => {
      const uid = get().user?.userId ?? 'local_guest';
      const existing = [...get().slots];
      if (existing.length === 0) return;
      for (const slot of existing) {
        await cloud.saves.deleteSlot(uid, slot.slotId);
        if (typeof window !== 'undefined' && slot.timelineId) {
          try {
            window.localStorage.removeItem(`hsiabo_guides_${slot.timelineId}`);
          } catch {
            // ignore storage errors
          }
        }
      }
      set({ gameState: null, checkpoints: [] });
      await get().refreshSlotsAndSocial();
      get().pushToast(`已清除全部 ${existing.length} 筆存檔`, 'info');
    },

    createManualCheckpoint: async (label) => {
      const { user, gameState, activeSlotId } = get();
      if (!gameState) return;
      const uid = user?.userId ?? 'local_guest';
      await cloud.saves.createCheckpoint(uid, activeSlotId, label, gameState);
      await get().refreshSlotsAndSocial();
      get().pushToast(`已建立存檔檢查點：${label}`, 'success');
    },

    restoreCheckpoint: async (cp, expectedSlot) => {
      const uid = get().user?.userId ?? 'local_guest';
      try {
        await cloud.saves.saveSlot(uid, cp.slotId, cp.state, { expectedSlot });
      } catch (error) {
        reportProtectedSaveError(error);
        return;
      }
      set({
        activeSlotId: cp.slotId,
        gameState: cp.state,
        activeModal: 'none',
        playScreen: 'world'
      });
      get().pushToast(`已回溯至檢查點：${cp.label}`, 'success');
      void get().refreshSlotsAndSocial();
    },

    exportCurrentSave: () => {
      const { gameState } = get();
      if (!gameState) return null;
      return exportSaveJson(gameState);
    },

    importSaveFromText: async (slotId, jsonText) => {
      const uid = get().user?.userId ?? 'local_guest';
      const res = importSaveJson(jsonText);
      if (!res.ok || !res.state) {
        await cloud.saves.saveCorruptBackup(res.error ?? '匯入失敗', jsonText);
        await get().refreshSlotsAndSocial();
        return {
          ok: false,
          message: `${res.error ?? '存檔驗證失敗'}（已自動保留至損壞備份區）`
        };
      }
      await cloud.saves.saveSlot(uid, slotId, res.state);
      await get().refreshSlotsAndSocial();
      return { ok: true, message: `成功匯入存檔至 ${slotId}！` };
    },

    switchPreviewDevice: async (deviceId) => {
      await cloud.sync.setActiveDeviceId(deviceId);
      set({ activeDeviceId: deviceId });
      get().pushToast(`目前模擬裝置已切換為 ${deviceId.toUpperCase()}`, 'info');
    },

    pushToPreviewCloud: async () => {
      const { user, activeSlotId, gameState } = get();
      if (!user || !gameState) return;
      const res = await cloud.sync.pushSlotRevision(
        user.userId,
        activeSlotId,
        gameState,
        `req_${Date.now()}_${Math.random()}`
      );
      if (res.status === 'conflict' && res.conflict) {
        set({ pendingSyncConflict: res.conflict, activeModal: 'conflict' });
        get().pushToast(res.message, 'warning');
      } else if (res.status === 'synced') {
        const syncedState: GameState = {
          ...gameState,
          revision: res.newHeadRevision ?? gameState.revision,
          baseRevision: res.newHeadRevision ?? gameState.baseRevision
        };
        set({ gameState: syncedState });
        await get().refreshSlotsAndSocial();
        get().pushToast(res.message, 'success');
      } else {
        get().pushToast(res.message, 'warning');
      }
    },

    simulateDivergentDeviceEdit: async () => {
      const { user, activeSlotId, gameState } = get();
      if (!user || !gameState || user.isGuest) {
        get().pushToast('請先登入「預覽帳號 A」再模擬裝置 A/B 版本衝突', 'warning');
        return;
      }
      // Device B pushes ahead first
      await cloud.sync.setActiveDeviceId('device_b');
      const remoteAheadState: GameState = {
        ...gameState,
        virtualMinute: gameState.virtualMinute + 60,
        player: { ...gameState.player, rizz: gameState.player.rizz + 5 },
        revision: gameState.baseRevision + 1
      };
      await cloud.sync.pushSlotRevision(
        user.userId,
        activeSlotId,
        remoteAheadState,
        `sim_b_${Date.now()}`
      );
      // Switch back to Device A with stale baseRevision
      await cloud.sync.setActiveDeviceId('device_a');
      set({ activeDeviceId: 'device_a' });
      const res = await cloud.sync.pushSlotRevision(
        user.userId,
        activeSlotId,
        { ...gameState, virtualMinute: gameState.virtualMinute + 30 },
        `sim_a_${Date.now()}`
      );
      if (res.status === 'conflict' && res.conflict) {
        set({ pendingSyncConflict: res.conflict, activeModal: 'conflict' });
        get().pushToast('已重現裝置 A/B 存檔分歧衝突，請選擇保留或雙邊分支', 'warning');
      }
    },

    resolveSyncConflict: async (resolution) => {
      const { user, pendingSyncConflict } = get();
      if (!user || !pendingSyncConflict) return;
      const res = await cloud.sync.resolveConflict(user.userId, pendingSyncConflict, resolution);
      await get().loadFromSlot(pendingSyncConflict.slotId);
      await get().refreshSlotsAndSocial();
      set({ pendingSyncConflict: null, activeModal: 'menu' });
      get().pushToast(res.message, 'success');
    },

    sendFriendReq: async (handle) => {
      const uid = get().user?.userId ?? 'local_guest';
      const res = await cloud.social.sendFriendRequest(uid, handle);
      await get().refreshSlotsAndSocial();
      get().pushToast(res.message, res.ok ? 'success' : 'warning');
    },

    respondFriendReq: async (targetUserId, accept) => {
      const uid = get().user?.userId ?? 'local_guest';
      await cloud.social.respondFriendRequest(uid, targetUserId, accept);
      await get().refreshSlotsAndSocial();
    },

    blockFriendUser: async (targetUserId) => {
      const uid = get().user?.userId ?? 'local_guest';
      await cloud.social.blockUser(uid, targetUserId);
      await get().refreshSlotsAndSocial();
      get().pushToast('已封鎖該預覽帳號', 'info');
    },

    reportFriendUser: async (targetUserId, reason) => {
      const uid = get().user?.userId ?? 'local_guest';
      const res = await cloud.social.reportUser(uid, targetUserId, reason);
      get().pushToast(res.message, 'info');
    },

    shareAchievementToFeed: async (achievementId, name) => {
      const uid = get().user?.userId ?? 'local_guest';
      const res = await cloud.social.shareAchievement(uid, achievementId, name);
      await get().refreshSlotsAndSocial();
      get().pushToast(res.message, res.ok ? 'success' : 'warning');
    },

    setLeaderboardFilter: async (cat, scope) => {
      const uid = get().user?.userId ?? 'local_guest';
      const rows = await cloud.social.listLeaderboard(uid, cat, scope);
      set({ leaderboardCategory: cat, leaderboardScope: scope, leaderboard: rows });
    },

    openModal: (modal, opts) => {
      soundEngine.playClick();
      set((s) => ({
        activeModal: modal,
        menuNgPlusSourceSlotId: modal === 'menu' ? opts?.ngPlusSourceSlotId ?? null : null,
        menuInitialView: modal === 'menu' ? (opts?.ngPlusSourceSlotId ? 'ng_plus' : opts?.menuView ?? 'slots') : 'slots',
        phoneInitialApp: opts?.phoneApp ?? null,
        computerInitialApp: opts?.computerApp ?? null,
        lastPhoneApp: modal === 'phone' && opts?.phoneApp ? opts.phoneApp : s.lastPhoneApp
      }));
    },

    toggleModal: (modal) => {
      soundEngine.playClick();
      set((s) => {
        const closing = s.activeModal === modal;
        return {
          activeModal: closing ? 'none' : modal,
          menuNgPlusSourceSlotId: null,
          menuInitialView: 'slots',
          playScreen: closing && !s.gameState && s.playScreen === 'world' ? 'menu' : s.playScreen,
          phoneInitialApp: null,
          computerInitialApp: null,
          interactionTarget: closing ? null : s.interactionTarget,
          worldRenderTick: closing ? s.worldRenderTick + 1 : s.worldRenderTick
        };
      });
    },

    closeModal: () => {
      soundEngine.playClick();
      set((s) => ({
        activeModal: 'none',
        menuNgPlusSourceSlotId: null,
        menuInitialView: 'slots',
        playScreen: s.menuNgPlusSourceSlotId || (!s.gameState && s.playScreen === 'world') ? 'menu' : s.playScreen,
        interactionTarget: null,
        worldRenderTick: s.worldRenderTick + 1
      }));
    },

    setLastPhoneApp: (lastPhoneApp) => set({ lastPhoneApp }),
    setSelectedThreadId: (selectedThreadId) => set({ selectedThreadId }),

    markThreadRead: (threadId) => {
      const { gameState, accountMeta } = get();
      if (!gameState) return;
      const th = gameState.messages.threads[threadId];
      if (!th || (th.unreadCount === 0 && th.lastReadMinute === gameState.virtualMinute)) return;
      const { result, meta } = markMessageThreadRead(gameState, accountMeta, threadId);
      if (result.ok) {
        set({ gameState: result.state, accountMeta: meta });
        const activeSlotRec = get().slots.find((s) => s.slotId === get().activeSlotId);
        if (meta.settings.autoSaveEnabled && !activeSlotRec?.state.replayableBookmark && !result.state.replayableBookmark) {
          void get().saveToSlot(get().activeSlotId);
        }
      }
    },

    quickSaveCurrent: async () => {
      const gs = get().gameState;
      if (!gs) return;
      await get().saveToSlot(get().activeSlotId);
      const slotLabel = get().activeSlotId.replace('slot_', '槽位 #');
      get().pushToast(`快速存檔完成（${slotLabel} · Day ${getDayIndex(gs.virtualMinute)}）`, 'success');
    },

    quickLoadCurrent: async () => {
      await get().loadFromSlot(get().activeSlotId);
    },

    toggleRightRail: () => set((s) => ({ rightRailCollapsed: !s.rightRailCollapsed })),
    setCameraMode: (cameraMode) =>
      set((s) => ({ cameraMode, cameraControlTick: s.cameraControlTick + 1 })),
    nudgeCameraZoom: (delta) =>
      set((s) => ({
        cameraZoomOffset: Math.max(-0.45, Math.min(0.8, Number((s.cameraZoomOffset + delta).toFixed(2)))),
        cameraControlTick: s.cameraControlTick + 1
      })),
    resetCameraView: () =>
      set((s) => ({
        cameraMode: 'auto',
        cameraZoomOffset: 0,
        cameraControlTick: s.cameraControlTick + 1
      })),
    openConfirmDialog: (confirmDialog) => set({ confirmDialog }),
    closeConfirmDialog: () => set({ confirmDialog: null }),
    setInteractionTarget: (interactionTarget) => set({ interactionTarget }),
    setNearbyInteraction: (nearbyInteraction) => set({ nearbyInteraction }),
    dismissIntroCard: () => set({ pendingIntroCharacterId: null }),

    notifyLockedFeature: (featureId, customHint) => {
      soundEngine.playError();
      const def = FEATURE_GATES[featureId];
      const msg = customHint ?? def?.lockedHint ?? '繼續推進劇情即可解鎖此功能。';
      get().pushToast(`🔒 ${msg}`, 'warning');
    },

    queueFeatureUnlock: (featureId) => {
      set((s) => {
        if (s.seenFeatureGuides[featureId]) return s;
        const alreadyQueued = s.pendingUnlockQueue.includes(featureId);
        return {
          pendingUnlockQueue: alreadyQueued ? s.pendingUnlockQueue : [...s.pendingUnlockQueue, featureId],
          newUnlockedFeatures: { ...s.newUnlockedFeatures, [featureId]: true }
        };
      });
    },

    dismissUnlockBanner: (featureId) => {
      set((s) => ({
        pendingUnlockQueue: featureId
          ? s.pendingUnlockQueue.filter((id) => id !== featureId)
          : s.pendingUnlockQueue.slice(1)
      }));
    },

    openFeatureGuide: (featureId) => {
      const def = FEATURE_GATES[featureId];
      if (!def || def.guideSteps.length === 0) return;
      soundEngine.playClick();
      const timelineId = get().gameState?.timelineId;
      set((s) => {
        const nextSeen = { ...s.seenFeatureGuides, [featureId]: true };
        if (typeof window !== 'undefined' && timelineId) {
          try {
            window.localStorage.setItem(`hsiabo_guides_${timelineId}`, JSON.stringify(nextSeen));
          } catch {
            // ignore quota errors
          }
        }
        const nextNew = { ...s.newUnlockedFeatures };
        delete nextNew[featureId];
        return {
          activeFeatureGuide: featureId,
          seenFeatureGuides: nextSeen,
          newUnlockedFeatures: nextNew,
          pendingUnlockQueue: s.pendingUnlockQueue.filter((id) => id !== featureId)
        };
      });
    },

    closeFeatureGuide: () => {
      soundEngine.playClick();
      set({ activeFeatureGuide: null });
    },

    triggerFirstUseGuideIfNeeded: (featureId) => {
      const { gameState, accountMeta, developerMode, seenFeatureGuides, activeFeatureGuide } = get();
      if (!gameState || developerMode || activeFeatureGuide) return;
      if (seenFeatureGuides[featureId]) {
        get().markFeatureNewSeen(featureId);
        return;
      }
      if (!isFeatureUnlocked(featureId, gameState, accountMeta, false)) return;
      const def = FEATURE_GATES[featureId];
      if (!def || def.guideSteps.length === 0) return;
      get().openFeatureGuide(featureId);
    },

    markFeatureNewSeen: (featureId) => {
      set((s) => {
        if (!s.newUnlockedFeatures[featureId]) return s;
        const nextNew = { ...s.newUnlockedFeatures };
        delete nextNew[featureId];
        return { newUnlockedFeatures: nextNew };
      });
    },

    updatePlayerPosition: (cell, facing) => {
      const gs = get().gameState;
      if (!gs) return;
      set({ gameState: setPlayerPositionInMap(gs, cell, facing) });
    },

    moveToMap: (mapId, spawnCell, isPortal) => {
      soundEngine.playDoor();
      applyCoreCommand((s, m) => movePlayerToMap(s, m, mapId, spawnCell, { isPortalWalk: isPortal }));
      set({ activeModal: 'none', interactionTarget: null });
      syncBgmFromState({
        route: get().route,
        playScreen: get().playScreen,
        gameState: get().gameState,
        accountMeta: get().accountMeta,
        activeModal: 'none'
      });
    },

    waitTime: (minutes) => applyCoreCommand((s, m) => waitMinutes(s, m, minutes)),

    attendClass: (eventId) => {
      const gs = get().gameState;
      if (!gs) return;
      const day = getDayIndex(gs.virtualMinute);
      const ev = getEventsForDay(gs, day).find((e) => e.id === eventId);
      if (!ev) return;
      soundEngine.playBell();
      applyCoreCommand((s, m) => attendClassAction(s, m, ev));
    },

    advanceCampusSchedule: () => applyCoreCommand(advanceCampusScheduleAction),
    passCampusStop: (eventId) => applyCoreCommand((s, m) => passCampusScheduleStop(s, m, eventId)),
    chooseFirstLunch: (choice) => applyCoreCommand((s, m) => chooseFirstLunchAction(s, m, choice)),
    dismissFirstDayGuide: () => applyCoreCommand(dismissFirstDayGuideAction),
    setDayOneTutorialFlag: (flag, value) => {
      const state = get().gameState;
      if (!state || state.flags[`day1_tutorial_${flag}`] === value) return;
      set({ gameState: { ...state, flags: {
        ...state.flags,
        [`day1_tutorial_${flag}`]: value,
        ...(flag === 'skipped' && value ? { first_day_guide_dismissed: true } : {})
      } } });
      const activeSlotRec = get().slots.find((s) => s.slotId === get().activeSlotId);
      if (get().accountMeta.settings.autoSaveEnabled && !activeSlotRec?.state.replayableBookmark && !state.replayableBookmark) void get().saveToSlot(get().activeSlotId);
    },

    commitRizz: (payload) => applyCoreCommand((s, m) => commitRizzResult(s, m, payload)),
    startVocabQuiz: (opts) => {
      applyCoreCommand((s, m) =>
        startVocabQuizAction(s, m, {
          ...opts,
          untimed: m.settings.untimedVocab
        })
      );
      set({ activeModal: 'vocab' });
    },
    answerVocabAskBehind: (choice) => applyCoreCommand((s, m) => resolveVocabAskBehind(s, m, choice)),
    submitVocabQuiz: (answers, isGraded) =>
      applyCoreCommand((s, m) => submitVocabQuizAction(s, m, answers, isGraded)),
    workAnnotation: (minutes, optionIndex, autoStudy) =>
      applyCoreCommand((s, m) =>
        workAnnotationAction(s, m, { minutes, selectedOptionIndex: optionIndex, autoStudy })
      ),
    submitAnnotation: () => applyCoreCommand((s, m) => submitAnnotationAction(s, m)),
    secretStudy: (minutes) => applyCoreCommand((s, m) => secretStudyAction(s, m, minutes)),
    vexPrep: (focus) => applyCoreCommand((s, m) => vexPrepAction(s, m, focus)),
    commitVexMatch: (payload) => applyCoreCommand((s, m) => commitVexMatchAction(s, m, payload)),
    performMun: (action) => applyCoreCommand((s, m) => munAction(s, m, action)),
    playHsrDaily: () => applyCoreCommand((s, m) => hsrDailyAction(s, m)),
    playHsr648: () => applyCoreCommand((s, m) => hsrSimulated648Action(s, m)),
    eatMeal: (cost, options) => applyCoreCommand((s, m) => eatMealAction(s, m, cost), options),
    restNap: () => applyCoreCommand((s, m) => restNapAction(s, m)),
    sleepMorning: () => applyCoreCommand((s, m) => sleepUntilMorningAction(s, m), { openSleepReport: true }),
    bookOuting: (payload) => applyCoreCommand((s, m) => bookOutingOrDateAction(s, m, payload)),
    executeBooking: (bookingId) => applyCoreCommand((s, m) => executeBookingAction(s, m, bookingId)),
    cancelOrRescheduleBooking: (bookingId, newSlot) =>
      applyCoreCommand((s, m) => cancelOrRescheduleBookingAction(s, m, bookingId, newSlot)),
    declineCalendarEvent: (eventId) =>
      applyCoreCommand((s, m) => declineCalendarEventAction(s, m, eventId)),
    rescheduleCalendarEvent: (eventId, newDay, newMinute) =>
      applyCoreCommand((s, m) => rescheduleCalendarEventAction(s, m, eventId, newDay, newMinute)),
    talkToNpc: (charId, kind, contextMode, deviceOrigin) => {
      const gs = get().gameState;
      if (gs && contextMode === 'phone' && (deviceOrigin === 'phone' || deviceOrigin === 'computer')) {
        const chk = canUseMessagingOnDevice(gs, deviceOrigin);
        if (!chk.allowed) {
          get().pushToast(chk.reason ?? '目前無法使用手機傳訊，請改用筆電。', 'warning');
          return;
        }
      }
      applyCoreCommand((s, m) => talkToNpcAction(s, m, charId, kind, contextMode));
    },
    startOptionalArcChapter: (sceneId, opts) => {
      const gs = get().gameState;
      if (gs && opts?.contextMode === 'phone' && (opts.deviceOrigin === 'phone' || opts.deviceOrigin === 'computer')) {
        const chk = canUseMessagingOnDevice(gs, opts.deviceOrigin);
        if (!chk.allowed) {
          get().pushToast(chk.reason ?? '目前無法使用手機傳訊，請改用筆電。', 'warning');
          return;
        }
      }
      applyCoreCommand((s, m) => startOptionalArcChapterAction(s, m, sceneId, opts));
    },
    startDynamicBoysGroupChat: (deviceOrigin) => {
      const gs = get().gameState;
      if (gs && (deviceOrigin === 'phone' || deviceOrigin === 'computer')) {
        const chk = canUseMessagingOnDevice(gs, deviceOrigin);
        if (!chk.allowed) {
          get().pushToast(chk.reason ?? '目前無法使用手機傳訊，請改用筆電。', 'warning');
          return;
        }
      }
      applyCoreCommand((s, m) => startDynamicBoysGroupChatAction(s, m));
    },
    startOptInRemoteGroupChat: (deviceOrigin) => {
      const gs = get().gameState;
      if (gs && (deviceOrigin === 'phone' || deviceOrigin === 'computer')) {
        const chk = canUseMessagingOnDevice(gs, deviceOrigin);
        if (!chk.allowed) {
          get().pushToast(chk.reason ?? '目前無法使用手機傳訊，請改用筆電。', 'warning');
          return;
        }
      }
      applyCoreCommand((s, m) => startOptInRemoteGroupChatAction(s, m));
    },
    startMixedCampusScene: (preferredSceneId) =>
      applyCoreCommand((s, m) => startMixedCampusSceneAction(s, m, preferredSceneId)),
    startNgPlusScene: (opts) => {
      const gs = get().gameState;
      if (gs && (opts.deviceOrigin === 'phone' || opts.deviceOrigin === 'computer')) {
        const chk = canUseMessagingOnDevice(gs, opts.deviceOrigin);
        if (!chk.allowed) {
          get().pushToast(chk.reason ?? '目前無法使用手機傳訊，請改用筆電。', 'warning');
          return;
        }
      }
      applyCoreCommand((s, m) => startNgPlusSceneAction(s, m, opts));
    },
    attendSpecialCalendarEvent: (eventId) =>
      applyCoreCommand((s, m) => attendSpecialCalendarEventAction(s, m, eventId)),
    planOrDepartJapan: (mode: 'approve_plan' | 'self_fund' | 'depart') => applyCoreCommand((s, m) => planOrDepartJapanAction(s, m, mode)),
    startGroupScene: (sceneId, deviceOrigin) => {
      const gs = get().gameState;
      if (gs && (deviceOrigin === 'phone' || deviceOrigin === 'computer')) {
        const chk = canUseMessagingOnDevice(gs, deviceOrigin);
        if (!chk.allowed) {
          get().pushToast(chk.reason ?? '目前無法使用手機傳訊，請改用筆電。', 'warning');
          return;
        }
      }
      applyCoreCommand((s, m) => startGroupSceneAction(s, m, sceneId));
    },
    checkAndTriggerEnding: () => applyCoreCommand((s, m) => triggerAnyEligibleEnding(s, m)),
    startNgPlus: async (slotId, expectedSlot, sourceSlotId) => {
      const { user, gameState, accountMeta, activeSlotId, startingNgPlus } = get();
      if (startingNgPlus) return;
      if (slotId === (sourceSlotId ?? activeSlotId)) {
        get().pushToast('請選擇其他槽位，保留本次輪迴的原存檔。', 'warning');
        return;
      }
      const uid = user?.userId ?? 'local_guest';
      set({ startingNgPlus: true });
      try {
        const source = sourceSlotId ? (await cloud.saves.loadSlot(uid, sourceSlotId))?.state : gameState;
        if (!source || source.activeScene?.replayMode) {
          get().pushToast('請先選擇可接續的通關存檔。', 'warning');
          return;
        }
        const { result, meta } = createNgPlusFromState(source, accountMeta);
        if (!result.ok) {
          get().pushToast(result.message, 'warning');
          return;
        }
        const saved = await cloud.saves.saveSlot(uid, slotId, result.state, { expectedSlot });
        set({
          gameState: saved.state,
          accountMeta: meta,
          activeSlotId: slotId,
          checkpoints: [],
          activeModal: 'none',
          menuNgPlusSourceSlotId: null,
          pendingIntroCharacterId: null,
          playScreen: 'world'
        });
        get().pushToast(result.message, 'success');
        void get().refreshSlotsAndSocial();
        void cloud.saves.saveAccountMeta(uid, meta).catch(() => {
          get().pushToast('新輪迴已儲存，圖鑑狀態暫時無法更新。', 'warning');
        });
      } catch (error) {
        reportProtectedSaveError(error);
      } finally {
        set({ startingNgPlus: false });
      }
    },
    toggleAutopilot: (enabled) => {
      const gs = get().gameState;
      if (!gs) return;
      set({
        gameState: {
          ...gs,
          autopilot: { ...gs.autopilot, enabled, pauseReason: null }
        }
      });
    },
    stepAutopilot: () => applyCoreCommand((s, m) => stepAutopilotAction(s, m)),
    configureAutopilot: (config) => applyCoreCommand((s, m) => configureAutopilotAction(s, m, config)),
    changeDifficulty: (diff) => applyCoreCommand((s, m) => setDifficultyAction(s, m, diff)),
    scratchHead: () => applyCoreCommand((s, m) => applyScratchHeadCosmetic(s, m)),

    advanceSceneNode: () => {
      const { gameState: gs, activeSlotId, user, savingEnding, accountMeta } = get();
      if (!gs || !gs.activeScene || savingEnding) return;
      soundEngine.playPage();
      const prevMet = new Set(gs.metCharacterIds ?? ['melody']);
      const res = advanceActiveScene(gs);
      const newlyMet = gs.activeScene.replayMode
        ? undefined
        : (res.state.metCharacterIds ?? []).find((id) => !prevMet.has(id));
      if (newlyMet) {
        soundEngine.playSuccess();
      }
      if (res.committed) {
        if (res.unlockedEndings.length > 0) {
          const sceneId = res.unlockedEndings[0];
          const uid = user?.userId ?? 'local_guest';
          const unlockNgPlus = accountMeta.ngPlusUnlocked ||
            res.unlockedEndings.some((id) => SCENES_BY_ID[id]?.endingType !== 'global_bad');
          set({ savingEnding: true });
          void cloud.saves.saveEnding(uid, activeSlotId, res.state, res.unlockedEndings, unlockNgPlus)
            .then(({ slot, meta }) => {
              set((s) => ({
                gameState: slot.state,
                accountMeta: meta,
                slots: SLOT_IDS.map((id) => id === slot.slotId ? slot : s.slots.find((item) => item.slotId === id))
                  .filter((item): item is SaveSlotRecord => item !== undefined),
                activeModal: 'ending_summary',
                savedEnding: { sceneId, slotId: slot.slotId, dayIndex: slot.dayIndex },
                pendingIntroCharacterId: null
              }));
              soundEngine.playSuccess();
              void get().refreshSlotsAndSocial();
            })
            .catch(reportProtectedSaveError)
            .finally(() => set({ savingEnding: false }));
          return;
        }
        set((s) => ({
          gameState: res.state,
          activeModal: !res.state.activeScene && !gs.activeScene?.replayMode &&
            gs.activeScene?.sceneId === gs.daySummary.lastDreamSceneId &&
            gs.daySummary.day === getDayIndex(gs.virtualMinute)
            ? 'sleep_report'
            : s.activeModal,
          pendingIntroCharacterId: newlyMet ?? s.pendingIntroCharacterId
        }));
        const activeSlotRec = get().slots.find((s) => s.slotId === get().activeSlotId);
        if (get().accountMeta.settings.autoSaveEnabled && !activeSlotRec?.state.replayableBookmark && !res.state.replayableBookmark) {
          void get().saveToSlot(get().activeSlotId);
        }
      } else {
        set((s) => ({
          gameState: res.state,
          pendingIntroCharacterId: newlyMet ?? s.pendingIntroCharacterId
        }));
      }
    },

    chooseSceneOption: (originalIndex) => {
      const gs = get().gameState;
      if (!gs || !gs.activeScene) return;
      soundEngine.playClick();
      const prevMet = new Set(gs.metCharacterIds ?? ['melody']);
      const res = selectActiveSceneChoice(gs, originalIndex);
      if (res.ok) {
        const newlyMet = gs.activeScene.replayMode
          ? undefined
          : (res.state.metCharacterIds ?? []).find((id) => !prevMet.has(id));
        if (newlyMet) {
          soundEngine.playSuccess();
        }
        set((s) => ({
          gameState: res.state,
          pendingIntroCharacterId: newlyMet ?? s.pendingIntroCharacterId
        }));
        const activeSlotRec = get().slots.find((s) => s.slotId === get().activeSlotId);
        if (get().accountMeta.settings.autoSaveEnabled && !activeSlotRec?.state.replayableBookmark && !res.state.replayableBookmark) {
          void get().saveToSlot(get().activeSlotId);
        }
      }
    },

    cancelCurrentScene: () => {
      const gs = get().gameState;
      if (!gs || !gs.activeScene) return;
      set({ gameState: cancelActiveScene(gs) });
    },

    replaySceneReadOnly: (sceneId) => {
      const gs = get().gameState ?? createNewGameState({ startWithIntroScene: false });
      const res = startScene(gs, sceneId, {
        replayMode: true,
        sourceTrigger: 'gallery_replay'
      });
      if (res.started) {
        set({ gameState: res.state, activeModal: 'none', playScreen: 'world' });
      }
    },

    launchSceneDirectForQa: (sceneId) => {
      const gs = get().gameState ?? createNewGameState({ startWithIntroScene: false });
      const res = startScene(gs, sceneId, {
        replayMode: true,
        sourceTrigger: 'qa_browser'
      });
      if (res.started) {
        set({ gameState: res.state, activeModal: 'none', playScreen: 'world' });
      }
    },

    updateSettings: async (partial) => {
      const uid = get().user?.userId ?? 'local_guest';
      const nextMeta: AccountMeta = {
        ...get().accountMeta,
        settings: {
          ...get().accountMeta.settings,
          ...partial
        }
      };
      syncSound(nextMeta);
      await cloud.saves.saveAccountMeta(uid, nextMeta);
      set((s) => ({
        accountMeta: nextMeta,
        assetTick: partial.preferGreybox !== undefined ? s.assetTick + 1 : s.assetTick
      }));
    },

    resolveAsset: (logicalKey, viewportTier) => {
      const { accountMeta, assetOverrides } = get();
      return gameAssetResolver.resolve(logicalKey, {
        preferGreybox: accountMeta.settings.preferGreybox,
        overrides: assetOverrides,
        viewportTier
      });
    },

    setAssetOverride: (logicalKey, url) => {
      set((s) => {
        const next = { ...s.assetOverrides };
        if (url === null) {
          delete next[logicalKey];
        } else {
          next[logicalKey] = url;
        }
        return { assetOverrides: next, assetTick: s.assetTick + 1 };
      });
      get().pushToast(
        url ? `已套用本地資源替換：${logicalKey}` : `已還原預設 Placeholder：${logicalKey}`,
        'info'
      );
    },

    applyProductionPack: (pack) => {
      const nextPack = pack ?? DEFAULT_PRODUCTION_PACK;
      gameAssetResolver.applyProductionPack(nextPack);
      set((s) => ({ productionPack: nextPack, assetTick: s.assetTick + 1 }));
    },

    setPhaserTextureStats: (phaserTextureStats) => set({ phaserTextureStats }),

    loadQaScenario: async (scenarioId) => {
      let s = createNewGameState({
        name: `QA 測試場景 (${scenarioId})`,
        fictionalRomanceEnabled: true,
        giaFictionalPeerApproved: true,
        startWithIntroScene: false
      });
      s.qaConfig.isQaFixture = true;
      s.completedScenes['common.01'] = { count: 1, firstDay: 1, lastDay: 1 };
      s.completedScenes['common.02'] = { count: 1, firstDay: 1, lastDay: 1 };
      s.completedScenes['common.03'] = { count: 1, firstDay: 1, lastDay: 1 };
      s.completedScenes['common.04'] = { count: 1, firstDay: 2, lastDay: 2 };

      if (scenarioId === 'day6_vex') {
        s.virtualMinute = 5 * 1440 + 540; // Day 6 09:00
        s.currentMapId = 'vex_venue';
        s.playerCell = [6, 8];
      } else if (scenarioId === 'day7_mun') {
        s.virtualMinute = 6 * 1440 + 780; // Day 7 13:00
        s.completedScenes['common.11'] = { count: 1, firstDay: 6, lastDay: 6 };
        s.completedScenes['jj.route.01'] = { count: 1, firstDay: 6, lastDay: 6 };
        s.currentMapId = 'classroom';
      } else if (scenarioId === 'day16_war1') {
        s.virtualMinute = 15 * 1440 + 1200; // Day 16 20:00
        s.currentMapId = 'bedroom';
      } else if (scenarioId === 'day20_mun_unprepared') {
        s.virtualMinute = 19 * 1440 + 480; // Day 20 08:00
        s.flags['jj.mun_accepted'] = true;
        s.munState.registered = true;
        s.munState.paperSubmitted = false;
        s.currentMapId = 'mun_venue';
      } else if (scenarioId === 'day20_mun_prepared') {
        s.virtualMinute = 19 * 1440 + 480;
        s.flags['jj.mun_accepted'] = true;
        s.munState.registered = true;
        s.munState.paperProgress = 100;
        s.munState.paperSubmitted = true;
        s.munState.speechPracticed = true;
        s.resources.mun_readiness = 75;
        s.resources.mun_teamwork = 75;
        s.completedScenes['jj.mun.02'] = { count: 1, firstDay: 10, lastDay: 10 };
        s.completedScenes['jj.mun.03'] = { count: 1, firstDay: 17, lastDay: 17 };
        s.currentMapId = 'mun_venue';
      } else if (scenarioId === 'japan_trip') {
        s.virtualMinute = 25 * 1440 + 600;
        s.japanPlanApproved = true;
        s.japanBudgetArranged = true;
        s.inJapan = true;
        s.japanDepartDay = 26;
        s.japanReturnDay = 31;
        s.currentMapId = 'japan_riverside';
        s.completedScenes['big_j.route.05'] = { count: 1, firstDay: 23, lastDay: 23 };
        s.completedScenes['melody.route.05'] = { count: 1, firstDay: 23, lastDay: 23 };
      } else if (scenarioId === 'fictional_romance_ready') {
        s.virtualMinute = 24 * 1440 + 960;
        s.currentMapId = 'classroom';
        for (const c of ['qvb', 'big_c', 'big_a', 'gia', 'jj', 'big_j', 'melody'] as const) {
          s.relationships[c].familiarity = 45;
          s.relationships[c].trust = 45;
          s.relationships[c].affection = 10;
          s.relationships[c].rawStage = 'mutual_interest';
          s.flags[`${c}.romance_interest_confirmed`] = true;
        }
      }

      const uid = get().user?.userId ?? 'local_guest';
      await cloud.saves.saveSlot(uid, 'slot_10', s);
      await get().refreshSlotsAndSocial();
      set({
        activeSlotId: 'slot_10',
        gameState: s,
        route: 'play',
        playScreen: 'world',
        activeModal: 'none'
      });
      get().pushToast(`已載入 QA 夾具：${scenarioId}（存於 Slot 10）`, 'info');
    },

    setDeveloperMode: (enabled) => {
      if (typeof window !== 'undefined') {
        window.localStorage.setItem('hsiabo_dev_mode', enabled ? 'true' : 'false');
      }
      set({
        developerMode: enabled,
        showWorldDebug: enabled ? get().showWorldDebug : false
      });
      get().pushToast(enabled ? '已開啟開發者模式 (Developer Mode)' : '已切換回一般玩家模式', 'info');
    },

    setShowWorldDebug: (enabled) => set({ showWorldDebug: enabled }),

    setVnProtoMode: (mode, explicit = true) => {
      set({ vnProtoMode: mode });
      if (explicit) {
        void get().updateSettings({
          vnPresentationMode: mode,
          vnPresentationModeExplicit: true
        });
      }
    },

    mobileStep: (dc, dr) => {
      if (typeof window !== 'undefined') {
        const fn = (window as unknown as { __HSIABO_MOVE_STEP__?: (c: number, r: number) => void })
          .__HSIABO_MOVE_STEP__;
        fn?.(dc, dr);
      }
    }
  };
});

export { ALL_SCENES, MEMORIES_BY_ID, getNpcSchedules, applyMemoryGiftAcceptance };

if (typeof window !== 'undefined') {
  const win = window as unknown as Record<string, unknown>;
  win.__HSIABO_APPLY_ASSET_PACK__ = (pack: AssetPackManifest | null) => {
    useGameStore.getState().applyProductionPack(pack);
  };
  win.__HSIABO_SET_DEV_MODE__ = (enabled: boolean) => {
    if (typeof window !== 'undefined') {
      window.localStorage.setItem('hsiabo_dev_mode', enabled ? 'true' : 'false');
    }
    useGameStore.setState({
      developerMode: enabled,
      showWorldDebug: enabled ? useGameStore.getState().showWorldDebug : false
    });
  };
  win.__HSIABO_SET_VN_PROTO__ = (mode: VnProtoMode) => {
    useGameStore.getState().setVnProtoMode(mode, false);
  };
  win.__HSIABO_AUDIO_TELEMETRY__ = () => soundEngine.getTelemetry();
  win.__HSIABO_ASSET_TELEMETRY__ = () => ({
    productionPackEntries: Object.keys(useGameStore.getState().productionPack?.entries ?? {}).length,
    phaserTextureStats: useGameStore.getState().phaserTextureStats,
    missingDiagnostics: gameAssetResolver.getMissingDiagnostics()
  });
}
