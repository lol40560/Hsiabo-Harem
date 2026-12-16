import {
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
  applyMemoryGiftAcceptance,
  applyScratchHeadCosmetic,
  attendClassAction,
  bookOutingOrDateAction,
  canUseMessagingOnDevice,
  cancelActiveScene,
  cancelOrRescheduleBookingAction,
  commitRizzResult,
  commitVexMatchAction,
  configureAutopilotAction,
  createDefaultAccountMeta,
  createNewGameState,
  createNgPlusFromState,
  declineCalendarEventAction,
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
  pushToast: (text: string, tone?: ToastItem['tone']) => void;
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
  renameSaveSlot: (slotId: string, name: string) => Promise<void>;
  deleteSaveSlot: (slotId: string) => Promise<void>;
  createManualCheckpoint: (label: string) => Promise<void>;
  restoreCheckpoint: (cp: CheckpointRecord) => Promise<void>;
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
  openModal: (modal: ModalId, opts?: { phoneApp?: string; computerApp?: string }) => void;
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

  // World & Gameplay Commands
  updatePlayerPosition: (cell: [number, number], facing: Facing) => void;
  moveToMap: (mapId: string, spawnCell: [number, number], isPortal?: boolean) => void;
  waitTime: (minutes: number) => void;
  attendClass: (eventId: string) => void;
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
  eatMeal: (cost?: number) => void;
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
  startNgPlus: () => void;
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
  soundEngine.configure(meta.settings.muted, meta.settings.audioVolume);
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
  const applyCoreCommand = (
    fn: (state: GameState, meta: AccountMeta) => { result: CommandResult; meta: AccountMeta },
    options?: { openSleepReport?: boolean }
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

    set({
      gameState: result.state,
      accountMeta: nextMeta
    });

    if (result.ok) {
      soundEngine.playSuccess();
      get().pushToast(localizeAutopilotSuggestion(result.message), 'success');
    } else {
      soundEngine.playError();
      get().pushToast(localizeAutopilotSuggestion(result.message), 'warning');
    }
    for (const n of result.notifications.slice(0, 3)) {
      get().pushToast(localizeAutopilotSuggestion(n), 'info');
    }
    for (const achId of result.unlockedAchievements ?? []) {
      get().pushToast(`🏆 解鎖成就：${achId}`, 'success');
    }
    if (options?.openSleepReport) {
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

    // Autosave asynchronously
    if (nextMeta.settings.autoSaveEnabled && result.ok) {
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

    pushToast: (text, tone = 'info') => {
      const id = `toast_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`;
      set((s) => ({
        toasts: [...s.toasts.slice(-3), { id, text, tone }]
      }));
      setTimeout(() => {
        get().dismissToast(id);
      }, 4200);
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
      const checkpoints = await cloud.saves.listCheckpoints(uid, get().activeSlotId);
      set({ slots, backups, corruptBackups: backups, friends, feed, leaderboard, checkpoints } as Partial<GameStoreState>);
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
      // Enter the opening VN scene immediately and clear transient menu toasts;
      // persist slot and refresh secondary lists asynchronously without blocking the first frame.
      set({
        activeSlotId: slotId,
        gameState: fresh,
        route: 'play',
        playScreen: 'world',
        activeModal: 'none',
        toasts: []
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
      set({
        activeSlotId: slotId,
        gameState: rec.state,
        checkpoints: cps,
        route: 'play',
        playScreen: 'world',
        activeModal: 'none'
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
      await cloud.saves.deleteSlot(uid, slotId);
      if (get().activeSlotId === slotId) {
        set({ gameState: null });
      }
      await get().refreshSlotsAndSocial();
    },

    createManualCheckpoint: async (label) => {
      const { user, gameState, activeSlotId } = get();
      if (!gameState) return;
      const uid = user?.userId ?? 'local_guest';
      await cloud.saves.createCheckpoint(uid, activeSlotId, label, gameState);
      await get().refreshSlotsAndSocial();
      get().pushToast(`已建立存檔檢查點：${label}`, 'success');
    },

    restoreCheckpoint: async (cp) => {
      const uid = get().user?.userId ?? 'local_guest';
      await cloud.saves.saveSlot(uid, cp.slotId, cp.state);
      set({
        activeSlotId: cp.slotId,
        gameState: cp.state,
        activeModal: 'none',
        playScreen: 'world'
      });
      get().pushToast(`已回溯至檢查點：${cp.label}`, 'success');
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
        if (meta.settings.autoSaveEnabled) {
          void get().saveToSlot(get().activeSlotId);
        }
      }
    },

    quickSaveCurrent: async () => {
      const gs = get().gameState;
      if (!gs) return;
      await get().saveToSlot(get().activeSlotId);
      get().pushToast(`快速存檔完成（${get().activeSlotId} · Day ${getDayIndex(gs.virtualMinute)}）`, 'success');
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
    eatMeal: (cost) => applyCoreCommand((s, m) => eatMealAction(s, m, cost)),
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
      if (gs && contextMode === 'phone' && deviceOrigin === 'phone') {
        const chk = canUseMessagingOnDevice(gs, 'phone');
        if (!chk.allowed) {
          get().pushToast(chk.reason ?? '目前無法使用手機傳訊，請改用筆電。', 'warning');
          return;
        }
      }
      applyCoreCommand((s, m) => talkToNpcAction(s, m, charId, kind, contextMode));
    },
    startOptionalArcChapter: (sceneId, opts) => {
      const gs = get().gameState;
      if (gs && opts?.contextMode === 'phone' && opts?.deviceOrigin === 'phone') {
        const chk = canUseMessagingOnDevice(gs, 'phone');
        if (!chk.allowed) {
          get().pushToast(chk.reason ?? '目前無法使用手機傳訊，請改用筆電。', 'warning');
          return;
        }
      }
      applyCoreCommand((s, m) => startOptionalArcChapterAction(s, m, sceneId, opts));
    },
    startDynamicBoysGroupChat: (deviceOrigin) => {
      const gs = get().gameState;
      if (gs && deviceOrigin === 'phone') {
        const chk = canUseMessagingOnDevice(gs, 'phone');
        if (!chk.allowed) {
          get().pushToast(chk.reason ?? '目前無法使用手機傳訊，請改用筆電。', 'warning');
          return;
        }
      }
      applyCoreCommand((s, m) => startDynamicBoysGroupChatAction(s, m));
    },
    startOptInRemoteGroupChat: (deviceOrigin) => {
      const gs = get().gameState;
      if (gs && deviceOrigin === 'phone') {
        const chk = canUseMessagingOnDevice(gs, 'phone');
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
      if (gs && opts.deviceOrigin === 'phone') {
        const chk = canUseMessagingOnDevice(gs, 'phone');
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
      if (gs && deviceOrigin === 'phone') {
        const chk = canUseMessagingOnDevice(gs, 'phone');
        if (!chk.allowed) {
          get().pushToast(chk.reason ?? '目前無法使用手機傳訊，請改用筆電。', 'warning');
          return;
        }
      }
      applyCoreCommand((s, m) => startGroupSceneAction(s, m, sceneId));
    },
    checkAndTriggerEnding: () => applyCoreCommand((s, m) => triggerAnyEligibleEnding(s, m)),
    startNgPlus: () => applyCoreCommand((s, m) => createNgPlusFromState(s, m)),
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
      const gs = get().gameState;
      if (!gs || !gs.activeScene) return;
      soundEngine.playPage();
      const res = advanceActiveScene(gs);
      if (res.committed) {
        let nextMeta = get().accountMeta;
        if (res.unlockedEndings.length > 0) {
          const merged = Array.from(new Set([...nextMeta.unlockedEndings, ...res.unlockedEndings]));
          nextMeta = {
            ...nextMeta,
            unlockedEndings: merged,
            ngPlusUnlocked:
              nextMeta.ngPlusUnlocked ||
              merged.some((id) => SCENES_BY_ID[id]?.endingType !== 'global_bad')
          };
          void cloud.saves.saveAccountMeta(get().user?.userId ?? 'local_guest', nextMeta);
        }
        set({ gameState: res.state, accountMeta: nextMeta });
        if (get().accountMeta.settings.autoSaveEnabled) {
          void get().saveToSlot(get().activeSlotId);
        }
      } else {
        set({ gameState: res.state });
      }
    },

    chooseSceneOption: (originalIndex) => {
      const gs = get().gameState;
      if (!gs || !gs.activeScene) return;
      soundEngine.playClick();
      const res = selectActiveSceneChoice(gs, originalIndex);
      if (res.ok) {
        set({ gameState: res.state });
        if (get().accountMeta.settings.autoSaveEnabled) {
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
