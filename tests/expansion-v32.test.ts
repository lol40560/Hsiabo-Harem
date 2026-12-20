import { describe, expect, it } from 'vitest';
import {
  ALL_SCENES,
  ASSET_REGISTRY,
  AssetResolver,
  EXPANSION_ARCS,
  EXPANSION_SCENE_META,
  SCENES_BY_ID
} from '@hsiabo/content';
import {
  advanceActiveScene,
  attendSpecialCalendarEventAction,
  bookOutingOrDateAction,
  cancelActiveScene,
  computeNarrativeCoverageReport,
  createDefaultAccountMeta,
  createNewGameState,
  createNgPlusFromState,
  evaluateConditions,
  evaluateExpansionSceneEligibility,
  executeBookingAction,
  exportSaveJson,
  getAvailableCoPresentCampusScenes,
  getAvailableOptionalArcChapters,
  getEligibleStageChat,
  getEventsForDay,
  getNextEligibleRouteChapter,
  getNpcSchedules,
  getVisibleChoices,
  importSaveJson,
  migrateGameState,
  movePlayerToMap,
  planOrDepartJapanAction,
  selectActiveSceneChoice,
  selectBoysGroupScene,
  selectNgPlusScene,
  selectOutingSceneForBooking,
  selectSpecialEventScene,
  sleepUntilMorningAction,
  startDynamicBoysGroupChatAction,
  startMixedCampusSceneAction,
  startNgPlusSceneAction,
  startOptInRemoteGroupChatAction,
  startOptionalArcChapterAction,
  startScene,
  talkToNpcAction,
  toAbsoluteMinute,
  type GameState
} from '@hsiabo/game-core';

function completeActiveScene(state: GameState): GameState {
  let cur = state;
  let guard = 0;
  while (cur.activeScene && guard < 120) {
    guard++;
    const scene = SCENES_BY_ID[cur.activeScene.sceneId];
    const node = scene?.nodes.find((n) => n.id === cur.activeScene!.nodeId);
    if (node?.type === 'choice') {
      const avail = getVisibleChoices(cur, cur.activeScene).find((c) => c.available);
      if (!avail) break;
      const picked = selectActiveSceneChoice(cur, avail.originalIndex);
      if (!picked.ok) break;
      cur = picked.state;
      continue;
    }
    const adv = advanceActiveScene(cur);
    cur = adv.state;
  }
  return cur;
}

describe('Dialogue Expansion v3.2 Integration & Dispatch Tests', () => {
  it('imports all 693 new scenes alongside 309 canonical base IDs and reports clean reachability', () => {
    const exp3 = ALL_SCENES.filter((s) => s.id.startsWith('exp3.'));
    const base = ALL_SCENES.filter((s) => !s.id.startsWith('exp3.'));
    expect(base).toHaveLength(309);
    expect(exp3).toHaveLength(693);
    expect(Object.keys(EXPANSION_SCENE_META)).toHaveLength(693);
    expect(EXPANSION_ARCS).toHaveLength(35);

    const state = createNewGameState({ startWithIntroScene: false });
    const resolver = new AssetResolver(ASSET_REGISTRY, './');
    const report = computeNarrativeCoverageReport(state, resolver);
    expect(report.totalScenes).toBe(1002);
    expect(report.baseScenes).toBe(309);
    expect(report.expansionScenes).toBe(693);
    expect(report.missingAssetKeys).toHaveLength(0);
    expect(report.unreachableScenes).toHaveLength(0);
    expect(report.reachableSummary.ngPlusScenes).toBe(46); // special.ngplus + 45 exp3.ngplus.*
    expect(report.reachableSummary.optionalGatedScenes).toBeGreaterThan(0);
  });

  it('migrates v3.0/v3.1 pre-expansion saves losslessly with conservative completion days', () => {
    const v31State = createNewGameState({ name: 'Legacy V3.1', startWithIntroScene: false });
    const legacyRaw: Record<string, unknown> = {
      ...v31State,
      contentVersion: '2.0.0',
      virtualMinute: toAbsoluteMinute(8, 540), // Day 8
      completedScenes: {
        'common.01': { count: 1, firstDay: 1, lastDay: 1 },
        'qvb.route.01': { count: 1 } // missing firstDay/lastDay edge case
      },
      inventory: {
        ownedMemoryIds: ['mem_qvb_01'],
        shelfPlacements: { shelf_01: 'mem_qvb_01' }
      }
    };
    delete legacyRaw.expansionDispatch;
    delete (legacyRaw.messages as Record<string, unknown>).threads;

    const migrated = migrateGameState(legacyRaw);
    expect(migrated.ok).toBe(true);
    expect(migrated.state!.contentVersion).toBe('3.0.0');
    expect(migrated.state!.expansionDispatch.migratedFromContentVersion).toBe('2.0.0');
    expect(migrated.state!.expansionDispatch.migrationDay).toBe(8);
    expect(migrated.state!.completedScenes['common.01'].lastDay).toBe(1);
    // Conservatively backfilled to migrationDay (8), never backdated
    expect(migrated.state!.completedScenes['qvb.route.01'].lastDay).toBe(8);
    expect(migrated.state!.inventory.ownedMemoryIds).toContain('mem_qvb_01');
    expect(migrated.state!.messages.threads.opt_in_group).toBeDefined();
  });

  it('progresses multi_day & single_visit optional arcs respecting wait days, resume, and non-blocking main routes', () => {
    const meta = createDefaultAccountMeta();
    let state = createNewGameState({ startWithIntroScene: false });

    // Classroom morning: qvb is present in classroom on Day 1 at 08:30
    state = {
      ...state,
      virtualMinute: toAbsoluteMinute(1, 510),
      currentMapId: 'classroom',
      completedScenes: {
        ...state.completedScenes,
        'common.01': { count: 1, firstDay: 1, lastDay: 1 },
        'qvb.route.01': { count: 1, firstDay: 1, lastDay: 1 }
      }
    };

    // Main route progression must NEVER be blocked or replaced by exp3 arcs
    const nextMain = getNextEligibleRouteChapter({...state,virtualMinute:toAbsoluteMinute(2,1320)}, 'qvb', evaluateConditions);
    expect(nextMain.scene?.id).toBe('qvb.route.02');

    // multi_day arc (exp3.arc.qvb.01) requires minDaysAfterPrevious = 1 after qvb.route.01 (day 1 -> day 2)
    expect(getAvailableOptionalArcChapters(state, 'qvb', 'in_person')).toHaveLength(0);

    // Advance to Day 2 in classroom (08:30): chapter 1 becomes eligible
    state = { ...state, virtualMinute: toAbsoluteMinute(2, 510) };
    const arcsDay2 = getAvailableOptionalArcChapters(state, 'qvb', 'in_person');
    expect(arcsDay2.some((a) => a.nextScene.id === 'exp3.arc.qvb.01.01')).toBe(true);

    const ch1 = startOptionalArcChapterAction(state, meta, 'exp3.arc.qvb.01.01', { contextMode: 'in_person' });
    expect(ch1.result.ok).toBe(true);
    state = completeActiveScene(ch1.result.state);
    expect(state.completedScenes['exp3.arc.qvb.01.01']).toBeDefined();

    // Chapter 2 of multi_day arc must wait until Day 3 (cannot flood Day 2)
    const ch2SameDay = evaluateExpansionSceneEligibility(state, 'exp3.arc.qvb.01.02', { contextMode: 'in_person' });
    expect(ch2SameDay.eligible).toBe(false);

    // Next eligible day (Day 3): chapter 2 unlocks
    state = { ...state, virtualMinute: toAbsoluteMinute(3, 510) };
    const ch2NextDay = evaluateExpansionSceneEligibility(state, 'exp3.arc.qvb.01.02', { contextMode: 'in_person' });
    expect(ch2NextDay.eligible).toBe(true);

    // single_visit arc (exp3.arc.qvb.02 in school_library after qvb.route.03): allows multiple chapters during same visit & interrupted resume
    state = {
      ...state,
      virtualMinute: toAbsoluteMinute(4, 990), // 16:30 after-school library
      currentMapId: 'school_library',
      completedScenes: {
        ...state.completedScenes,
        'qvb.route.03': { count: 1, firstDay: 3, lastDay: 3 }
      }
    };
    const sv1 = startOptionalArcChapterAction(state, meta, 'exp3.arc.qvb.02.01', { contextMode: 'in_person' });
    expect(sv1.result.ok).toBe(true);
    state = completeActiveScene(sv1.result.state);
    const sv2 = startOptionalArcChapterAction(state, meta, 'exp3.arc.qvb.02.02', { contextMode: 'in_person' });
    expect(sv2.result.ok).toBe(true);
    // Interrupt episode 2 without completing it -> episode 2 remains resumable next eligible visit
    state = cancelActiveScene(sv2.result.state);
    const arcsAfterInterrupt = getAvailableOptionalArcChapters(state, 'qvb', 'in_person');
    expect(arcsAfterInterrupt.find((a) => a.arc.id === 'exp3.arc.qvb.02')?.nextScene.id).toBe('exp3.arc.qvb.02.02');
  });

  it('enforces multi-character co-presence, no teleporting, group_left blocking, opt_in_group, and daily pool caps', () => {
    const meta = createDefaultAccountMeta();
    let state = createNewGameState({ startWithIntroScene: false });
    state = {
      ...state,
      virtualMinute: toAbsoluteMinute(1, 725), // Lunch 12:05 -> qvb, big_a, big_c, bros at cafeteria
      currentMapId: 'bedroom',
      completedScenes: {
        ...state.completedScenes,
        'common.01': { count: 1, firstDay: 1, lastDay: 1 },
        'common.02': { count: 1, firstDay: 1, lastDay: 1 },
        'common.03': { count: 1, firstDay: 1, lastDay: 1 },
        'common.11': { count: 1, firstDay: 1, lastDay: 1 },
        'qvb.route.01': { count: 1, firstDay: 1, lastDay: 1 },
        'big_a.route.01': { count: 1, firstDay: 1, lastDay: 1 },
        'big_c.route.01': { count: 1, firstDay: 1, lastDay: 1 }
      }
    };

    // In bedroom, co-present campus mixed scenes must NOT teleport characters
    expect(getAvailableCoPresentCampusScenes(state)).toHaveLength(0);

    // Travel to cafeteria during lunch -> eligible multi-character scene appears (max 1/day)
    state = movePlayerToMap(state, meta, 'cafeteria', [1, 10]).result.state;
    const cafMixed = getAvailableCoPresentCampusScenes(state);
    expect(cafMixed.length).toBeGreaterThan(0);

    const runMixed = startMixedCampusSceneAction(state, meta, cafMixed[0].id);
    expect(runMixed.result.ok).toBe(true);
    state = completeActiveScene(runMixed.result.state);
    // After running 1 mixed scene today, daily cap (1/day) blocks flooding more today
    expect(getAvailableCoPresentCampusScenes(state)).toHaveLength(0);

    // Boys group chat (Phone OS): respect group_left, max 2/day, single qvb_mentions commit
    state = {
      ...state,
      completedScenes: {
        ...state.completedScenes,
        'common.08': { count: 1, firstDay: 1, lastDay: 1 },
        'boys.normal.01': { count: 1, firstDay: 1, lastDay: 1 },
        'boys.normal.02': { count: 1, firstDay: 1, lastDay: 1 }
      }
    };
    const g1 = startDynamicBoysGroupChatAction(state, meta);
    expect(g1.result.ok).toBe(true);
    expect(g1.result.triggeredSceneId?.startsWith('exp3.group.')).toBe(true);
    state = completeActiveScene(g1.result.state);

    const g2 = startDynamicBoysGroupChatAction(state, meta);
    expect(g2.result.ok).toBe(true);
    state = completeActiveScene(g2.result.state);

    // Reached max 2 exp3.group chats today -> falls back cleanly without breaking or exceeding daily exp3 cap
    const groupCapCheck = evaluateExpansionSceneEligibility(state, 'exp3.group.010', { contextMode: 'phone' });
    expect(groupCapCheck.eligible).toBe(false);
    expect(groupCapCheck.reasonCode).toBe('daily_cap');

    // QVB mention in exp3.group.017 increments once in live commit and zero times on replay
    const qvbBefore = state.hsiabopedia.qvbMentions;
    const replayQvb = completeActiveScene(
      startScene(state, 'exp3.group.017', { replayMode: true }).state
    );
    expect(replayQvb.hsiabopedia.qvbMentions).toBe(qvbBefore);
    const liveQvb = completeActiveScene(
      startScene(state, 'exp3.group.017', { externalTransaction: true }).state
    );
    expect(liveQvb.hsiabopedia.qvbMentions).toBe(qvbBefore + 1);

    // Leaving group blocks boys group chats
    const leftState: GameState = { ...state, flags: { ...state.flags, group_left: true } };
    expect(selectBoysGroupScene(leftState).scene).toBeNull();

    // opt_in_group (Big J + Melody): gated until both intro routes done
    expect(startOptInRemoteGroupChatAction(state, meta).result.ok).toBe(false);
    const optInReady: GameState = {
      ...state,
      virtualMinute: toAbsoluteMinute(2, 600), // next day
      completedScenes: {
        ...state.completedScenes,
        'big_j.route.01': { count: 1, firstDay: 1, lastDay: 1 },
        'melody.route.01': { count: 1, firstDay: 1, lastDay: 1 }
      }
    };
    const optRes = startOptInRemoteGroupChatAction(optInReady, meta);
    expect(optRes.result.ok).toBe(true);
    expect(optRes.result.triggeredSceneId).toMatch(/^exp3\.mixed\.0(3[6-9]|4[0-5])$/);
    const afterOptCommit = completeActiveScene(optRes.result.state);
    expect(afterOptCommit.messages.threads.opt_in_group.messages.length).toBeGreaterThan(0);
  });

  it('gates Japan physical scenes on active inJapan presence and protects stage/daily romance gates', () => {
    const meta = createDefaultAccountMeta();
    let state = createNewGameState({ startWithIntroScene: false });
    state = {
      ...state,
      inJapan: false, // Even if previously visited or story advanced, NOT currently in Japan
      currentMapId: 'japan_riverside',
      flags: { ...state.flags, 'big_j.dating_active': true },
      completedScenes: {
        ...state.completedScenes,
        'big_j.route.07': { count: 1, firstDay: 1, lastDay: 1 }
      },
      qaConfig: { ...state.qaConfig, fictionalRomanceEnabled: true }
    };

    // Physical Japan scene blocked while not inJapan
    const jpBlocked = evaluateExpansionSceneEligibility(state, 'exp3.daily.big_j.22', {
      contextMode: 'in_person'
    });
    expect(jpBlocked.eligible).toBe(false);
    expect(jpBlocked.reasonCode).toBe('japan_required');

    // Phone daily chat for Japan contact still works over phone
    const jpPhone = talkToNpcAction(state, meta, 'big_j', 'stage_chat', 'phone');
    expect(jpPhone.result.ok).toBe(true);

    // Gia romance gate blocks romance stage dialogue unless peer gate + release romance enabled
    const giaCheck = evaluateExpansionSceneEligibility(
      {
        ...state,
        currentMapId: 'cafe',
        flags: { ...state.flags, 'gia.dating_active': true },
        qaConfig: { fictionalRomanceEnabled: true, giaFictionalPeerApproved: false, isQaFixture: false }
      },
      'exp3.daily.gia.19',
      { contextMode: 'any', ignoreLocation: true }
    );
    expect(giaCheck.eligible).toBe(false);
    expect(giaCheck.reasonCode).toBe('romance_gated');

    // Test stage matching on daily chat
    const stagePick = getEligibleStageChat(
      { ...state, currentMapId: 'classroom', virtualMinute: toAbsoluteMinute(2, 510) },
      'qvb',
      evaluateConditions,
      { contextMode: 'in_person' }
    );
    expect(stagePick.scene).not.toBeNull();
  });

  it('handles outing variants, single transaction, JJ cafe with MUN declined, and duplicate reward prevention', () => {
    const meta = createDefaultAccountMeta();
    let state = createNewGameState({ startWithIntroScene: false });
    state = {
      ...state,
      virtualMinute: toAbsoluteMinute(2, 500),
      player: { ...state.player, cashTwd: 2000, rizz: 40 },
      flags: { ...state.flags, 'jj.mun_declined': true, 'jj.mun_accepted': false },
      completedScenes: {
        ...state.completedScenes,
        'jj.route.01': { count: 1, firstDay: 1, lastDay: 1 },
        'jj.outing.cafe.01': { count: 1, firstDay: 1, lastDay: 1 }
      }
    };

    const booked = bookOutingOrDateAction(state, meta, {
      character: 'jj',
      sceneId: 'jj.outing.cafe.01',
      day: 2,
      minuteOfDay: 1020
    });
    expect(booked.result.ok).toBe(true);
    state = booked.result.state;
    const bookingId = state.bookings[0].id;
    const pickedVariant = selectOutingSceneForBooking(state, 'jj.outing.cafe.01');
    expect(pickedVariant.startsWith('exp3.outing.jj.cafe.')).toBe(true);

    const cashBefore = state.player.cashTwd;
    state.virtualMinute = toAbsoluteMinute(2, 1020);
    const exec = executeBookingAction(state, meta, bookingId);
    expect(exec.result.ok).toBe(true);
    expect(exec.result.triggeredSceneId).toBe(pickedVariant);
    expect(exec.result.state.player.cashTwd).toBeLessThan(cashBefore);

    // Complete outing -> MUN state stays unaccepted/unregistered (no speech card unlocked)
    state = completeActiveScene(exec.result.state);
    expect(state.munState.registered).toBe(false);
    expect(state.flags['jj.mun_declined']).toBe(true);

    // Replaying/re-booking same completed expansion outing must NOT award duplicate relationship deltas
    const trustAfterFirst = state.relationships.jj.trust;
    const famAfterFirst = state.relationships.jj.familiarity;
    const affAfterFirst = state.relationships.jj.affection;
    const replayStarted = startScene(state, pickedVariant, {
      externalTransaction: true,
      sourceTrigger: 'outing_confirmed'
    });
    expect(replayStarted.started).toBe(true);
    const afterSecond = completeActiveScene(replayStarted.state);
    expect(afterSecond.relationships.jj.trust).toBe(trustAfterFirst);
    expect(afterSecond.relationships.jj.familiarity).toBe(famAfterFirst);
    expect(afterSecond.relationships.jj.affection).toBe(affAfterFirst);
  });

  it('selects single seasonal/birthday variants with 365d cooldown, dream variants max 1/night, and gated NG+ scenes', () => {
    const meta = createDefaultAccountMeta();
    let state = createNewGameState({ startWithIntroScene: false });
    // Find recurring Moon Festival (09-25, day > 30) in virtual calendar
    let moonDay = 31;
    while (moonDay < 400) {
      if (getEventsForDay(state, moonDay).some((e) => e.sceneId === 'special.moon')) break;
      moonDay++;
    }
    state = {
      ...state,
      virtualMinute: toAbsoluteMinute(moonDay, 580),
      completedScenes: {
        ...state.completedScenes,
        'special.moon': { count: 1, firstDay: 1, lastDay: 1 },
        'qvb.route.01': { count: 1, firstDay: 1, lastDay: 1 },
        'big_c.route.01': { count: 1, firstDay: 1, lastDay: 1 },
        'big_a.route.01': { count: 1, firstDay: 1, lastDay: 1 },
        'gia.route.01': { count: 1, firstDay: 1, lastDay: 1 },
        'jj.route.01': { count: 1, firstDay: 1, lastDay: 1 },
        'big_j.route.01': { count: 1, firstDay: 1, lastDay: 1 },
        'melody.route.01': { count: 1, firstDay: 1, lastDay: 1 }
      }
    };
    const ev = getEventsForDay(state, moonDay).find((e) => e.sceneId === 'special.moon');
    expect(ev).toBeDefined();
    const sel = selectSpecialEventScene(state, 'special.moon');
    expect(sel.startsWith('exp3.special.moon.')).toBe(true);

    const attended = attendSpecialCalendarEventAction(state, meta, ev!.id);
    expect(attended.result.ok).toBe(true);
    expect(attended.result.triggeredSceneId).toBe(sel);
    state = completeActiveScene(attended.result.state);
    // Variant placed on 365-day cooldown
    expect(state.sceneCooldownUntilDay[sel]).toBeGreaterThanOrEqual(moonDay + 365);

    // Dream variants: parent completed + predicate active -> triggers at most 1 variant, 7d cooldown
    const dreamState: GameState = {
      ...state,
      virtualMinute: toAbsoluteMinute(16, 1320),
      lastDreamNightDay: 0,
      dreamLastShownDay: {},
      annotation: { ...state.annotation, activeTaskId: 'd05.annotation', submitted: false, workMinutesDone: 0, baseWorkMinutes: 420 },
      completedScenes: {
        ...state.completedScenes,
        'special.dream_annotation': { count: 1, firstDay: 2, lastDay: 2 },
        'special.dream_robot': { count: 1, firstDay: 2, lastDay: 2 },
        'special.dream_qvb': { count: 1, firstDay: 2, lastDay: 2 },
        'special.dream_648': { count: 1, firstDay: 2, lastDay: 2 },
        'dream.skill_issue': { count: 1, firstDay: 2, lastDay: 2 },
        'dream.what_if': { count: 1, firstDay: 2, lastDay: 2 }
      }
    };
    const sleep1 = sleepUntilMorningAction(dreamState, meta);
    expect(sleep1.result.triggeredSceneId).toMatch(/^exp3\.(special\.dream_|dream\.)/);

    // NG+: gated off in normal timeline, enabled only after special.ngplus completed in NG+ timeline, max 1/day
    const normalState = createNewGameState({ startWithIntroScene: false });
    expect(selectNgPlusScene(normalState, { contextMode: 'boys_group' })).toBeNull();

    const metaUnlocked = { ...meta, ngPlusUnlocked: true, unlockedEndings: ['qvb.ending.friendship'] };
    const ngRes = createNgPlusFromState(normalState, metaUnlocked);
    expect(ngRes.result.ok).toBe(true);
    let ngState = completeActiveScene(ngRes.result.state);
    ngState = {
      ...ngState,
      completedScenes: {
        ...ngState.completedScenes,
        'qvb.route.01': { count: 1, firstDay: 1, lastDay: 1 }
      }
    };
    const ngGroup = startNgPlusSceneAction(ngState, metaUnlocked, { contextMode: 'boys_group' });
    expect(ngGroup.result.ok).toBe(true);
    expect(ngGroup.result.triggeredSceneId).toMatch(/^exp3\.ngplus\.boys\./);
    ngState = completeActiveScene(ngGroup.result.state);
    // Max 1 NG+ pool scene per day enforced
    expect(selectNgPlusScene(ngState, { characterId: 'qvb', contextMode: 'in_person' })).toBeNull();
  });

  it('preserves mid-scene narrative state cleanly across save export & import without duplicate commit', () => {
    let state = createNewGameState({ startWithIntroScene: false });
    const started = startScene(state, 'exp3.mixed.001', { sourceTrigger: 'test_midscene' });
    expect(started.started).toBe(true);
    state = advanceActiveScene(started.state).state;

    const json = exportSaveJson(state);
    const imported = importSaveJson(json);
    expect(imported.ok).toBe(true);
    expect(imported.state!.activeScene?.sceneId).toBe('exp3.mixed.001');
    expect(imported.state!.activeScene?.nodeId).toBe(state.activeScene?.nodeId);

    const finished = completeActiveScene(imported.state!);
    expect(finished.completedScenes['exp3.mixed.001']?.count).toBe(1);
    expect(SCENES_BY_ID['exp3.mixed.001']).toBeDefined();
  });

  it('verifies NPC schedule co-presence reaches all 35 mixed campus scenes over a normal weekly cycle', () => {
    const baseState = createNewGameState({ startWithIntroScene: false });
    const completedPrereqs: Record<string, { count: number; firstDay: number; lastDay: number }> = {
      'common.01': { count: 1, firstDay: 1, lastDay: 1 },
      'common.02': { count: 1, firstDay: 1, lastDay: 1 },
      'common.03': { count: 1, firstDay: 1, lastDay: 1 },
      'common.11': { count: 1, firstDay: 1, lastDay: 1 },
      'qvb.route.01': { count: 1, firstDay: 1, lastDay: 1 },
      'big_c.route.01': { count: 1, firstDay: 1, lastDay: 1 },
      'big_a.route.01': { count: 1, firstDay: 1, lastDay: 1 },
      'gia.route.01': { count: 1, firstDay: 1, lastDay: 1 },
      'jj.route.01': { count: 1, firstDay: 1, lastDay: 1 },
      'big_j.route.01': { count: 1, firstDay: 1, lastDay: 1 },
      'melody.route.01': { count: 1, firstDay: 1, lastDay: 1 }
    };

    // Sample authentic time/location slices across Day 1..6 (school gate, corridor, classroom, cafeteria, library, vex scrimmage)
    const sampleWindows: Array<{ day: number; minute: number; mapId: string }> = [
      { day: 1, minute: 440, mapId: 'school_gate' },
      { day: 1, minute: 460, mapId: 'corridor' },
      { day: 1, minute: 510, mapId: 'classroom' },
      { day: 1, minute: 725, mapId: 'cafeteria' },
      { day: 1, minute: 990, mapId: 'school_library' },
      { day: 6, minute: 540, mapId: 'vex_venue' }
    ];

    const coPresentMixed = ALL_SCENES.filter((s) => {
      const m = EXPANSION_SCENE_META[s.id];
      return m?.pool === 'campus' && m.availability === 'co_present';
    });

    const reachableIds = new Set<string>();
    for (const w of sampleWindows) {
      const s: GameState = {
        ...baseState,
        virtualMinute: toAbsoluteMinute(w.day, w.minute),
        currentMapId: w.mapId,
        completedScenes: completedPrereqs
      };
      const schedules = getNpcSchedules(s);
      expect(schedules.length).toBeGreaterThan(10);
      for (const sc of getAvailableCoPresentCampusScenes(s)) {
        reachableIds.add(sc.id);
      }
    }

    expect(reachableIds.size).toBe(coPresentMixed.length);
  });

  it('runs a representative multi-day school, weekend, and Japan gameplay simulation respecting daily caps', () => {
    const meta = createDefaultAccountMeta();
    let state = createNewGameState({ startWithIntroScene: false });
    state = {
      ...state,
      completedScenes: {
        ...state.completedScenes,
        'common.01': { count: 1, firstDay: 1, lastDay: 1 },
        'common.02': { count: 1, firstDay: 1, lastDay: 1 },
        'common.03': { count: 1, firstDay: 1, lastDay: 1 },
        'common.08': { count: 1, firstDay: 1, lastDay: 1 },
        'common.11': { count: 1, firstDay: 1, lastDay: 1 },
        'boys.normal.01': { count: 1, firstDay: 1, lastDay: 1 },
        'boys.normal.02': { count: 1, firstDay: 1, lastDay: 1 },
        'qvb.route.01': { count: 1, firstDay: 1, lastDay: 1 },
        'big_c.route.01': { count: 1, firstDay: 1, lastDay: 1 },
        'big_a.route.01': { count: 1, firstDay: 1, lastDay: 1 },
        'big_j.route.01': { count: 1, firstDay: 1, lastDay: 1 },
        'melody.route.01': { count: 1, firstDay: 1, lastDay: 1 }
      }
    };

    // Day 2: Morning classroom -> optional arc + daily chat -> lunch cafeteria mixed event -> phone boys chat
    state = { ...state, virtualMinute: toAbsoluteMinute(2, 510), currentMapId: 'classroom' };
    const day2Arc = getAvailableOptionalArcChapters(state, 'qvb', 'in_person')[0];
    expect(day2Arc).toBeDefined();
    state = completeActiveScene(
      startOptionalArcChapterAction(state, meta, day2Arc.nextScene.id, { contextMode: 'in_person' }).result.state
    );
    state = completeActiveScene(talkToNpcAction(state, meta, 'qvb', 'stage_chat', 'in_person').result.state);
    // Main route remains completely unblocked after expansion scenes
    expect(getNextEligibleRouteChapter({...state,virtualMinute:toAbsoluteMinute(2,1320)}, 'qvb', evaluateConditions).scene?.id).toBe('qvb.route.02');

    state = { ...state, virtualMinute: toAbsoluteMinute(2, 725), currentMapId: 'cafeteria' };
    const day2Mixed = getAvailableCoPresentCampusScenes(state);
    expect(day2Mixed.length).toBeGreaterThan(0);
    state = completeActiveScene(startMixedCampusSceneAction(state, meta, day2Mixed[0].id).result.state);
    state = completeActiveScene(startDynamicBoysGroupChatAction(state, meta).result.state);
    state = completeActiveScene(startOptInRemoteGroupChatAction(state, meta).result.state);

    // Day 6 Weekend afternoon: visit arcade -> Big C's arcade single_visit arc becomes reachable naturally
    state = {
      ...state,
      virtualMinute: toAbsoluteMinute(6, 900),
      currentMapId: 'arcade',
      completedScenes: { ...state.completedScenes, 'big_c.route.06': { count: 1, firstDay: 5, lastDay: 5 } }
    };
    const weekendArcs = getAvailableOptionalArcChapters(state, 'big_c', 'in_person');
    expect(weekendArcs.some((a) => a.arc.pace === 'single_visit')).toBe(true);

    // Japan trip approval + depart: physically in Japan -> phone & riverside reachable
    state.virtualMinute = toAbsoluteMinute(26, 990);
    const jpApprove = planOrDepartJapanAction(state, meta, 'approve_plan');
    state = completeActiveScene(jpApprove.result.state);
    const jpDepart = planOrDepartJapanAction(state, meta, 'depart');
    state = jpDepart.result.state;
    expect(state.inJapan).toBe(true);
    const bigJPhoneArc = getAvailableOptionalArcChapters(state, 'big_j', 'phone');
    expect(bigJPhoneArc.length).toBeGreaterThan(0);
  });
});
