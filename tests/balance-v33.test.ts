import { describe, expect, it } from 'vitest';
import {
  buildAutopilot72hPlan,
  bookOutingOrDateAction,
  commitRizzResult,
  commitVexMatchAction,
  computeDiminishedRizzGain,
  computeDiminishedSkillGain,
  computeNextAutopilotStep,
  configureAutopilotAction,
  createDefaultAccountMeta,
  createNewGameState,
  createNgPlusFromState,
  executeBookingAction,
  getAvailableOutingsForCharacter,
  getEventsForDay,
  getJapanTravelAffordability,
  getVirtualDateParts,
  migrateGameState,
  munAction,
  planOrDepartJapanAction,
  restNapAction,
  secretStudyAction,
  SESSION_180M_SCRIMMAGE,
  SESSION_540M_TOURNAMENT,
  simulateLongSessionEnergy,
  sleepUntilMorningAction,
  startScene,
  stepAutopilotAction,
  toAbsoluteMinute
} from '@hsiabo/game-core';
import { runEngineSimulation } from '../scripts/run-balance-sim';

describe('v3.3 Long-Duration Session Energy', () => {
  it('evaluates 540m and 180m session energy with recovery breaks and applies multiplier only to negative costs', () => {
    const easy540 = simulateLongSessionEnergy(100, 'easy', SESSION_540M_TOURNAMENT);
    const norm540 = simulateLongSessionEnergy(100, 'normal', SESSION_540M_TOURNAMENT);
    const hard540 = simulateLongSessionEnergy(100, 'hard', SESSION_540M_TOURNAMENT);

    expect(easy540.totalMinutes).toBe(540);
    expect(norm540.totalMinutes).toBe(540);
    expect(hard540.totalMinutes).toBe(540);
    expect(easy540.feasible).toBe(true);
    expect(norm540.feasible).toBe(true);
    expect(hard540.feasible).toBe(true);
    expect(hard540.minEnergy).toBeGreaterThanOrEqual(40);
    expect(hard540.finalEnergy).toBe(40);
    // Recovery breaks stay +15 each (+30 total) regardless of difficulty
    expect(easy540.totalBreakRecovery).toBe(30);
    expect(hard540.totalBreakRecovery).toBe(30);
    expect(hard540.totalWorkCost).toBeGreaterThan(norm540.totalWorkCost);

    const hard180 = simulateLongSessionEnergy(100, 'hard', SESSION_180M_SCRIMMAGE);
    expect(hard180.totalMinutes).toBe(180);
    expect(hard180.feasible).toBe(true);
    expect(hard180.totalBreakRecovery).toBe(12);
  });

  it('executes 540m VEX Regional and MUN Day 1-2 cleanly on Hard without impossible energy lock or double charge', () => {
    const meta = createDefaultAccountMeta();
    const sVex = createNewGameState({ difficulty: 'hard', startWithIntroScene: false });
    sVex.virtualMinute = toAbsoluteMinute(13, 480); // Day 13 08:00 d13.regional
    sVex.player.energy = 100;

    const vexRes = commitVexMatchAction(sVex, meta, {
      score: 54,
      opponentScore: 30,
      simulated: true,
      calendarEventId: 'd13.regional'
    });
    expect(vexRes.result.ok).toBe(true);
    expect(vexRes.result.state.virtualMinute).toBe(toAbsoluteMinute(13, 1020)); // Exact 540m end (17:00)
    expect(vexRes.result.state.player.energy).toBe(40);
    // Second call rejected (no double charge)
    const vexDup = commitVexMatchAction(vexRes.result.state, vexRes.meta, {
      score: 54,
      opponentScore: 30,
      simulated: true,
      calendarEventId: 'd13.regional'
    });
    expect(vexDup.result.ok).toBe(false);

    // MUN Day 1 & Day 2 on Hard
    const sMun = createNewGameState({ difficulty: 'hard', startWithIntroScene: false });
    sMun.virtualMinute = toAbsoluteMinute(20, 480);
    sMun.munState.registered = true;
    sMun.flags['jj.mun_accepted'] = true;
    sMun.player.energy = 100;

    const d1 = munAction(sMun, meta, 'attend_day1');
    expect(d1.result.ok).toBe(true);
    expect(d1.result.state.virtualMinute).toBe(toAbsoluteMinute(20, 1020));
    expect(d1.result.state.player.energy).toBe(40);
    const d1Dup = munAction(d1.result.state, d1.meta, 'attend_day1');
    expect(d1Dup.result.ok).toBe(false);
  });
});

describe('v3.3 Autopilot 2.0 (72h Rolling Planner & Safety Guardrails)', () => {
  it('detects Day 19-22 MUN busy weekend, pre-stages Annotation, warns when free time impossible, and avoids false quiet evening warning', () => {
    const meta = createDefaultAccountMeta();
    const s19 = createNewGameState({ difficulty: 'hard', startWithIntroScene: false });
    s19.virtualMinute = toAbsoluteMinute(19, 960); // Day 19 Friday 16:00
    s19.munState.registered = true;
    s19.flags['jj.mun_accepted'] = true;
    s19.annotation.activeTaskId = 'd19.annotation';
    s19.annotation.dueDay = 22;
    s19.annotation.dueMinute = 480;
    s19.annotation.workMinutesDone = 0;

    const plan19 = buildAutopilot72hPlan(s19);
    expect(plan19.horizonHours).toBe(72);
    expect(plan19.busyWeekendAhead).toBe(true);
    expect(plan19.warnings.some((w) => w.includes('大型活動') || w.includes('預留'))).toBe(true);

    const step19 = computeNextAutopilotStep(s19);
    expect(step19.canRun).toBe(true);
    expect(step19.stepType).toBe('annotation');

    // Overloaded reserveFreeMinutes on Thursday (7 classes + VEX lab leaves 285m gap < 360m) triggers explicit impossible-schedule warning
    const sThu = createNewGameState({ startWithIntroScene: false });
    sThu.virtualMinute = toAbsoluteMinute(4, 420); // Day 4 Thursday 07:00
    const cfgRes = configureAutopilotAction(sThu, meta, {
      reserveFreeMinutes: 360,
      freeTimeMode: 'continuous'
    });
    const overPlan = buildAutopilot72hPlan(cfgRes.result.state);
    expect(overPlan.freeTimeFeasible).toBe(false);
    expect(overPlan.warnings.some((w) => w.includes('無法維持今日'))).toBe(true);

    // Quiet late evening with no remaining work/events emits NO false-positive free-time warning
    const sQuietEve = createNewGameState({ startWithIntroScene: false });
    sQuietEve.virtualMinute = toAbsoluteMinute(2, 1290); // 21:30 after classes finished
    for (const ev of getEventsForDay(sQuietEve, 2)) {
      if (ev.kind === 'class') sQuietEve.calendar.attendedEventIds.push(ev.id);
    }
    const quietPlan = buildAutopilot72hPlan(sQuietEve);
    expect(quietPlan.freeTimeFeasible).toBe(true);
    expect(quietPlan.warnings).toHaveLength(0);
  });

  it('pauses on active VN scene, invitations, and confirmed bookings while supporting priority config', () => {
    const meta = createDefaultAccountMeta();
    const sScene = createNewGameState({ startWithIntroScene: true });
    expect(computeNextAutopilotStep(sScene).canRun).toBe(false);

    // Pause near confirmed booking (does not auto-attend outings or spend money)
    const sBook = createNewGameState({ startWithIntroScene: false });
    sBook.virtualMinute = toAbsoluteMinute(3, 1005); // 16:45, booking at 17:00
    sBook.bookings.push({
      id: 'bk_test_1',
      character: 'qvb',
      type: 'outing',
      location: 'library',
      sceneId: 'qvb.outing.library.01',
      scheduledDay: 3,
      scheduledMinute: 1020,
      durationMinutes: 60,
      costTwd: 0,
      rizzThreshold: 15,
      confirmed: true,
      rescheduleCount: 0
    });
    const bookPlan = computeNextAutopilotStep(sBook);
    expect(bookPlan.canRun).toBe(false);
    expect(bookPlan.pauseReason).toContain('QVB · library');

    // Priority switching: 'gaming' chooses hsr_daily after school when free
    let sGame = createNewGameState({ startWithIntroScene: false });
    sGame.virtualMinute = toAbsoluteMinute(2, 980); // 16:20 Tuesday after classes
    for (const ev of getEventsForDay(sGame, 2)) {
      if (ev.kind === 'class') sGame.calendar.attendedEventIds.push(ev.id);
    }
    sGame = configureAutopilotAction(sGame, meta, { priority: 'gaming' }).result.state;
    const gameStep = computeNextAutopilotStep(sGame);
    expect(gameStep.canRun).toBe(true);
    expect(gameStep.stepType).toBe('hsr_daily');

    const stepped = stepAutopilotAction(sGame, meta);
    expect(stepped.result.ok).toBe(true);
    expect(stepped.result.state.player.hsrDailyDoneDay).toBe(2);
  });
});

describe('v3.3 Progression Balance, Outings & Long-Term Calendar/Economy', () => {
  it('allows ordinary friendship outings with 0 Rizz when friendship trust is built, while keeping diminishing skill & Rizz curves', () => {
    const meta = createDefaultAccountMeta();
    const s = createNewGameState({ startWithIntroScene: false });
    s.player.rizz = 0; // Zero Rizz (never touched Rizz minigame)

    // QVB has initial trust = 15, familiarity = 15 -> ordinary free outings (library/park) are unlocked!
    const outingsZeroRizz = getAvailableOutingsForCharacter(s, 'qvb');
    const libraryOuting = outingsZeroRizz.find((o) => o.sceneId === 'qvb.outing.library.01');
    const parkOuting = outingsZeroRizz.find((o) => o.sceneId === 'qvb.outing.park.01');
    expect(libraryOuting?.eligible).toBe(true);
    expect(parkOuting?.eligible).toBe(true);

    // Casual paid outing (cafe, cost 450, rizzThreshold 40) unlocks via friends + trust >= 25 + route.01 even at Rizz 0
    s.relationships.qvb.familiarity = 25;
    s.relationships.qvb.trust = 25;
    s.relationships.qvb.rawStage = 'friend';
    s.completedScenes['qvb.route.01'] = { count: 1, firstDay: 1, lastDay: 1 };
    const cafeUnlocked = getAvailableOutingsForCharacter(s, 'qvb').find((o) => o.sceneId === 'qvb.outing.cafe.01');
    expect(cafeUnlocked?.eligible).toBe(true);

    const booked = bookOutingOrDateAction(s, meta, {
      character: 'qvb',
      sceneId: 'qvb.outing.library.01',
      day: 2,
      minuteOfDay: 1020
    });
    expect(booked.result.ok).toBe(true);
    const bkId = booked.result.state.bookings[0].id;
    const executed = executeBookingAction(
      { ...booked.result.state, virtualMinute: toAbsoluteMinute(2, 1020) },
      booked.meta,
      bkId
    );
    expect(executed.result.ok).toBe(true);
    expect(executed.result.state.player.rizz).toBeGreaterThan(0); // Organic confidence gain

    // Skill & Rizz diminishing returns check
    expect(computeDiminishedSkillGain(92, 2, 1)).toBe(0);
    expect(computeDiminishedSkillGain(92, 2, 8)).toBe(1);
    expect(computeDiminishedRizzGain(120, 10)).toBe(4);
    expect(commitRizzResult(s, meta, { classEventId: 'd02.period1', targetCharacter: 'qvb', score: 100, misses: 0 }).result.ok).toBe(true);
    // High-skill secret study doesn't cap at 100 immediately
    const stStudy = secretStudyAction({ ...s, player: { ...s.player, skills: { ...s.player.skills, stem: 85 } } }, meta, 60);
    expect(stStudy.result.state.player.skills.stem).toBeLessThanOrEqual(86);

    // Zero-energy + zero-cash + restricted-card recovery never soft-locks
    const sBroke = {
      ...s,
      player: { ...s.player, energy: 0, cashTwd: 0, cardRestricted: true }
    };
    const rRest = restNapAction(sBroke, meta);
    expect(rRest.result.ok).toBe(true);
    expect(rRest.result.state.player.energy).toBe(15);
    const rSleep = sleepUntilMorningAction(sBroke, meta);
    expect(rSleep.result.ok).toBe(true);
    expect(rSleep.result.state.player.energy).toBeGreaterThan(0);
  });

  it('prevents pre-vacation orphan Annotations (Day 124/292), supports Japan self-fund, Day 365+ rollover, NG+, and v3.2 save migration', () => {
    const meta = createDefaultAccountMeta();
    const s = createNewGameState({ startWithIntroScene: false });

    // Day 124 (Friday before Week 19 Term 1 Vacation) & Day 292 (Friday before Week 43 Term 2 Vacation)
    expect(getVirtualDateParts(toAbsoluteMinute(124 + 3, 480)).isSchoolVacation).toBe(true);
    expect(getEventsForDay(s, 124).some((e) => e.kind === 'task_issued')).toBe(false);
    expect(getVirtualDateParts(toAbsoluteMinute(292 + 3, 480)).isSchoolVacation).toBe(true);
    expect(getEventsForDay(s, 292).some((e) => e.kind === 'task_issued')).toBe(false);

    // Normal term Friday (Day 33) DOES issue Annotation
    expect(getVirtualDateParts(toAbsoluteMinute(33, 480)).weekdayIndex).toBe(5);
    expect(getEventsForDay(s, 33).some((e) => e.kind === 'task_issued')).toBe(true);

    // Day 365+ rollover & NG+
    const y2 = getVirtualDateParts(toAbsoluteMinute(400, 480));
    expect(y2.academicYear).toBe(2);
    expect(y2.cycleWeek).toBeGreaterThanOrEqual(1);
    const ng = createNgPlusFromState(s, { ...meta, ngPlusUnlocked: true });
    expect(ng.result.ok).toBe(true);
    expect(ng.result.state.isNgPlus).toBe(true);

    // Japan self-funded vs family-sponsored affordability
    const jLow = getJapanTravelAffordability(s);
    expect(jLow.familySponsoredEligible).toBe(true);
    expect(jLow.selfFundedAffordable).toBe(false);
    expect(planOrDepartJapanAction(s, meta, 'self_fund').result.ok).toBe(false);

    const sRich = { ...s, virtualMinute: toAbsoluteMinute(23, 1200), player: { ...s.player, cashTwd: 22500 } };
    const jRich = getJapanTravelAffordability(sRich);
    expect(jRich.selfFundedAffordable).toBe(true);
    const selfRes = planOrDepartJapanAction(sRich, meta, 'self_fund');
    expect(selfRes.result.ok).toBe(true);
    expect(selfRes.result.state.japanPlanApproved).toBe(true);
    expect(selfRes.result.state.player.cashTwd).toBe(2500);

    // Migrate legacy v3.2 save missing v3.3 autopilot fields (priority, freeTimeMode, warnings)
    const legacy = JSON.parse(JSON.stringify(startScene(createNewGameState({ startWithIntroScene: false }), 'common.01').state));
    delete legacy.autopilot.priority;
    delete legacy.autopilot.freeTimeMode;
    delete legacy.autopilot.warnings;
    const mig = migrateGameState(legacy);
    expect(mig.ok).toBe(true);
    expect(mig.state?.autopilot.priority).toBe('balanced');
    expect(mig.state?.autopilot.reserveFreeMinutes).toBe(120);
    expect(mig.state?.autopilot.freeTimeMode).toBe('continuous');
    expect(mig.state?.autopilot.warnings).toEqual([]);
  });

  it('produces deterministic 30-day real engine simulations with zero impossible blocks or invariant errors', () => {
    const a1 = runEngineSimulation('autopilot', 'hard', 30, 20270301);
    const a2 = runEngineSimulation('autopilot', 'hard', 30, 20270301);
    expect(a1).toEqual(a2);
    expect(a1.impossibleLongEventBlocks).toBe(0);
    expect(a1.invariantErrors).toEqual([]);
    expect(a1.annotationOnTime).toBeGreaterThanOrEqual(4);
    expect(a1.daysUnder120mContinuousFree).toBeLessThanOrEqual(3);

    const bal = runEngineSimulation('balanced', 'hard', 30, 20270301);
    expect(bal.impossibleLongEventBlocks).toBe(0);
    expect(bal.invariantErrors).toEqual([]);
  });
});
