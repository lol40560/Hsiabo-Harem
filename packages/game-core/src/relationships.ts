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
import { getDayIndex, getVirtualDateParts } from './clock';
import { evaluateExpansionSceneEligibility } from './expansionDispatcher';
import { computeNormalizedStage, resolveFlag } from './flags';
import { filterPhoneScenesByContext } from './phoneContext';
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

  // Prefer unlocked story-linked special memories; fall back ONLY to general memories (eligibleFlag === null)
  const eligibleSpecial = pool.filter(
    (m) => m.eligibleFlag && resolveFlag(state, m.eligibleFlag) === true
  );
  const eligibleGeneral = pool.filter((m) => !m.eligibleFlag);
  const candidates = eligibleSpecial.length > 0 ? eligibleSpecial : eligibleGeneral;
  if (candidates.length === 0) return null;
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
    if (!s.id.startsWith('exp3.') && (s.mode === 'phone') !== (contextMode === 'phone')) return false;
    if (s.id === 'big_c.daily.01' && (state.currentMapId !== 'classroom' || state.virtualMinute % 1440 >= 950)) return false;
    const cooldownDay = state.sceneCooldownUntilDay[s.id] ?? 0;
    if (s.once && state.completedScenes[s.id]) return false;
    return day >= cooldownDay;
  });

  if (combined.length === 0) {
    return { scene: null, blockedReason: '目前無可觸發的階段對話（冷卻中或尚未解鎖）。' };
  }

  const contextual = filterPhoneScenesByContext(state, combined);
  if (!contextual.length) return { scene: null, blockedReason: '對方現在不方便，晚點再聊吧。' };

  // Unseen first, then seeded rotation
  const unseen = contextual.filter((s) => !state.completedScenes[s.id]);
  if (unseen.length > 0) {
    const picked = shuffleWithSeed(unseen, hashString(`${state.rngSeed}:${day}:${charId}`))[0];
    return { scene: picked, blockedReason: null };
  }

  const rotated = shuffleWithSeed(contextual, hashString(`${state.rngSeed}:${day}:${charId}:rot`));
  return { scene: rotated[0], blockedReason: null };
}

export function getRouteChapterMinDay(charId: CharacterId, sceneId: string): number {
  const japan = charId === 'big_j' || charId === 'melody';
  const crossSchool = charId === 'jj' || charId === 'gia';
  if (sceneId.endsWith('.mutual_interest')) {
    return ({ hsiabo: 1, qvb: 21, big_a: 22, big_c: 23, gia: 24, jj: 25, big_j: 28, melody: 28 })[charId];
  }
  const chapter = Number(sceneId.split('.').at(-1));
  if (chapter === 8) return ({ hsiabo: 1, qvb: 31, big_a: 32, big_c: 33, gia: 33, jj: 34, big_j: 30, melody: 30 })[charId];
  if (chapter >= 6) return japan ? 26 : charId === 'jj' ? 22 : charId === 'gia' ? 18 : 16;
  if (japan && chapter === 5) return 18;
  if (chapter >= 3) return charId === 'gia' ? 11 : japan || crossSchool ? 10 : 8;
  return crossSchool ? (chapter === 2 ? 7 : 6) : 1;
}

export function routeBlock(state: GameState, scene: AuthoredScene, day = getDayIndex(state.virtualMinute)): string | null {
  const id = scene.id;
  if (!scene.character || !/^[a-z_]+\.(route\.0[1-8]|mutual_interest)$/.test(id)) return null;
  const who = scene.character as CharacterId;
  const rel = state.relationships[who];
  const min = getRouteChapterMinDay(who, id);
  if (state.completedScenes[id] || rel.rawStage === 'route_closed' || state.flags[who + '.outcome']) return '此章節已結束。';
  if (day < min) return '第 ' + min + ' 天開放。';
  if (scene.conditions.some(c => c.type === 'scene_completed' && !state.completedScenes[c.sceneId])) return '請先完成前一段劇情。';
  const chapter = Number(id.split('.').at(-1));
  if (chapter === 7 && !state.completedScenes[who + '.route.06']) return '請先完成主線邀約。';
  if (chapter === 4 && (who === 'jj' || who === 'big_j') && !state.completedScenes[who + '.route.03']) return '請先完成第三章邀約。';
  if (day - rel.lastMajorRouteDay < GAMEPLAY_CONFIG.relationships.majorRouteGapDays && rel.lastMajorRouteDay > 0) return '今天已推進主線，明天再聊吧。';
  if (id.endsWith('.mutual_interest') && state.completedScenes[who + '.route.07']?.lastDay >= day) return '明天再談彼此的心意。';
  if (chapter === 8 && state.completedScenes[who + '.mutual_interest']?.lastDay >= day) return '明天再決定彼此的關係。';
  const minute = state.virtualMinute % 1440;
  const parts = getVirtualDateParts(state.virtualMinute);
  const school = !parts.isWeekend && !parts.isSchoolVacation && !state.inJapan;
  if (id === 'big_c.route.01' && (!school || state.currentMapId !== 'classroom' || minute < 475 || minute >= 720))
    return '上課日上午在教室找 Christelle。';
  if (id === 'big_c.route.04' && (!school || state.currentMapId !== 'cafeteria' || minute < 720 || minute >= 780 || state.flags.lunchDay === day))
    return '下次午休到學生餐廳一起吃飯。';
  if (id === 'big_c.route.08' && (!school || state.currentMapId !== 'corridor' || minute <= 950 || minute > 970))
    return '放學後 15:51–16:10 在走廊碰面。';
  if (id === 'big_a.route.05' && day === 11 && minute < 1095) return '今天有 VEX 練習，改天再約。';
  if (scene.mode === 'phone' && Number(state.flags['sleep.' + who] ?? 0) > state.virtualMinute) return '對方已經休息了。';
  if (id === 'qvb.route.02' && (minute < 1200)) return '晚上八點後再聊。';
  if (id === 'melody.route.04' && (minute < 1200 || minute >= 1380)) return '晚上 20:00–23:00 再聊。';
  if (id === 'gia.route.01' || id === 'jj.route.01') {
    if (!state.calendar.attendedEventIds.includes('d06.scrimmage')) return '請先參加跨校友誼賽。';
    if (minute < (who === 'gia' ? 740 : 800)) return '等賽後整理完再聊吧。';
  }
  if (id === 'jj.route.02' && day <= 9 && (minute < 1110 || minute > 1350 || (day === 9 && minute >= 1255))) return '晚上 18:30–22:30 再聯絡 JJ，報名於第 9 天 21:00 截止。';
  if ((who === 'big_j' || who === 'melody') && chapter >= 6) {
    if (chapter === 8 && state.flags.japan_trip_completed) return null;
    if (!state.inJapan || (state.japanReturnDay && day >= state.japanReturnDay)) return '請在日本行期間安排見面。';
    if (chapter === 8 && state.japanReturnDay && (day !== state.japanReturnDay - 1 ||
      (who === 'melody' ? minute < 540 || minute >= 900 : minute < 900 || minute >= 1200))) {
      return who === 'melody' ? '回程前一天 10:00–16:00（日本時間）到車站告別。' : '回程前一天 16:00–21:00（日本時間）到河堤告別。';
    }
  }
  return null;
}

export function getNextEligibleRouteChapter(
  state: GameState,
  charId: CharacterId,
  evaluateConditionsFn: (s: GameState, conds: AuthoredScene['conditions']) => boolean,
  options?: { includeFinale?: boolean; allowPhoneOnly?: boolean }
): { scene: AuthoredScene | null; blockedReason: string | null } {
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

    const blockedReason = routeBlock(state, scene);
    if (blockedReason) return { scene: null, blockedReason };

    return { scene, blockedReason: null };
  }

  return { scene: null, blockedReason: null };
}

export interface CharacterStoryStatus {
  actionKind: 'route_finale' | 'route_next' | 'stage_chat' | 'generic_chat';
  hasNewStory: boolean;
  nextSceneId: string | null;
  nextSceneTitle: string | null;
  buttonLabel: string;
  hint: string | null;
  needsOuting: boolean;
  dayLockedUntil: number | null;
}

export function getCharacterStoryStatus(
  state: GameState,
  charId: CharacterId,
  evaluateConditionsFn: (s: GameState, conds: AuthoredScene['conditions']) => boolean,
  contextMode: 'in_person' | 'phone' = 'in_person'
): CharacterStoryStatus {
  const day = getDayIndex(state.virtualMinute);
  const rel = state.relationships[charId];
  if (!rel || rel.rawStage === 'route_closed') {
    return {
      actionKind: 'generic_chat',
      hasNewStory: false,
      nextSceneId: null,
      nextSceneTitle: null,
      buttonLabel: '💬 閒聊',
      hint: '目前雙方保持距離，暫無可推進的主線。',
      needsOuting: false,
      dayLockedUntil: null
    };
  }

  const routePick = getNextEligibleRouteChapter(state, charId, evaluateConditionsFn, { includeFinale: true });
  if (routePick.scene?.id.endsWith('.route.08')) {
    const remote = ['big_j','melody'].includes(charId) && !state.inJapan && Boolean(state.flags.japan_trip_completed);
    const ready = contextMode === 'in_person' || remote;
    return {
      actionKind: ready ? 'route_finale' : 'stage_chat', hasNewStory: true,
      nextSceneId: routePick.scene.id, nextSceneTitle: routePick.scene.title,
      buttonLabel: ready ? '★ 進行最終抉擇' : '💬 傳訊聊天',
      hint: remote ? '視訊聊聊返台後的心情。' : '請當面找她進行最終抉擇！',
      needsOuting: !ready, dayLockedUntil: null
    };
  }
  if (routePick.scene) {
    if (contextMode === 'phone' && routePick.scene.mode !== 'phone' &&
        !(state.flags.japan_trip_completed && ['big_j','melody'].includes(charId) && routePick.scene.id.endsWith('.mutual_interest'))) {
      return { actionKind:'stage_chat', hasNewStory:true, nextSceneId:routePick.scene.id, nextSceneTitle:routePick.scene.title,
        buttonLabel:'傳訊聊天',hint:'有新劇情，請透過聯絡人頁面前往找她。',needsOuting:true,dayLockedUntil:null };
    }
    return {
      actionKind: 'route_next',
      hasNewStory: true,
      nextSceneId: routePick.scene.id,
      nextSceneTitle: routePick.scene.title,
      buttonLabel: '★ 推進劇情',
      hint: `有新劇情可推進：${routePick.scene.title}`,
      needsOuting: false,
      dayLockedUntil: null
    };
  }

  // 3. Check if blocked by day-gate, cooldown, or outing requirement
  let hint: string | null = routePick.blockedReason;
  let needsOuting = false;
  let dayLockedUntil: number | null = null;

  const allUncompleted = ALL_SCENES.filter(
    (s) =>
      !s.id.startsWith('exp3.') &&
      (s.category === 'routes' || s.id === `${charId}.mutual_interest`) &&
      s.character === charId &&
      !state.completedScenes[s.id]
  ).sort((a, b) => a.id.localeCompare(b.id));

  const nextUncompleted = allUncompleted.find(s => !s.id.endsWith('.mutual_interest'));
  if (nextUncompleted && nextUncompleted.trigger !== 'interaction') hint = null;
  if (!hint && nextUncompleted) {
    const minDay = getRouteChapterMinDay(charId, nextUncompleted.id);
    if (['date_confirmed', 'meetup_confirmed', 'call_confirmed'].includes(nextUncompleted.trigger)) {
      needsOuting = true;
      hint =
        day < minDay
          ? `下一段約會主線將於第 ${minDay} 天後開放，屆時可透過「約定外出」觸發。`
          : '請開啟「約定外出」，選擇標有 ★ 主線 的邀約。';
      if (day < minDay) dayLockedUntil = minDay;
    } else {
      const missingOuting = nextUncompleted.conditions.some(
        (c) =>
          c.type === 'flag_equals' &&
          typeof c.key === 'string' &&
          (c.key.includes('confirmed') || c.key.includes('outing')) &&
          resolveFlag(state, c.key) !== c.value
      );
      if (missingOuting) {
        needsOuting = true;
        hint = '先透過「約定外出」完成一次實體見面，就能推進下一步劇情。';
      } else if (day < minDay) {
        dayLockedUntil = minDay;
        hint = `下一段劇情將於第 ${minDay} 天後展開（目前第 ${day} 天）。`;
      } else {
        hint = '再多聊聊或互動提升熟悉度／信任度，就能解鎖下一段劇情。';
      }
    }
  } else if (routePick.blockedReason) {
    const match = routePick.blockedReason.match(/第\s*(\d+)\s*天後/);
    if (match) {
      dayLockedUntil = Number(match[1]);
    }
  }

  // 4. Fallback to stage_chat or generic_chat
  const stagePick = getEligibleStageChat(state, charId, evaluateConditionsFn, {
    contextMode
  });
  if (stagePick.scene) {
    return {
      actionKind: 'stage_chat',
      hasNewStory: false,
      nextSceneId: null,
      nextSceneTitle: null,
      buttonLabel: contextMode === 'phone' ? '傳訊聊天 (5m)' : '交談　5 分鐘',
      hint,
      needsOuting,
      dayLockedUntil
    };
  }

  return {
    actionKind: 'generic_chat',
    hasNewStory: false,
    nextSceneId: null,
    nextSceneTitle: null,
    buttonLabel: contextMode === 'phone' ? '傳訊閒聊 (5m)' : '閒聊　5 分鐘',
    hint,
    needsOuting,
    dayLockedUntil
  };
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

// Keep story appointments separate from repeatable outings and their collectible rewards.
export const STORY_APPOINTMENTS = ALL_SCENES.filter(s => s.category === 'routes' &&
  ['call_confirmed','meetup_confirmed','date_confirmed'].includes(s.trigger)).map(s => {
    const date = s.activity?.type === 'date' ? s.activity : null;
    const call = s.trigger === 'call_confirmed';
    return {
      sceneId: s.id, character: s.character as CharacterId, location: date?.location ?? (call ? 'bedroom' : 'japan_station'),
      minutes: date?.minutes ?? (call ? 20 : 90), costTwd: date?.cost ?? 0, rizzThreshold: date?.rizzMin ?? 0,
      requiresConfirmedBooking: true, requiresJapan: !call && ['big_j','melody'].includes(s.character ?? ''),
      candidateMemoryId: ''
    };
  });

export function getAvailableOutingsForCharacter(
  state: GameState,
  charId: CharacterId
) {
  return [...STORY_APPOINTMENTS, ...OUTING_CATALOG].filter(o => o.character === charId &&
    (!o.sceneId.includes('.route.') || (!state.completedScenes[o.sceneId] &&
      SCENES_BY_ID[o.sceneId].conditions.every(c => c.type !== 'scene_completed' || state.completedScenes[c.sceneId])))).map((o) => {
    const scene = SCENES_BY_ID[o.sceneId];
    const attended = state.attendedOutings.includes(o.sceneId);
    const check = evaluateOutingEligibility(state, charId, o);
    const reason = routeBlock(state, scene);

    return {
      ...o,
      title: scene?.title ?? o.location,
      attended,
      eligible: !reason && check.eligible,
      blockedReason: reason ?? check.blockedReason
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
