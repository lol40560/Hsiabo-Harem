export type CharacterId =
  | 'hsiabo'
  | 'qvb'
  | 'big_c'
  | 'big_a'
  | 'gia'
  | 'jj'
  | 'big_j'
  | 'melody';

export type RelationshipStat = 'trust' | 'familiarity' | 'affection' | 'awkwardness' | 'cp';
export type RawStage = 'friend' | 'mutual_interest' | 'relationship' | 'route_closed';
export type NormalizedStage =
  | 'acquaintances'
  | 'friends'
  | 'close_friends'
  | 'mutual_interest'
  | 'dating'
  | 'relationship';

export type ResourceKey =
  | 'qvb_mentions'
  | 'vex_morale'
  | 'vex_readiness'
  | 'mun_teamwork'
  | 'mun_readiness';

export type SceneCondition =
  | { type: 'scene_completed'; sceneId: string }
  | { type: 'flag_equals'; key: string; value: boolean | string | number | null }
  | { type: 'relationship_at_least'; character: CharacterId; stat: RelationshipStat; value: number };

export type SceneEffect =
  | { type: 'relationship_delta'; character: CharacterId; stat: RelationshipStat; value: number }
  | { type: 'set_flag'; key: string; value: boolean | string | number | null }
  | { type: 'resource_delta'; resource: ResourceKey; value: number }
  | { type: 'set_stage'; character: CharacterId; stage: RawStage }
  | { type: 'unlock_ending'; endingId: string };

export interface SceneChoiceOption {
  label: string;
  effects: SceneEffect[];
  conditions: SceneCondition[];
  next: string;
}

export type SceneNode =
  | {
      id: string;
      type: 'line';
      speaker: string;
      text: string;
      textVariant?: { conditions: SceneCondition[]; text: string };
      expression: string | null;
      portrait: string | null;
      next: string;
    }
  | {
      id: string;
      type: 'choice';
      choices: SceneChoiceOption[];
    }
  | {
      id: string;
      type: 'end';
      end: true;
      effects: SceneEffect[];
    };

export type SceneActivity =
  | null
  | {
      type: 'date';
      location: string;
      minutes: number;
      cost: number;
      rizzMin: number;
      externalTransaction: true;
    }
  | {
      type: 'mun_prep';
      minutes: number;
      externalTransaction: true;
    };

export interface AuthoredScene {
  id: string;
  title: string;
  category: 'story' | 'dialogue' | 'routes' | 'events' | 'endings';
  character: string | null;
  mode: 'vn' | 'phone';
  background: string;
  entry: string;
  trigger: string;
  priority: number;
  once: boolean;
  cooldownDays: number;
  conditions: SceneCondition[];
  activity: SceneActivity;
  nodes: SceneNode[];
  endingType?: 'global_bad' | 'route_bad' | 'romance' | 'friendship' | 'secret' | 'life';
  endsWorldline?: boolean;
}

export interface CharacterDefinition {
  id: string;
  displayName: string;
  hasPortrait: boolean;
}

export interface CalendarEventTemplate {
  id: string;
  title: string;
  kind:
    | 'appointment'
    | 'class'
    | 'class_overlay'
    | 'deadline'
    | 'fixed'
    | 'free_window'
    | 'invitation'
    | 'notice'
    | 'opportunity'
    | 'story'
    | 'task_issued';
  startMinute: number;
  durationMinutes: number;
  sceneId?: string;
  location?: string;
  subject?: string;
  requires?: string[];
  onMiss?: string;
  quiz?: boolean;
  quizMinutesIncluded?: number;
}

export interface CalendarDay {
  day: number;
  virtualDate: string;
  weekday: string;
  focus: string;
  wakeMinute: number;
  schoolDay: boolean;
  events: CalendarEventTemplate[];
}

export interface First30Calendar {
  version: number;
  virtualEpoch: string;
  weekdayAnchor: string;
  timePolicy: string;
  dailyWakeMinute: number;
  weekTemplate: {
    periodStarts: string[];
    weekdaySubjects: string[][];
    classDuration: number;
    lunchWindow: [number, number];
  };
  days: CalendarDay[];
}

export interface OutingCatalogItem {
  sceneId: string;
  character: CharacterId;
  location: string;
  candidateMemoryId: string;
  minutes: number;
  costTwd: number;
  rizzThreshold: number;
  requiresConfirmedBooking: boolean;
  requiresJapan: boolean;
}

export interface MemoryItem {
  id: string;
  character: CharacterId;
  name: string;
  sourceSceneId: string | null;
  eligibleFlag: string | null;
  description: string;
  assetKey: string;
  fallbackIcon: string;
  placement: string;
  tradeable: boolean;
}

export interface VocabWord {
  id: string;
  sourceOrder: number;
  wordOriginal: string;
  word: string;
  meaningZhOriginal: string;
  reviewStatus: string;
  suggestedSpellingUnverified: string | null;
  gradedEligible: boolean;
}

export interface VocabQuestion {
  id: string;
  wordId: string;
  type: 'en_to_zh' | 'zh_to_en' | 'spelling';
  prompt: string;
  options?: string[];
  correctIndex?: number;
  answer?: string;
  acceptedAnswers?: string[];
  normalize?: string;
  hint?: string;
  gradedRequiresHint?: boolean;
  review?: string;
}

export interface WorldPropDef {
  id: string;
  assetKey: string;
  cell: [number, number];
  footprint: [number, number];
  interaction: string | null;
}

export interface WorldPortalDef {
  to: string;
  cell: [number, number];
  spawn: [number, number];
}

export interface WorldSceneTemplate {
  size: [number, number];
  camera: 'fixed' | 'follow';
  spawn: [number, number];
  props: WorldPropDef[];
  portals: WorldPortalDef[];
  travelMenu: boolean;
}

export type ViewportTier = 'desktop' | 'mobile';

export type AssetLoadingGroup =
  | 'core'
  | 'home'
  | 'school'
  | 'city'
  | 'vex'
  | 'mun'
  | 'japan'
  | 'dreams'
  | 'story';

export interface AssetPackVariant {
  path: string;
  width: number;
  height: number;
  bytes: number;
  decodedBytes: number;
  sha256: string;
  format?: string;
}

export interface AssetPackEntry {
  status: string;
  loadingGroup?: string;
  anchor?: [number, number];
  sourceSha256?: string;
  desktop: AssetPackVariant;
  mobile?: AssetPackVariant;
}

export interface AssetPackUiSlotEntry {
  status: string;
  anchor?: [number, number];
  frameCount?: number;
  frameWidth?: number;
  frameHeight?: number;
  sourceSha256?: string;
  desktop: AssetPackVariant;
  mobile?: AssetPackVariant;
}

export interface AssetPackManifest {
  schemaVersion: number;
  packVersion: string;
  status: string;
  generatedAtIso: string | null;
  pipelineConfigSha256: string | null;
  entries: Record<string, AssetPackEntry>;
  uiSlots?: Record<string, AssetPackUiSlotEntry>;
  summary?: {
    approvedCount: number;
    uiSlotCount: number;
    totalTransferBytes: number;
    totalDecodedBytes: number;
  };
}

export interface AssetRegistryEntry {
  kind: string;
  placeholderPath: string;
  approvedPath: string | null;
  status: string;
  width: number;
  height: number;
  anchor: [number, number];
  pack: string;
  label: string;
  rights: string;
}

export interface AssetRegistryData {
  schemaVersion: number;
  rootRelativeToHandoff: boolean;
  policy: string;
  entries: Record<string, AssetRegistryEntry>;
}

export interface ResolvedAsset {
  logicalKey: string;
  url: string;
  mimeType: string;
  width: number;
  height: number;
  anchor: [number, number];
  kind: string;
  pack: string;
  label: string;
  isFallback: boolean;
  isApproved: boolean;
  decodedBytes?: number;
  variantTier?: ViewportTier | 'placeholder' | 'override';
  loadingGroup?: string;
  sourceSha256?: string;
  derivativeSha256?: string;
}

export interface ResolvedUiSlotAsset {
  logicalId: string;
  url: string;
  mimeType: string;
  width: number;
  height: number;
  decodedBytes: number;
  isApproved: boolean;
  variantTier: ViewportTier | 'override';
  frameCount?: number;
  frameWidth?: number;
  frameHeight?: number;
}

export interface AchievementDefinition {
  id: string;
  name: string;
  counter: string;
  threshold: number;
  visibility: 'opt_in' | 'private';
}

export interface AnnotationPracticeItem {
  id: string;
  passage: string;
  prompt: string;
  options: string[];
  correctIndex: number;
  explanation: string;
}

export type ExpansionPool = 'arcs' | 'daily' | 'outings' | 'campus' | 'special' | 'ngplus';

export interface ExpansionArcDefinition {
  id: string;
  title: string;
  character: CharacterId;
  prerequisite: string;
  scenes: string[];
  pace: 'multi_day' | 'single_visit';
}

export interface ExpansionSceneMeta {
  pool: ExpansionPool;
  participants: string[];
  location: string | null;
  availability: 'co_present' | 'phone_contacts' | 'dream';
  timePolicy: string;
  optional: boolean;
  arcId?: string;
  arcTitle?: string;
  chapter?: number;
  previousSceneId?: string;
  minDaysAfterPrevious?: number;
  pace?: 'multi_day' | 'single_visit';
  minutes: number;
  maxArcEpisodesPerDay?: number;
  selection: string;
  stage?: NormalizedStage;
  relationshipRewardCap?: string;
  romanceGate?: boolean;
  variantOf?: string;
  onePerBooking?: boolean;
  existingMemoryRules?: boolean;
  region?: 'taiwan' | 'japan';
  groupThread?: 'the_boys' | 'opt_in_group' | null;
  allParticipantsRequired?: boolean;
  maxPoolPerDay?: number;
  onePerOccasion?: boolean;
  maxDreamsPerNight?: number | null;
  ngPlusOnly?: boolean;
}

export interface DialogueExpansionMetadata {
  version: number;
  note: string;
  arcs: ExpansionArcDefinition[];
  scenes: Record<string, ExpansionSceneMeta>;
}
