import charactersJson from '../../../src/content/characters.json';
import manifestJson from '../../../src/content/narrative_manifest.json';
import birthdaysJson from '../../../src/content/calendar/birthdays.json';
import first30Json from '../../../src/content/calendar/first30.json';
import outingCatalogJson from '../../../src/content/calendar/outing_catalog.json';
import specialRulesJson from '../../../src/content/calendar/special_rules.json';
import memoriesJson from '../../../src/content/collectibles/memories.json';
import wordsJson from '../../../src/content/vocabulary/words.json';
import questionsJson from '../../../src/content/vocabulary/questions.json';

import dialogueBigA from '../../../src/content/dialogue/big_a.json';
import dialogueBigC from '../../../src/content/dialogue/big_c.json';
import dialogueBigJ from '../../../src/content/dialogue/big_j.json';
import dialogueGia from '../../../src/content/dialogue/gia.json';
import dialogueJj from '../../../src/content/dialogue/jj.json';
import dialogueMelody from '../../../src/content/dialogue/melody.json';
import dialogueQvb from '../../../src/content/dialogue/qvb.json';
import dialogueStagePools from '../../../src/content/dialogue/stage_pools.json';

import endingsIndex from '../../../src/content/endings/index.json';
import eventsIndex from '../../../src/content/events/index.json';
import eventsOutings from '../../../src/content/events/outings.json';
import eventsBoysExpansion from '../../../src/content/events/boys_expansion.json';
import eventsSpecial from '../../../src/content/events/special.json';

import routesBigA from '../../../src/content/routes/big_a.json';
import routesBigC from '../../../src/content/routes/big_c.json';
import routesBigJ from '../../../src/content/routes/big_j.json';
import routesGia from '../../../src/content/routes/gia.json';
import routesJj from '../../../src/content/routes/jj.json';
import routesMelody from '../../../src/content/routes/melody.json';
import routesQvb from '../../../src/content/routes/qvb.json';

import storyIndex from '../../../src/content/story/index.json';
import expansionRoutesV3 from '../../../src/content/routes/expansion_v3.json';
import expansionDialogueV3 from '../../../src/content/dialogue/expansion_v3.json';
import exp3Outings from '../../../src/content/events/exp3_outings.json';
import exp3Campus from '../../../src/content/events/exp3_campus.json';
import exp3Special from '../../../src/content/events/exp3_special.json';
import exp3NgPlus from '../../../src/content/events/exp3_ngplus.json';

import gameplayConfigJson from '../../../config/gameplay.json';
import achievementsConfigJson from '../../../config/achievements.json';
import annotationPracticeJson from '../../../config/annotation-practice.json';
import contentCoverageJson from '../../../config/content-coverage.json';
import dialogueExpansionV3Json from '../../../config/dialogue-expansion-v3.json';
import worldLayoutsJson from '../../../config/world-layouts.json';
import assetPipelineSpecJson from '../../../config/asset-pipeline-spec.json';
import regionMapTopologyJson from '../../../config/region-map-topology.json';
import audioContractJson from '../../../config/audio-contract.json';
import assetRegistryJson from '../../../assets/asset-registry.json';
import productionPackJson from '../../../assets/production-pack.json';

import type {
  AchievementDefinition,
  AnnotationPracticeItem,
  AssetPackManifest,
  AssetRegistryData,
  AuthoredScene,
  CharacterDefinition,
  DialogueExpansionMetadata,
  ExpansionArcDefinition,
  ExpansionSceneMeta,
  First30Calendar,
  MemoryItem,
  OutingCatalogItem,
  VocabQuestion,
  VocabWord,
  WorldSceneTemplate
} from './types';
import { AssetResolver } from './assetResolver';
import { addQvbEpilogue } from './qvbEpilogue';

export * from './types';
export * from './assetResolver';

export const NARRATIVE_MANIFEST = manifestJson;
export const CHARACTERS = charactersJson as CharacterDefinition[];
export const CHARACTER_BY_ID: Record<string, CharacterDefinition> = Object.fromEntries(
  CHARACTERS.map((c) => [c.id, c])
);

export const ALL_SCENES: AuthoredScene[] = [
  ...(dialogueBigA as AuthoredScene[]),
  ...(dialogueBigC as AuthoredScene[]),
  ...(dialogueBigJ as AuthoredScene[]),
  ...(dialogueGia as AuthoredScene[]),
  ...(dialogueJj as AuthoredScene[]),
  ...(dialogueMelody as AuthoredScene[]),
  ...(dialogueQvb as AuthoredScene[]),
  ...(endingsIndex as AuthoredScene[]).map(addQvbEpilogue),
  ...(eventsIndex as AuthoredScene[]),
  ...(routesBigA as AuthoredScene[]),
  ...(routesBigC as AuthoredScene[]),
  ...(routesBigJ as AuthoredScene[]),
  ...(routesGia as AuthoredScene[]),
  ...(routesJj as AuthoredScene[]),
  ...(routesMelody as AuthoredScene[]),
  ...(routesQvb as AuthoredScene[]),
  ...(storyIndex as AuthoredScene[]),
  ...(dialogueStagePools as AuthoredScene[]),
  ...(eventsOutings as AuthoredScene[]),
  ...(eventsBoysExpansion as AuthoredScene[]),
  ...(eventsSpecial as AuthoredScene[]),
  ...(expansionRoutesV3 as AuthoredScene[]),
  ...(expansionDialogueV3 as AuthoredScene[]),
  ...(exp3Outings as AuthoredScene[]),
  ...(exp3Campus as AuthoredScene[]),
  ...(exp3Special as AuthoredScene[]),
  ...(exp3NgPlus as AuthoredScene[])
];

export const SCENES_BY_ID: Record<string, AuthoredScene> = Object.fromEntries(
  ALL_SCENES.map((s) => [s.id, s])
);

export const SCENES_BY_TRIGGER: Record<string, AuthoredScene[]> = ALL_SCENES.reduce(
  (acc, scene) => {
    if (!acc[scene.trigger]) acc[scene.trigger] = [];
    acc[scene.trigger].push(scene);
    return acc;
  },
  {} as Record<string, AuthoredScene[]>
);

export const FIRST30_CALENDAR = first30Json as unknown as First30Calendar;
export const BIRTHDAYS_CONFIG = birthdaysJson;
export const SPECIAL_RULES_CONFIG = specialRulesJson;
export const OUTING_CATALOG = outingCatalogJson as OutingCatalogItem[];
export const MEMORIES_CATALOG = (memoriesJson as { items: MemoryItem[] }).items;
export const MEMORIES_BY_ID: Record<string, MemoryItem> = Object.fromEntries(
  MEMORIES_CATALOG.map((m) => [m.id, m])
);

export const VOCAB_WORDS = (wordsJson as { words: VocabWord[] }).words;
export const VOCAB_WORDS_BY_ID: Record<string, VocabWord> = Object.fromEntries(
  VOCAB_WORDS.map((w) => [w.id, w])
);
export const VOCAB_QUESTIONS = (questionsJson as { questions: VocabQuestion[] }).questions;

export const GAMEPLAY_CONFIG = gameplayConfigJson;
export const ACHIEVEMENTS_CONFIG = (achievementsConfigJson as { definitions: AchievementDefinition[] })
  .definitions;
export const ANNOTATION_PRACTICE_ITEMS = (
  annotationPracticeJson as { items: AnnotationPracticeItem[] }
).items;
export const CONTENT_COVERAGE = contentCoverageJson;
export const EXPANSION_V3_METADATA = dialogueExpansionV3Json as unknown as DialogueExpansionMetadata;
export const EXPANSION_ARCS: ExpansionArcDefinition[] = EXPANSION_V3_METADATA.arcs;
export const EXPANSION_ARCS_BY_ID: Record<string, ExpansionArcDefinition> = Object.fromEntries(
  EXPANSION_ARCS.map((a) => [a.id, a])
);
export const EXPANSION_SCENE_META: Record<string, ExpansionSceneMeta> = EXPANSION_V3_METADATA.scenes;
export const WORLD_LAYOUTS = worldLayoutsJson as unknown as {
  note: string;
  tile: [number, number];
  scenes: Record<string, WorldSceneTemplate>;
};
export const ASSET_REGISTRY = assetRegistryJson as unknown as AssetRegistryData;
export const ASSET_PIPELINE_SPEC = assetPipelineSpecJson;
export const REGION_MAP_TOPOLOGY = regionMapTopologyJson;
export const AUDIO_CONTRACT = audioContractJson;
export const DEFAULT_PRODUCTION_PACK = productionPackJson as unknown as AssetPackManifest;

export const defaultAssetResolver = new AssetResolver(ASSET_REGISTRY, './', DEFAULT_PRODUCTION_PACK);

export const CORE_ROMANCE_CANDIDATES = [
  'qvb',
  'big_c',
  'big_a',
  'gia',
  'jj',
  'big_j',
  'melody'
] as const;

export const BRO_CHARACTER_IDS = [
  'bro_01',
  'bro_02',
  'bro_03',
  'bro_04',
  'bro_05',
  'bro_06',
  'bro_07',
  'bro_08'
] as const;
