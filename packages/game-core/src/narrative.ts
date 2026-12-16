import {
  ALL_SCENES,
  CHARACTER_BY_ID,
  CORE_ROMANCE_CANDIDATES,
  EXPANSION_SCENE_META,
  GAMEPLAY_CONFIG,
  SCENES_BY_ID,
  type AuthoredScene,
  type CharacterId,
  type ExpansionSceneMeta,
  type SceneCondition,
  type SceneEffect,
  type SceneNode
} from '@hsiabo/content';
import { getDayIndex } from './clock';
import { computeNormalizedStage, resolveFlag } from './flags';
import { checkAndQueueStageMemoryGift, clamp0to100 } from './relationships';
import type { ActiveSceneState, GameState } from './types';

export function evaluateCondition(state: GameState, cond: SceneCondition): boolean {
  switch (cond.type) {
    case 'scene_completed':
      return Boolean(state.completedScenes[cond.sceneId]);
    case 'flag_equals':
      return resolveFlag(state, cond.key) === cond.value;
    case 'relationship_at_least': {
      const rel = state.relationships[cond.character as CharacterId];
      if (!rel) return false;
      return rel[cond.stat] >= cond.value;
    }
    default:
      return false;
  }
}

export function evaluateConditions(state: GameState, conditions: SceneCondition[]): boolean {
  return conditions.every((c) => evaluateCondition(state, c));
}

/**
 * Only supports {{resources.stellar_jade}} per contract (no arbitrary eval).
 */
export function interpolateText(state: GameState, text: string): string {
  return text.replace(/\{\{resources\.stellar_jade\}\}/g, String(Math.max(0, state.player.stellarJade)));
}

export function getActiveNode(active: ActiveSceneState | null): SceneNode | null {
  if (!active) return null;
  const scene = SCENES_BY_ID[active.sceneId];
  if (!scene) return null;
  return scene.nodes.find((n) => n.id === active.nodeId) ?? null;
}

export function getVisibleChoices(state: GameState, active: ActiveSceneState) {
  const node = getActiveNode(active);
  if (!node || node.type !== 'choice') return [];
  return node.choices.map((choice, originalIndex) => ({
    choice,
    originalIndex,
    available: evaluateConditions(state, choice.conditions)
  }));
}

export function applySingleEffect(
  state: GameState,
  effect: SceneEffect,
  sceneId: string
): { state: GameState; unlockedEndingId?: string } {
  const day = getDayIndex(state.virtualMinute);
  switch (effect.type) {
    case 'relationship_delta': {
      const charId = effect.character as CharacterId;
      const rel = state.relationships[charId];
      if (!rel) return { state };
      const cur = rel[effect.stat];
      const nextVal =
        effect.stat === 'cp' ? Math.max(0, cur + effect.value) : clamp0to100(cur + effect.value);
      return {
        state: {
          ...state,
          relationships: {
            ...state.relationships,
            [charId]: { ...rel, [effect.stat]: nextVal }
          }
        }
      };
    }
    case 'resource_delta': {
      const cur = state.resources[effect.resource] ?? 0;
      let nextVal = cur + effect.value;
      if (effect.resource === 'qvb_mentions') {
        nextVal = Math.max(0, nextVal);
      } else {
        nextVal = Math.max(0, Math.min(100, nextVal));
      }
      const nextHsiabopedia =
        effect.resource === 'qvb_mentions' && effect.value > 0
          ? {
              ...state.hsiabopedia,
              qvbMentions: state.hsiabopedia.qvbMentions + effect.value
            }
          : state.hsiabopedia;

      return {
        state: {
          ...state,
          resources: {
            ...state.resources,
            [effect.resource]: nextVal
          },
          hsiabopedia: nextHsiabopedia
        }
      };
    }
    case 'set_flag': {
      const nextFlags = { ...state.flags, [effect.key]: effect.value };
      let nextState: GameState = { ...state, flags: nextFlags };

      // Side-effects for engine-owned group war tracking
      if (effect.key === 'group_left' && effect.value === true) {
        nextState = {
          ...nextState,
          messages: {
            ...nextState.messages,
            groupLeftDay: day,
            groupMembers: nextState.messages.groupMembers.filter((m) => m !== 'hsiabo')
          }
        };
      } else if (effect.key === 'group_left' && effect.value === false) {
        const hasHsiabo = nextState.messages.groupMembers.includes('hsiabo');
        nextState = {
          ...nextState,
          messages: {
            ...nextState.messages,
            groupLeftDay: null,
            groupMembers: hasHsiabo
              ? nextState.messages.groupMembers
              : ['hsiabo', ...nextState.messages.groupMembers]
          },
          hsiabopedia: state.flags['group_left'] === true
            ? { ...nextState.hsiabopedia, groupRejoins: nextState.hsiabopedia.groupRejoins + 1 }
            : nextState.hsiabopedia
        };
      }
      if (effect.key === 'war1_resolved' && effect.value === true && state.flags['war1_resolved'] !== true) {
        nextState = {
          ...nextState,
          messages: { ...nextState.messages, war1Day: nextState.messages.war1Day ?? day },
          hsiabopedia: {
            ...nextState.hsiabopedia,
            groupWarsCompleted: nextState.hsiabopedia.groupWarsCompleted + 1
          }
        };
      }
      if (effect.key === 'war2_resolved' && effect.value === true && state.flags['war2_resolved'] !== true) {
        nextState = {
          ...nextState,
          messages: { ...nextState.messages, war2Day: nextState.messages.war2Day ?? day },
          hsiabopedia: {
            ...nextState.hsiabopedia,
            groupWarsCompleted: nextState.hsiabopedia.groupWarsCompleted + 1
          }
        };
      }
      if (effect.key === 'jj.mun_accepted' && effect.value === true) {
        nextFlags['jj.mun_pending'] = false;
        nextState = {
          ...nextState,
          flags: nextFlags,
          munState: { ...nextState.munState, registered: true },
          calendar: {
            ...nextState.calendar,
            attendedEventIds: Array.from(new Set([...nextState.calendar.attendedEventIds, 'd08.mun_register', 'd09.mun_close'])),
            settledEventIds: Array.from(new Set([...nextState.calendar.settledEventIds, 'd08.mun_register', 'd09.mun_close'])),
            missedEventIds: nextState.calendar.missedEventIds.filter((id) => id !== 'd08.mun_register' && id !== 'd09.mun_close')
          }
        };
      }
      if (effect.key === 'jj.mun_declined' && effect.value === true) {
        nextFlags['jj.mun_pending'] = false;
        nextState = {
          ...nextState,
          flags: nextFlags,
          munState: { ...nextState.munState, registered: false },
          calendar: {
            ...nextState.calendar,
            declinedEventIds: Array.from(new Set([...nextState.calendar.declinedEventIds, 'd08.mun_register'])),
            settledEventIds: Array.from(new Set([...nextState.calendar.settledEventIds, 'd08.mun_register']))
          }
        };
      }
      if (effect.key === 'jj.mun_completed' && effect.value === true) {
        nextState = {
          ...nextState,
          munState: { ...nextState.munState, conferenceCompleted: true },
          hsiabopedia: {
            ...nextState.hsiabopedia,
            munConferencesCompleted: Math.max(1, nextState.hsiabopedia.munConferencesCompleted)
          }
        };
      }
      if (effect.key.endsWith('.romance_interest_confirmed') && effect.value === true) {
        const charId = effect.key.split('.')[0] as CharacterId;
        const rel = nextState.relationships[charId];
        if (rel) {
          nextState = {
            ...nextState,
            relationships: {
              ...nextState.relationships,
              [charId]: { ...rel, rawStage: 'mutual_interest', lastStageChangeDay: day }
            }
          };
        }
      }
      return { state: nextState };
    }
    case 'set_stage': {
      const charId = effect.character as CharacterId;
      const rel = state.relationships[charId];
      if (!rel) return { state };
      let nextFlags = { ...state.flags };
      if (effect.stage === 'friend' && rel.familiarity >= 35 && rel.trust >= 30) {
        nextFlags[`${charId}.close_friends_achieved`] = true;
      }
      const nextState: GameState = {
        ...state,
        flags: nextFlags,
        relationships: {
          ...state.relationships,
          [charId]: {
            ...rel,
            rawStage: effect.stage,
            lastStageChangeDay: day
          }
        }
      };
      return { state: checkAndQueueStageMemoryGift(nextState, charId) };
    }
    case 'unlock_ending': {
      const endingScene = SCENES_BY_ID[effect.endingId];
      let nextState: GameState = { ...state };
      if (endingScene?.endsWorldline) {
        nextState.worldlineEnded = true;
      }
      if (sceneId === 'mun.unprepared_arrival') {
        nextState.munState = { ...nextState.munState, unpreparedFallbackUsed: true };
      }
      return { state: nextState, unlockedEndingId: effect.endingId };
    }
    default:
      return { state };
  }
}

export function startScene(
  state: GameState,
  sceneId: string,
  options?: {
    actionId?: string;
    externalTransaction?: boolean;
    replayMode?: boolean;
    sourceTrigger?: string;
    returnMapId?: string;
  }
): { state: GameState; started: boolean; error?: string } {
  const scene = SCENES_BY_ID[sceneId];
  if (!scene) {
    return { state, started: false, error: `Scene not found: ${sceneId}` };
  }
  const entryNode = scene.nodes.find((n) => n.id === scene.entry);
  if (!entryNode) {
    return { state, started: false, error: `Invalid entry node ${scene.entry} in ${sceneId}` };
  }

  const actionId = options?.actionId ?? `scene:${sceneId}:${state.virtualMinute}:${state.rngCounter}`;
  const history: { speaker: string; text: string }[] = [];
  if (entryNode.type === 'line') {
    const sp = CHARACTER_BY_ID[entryNode.speaker]?.displayName ?? entryNode.speaker;
    history.push({ speaker: sp, text: interpolateText(state, entryNode.text) });
  }

  return {
    started: true,
    state: {
      ...state,
      activeScene: {
        sceneId,
        nodeId: scene.entry,
        pendingEffects: [],
        actionId,
        externalTransaction: options?.externalTransaction ?? Boolean(scene.activity?.externalTransaction),
        replayMode: options?.replayMode ?? false,
        sourceTrigger: options?.sourceTrigger ?? scene.trigger,
        history,
        returnMapId: options?.returnMapId
      }
    }
  };
}

export function advanceActiveScene(state: GameState): {
  state: GameState;
  committed: boolean;
  unlockedEndings: string[];
  chainedSceneId?: string;
} {
  const active = state.activeScene;
  if (!active) return { state, committed: false, unlockedEndings: [] };
  const scene = SCENES_BY_ID[active.sceneId];
  if (!scene) return { state: { ...state, activeScene: null }, committed: false, unlockedEndings: [] };

  const node = getActiveNode(active);
  if (!node) return { state: { ...state, activeScene: null }, committed: false, unlockedEndings: [] };

  if (node.type === 'line') {
    const nextNode = scene.nodes.find((n) => n.id === node.next);
    if (!nextNode) {
      return { state: { ...state, activeScene: null }, committed: false, unlockedEndings: [] };
    }
    const nextHistory = [...active.history];
    if (nextNode.type === 'line') {
      const sp = CHARACTER_BY_ID[nextNode.speaker]?.displayName ?? nextNode.speaker;
      nextHistory.push({ speaker: sp, text: interpolateText(state, nextNode.text) });
    }
    const nextState: GameState = {
      ...state,
      activeScene: {
        ...active,
        nodeId: nextNode.id,
        history: nextHistory
      }
    };
    return { state: nextState, committed: false, unlockedEndings: [] };
  }

  if (node.type === 'end') {
    return commitActiveSceneEnd(state, scene, active, node.effects);
  }

  // choice node waits for explicit choice selection
  return { state, committed: false, unlockedEndings: [] };
}

export function selectActiveSceneChoice(
  state: GameState,
  originalChoiceIndex: number
): { state: GameState; ok: boolean; error?: string } {
  const active = state.activeScene;
  if (!active) return { state, ok: false, error: 'No active scene' };
  const scene = SCENES_BY_ID[active.sceneId];
  const node = getActiveNode(active);
  if (!scene || !node || node.type !== 'choice') {
    return { state, ok: false, error: 'Current node is not a choice' };
  }
  const choice = node.choices[originalChoiceIndex];
  if (!choice) return { state, ok: false, error: 'Choice index out of bounds' };
  if (!evaluateConditions(state, choice.conditions)) {
    return { state, ok: false, error: 'Choice conditions not satisfied' };
  }

  const nextNode = scene.nodes.find((n) => n.id === choice.next);
  if (!nextNode) return { state, ok: false, error: `Missing choice target node ${choice.next}` };

  const nextHistory = [
    ...active.history,
    { speaker: '選擇', text: choice.label }
  ];
  if (nextNode.type === 'line') {
    const sp = CHARACTER_BY_ID[nextNode.speaker]?.displayName ?? nextNode.speaker;
    nextHistory.push({ speaker: sp, text: interpolateText(state, nextNode.text) });
  }

  return {
    ok: true,
    state: {
      ...state,
      activeScene: {
        ...active,
        nodeId: nextNode.id,
        pendingEffects: [...active.pendingEffects, ...choice.effects],
        history: nextHistory
      }
    }
  };
}

export function cancelActiveScene(state: GameState): GameState {
  if (!state.activeScene) return state;
  return {
    ...state,
    activeScene: null
  };
}

function commitActiveSceneEnd(
  state: GameState,
  scene: AuthoredScene,
  active: ActiveSceneState,
  endEffects: SceneEffect[]
): {
  state: GameState;
  committed: boolean;
  unlockedEndings: string[];
  chainedSceneId?: string;
} {
  // Replay mode is strictly read-only
  if (active.replayMode) {
    return {
      state: { ...state, activeScene: null },
      committed: false,
      unlockedEndings: []
    };
  }

  // Idempotency guard per actionId
  if (state.completedActionIds.includes(active.actionId)) {
    return {
      state: { ...state, activeScene: null },
      committed: false,
      unlockedEndings: []
    };
  }

  const day = getDayIndex(state.virtualMinute);
  let nextState: GameState = {
    ...state,
    activeScene: null,
    completedActionIds: [...state.completedActionIds, active.actionId]
  };

  const expMeta = EXPANSION_SCENE_META[scene.id];
  const prevComp = nextState.completedScenes[scene.id];
  const isRepeatedExpansionOuting = Boolean(prevComp && expMeta?.pool === 'outings');

  const allEffects = isRepeatedExpansionOuting ? [] : [...active.pendingEffects, ...endEffects];
  const unlockedEndings: string[] = [];

  for (const eff of allEffects) {
    const res = applySingleEffect(nextState, eff, scene.id);
    nextState = res.state;
    if (res.unlockedEndingId) {
      unlockedEndings.push(res.unlockedEndingId);
    }
  }

  // Update completion records
  nextState = {
    ...nextState,
    completedScenes: {
      ...nextState.completedScenes,
      [scene.id]: {
        count: (prevComp?.count ?? 0) + 1,
        firstDay: prevComp?.firstDay ?? day,
        lastDay: day
      }
    }
  };

  // Cooldown tracking (canonical + expansion sidecar rules)
  const sidecarCooldownDays = computeSidecarCooldownDays(expMeta);
  const effectiveCooldownDays = Math.max(scene.cooldownDays, sidecarCooldownDays);
  if (effectiveCooldownDays > 0) {
    nextState = {
      ...nextState,
      sceneCooldownUntilDay: {
        ...nextState.sceneCooldownUntilDay,
        [scene.id]: day + effectiveCooldownDays
      }
    };
  }

  // Track expansion daily pool counters
  if (expMeta) {
    const bucketKey = getBucketKeyForCommit(expMeta, scene.id);
    const prevPool = nextState.expansionDispatch?.dailyPoolCounts?.[bucketKey];
    const nextCount = prevPool && prevPool.day === day ? prevPool.count + 1 : 1;
    nextState = {
      ...nextState,
      expansionDispatch: {
        ...(nextState.expansionDispatch ?? {
          dailyPoolCounts: {},
          migratedFromContentVersion: null,
          migrationDay: null
        }),
        dailyPoolCounts: {
          ...(nextState.expansionDispatch?.dailyPoolCounts ?? {}),
          [bucketKey]: { day, count: nextCount }
        }
      }
    };
  }

  // Track stage chats, route progression, outing attendance, phone threads
  const charId = scene.character as CharacterId | null;
  if (charId && (CORE_ROMANCE_CANDIDATES as readonly string[]).includes(charId)) {
    const rel = nextState.relationships[charId];
    let updatedRel = { ...rel };

    if (scene.trigger === 'stage_chat') {
      const sameDay = rel.dailyStageChatDay === day;
      updatedRel.dailyStageChatDay = day;
      updatedRel.dailyStageChatCount = sameDay ? rel.dailyStageChatCount + 1 : 1;
    }

    if (
      !scene.id.startsWith('exp3.') &&
      scene.category === 'routes' &&
      !scene.id.endsWith('.mutual_interest')
    ) {
      updatedRel.lastMajorRouteDay = day;
    }

    // Check provisional friend promotion after familiarity >= 20 and trust >= 15
    if (
      updatedRel.rawStage === 'acquaintances' &&
      updatedRel.familiarity >= GAMEPLAY_CONFIG.relationships.friendMin.familiarity &&
      updatedRel.trust >= GAMEPLAY_CONFIG.relationships.friendMin.trust
    ) {
      updatedRel.rawStage = 'friend';
      updatedRel.lastStageChangeDay = day;
    }

    nextState = {
      ...nextState,
      relationships: {
        ...nextState.relationships,
        [charId]: updatedRel
      }
    };
    nextState = checkAndQueueStageMemoryGift(nextState, charId);
  }

  // Clear confirmed booking flags after date/outing/call/meetup completion
  if (
    scene.trigger === 'outing_confirmed' ||
    scene.trigger === 'date_confirmed' ||
    scene.trigger === 'call_confirmed' ||
    scene.trigger === 'meetup_confirmed'
  ) {
    const baseOrSelfId = expMeta?.variantOf ?? scene.id;
    const attendedSet = new Set(nextState.attendedOutings);
    attendedSet.add(scene.id);
    if (expMeta?.variantOf) attendedSet.add(expMeta.variantOf);
    const remainingBookings = nextState.bookings.filter(
      (b) => b.sceneId !== scene.id && b.sceneId !== baseOrSelfId
    );
    nextState = {
      ...nextState,
      attendedOutings: [...attendedSet],
      bookings: remainingBookings
    };
  }

  // Book denial counter for secret.book (secret_book_ready)
  if (scene.id === 'common.09' || scene.id === 'common.10' || scene.id === 'boys.expansion.01') {
    nextState = {
      ...nextState,
      hsiabopedia: {
        ...nextState.hsiabopedia,
        bookDenials: nextState.hsiabopedia.bookDenials + 1
      }
    };
  }

  // Phone-mode scenes also append digest lines into the phone messages thread
  if (scene.mode === 'phone') {
    const threadId =
      expMeta?.groupThread === 'opt_in_group'
        ? 'opt_in_group'
        : scene.character
        ? `dm_${scene.character}`
        : 'boys_group';
    const existingThread = nextState.messages.threads[threadId];
    if (existingThread) {
      const digestLines = active.history.slice(-4).map((h, idx) => ({
        id: `${active.actionId}_msg_${idx}`,
        senderId: scene.character ?? 'system',
        senderName: h.speaker,
        text: h.text,
        virtualMinute: nextState.virtualMinute,
        isPlayer: h.speaker === 'Hsiabo' || h.speaker === '選擇',
        sceneId: scene.id
      }));
      nextState = {
        ...nextState,
        messages: {
          ...nextState.messages,
          threads: {
            ...nextState.messages.threads,
            [threadId]: {
              ...existingThread,
              messages: [...existingThread.messages, ...digestLines]
            }
          }
        }
      };
    }
  }

  // Explicit MUN conference chaining adapter:
  // Day 20 session runs jj.mun.04 -> jj.mun.05 (or mun.unprepared_arrival -> jj.mun.05) in one activity
  let chainedSceneId: string | undefined;
  if (scene.id === 'jj.mun.04' && !nextState.completedScenes['jj.mun.05']) {
    chainedSceneId = 'jj.mun.05';
  } else if (scene.id === 'mun.unprepared_arrival') {
    nextState = {
      ...nextState,
      munState: { ...nextState.munState, unpreparedFallbackUsed: true }
    };
    if (!nextState.completedScenes['jj.mun.05']) {
      chainedSceneId = 'jj.mun.05';
    }
  }

  // If a route finale (*.route.08) set <char>.outcome, chain directly into ending scene if not yet unlocked
  if (scene.id.endsWith('.route.08') && scene.character) {
    const outcome = resolveFlag(nextState, `${scene.character}.outcome`);
    if (outcome === 'romance' || outcome === 'friendship') {
      const endingId = `${scene.character}.ending.${outcome}`;
      if (!nextState.completedScenes[endingId]) {
        chainedSceneId = endingId;
      }
    }
  }

  // Also check if any ending_ready scene just became eligible via newly set flags (e.g. from route_closed/secret)
  if (!chainedSceneId && scene.category !== 'endings') {
    const newlyEligibleEnding = ALL_SCENES.find(
      (s) =>
        s.trigger === 'ending_ready' &&
        !nextState.completedScenes[s.id] &&
        s.conditions.length > 0 &&
        evaluateConditions(nextState, s.conditions)
    );
    if (newlyEligibleEnding && newlyEligibleEnding.id.startsWith(`${scene.character ?? '__'}.`)) {
      chainedSceneId = newlyEligibleEnding.id;
    }
  }

  if (chainedSceneId && SCENES_BY_ID[chainedSceneId]) {
    const started = startScene(nextState, chainedSceneId, {
      externalTransaction: true,
      sourceTrigger: 'chained'
    });
    if (started.started) {
      nextState = started.state;
    }
  }

  // Update normalized stage check across all characters in case relationship_delta pushed thresholds
  for (const c of CORE_ROMANCE_CANDIDATES) {
    computeNormalizedStage(c, nextState);
  }

  return {
    state: nextState,
    committed: true,
    unlockedEndings,
    chainedSceneId
  };
}

function computeSidecarCooldownDays(meta: ExpansionSceneMeta | undefined): number {
  if (!meta) return 0;
  if (meta.pool === 'daily') return 7;
  if (meta.pool === 'campus') return 14;
  if (meta.pool === 'special') {
    if (meta.availability === 'dream') return 7;
    if (meta.variantOf === 'special.new_semester' || meta.variantOf === 'special.midterm_week') {
      return 30;
    }
    return 365;
  }
  return 0;
}

function getBucketKeyForCommit(meta: ExpansionSceneMeta, sceneId: string): string {
  if (meta.pool === 'arcs' && meta.arcId) return `arc:${meta.arcId}`;
  if (meta.pool === 'campus') {
    return meta.groupThread === 'the_boys' ? 'campus:boys_group' : 'campus:mixed';
  }
  if (meta.pool === 'ngplus') return 'ngplus';
  return `${meta.pool}:${sceneId}`;
}
