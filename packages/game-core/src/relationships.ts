import {
  ALL_SCENES,
  CORE_ROMANCE_CANDIDATES,
  GAMEPLAY_CONFIG,
  MEMORIES_BY_ID,
  MEMORIES_CATALOG,
  OUTING_CATALOG,
  SCENES_BY_ID,
  type AuthoredScene,
  type CharacterId,
  type NormalizedStage
} from '@hsiabo/content';
import { getDayIndex } from './clock';
import { evaluateExpansionSceneEligibility } from './expansionDispatcher';
import { computeNormalizedStage, resolveFlag } from './flags';
import { hashString, shuffleWithSeed } from './rng';
import type { GameState, RelationshipState } from './types';

export const STAGE_ORDER: NormalizedStage[] = [
  'acquaintances',
  'friends',
  'close_friends',
  'mutual_interest',
  'dating',
  'relationship'
];

export const MEMORY_SHELF_ANCHORS: string[] = Array.from(
  { length: 20 },
  (_, i) => `shelf_${String(i + 1).padStart(2, '0')}`
);

export const GIFT_ELIGIBLE_STAGES: NormalizedStage[] = [
  'friends',
  'close_friends',
  'mutual_interest',
  'dating',
  'relationship'
];

export function clamp0to100(v: number): number {
  return Math.max(0, Math.min(100, Math.round(v)));
}

export function getStageIndex(stage: NormalizedStage): number {
  return STAGE_ORDER.indexOf(stage);
}

export function pickSeededMemoryForStage(
  state: GameState,
  charId: CharacterId,
  stage: NormalizedStage
): string | null {
  const owned = new Set(state.inventory.ownedMemoryIds);
  const pool = MEMORIES_CATALOG.filter((m) => m.character === charId && !owned.has(m.id));
  if (pool.length === 0) return null;

  // Prefer memories whose eligibleFlag is currently true
  const eligibleSpecial = pool.filter(
    (m) => m.eligibleFlag && resolveFlag(state, m.eligibleFlag) === true
  );
  const candidates = eligibleSpecial.length > 0 ? eligibleSpecial : pool;
  const seed = hashString(`${state.timelineId}:${state.rngSeed}:${charId}:${stage}`);
  const shuffled = shuffleWithSeed(candidates, seed);
  return shuffled[0]?.id ?? null;
}

export function checkAndQueueStageMemoryGift(
  state: GameState,
  charId: CharacterId
): GameState {
  const rel = state.relationships[charId];
  if (!rel || rel.rawStage === 'route_closed') return state;
  const stage = computeNormalizedStage(charId, state);
  if (!GIFT_ELIGIBLE_STAGES.includes(stage)) return state;
  if (rel.awardedMemoryStages.includes(stage) || rel.pendingGiftStage !== null) return state;

  const candidateId = pickSeededMemoryForStage(state, charId, stage);
  if (!candidateId) return state;

  return {
    ...state,
    relationships: {
      ...state.relationships,
      [charId]: {
        ...rel,
        pendingGiftStage: stage,
        pendingGiftCandidateId: candidateId
      }
    }
  };
}

export function applyMemoryGiftAcceptance(
  state: GameState,
  charId: CharacterId
): { state: GameState; awardedMemoryId: string | null } {
  const rel = state.relationships[charId];
  if (!rel || !rel.pendingGiftStage) {
    return { state, awardedMemoryId: null };
  }
  const stage = rel.pendingGiftStage;
  if (rel.awardedMemoryStages.includes(stage)) {
    return {
      state: {
        ...state,
        relationships: {
          ...state.relationships,
          [charId]: { ...rel, pendingGiftStage: null, pendingGiftCandidateId: null }
        }
      },
      awardedMemoryId: null
    };
  }

  let memId = rel.pendingGiftCandidateId;
  if (!memId || state.inventory.ownedMemoryIds.includes(memId) || !MEMORIES_BY_ID[memId]) {
    memId = pickSeededMemoryForStage(state, charId, stage);
  }
  if (!memId) {
    return {
      state: {
        ...state,
        relationships: {
          ...state.relationships,
          [charId]: { ...rel, pendingGiftStage: null, pendingGiftCandidateId: null }
        }
      },
      awardedMemoryId: null
    };
  }

  const nextOwned = [...state.inventory.ownedMemoryIds, memId];
  const nextPlacements = { ...state.inventory.shelfPlacements };
  const freeAnchor = MEMORY_SHELF_ANCHORS.find((a) => !nextPlacements[a]);
  if (freeAnchor) {
    nextPlacements[freeAnchor] = memId;
  }

  const nextRel: RelationshipState = {
    ...rel,
    awardedMemoryStages: [...rel.awardedMemoryStages, stage],
    pendingGiftStage: null,
    pendingGiftCandidateId: null
  };

  return {
    awardedMemoryId: memId,
    state: {
      ...state,
      inventory: {
        ownedMemoryIds: nextOwned,
        shelfPlacements: nextPlacements
      },
      relationships: {
        ...state.relationships,
        [charId]: nextRel
      }
    }
  };
}

export function getGenericRepeatMultiplier(state: GameState, charId: CharacterId): number {
  const day = getDayIndex(state.virtualMinute);
  const rel = state.relationships[charId];
  const countToday = rel.dailyGenericActionDay === day ? rel.dailyGenericActionCount : 0;
  const table = GAMEPLAY_CONFIG.relationships.repeatRewardMultipliers;
  return table[Math.min(countToday, table.length - 1)] ?? 0.1;
}

export function canAcceptRomanceWith(
  state: GameState,
  charId: CharacterId
): { allowed: boolean; reason: string | null } {
  if (!state.qaConfig.fictionalRomanceEnabled) {
    return {
      allowed: false,
      reason: '目前設定關閉虛構同儕戀愛線（fictional_romance_enabled=false），僅可走友情路線。'
    };
  }
  if (charId === 'gia' && !state.qaConfig.giaFictionalPeerApproved) {
    return {
      allowed: false,
      reason: 'Gia 戀愛分支需啟用虛構同儕測試閘門（gia_fictional_peer_approved=true）。'
    };
  }
  const exclusive = resolveFlag(state, 'exclusive_commitment');
  if (exclusive && exclusive !== charId) {
    return {
      allowed: false,
      reason: `已與 ${String(exclusive)} 建立專屬關係，無法開啟新的戀愛分支。`
    };
  }
  if (state.relationships[charId].rawStage === 'route_closed') {
    return {
      allowed: false,
      reason: '此角色路線因先前多次界線衝突已關閉。'
    };
  }
  return { allowed: true, reason: null };
}

export function getEligibleStageChat(
  state: GameState,
  charId: CharacterId,
  evaluateConditionsFn: (s: GameState, conds: AuthoredScene['conditions']) => boolean,
  options?: { contextMode?: 'in_person' | 'phone' }
): { scene: AuthoredScene | null; blockedReason: string | null } {
  const day = getDayIndex(state.virtualMinute);
  const contextMode = options?.contextMode ?? 'in_person';
  const rel = state.relationships[charId];
  if (rel.rawStage === 'route_closed') {
    return { scene: null, blockedReason: '雙方目前保持距離，階段日常對話暫停。' };
  }
  const usedToday = rel.dailyStageChatDay === day ? rel.dailyStageChatCount : 0;
  if (usedToday >= GAMEPLAY_CONFIG.relationships.stageChatDailyCap) {
    return {
      scene: null,
      blockedReason: `今日與該角色階段對話已達上限 (${GAMEPLAY_CONFIG.relationships.stageChatDailyCap} 次)。`
    };
  }

  const stage = computeNormalizedStage(charId, state);
  const stageCandidates = ALL_SCENES.filter(
    (s) =>
      !s.id.startsWith('exp3.') &&
      s.trigger === 'stage_chat' &&
      s.character === charId &&
      s.id.includes(`.stage.${stage}.`) &&
      evaluateConditionsFn(state, s.conditions)
  );

  // Base *.daily.* and expansion exp3.daily.* vetted by expansion scheduler metadata
  const dailyCandidates = ALL_SCENES.filter((s) => {
    if (s.character !== charId) return false;
    if (s.id.startsWith('exp3.daily.')) {
      return evaluateExpansionSceneEligibility(state, s.id, { contextMode }).eligible;
    }
    return s.trigger === 'interaction' && s.id.includes('.daily.') && evaluateConditionsFn(state, s.conditions);
  });

  const combined = [...stageCandidates, ...dailyCandidates].filter((s) => {
    const cooldownDay = state.sceneCooldownUntilDay[s.id] ?? 0;
    if (s.once && state.completedScenes[s.id]) return false;
    return day >= cooldownDay;
  });

  if (combined.length === 0) {
    return { scene: null, blockedReason: '目前無可觸發的階段對話（冷卻中或尚未解鎖）。' };
  }

  // Unseen first, then seeded rotation
  const unseen = combined.filter((s) => !state.completedScenes[s.id]);
  if (unseen.length > 0) {
    const picked = shuffleWithSeed(unseen, hashString(`${state.rngSeed}:${day}:${charId}`))[0];
    return { scene: picked, blockedReason: null };
  }

  const rotated = shuffleWithSeed(combined, hashString(`${state.rngSeed}:${day}:${charId}:rot`));
  return { scene: rotated[0], blockedReason: null };
}

export function getNextEligibleRouteChapter(
  state: GameState,
  charId: CharacterId,
  evaluateConditionsFn: (s: GameState, conds: AuthoredScene['conditions']) => boolean,
  options?: { includeFinale?: boolean; allowPhoneOnly?: boolean }
): { scene: AuthoredScene | null; blockedReason: string | null } {
  const day = getDayIndex(state.virtualMinute);
  const rel = state.relationships[charId];
  if (rel.rawStage === 'route_closed') {
    return { scene: null, blockedReason: '此路線已關閉。' };
  }

  const routeScenes = ALL_SCENES.filter(
    (s) =>
      !s.id.startsWith('exp3.') &&
      (s.category === 'routes' || s.id === `${charId}.mutual_interest`) &&
      s.character === charId &&
      s.trigger === 'interaction'
  ).sort((a, b) => a.id.localeCompare(b.id));

  for (const scene of routeScenes) {
    if (state.completedScenes[scene.id]) continue;
    const isFinale = scene.id.endsWith('.route.08');
    if (isFinale && !options?.includeFinale) continue;
    if (options?.allowPhoneOnly && scene.mode !== 'phone') continue;

    if (!evaluateConditionsFn(state, scene.conditions)) continue;

    // Enforce >= 1 day gap between major route chapters (except mutual_interest or same day start)
    if (
      !scene.id.endsWith('.mutual_interest') &&
      rel.lastMajorRouteDay > 0 &&
      day - rel.lastMajorRouteDay < GAMEPLAY_CONFIG.relationships.majorRouteGapDays
    ) {
      return {
        scene: null,
        blockedReason: `主要劇情章節需間隔至少 ${GAMEPLAY_CONFIG.relationships.majorRouteGapDays} 天（明日可繼續 ${scene.title}）。`
      };
    }

    return { scene, blockedReason: null };
  }

  return { scene: null, blockedReason: null };
}

export function evaluateOutingEligibility(
  state: GameState,
  charId: CharacterId,
  outing: (typeof OUTING_CATALOG)[number]
): { eligible: boolean; blockedReason: string | null } {
  const scene = SCENES_BY_ID[outing.sceneId];
  const rel = state.relationships[charId];
  const stage = computeNormalizedStage(charId, state);
  const stageIdx = getStageIndex(stage);

  if (rel?.rawStage === 'route_closed') {
    return { eligible: false, blockedReason: '目前雙方保持距離，暫無法安排出遊' };
  }
  if (outing.requiresJapan && !state.inJapan) {
    return { eligible: false, blockedReason: '需前往日本旅行期間才可安排實體見面出遊' };
  }

  const isFreeFriendshipOuting = outing.costTwd === 0;
  const isCasualFriendshipOuting =
    outing.rizzThreshold <= 45 && scene?.trigger !== 'date_confirmed';

  let meetsSocialOrRizz = state.player.rizz >= outing.rizzThreshold;
  if (!meetsSocialOrRizz) {
    if (isFreeFriendshipOuting) {
      meetsSocialOrRizz = stageIdx >= 1 || (rel?.trust ?? 0) >= 15 || (rel?.familiarity ?? 0) >= 15;
    } else if (isCasualFriendshipOuting) {
      meetsSocialOrRizz =
        stageIdx >= 1 && (rel?.trust ?? 0) >= 25 && Boolean(state.completedScenes[`${charId}.route.01`]);
    } else {
      meetsSocialOrRizz = stageIdx >= 2 && (rel?.trust ?? 0) >= 40;
    }
  }

  if (!meetsSocialOrRizz) {
    return {
      eligible: false,
      blockedReason: isFreeFriendshipOuting
        ? `需要信任/熟悉 ≥ 15（friends 階段）或 Rizz ≥ ${outing.rizzThreshold}（目前 Rizz ${state.player.rizz}）`
        : `需要進一步信任累積（${isCasualFriendshipOuting ? 'friends 且完成首章' : 'close_friends 且信任 ≥ 40'}）或 Rizz ≥ ${outing.rizzThreshold}（目前 Rizz ${state.player.rizz}）`
    };
  }

  const enoughCash = state.player.cashTwd >= outing.costTwd;
  const enoughCard =
    !state.player.cardRestricted &&
    state.player.cardSpentThisMonthTwd + outing.costTwd <= GAMEPLAY_CONFIG.player.monthlyCardBudgetTwd;
  if (outing.costTwd > 0 && !enoughCash && !enoughCard) {
    return {
      eligible: false,
      blockedReason: `餘額與模擬副卡額度不足（需 NT$${outing.costTwd}）`
    };
  }

  return { eligible: true, blockedReason: null };
}

export function getAvailableOutingsForCharacter(
  state: GameState,
  charId: CharacterId
) {
  return OUTING_CATALOG.filter((o) => o.character === charId).map((o) => {
    const scene = SCENES_BY_ID[o.sceneId];
    const attended = state.attendedOutings.includes(o.sceneId);
    const check = evaluateOutingEligibility(state, charId, o);

    return {
      ...o,
      title: scene?.title ?? o.location,
      attended,
      eligible: check.eligible,
      blockedReason: check.blockedReason
    };
  });
}

export function getAllRelationshipSummaries(state: GameState) {
  return CORE_ROMANCE_CANDIDATES.map((charId) => {
    const rel = state.relationships[charId];
    const stage = computeNormalizedStage(charId, state);
    return {
      characterId: charId,
      stage,
      rawStage: rel.rawStage,
      familiarity: rel.familiarity,
      trust: rel.trust,
      affection: rel.affection,
      awkwardness: rel.awkwardness,
      cp: rel.cp,
      outcome: resolveFlag(state, `${charId}.outcome`),
      pendingGiftStage: rel.pendingGiftStage,
      birthdayDisclosed: rel.birthdayDisclosed
    };
  });
}
