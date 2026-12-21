import type {
  CharacterId,
  NormalizedStage,
  RawStage,
  ResourceKey,
  SceneEffect,
  CalendarEventTemplate
} from '@hsiabo/content';

export type Difficulty = 'easy' | 'normal' | 'hard';
export type AutopilotPriority = 'balanced' | 'academic' | 'social' | 'gaming' | 'vex_mun';
export type AutopilotFreeTimeMode = 'continuous' | 'total';
export type Facing = 'ne' | 'nw' | 'se' | 'sw';
export type QuizLastOutcome = 'reported' | 'refused' | 'helped' | 'high_score' | null;
export type PresentationThemeMode = 'follow_time' | 'light' | 'dark';

export interface RelationshipState {
  familiarity: number;
  trust: number;
  affection: number;
  awkwardness: number;
  cp: number;
  rawStage: RawStage | 'acquaintances';
  lastStageChangeDay: number;
  lastMajorRouteDay: number;
  dailyStageChatCount: number;
  dailyStageChatDay: number;
  dailyGenericActionCount: number;
  dailyGenericActionDay: number;
  birthdayDisclosed: boolean;
  boundaryViolations: number;
  repairDeadlineDay: number | null;
  repairWindowClosed: boolean;
  repeatedBoundaryConflict: boolean;
  awardedMemoryStages: NormalizedStage[];
  pendingGiftStage: NormalizedStage | null;
  pendingGiftCandidateId: string | null;
}

export interface WalletTransaction {
  id: string;
  virtualMinute: number;
  label: string;
  amountTwd: number;
  method: 'cash' | 'card' | 'allowance' | 'virtual_hsr';
}

export interface GradeRecord {
  id: string;
  day: number;
  subject: string;
  score: number;
  source: 'tutorial' | 'vocab_quiz' | 'annotation' | 'exam' | 'simulation';
  note?: string;
}

export interface ChatMessageEntry {
  id: string;
  senderId: string;
  senderName: string;
  text: string;
  virtualMinute: number;
  isPlayer: boolean;
  sceneId?: string;
}

export interface ChatThread {
  id: string;
  title: string;
  type: 'private' | 'group' | 'vex';
  participantIds: string[];
  unreadCount: number;
  lastReadMinute?: number;
  messages: ChatMessageEntry[];
}

export interface ActiveQuizSession {
  id: string;
  day: number;
  subject: string;
  questionIds: string[];
  currentIndex: number;
  answers: Record<string, string | number>;
  elapsedSecondsPerItem: Record<string, number>;
  helpedUsed: boolean;
  helpOutcome: 'none' | 'refused' | 'helped' | 'reported';
  askBehindEligible: boolean;
  untimed: boolean;
  submitted: boolean;
  score: number | null;
}

export interface ActiveSceneState {
  sceneId: string;
  nodeId: string;
  pendingEffects: SceneEffect[];
  actionId: string;
  externalTransaction: boolean;
  replayMode: boolean;
  sourceTrigger: string;
  history: { speaker: string; text: string }[];
  returnMapId?: string;
}

export interface PendingBooking {
  id: string;
  character: CharacterId;
  type: 'outing' | 'date' | 'call' | 'meetup';
  location: string;
  sceneId: string;
  scheduledDay: number;
  scheduledMinute: number;
  durationMinutes: number;
  costTwd: number;
  rizzThreshold: number;
  confirmed: boolean;
  rescheduleCount: number;
}

export interface RescheduledEventOverride {
  eventId: string;
  newDay: number;
  newMinute: number;
}

export interface CalendarRuntimeState {
  settledEventIds: string[];
  attendedEventIds: string[];
  missedEventIds: string[];
  declinedEventIds: string[];
  acceptedInvitationIds: string[];
  customEvents: Array<CalendarEventTemplate & { day: number }>;
  rescheduledOverrides: Record<string, RescheduledEventOverride>;
  lastEvaluatedMinute: number;
  missedMajorCountByDay: Record<number, number>;
  remindersSeen: string[];
}

export interface GameState {
  schemaVersion: number;
  contentVersion: string;
  assetVersion: string;
  timelineId: string;
  name: string;
  parentTimelineId: string | null;
  revision: number;
  baseRevision: number;
  createdAtIso: string;
  updatedAtIso: string;
  virtualMinute: number;
  rngSeed: number;
  rngCounter: number;
  difficulty: Difficulty;
  isNgPlus: boolean;
  ngPlusCount: number;
  worldlineEnded: boolean;
  currentMapId: string;
  playerCell: [number, number];
  playerFacing: Facing;
  inJapan: boolean;
  japanPlanApproved: boolean;
  japanBudgetArranged: boolean;
  japanDepartDay: number | null;
  japanReturnDay: number | null;
  player: {
    energy: number;
    rizz: number;
    cashTwd: number;
    cardSpentThisMonthTwd: number;
    cardMonthIndex: number;
    cardRestricted: boolean;
    nextAllowanceDay: number;
    skills: {
      stem: number;
      english: number;
      social: number;
      robotics: number;
      speaking: number;
      gaming: number;
      discipline: number;
    };
    grades: {
      average: number;
      literature: number;
      english: number;
      math: number;
      physics: number;
      chemistry: number;
      history: number;
    };
    gradeHistory: GradeRecord[];
    secretPrepScore: number;
    stellarJade: number;
    hsrDailyDoneDay: number;
    hsrCollectionCount: number;
    fictional648Count: number;
    last648PurchaseDay: number;
    walletHistory: WalletTransaction[];
  };
  resources: Record<ResourceKey, number>;
  vexPrep: {
    mechanical: number;
    autonomous: number;
    driver: number;
    team: number;
    equipment: number;
    matchesPlayed: number;
    matchesWon: number;
  };
  munState: {
    registered: boolean;
    paperProgress: number;
    paperSubmitted: boolean;
    speechPracticed: boolean;
    unpreparedFallbackUsed: boolean;
    conferenceCompleted: boolean;
    awardEarned: boolean;
  };
  annotation: {
    activeTaskId: string | null;
    workMinutesDone: number;
    baseWorkMinutes: number;
    qualityScore: number;
    evidenceScore: number;
    dueDay: number | null;
    dueMinute: number | null;
    submitted: boolean;
    overdueApplied: boolean;
    weekendMinutesThisWeek: number;
    weekendWeekIndex: number;
    practiceIndex: number;
    completedCount: number;
  };
  vocab: {
    seenWordIds: string[];
    wrongWordIds: string[];
    masteredWordIds: string[];
    quizCount: number;
    perfectQuizCount: number;
    lastOutcome: QuizLastOutcome;
    activeQuiz: ActiveQuizSession | null;
    classQuizDoneIds: string[];
  };
  rizzDoneClassIds: string[];
  academicReview: {
    poorPeriodsConsecutive: number;
    warningIssuedDay: number | null;
    recoveryDeadlineDay: number | null;
    attendanceMissedThisWeek: number;
    attendanceTotalThisWeek: number;
    lastReviewedWeek: number;
  };
  relationships: Record<CharacterId, RelationshipState>;
  metCharacterIds: string[];
  bookings: PendingBooking[];
  attendedOutings: string[];
  flags: Record<string, boolean | string | number | null>;
  completedScenes: Record<string, { count: number; firstDay: number; lastDay: number }>;
  sceneCooldownUntilDay: Record<string, number>;
  dreamLastShownDay: Record<string, number>;
  lastDreamNightDay: number;
  completedActionIds: string[];
  calendar: CalendarRuntimeState;
  activeScene: ActiveSceneState | null;
  messages: {
    threads: Record<string, ChatThread>;
    groupMembers: string[];
    groupLeftDay: number | null;
    war1Day: number | null;
    war2Day: number | null;
  };
  inventory: {
    ownedMemoryIds: string[];
    shelfPlacements: Record<string, string>; // anchorId -> memoryId (20 fixed anchors)
  };
  hsiabopedia: {
    qvbMentions: number;
    secretBookMinutes: number;
    bookDenials: number;
    annotationMinutesTotal: number;
    headScratches: number;
    deadlinesMetOnTime: number;
    vexWins: number;
    munConferencesCompleted: number;
    munAwards: number;
    maxStellarJade: number;
    fictional648Purchases: number;
    groupWarsCompleted: number;
    groupRejoins: number;
    consecutiveBeforeMidnightSleeps: number;
    lastSleepBeforeMidnightDay: number;
    consecutiveDaysAllMajorCommitments: number;
    japanTripsCompleted: number;
    hsrPlayedTodayDay: number;
    majorSocialConflictTodayDay: number;
    weekendMaxAnnotationMinutes: number;
  };
  daySummary: {
    day: number;
    eventsAttended: string[];
    eventsMissed: string[];
    notes: string[];
    lastDreamSceneId: string | null;
  };
  autopilot: {
    enabled: boolean;
    priority: AutopilotPriority;
    reserveFreeMinutes: number;
    freeTimeMode: AutopilotFreeTimeMode;
    sleepBeforeMinute: number;
    pauseReason: string | null;
    warnings: string[];
    plannedQueue: Array<{ label: string; kind: string; minutes: number }>;
  };
  qaConfig: {
    fictionalRomanceEnabled: boolean;
    giaFictionalPeerApproved: boolean;
    isQaFixture: boolean;
  };
  expansionDispatch: {
    dailyPoolCounts: Record<string, { day: number; count: number }>;
    migratedFromContentVersion: string | null;
    migrationDay: number | null;
  };
  diagnostics: string[];
  replayableBookmark?: boolean;
  lastSaveMeta?: {
    slotId: string;
    deviceId: string;
    savedAtIso: string;
  };
}

export interface AccountMeta {
  accountId: string;
  schemaVersion: number;
  galleryCgIds: string[];
  unlockedEndings: string[];
  unlockedMemoryIds: string[];
  unlockedDreamIds: string[];
  achievements: string[];
  titles: string[];
  ngPlusUnlocked: boolean;
  settings: {
    audioVolume: number;
    bgmVolume?: number;
    muted: boolean;
    reducedMotion: boolean;
    textSpeed: 'slow' | 'normal' | 'fast';
    accessibleRizz: boolean;
    untimedVocab: boolean;
    preferGreybox: boolean;
    preferGreyboxExplicit?: boolean;
    autoSaveEnabled: boolean;
    presentationThemeMode?: PresentationThemeMode;
    vnPresentationMode?: 'aokana' | 'classic' | 'senren';
    vnPresentationModeExplicit?: boolean;
  };
}

export interface ActionPreview {
  actionType: string;
  label: string;
  durationMinutes: number;
  travelMinutes: number;
  finishMinute: number;
  energyDelta: number;
  cashCostTwd: number;
  cardCostTwd: number;
  conflicts: Array<{ eventId: string; title: string; startMinute: number; kind: string }>;
  warnings: string[];
  canExecute: boolean;
  blockedReason: string | null;
}

export interface CommandResult {
  state: GameState;
  ok: boolean;
  message: string;
  triggeredSceneId?: string;
  unlockedAchievements?: string[];
  newlyAwardedMemoryId?: string;
  notifications: string[];
}

export interface NpcScheduleInfo {
  characterId: string;
  displayName: string;
  mapId: string | null;
  cell: [number, number] | null;
  pose: string;
  activityLabel: string;
  availableForTalk: boolean;
  knownAvailabilityWindow: string;
}
