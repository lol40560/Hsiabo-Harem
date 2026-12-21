import {
  ALL_SCENES,
  ANNOTATION_PRACTICE_ITEMS,
  BRO_CHARACTER_IDS,
  CHARACTER_BY_ID,
  CORE_ROMANCE_CANDIDATES,
  EXPANSION_SCENE_META,
  GAMEPLAY_CONFIG,
  MEMORIES_BY_ID,
  OUTING_CATALOG,
  SCENES_BY_ID,
  VOCAB_QUESTIONS,
  VOCAB_WORDS,
  VOCAB_WORDS_BY_ID,
  type CharacterId
} from '@hsiabo/content';
import { evaluateAchievements } from './achievements';
import { computeNextAutopilotStep } from './autopilot';
import {
  advanceClockWithBoundaries,
  estimateTravelMinutes,
  evaluateCalendarRequires,
  getEventsForDay,
  previewAction,
  type ResolvedCalendarEvent
} from './calendar';
import {
  formatTimeHHMM,
  getDayIndex,
  getMinuteOfDay,
  getNextWakeMinute,
  getVirtualDateParts,
  toAbsoluteMinute
} from './clock';
import {
  evaluateExpansionSceneEligibility,
  getAvailableCoPresentCampusScenes,
  selectBoysGroupScene,
  selectDreamSceneForNight,
  selectNgPlusScene,
  selectOptInGroupScene,
  selectOutingSceneForBooking,
  selectSpecialEventScene
} from './expansionDispatcher';
import {
  getSegmentsForLongEventDuration,
  SESSION_540M_TOURNAMENT,
  SESSION_60M_PRACTICE_MATCH,
  simulateLongSessionEnergy
} from './longSession';
import { evaluateConditions, startScene } from './narrative';
import { isPhoneSceneContextEligible } from './phoneContext';
import { getNpcSchedules } from './npcSchedule';
import { computeDiminishedRizzGain, computeDiminishedSkillGain } from './progression';
import {
  STORY_APPOINTMENTS, routeBlock,
  applyMemoryGiftAcceptance,
  canAcceptRomanceWith,
  checkAndQueueStageMemoryGift,
  clamp0to100,
  evaluateOutingEligibility,
  getEligibleStageChat,
  getGenericRepeatMultiplier,
  getNextEligibleRouteChapter
} from './relationships';
import { hashString, shuffleWithSeed } from './rng';
import type {
  AccountMeta,
  ActiveQuizSession,
  AutopilotFreeTimeMode,
  AutopilotPriority,
  CommandResult,
  Difficulty,
  Facing,
  GameState,
  PendingBooking,
  RelationshipState
} from './types';

function createInitialRelationship(familiarity: number, trust: number): RelationshipState {
  return {
    familiarity,
    trust,
    affection: 0,
    awkwardness: 0,
    cp: 0,
    rawStage: 'acquaintances',
    lastStageChangeDay: 0,
    lastMajorRouteDay: 0,
    dailyStageChatCount: 0,
    dailyStageChatDay: 0,
    dailyGenericActionCount: 0,
    dailyGenericActionDay: 0,
    birthdayDisclosed: false,
    boundaryViolations: 0,
    repairDeadlineDay: null,
    repairWindowClosed: false,
    repeatedBoundaryConflict: false,
    awardedMemoryStages: [],
    pendingGiftStage: null,
    pendingGiftCandidateId: null
  };
}

export function createDefaultAccountMeta(accountId = 'local_guest'): AccountMeta {
  return {
    accountId,
    schemaVersion: 1,
    galleryCgIds: [],
    unlockedEndings: [],
    unlockedMemoryIds: [],
    unlockedDreamIds: [],
    achievements: [],
    titles: [],
    ngPlusUnlocked: false,
    settings: {
      audioVolume: 0.65,
      muted: false,
      reducedMotion: false,
      textSpeed: 'normal',
      accessibleRizz: false,
      untimedVocab: false,
      preferGreybox: false,
      preferGreyboxExplicit: false,
      autoSaveEnabled: true,
      presentationThemeMode: 'follow_time',
      vnPresentationMode: 'aokana',
      vnPresentationModeExplicit: false
    }
  };
}

export function createNewGameState(options?: {
  timelineId?: string;
  name?: string;
  difficulty?: Difficulty;
  seed?: number;
  fictionalRomanceEnabled?: boolean;
  giaFictionalPeerApproved?: boolean;
  isNgPlus?: boolean;
  ngPlusCount?: number;
  startWithIntroScene?: boolean;
}): GameState {
  const nowIso = new Date().toISOString();
  const seed = options?.seed ?? 20270301;
  const timelineId = options?.timelineId ?? `tl_${Date.now()}_${Math.floor(Math.random() * 1000)}`;
  const difficulty = options?.difficulty ?? 'normal';
  const startDayParts = getVirtualDateParts(420);

  const baseState: GameState = {
    schemaVersion: 1,
    contentVersion: '3.0.0',
    assetVersion: 'greybox-3.0',
    timelineId,
    name: options?.name ?? '新時間線',
    parentTimelineId: null,
    revision: 1,
    baseRevision: 0,
    createdAtIso: nowIso,
    updatedAtIso: nowIso,
    virtualMinute: 420, // Day 1 07:00
    rngSeed: seed,
    rngCounter: 0,
    difficulty,
    isNgPlus: options?.isNgPlus ?? false,
    ngPlusCount: options?.ngPlusCount ?? 0,
    worldlineEnded: false,
    currentMapId: 'bedroom',
    playerCell: [1, 10],
    playerFacing: 'se',
    inJapan: false,
    japanPlanApproved: false,
    japanBudgetArranged: false,
    japanDepartDay: null,
    japanReturnDay: null,
    player: {
      energy: GAMEPLAY_CONFIG.player.initialEnergy,
      rizz: 20,
      cashTwd: GAMEPLAY_CONFIG.player.cashTwd,
      cardSpentThisMonthTwd: 0,
      cardMonthIndex: startDayParts.monthIndexFromStart,
      cardRestricted: false,
      nextAllowanceDay: 10,
      skills: { ...GAMEPLAY_CONFIG.player.skills },
      grades: {
        average: 43,
        literature: 43,
        english: 55,
        math: 75,
        physics: 72,
        chemistry: 70,
        history: 60
      },
      gradeHistory: [
        {
          id: 'init_lit_43',
          day: 1,
          subject: 'literature',
          score: 43,
          source: 'tutorial',
          note: '開學文學測驗（初始範例基準）'
        }
      ],
      secretPrepScore: 0,
      stellarJade: 1600,
      hsrDailyDoneDay: 0,
      hsrCollectionCount: 3,
      fictional648Count: 0,
      last648PurchaseDay: 0,
      walletHistory: [
        {
          id: 'init_cash',
          virtualMinute: 420,
          label: '開學初始零用金',
          amountTwd: GAMEPLAY_CONFIG.player.cashTwd,
          method: 'cash'
        }
      ]
    },
    resources: {
      qvb_mentions: 0,
      vex_morale: 65,
      vex_readiness: 45,
      mun_teamwork: 0,
      mun_readiness: 0
    },
    vexPrep: {
      mechanical: 35,
      autonomous: 30,
      driver: 40,
      team: 35,
      equipment: 40,
      matchesPlayed: 0,
      matchesWon: 0
    },
    munState: {
      registered: false,
      paperProgress: 0,
      paperSubmitted: false,
      speechPracticed: false,
      unpreparedFallbackUsed: false,
      conferenceCompleted: false,
      awardEarned: false
    },
    annotation: {
      activeTaskId: null,
      workMinutesDone: 0,
      baseWorkMinutes: GAMEPLAY_CONFIG.annotation.baseWorkMinutes,
      qualityScore: 50,
      evidenceScore: 50,
      dueDay: null,
      dueMinute: null,
      submitted: false,
      overdueApplied: false,
      weekendMinutesThisWeek: 0,
      weekendWeekIndex: 1,
      practiceIndex: 0,
      completedCount: 0
    },
    vocab: {
      seenWordIds: [],
      wrongWordIds: [],
      masteredWordIds: [],
      quizCount: 0,
      perfectQuizCount: 0,
      lastOutcome: null,
      activeQuiz: null,
      classQuizDoneIds: []
    },
    rizzDoneClassIds: [],
    academicReview: {
      poorPeriodsConsecutive: 0,
      warningIssuedDay: null,
      recoveryDeadlineDay: null,
      attendanceMissedThisWeek: 0,
      attendanceTotalThisWeek: 0,
      lastReviewedWeek: 1
    },
    relationships: {
      hsiabo: createInitialRelationship(100, 100),
      qvb: createInitialRelationship(15, 15),
      big_c: createInitialRelationship(15, 15),
      big_a: createInitialRelationship(15, 15),
      gia: createInitialRelationship(10, 10),
      jj: createInitialRelationship(5, 10),
      big_j: createInitialRelationship(15, 15),
      melody: createInitialRelationship(15, 15)
    },
    metCharacterIds: ['melody'],
    bookings: [],
    attendedOutings: [],
    flags: {
      group_left: false,
      'jj.mun_pending': false,
      'jj.mun_accepted': false,
      'jj.mun_declined': false
    },
    completedScenes: {},
    sceneCooldownUntilDay: {},
    dreamLastShownDay: {},
    lastDreamNightDay: 0,
    completedActionIds: [],
    calendar: {
      settledEventIds: [],
      attendedEventIds: [],
      missedEventIds: [],
      declinedEventIds: [],
      acceptedInvitationIds: [],
      customEvents: [],
      rescheduledOverrides: {},
      lastEvaluatedMinute: 420,
      missedMajorCountByDay: {},
      remindersSeen: []
    },
    activeScene: null,
    messages: {
      groupMembers: ['hsiabo', ...BRO_CHARACTER_IDS],
      groupLeftDay: null,
      war1Day: null,
      war2Day: null,
      threads: {
        boys_group: {
          id: 'boys_group',
          title: '9人男生群組 (The Boys)',
          type: 'group',
          participantIds: ['hsiabo', ...BRO_CHARACTER_IDS],
          unreadCount: 1,
          messages: [
            {
              id: 'm_init_boys',
              senderId: 'bro_01',
              senderName: 'Bro 01',
              text: '開學第一天大家起來沒？我先丟三張物理整理筆記上來，等等教室見 📘',
              virtualMinute: 420,
              isPlayer: false
            }
          ]
        },
        vex_team: {
          id: 'vex_team',
          title: 'VEX 機器人戰隊群',
          type: 'vex',
          participantIds: ['hsiabo', 'bro_01', 'bro_02', 'bro_03'],
          unreadCount: 0,
          messages: [
            {
              id: 'm_init_vex',
              senderId: 'bro_02',
              senderName: 'Bro 02',
              text: '隊長 Hsiabo，週四放學 VEX 實驗室見！週六有練習賽。',
              virtualMinute: 420,
              isPlayer: false
            }
          ]
        },
        dm_qvb: {
          id: 'dm_qvb',
          title: 'Pheona',
          type: 'private',
          participantIds: ['hsiabo', 'qvb'],
          unreadCount: 0,
          messages: []
        },
        dm_big_c: {
          id: 'dm_big_c',
          title: 'Christelle',
          type: 'private',
          participantIds: ['hsiabo', 'big_c'],
          unreadCount: 0,
          messages: []
        },
        dm_big_a: {
          id: 'dm_big_a',
          title: 'Abrielle',
          type: 'private',
          participantIds: ['hsiabo', 'big_a'],
          unreadCount: 0,
          messages: []
        },
        dm_gia: {
          id: 'dm_gia',
          title: 'Gia',
          type: 'private',
          participantIds: ['hsiabo', 'gia'],
          unreadCount: 0,
          messages: []
        },
        dm_jj: {
          id: 'dm_jj',
          title: 'JJ',
          type: 'private',
          participantIds: ['hsiabo', 'jj'],
          unreadCount: 0,
          messages: []
        },
        dm_big_j: {
          id: 'dm_big_j',
          title: 'Jeanelle（日本）',
          type: 'private',
          participantIds: ['hsiabo', 'big_j'],
          unreadCount: 0,
          messages: []
        },
        dm_melody: {
          id: 'dm_melody',
          title: 'Melody（日本）',
          type: 'private',
          participantIds: ['hsiabo', 'melody'],
          unreadCount: 1,
          messages: [
            {
              id: 'm_init_melody',
              senderId: 'melody',
              senderName: 'Melody',
              text: '早。你崩鐵 daily 解了沒？還是又睡著了 HAHAHA\n放假要不要來日本玩？我帶你去吃上次傳給你的那間。',
              virtualMinute: 420,
              isPlayer: false
            }
          ]
        },
        opt_in_group: {
          id: 'opt_in_group',
          title: '跨海小群（Jeanelle · Melody）',
          type: 'group',
          participantIds: ['hsiabo', 'big_j', 'melody'],
          unreadCount: 0,
          messages: []
        }
      }
    },
    inventory: {
      ownedMemoryIds: [],
      shelfPlacements: {}
    },
    hsiabopedia: {
      qvbMentions: 0,
      secretBookMinutes: 0,
      bookDenials: 0,
      annotationMinutesTotal: 0,
      headScratches: 0,
      deadlinesMetOnTime: 0,
      vexWins: 0,
      munConferencesCompleted: 0,
      munAwards: 0,
      maxStellarJade: 1600,
      fictional648Purchases: 0,
      groupWarsCompleted: 0,
      groupRejoins: 0,
      consecutiveBeforeMidnightSleeps: 0,
      lastSleepBeforeMidnightDay: 0,
      consecutiveDaysAllMajorCommitments: 0,
      japanTripsCompleted: 0,
      hsrPlayedTodayDay: 0,
      majorSocialConflictTodayDay: 0,
      weekendMaxAnnotationMinutes: 0
    },
    daySummary: {
      day: 1,
      eventsAttended: [],
      eventsMissed: [],
      notes: ['Day 1 開始：整理書包準備去上學。'],
      lastDreamSceneId: null
    },
    autopilot: {
      enabled: false,
      priority: 'balanced',
      reserveFreeMinutes: GAMEPLAY_CONFIG.autopilot.reserveFreeMinutes,
      freeTimeMode: 'continuous',
      sleepBeforeMinute: GAMEPLAY_CONFIG.autopilot.sleepBeforeMinute,
      pauseReason: null,
      warnings: [],
      plannedQueue: []
    },
    qaConfig: {
      fictionalRomanceEnabled:
        options?.fictionalRomanceEnabled ??
        GAMEPLAY_CONFIG.relationships.fictionalRomanceEnabledReleaseDefault,
      giaFictionalPeerApproved:
        options?.giaFictionalPeerApproved ??
        GAMEPLAY_CONFIG.relationships.giaFictionalPeerApprovedReleaseDefault,
      isQaFixture: false
    },
    expansionDispatch: {
      dailyPoolCounts: {},
      migratedFromContentVersion: null,
      migrationDay: null
    },
    diagnostics: []
  };

  if (options?.startWithIntroScene !== false) {
    const started = startScene(baseState, 'common.01', {
      actionId: 'd01.intro',
      sourceTrigger: 'new_game'
    });
    if (started.started) {
      return {
        ...started.state,
        calendar: {
          ...started.state.calendar,
          attendedEventIds: ['d01.intro'],
          settledEventIds: ['d01.intro']
        }
      };
    }
  }

  return baseState;
}

export { getNpcSchedules };

function finalizeResult(
  prevState: GameState,
  nextState: GameState,
  meta: AccountMeta,
  message: string,
  extraNotifications: string[] = [],
  triggeredSceneId?: string,
  newlyAwardedMemoryId?: string
): { result: CommandResult; meta: AccountMeta } {
  const updatedState: GameState = {
    ...nextState,
    updatedAtIso: new Date().toISOString(),
    revision: prevState.revision + 1
  };
  updatedState.hsiabopedia = {
    ...updatedState.hsiabopedia,
    maxStellarJade: Math.max(updatedState.hsiabopedia.maxStellarJade, updatedState.player.stellarJade)
  };

  const ach = evaluateAchievements(updatedState, meta);
  let nextMeta = ach.meta;
  if (newlyAwardedMemoryId && !nextMeta.unlockedMemoryIds.includes(newlyAwardedMemoryId)) {
    nextMeta = {
      ...nextMeta,
      unlockedMemoryIds: [...nextMeta.unlockedMemoryIds, newlyAwardedMemoryId]
    };
  }

  return {
    meta: nextMeta,
    result: {
      state: updatedState,
      ok: true,
      message,
      triggeredSceneId,
      unlockedAchievements: ach.newlyUnlocked,
      newlyAwardedMemoryId,
      notifications: extraNotifications
    }
  };
}

function adjustEnergy(state: GameState, rawDelta: number): number {
  const mult = GAMEPLAY_CONFIG.difficulty[state.difficulty].energyCost;
  const delta = rawDelta < 0 ? Math.round(rawDelta * mult) : rawDelta;
  return Math.max(0, Math.min(GAMEPLAY_CONFIG.player.energyMax, state.player.energy + delta));
}

function chargeTwd(
  state: GameState,
  amountTwd: number,
  label: string
): { state: GameState; ok: boolean; error?: string; warning?: string } {
  if (amountTwd <= 0) return { state, ok: true };
  if (state.player.cashTwd >= amountTwd) {
    return {
      ok: true,
      state: {
        ...state,
        player: {
          ...state.player,
          cashTwd: state.player.cashTwd - amountTwd,
          walletHistory: [
            {
              id: `tx_${state.virtualMinute}_${state.rngCounter}`,
              virtualMinute: state.virtualMinute,
              label,
              amountTwd: -amountTwd,
              method: 'cash'
            },
            ...state.player.walletHistory.slice(0, 49)
          ]
        }
      }
    };
  }

  const cap = GAMEPLAY_CONFIG.player.monthlyCardBudgetTwd;
  if (!state.player.cardRestricted && state.player.cardSpentThisMonthTwd + amountTwd <= cap) {
    const newSpent = state.player.cardSpentThisMonthTwd + amountTwd;
    const warning =
      newSpent >= cap * GAMEPLAY_CONFIG.player.cardWarningFraction
        ? `模擬副卡本月累計消費 NT$${newSpent}/${cap}，已超過 80% 警戒！`
        : undefined;
    return {
      ok: true,
      warning,
      state: {
        ...state,
        player: {
          ...state.player,
          cardSpentThisMonthTwd: newSpent,
          walletHistory: [
            {
              id: `tx_${state.virtualMinute}_${state.rngCounter}`,
              virtualMinute: state.virtualMinute,
              label: `${label} (模擬副卡)`,
              amountTwd: -amountTwd,
              method: 'card'
            },
            ...state.player.walletHistory.slice(0, 49)
          ]
        }
      }
    };
  }

  return {
    ok: false,
    state,
    error: `現金與模擬副卡額度不足（需要 NT$${amountTwd}）`
  };
}

export function movePlayerToMap(
  state: GameState,
  meta: AccountMeta,
  targetMapId: string,
  spawnCell: [number, number],
  options?: { isPortalWalk?: boolean }
): { result: CommandResult; meta: AccountMeta } {
  if (state.worldlineEnded) {
    return {
      meta,
      result: { state, ok: false, message: '目前時間線已完結，請開啟新遊戲、載入存檔或進入 NG+。', notifications: [] }
    };
  }
  if (targetMapId.startsWith('japan_') !== state.inJapan) return reject(state, meta, '請透過日本行程辦理出發與返台。');
  const travelMin = options?.isPortalWalk ? 0 : estimateTravelMinutes(state.currentMapId, targetMapId);
  let nextState: GameState = {
    ...state,
    currentMapId: targetMapId,
    playerCell: spawnCell
  };

  const notifications: string[] = [];
  if (travelMin > 0) {
    const adv = advanceClockWithBoundaries(nextState, nextState.virtualMinute + travelMin);
    nextState = adv.state;
    notifications.push(...adv.notifications);
  }

  // Trigger common arrival scenes when arriving at school, home, or VEX venue for the first time
  let triggeredSceneId: string | undefined;
  const campusMaps = ['school_gate', 'classroom', 'corridor', 'courtyard'];
  if (
    campusMaps.includes(targetMapId) &&
    !nextState.completedScenes['common.02'] &&
    evaluateConditions(nextState, SCENES_BY_ID['common.02'].conditions)
  ) {
    const started = startScene(nextState, 'common.02', { sourceTrigger: 'school_arrival' });
    if (started.started) {
      nextState = started.state;
      nextState.calendar = {
        ...nextState.calendar,
        attendedEventIds: [...new Set([...nextState.calendar.attendedEventIds, 'd01.arrival'])],
        settledEventIds: [...new Set([...nextState.calendar.settledEventIds, 'd01.arrival'])]
      };
      triggeredSceneId = 'common.02';
    }
  } else if (
    targetMapId === 'bedroom' &&
    nextState.completedScenes['common.02'] &&
    !nextState.completedScenes['common.09'] &&
    getMinuteOfDay(nextState.virtualMinute) >= 950
  ) {
    const started = startScene(nextState, 'common.09', { sourceTrigger: 'home_arrival' });
    if (started.started) {
      nextState = started.state;
      nextState.calendar = {
        ...nextState.calendar,
        attendedEventIds: [...new Set([...nextState.calendar.attendedEventIds, 'd01.home'])],
        settledEventIds: [...new Set([...nextState.calendar.settledEventIds, 'd01.home'])]
      };
      triggeredSceneId = 'common.09';
    }
  } else if (
    targetMapId === 'vex_lab' &&
    nextState.completedScenes['common.02'] &&
    !nextState.completedScenes['common.07b'] &&
    SCENES_BY_ID['common.07b']
  ) {
    const started = startScene(nextState, 'common.07b', { sourceTrigger: 'vex_lab_arrival' });
    if (started.started) {
      nextState = started.state;
      triggeredSceneId = 'common.07b';
    }
  } else if (targetMapId === 'vex_venue' && !nextState.completedScenes['common.11'] &&
    getDayIndex(nextState.virtualMinute) === 6 && getMinuteOfDay(nextState.virtualMinute) >= 480 &&
    getMinuteOfDay(nextState.virtualMinute) < 720) {
    const started = startScene(nextState, 'common.11', { sourceTrigger: 'vex_arrival' });
    if (started.started) {
      nextState = started.state;
      nextState.calendar = {
        ...nextState.calendar,
        attendedEventIds: [...new Set([...nextState.calendar.attendedEventIds, 'd06.scrimmage'])],
        settledEventIds: [...new Set([...nextState.calendar.settledEventIds, 'd06.scrimmage'])]
      };
      triggeredSceneId = 'common.11';
    }
  }

  return finalizeResult(
    state,
    nextState,
    meta,
    travelMin > 0 ? `移動至 ${targetMapId}（交通耗時 ${travelMin} 分鐘）` : `進入 ${targetMapId}`,
    notifications,
    triggeredSceneId
  );
}

export function waitMinutes(
  state: GameState,
  meta: AccountMeta,
  minutes: number
): { result: CommandResult; meta: AccountMeta } {
  const dur = Math.max(1, Math.round(minutes));
  const adv = advanceClockWithBoundaries(state, state.virtualMinute + dur);
  const nextState = startWeekendAssignmentStory(adv.state);
  return finalizeResult(state, nextState, meta, `等待了 ${dur} 分鐘`, adv.notifications, nextState.activeScene?.sceneId);
}

function startWeekendAssignmentStory(state: GameState): GameState {
  const scene = SCENES_BY_ID['common.08'];
  if (
    state.activeScene ||
    state.annotation.activeTaskId !== 'd05.annotation' ||
    state.annotation.submitted ||
    state.completedScenes[scene.id] ||
    !evaluateConditions(state, scene.conditions)
  ) return state;
  return startScene(state, scene.id, { externalTransaction: true }).state;
}

export function getCampusSchedule(state: GameState) {
  const events = getEventsForDay(state, getDayIndex(state.virtualMinute));
  const classes = events.filter((event) => event.kind === 'class');
  const dismissal = classes.at(-1)?.absEndMinute ?? 0;
  const pending = (event: ResolvedCalendarEvent) =>
    !state.calendar.attendedEventIds.includes(event.id) &&
    !state.calendar.missedEventIds.includes(event.id) &&
    !state.calendar.declinedEventIds.includes(event.id) &&
    (event.absEndMinute > state.virtualMinute ||
      (event.durationMinutes === 0 && event.absStartMinute === state.virtualMinute));
  const remainingClasses = classes.filter(pending);
  const stops = events.filter((event) => {
    if (!pending(event) || state.completedActionIds.includes(`campus:passed:${event.id}`)) return false;
    if (!evaluateCalendarRequires(state, event.requires)) return false;
    const guided = ['d06.gia','d06.jj','d07.mun_invite','d08.mun_register','d18.big_j_call','d23.japan_planning','d26.big_j_call'].includes(event.id);
    if (event.id === 'd06.scrimmage' && !state.completedScenes['common.11']) return false;
    if (event.absStartMinute > dismissal && event.id !== 'd05.annotation' && event.kind !== 'appointment' && !guided) return false;
    if (guided && event.sceneId) {
      const scene = SCENES_BY_ID[event.sceneId];
      if (state.completedScenes[event.sceneId] || state.bookings.some(b => b.sceneId === event.sceneId)) return false;
      return !routeBlock({...state, virtualMinute: Math.max(event.absStartMinute,state.virtualMinute)},scene);
    }
    if (event.kind === 'class') {
      return event.quiz && !state.vocab.classQuizDoneIds.includes(event.id);
    }
    if (event.kind === 'task_issued') {
      return event.id === 'd05.annotation' && !state.completedScenes['common.08'];
    }
    if (event.kind === 'free_window') {
      return !events.some((other) => other.kind === 'opportunity' && other.sceneId &&
        other.absStartMinute === event.absStartMinute);
    }
    if (event.kind === 'story' && ['common.01', 'common.02', 'common.09'].includes(event.sceneId ?? '')) {
      return false;
    }
    if (event.sceneId && state.completedScenes[event.sceneId] && event.kind !== 'appointment') return false;
    return ['opportunity', 'notice', 'story'].includes(event.kind)
      ? Boolean(event.sceneId && evaluateConditions(state, SCENES_BY_ID[event.sceneId]?.conditions ?? []))
      : ['fixed', 'invitation', 'appointment'].includes(event.kind);
  });
  const stop = stops[0];
  const canAdvance = remainingClasses.length > 0 || Boolean(stop) ||
    (dismissal > state.virtualMinute && state.currentMapId === 'classroom');
  return { stop, remainingClasses, dismissal, canAdvance };
}

export function advanceCampusScheduleAction(
  state: GameState,
  meta: AccountMeta
): { result: CommandResult; meta: AccountMeta } {
  const { stop, remainingClasses, dismissal, canAdvance } = getCampusSchedule(state);
  if (state.activeScene || state.vocab.activeQuiz || state.worldlineEnded || !canAdvance) {
    return { meta, result: { state, ok: false, message: '目前無法推進校園日程。', notifications: [] } };
  }

  let current = startWeekendAssignmentStory(state);
  let currentMeta = meta;
  const notifications: string[] = [];
  let classCount = 0;
  const target = stop?.absStartMinute ?? dismissal;

  for (const event of remainingClasses) {
    if (current.activeScene || event.absStartMinute >= target) break;
    const travel = estimateTravelMinutes(current.currentMapId, event.location);
    const departure = Math.max(current.virtualMinute, event.absStartMinute - travel);
    if (Math.max(event.absEndMinute, departure + travel + event.durationMinutes) > target) break;

    const waiting = advanceClockWithBoundaries(current, departure);
    current = startWeekendAssignmentStory(waiting.state);
    notifications.push(...waiting.notifications);
    if (current.activeScene) break;
    const attended = attendClassAction(current, currentMeta, event);
    if (!attended.result.ok) return attended;
    current = attended.result.state;
    currentMeta = attended.meta;
    notifications.push(...attended.result.notifications);
    classCount++;
  }

  if (!current.activeScene && current.virtualMinute < target) {
    const waiting = advanceClockWithBoundaries(current, target);
    current = startWeekendAssignmentStory(waiting.state);
    notifications.push(...waiting.notifications);
  }

  // Auto-trigger the scripted Day 1 Pheona introduction at 10:50 instead of pausing for a redundant click
  if (
    !current.activeScene &&
    stop &&
    stop.id === 'd01.notes' &&
    current.virtualMinute >= stop.absStartMinute &&
    !current.completedScenes['common.03']
  ) {
    const attended = attendSpecialCalendarEventAction(current, currentMeta, stop.id);
    if (attended.result.ok) {
      current = attended.result.state;
      currentMeta = attended.meta;
      notifications.push(...attended.result.notifications);
    }
  }

  const summary = classCount > 0 ? `已完成 ${classCount} 堂課。 ` : '';
  const time = formatTimeHHMM(getMinuteOfDay(current.virtualMinute));
  const status = (() => {
    if (current.activeScene) {
      return stop?.id === 'd01.notes' ? '下課時間：Pheona 剛走過來。' : '接下來有一段劇情。';
    }
    if (!stop) {
      return '放學了！可留校聊天、去圖書館，或直接回房間。';
    }
    if (stop.id === 'd01.lunch') {
      return '午休時間：選一個午餐安排，或直接點畫面裡的人聊天。';
    }
    if (stop.kind === 'class' && stop.quiz) {
      return '隨堂單字小考開始，點上方按鈕作答或略過。';
    }
    if (stop.kind === 'free_window') {
      return '午休自由時間：可以逛逛校園或聊天，準備好再繼續上課。';
    }
    if (stop.kind === 'appointment') {
      return '預約活動時間到了，點上方按鈕赴約。';
    }
    return '有一段校園活動，點上方按鈕參與或略過。';
  })();
  return finalizeResult(state, current, currentMeta, `${summary}${time} · ${status}`, notifications, current.activeScene?.sceneId);
}

export function passCampusScheduleStop(
  state: GameState,
  meta: AccountMeta,
  eventId: string
): { result: CommandResult; meta: AccountMeta } {
  const { stop } = getCampusSchedule(state);
  if (state.activeScene || state.vocab.activeQuiz || stop?.id !== eventId || state.virtualMinute < stop.absStartMinute) {
    return { meta, result: { state, ok: false, message: '目前沒有可略過的日程停留點。', notifications: [] } };
  }
  const nextState = {
    ...state,
    completedActionIds: [...state.completedActionIds, `campus:passed:${eventId}`]
  };
  return getCampusSchedule(nextState).canAdvance
    ? advanceCampusScheduleAction(nextState, meta)
    : finalizeResult(state, nextState, meta, '已略過這個停留點。');
}

export function dismissFirstDayGuideAction(state: GameState, meta: AccountMeta) {
  return finalizeResult(
    state,
    { ...state, flags: { ...state.flags, 'first_day_guide_dismissed': true } },
    meta,
    '已關閉第一天提示。'
  );
}

export function chooseFirstLunchAction(
  state: GameState,
  meta: AccountMeta,
  choice: 'pheona' | 'friends' | 'rest'
): { result: CommandResult; meta: AccountMeta } {
  const { stop } = getCampusSchedule(state);
  if (state.activeScene || stop?.id !== 'd01.lunch' || state.virtualMinute < stop.absStartMinute) {
    return { meta, result: { state, ok: false, message: '現在無法安排第一天的午休。', notifications: [] } };
  }

  const meetPheona = () => {
    if (!state.completedScenes['common.03']) {
      return attendSpecialCalendarEventAction(state, meta, 'd01.notes');
    }
    return talkToNpcAction(state, meta, 'qvb', state.completedScenes['qvb.route.01'] ? 'stage_chat' : 'route_next');
  };
  const outcome = choice === 'friends'
    ? attendSpecialCalendarEventAction(state, meta, stop.id)
    : choice === 'rest'
      ? restNapAction(state, meta)
      : meetPheona();
  if (!outcome.result.ok) return outcome;

  const nextState = outcome.result.state;
  if (choice === 'friends') nextState.flags = {...nextState.flags, lunchDay: getDayIndex(state.virtualMinute)};
  const minute = formatTimeHHMM(getMinuteOfDay(nextState.virtualMinute));
  const feedback = choice === 'friends' ? '和朋友一起吃午餐' :
    choice === 'rest' ? outcome.result.message : '找 Pheona 聊聊，接著讀她的劇情';
  return {
    ...outcome,
    result: {
      ...outcome.result,
      state: { ...nextState, completedActionIds: [...nextState.completedActionIds, `campus:passed:${stop.id}`] },
      message: `${minute} · ${feedback}`
    }
  };
}

export function attendClassAction(
  state: GameState,
  meta: AccountMeta,
  event: ResolvedCalendarEvent
): { result: CommandResult; meta: AccountMeta } {
  if (state.calendar.attendedEventIds.includes(event.id)) {
    return {
      meta,
      result: { state, ok: false, message: '這堂課已經上過了，不會重複扣時或重複計分。', notifications: [] }
    };
  }
  if (state.calendar.missedEventIds.includes(event.id) || state.virtualMinute >= event.absEndMinute) {
    return {
      meta,
      result: { state, ok: false, message: '這堂課的下課時間已過，無法補點上課。', notifications: [] }
    };
  }
  const travelMin = estimateTravelMinutes(state.currentMapId, event.location ?? 'classroom');
  if (state.virtualMinute + travelMin < event.absStartMinute - 15) {
    return {
      meta,
      result: {
        state,
        ok: false,
        message: `這堂課尚未開始（${formatTimeHHMM(event.startMinute)} 上課，請於課前 15 分鐘內前往）`,
        notifications: []
      }
    };
  }
  const finishMin = Math.max(
    event.absEndMinute,
    state.virtualMinute + travelMin + event.durationMinutes
  );
  let nextState: GameState = {
    ...state,
    currentMapId: event.location ?? 'classroom'
  };

  const diffEff = GAMEPLAY_CONFIG.difficulty[state.difficulty].studyEfficiency;
  const energyFactor = state.player.energy >= 50 ? 1 : state.player.energy >= 25 ? 0.8 : 0.6;
  const rawSkillGain = Math.max(1, Math.round(1 * diffEff * energyFactor));
  const seedCtr = state.academicReview.attendanceTotalThisWeek + state.calendar.attendedEventIds.length;

  const subj = event.subject ?? 'math';
  const skills = { ...nextState.player.skills };
  let appliedSkillGain = 0;
  if (subj === 'math' || subj === 'physics' || subj === 'chemistry') {
    appliedSkillGain = computeDiminishedSkillGain(skills.stem, rawSkillGain, seedCtr);
    skills.stem = clamp0to100(skills.stem + appliedSkillGain);
  } else if (subj === 'english' || subj === 'vocabulary' || subj === 'history') {
    appliedSkillGain = computeDiminishedSkillGain(skills.english, rawSkillGain, seedCtr);
    skills.english = clamp0to100(skills.english + appliedSkillGain);
  } else {
    appliedSkillGain = computeDiminishedSkillGain(skills.discipline, 1, seedCtr);
    skills.discipline = clamp0to100(skills.discipline + appliedSkillGain);
  }

  // Gentle subject grade reinforcement from attending class (capped so exams/vocab/annotation still matter)
  const grades = { ...nextState.player.grades };
  if (subj === 'math' || subj === 'physics' || subj === 'chemistry' || subj === 'history') {
    const cap = Math.min(92, Math.round(58 + (subj === 'history' ? skills.english : skills.stem) * 0.34));
    if (grades[subj] < cap && seedCtr % 2 === 0) {
      grades[subj] = clamp0to100(grades[subj] + 1);
      grades.average = Math.round(
        (grades.literature + grades.english + grades.math + grades.physics + grades.chemistry + grades.history) / 6
      );
    }
  }

  nextState = {
    ...nextState,
    player: {
      ...nextState.player,
      energy: adjustEnergy(nextState, -GAMEPLAY_CONFIG.actions.class.energyCost),
      skills,
      grades
    },
    academicReview: {
      ...nextState.academicReview,
      attendanceTotalThisWeek: nextState.academicReview.attendanceTotalThisWeek + 1
    },
    calendar: {
      ...nextState.calendar,
      attendedEventIds: [...nextState.calendar.attendedEventIds, event.id],
      settledEventIds: [...nextState.calendar.settledEventIds, event.id]
    }
  };

  const adv = advanceClockWithBoundaries(nextState, finishMin, { justCompletedEventId: event.id });
  nextState = adv.state;
  const notes = [...adv.notifications];

  // Check embedded class overlays (Day 2 Literature 43 -> common.05, Day 3 Rizz -> common.07)
  let triggeredSceneId: string | undefined;
  const day = getDayIndex(state.virtualMinute);
  const overlays = getEventsForDay(nextState, day).filter(
    (e) =>
      e.kind === 'class_overlay' &&
      !nextState.calendar.attendedEventIds.includes(e.id) &&
      e.absStartMinute >= state.virtualMinute &&
      e.absStartMinute <= finishMin
  );
  for (const ov of overlays) {
    nextState.calendar = {
      ...nextState.calendar,
      attendedEventIds: [...nextState.calendar.attendedEventIds, ov.id],
      settledEventIds: [...nextState.calendar.settledEventIds, ov.id]
    };
    if (ov.sceneId && !nextState.completedScenes[ov.sceneId]) {
      const started = startScene(nextState, ov.sceneId, {
        externalTransaction: true,
        sourceTrigger: ov.sceneId === 'common.05' ? 'literature_grade' : 'rizz_tutorial'
      });
      if (started.started) {
        nextState = started.state;
        triggeredSceneId = ov.sceneId;
      }
    }
  }

  nextState = startWeekendAssignmentStory(nextState);
  triggeredSceneId ??= nextState.activeScene?.sceneId;

  return finalizeResult(
    state,
    nextState,
    meta,
    `完成課程：${event.title}（${event.durationMinutes} 分鐘，技能 +${appliedSkillGain}）`,
    notes,
    triggeredSceneId
  );
}

export function commitRizzResult(
  state: GameState,
  meta: AccountMeta,
  payload: {
    classEventId: string;
    targetCharacter: CharacterId;
    score: number;
    misses: number;
    simulated?: boolean;
  }
): { result: CommandResult; meta: AccountMeta } {
  if (state.rizzDoneClassIds.includes(payload.classEventId)) {
    return {
      meta,
      result: { state, ok: false, message: '本堂課已經練習過回頭察看，不能重複領取 Rizz 獎勵。', notifications: [] }
    };
  }
  const mult = GAMEPLAY_CONFIG.difficulty[state.difficulty].rizzReward;
  const baseGain = payload.simulated
    ? Math.max(1, Math.round((payload.score / 25) * 0.7))
    : Math.max(1, Math.round((payload.score / 20) * mult));
  const rawGain = computeDiminishedRizzGain(state.player.rizz, baseGain);

  const nextState: GameState = {
    ...state,
    rizzDoneClassIds: [...state.rizzDoneClassIds, payload.classEventId],
    player: {
      ...state.player,
      energy: adjustEnergy(state, -GAMEPLAY_CONFIG.actions.rizzOverlay.energyCost),
      rizz: Math.min(200, state.player.rizz + rawGain),
      skills: {
        ...state.player.skills,
        social: clamp0to100(
          state.player.skills.social +
            computeDiminishedSkillGain(state.player.skills.social, 1, state.rizzDoneClassIds.length)
        )
      }
    }
  };
  return finalizeResult(
    state,
    nextState,
    meta,
    `完成課堂 Rizz 觀察（得分 ${payload.score}，Rizz +${rawGain}${payload.simulated ? ' · 模擬不計榜' : ''}）`
  );
}

export function buildVocabQuizSession(
  state: GameState,
  options: { classEventId?: string; isGraded: boolean; untimed: boolean }
): ActiveQuizSession {
  const day = getDayIndex(state.virtualMinute);
  const eligibleWords = VOCAB_WORDS.filter((w) => w.gradedEligible);
  const seed = hashString(`${state.rngSeed}:${day}:${state.vocab.quizCount}`);
  const pickedWords = shuffleWithSeed(eligibleWords, seed).slice(0, 10);

  // 5 en_to_zh, 3 zh_to_en, 2 spelling from 10 distinct words
  const questionIds: string[] = [];
  pickedWords.forEach((w, idx) => {
    const qType = idx < 5 ? 'en_to_zh' : idx < 8 ? 'zh_to_en' : 'spelling';
    const q = VOCAB_QUESTIONS.find((item) => item.wordId === w.id && item.type === qType);
    if (q) questionIds.push(q.id);
  });

  // Fictional ask-behind event only once per timeline in classroom quiz
  const askBehindEligible =
    options.isGraded &&
    !state.completedScenes['quiz.refused'] &&
    !state.completedScenes['quiz.helped'] &&
    !state.completedScenes['quiz.reported'];

  return {
    id: options.classEventId ?? `practice_${day}_${state.vocab.quizCount}`,
    day,
    subject: 'vocabulary',
    questionIds,
    currentIndex: 0,
    answers: {},
    elapsedSecondsPerItem: {},
    helpedUsed: false,
    helpOutcome: 'none',
    askBehindEligible,
    untimed: options.untimed,
    submitted: false,
    score: null
  };
}

export function startVocabQuizAction(
  state: GameState,
  meta: AccountMeta,
  options: { classEventId?: string; isGraded: boolean; untimed: boolean }
): { result: CommandResult; meta: AccountMeta } {
  if (options.classEventId && state.vocab.classQuizDoneIds.includes(options.classEventId)) {
    return {
      meta,
      result: { state, ok: false, message: '本節單字測驗已完成。', notifications: [] }
    };
  }
  const session = buildVocabQuizSession(state, options);
  const nextState: GameState = {
    ...state,
    vocab: {
      ...state.vocab,
      activeQuiz: session
    }
  };
  return finalizeResult(state, nextState, meta, options.isGraded ? '開始隨堂英文單字測驗（10題）' : '開始單字自由練習（不計入成績）');
}

export function resolveVocabAskBehind(
  state: GameState,
  meta: AccountMeta,
  choice: 'refuse' | 'help' | 'report'
): { result: CommandResult; meta: AccountMeta } {
  const quiz = state.vocab.activeQuiz;
  if (!quiz) {
    return { meta, result: { state, ok: false, message: '沒有進行中的單字測驗。', notifications: [] } };
  }
  let helpOutcome: ActiveQuizSession['helpOutcome'] = 'refused';
  let lastOutcome: GameState['vocab']['lastOutcome'] = 'refused';
  let sceneId = 'quiz.refused';
  const nextAnswers = { ...quiz.answers };

  if (choice === 'help') {
    helpOutcome = 'helped';
    lastOutcome = 'helped';
    sceneId = 'quiz.helped';
    // Abstract help fills at most 1 current item
    const qId = quiz.questionIds[quiz.currentIndex];
    const q = VOCAB_QUESTIONS.find((item) => item.id === qId);
    if (q) {
      nextAnswers[qId] = q.type === 'spelling' ? (q.answer ?? '') : (q.correctIndex ?? 0);
    }
  } else if (choice === 'report') {
    helpOutcome = 'reported';
    lastOutcome = 'reported';
    sceneId = 'quiz.reported';
  }

  let nextState: GameState = {
    ...state,
    vocab: {
      ...state.vocab,
      lastOutcome,
      activeQuiz: {
        ...quiz,
        askBehindEligible: false,
        helpedUsed: choice === 'help',
        helpOutcome,
        answers: nextAnswers
      }
    }
  };

  if (choice === 'report') {
    // Score zeroed on reported branch
    const submitted = submitVocabQuizAction(nextState, meta, nextAnswers, true);
    nextState = submitted.result.state;
  }

  const started = startScene(nextState, sceneId, {
    externalTransaction: true,
    sourceTrigger: choice === 'report' ? 'quiz_result' : 'quiz_help_result'
  });
  if (started.started) {
    nextState = started.state;
  }

  return finalizeResult(state, nextState, meta, `處理考試詢問事件：${choice}`, [], sceneId);
}

export function submitVocabQuizAction(
  state: GameState,
  meta: AccountMeta,
  answers: Record<string, string | number>,
  isGraded: boolean
): { result: CommandResult; meta: AccountMeta } {
  const quiz = state.vocab.activeQuiz;
  if (!quiz || quiz.submitted) {
    return { meta, result: { state, ok: false, message: '無效或已提交的測驗。', notifications: [] } };
  }

  let correctCount = 0;
  const seen = new Set(state.vocab.seenWordIds);
  const wrong = new Set(state.vocab.wrongWordIds);
  const mastered = new Set(state.vocab.masteredWordIds);

  for (const qId of quiz.questionIds) {
    const q = VOCAB_QUESTIONS.find((item) => item.id === qId);
    if (!q) continue;
    const word = VOCAB_WORDS_BY_ID[q.wordId];
    if (!word || !word.gradedEligible) continue; // Never score flagged/excluded words
    seen.add(q.wordId);

    const ans = answers[qId];
    let isRight = false;
    if (q.type === 'spelling') {
      const normalized = String(ans ?? '').trim().toLowerCase();
      isRight = (q.acceptedAnswers ?? [q.answer ?? '']).some(
        (a) => a.trim().toLowerCase() === normalized
      );
    } else {
      isRight = ans === q.correctIndex;
    }

    if (isRight) {
      correctCount++;
      wrong.delete(q.wordId);
      mastered.add(q.wordId);
    } else {
      wrong.add(q.wordId);
      mastered.delete(q.wordId);
    }
  }

  const finalScore = quiz.helpOutcome === 'reported' ? 0 : correctCount * 10;
  const day = getDayIndex(state.virtualMinute);

  let nextState: GameState = {
    ...state,
    flags: isGraded ? { ...state.flags, gradedExamDay: day } : state.flags,
    vocab: {
      ...state.vocab,
      seenWordIds: Array.from(seen),
      wrongWordIds: Array.from(wrong),
      masteredWordIds: Array.from(mastered),
      quizCount: state.vocab.quizCount + 1,
      perfectQuizCount:
        isGraded && finalScore === 100
          ? state.vocab.perfectQuizCount + 1
          : state.vocab.perfectQuizCount,
      lastOutcome:
        quiz.helpOutcome === 'reported'
          ? 'reported'
          : finalScore >= 80
          ? 'high_score'
          : state.vocab.lastOutcome,
      activeQuiz: null,
      classQuizDoneIds: isGraded ? [...state.vocab.classQuizDoneIds, quiz.id] : state.vocab.classQuizDoneIds
    }
  };

  let triggeredSceneId: string | undefined;
  if (isGraded) {
    const nextEnglish = Math.round(nextState.player.grades.english * 0.6 + finalScore * 0.4);
    const nextAvg = Math.round(
      (nextState.player.grades.literature +
        nextEnglish +
        nextState.player.grades.math +
        nextState.player.grades.physics +
        nextState.player.grades.chemistry +
        nextState.player.grades.history) /
        6
    );
    nextState = {
      ...nextState,
      player: {
        ...nextState.player,
        energy: adjustEnergy(nextState, -GAMEPLAY_CONFIG.actions.vocabOverlay.energyCost),
        skills: {
          ...nextState.player.skills,
          english: clamp0to100(
            nextState.player.skills.english +
              computeDiminishedSkillGain(
                nextState.player.skills.english,
                finalScore >= 70 ? 2 : 1,
                nextState.vocab.quizCount
              )
          )
        },
        grades: {
          ...nextState.player.grades,
          english: nextEnglish,
          average: nextAvg
        },
        gradeHistory: [
          ...nextState.player.gradeHistory,
          {
            id: `vocab_${day}_${nextState.vocab.quizCount}`,
            day,
            subject: 'english',
            score: finalScore,
            source: 'vocab_quiz',
            note: quiz.helpOutcome === 'reported' ? '考試回報事件歸零' : `答對 ${correctCount}/10 題`
          }
        ]
      }
    };

    if (finalScore >= 90 && !nextState.completedScenes['quiz.good']) {
      const started = startScene(nextState, 'quiz.good', {
        externalTransaction: true,
        sourceTrigger: 'quiz_result'
      });
      if (started.started) {
        nextState = started.state;
        triggeredSceneId = 'quiz.good';
      }
    }
  } else {
    // Practice mode consumes 15m optional time without recording exam grade
    const adv = advanceClockWithBoundaries(nextState, nextState.virtualMinute + 15);
    nextState = adv.state;
  }

  return finalizeResult(
    state,
    nextState,
    meta,
    isGraded ? `單字測驗提交完成：${finalScore} 分` : `單字練習完成：答對 ${correctCount}/10 題（不計入成績）`,
    [],
    triggeredSceneId
  );
}

export function workAnnotationAction(
  state: GameState,
  meta: AccountMeta,
  payload: { minutes: 30 | 60; selectedOptionIndex?: number; autoStudy?: boolean }
): { result: CommandResult; meta: AccountMeta } {
  const preview = previewAction(state, {
    actionType: 'annotation',
    label: '進行 Annotation 作業',
    durationMinutes: payload.minutes,
    energyDelta: -Math.round((GAMEPLAY_CONFIG.actions.annotation.energyCost * payload.minutes) / 60)
  });
  if (!preview.canExecute) {
    return { meta, result: { state, ok: false, message: preview.blockedReason ?? '無法執行', notifications: [] } };
  }

  const parts = getVirtualDateParts(state.virtualMinute);
  const diffEff = GAMEPLAY_CONFIG.difficulty[state.difficulty].studyEfficiency;
  const energyFactor = state.player.energy >= 50 ? 1 : state.player.energy >= 25 ? 0.8 : 0.6;
  const progressGain = Math.round(payload.minutes * diffEff * energyFactor);

  let qualityDelta = 0;
  let evidenceDelta = 0;
  if (payload.autoStudy) {
    qualityDelta = Math.round((state.player.skills.english * 0.15 + 3) * energyFactor);
    evidenceDelta = Math.round((state.player.skills.discipline * 0.12 + 2) * energyFactor);
  } else if (payload.selectedOptionIndex !== undefined) {
    const item =
      ANNOTATION_PRACTICE_ITEMS[
        state.annotation.practiceIndex % ANNOTATION_PRACTICE_ITEMS.length
      ];
    const correct = payload.selectedOptionIndex === item.correctIndex;
    qualityDelta = correct ? 12 : 4;
    evidenceDelta = correct ? 14 : 5;
  }

  const sameWeekend = parts.isWeekend && parts.weekIndex === state.annotation.weekendWeekIndex;
  const nextWeekendMins = parts.isWeekend
    ? (sameWeekend ? state.annotation.weekendMinutesThisWeek : 0) + payload.minutes
    : state.annotation.weekendMinutesThisWeek;

  const adv = advanceClockWithBoundaries(state, state.virtualMinute + payload.minutes);
  const annCtr = Math.floor(adv.state.hsiabopedia.annotationMinutesTotal / 30);
  let nextState: GameState = {
    ...adv.state,
    player: {
      ...adv.state.player,
      energy: adjustEnergy(adv.state, preview.energyDelta),
      skills: {
        ...adv.state.player.skills,
        english: clamp0to100(
          adv.state.player.skills.english +
            computeDiminishedSkillGain(adv.state.player.skills.english, 1, annCtr)
        ),
        discipline: clamp0to100(
          adv.state.player.skills.discipline +
            computeDiminishedSkillGain(adv.state.player.skills.discipline, 1, annCtr)
        )
      }
    },
    annotation: {
      ...adv.state.annotation,
      workMinutesDone: adv.state.annotation.workMinutesDone + progressGain,
      qualityScore: clamp0to100(adv.state.annotation.qualityScore + qualityDelta),
      evidenceScore: clamp0to100(adv.state.annotation.evidenceScore + evidenceDelta),
      practiceIndex: adv.state.annotation.practiceIndex + (payload.autoStudy ? 0 : 1),
      weekendMinutesThisWeek: nextWeekendMins,
      weekendWeekIndex: parts.isWeekend ? parts.weekIndex : adv.state.annotation.weekendWeekIndex
    },
    hsiabopedia: {
      ...adv.state.hsiabopedia,
      annotationMinutesTotal: adv.state.hsiabopedia.annotationMinutesTotal + payload.minutes,
      weekendMaxAnnotationMinutes: parts.isWeekend
        ? Math.max(adv.state.hsiabopedia.weekendMaxAnnotationMinutes, nextWeekendMins)
        : adv.state.hsiabopedia.weekendMaxAnnotationMinutes
    }
  };

  return finalizeResult(
    state,
    nextState,
    meta,
    `完成 ${payload.minutes} 分鐘 Annotation（進度 +${progressGain}m）`,
    adv.notifications
  );
}

export function submitAnnotationAction(
  state: GameState,
  meta: AccountMeta
): { result: CommandResult; meta: AccountMeta } {
  if (state.annotation.submitted) {
    return { meta, result: { state, ok: false, message: '本週 Annotation 已繳交。', notifications: [] } };
  }
  const day = getDayIndex(state.virtualMinute);
  const compRatio = Math.min(
    1,
    state.annotation.workMinutesDone / Math.max(1, state.annotation.baseWorkMinutes)
  );
  const w = GAMEPLAY_CONFIG.annotation.gradeWeights;
  const rawScore = Math.round(
    Math.max(
      0,
      Math.min(
        100,
        compRatio * 100 * w.completion +
          state.annotation.qualityScore * w.analysis +
          state.annotation.evidenceScore * w.evidence
      )
    )
  );

  const isOnTime =
    state.annotation.dueDay === null ||
    state.virtualMinute <= toAbsoluteMinute(state.annotation.dueDay, state.annotation.dueMinute ?? 480);

  const finalScore = isOnTime ? rawScore : Math.max(0, rawScore - 15);
  const nextLit = Math.round(state.player.grades.literature * 0.4 + finalScore * 0.6);
  const nextAvg = Math.round(
    (nextLit +
      state.player.grades.english +
      state.player.grades.math +
      state.player.grades.physics +
      state.player.grades.chemistry +
      state.player.grades.history) /
      6
  );

  const matchingDueEvents =
    state.annotation.dueDay !== null
      ? getEventsForDay(state, state.annotation.dueDay)
          .filter((e) => e.onMiss === 'grade_partial_or_late')
          .map((e) => e.id)
      : [];
  const nextAttended = Array.from(new Set([...state.calendar.attendedEventIds, ...matchingDueEvents]));
  const nextSettled = Array.from(new Set([...state.calendar.settledEventIds, ...matchingDueEvents]));
  const nextMissed = isOnTime
    ? state.calendar.missedEventIds.filter((id) => !matchingDueEvents.includes(id))
    : state.calendar.missedEventIds;

  let nextState: GameState = {
    ...state,
    annotation: {
      ...state.annotation,
      submitted: true,
      completedCount: state.annotation.completedCount + 1
    },
    calendar: {
      ...state.calendar,
      attendedEventIds: nextAttended,
      settledEventIds: nextSettled,
      missedEventIds: nextMissed
    },
    player: {
      ...state.player,
      grades: {
        ...state.player.grades,
        literature: nextLit,
        average: nextAvg
      },
      gradeHistory: [
        ...state.player.gradeHistory,
        {
          id: `ann_sub_${day}_${state.annotation.completedCount}`,
          day,
          subject: 'literature',
          score: finalScore,
          source: 'annotation',
          note: isOnTime ? '準時繳交 Annotation' : '補交 Annotation'
        }
      ]
    },
    hsiabopedia: {
      ...state.hsiabopedia,
      deadlinesMetOnTime: isOnTime
        ? state.hsiabopedia.deadlinesMetOnTime + 1
        : state.hsiabopedia.deadlinesMetOnTime
    }
  };

  let triggeredSceneId: string | undefined;
  if (
    finalScore >= 80 &&
    !nextState.completedScenes['academic.annotation_finished'] &&
    SCENES_BY_ID['academic.annotation_finished']
  ) {
    const started = startScene(nextState, 'academic.annotation_finished', {
      externalTransaction: true,
      sourceTrigger: 'annotation_completed'
    });
    if (started.started) {
      nextState = started.state;
      triggeredSceneId = 'academic.annotation_finished';
    }
  }

  return finalizeResult(
    state,
    nextState,
    meta,
    `Annotation 已繳交！得分 ${finalScore} 分（${isOnTime ? '準時' : '補交'}）`,
    [],
    triggeredSceneId
  );
}

export function secretStudyAction(
  state: GameState,
  meta: AccountMeta,
  minutes: 30 | 60
): { result: CommandResult; meta: AccountMeta } {
  const energyDelta = -Math.round((GAMEPLAY_CONFIG.actions.book.energyCost * minutes) / 60);
  const preview = previewAction(state, {
    actionType: 'book',
    label: '偷偷讀書（Book 瘋了）',
    durationMinutes: minutes,
    energyDelta
  });
  if (!preview.canExecute) {
    return { meta, result: { state, ok: false, message: preview.blockedReason ?? '體力不足', notifications: [] } };
  }

  const adv = advanceClockWithBoundaries(state, state.virtualMinute + minutes);
  const prepGain = Math.round((6 * minutes) / 60);
  const bookCtr = Math.floor(adv.state.hsiabopedia.secretBookMinutes / 30);
  const stemDelta = computeDiminishedSkillGain(
    adv.state.player.skills.stem,
    Math.max(1, Math.round((2 * minutes) / 60)),
    bookCtr
  );
  const discDelta = computeDiminishedSkillGain(adv.state.player.skills.discipline, 1, bookCtr);

  const nextState: GameState = {
    ...adv.state,
    player: {
      ...adv.state.player,
      energy: adjustEnergy(adv.state, energyDelta),
      secretPrepScore: Math.min(100, adv.state.player.secretPrepScore + prepGain),
      skills: {
        ...adv.state.player.skills,
        stem: clamp0to100(adv.state.player.skills.stem + stemDelta),
        discipline: clamp0to100(adv.state.player.skills.discipline + discDelta)
      }
    },
    hsiabopedia: {
      ...adv.state.hsiabopedia,
      secretBookMinutes: adv.state.hsiabopedia.secretBookMinutes + minutes
    }
  };
  return finalizeResult(
    state,
    nextState,
    meta,
    `偷偷讀書 ${minutes} 分鐘（準備度 +${prepGain}，Book 瘋了累計 ${nextState.hsiabopedia.secretBookMinutes}m）`,
    adv.notifications
  );
}

export function vexPrepAction(
  state: GameState,
  meta: AccountMeta,
  focus: 'mechanical' | 'autonomous' | 'driver' | 'team' | 'equipment' | 'full_team'
): { result: CommandResult; meta: AccountMeta } {
  const durMap = {
    mechanical: 60,
    autonomous: 90,
    driver: 60,
    team: 30,
    equipment: 20,
    full_team: 120
  };
  const duration = durMap[focus];
  const energyDelta = -Math.max(5, Math.round((GAMEPLAY_CONFIG.actions.vexPractice.energyCost * duration) / 120));
  const preview = previewAction(state, {
    actionType: 'vex',
    label: `VEX 練習 (${focus})`,
    durationMinutes: duration,
    targetMapId: 'vex_lab',
    energyDelta
  });
  if (!preview.canExecute) {
    return { meta, result: { state, ok: false, message: preview.blockedReason ?? '無法執行', notifications: [] } };
  }

  // Identify matching VEX calendar event on this day BEFORE advancing clock so it is never falsely marked missed
  const day = getDayIndex(state.virtualMinute);
  const todayVexEv = getEventsForDay(state, day).find(
    (e) =>
      (e.id.includes('.vex') || e.id.includes('.equipment')) &&
      e.location !== 'vex_venue' &&
      !state.calendar.attendedEventIds.includes(e.id)
  );

  const adv = advanceClockWithBoundaries(state, preview.finishMinute, {
    justCompletedEventId: todayVexEv?.id
  });
  const nextPrep = { ...adv.state.vexPrep };
  if (focus === 'full_team') {
    nextPrep.mechanical = clamp0to100(nextPrep.mechanical + 6);
    nextPrep.autonomous = clamp0to100(nextPrep.autonomous + 6);
    nextPrep.driver = clamp0to100(nextPrep.driver + 6);
    nextPrep.team = clamp0to100(nextPrep.team + 8);
    nextPrep.equipment = clamp0to100(nextPrep.equipment + 5);
  } else {
    nextPrep[focus] = clamp0to100(nextPrep[focus] + 10);
  }

  const readiness = Math.round(
    (nextPrep.mechanical + nextPrep.autonomous + nextPrep.driver + nextPrep.team + nextPrep.equipment) / 5
  );

  const nextState: GameState = {
    ...adv.state,
    currentMapId: 'vex_lab',
    vexPrep: nextPrep,
    resources: {
      ...adv.state.resources,
      vex_readiness: readiness,
      vex_morale: clamp0to100(adv.state.resources.vex_morale + 5)
    },
    player: {
      ...adv.state.player,
      energy: adjustEnergy(adv.state, energyDelta),
      skills: {
        ...adv.state.player.skills,
        robotics: clamp0to100(
          adv.state.player.skills.robotics +
            computeDiminishedSkillGain(
              adv.state.player.skills.robotics,
              2,
              adv.state.vexPrep.matchesPlayed + adv.state.resources.vex_readiness
            )
        )
      }
    },
    calendar: todayVexEv
      ? {
          ...adv.state.calendar,
          attendedEventIds: Array.from(new Set([...adv.state.calendar.attendedEventIds, todayVexEv.id])),
          settledEventIds: Array.from(new Set([...adv.state.calendar.settledEventIds, todayVexEv.id])),
          missedEventIds: adv.state.calendar.missedEventIds.filter((id) => id !== todayVexEv.id)
        }
      : adv.state.calendar
  };

  let triggeredSceneId: string | undefined;
  let finalState = nextState;
  if (
    finalState.completedScenes['common.02'] &&
    !finalState.completedScenes['common.07b'] &&
    SCENES_BY_ID['common.07b']
  ) {
    const started = startScene(finalState, 'common.07b', {
      externalTransaction: true,
      sourceTrigger: 'vex_lab_arrival'
    });
    if (started.started) {
      finalState = started.state;
      triggeredSceneId = 'common.07b';
    }
  }

  return finalizeResult(
    state,
    finalState,
    meta,
    `VEX 訓練完成 (${focus}，戰隊準備度 ${readiness})`,
    adv.notifications,
    triggeredSceneId
  );
}

export function commitVexMatchAction(
  state: GameState,
  meta: AccountMeta,
  payload: { score: number; opponentScore: number; simulated: boolean; calendarEventId?: string }
): { result: CommandResult; meta: AccountMeta } {
  const won = payload.score > payload.opponentScore;
  const day = getDayIndex(state.virtualMinute);
  const matchingEventObj = payload.calendarEventId
    ? getEventsForDay(state, day).find((e) => e.id === payload.calendarEventId)
    : getEventsForDay(state, day).find((e) => e.location === 'vex_venue');
  const matchingEv = payload.calendarEventId ?? matchingEventObj?.id;

  const matchActionKey = matchingEv ? `vex_match:${matchingEv}` : null;
  if (
    matchingEv &&
    (state.completedActionIds.includes(matchActionKey!) ||
      (matchingEv !== 'd06.scrimmage' && state.calendar.attendedEventIds.includes(matchingEv)))
  ) {
    return {
      meta,
      result: { state, ok: false, message: '該場 VEX 賽事已完成結算，不會重複扣時或重複計分。', notifications: [] }
    };
  }

  const segments = matchingEventObj
    ? (getSegmentsForLongEventDuration(matchingEventObj.durationMinutes) ?? SESSION_60M_PRACTICE_MATCH)
    : SESSION_60M_PRACTICE_MATCH;
  const sim = simulateLongSessionEnergy(state.player.energy, state.difficulty, segments);
  if (matchingEventObj && !sim.feasible) {
    return {
      meta,
      result: {
        state,
        ok: false,
        message: `體力不足以應付「${matchingEventObj.title}」分段賽程（建議先休息或就寢補充體力至 ${sim.minStartEnergyRequired} 以上，目前 ${state.player.energy}）。`,
        notifications: []
      }
    };
  }

  let nextState: GameState = { ...state };
  const notes: string[] = [];
  if (matchingEventObj) {
    const targetMin =
      state.virtualMinute <= matchingEventObj.absStartMinute
        ? matchingEventObj.absEndMinute
        : state.virtualMinute < matchingEventObj.absEndMinute
        ? Math.min(matchingEventObj.absEndMinute, state.virtualMinute + sim.totalMinutes)
        : state.virtualMinute;
    if (targetMin > state.virtualMinute) {
      const adv = advanceClockWithBoundaries(nextState, targetMin, { justCompletedEventId: matchingEventObj.id });
      nextState = adv.state;
      notes.push(...adv.notifications);
    }
    nextState = {
      ...nextState,
      currentMapId: 'vex_venue'
    };
  }

  const prevMet = nextState.metCharacterIds ?? ['melody'];
  const nextMet = matchingEv === 'd06.scrimmage' && nextState.completedScenes['common.11']
    ? Array.from(new Set([...prevMet, 'gia', 'jj'])) : prevMet;
  nextState = {
    ...nextState,
    metCharacterIds: nextMet,
    player: {
      ...nextState.player,
      energy: matchingEventObj ? sim.finalEnergy : adjustEnergy(nextState, -8)
    },
    vexPrep: {
      ...nextState.vexPrep,
      matchesPlayed: nextState.vexPrep.matchesPlayed + 1,
      matchesWon: won ? nextState.vexPrep.matchesWon + 1 : nextState.vexPrep.matchesWon
    },
    resources: {
      ...nextState.resources,
      vex_morale: clamp0to100(nextState.resources.vex_morale + (won ? 12 : -4))
    },
    hsiabopedia: {
      ...nextState.hsiabopedia,
      vexWins: won ? nextState.hsiabopedia.vexWins + 1 : nextState.hsiabopedia.vexWins
    },
    calendar: matchingEv
      ? {
          ...nextState.calendar,
          attendedEventIds: [...new Set([...nextState.calendar.attendedEventIds, matchingEv])],
          settledEventIds: [...new Set([...nextState.calendar.settledEventIds, matchingEv])],
          missedEventIds: nextState.calendar.missedEventIds.filter((id) => id !== matchingEv)
        }
      : nextState.calendar,
    completedActionIds: matchActionKey
      ? Array.from(new Set([...nextState.completedActionIds, matchActionKey]))
      : nextState.completedActionIds
  };

  if (matchingEventObj && sim.totalBreakRecovery > 0) {
    notes.push(`賽事採分段體力制（${sim.totalMinutes}m，含中場休息回復 +${sim.totalBreakRecovery}，結算體力 ${nextState.player.energy}）`);
  }

  let triggeredSceneId: string | undefined;
  if (matchingEv === 'd06.scrimmage' && !nextState.completedScenes['common.11']) {
    const intro = startScene(nextState,'common.11',{sourceTrigger:'vex_arrival'});
    if (intro.started) {
      nextState = intro.state;
      triggeredSceneId = 'common.11';
    }
  } else if (!nextState.completedScenes['vex.debrief']) {
    const started = startScene(nextState, 'vex.debrief', {
      externalTransaction: true,
      sourceTrigger: 'vex_match_finished'
    });
    if (started.started) {
      nextState = started.state;
      triggeredSceneId = 'vex.debrief';
    }
  }

  return finalizeResult(
    state,
    nextState,
    meta,
    `VEX 賽果：我方 ${payload.score} vs 對手 ${payload.opponentScore}（${won ? '獲勝' : '落敗'}${payload.simulated ? ' · 模擬結算' : ''}）`,
    notes,
    triggeredSceneId
  );
}

export function munAction(
  state: GameState,
  meta: AccountMeta,
  action: 'register' | 'research' | 'write_paper' | 'practice_speech' | 'attend_day1' | 'attend_day2' | 'aftermath'
): { result: CommandResult; meta: AccountMeta } {
  let nextState: GameState = { ...state };
  const notes: string[] = [];
  let triggeredSceneId: string | undefined;

  if (action === 'register') {
    if (state.munState.registered) return reject(state, meta, '已完成報名。');
    if (state.virtualMinute >= toAbsoluteMinute(9,1260)) return reject(state, meta, '第 9 天 21:00 已截止報名。');
    if (state.flags['jj.mun_declined'] || !state.flags['jj.mun_pending'] || !state.completedScenes['jj.route.02'] ||
        state.activeScene || state.virtualMinute < toAbsoluteMinute(7,1110)) return reject(state, meta, '目前沒有待確認的 JJ 邀請。');
    const started = startScene(state, 'jj.mun.01', { sourceTrigger: 'interaction' });
    if (!started.started) return reject(state, meta, started.error ?? '無法開始報名。');
    return finalizeResult(state, started.state, meta, '請與 JJ 確認報名。', notes, 'jj.mun.01');
  }

  if (!nextState.munState.registered) {
    return { meta, result: { state, ok: false, message: '尚未完成 MUN 報名，無法進行此行動。', notifications: [] } };
  }

  if (action === 'write_paper' && state.munState.paperSubmitted) return reject(state, meta, '立場文件已繳交。');
  if (action === 'research' || action === 'write_paper') {
    const adv = advanceClockWithBoundaries(nextState, nextState.virtualMinute + 60);
    nextState = adv.state;
    notes.push(...adv.notifications);
    const nextProgress = Math.min(100, nextState.munState.paperProgress + 50);
    nextState.munState = {
      ...nextState.munState,
      paperProgress: nextProgress,
      paperSubmitted: nextProgress >= 100
    };
    nextState.resources = {
      ...nextState.resources,
      mun_readiness: clamp0to100(nextState.resources.mun_readiness + 18)
    };
    nextState.player = {
      ...nextState.player,
      energy: adjustEnergy(nextState, -10),
      skills: {
        ...nextState.player.skills,
        speaking: clamp0to100(
          nextState.player.skills.speaking +
            computeDiminishedSkillGain(nextState.player.skills.speaking, 2, nextProgress)
        )
      }
    };
    if (!nextState.completedScenes['jj.mun.02'] && nextState.flags['jj.mun_accepted'] === true) {
      const started = startScene(nextState, 'jj.mun.02', {
        externalTransaction: true,
        sourceTrigger: 'mun_prep'
      });
      if (started.started) {
        nextState = started.state;
        triggeredSceneId = 'jj.mun.02';
      }
    }
    const munCalIds: string[] = ['d10.mun_prep'];
    if (nextState.munState.paperSubmitted) munCalIds.push('d15.mun_paper');
    const onTimePaper = nextState.virtualMinute <= toAbsoluteMinute(15, 1439);
    nextState.calendar = {
      ...nextState.calendar,
      attendedEventIds: Array.from(new Set([...nextState.calendar.attendedEventIds, ...munCalIds])),
      settledEventIds: Array.from(new Set([...nextState.calendar.settledEventIds, ...munCalIds])),
      missedEventIds: onTimePaper
        ? nextState.calendar.missedEventIds.filter((id) => !munCalIds.includes(id))
        : nextState.calendar.missedEventIds
    };
    return finalizeResult(
      state,
      nextState,
      meta,
      nextState.munState.paperSubmitted ? 'MUN 立場文件已完成並繳交！' : `MUN 研究與撰寫進度 ${nextProgress}%`,
      notes,
      triggeredSceneId
    );
  }

  if (action === 'practice_speech') {
    const adv = advanceClockWithBoundaries(nextState, nextState.virtualMinute + 45);
    nextState = adv.state;
    notes.push(...adv.notifications);
    nextState.munState = { ...nextState.munState, speechPracticed: true };
    nextState.resources = {
      ...nextState.resources,
      mun_readiness: clamp0to100(nextState.resources.mun_readiness + 15),
      mun_teamwork: clamp0to100(nextState.resources.mun_teamwork + 15)
    };
    nextState.player = {
      ...nextState.player,
      energy: adjustEnergy(nextState, -8),
      skills: {
        ...nextState.player.skills,
        speaking: clamp0to100(
          nextState.player.skills.speaking +
            computeDiminishedSkillGain(nextState.player.skills.speaking, 3, nextState.resources.mun_teamwork)
        )
      }
    };
    if (
      !nextState.completedScenes['jj.mun.03'] &&
      nextState.completedScenes['jj.mun.02']
    ) {
      const started = startScene(nextState, 'jj.mun.03', {
        externalTransaction: true,
        sourceTrigger: 'mun_prep'
      });
      if (started.started) {
        nextState = started.state;
        triggeredSceneId = 'jj.mun.03';
      }
    }
    nextState.calendar = {
      ...nextState.calendar,
      attendedEventIds: Array.from(new Set([...nextState.calendar.attendedEventIds, 'd17.speech'])),
      settledEventIds: Array.from(new Set([...nextState.calendar.settledEventIds, 'd17.speech'])),
      missedEventIds: nextState.calendar.missedEventIds.filter((id) => id !== 'd17.speech')
    };
    return finalizeResult(state, nextState, meta, '完成 MUN 演講與雙代默契排練！', notes, triggeredSceneId);
  }

  if (action === 'attend_day1') {
    const day = getDayIndex(nextState.virtualMinute);
    if (day < 20) {
      return { meta, result: { state, ok: false, message: 'MUN 第一天會議將於 Day 20 開幕。', notifications: [] } };
    }
    if (nextState.calendar.attendedEventIds.includes('d20.mun1')) {
      return { meta, result: { state, ok: false, message: 'Day 20 MUN 議程已完成出席，不會重複扣時或扣體力。', notifications: [] } };
    }
    const ev = getEventsForDay(nextState, day).find((e) => e.id === 'd20.mun1');
    const sim = simulateLongSessionEnergy(nextState.player.energy, nextState.difficulty, SESSION_540M_TOURNAMENT);
    if (!sim.feasible) {
      return {
        meta,
        result: {
          state,
          ok: false,
          message: `體力不足以參加 MUN 全日議程（需至少 ${sim.minStartEnergyRequired} 點體力，目前 ${nextState.player.energy}）。`,
          notifications: []
        }
      };
    }
    const targetMin = ev
      ? (nextState.virtualMinute <= ev.absStartMinute ? ev.absEndMinute : Math.max(nextState.virtualMinute, Math.min(ev.absEndMinute, nextState.virtualMinute + sim.totalMinutes)))
      : nextState.virtualMinute + sim.totalMinutes;
    const adv = advanceClockWithBoundaries(nextState, targetMin, {
      justCompletedEventId: 'd20.mun1'
    });
    nextState = adv.state;
    notes.push(...adv.notifications);
    notes.push(`MUN Day 1 分段議程結束（${sim.totalMinutes}m，含休息回復 +${sim.totalBreakRecovery}，結算體力 ${sim.finalEnergy}）`);
    nextState.currentMapId = 'mun_venue';
    nextState.player = {
      ...nextState.player,
      energy: sim.finalEnergy
    };
    nextState.calendar = {
      ...nextState.calendar,
      attendedEventIds: [...new Set([...nextState.calendar.attendedEventIds, 'd20.mun1'])],
      settledEventIds: [...new Set([...nextState.calendar.settledEventIds, 'd20.mun1'])]
    };

    const isPrepared =
      Boolean(nextState.completedScenes['jj.mun.03']) && nextState.munState.paperSubmitted;
    const sceneToStart = isPrepared ? 'jj.mun.04' : 'mun.unprepared_arrival';
    const started = startScene(nextState, sceneToStart, {
      externalTransaction: true,
      sourceTrigger: isPrepared ? 'mun_arrival' : 'mun_fallback'
    });
    if (started.started) {
      nextState = started.state;
      triggeredSceneId = sceneToStart;
    }
    return finalizeResult(
      state,
      nextState,
      meta,
      isPrepared ? '出席 MUN 第一天議程（充分準備）' : '出席 MUN 第一天議程（未完成全部準備，觸發現場應變）',
      notes,
      triggeredSceneId
    );
  }

  if (action === 'attend_day2') {
    const day = getDayIndex(nextState.virtualMinute);
    if (day < 21) {
      return { meta, result: { state, ok: false, message: 'MUN 第二天決議日將於 Day 21 舉行。', notifications: [] } };
    }
    if (nextState.calendar.attendedEventIds.includes('d21.mun2')) {
      return { meta, result: { state, ok: false, message: 'Day 21 MUN 決議日已完成出席，不會重複扣時或扣體力。', notifications: [] } };
    }
    const ev = getEventsForDay(nextState, day).find((e) => e.id === 'd21.mun2');
    const sim = simulateLongSessionEnergy(nextState.player.energy, nextState.difficulty, SESSION_540M_TOURNAMENT);
    if (!sim.feasible) {
      return {
        meta,
        result: {
          state,
          ok: false,
          message: `體力不足以參加 MUN 決議日全日議程（需至少 ${sim.minStartEnergyRequired} 點體力，目前 ${nextState.player.energy}）。`,
          notifications: []
        }
      };
    }
    const targetMin = ev
      ? (nextState.virtualMinute <= ev.absStartMinute ? ev.absEndMinute : Math.max(nextState.virtualMinute, Math.min(ev.absEndMinute, nextState.virtualMinute + sim.totalMinutes)))
      : nextState.virtualMinute + sim.totalMinutes;
    const adv = advanceClockWithBoundaries(nextState, targetMin, {
      justCompletedEventId: 'd21.mun2'
    });
    nextState = adv.state;
    notes.push(...adv.notifications);
    notes.push(`MUN Day 2 分段議程結束（${sim.totalMinutes}m，含休息回復 +${sim.totalBreakRecovery}，結算體力 ${sim.finalEnergy}）`);
    nextState.currentMapId = 'mun_venue';
    nextState.player = {
      ...nextState.player,
      energy: sim.finalEnergy
    };
    nextState.calendar = {
      ...nextState.calendar,
      attendedEventIds: [...new Set([...nextState.calendar.attendedEventIds, 'd21.mun2'])],
      settledEventIds: [...new Set([...nextState.calendar.settledEventIds, 'd21.mun2'])]
    };

    const composite =
      (nextState.resources.mun_readiness + nextState.resources.mun_teamwork) / 2 +
      nextState.player.skills.speaking * 0.2;
    const awardEarned = composite >= 65 && !nextState.munState.unpreparedFallbackUsed;
    nextState.munState = {
      ...nextState.munState,
      conferenceCompleted: true,
      awardEarned
    };
    nextState.hsiabopedia = {
      ...nextState.hsiabopedia,
      munConferencesCompleted: nextState.hsiabopedia.munConferencesCompleted + 1,
      munAwards: awardEarned ? nextState.hsiabopedia.munAwards + 1 : nextState.hsiabopedia.munAwards
    };

    if (SCENES_BY_ID['jj.mun.06']) {
      const started = startScene(nextState, 'jj.mun.06', {
        externalTransaction: true,
        sourceTrigger: 'mun_session'
      });
      if (started.started) {
        nextState = started.state;
        triggeredSceneId = 'jj.mun.06';
      }
    }
    return finalizeResult(
      state,
      nextState,
      meta,
      awardEarned ? 'MUN 圓滿閉幕並榮獲優良代表獎！' : 'MUN 議程圓滿完成！',
      notes,
      triggeredSceneId
    );
  }

  // aftermath
  if (SCENES_BY_ID['jj.mun.07'] && !nextState.completedScenes['jj.mun.07']) {
    const started = startScene(nextState, 'jj.mun.07', {
      externalTransaction: true,
      sourceTrigger: 'mun_complete'
    });
    if (started.started) {
      nextState = started.state;
      triggeredSceneId = 'jj.mun.07';
    }
  }
  return finalizeResult(state, nextState, meta, 'MUN 會後檢討', notes, triggeredSceneId);
}

export function hsrDailyAction(
  state: GameState,
  meta: AccountMeta
): { result: CommandResult; meta: AccountMeta } {
  const day = getDayIndex(state.virtualMinute);
  if (state.player.hsrDailyDoneDay === day) {
    return {
      meta,
      result: { state, ok: false, message: '今日崩鐵每日任務已完成！', notifications: [] }
    };
  }
  const preview = previewAction(state, {
    actionType: 'hsrDaily',
    label: '崩鐵每日任務',
    durationMinutes: GAMEPLAY_CONFIG.actions.hsrDaily.minutes,
    energyDelta: -GAMEPLAY_CONFIG.actions.hsrDaily.energyCost
  });
  if (!preview.canExecute) {
    return { meta, result: { state, ok: false, message: preview.blockedReason ?? '體力不足', notifications: [] } };
  }
  const adv = advanceClockWithBoundaries(state, state.virtualMinute + GAMEPLAY_CONFIG.actions.hsrDaily.minutes);
  const nextJade = adv.state.player.stellarJade + GAMEPLAY_CONFIG.hsr.dailyJade;
  const nextState: GameState = {
    ...adv.state,
    flags: { ...adv.state.flags, lateGamingUntil: adv.state.virtualMinute + 90 },
    player: {
      ...adv.state.player,
      energy: adjustEnergy(adv.state, -GAMEPLAY_CONFIG.actions.hsrDaily.energyCost),
      stellarJade: nextJade,
      hsrDailyDoneDay: day,
      hsrCollectionCount: adv.state.player.hsrCollectionCount + 1,
      skills: {
        ...adv.state.player.skills,
        gaming: clamp0to100(
          adv.state.player.skills.gaming +
            computeDiminishedSkillGain(adv.state.player.skills.gaming, 1, day)
        )
      }
    },
    hsiabopedia: {
      ...adv.state.hsiabopedia,
      hsrPlayedTodayDay: day
    }
  };
  return finalizeResult(
    state,
    nextState,
    meta,
    `完成崩鐵每日任務：獲得 +${GAMEPLAY_CONFIG.hsr.dailyJade} 虛擬星瓊（目前 ${nextJade}）`,
    adv.notifications
  );
}

export function hsrSimulated648Action(
  state: GameState,
  meta: AccountMeta
): { result: CommandResult; meta: AccountMeta } {
  const cost = GAMEPLAY_CONFIG.hsr.simulatedPurchaseTwd;
  const charged = chargeTwd(state, cost, '崩鐵虛構資源 648 禮包（模擬記帳，無真實付款）');
  if (!charged.ok) {
    return { meta, result: { state, ok: false, message: charged.error ?? '額度不足', notifications: [] } };
  }
  const day = getDayIndex(state.virtualMinute);
  let nextState: GameState = {
    ...charged.state,
    player: {
      ...charged.state.player,
      stellarJade: charged.state.player.stellarJade + 6480,
      fictional648Count: charged.state.player.fictional648Count + 1,
      last648PurchaseDay: day,
      hsrCollectionCount: charged.state.player.hsrCollectionCount + 2
    },
    hsiabopedia: {
      ...charged.state.hsiabopedia,
      fictional648Purchases: charged.state.hsiabopedia.fictional648Purchases + 1,
      hsrPlayedTodayDay: day
    }
  };

  if (nextState.player.cardSpentThisMonthTwd >= GAMEPLAY_CONFIG.player.monthlyCardBudgetTwd) {
    nextState.player = { ...nextState.player, cardRestricted: true };
  }

  let triggeredSceneId: string | undefined;
  if (
    !nextState.completedScenes['wallet.648'] &&
    evaluateConditions(nextState, SCENES_BY_ID['wallet.648'].conditions)
  ) {
    const started = startScene(nextState, 'wallet.648', {
      externalTransaction: true,
      sourceTrigger: 'simulated_purchase_648'
    });
    if (started.started) {
      nextState = started.state;
      triggeredSceneId = 'wallet.648';
    }
  }

  const notes = charged.warning ? [charged.warning] : [];
  return finalizeResult(
    state,
    nextState,
    meta,
    '模擬單機記帳 +6480 虛擬星瓊（非真實交易）',
    notes,
    triggeredSceneId
  );
}

export function eatMealAction(
  state: GameState,
  meta: AccountMeta,
  paidCostTwd = 120
): { result: CommandResult; meta: AccountMeta } {
  const charged = chargeTwd(state, paidCostTwd, '校園／街區餐點');
  if (!charged.ok) {
    return { meta, result: { state, ok: false, message: charged.error ?? '餘額不足，可使用免費休息回復體力', notifications: [] } };
  }
  const adv = advanceClockWithBoundaries(charged.state, charged.state.virtualMinute + GAMEPLAY_CONFIG.actions.meal.minutes);
  const mealTime = getMinuteOfDay(state.virtualMinute);
  if (mealTime >= 630 && mealTime <= 840) adv.state.flags = { ...adv.state.flags, lunchDay: getDayIndex(state.virtualMinute) };
  const nextState: GameState = {
    ...adv.state,
    player: {
      ...adv.state.player,
      energy: adjustEnergy(adv.state, -GAMEPLAY_CONFIG.actions.meal.energyCost) // negative cost = +15 energy
    }
  };
  return finalizeResult(state, nextState, meta, `用餐完畢（體力 +15，NT$${paidCostTwd}）`, adv.notifications);
}

export function restNapAction(
  state: GameState,
  meta: AccountMeta
): { result: CommandResult; meta: AccountMeta } {
  const adv = advanceClockWithBoundaries(state, state.virtualMinute + GAMEPLAY_CONFIG.actions.rest.minutes);
  const nextState: GameState = {
    ...adv.state,
    player: {
      ...adv.state.player,
      energy: adjustEnergy(adv.state, -GAMEPLAY_CONFIG.actions.rest.energyCost)
    }
  };
  return finalizeResult(state, nextState, meta, '免費小憩 30 分鐘（體力 +15）', adv.notifications);
}

export function sleepUntilMorningAction(
  state: GameState,
  meta: AccountMeta
): { result: CommandResult; meta: AccountMeta } {
  const mod = getMinuteOfDay(state.virtualMinute);
  const curDay = getDayIndex(state.virtualMinute);
  const wakeAbs = getNextWakeMinute(state.virtualMinute);
  const sleepKey = `sleep:${curDay}:${mod}->${wakeAbs}`;
  if (state.completedActionIds.includes(sleepKey)) {
    return {
      meta,
      result: { state, ok: false, message: '已經完成昨晚睡眠結算，目前是新的一天早晨。', notifications: [] }
    };
  }
  const sleepMinutes = wakeAbs - state.virtualMinute;
  const sleepHours = sleepMinutes / 60;
  const recovered = Math.round(sleepHours * GAMEPLAY_CONFIG.player.sleepRecoveryPerHour);

  // Before midnight if sleeping between 19:00 and 23:59 on the current day
  const isBeforeMidnight = mod >= 1140 && mod <= 1439;
  const prevConsec = state.hsiabopedia.consecutiveBeforeMidnightSleeps;
  const nextConsec =
    isBeforeMidnight && (state.hsiabopedia.lastSleepBeforeMidnightDay === curDay - 1 || prevConsec === 0)
      ? prevConsec + 1
      : isBeforeMidnight
      ? 1
      : 0;

  const adv = advanceClockWithBoundaries(state, wakeAbs);
  const wakeDay = getDayIndex(wakeAbs);
  const prevDayEventIds = new Set(getEventsForDay(adv.state, curDay).map((e) => e.id));
  const eventsAttended = adv.state.calendar.attendedEventIds.filter((id) => prevDayEventIds.has(id));
  const eventsMissed = adv.state.calendar.missedEventIds.filter((id) => prevDayEventIds.has(id));

  const nextEnergy = Math.min(GAMEPLAY_CONFIG.player.energyMax, adv.state.player.energy + recovered);
  const actualRecovered = Math.max(0, nextEnergy - adv.state.player.energy);

  let nextState: GameState = {
    ...adv.state,
    currentMapId: adv.state.inJapan ? adv.state.currentMapId : 'bedroom',
    playerCell: [1, 10],
    completedActionIds: [...adv.state.completedActionIds, sleepKey],
    player: {
      ...adv.state.player,
      energy: nextEnergy
    },
    daySummary: {
      day: wakeDay,
      eventsAttended,
      eventsMissed,
      notes: adv.notifications.slice(0, 8),
      lastDreamSceneId: null
    },
    hsiabopedia: {
      ...adv.state.hsiabopedia,
      consecutiveBeforeMidnightSleeps: nextConsec,
      lastSleepBeforeMidnightDay: isBeforeMidnight ? curDay : adv.state.hsiabopedia.lastSleepBeforeMidnightDay
    }
  };

  let triggeredSceneId: string | undefined;
  let nextMeta = meta;

  // Auto-trigger semester-end climax ending on Day 42+ if not yet resolved, so runs always reach a produced ending
  if (wakeDay >= 42 && !nextState.flags['semester_climax_resolved'] && !nextState.worldlineEnded) {
    const endingId = selectSemesterEndingId(nextState);
    nextState = {
      ...nextState,
      flags: {
        ...nextState.flags,
        semester_climax_resolved: true
      }
    };
    const started = startScene(nextState, endingId, {
      externalTransaction: true,
      sourceTrigger: 'ending_ready'
    });
    if (started.started) {
      nextState = started.state;
      triggeredSceneId = endingId;
      adv.notifications.push('週末到了，一起回顧這學期的故事吧！');
    }
  }

  // Pick at most 1 eligible dream for tonight (unseen parent or unseen variant, 7-day cooldown)
  const dreamPick = !triggeredSceneId ? selectDreamSceneForNight(state) : null;

  if (dreamPick) {
    nextState = {
      ...nextState,
      lastDreamNightDay: curDay,
      dreamLastShownDay: {
        ...nextState.dreamLastShownDay,
        [dreamPick.parentId]: curDay,
        [dreamPick.sceneId]: curDay
      },
      daySummary: { ...nextState.daySummary, lastDreamSceneId: dreamPick.sceneId }
    };
    const started = startScene(nextState, dreamPick.sceneId, {
      externalTransaction: true,
      sourceTrigger: SCENES_BY_ID[dreamPick.sceneId]?.trigger ?? 'sleep_dream'
    });
    if (started.started) {
      nextState = started.state;
      triggeredSceneId = dreamPick.sceneId;
      if (!nextMeta.unlockedDreamIds.includes(dreamPick.sceneId)) {
        nextMeta = {
          ...nextMeta,
          unlockedDreamIds: [...nextMeta.unlockedDreamIds, dreamPick.sceneId]
        };
      }
    }
  }

  return finalizeResult(
    state,
    nextState,
    nextMeta,
    `睡到 07:00，回復體力 +${actualRecovered}（目前 ${nextEnergy}/${GAMEPLAY_CONFIG.player.energyMax}）`,
    adv.notifications,
    triggeredSceneId
  );
}

function reject(state: GameState, meta: AccountMeta, message: string) {
  return { meta, result: { state, ok: false, message, notifications: [] as string[] } as CommandResult };
}

function bookingBlock(state: GameState, booking: PendingBooking, executing = false) {
  const scene = SCENES_BY_ID[booking.sceneId];
  const item = [...STORY_APPOINTMENTS, ...OUTING_CATALOG].find(o => o.sceneId === booking.sceneId);
  if (!item || !scene || item.character !== booking.character || !booking.confirmed) return '無效的邀約。';
  const day = booking.scheduledDay, time = booking.scheduledMinute;
  const start = toAbsoluteMinute(day, time);
  if (day < 1 || !Number.isInteger(day) || !Number.isInteger(time) || time < 420 || time + item.minutes > 1440 ||
    (!executing && start < state.virtualMinute)) return '請選擇有效的未來時段。';
  const grace = GAMEPLAY_CONFIG.difficulty[state.difficulty].appointmentGraceMinutes;
  if (executing && (state.virtualMinute < start || state.virtualMinute > start + grace)) return `請準時赴約，可遲到 ${grace} 分鐘。`;
  if (state.activeScene || state.worldlineEnded) return '請先完成目前劇情。';
  if (scene.id === 'qvb.route.06' && (getVirtualDateParts(start).weekdayIndex !== 6 || time < 840 || time > 1020)) return '請約星期六 14:00–17:00。';
  if (scene.id === 'big_j.route.07' && (time < 900 || time > 1080)) return '請約台灣時間 15:00–18:00（日本傍晚）。';
  const block = routeBlock(state, scene, day);
  if (block) return block;
  if (booking.type !== 'call' && (state.inJapan !== item.requiresJapan ||
    (state.inJapan && state.japanReturnDay && day >= state.japanReturnDay))) return '行程所在地與預約不符。';
  const check = evaluateOutingEligibility(state, booking.character, item);
  if (!check.eligible) return check.blockedReason ?? '尚未達成邀約條件。';
  const projected = { ...state, virtualMinute: start, bookings: [...state.bookings.filter(b => b.id !== booking.id), booking] };
  if (scene.category === 'routes' && !evaluateConditions(projected, scene.conditions)) return '尚未符合主線約定條件。';
  const from = executing ? state.virtualMinute : start;
  const finish = from + item.minutes + (executing && booking.type !== 'call' ? estimateTravelMinutes(state.currentMapId, bookingMap(booking)) : 0);
  if (finish > toAbsoluteMinute(day,1440)) return '行程將跨日，請改期。';
  for (const ev of getEventsForDay(state, day)) {
    if (ev.id === 'booking.' + booking.id || !['appointment','class','fixed'].includes(ev.kind) ||
        state.calendar.settledEventIds.includes(ev.id) || !evaluateCalendarRequires(state, ev.requires)) continue;
    if (ev.absStartMinute < finish && ev.absEndMinute > from) return '行程衝突：' + ev.title;
  }
  return null;
}

export function bookingMap(b: PendingBooking) {
  if (b.character !== 'big_j' && b.character !== 'melody') return b.location;
  return b.type === 'meetup' ? 'japan_station' : b.location === 'park' ? 'japan_riverside' : 'japan_street';
}

export function bookOutingOrDateAction(
  state: GameState,
  meta: AccountMeta,
  payload: {
    character: CharacterId;
    sceneId: string;
    day: number;
    minuteOfDay: number;
  }
): { result: CommandResult; meta: AccountMeta } {
  const item = [...STORY_APPOINTMENTS, ...OUTING_CATALOG].find(o => o.sceneId === payload.sceneId);
  const scene = SCENES_BY_ID[payload.sceneId];
  if (!item || !scene || item.character !== payload.character) return reject(state,meta,'找不到符合的主線或外出邀約。');
  const {minutes, costTwd, rizzThreshold: rizzMin, location} = item;
  const booking: PendingBooking = {
    id: `bk_${payload.character}_${payload.sceneId}_${payload.day}`,
    character: payload.character,
    type: scene.trigger === 'date_confirmed' ? 'date' : scene.trigger === 'call_confirmed' ? 'call' : scene.trigger === 'meetup_confirmed' ? 'meetup' : 'outing',
    location,
    sceneId: payload.sceneId,
    scheduledDay: payload.day,
    scheduledMinute: payload.minuteOfDay,
    durationMinutes: minutes,
    costTwd,
    rizzThreshold: rizzMin,
    confirmed: true,
    rescheduleCount: 0
  };

  const reason = bookingBlock(state, booking);
  if (reason) return reject(state, meta, reason);
  const nextState: GameState = {
    ...state,
    bookings: [
      ...state.bookings.filter((b) => b.sceneId !== payload.sceneId),
      booking
    ]
  };
  return finalizeResult(
    state,
    nextState,
    meta,
    `已預約與 ${CHARACTER_BY_ID[payload.character]?.displayName ?? payload.character} 前往 ${location}（Day ${payload.day}，費用將於赴約時結算）`
  );
}

export function executeBookingAction(
  state: GameState,
  meta: AccountMeta,
  bookingId: string
): { result: CommandResult; meta: AccountMeta } {
  const booking = state.bookings.find((b) => b.id === bookingId);
  if (!booking) {
    return { meta, result: { state, ok: false, message: '找不到該預約行程', notifications: [] } };
  }
  const reason = bookingBlock(state, booking, true);
  if (reason) return reject(state, meta, reason);
  const targetMap = booking.type === 'call' ? state.currentMapId : bookingMap(booking);
  const preview = previewAction(state, {
    actionType: 'outing',
    label: `赴約：${booking.location}`,
    durationMinutes: booking.durationMinutes,
    targetMapId: targetMap,
    energyDelta: -10,
    cashCostTwd: booking.costTwd
  });
  if (!preview.canExecute) {
    return { meta, result: { state, ok: false, message: preview.blockedReason ?? '無法赴約', notifications: [] } };
  }

  const charged = chargeTwd(state, booking.costTwd, `與 ${booking.character} 外出 (${booking.location})`);
  if (!charged.ok) {
    return { meta, result: { state, ok: false, message: charged.error ?? '費用不足', notifications: [] } };
  }

  const adv = advanceClockWithBoundaries(charged.state, preview.finishMinute, {
    justCompletedEventId: `booking.${booking.id}`
  });
  // Select outing variant BEFORE mutating attendedOutings / relationship stage so variant selection stays deterministic
  const targetSceneId = selectOutingSceneForBooking(adv.state, booking.sceneId);
  const partnerRel = adv.state.relationships[booking.character];
  const shouldActivateDating =
    Boolean(partnerRel) &&
    booking.type !== 'call' &&
    partnerRel.rawStage !== 'relationship' &&
    (partnerRel.rawStage === 'mutual_interest' ||
      adv.state.flags[`${booking.character}.romance_interest_confirmed`] === true) &&
    canAcceptRomanceWith(adv.state, booking.character).allowed;
  const nextFlags = shouldActivateDating
    ? { ...adv.state.flags, [`${booking.character}.dating_active`]: true }
    : adv.state.flags;
  let nextState: GameState = {
    ...adv.state,
    currentMapId: targetMap,
    bookings: adv.state.bookings,
    flags: nextFlags,
    attendedOutings: Array.from(new Set([...adv.state.attendedOutings, booking.sceneId])),
    calendar: {
      ...adv.state.calendar,
      attendedEventIds: Array.from(new Set([...adv.state.calendar.attendedEventIds, `booking.${booking.id}`])),
      settledEventIds: Array.from(new Set([...adv.state.calendar.settledEventIds, `booking.${booking.id}`]))
    },
    player: {
      ...adv.state.player,
      energy: adjustEnergy(adv.state, -10),
      // Gentle social confidence gain up to 45 from ordinary confirmed outings
      rizz: adv.state.player.rizz < 45 ? Math.min(45, adv.state.player.rizz + 2) : adv.state.player.rizz
    },
    relationships: partnerRel
      ? {
          ...adv.state.relationships,
          [booking.character]: {
            ...partnerRel,
            familiarity: clamp0to100(partnerRel.familiarity + 8),
            trust: clamp0to100(partnerRel.trust + 6),
            affection: clamp0to100(partnerRel.affection + 10)
          }
        }
      : adv.state.relationships
  };
  if (partnerRel) {
    nextState = checkAndQueueStageMemoryGift(nextState, booking.character);
  }

  const started = startScene(nextState, targetSceneId, {
    externalTransaction: true,
    sourceTrigger: SCENES_BY_ID[targetSceneId]?.trigger ?? 'outing_confirmed',
    actionId: `outing_${booking.id}`
  });
  if (!started.started) return reject(state, meta, started.error ?? '無法開始赴約。');
  nextState = { ...started.state, bookings: started.state.bookings.filter(b => b.id !== booking.id) };

  const partnerName = CHARACTER_BY_ID[booking.character]?.displayName ?? booking.character;
  return finalizeResult(
    state,
    nextState,
    meta,
    `與 ${partnerName} 赴約完成（熟悉 +8 · 心動 +10 · 花費 NT$${booking.costTwd}）`,
    adv.notifications,
    targetSceneId
  );
}

export function cancelOrRescheduleBookingAction(
  state: GameState,
  meta: AccountMeta,
  bookingId: string,
  newSlot?: { day: number; minuteOfDay: number }
): { result: CommandResult; meta: AccountMeta } {
  const booking = state.bookings.find((b) => b.id === bookingId);
  if (!booking) {
    return { meta, result: { state, ok: false, message: '找不到預約', notifications: [] } };
  }
  if (newSlot) {
    const reason = bookingBlock(state, { ...booking, scheduledDay: newSlot.day, scheduledMinute: newSlot.minuteOfDay });
    if (reason) return reject(state, meta, reason);
    const nextState: GameState = {
      ...state,
      bookings: state.bookings.map((b) =>
        b.id === bookingId
          ? {
              ...b,
              scheduledDay: newSlot.day,
              scheduledMinute: newSlot.minuteOfDay,
              rescheduleCount: b.rescheduleCount + 1
            }
          : b
      )
    };
    return finalizeResult(state, nextState, meta, `已改期至 Day ${newSlot.day}`);
  }
  const nextState: GameState = {
    ...state,
    bookings: state.bookings.filter((b) => b.id !== bookingId)
  };
  return finalizeResult(state, nextState, meta, '已主動取消預約（未扣除費用）');
}

export function declineCalendarEventAction(
  state: GameState,
  meta: AccountMeta,
  eventId: string
): { result: CommandResult; meta: AccountMeta } {
  const nextState: GameState = {
    ...state,
    calendar: {
      ...state.calendar,
      declinedEventIds: [...new Set([...state.calendar.declinedEventIds, eventId])],
      settledEventIds: [...new Set([...state.calendar.settledEventIds, eventId])]
    }
  };
  return finalizeResult(state, nextState, meta, '已禮貌婉拒邀請（未扣除任何時間或費用）');
}

export function rescheduleCalendarEventAction(
  state: GameState,
  meta: AccountMeta,
  eventId: string,
  newDay: number,
  newMinute: number
): { result: CommandResult; meta: AccountMeta } {
  if (eventId.startsWith('booking.')) return cancelOrRescheduleBookingAction(state,meta,eventId.slice(8),{day:newDay,minuteOfDay:newMinute});
  if (eventId === 'd07.mun_invite' && (newDay < 7 || newDay > 9 || newMinute < 1110 || newMinute > 1350 ||
    toAbsoluteMinute(newDay,newMinute) + 5 >= toAbsoluteMinute(9,1260))) return reject(state,meta,'邀請需在報名截止前的晚間確認。');
  const nextState: GameState = {
    ...state,
    calendar: {
      ...state.calendar,
      rescheduledOverrides: {
        ...state.calendar.rescheduledOverrides,
        [eventId]: { eventId, newDay, newMinute }
      }
    }
  };
  return finalizeResult(state, nextState, meta, `行事曆事件已改期至 Day ${newDay}`);
}

export function talkToNpcAction(
  state: GameState,
  meta: AccountMeta,
  characterId: string,
  actionKind: 'stage_chat' | 'route_next' | 'route_finale' | 'generic_chat' | 'claim_gift' | 'qvb_meme',
  contextMode: 'in_person' | 'phone' = 'in_person'
): { result: CommandResult; meta: AccountMeta } {
  if (characterId.startsWith('bro_') && actionKind === 'qvb_meme') {
    const adv = advanceClockWithBoundaries(state, state.virtualMinute + 5);
    const nextState: GameState = {
      ...adv.state,
      resources: {
        ...adv.state.resources,
        qvb_mentions: adv.state.resources.qvb_mentions + 1
      },
      hsiabopedia: {
        ...adv.state.hsiabopedia,
        qvbMentions: adv.state.hsiabopedia.qvbMentions + 1
      }
    };
    return finalizeResult(
      state,
      nextState,
      meta,
      `對 ${CHARACTER_BY_ID[characterId]?.displayName ?? characterId} 突兀地喊了一聲 QVB（累計 ${nextState.hsiabopedia.qvbMentions} 次）`,
      adv.notifications
    );
  }

  const charId = characterId as CharacterId;
  if (contextMode === 'phone' && Math.max(Number(state.flags['sleep.' + charId] ?? 0),Number(state.flags['busy.' + charId] ?? 0)) > state.virtualMinute)
    return reject(state,meta,'對方現在不方便，晚點再聯絡吧。');
  if (!(CORE_ROMANCE_CANDIDATES as readonly string[]).includes(charId)) {
    const adv = advanceClockWithBoundaries(state, state.virtualMinute + 5);
    return finalizeResult(state, adv.state, meta, `與 ${CHARACTER_BY_ID[characterId]?.displayName ?? characterId} 簡短寒暄`, adv.notifications);
  }

  if (actionKind === 'claim_gift') {
    const giftRes = applyMemoryGiftAcceptance(state, charId);
    if (!giftRes.awardedMemoryId) {
      return { meta, result: { state, ok: false, message: '目前沒有待領取的階段紀念品', notifications: [] } };
    }
    const item = MEMORIES_BY_ID[giftRes.awardedMemoryId];
    return finalizeResult(
      state,
      giftRes.state,
      meta,
      `收到 ${CHARACTER_BY_ID[charId]?.displayName} 贈送的記憶紀念品：${item?.name ?? giftRes.awardedMemoryId}`,
      [],
      undefined,
      giftRes.awardedMemoryId
    );
  }

  if (actionKind === 'stage_chat') {
    const pick = getEligibleStageChat(state, charId, evaluateConditions, { contextMode });
    if (!pick.scene) {
      return { meta, result: { state, ok: false, message: pick.blockedReason ?? '暫無可用對話', notifications: [] } };
    }
    const adv = advanceClockWithBoundaries(state, state.virtualMinute + GAMEPLAY_CONFIG.actions.chat.minutes);
    const relNow = adv.state.relationships[charId];
    const boostedState: GameState = {
      ...adv.state,
      relationships: {
        ...adv.state.relationships,
        [charId]: {
          ...relNow,
          familiarity: clamp0to100(relNow.familiarity + 4),
          trust: clamp0to100(relNow.trust + 3),
          affection: clamp0to100(relNow.affection + 5)
        }
      }
    };
    const started = startScene(boostedState, pick.scene.id, {
      externalTransaction: true,
      sourceTrigger: pick.scene.trigger
    });
    if (!started.started) {
      return { meta, result: { state, ok: false, message: started.error ?? '無法啟動對話', notifications: [] } };
    }
    return finalizeResult(
      state,
      started.state,
      meta,
      `與 ${CHARACTER_BY_ID[charId]?.displayName} 交談（熟悉 +4 · 心動 +5）`,
      adv.notifications,
      pick.scene.id
    );
  }

  if (actionKind === 'route_next' || actionKind === 'route_finale') {
    if (state.activeScene || state.worldlineEnded) return reject(state,meta,'請先完成目前劇情。');
    const pick = getNextEligibleRouteChapter(state, charId, evaluateConditions, {
      includeFinale: actionKind === 'route_finale'
    });
    if (!pick.scene) {
      return {
        meta,
        result: {
          state,
          ok: false,
          message: pick.blockedReason ?? '目前尚無可推進的主線章節（請確認前置對話或預約條件）',
          notifications: []
        }
      };
    }
    if (contextMode === 'phone' && pick.scene.mode !== 'phone' &&
        !(state.flags.japan_trip_completed && ['big_j','melody'].includes(charId) &&
          (pick.scene.id.endsWith('.route.08') || pick.scene.id.endsWith('.mutual_interest'))))
      return reject(state, meta, '這段劇情需要當面交談。');
    // Check if mutual_interest requires fictional gate
    if (pick.scene.id.endsWith('.mutual_interest')) {
      const romCheck = canAcceptRomanceWith(state, charId);
      if (!romCheck.allowed) {
        return { meta, result: { state, ok: false, message: romCheck.reason ?? '戀愛線未開啟', notifications: [] } };
      }
    }
    const adv = advanceClockWithBoundaries(state, state.virtualMinute + GAMEPLAY_CONFIG.actions.chat.minutes);
    const relNow = adv.state.relationships[charId];
    const boostedState: GameState = {
      ...adv.state,
      relationships: {
        ...adv.state.relationships,
        [charId]: {
          ...relNow,
          familiarity: clamp0to100(relNow.familiarity + 5),
          trust: clamp0to100(relNow.trust + 4),
          affection: clamp0to100(relNow.affection + 6)
        }
      }
    };
    const started = startScene(boostedState, pick.scene.id, {
      externalTransaction: true,
      sourceTrigger: pick.scene.trigger
    });
    if (!started.started) {
      return { meta, result: { state, ok: false, message: started.error ?? '無法啟動劇情', notifications: [] } };
    }
    return finalizeResult(
      state,
      started.state,
      meta,
      `推進 ${CHARACTER_BY_ID[charId]?.displayName} 劇情（熟悉 +5 · 心動 +6）`,
      adv.notifications,
      pick.scene.id
    );
  }

  // generic_chat with visible affection & familiarity progression (soft diminishing returns)
  const day = getDayIndex(state.virtualMinute);
  const rel = state.relationships[charId];
  const mult = getGenericRepeatMultiplier(state, charId);
  const famGain = Math.max(2, Math.round(4 * mult));
  const trustGain = Math.max(1, Math.round(2 * mult));
  const affGain = Math.max(2, Math.round(5 * mult));
  const adv = advanceClockWithBoundaries(state, state.virtualMinute + GAMEPLAY_CONFIG.actions.chat.minutes);

  const prevMet = adv.state.metCharacterIds ?? ['melody'];
  const nextMet = prevMet.includes(charId) ? prevMet : [...prevMet, charId];
  let nextState: GameState = {
    ...adv.state,
    metCharacterIds: nextMet,
    player: {
      ...adv.state.player,
      energy: adjustEnergy(adv.state, -GAMEPLAY_CONFIG.actions.chat.energyCost)
    },
    relationships: {
      ...adv.state.relationships,
      [charId]: {
        ...rel,
        familiarity: clamp0to100(rel.familiarity + famGain),
        trust: clamp0to100(rel.trust + trustGain),
        affection: clamp0to100(rel.affection + affGain),
        dailyGenericActionDay: day,
        dailyGenericActionCount: (rel.dailyGenericActionDay === day ? rel.dailyGenericActionCount : 0) + 1
      }
    }
  };
  nextState = checkAndQueueStageMemoryGift(nextState, charId);
  return finalizeResult(
    state,
    nextState,
    meta,
    `與 ${CHARACTER_BY_ID[charId]?.displayName} 交談（熟悉 +${famGain} · 信任 +${trustGain} · 心動 +${affGain}）`,
    adv.notifications
  );
}

export function getJapanTravelAffordability(state: GameState): {
  familySponsoredEligible: boolean;
  selfFundedTargetTwd: number;
  selfFundedAffordable: boolean;
  cashShortfallTwd: number;
} {
  const target = GAMEPLAY_CONFIG.japan.proposedBudgetTwd;
  return {
    familySponsoredEligible: true,
    selfFundedTargetTwd: target,
    selfFundedAffordable: state.player.cashTwd >= target,
    cashShortfallTwd: Math.max(0, target - state.player.cashTwd)
  };
}

export function planOrDepartJapanAction(
  state: GameState,
  meta: AccountMeta,
  mode: 'approve_plan' | 'self_fund' | 'depart'
): { result: CommandResult; meta: AccountMeta } {
  const today = getDayIndex(state.virtualMinute);
  const time = getMinuteOfDay(state.virtualMinute);
  if (state.activeScene || state.inJapan || state.worldlineEnded || state.hsiabopedia.japanTripsCompleted ||
      state.flags.japan_trip_completed) return reject(state, meta, '目前無法重複安排行程。');
  if (today < 23 || today > 37) return reject(state, meta, '日本行程可於第 23–37 天規劃。');
  if (mode !== 'depart' && state.japanBudgetArranged) return reject(state, meta, '已安排預算。');
  if (mode === 'depart') {
    if (today < 26 || time < 960 || time >= 1260) return reject(state, meta, '第 26–37 天 16:00–20:59 可出發。');
    if (state.bookings.some(b => b.confirmed && toAbsoluteMinute(b.scheduledDay,b.scheduledMinute) >= state.virtualMinute &&
      b.scheduledDay < today + GAMEPLAY_CONFIG.japan.durationDays)) return reject(state, meta, '旅途中已有其他預約，請先改期。');
  }
  if (mode === 'approve_plan') {
    let nextState: GameState = {
      ...state,
      japanPlanApproved: true,
      japanBudgetArranged: true
    };
    let triggeredSceneId: string | undefined;
    if (!nextState.completedScenes['common.13']) {
      const started = startScene(nextState, 'common.13', {
        externalTransaction: true,
        sourceTrigger: 'japan_planning'
      });
      if (started.started) {
        nextState = started.state;
        triggeredSceneId = 'common.13';
      }
    }
    return finalizeResult(state, nextState, meta, '家人核准日本行程與家庭贊助預算！', [], triggeredSceneId);
  }

  if (mode === 'self_fund') {
    const cost = GAMEPLAY_CONFIG.japan.proposedBudgetTwd;
    if (state.player.cashTwd < cost) {
      return {
        meta,
        result: {
          state,
          ok: false,
          message: `現金儲蓄不足（自費預估需要 NT$${cost}，目前現金 NT$${state.player.cashTwd}，可使用家庭贊助方案）`,
          notifications: []
        }
      };
    }
    const charged = chargeTwd(state, cost, '自費預備日本五日行程旅費');
    if (!charged.ok) {
      return { meta, result: { state, ok: false, message: charged.error ?? '費用不足', notifications: [] } };
    }
    let nextState: GameState = {
      ...charged.state,
      japanPlanApproved: true,
      japanBudgetArranged: true
    };
    let triggeredSceneId: string | undefined;
    if (!nextState.completedScenes['common.13']) {
      const started = startScene(nextState, 'common.13', {
        externalTransaction: true,
        sourceTrigger: 'japan_planning'
      });
      if (started.started) {
        nextState = started.state;
        triggeredSceneId = 'common.13';
      }
    }
    return finalizeResult(state, nextState, meta, `已自費完成日本行程旅費準備（NT$${cost}）！`, [], triggeredSceneId);
  }

  if (!state.japanPlanApproved || !state.japanBudgetArranged) {
    return { meta, result: { state, ok: false, message: '需先完成日本旅行計畫與預算確認。', notifications: [] } };
  }
  const day = getDayIndex(state.virtualMinute);
  const adv = advanceClockWithBoundaries(state, state.virtualMinute + 180);
  const nextState: GameState = {
    ...adv.state,
    inJapan: true,
    japanDepartDay: day,
    japanReturnDay: day + GAMEPLAY_CONFIG.japan.durationDays,
    currentMapId: 'japan_station',
    playerCell: [1, 10]
  };
  return finalizeResult(
    state,
    nextState,
    meta,
    `出發前往日本！預計進行 ${GAMEPLAY_CONFIG.japan.durationDays} 日行程（Day ${day}–${day + GAMEPLAY_CONFIG.japan.durationDays}）`,
    adv.notifications
  );
}

export function startGroupSceneAction(
  state: GameState,
  meta: AccountMeta,
  sceneId: string
): { result: CommandResult; meta: AccountMeta } {
  if (!isPhoneSceneContextEligible(state,sceneId)) return reject(state,meta,'目前不適合開啟這段群聊。');
  if (SCENES_BY_ID[sceneId]?.category === 'routes' || sceneId.startsWith('jj.mun.')) return reject(state,meta,'請從角色或行事曆進入主線。');
  if (state.flags['group_left'] === true && sceneId !== 'boys.war.rejoin') {
    return { meta, result: { state, ok: false, message: '目前已離開男生群組，僅可先嘗試重新加入或私聊個別成員。', notifications: [] } };
  }
  const scene = SCENES_BY_ID[sceneId];
  if (!scene) {
    return { meta, result: { state, ok: false, message: '找不到群組對話場景', notifications: [] } };
  }
  if (!evaluateConditions(state, scene.conditions)) {
    return { meta, result: { state, ok: false, message: '尚未滿足觸發條件（例如重返冷卻時間未滿 60 天）。', notifications: [] } };
  }
  const adv = advanceClockWithBoundaries(state, state.virtualMinute + GAMEPLAY_CONFIG.actions.groupChat.minutes);
  const started = startScene(adv.state, sceneId, {
    externalTransaction: true,
    sourceTrigger: scene.trigger
  });
  if (!started.started) {
    return { meta, result: { state, ok: false, message: started.error ?? '啟動失敗', notifications: [] } };
  }
  return finalizeResult(state, started.state, meta, `開啟群聊事件：${scene.title}`, adv.notifications, sceneId);
}

export function selectSemesterEndingId(state: GameState): string {
  // An outcome from an older semester fallback can exist without a played finale.
  const eligibleEndings = ALL_SCENES.filter((scene) => {
    if (
      scene.category !== 'endings' ||
      state.completedScenes[scene.id] ||
      !evaluateConditions(state, scene.conditions)
    ) {
      return false;
    }

    if (scene.endingType === 'romance' || scene.endingType === 'friendship') {
      const character = CORE_ROMANCE_CANDIDATES.find((id) => id === scene.character);
      if (!character || !state.completedScenes[`${character}.route.08`]) return false;
      if (scene.endingType === 'romance') {
        return (
          canAcceptRomanceWith(state, character).allowed &&
          state.flags[`${character}.romance_interest_confirmed`] === true &&
          state.flags['exclusive_commitment'] === character
        );
      }
    }

    return true;
  });
  const endingRank = (type?: string | null): number => {
    switch (type) {
      case 'romance':
        return 0;
      case 'friendship':
        return 1;
      case 'route_bad':
        return 2;
      case 'secret':
        return 3;
      case 'life':
        return 4;
      case 'global_bad':
        return 5;
      default:
        return 6;
    }
  };
  const rankedEligible = [...eligibleEndings].sort(
    (a, b) =>
      endingRank(a.endingType) - endingRank(b.endingType) ||
      b.priority - a.priority ||
      a.id.localeCompare(b.id)
  );
  const preferredEligible = rankedEligible[0];
  if (preferredEligible) return preferredEligible.id;

  // Close the semester with a life ending when there's no pending relationship epilogue.
  if (state.player.grades.average < 50 && SCENES_BY_ID['life.academic_bad']) {
    return 'life.academic_bad';
  }
  if (state.player.grades.average >= 85 && SCENES_BY_ID['life.academic']) {
    return 'life.academic';
  }
  if (state.resources.vex_morale >= 70 && state.hsiabopedia.vexWins >= 1 && SCENES_BY_ID['life.vex']) {
    return 'life.vex';
  }
  return SCENES_BY_ID['life.balanced'] ? 'life.balanced' : 'life.brotherhood';
}

export function triggerAnyEligibleEnding(
  state: GameState,
  meta: AccountMeta
): { result: CommandResult; meta: AccountMeta } {
  const currentDay = getDayIndex(state.virtualMinute);
  if (state.inJapan || state.worldlineEnded || state.activeScene)
    return reject(state, meta, '請先完成目前行程或劇情。');
  if (currentDay < 35 && !state.qaConfig.isQaFixture) {
    return {
      meta,
      result: {
        state,
        ok: false,
        message: `主線尚在推進中（第 ${currentDay} / 35 天），正式結局將於第 35 天後的終章階段開放結算。`,
        notifications: []
      }
    };
  }
  const targetId = selectSemesterEndingId(state);
  const candidate = SCENES_BY_ID[targetId];
  if (!candidate) {
    return { meta, result: { state, ok: false, message: '目前尚無可結算的新結局條件達成。', notifications: [] } };
  }
  const markedState: GameState = {
    ...state,
    flags: {
      ...state.flags,
      semester_climax_resolved: true
    }
  };
  const started = startScene(markedState, candidate.id, {
    externalTransaction: true,
    sourceTrigger: 'ending_ready'
  });
  if (!started.started) {
    return { meta, result: { state, ok: false, message: started.error ?? '無法開啟結局', notifications: [] } };
  }
  return finalizeResult(state, started.state, meta, `結局篇章：${candidate.title}`, [], candidate.id);
}

export function canStartNgPlus(meta?: AccountMeta): boolean {
  return Boolean(meta?.ngPlusUnlocked || meta?.unlockedEndings.some(id => SCENES_BY_ID[id] && SCENES_BY_ID[id].endingType !== 'global_bad'));
}

export function createNgPlusFromState(
  state: GameState,
  meta: AccountMeta
): { result: CommandResult; meta: AccountMeta } {
  if (!canStartNgPlus(meta)) {
    return { meta, result: { state, ok: false, message: '需先達成至少一個主線或人生結局才可開啟 New Game+。', notifications: [] } };
  }
  const fresh = createNewGameState({
    name: `${state.name} (NG+)`,
    difficulty: state.difficulty,
    seed: state.rngSeed + 101,
    fictionalRomanceEnabled: state.qaConfig.fictionalRomanceEnabled,
    giaFictionalPeerApproved: state.qaConfig.giaFictionalPeerApproved,
    isNgPlus: true,
    ngPlusCount: state.ngPlusCount + 1,
    startWithIntroScene: false
  });
  const started = startScene(fresh, 'special.ngplus', {
    externalTransaction: true,
    sourceTrigger: 'special_calendar'
  });
  const finalState = started.started ? started.state : fresh;
  return finalizeResult(
    state,
    finalState,
    { ...meta, ngPlusUnlocked: true },
    '已啟動 New Game+ 時間線（保留圖鑑、成就與稱號，重置日期、好感、金錢與房間）',
    [],
    'special.ngplus'
  );
}

export function configureAutopilotAction(
  state: GameState,
  meta: AccountMeta,
  config: Partial<{
    priority: AutopilotPriority;
    reserveFreeMinutes: number;
    freeTimeMode: AutopilotFreeTimeMode;
    sleepBeforeMinute: number;
  }>
): { result: CommandResult; meta: AccountMeta } {
  const nextPriority = config.priority ?? state.autopilot.priority ?? 'balanced';
  const nextReserve = Math.max(
    0,
    Math.min(360, Math.round(config.reserveFreeMinutes ?? state.autopilot.reserveFreeMinutes ?? 120))
  );
  const nextFreeMode = config.freeTimeMode ?? state.autopilot.freeTimeMode ?? 'continuous';
  const nextSleepCutoff = Math.max(
    1140,
    Math.min(1440, Math.round(config.sleepBeforeMinute ?? state.autopilot.sleepBeforeMinute ?? 1380))
  );
  const draft: GameState = {
    ...state,
    autopilot: {
      ...state.autopilot,
      priority: nextPriority,
      reserveFreeMinutes: nextReserve,
      freeTimeMode: nextFreeMode,
      sleepBeforeMinute: nextSleepCutoff
    }
  };
  const plan = computeNextAutopilotStep(draft);
  const updated: GameState = {
    ...draft,
    autopilot: {
      ...draft.autopilot,
      warnings: plan.warnings,
      plannedQueue: plan.plannedQueue
    }
  };
  return finalizeResult(
    state,
    updated,
    meta,
    `Autopilot 2.0 已更新（優先權：${nextPriority}，每日保留自由時間 ${nextReserve}m）`,
    plan.warnings
  );
}

export function stepAutopilotAction(
  state: GameState,
  meta: AccountMeta
): { result: CommandResult; meta: AccountMeta } {
  const plan = computeNextAutopilotStep(state);
  if (!plan.canRun || !plan.stepType) {
    const paused: GameState = {
      ...state,
      autopilot: {
        ...state.autopilot,
        enabled: false,
        pauseReason: plan.pauseReason,
        warnings: plan.warnings,
        plannedQueue: plan.plannedQueue
      }
    };
    return {
      meta,
      result: {
        state: paused,
        ok: false,
        message: plan.pauseReason ?? 'Autopilot 已暫停',
        notifications: plan.warnings
      }
    };
  }

  let exec: { result: CommandResult; meta: AccountMeta };
  switch (plan.stepType) {
    case 'attend_class':
      exec = attendClassAction(state, meta, plan.event!);
      break;
    case 'attend_fixed': {
      const ev = plan.event!;
      if (ev.id === 'd20.mun1') {
        exec = munAction(state, meta, 'attend_day1');
      } else if (ev.id === 'd21.mun2') {
        exec = munAction(state, meta, 'attend_day2');
      } else if (ev.location === 'vex_venue') {
        const myScore = Math.max(24, Math.min(72, Math.round(state.resources.vex_readiness * 0.72 + 12)));
        exec = commitVexMatchAction(state, meta, {
          score: myScore,
          opponentScore: 34,
          simulated: true,
          calendarEventId: ev.id
        });
      } else {
        exec = vexPrepAction(state, meta, 'full_team');
      }
      break;
    }
    case 'annotation':
      exec = workAnnotationAction(state, meta, {
        minutes: plan.durationMinutes === 60 ? 60 : 30,
        autoStudy: true
      });
      break;
    case 'submit_annotation':
      exec = submitAnnotationAction(state, meta);
      break;
    case 'rest':
      exec = restNapAction(state, meta);
      break;
    case 'sleep':
      exec = sleepUntilMorningAction(state, meta);
      break;
    case 'hsr_daily':
      exec = hsrDailyAction(state, meta);
      break;
    case 'vex_prep':
      exec = vexPrepAction(state, meta, 'mechanical');
      break;
    case 'mun_prep':
      exec = munAction(state, meta, state.munState.paperSubmitted ? 'practice_speech' : 'write_paper');
      break;
    case 'social_chat':
      exec = talkToNpcAction(state, meta, plan.targetCharacterId ?? 'qvb', 'generic_chat', 'in_person');
      break;
    case 'secret_book':
      exec = secretStudyAction(state, meta, plan.durationMinutes === 60 ? 60 : 30);
      break;
    case 'wait':
      exec = waitMinutes(
        state,
        meta,
        plan.durationMinutes ??
          Math.max(5, (plan.event?.startMinute ?? getMinuteOfDay(state.virtualMinute) + 15) - getMinuteOfDay(state.virtualMinute))
      );
      break;
  }

  // Refresh 72h rolling warnings & queue onto resulting state
  const postPlan = computeNextAutopilotStep(exec.result.state);
  return {
    meta: exec.meta,
    result: {
      ...exec.result,
      state: {
        ...exec.result.state,
        autopilot: {
          ...exec.result.state.autopilot,
          pauseReason: postPlan.canRun ? null : postPlan.pauseReason,
          warnings: postPlan.warnings,
          plannedQueue: postPlan.plannedQueue
        }
      }
    }
  };
}

export function setDifficultyAction(
  state: GameState,
  meta: AccountMeta,
  difficulty: Difficulty
): { result: CommandResult; meta: AccountMeta } {
  return finalizeResult(
    state,
    { ...state, difficulty },
    meta,
    `遊戲難度已切換為 ${difficulty.toUpperCase()}`
  );
}

export function setPlayerPositionInMap(
  state: GameState,
  cell: [number, number],
  facing: Facing
): GameState {
  return {
    ...state,
    playerCell: cell,
    playerFacing: facing
  };
}

export function applyScratchHeadCosmetic(state: GameState, meta: AccountMeta): { result: CommandResult; meta: AccountMeta } {
  return finalizeResult(
    state,
    {
      ...state,
      hsiabopedia: {
        ...state.hsiabopedia,
        headScratches: state.hsiabopedia.headScratches + 1
      }
    },
    meta,
    'Hsiabo 抓了抓頭 🤔'
  );
}

export function startOptionalArcChapterAction(
  state: GameState,
  meta: AccountMeta,
  sceneId: string,
  options?: { contextMode?: 'in_person' | 'phone'; insideActivity?: boolean }
): { result: CommandResult; meta: AccountMeta } {
  const scene = SCENES_BY_ID[sceneId];
  const expMeta = EXPANSION_SCENE_META[sceneId];
  if (!scene || !expMeta || expMeta.pool !== 'arcs') {
    return { meta, result: { state, ok: false, message: '找不到該支線章節', notifications: [] } };
  }

  if (options?.contextMode === 'phone' && !isPhoneSceneContextEligible(state,sceneId)) return reject(state,meta,'對方現在不方便。');
  const check = evaluateExpansionSceneEligibility(state, sceneId, {
    contextMode: options?.contextMode ?? 'any'
  });
  if (!check.eligible) {
    return { meta, result: { state, ok: false, message: check.reason ?? '目前無法開啟此支線章節', notifications: [] } };
  }

  const minutes = options?.insideActivity ? 0 : expMeta.minutes ?? 5;
  const adv = minutes > 0
    ? advanceClockWithBoundaries(state, state.virtualMinute + minutes)
    : { state, notifications: [] };

  const started = startScene(adv.state, sceneId, {
    externalTransaction: true,
    sourceTrigger: scene.trigger
  });
  if (!started.started) {
    return { meta, result: { state, ok: false, message: started.error ?? '啟動支線失敗', notifications: [] } };
  }
  return finalizeResult(
    state,
    started.state,
    meta,
    `支線章節：${expMeta.arcTitle ?? scene.title} (${expMeta.chapter ?? 1}/6)`,
    adv.notifications,
    sceneId
  );
}

export function startDynamicBoysGroupChatAction(
  state: GameState,
  meta: AccountMeta
): { result: CommandResult; meta: AccountMeta } {
  const picked = selectBoysGroupScene(state);
  if (!picked.scene) {
    return { meta, result: { state, ok: false, message: picked.blockedReason ?? '暫無可用群聊事件', notifications: [] } };
  }
  const adv = advanceClockWithBoundaries(state, state.virtualMinute + GAMEPLAY_CONFIG.actions.groupChat.minutes);
  const started = startScene(adv.state, picked.scene.id, {
    externalTransaction: true,
    sourceTrigger: picked.scene.trigger
  });
  if (!started.started) {
    return { meta, result: { state, ok: false, message: started.error ?? '啟動群聊失敗', notifications: [] } };
  }
  return finalizeResult(
    state,
    started.state,
    meta,
    `群聊日常：${picked.scene.title}`,
    adv.notifications,
    picked.scene.id
  );
}

export function startOptInRemoteGroupChatAction(
  state: GameState,
  meta: AccountMeta
): { result: CommandResult; meta: AccountMeta } {
  const picked = selectOptInGroupScene(state);
  if (!picked.scene) {
    return { meta, result: { state, ok: false, message: picked.blockedReason ?? '暫無跨海群聊事件', notifications: [] } };
  }
  const minutes = EXPANSION_SCENE_META[picked.scene.id]?.minutes ?? 10;
  const adv = advanceClockWithBoundaries(state, state.virtualMinute + minutes);
  const started = startScene(adv.state, picked.scene.id, {
    externalTransaction: true,
    sourceTrigger: picked.scene.trigger
  });
  if (!started.started) {
    return { meta, result: { state, ok: false, message: started.error ?? '啟動跨海群聊失敗', notifications: [] } };
  }
  return finalizeResult(
    state,
    started.state,
    meta,
    `跨海群聊：${picked.scene.title}`,
    adv.notifications,
    picked.scene.id
  );
}

export function startMixedCampusSceneAction(
  state: GameState,
  meta: AccountMeta,
  preferredSceneId?: string
): { result: CommandResult; meta: AccountMeta } {
  const candidates = getAvailableCoPresentCampusScenes(state);
  const target = preferredSceneId
    ? candidates.find((c) => c.id === preferredSceneId)
    : candidates[0];
  if (!target) {
    return {
      meta,
      result: { state, ok: false, message: '目前所在位置或同場角色暫無可用的多人事件', notifications: [] }
    };
  }
  const minutes = EXPANSION_SCENE_META[target.id]?.minutes ?? 10;
  const adv = advanceClockWithBoundaries(state, state.virtualMinute + minutes);
  const started = startScene(adv.state, target.id, {
    externalTransaction: true,
    sourceTrigger: target.trigger
  });
  if (!started.started) {
    return { meta, result: { state, ok: false, message: started.error ?? '啟動群體事件失敗', notifications: [] } };
  }
  return finalizeResult(
    state,
    started.state,
    meta,
    `校園群體事件：${target.title}`,
    adv.notifications,
    target.id
  );
}

export function startNgPlusSceneAction(
  state: GameState,
  meta: AccountMeta,
  options: { characterId?: CharacterId; contextMode: 'in_person' | 'phone' | 'boys_group' }
): { result: CommandResult; meta: AccountMeta } {
  const target = selectNgPlusScene(state, options);
  if (!target) {
    return {
      meta,
      result: { state, ok: false, message: '目前無可用的 New Game+ 特別對話（或已達今日上限）', notifications: [] }
    };
  }
  const minutes = EXPANSION_SCENE_META[target.id]?.minutes ?? 5;
  const adv = advanceClockWithBoundaries(state, state.virtualMinute + minutes);
  const started = startScene(adv.state, target.id, {
    externalTransaction: true,
    sourceTrigger: target.trigger
  });
  if (!started.started) {
    return { meta, result: { state, ok: false, message: started.error ?? '啟動 NG+ 對話失敗', notifications: [] } };
  }
  return finalizeResult(
    state,
    started.state,
    meta,
    `New Game+：${target.title}`,
    adv.notifications,
    target.id
  );
}

export function attendSpecialCalendarEventAction(
  state: GameState,
  meta: AccountMeta,
  eventId: string
): { result: CommandResult; meta: AccountMeta } {
  const day = getDayIndex(state.virtualMinute);
  const ev = getEventsForDay(state, day).find((e) => e.id === eventId);
  if (!ev || !ev.sceneId) {
    return { meta, result: { state, ok: false, message: '找不到今日對應的行事曆特別活動', notifications: [] } };
  }
  if (state.activeScene || state.worldlineEnded) return reject(state,meta,'請先完成目前劇情。');
  if (state.calendar.attendedEventIds.includes(ev.id)) {
    return { meta, result: { state, ok: false, message: '此活動今日已參與過了', notifications: [] } };
  }

  if (ev.id.startsWith('booking.')) return executeBookingAction(state, meta, ev.id.slice(8));
  const scene = SCENES_BY_ID[ev.sceneId];
  if (!scene || !evaluateCalendarRequires(state, ev.requires) || state.calendar.declinedEventIds.includes(ev.id)) return reject(state, meta, '前置活動尚未完成。');
  if (scene.category === 'routes' || ev.sceneId === 'common.11' || ev.sceneId === 'jj.mun.01' || ev.sceneId === 'common.13') {
    if (state.virtualMinute < ev.absStartMinute || state.virtualMinute >= ev.absEndMinute) return reject(state, meta, '目前不在活動時段內。');
    if (scene.id === 'common.11' && (state.currentMapId !== 'vex_venue' || state.completedScenes['common.11'])) return reject(state,meta,'請先在比賽早上抵達 VEX 會場。');
    if (scene.id === 'jj.mun.01') return munAction(state, meta, 'register');
    const reason = routeBlock(state, scene);
    if (reason) return reject(state, meta, reason);
    if (scene.trigger === 'call_confirmed') {
      const booked = bookOutingOrDateAction(state, meta, { character: 'big_j', sceneId: scene.id, day, minuteOfDay: getMinuteOfDay(state.virtualMinute) });
      if (!booked.result.ok) return booked;
      return executeBookingAction(booked.result.state, meta, booked.result.state.bookings.at(-1)!.id);
    }
    if (!evaluateConditions(state, scene.conditions)) return reject(state, meta, '尚未完成前置劇情。');
  }
  if (ev.sceneId === 'common.13') return planOrDepartJapanAction(state,meta,'approve_plan');
  const targetSceneId = selectSpecialEventScene(state, ev.sceneId);
  const duration = Math.max(0, ev.durationMinutes);
  const adv =
    duration > 0
      ? advanceClockWithBoundaries(state, state.virtualMinute + duration, { justCompletedEventId: ev.id })
      : { state, notifications: [] };

  let nextState: GameState = {
    ...adv.state,
    calendar: {
      ...adv.state.calendar,
      attendedEventIds: [...adv.state.calendar.attendedEventIds, ev.id],
      settledEventIds: adv.state.calendar.settledEventIds.includes(ev.id)
        ? adv.state.calendar.settledEventIds
        : [...adv.state.calendar.settledEventIds, ev.id]
    }
  };

  if (ev.id === 'd06.scrimmage') nextState.currentMapId = 'vex_venue';
  const started = startScene(nextState, targetSceneId, {
    externalTransaction: true,
    sourceTrigger: SCENES_BY_ID[targetSceneId]?.trigger ?? 'special_calendar'
  });
  if (!started.started) return reject(state, meta, started.error ?? '無法參與活動。');
  nextState = started.state;
  return finalizeResult(
    state,
    nextState,
    meta,
    '已參與校園活動',
    adv.notifications,
    targetSceneId
  );
}

export function markMessageThreadRead(
  state: GameState,
  meta: AccountMeta,
  threadId: string
): { result: CommandResult; meta: AccountMeta } {
  const th = state.messages.threads[threadId];
  if (!th) {
    return { meta, result: { state, ok: false, message: '找不到訊息對話串', notifications: [] } };
  }
  if (th.unreadCount === 0 && th.lastReadMinute === state.virtualMinute) {
    return { meta, result: { state, ok: true, message: '已讀', notifications: [] } };
  }
  const nextState: GameState = {
    ...state,
    messages: {
      ...state.messages,
      threads: {
        ...state.messages.threads,
        [threadId]: {
          ...th,
          unreadCount: 0,
          lastReadMinute: state.virtualMinute
        }
      }
    }
  };
  return finalizeResult(state, nextState, meta, `${th.title} 已讀`);
}
