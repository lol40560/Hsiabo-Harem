import { describe, expect, it } from 'vitest';
import { SCENES_BY_ID } from '@hsiabo/content';
import {
  advanceActiveScene,
  advanceClockWithBoundaries,
  attendClassAction,
  commitVexMatchAction,
  createDefaultAccountMeta,
  createNewGameState,
  evaluateDeviceAccess,
  getDayIndex,
  getEventsForDay,
  markMessageThreadRead,
  migrateGameState,
  munAction,
  selectActiveSceneChoice,
  sleepUntilMorningAction,
  startScene,
  submitAnnotationAction,
  toAbsoluteMinute,
  vexPrepAction,
  workAnnotationAction
} from '@hsiabo/game-core';

describe('Sakura III Phase A — Stabilization & Device Policy Regression', () => {
  it('B2: sleepUntilMorningAction is idempotent in same sleep window and populates daySummary', () => {
    const s0 = createNewGameState({ startWithIntroScene: false });
    const meta = createDefaultAccountMeta();
    const evening = { ...s0, virtualMinute: toAbsoluteMinute(1, 22 * 60 + 30) };

    const first = sleepUntilMorningAction(evening, meta);
    expect(first.result.ok).toBe(true);
    expect(first.result.state.virtualMinute).toBe(toAbsoluteMinute(2, 7 * 60));
    expect(first.result.state.daySummary.day).toBe(2);
    expect(Array.isArray(first.result.state.daySummary.notes)).toBe(true);

    // Repeating sleep inside pre-wake boundary with same sleepKey must reject duplicate trigger
    const sleepKey = `sleep:1:${22 * 60 + 30}->${toAbsoluteMinute(2, 7 * 60)}`;
    expect(first.result.state.completedActionIds).toContain(sleepKey);
    const replaySameWindow = sleepUntilMorningAction(
      { ...first.result.state, virtualMinute: toAbsoluteMinute(1, 22 * 60 + 30) },
      first.meta
    );
    expect(replaySameWindow.result.ok).toBe(false);
    expect(replaySameWindow.result.state.virtualMinute).toBe(toAbsoluteMinute(1, 22 * 60 + 30));
  });

  it('B3: attendClassAction blocks premature, missed, ended, or duplicate attendance and advances to exact event end', () => {
    const s0 = createNewGameState({ startWithIntroScene: false });
    const meta = createDefaultAccountMeta();
    const d1Events = getEventsForDay(s0, 1);
    const firstClass = d1Events.find((e) => e.kind === 'class');
    expect(firstClass).toBeDefined();
    if (!firstClass) return;

    // Premature (>15m early)
    const tooEarly = { ...s0, currentMapId: 'classroom', virtualMinute: firstClass.absStartMinute - 30 };
    const earlyRes = attendClassAction(tooEarly, meta, firstClass);
    expect(earlyRes.result.ok).toBe(false);
    expect(earlyRes.result.state.calendar.attendedEventIds).not.toContain(firstClass.id);
    expect(earlyRes.result.message).toContain('尚未開始');

    // Ready window (10m early) -> attends and finishes at >= absEndMinute
    const ready = { ...s0, currentMapId: 'classroom', virtualMinute: firstClass.absStartMinute - 10 };
    const attendRes = attendClassAction(ready, meta, firstClass);
    expect(attendRes.result.ok).toBe(true);
    expect(attendRes.result.state.calendar.attendedEventIds).toContain(firstClass.id);
    expect(attendRes.result.state.virtualMinute).toBeGreaterThanOrEqual(firstClass.absEndMinute);

    // Duplicate attendance rejected
    const dupRes = attendClassAction(attendRes.result.state, attendRes.meta, firstClass);
    expect(dupRes.result.ok).toBe(false);
    expect(dupRes.result.state.virtualMinute).toBe(attendRes.result.state.virtualMinute);
    expect(dupRes.result.message).toContain('已經上過');

    // Ended class rejected
    const late = { ...s0, currentMapId: 'classroom', virtualMinute: firstClass.absEndMinute + 15 };
    const lateRes = attendClassAction(late, meta, firstClass);
    expect(lateRes.result.ok).toBe(false);
    expect(lateRes.result.state.calendar.attendedEventIds).not.toContain(firstClass.id);
  });

  it('B4: submitAnnotationAction marks annotation_due settled so clock advance never counts it missed', () => {
    const s0 = createNewGameState({ startWithIntroScene: false });
    const meta = createDefaultAccountMeta();
    const worked = workAnnotationAction(s0, meta, 60, 0, true);
    const readyToSubmit = {
      ...worked.result.state,
      annotation: { ...worked.result.state.annotation, workMinutesDone: 240, dueDay: 1 }
    };
    const subRes = submitAnnotationAction(readyToSubmit, worked.meta);
    expect(subRes.result.ok).toBe(true);
    expect(subRes.result.state.annotation.submitted).toBe(true);

    // Advance past Day 1 08:00 deadline -> settled annotation_due must not be marked missed
    const afterBoundary = advanceClockWithBoundaries(
      { ...subRes.result.state, virtualMinute: toAbsoluteMinute(1, 7 * 60) },
      toAbsoluteMinute(1, 9 * 60)
    );
    const missedAnn = afterBoundary.state.calendar.missedEventIds.filter((id) =>
      id.includes('annotation_due')
    );
    expect(missedAnn).toHaveLength(0);
  });

  it('B5: MUN dialogue acceptance and MUN actions sync calendar registration, prep, paper, and speech events', () => {
    let s = createNewGameState({ startWithIntroScene: false });
    const meta = createDefaultAccountMeta();
    s = {
      ...s,
      virtualMinute: toAbsoluteMinute(7, 21 * 60 + 30),
      completedScenes: { ...s.completedScenes, 'jj.route.01': { count: 1, firstDay: 3, lastDay: 3 } }
    };
    s = startScene(s, 'jj.route.02', { sourceTrigger: 'test' }).state;

    // Walk until choice node n008 in jj.route.02 where choice 0 sets jj.mun_accepted
    for (let i = 0; i < 40 && s.activeScene; i++) {
      const sc = SCENES_BY_ID[s.activeScene.sceneId];
      const curNode = sc?.nodes.find((n) => n.id === s.activeScene?.nodeId);
      if (curNode?.type === 'choice') {
        s = selectActiveSceneChoice(s, 0).state;
        break;
      }
      s = advanceActiveScene(s).state;
    }
    for (let i = 0; i < 30 && s.activeScene; i++) {
      s = advanceActiveScene(s).state;
    }

    expect(s.munState.registered).toBe(true);
    expect(s.calendar.attendedEventIds).toContain('d08.mun_register');

    const resPaper = munAction(s, meta, 'write_paper');
    expect(resPaper.result.state.munState.paperProgress).toBeGreaterThan(0);
    const completePaper = munAction(
      {
        ...resPaper.result.state,
        munState: { ...resPaper.result.state.munState, paperProgress: 90 }
      },
      resPaper.meta,
      'write_paper'
    );
    expect(completePaper.result.state.munState.paperSubmitted).toBe(true);
    expect(completePaper.result.state.calendar.attendedEventIds).toContain('d15.mun_paper');
  });

  it('B6: VEX Thursday prep prevents simultaneous attended+missed and Day 6 common.11 does not block scrimmage', () => {
    const s0 = createNewGameState({ startWithIntroScene: false });
    const meta = createDefaultAccountMeta();
    const d4 = {
      ...s0,
      virtualMinute: toAbsoluteMinute(4, 16 * 60 + 40),
      currentMapId: 'vex_lab'
    };
    const prepRes = vexPrepAction(d4, meta, 'autonomous');
    expect(prepRes.result.state.calendar.attendedEventIds).toContain('d04.vex');
    expect(prepRes.result.state.calendar.missedEventIds).not.toContain('d04.vex');

    const d6 = {
      ...prepRes.result.state,
      virtualMinute: toAbsoluteMinute(6, 9 * 60),
      currentMapId: 'vex_venue',
      completedScenes: {
        ...prepRes.result.state.completedScenes,
        'common.11': { count: 1, firstDay: 6, lastDay: 6 }
      }
    };
    const matchRes = commitVexMatchAction(d6, prepRes.meta, {
      score: 18,
      opponentScore: 12,
      simulated: true,
      calendarEventId: 'd06.vex_scrimmage'
    });
    expect(matchRes.result.state.vexPrep.matchesWon).toBeGreaterThanOrEqual(1);
    expect(matchRes.result.state.calendar.attendedEventIds).toContain('d06.vex_scrimmage');
    expect(
      matchRes.result.state.completedActionIds.some((id) => id.includes('vex_match:d06.vex_scrimmage'))
    ).toBe(true);
  });

  it('B11: markMessageThreadRead clears unreadCount and stores lastReadMinute cleanly across shared threads', () => {
    const s0 = createNewGameState({ startWithIntroScene: false });
    const meta = createDefaultAccountMeta();
    const unreadBefore = s0.messages.threads.dm_melody.unreadCount;
    expect(unreadBefore).toBeGreaterThan(0);

    const readRes = markMessageThreadRead(s0, meta, 'dm_melody');
    expect(readRes.result.ok).toBe(true);
    expect(readRes.result.state.messages.threads.dm_melody.unreadCount).toBe(0);
    expect(readRes.result.state.messages.threads.dm_melody.lastReadMinute).toBe(s0.virtualMinute);
  });

  it('Device access policy handles home, school, vex, explicit unresolved mun, off_campus, and japan contexts', () => {
    const base = createNewGameState({ startWithIntroScene: false });

    const home = evaluateDeviceAccess({ ...base, currentMapId: 'bedroom' });
    expect(home.context).toBe('home');
    expect(home.phone.allowed).toBe(true);
    expect(home.computer.allowed).toBe(true);
    expect(home.computer.mode).toBe('home_desktop');

    const schoolFree = evaluateDeviceAccess({
      ...base,
      currentMapId: 'classroom',
      virtualMinute: toAbsoluteMinute(1, 12 * 60 + 25)
    });
    expect(schoolFree.context).toBe('school');
    expect(schoolFree.phone.allowed).toBe(false);
    expect(schoolFree.phone.policyStatus).toBe('restricted_school');
    expect(schoolFree.computer.allowed).toBe(true);
    expect(schoolFree.computer.mode).toBe('school_laptop');
    expect(schoolFree.computer.classInSession).toBe(false);

    const schoolInClass = evaluateDeviceAccess({
      ...base,
      currentMapId: 'classroom',
      virtualMinute: toAbsoluteMinute(1, 8 * 60 + 20)
    });
    expect(schoolInClass.computer.classInSession).toBe(true);

    const vex = evaluateDeviceAccess({ ...base, currentMapId: 'vex_lab' });
    expect(vex.context).toBe('vex');
    expect(vex.phone.allowed).toBe(true);
    expect(vex.computer.allowed).toBe(true);
    expect(vex.computer.mode).toBe('school_laptop');

    const mun = evaluateDeviceAccess({ ...base, currentMapId: 'mun_venue' });
    expect(mun.context).toBe('mun');
    expect(mun.phone.policyStatus).toBe('unresolved_canonical');
    expect(mun.computer.policyStatus).toBe('unresolved_canonical');

    const offCampus = evaluateDeviceAccess({ ...base, currentMapId: 'cafe' });
    expect(offCampus.context).toBe('off_campus');
    expect(offCampus.phone.allowed).toBe(true);
    expect(offCampus.computer.allowed).toBe(false);

    const japan = evaluateDeviceAccess({ ...base, currentMapId: 'japan_station', inJapan: true });
    expect(japan.context).toBe('japan');
    expect(japan.phone.allowed).toBe(true);
    expect(japan.computer.allowed).toBe(false);
  });

  it('Calendar browsing never mutates state/clock and legacy saves migrate cleanly into Phase A', () => {
    const s0 = createNewGameState({ startWithIntroScene: false });
    const startMin = s0.virtualMinute;
    for (let d = 1; d <= 30; d++) {
      const evs = getEventsForDay(s0, d);
      expect(Array.isArray(evs)).toBe(true);
    }
    expect(s0.virtualMinute).toBe(startMin);

    const legacyMinimal = {
      schemaVersion: 0,
      contentVersion: '2.0.0',
      timelineId: 'legacy_tl',
      name: 'Legacy Test',
      virtualMinute: 1860,
      rngSeed: 42,
      difficulty: 'normal',
      currentMapId: 'bedroom',
      player: {
        energy: 80,
        cashTwd: 500,
        skills: { stem: 50, english: 50, social: 50, robotics: 50, speaking: 50, gaming: 50, discipline: 50 },
        grades: { average: 75, literature: 75, english: 75 }
      },
      relationships: {},
      flags: {},
      completedScenes: {}
    };
    const migrated = migrateGameState(legacyMinimal);
    expect(migrated.ok).toBe(true);
    expect(migrated.state?.messages.threads.dm_qvb).toBeDefined();
    expect(migrated.state?.daySummary).toBeDefined();
  });
});
