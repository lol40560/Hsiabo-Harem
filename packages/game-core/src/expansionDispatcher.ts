import {
  ALL_SCENES,
  EXPANSION_ARCS,
  EXPANSION_SCENE_META,
  OUTING_CATALOG,
  SCENES_BY_ID,
  SPECIAL_RULES_CONFIG,
  type AuthoredScene,
  type CharacterId,
  type ExpansionArcDefinition,
  type ExpansionPool,
  type ExpansionSceneMeta
} from '@hsiabo/content';
import { getDayIndex } from './clock';
import { computeNormalizedStage, isDreamEligible, resolveFlag } from './flags';
import { evaluateConditions } from './narrative';
import { getNpcSchedules } from './npcSchedule';
import { filterPhoneScenesByContext, isPhoneSceneContextEligible } from './phoneContext';
import { hashString, shuffleWithSeed } from './rng';
import type { GameState } from './types';

export type DispatchContextMode = 'in_person' | 'phone' | 'booking' | 'calendar' | 'dream' | 'any';

export interface SceneEligibilityResult {
  eligible: boolean;
  reasonCode:
    | 'ok'
    | 'completed_once'
    | 'cooldown'
    | 'prereq'
    | 'min_days_wait'
    | 'daily_cap'
    | 'stage_mismatch'
    | 'romance_gated'
    | 'japan_required'
    | 'location_mismatch'
    | 'cast_unavailable'
    | 'group_left'
    | 'opt_in_not_ready'
    | 'ngplus_required'
    | 'parent_not_completed'
    | 'booking_required'
    | 'dream_not_ready'
    | 'route_closed';
  reason: string | null;
  pool: ExpansionPool | 'base';
  meta?: ExpansionSceneMeta;
}

export function getDailyPoolBucketKey(meta: ExpansionSceneMeta, sceneId: string): string {
  if (meta.pool === 'arcs' && meta.arcId) return `arc:${meta.arcId}`;
  if (meta.pool === 'campus') {
    if (meta.groupThread === 'the_boys') return 'campus:boys_group';
    return 'campus:mixed';
  }
  if (meta.pool === 'ngplus') return 'ngplus';
  return `${meta.pool}:${sceneId}`;
}

export function getPoolUsageCountToday(state: GameState, bucketKey: string): number {
  const day = getDayIndex(state.virtualMinute);
  const entry = state.expansionDispatch?.dailyPoolCounts?.[bucketKey];
  if (!entry || entry.day !== day) return 0;
  return entry.count;
}

export function getCoPresentCharacterSet(state: GameState): Set<string> {
  const schedules = getNpcSchedules(state);
  const present = new Set<string>(['hsiabo']);
  for (const s of schedules) {
    if (s.mapId === state.currentMapId) {
      present.add(s.characterId);
    }
  }
  return present;
}

export function evaluateExpansionSceneEligibility(
  state: GameState,
  sceneId: string,
  options?: {
    contextMode?: DispatchContextMode;
    presentAtCurrentMap?: Set<string>;
    ignoreLocation?: boolean;
    ignoreDailyCap?: boolean;
  }
): SceneEligibilityResult {
  const scene = SCENES_BY_ID[sceneId];
  const meta = EXPANSION_SCENE_META[sceneId];
  if (!scene || !meta) {
    return { eligible: true, reasonCode: 'ok', reason: null, pool: 'base' };
  }

  const day = getDayIndex(state.virtualMinute);
  const contextMode = options?.contextMode ?? 'any';

  // 1. Check romance gate & route_closed early
  if (meta.romanceGate) {
    if (!state.qaConfig.fictionalRomanceEnabled) {
      return {
        eligible: false,
        reasonCode: 'romance_gated',
        reason: '需開啟虛構同儕戀愛設定才可觸發戀愛階段對話',
        pool: meta.pool,
        meta
      };
    }
    if (meta.participants.includes('gia') && !state.qaConfig.giaFictionalPeerApproved) {
      return {
        eligible: false,
        reasonCode: 'romance_gated',
        reason: 'Gia 戀愛分支需啟用虛構同儕預覽閘門',
        pool: meta.pool,
        meta
      };
    }
  }

  for (const p of meta.participants) {
    const rel = state.relationships[p as CharacterId];
    if (rel?.rawStage === 'route_closed') {
      return {
        eligible: false,
        reasonCode: 'route_closed',
        reason: `${p} 路線已關閉`,
        pool: meta.pool,
        meta
      };
    }
  }

  // 2. NG+ requirement (must be NG+ worldline AND special.ngplus completed in THIS worldline)
  if (meta.ngPlusOnly || meta.pool === 'ngplus') {
    if (!state.isNgPlus || !state.completedScenes['special.ngplus']) {
      return {
        eligible: false,
        reasonCode: 'ngplus_required',
        reason: '需於 New Game+ 世界線完成開場後才可觸發',
        pool: meta.pool,
        meta
      };
    }
  }

  // 3. One-time completion check
  if (scene.once && state.completedScenes[sceneId]) {
    return {
      eligible: false,
      reasonCode: 'completed_once',
      reason: '此單次劇情已完成',
      pool: meta.pool,
      meta
    };
  }

  // 4. Cooldown check
  const cooldownUntil = state.sceneCooldownUntilDay[sceneId] ?? 0;
  if (day < cooldownUntil) {
    return {
      eligible: false,
      reasonCode: 'cooldown',
      reason: `冷卻中（Day ${cooldownUntil} 後可再次觸發）`,
      pool: meta.pool,
      meta
    };
  }

  // 5. Japan physical presence gating (not merely japan_arrived history!)
  const isJapanLocation =
    meta.region === 'japan' || (meta.location?.startsWith('japan_') ?? false);
  if (isJapanLocation && meta.availability === 'co_present' && !state.inJapan) {
    return {
      eligible: false,
      reasonCode: 'japan_required',
      reason: '需實際抵達日本旅行期間才可現地觸發',
      pool: meta.pool,
      meta
    };
  }

  // 6. Exact relationship stage check for daily pool
  if (meta.pool === 'daily' && meta.stage) {
    const targetChar = (scene.character ?? meta.participants[0]) as CharacterId | undefined;
    if (targetChar && computeNormalizedStage(targetChar, state) !== meta.stage) {
      return {
        eligible: false,
        reasonCode: 'stage_mismatch',
        reason: `需角色處於 ${meta.stage} 階段`,
        pool: meta.pool,
        meta
      };
    }
  }

  // 7. Parent / variant check (special & outings)
  if (meta.variantOf && !state.completedScenes[meta.variantOf]) {
    return {
      eligible: false,
      reasonCode: 'parent_not_completed',
      reason: `需先體驗過原版事件 (${meta.variantOf})`,
      pool: meta.pool,
      meta
    };
  }

  // 8. Outing confirmed booking check
  if (meta.pool === 'outings' && contextMode !== 'booking') {
    const confirmed = scene.conditions.every((c) => {
      if (c.type === 'flag_equals' && c.key.endsWith('.confirmed')) {
        return resolveFlag(state, c.key) === c.value;
      }
      return true;
    });
    if (!confirmed) {
      return {
        eligible: false,
        reasonCode: 'booking_required',
        reason: '需先於聯絡人預約並確認此外出行程',
        pool: meta.pool,
        meta
      };
    }
  }

  // 9. Canonical scene conditions
  if (!evaluateConditions(state, scene.conditions)) {
    return {
      eligible: false,
      reasonCode: 'prereq',
      reason: '尚未滿足前置劇情或條件',
      pool: meta.pool,
      meta
    };
  }

  // 10. Optional arc minDaysAfterPrevious check
  if (meta.pool === 'arcs' && meta.previousSceneId) {
    const prevComp = state.completedScenes[meta.previousSceneId];
    if (!prevComp) {
      return {
        eligible: false,
        reasonCode: 'prereq',
        reason: `需先完成前章 ${meta.previousSceneId}`,
        pool: meta.pool,
        meta
      };
    }
    const minWait = meta.minDaysAfterPrevious ?? 0;
    if (day - prevComp.lastDay < minWait) {
      return {
        eligible: false,
        reasonCode: 'min_days_wait',
        reason: `此多日支線下一章需至少隔 ${minWait} 天後（Day ${prevComp.lastDay + minWait}）繼續`,
        pool: meta.pool,
        meta
      };
    }
  }

  // 11. Group membership & opt-in group readiness
  if (meta.groupThread === 'the_boys' && resolveFlag(state, 'group_left') === true) {
    return {
      eligible: false,
      reasonCode: 'group_left',
      reason: '目前不在 9 人男生群組內',
      pool: meta.pool,
      meta
    };
  }
  if (meta.groupThread === 'opt_in_group') {
    const allKnown = meta.participants.every((p) => Boolean(state.completedScenes[`${p}.route.01`]));
    if (!allKnown) {
      return {
        eligible: false,
        reasonCode: 'opt_in_not_ready',
        reason: '需先開啟群聊所有成員（Big J / Melody）之認識劇情',
        pool: meta.pool,
        meta
      };
    }
  }

  // 12. Context compatibility (in_person vs phone) & co-presence without teleporting
  if (contextMode === 'in_person' && meta.availability !== 'co_present') {
    return {
      eligible: false,
      reasonCode: 'location_mismatch',
      reason: '此劇情為手機／遠端訊息互動',
      pool: meta.pool,
      meta
    };
  }
  if (contextMode === 'phone' && meta.availability !== 'phone_contacts') {
    return {
      eligible: false,
      reasonCode: 'location_mismatch',
      reason: '此劇情需與對方同在指定地點面對面進行',
      pool: meta.pool,
      meta
    };
  }

  if (meta.availability === 'co_present' && contextMode !== 'booking' && !options?.ignoreLocation) {
    if (meta.location && state.currentMapId !== meta.location) {
      return {
        eligible: false,
        reasonCode: 'location_mismatch',
        reason: `需前往 ${meta.location} 才可觸發`,
        pool: meta.pool,
        meta
      };
    }
    const presentSet = options?.presentAtCurrentMap ?? getCoPresentCharacterSet(state);
    const missing = meta.participants.filter((p) => !presentSet.has(p));
    if (missing.length > 0) {
      return {
        eligible: false,
        reasonCode: 'cast_unavailable',
        reason: `需角色同在現場：${missing.join(', ')}`,
        pool: meta.pool,
        meta
      };
    }
  }

  // 13. Daily pool cap checks
  if (!options?.ignoreDailyCap) {
    if (meta.pool === 'arcs' && meta.maxArcEpisodesPerDay && meta.arcId) {
      const used = getPoolUsageCountToday(state, getDailyPoolBucketKey(meta, sceneId));
      if (used >= meta.maxArcEpisodesPerDay) {
        return {
          eligible: false,
          reasonCode: 'daily_cap',
          reason: `今日「${meta.arcTitle ?? meta.arcId}」已達單日章節上限（${meta.maxArcEpisodesPerDay} 章）`,
          pool: meta.pool,
          meta
        };
      }
    }
    if ((meta.pool === 'campus' || meta.pool === 'ngplus') && meta.maxPoolPerDay) {
      const used = getPoolUsageCountToday(state, getDailyPoolBucketKey(meta, sceneId));
      if (used >= meta.maxPoolPerDay) {
        return {
          eligible: false,
          reasonCode: 'daily_cap',
          reason: `今日此類型擴充事件已達每日上限（${meta.maxPoolPerDay} 次）`,
          pool: meta.pool,
          meta
        };
      }
    }
  }

  // 14. Dream predicate check when in dream/any context
  if (meta.availability === 'dream' && meta.variantOf) {
    if (!isDreamEligible(state, meta.variantOf)) {
      return {
        eligible: false,
        reasonCode: 'dream_not_ready',
        reason: '夢境前導條件或冷卻尚未達成',
        pool: meta.pool,
        meta
      };
    }
  }

  if (meta.availability === 'phone_contacts' && !isPhoneSceneContextEligible(state,sceneId))
    return {eligible:false, reasonCode:'location_mismatch', reason:'現在不適合這段對話。', pool:meta.pool, meta};
  return { eligible: true, reasonCode: 'ok', reason: null, pool: meta.pool, meta };
}

export interface AvailableArcChapter {
  arc: ExpansionArcDefinition;
  nextScene: AuthoredScene;
  meta: ExpansionSceneMeta;
  chapterNumber: number;
  totalChapters: number;
}

/**
 * Returns next eligible chapter for each of the character's 5 optional expansion arcs
 * matching the current context ('in_person' at current map or 'phone' via Phone OS).
 */
export function getAvailableOptionalArcChapters(
  state: GameState,
  characterId: CharacterId,
  contextMode: 'in_person' | 'phone'
): AvailableArcChapter[] {
  const results: AvailableArcChapter[] = [];
  for (const arc of EXPANSION_ARCS) {
    if (arc.character !== characterId) continue;
    const nextSceneId = arc.scenes.find((sid) => !state.completedScenes[sid]);
    if (!nextSceneId) continue;
    const check = evaluateExpansionSceneEligibility(state, nextSceneId, { contextMode });
    if (!check.eligible || !check.meta) continue;
    const nextScene = SCENES_BY_ID[nextSceneId];
    if (!nextScene) continue;
    results.push({
      arc,
      nextScene,
      meta: check.meta,
      chapterNumber: check.meta.chapter ?? arc.scenes.indexOf(nextSceneId) + 1,
      totalChapters: arc.scenes.length
    });
  }
  return results;
}

/**
 * Selects scene for a confirmed booking: prioritizes unseen base outing scene,
 * then unseen eligible exp3.outing.* variant; falls back deterministically if all seen.
 */
export function selectOutingSceneForBooking(state: GameState, baseSceneId: string): string {
  const day = getDayIndex(state.virtualMinute);
  if (!state.completedScenes[baseSceneId]) {
    return baseSceneId;
  }

  const variants = ALL_SCENES.filter((s) => {
    const meta = EXPANSION_SCENE_META[s.id];
    if (!meta || meta.pool !== 'outings' || meta.variantOf !== baseSceneId) return false;
    return evaluateExpansionSceneEligibility(state, s.id, {
      contextMode: 'booking',
      ignoreLocation: true
    }).eligible;
  });

  if (variants.length === 0) return baseSceneId;
  const unseen = variants.filter((s) => !state.completedScenes[s.id]);
  const pool = unseen.length > 0 ? unseen : variants;
  const picked = shuffleWithSeed(pool, hashString(`${state.rngSeed}:${day}:outing:${baseSceneId}`))[0];
  return picked?.id ?? baseSceneId;
}

/**
 * Selects single holiday / birthday / midterm / new-semester scene on an eligible occurrence:
 * original first if unseen, then at most one unseen eligible variant (falling back to original).
 */
export function selectSpecialEventScene(state: GameState, baseSceneId: string): string {
  const day = getDayIndex(state.virtualMinute);
  if (!state.completedScenes[baseSceneId]) {
    return baseSceneId;
  }

  const variants = ALL_SCENES.filter((s) => {
    const meta = EXPANSION_SCENE_META[s.id];
    if (!meta || meta.pool !== 'special' || meta.variantOf !== baseSceneId) return false;
    if (meta.availability === 'dream') return false;
    // Allow variants for special/birthday events using ignoreLocation so phone/in-person special rules hold
    return evaluateExpansionSceneEligibility(state, s.id, { ignoreLocation: true }).eligible;
  });

  if (variants.length === 0) return baseSceneId;
  const unseen = variants.filter((s) => !state.completedScenes[s.id]);
  const pool = unseen.length > 0 ? unseen : variants;
  const picked = shuffleWithSeed(pool, hashString(`${state.rngSeed}:${day}:special:${baseSceneId}`))[0];
  return picked?.id ?? baseSceneId;
}

/**
 * Selects at most ONE dream per night honoring the original named dream predicates
 * independently of `once` completion, prioritizing unseen originals then unseen variants.
 */
export function selectDreamSceneForNight(
  state: GameState
): { parentId: string; sceneId: string } | null {
  const day = getDayIndex(state.virtualMinute);
  if (state.lastDreamNightDay === day) return null;

  const eligibleParents = SPECIAL_RULES_CONFIG.dreams
    .map((d) => d.sceneId)
    .filter((id) => isDreamEligible(state, id));

  if (eligibleParents.length === 0) return null;

  const unseenParents = eligibleParents.filter((id) => !state.completedScenes[id]);
  if (unseenParents.length > 0) {
    const picked = shuffleWithSeed(
      unseenParents,
      hashString(`${state.rngSeed}:${day}:dream_parent`)
    )[0];
    return { parentId: picked, sceneId: picked };
  }

  // Original parent dreams seen -> check unseen eligible exp3 dream variants
  const eligibleVariants: Array<{ parentId: string; sceneId: string }> = [];
  for (const parentId of eligibleParents) {
    const variants = ALL_SCENES.filter((s) => {
      const meta = EXPANSION_SCENE_META[s.id];
      if (!meta || meta.pool !== 'special' || meta.availability !== 'dream') return false;
      if (meta.variantOf !== parentId) return false;
      const shownDay = state.dreamLastShownDay[s.id];
      if (shownDay !== undefined && day < shownDay + 7) return false;
      return evaluateExpansionSceneEligibility(state, s.id, { contextMode: 'dream' }).eligible;
    });
    for (const v of variants) {
      eligibleVariants.push({ parentId, sceneId: v.id });
    }
  }

  if (eligibleVariants.length === 0) return null;
  const unseenVars = eligibleVariants.filter((v) => !state.completedScenes[v.sceneId]);
  const pool = unseenVars.length > 0 ? unseenVars : eligibleVariants;
  return shuffleWithSeed(pool, hashString(`${state.rngSeed}:${day}:dream_var`))[0] ?? null;
}

/**
 * Selects unseen/cooled-down Boys Group Chat (`boys.normal.*` or `exp3.group.*`)
 * respecting `group_left=false`, 14-day cooldown on exp3.group, and max 2/day.
 */
export function selectBoysGroupScene(
  state: GameState
): { scene: AuthoredScene | null; blockedReason: string | null } {
  if (resolveFlag(state, 'group_left') === true) {
    return {
      scene: null,
      blockedReason: '目前已離開 9 人男生群組，僅可私訊個別同學或等待重返條件。'
    };
  }
  const day = getDayIndex(state.virtualMinute);

  const baseNormals = ALL_SCENES.filter(
    (s) =>
      !s.id.startsWith('exp3.') &&
      s.id.startsWith('boys.normal.') &&
      evaluateConditions(state, s.conditions)
  );
  const contextualBase = baseNormals.filter((s) => isPhoneSceneContextEligible(state, s.id));
  const unseenBase = contextualBase.filter((s) => !state.completedScenes[s.id]);
  if (unseenBase.length > 0) {
    return { scene: unseenBase[0], blockedReason: null };
  }

  const expPool = ALL_SCENES.filter((s) => {
    const meta = EXPANSION_SCENE_META[s.id];
    if (!meta || meta.pool !== 'campus' || meta.groupThread !== 'the_boys') return false;
    return evaluateExpansionSceneEligibility(state, s.id, { contextMode: 'phone' }).eligible;
  });
  const contextualExp = filterPhoneScenesByContext(state, expPool);

  if (contextualExp.length > 0) {
    const unseenExp = contextualExp.filter((s) => !state.completedScenes[s.id]);
    const pool = unseenExp.length > 0 ? unseenExp : contextualExp;
    const picked = shuffleWithSeed(pool, hashString(`${state.rngSeed}:${day}:boys_group`))[0];
    return { scene: picked ?? null, blockedReason: null };
  }

  const fallbackBase = filterPhoneScenesByContext(state, baseNormals);
  if (fallbackBase.length > 0) {
    const picked = shuffleWithSeed(fallbackBase, hashString(`${state.rngSeed}:${day}:boys_fallback`))[0];
    return { scene: picked, blockedReason: null };
  }

  return {
    scene: null,
    blockedReason: '今日男生群聊已達每日擴充上限或都在冷卻中。'
  };
}

/**
 * Selects eligible opt-in remote group scene (Big J + Melody, exp3.mixed.036..045).
 */
export function selectOptInGroupScene(
  state: GameState
): { scene: AuthoredScene | null; blockedReason: string | null } {
  const day = getDayIndex(state.virtualMinute);
  const candidates = ALL_SCENES.filter((s) => {
    const meta = EXPANSION_SCENE_META[s.id];
    if (!meta || meta.pool !== 'campus' || meta.groupThread !== 'opt_in_group') return false;
    return evaluateExpansionSceneEligibility(state, s.id, { contextMode: 'phone' }).eligible;
  });

  if (candidates.length === 0) {
    const bothKnown =
      Boolean(state.completedScenes['big_j.route.01']) &&
      Boolean(state.completedScenes['melody.route.01']);
    return {
      scene: null,
      blockedReason: bothKnown
        ? '今日跨海小群聊天已達上限或冷卻中（明日可再聊）。'
        : '需先與 Big J 及 Melody 各自開啟認識劇情 (.route.01) 才可開立三人跨海群組。'
    };
  }

  const contextual = filterPhoneScenesByContext(state, candidates);
  const unseen = contextual.filter((s) => !state.completedScenes[s.id]);
  const pool = unseen.length > 0 ? unseen : contextual;
  const picked = shuffleWithSeed(pool, hashString(`${state.rngSeed}:${day}:opt_in_group`))[0];
  return { scene: picked ?? null, blockedReason: null };
}

/**
 * Returns co-present multi-character campus/event scenes eligible at the current map & time.
 */
export function getAvailableCoPresentCampusScenes(state: GameState): AuthoredScene[] {
  const present = getCoPresentCharacterSet(state);
  const eligible = ALL_SCENES.filter((s) => {
    const meta = EXPANSION_SCENE_META[s.id];
    if (!meta || meta.pool !== 'campus' || meta.availability !== 'co_present') return false;
    return evaluateExpansionSceneEligibility(state, s.id, {
      contextMode: 'in_person',
      presentAtCurrentMap: present
    }).eligible;
  });

  const unseen = eligible.filter((s) => !state.completedScenes[s.id]);
  return unseen.length > 0 ? unseen : eligible;
}

/**
 * Selects an eligible unseen NG+ scene (`exp3.ngplus.*`) matching current context.
 */
export function selectNgPlusScene(
  state: GameState,
  options: {
    characterId?: CharacterId;
    contextMode: 'in_person' | 'phone' | 'boys_group';
  }
): AuthoredScene | null {
  if (!state.isNgPlus || !state.completedScenes['special.ngplus']) return null;
  const day = getDayIndex(state.virtualMinute);
  const present = getCoPresentCharacterSet(state);

  const candidates = ALL_SCENES.filter((s) => {
    const meta = EXPANSION_SCENE_META[s.id];
    if (!meta || meta.pool !== 'ngplus') return false;
    if (options.contextMode === 'boys_group') {
      if (meta.groupThread !== 'the_boys') return false;
      return evaluateExpansionSceneEligibility(state, s.id, {
        contextMode: 'phone',
        presentAtCurrentMap: present
      }).eligible;
    }
    if (meta.groupThread === 'the_boys') return false;
    if (options.characterId && !meta.participants.includes(options.characterId)) return false;
    return evaluateExpansionSceneEligibility(state, s.id, {
      contextMode: options.contextMode,
      presentAtCurrentMap: present
    }).eligible;
  });

  if (candidates.length === 0) return null;
  const contextual =
    options.contextMode === 'phone' || options.contextMode === 'boys_group'
      ? filterPhoneScenesByContext(state, candidates)
      : candidates;
  const unseen = contextual.filter((s) => !state.completedScenes[s.id]);
  if (unseen.length === 0) return null;
  return shuffleWithSeed(unseen, hashString(`${state.rngSeed}:${day}:ngplus`))[0] ?? null;
}

export function isJjCafeOuting(sceneId: string): boolean {
  return sceneId === 'jj.outing.cafe.01' || sceneId.startsWith('exp3.outing.jj.cafe.');
}

export function getOutingCatalogEntry(sceneId: string) {
  const meta = EXPANSION_SCENE_META[sceneId];
  const lookupId = meta?.variantOf ?? sceneId;
  return OUTING_CATALOG.find((o) => o.sceneId === lookupId);
}
