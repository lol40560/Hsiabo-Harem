import {
  ALL_SCENES,
  ASSET_REGISTRY,
  CORE_ROMANCE_CANDIDATES,
  EXPANSION_ARCS,
  EXPANSION_SCENE_META,
  NARRATIVE_MANIFEST,
  type AssetResolver,
  type CharacterId,
  type ExpansionPool
} from '@hsiabo/content';
import { getDayIndex } from './clock';
import { evaluateExpansionSceneEligibility } from './expansionDispatcher';
import type { GameState } from './types';

export interface RouteCoverageEntry {
  characterId: CharacterId;
  mainRouteCompleted: number;
  mainRouteTotal: number;
  mainScenesCompletedIds: string[];
  arcsCompleted: number;
  arcsTotal: number;
  arcChaptersCompleted: number;
  arcChaptersTotal: number;
}

export interface ArcCoverageEntry {
  arcId: string;
  title: string;
  character: CharacterId;
  pace: 'multi_day' | 'single_visit';
  prerequisite: string;
  prerequisiteCompleted: boolean;
  completedChapters: number;
  totalChapters: number;
  nextChapterId: string | null;
  nextEligibleNow: boolean;
  blockedReason: string | null;
}

export interface PoolCoverageBreakdown {
  pool: ExpansionPool;
  total: number;
  completed: number;
  eligibleNow: number;
  coolingDown: number;
  prereqOrWait: number;
  castOrLocUnavailable: number;
  gatedOrCap: number;
}

export interface NarrativeCoverageReport {
  totalScenes: number;
  baseScenes: number;
  expansionScenes: number;
  completedTotal: number;
  completedBase: number;
  completedExpansion: number;
  routes: RouteCoverageEntry[];
  arcs: ArcCoverageEntry[];
  pools: PoolCoverageBreakdown[];
  missingAssetKeys: string[];
  unreachableScenes: Array<{ sceneId: string; reason: string }>;
  reachableSummary: {
    normalPlayScenes: number;
    optionalGatedScenes: number;
    ngPlusScenes: number;
    unreachableCount: number;
  };
}

export function computeNarrativeCoverageReport(
  state: GameState,
  assetResolver?: AssetResolver
): NarrativeCoverageReport {
  const day = getDayIndex(state.virtualMinute);
  const completedSet = new Set(Object.keys(state.completedScenes));

  const baseScenes = ALL_SCENES.filter((s) => !s.id.startsWith('exp3.'));
  const expScenes = ALL_SCENES.filter((s) => s.id.startsWith('exp3.'));

  const routes: RouteCoverageEntry[] = CORE_ROMANCE_CANDIDATES.map((charId) => {
    const mainScenes = baseScenes.filter(
      (s) => s.category === 'routes' && s.character === charId
    );
    const mainDone = mainScenes.filter((s) => completedSet.has(s.id)).map((s) => s.id);
    const charArcs = EXPANSION_ARCS.filter((a) => a.character === charId);
    let arcsDone = 0;
    let chaptersDone = 0;
    let chaptersTotal = 0;
    for (const a of charArcs) {
      chaptersTotal += a.scenes.length;
      const doneInArc = a.scenes.filter((sid) => completedSet.has(sid)).length;
      chaptersDone += doneInArc;
      if (doneInArc === a.scenes.length) arcsDone++;
    }
    return {
      characterId: charId,
      mainRouteCompleted: mainDone.length,
      mainRouteTotal: mainScenes.length,
      mainScenesCompletedIds: mainDone,
      arcsCompleted: arcsDone,
      arcsTotal: charArcs.length,
      arcChaptersCompleted: chaptersDone,
      arcChaptersTotal: chaptersTotal
    };
  });

  const arcs: ArcCoverageEntry[] = EXPANSION_ARCS.map((arc) => {
    const completedChapters = arc.scenes.filter((sid) => completedSet.has(sid)).length;
    const nextChapterId = arc.scenes.find((sid) => !completedSet.has(sid)) ?? null;
    const check = nextChapterId
      ? evaluateExpansionSceneEligibility(state, nextChapterId, { contextMode: 'any' })
      : null;
    return {
      arcId: arc.id,
      title: arc.title,
      character: arc.character,
      pace: arc.pace,
      prerequisite: arc.prerequisite,
      prerequisiteCompleted: completedSet.has(arc.prerequisite),
      completedChapters,
      totalChapters: arc.scenes.length,
      nextChapterId,
      nextEligibleNow: Boolean(check?.eligible),
      blockedReason: check?.reason ?? null
    };
  });

  const poolNames: ExpansionPool[] = ['arcs', 'daily', 'outings', 'campus', 'special', 'ngplus'];
  const pools: PoolCoverageBreakdown[] = poolNames.map((pool) => {
    const subset = expScenes.filter((s) => EXPANSION_SCENE_META[s.id]?.pool === pool);
    let completed = 0;
    let eligibleNow = 0;
    let coolingDown = 0;
    let prereqOrWait = 0;
    let castOrLocUnavailable = 0;
    let gatedOrCap = 0;

    for (const s of subset) {
      if (completedSet.has(s.id)) completed++;
      const res = evaluateExpansionSceneEligibility(state, s.id, { contextMode: 'any' });
      if (res.eligible) {
        eligibleNow++;
      } else if (res.reasonCode === 'cooldown' || (state.sceneCooldownUntilDay[s.id] ?? 0) > day) {
        coolingDown++;
      } else if (
        res.reasonCode === 'prereq' ||
        res.reasonCode === 'min_days_wait' ||
        res.reasonCode === 'parent_not_completed' ||
        res.reasonCode === 'booking_required' ||
        res.reasonCode === 'stage_mismatch' ||
        res.reasonCode === 'opt_in_not_ready' ||
        res.reasonCode === 'dream_not_ready'
      ) {
        prereqOrWait++;
      } else if (
        res.reasonCode === 'location_mismatch' ||
        res.reasonCode === 'cast_unavailable' ||
        res.reasonCode === 'japan_required'
      ) {
        castOrLocUnavailable++;
      } else if (res.reasonCode !== 'completed_once') {
        gatedOrCap++;
      }
    }

    return {
      pool,
      total: subset.length,
      completed,
      eligibleNow,
      coolingDown,
      prereqOrWait,
      castOrLocUnavailable,
      gatedOrCap
    };
  });

  // Asset reference check across all 1,000 scenes
  const referencedKeys = new Set<string>(NARRATIVE_MANIFEST.assetKeys);
  for (const s of ALL_SCENES) {
    referencedKeys.add(s.background);
    for (const n of s.nodes) {
      if (n.type === 'line' && n.portrait) {
        referencedKeys.add(n.portrait);
      }
    }
  }
  const missingAssetKeys: string[] = [];
  for (const key of referencedKeys) {
    if (assetResolver) {
      if (assetResolver.resolve(key).isFallback) missingAssetKeys.push(key);
    } else if (!ASSET_REGISTRY.entries[key]) {
      missingAssetKeys.push(key);
    }
  }

  // Honest reachability classification
  const unreachableScenes: Array<{ sceneId: string; reason: string }> = [];
  let optionalGatedScenes = 0;
  let ngPlusScenes = 0;

  for (const s of ALL_SCENES) {
    const meta = EXPANSION_SCENE_META[s.id];
    const hasEnd = s.nodes.some((n) => n.type === 'end');
    const hasEntry = s.nodes.some((n) => n.id === s.entry);
    if (!hasEntry || !hasEnd) {
      unreachableScenes.push({ sceneId: s.id, reason: 'Missing entry or end node' });
      continue;
    }
    if (meta?.ngPlusOnly || s.id === 'special.ngplus') {
      ngPlusScenes++;
    } else if (
      meta?.romanceGate ||
      s.conditions.some((c) => c.type === 'flag_equals' && c.key === 'fictional_romance_enabled')
    ) {
      optionalGatedScenes++;
    }
  }

  return {
    totalScenes: ALL_SCENES.length,
    baseScenes: baseScenes.length,
    expansionScenes: expScenes.length,
    completedTotal: baseScenes.filter((s) => completedSet.has(s.id)).length + expScenes.filter((s) => completedSet.has(s.id)).length,
    completedBase: baseScenes.filter((s) => completedSet.has(s.id)).length,
    completedExpansion: expScenes.filter((s) => completedSet.has(s.id)).length,
    routes,
    arcs,
    pools,
    missingAssetKeys,
    unreachableScenes,
    reachableSummary: {
      normalPlayScenes: ALL_SCENES.length - optionalGatedScenes - ngPlusScenes - unreachableScenes.length,
      optionalGatedScenes,
      ngPlusScenes,
      unreachableCount: unreachableScenes.length
    }
  };
}
