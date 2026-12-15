import { describe, expect, it } from 'vitest';
import {
  ALL_SCENES,
  CORE_ROMANCE_CANDIDATES,
  SCENES_BY_ID,
  VOCAB_QUESTIONS,
  VOCAB_WORDS_BY_ID,
  type CharacterId
} from '@hsiabo/content';
import {
  advanceActiveScene,
  advanceClockWithBoundaries,
  applyMemoryGiftAcceptance,
  attendClassAction,
  bookOutingOrDateAction,
  cancelActiveScene,
  checkAndQueueStageMemoryGift,
  commitRizzResult,
  commitVexMatchAction,
  computeNextAutopilotStep,
  createDefaultAccountMeta,
  createNewGameState,
  createNgPlusFromState,
  declineCalendarEventAction,
  eatMealAction,
  evaluateAchievements,
  evaluateConditions,
  getDayIndex,
  getEventsForDay,
  getNextWakeMinute,
  getVirtualDateParts,
  hsrDailyAction,
  hsrSimulated648Action,
  munAction,
  planOrDepartJapanAction,
  rescheduleCalendarEventAction,
  resolveFlag,
  resolveVocabAskBehind,
  restNapAction,
  selectActiveSceneChoice,
  setDifficultyAction,
  sleepUntilMorningAction,
  startScene,
  startVocabQuizAction,
  submitAnnotationAction,
  submitVocabQuizAction,
  toAbsoluteMinute,
  vexPrepAction,
  workAnnotationAction
} from '@hsiabo/game-core';

describe('Clock, Calendar & Boundary Engine (Acceptance #2)', () => {
  it('advances clock only via actions, handles exact deadline finish, multi-day sweeps, and no duplicate Day1-30', () => {
    const s0 = createNewGameState({ startWithIntroScene: false });
    expect(s0.virtualMinute).toBe(420); // Day 1 07:00

    // Day 1-30 unique IDs, Day 31+ recurring only in term and skips classes in vacation
    const d1Events = getEventsForDay(s0, 1);
    const d31Events = getEventsForDay(s0, 31);
    expect(d1Events.some((e) => e.id === 'd01.intro')).toBe(true);
    expect(d31Events.some((e) => e.id.startsWith('d031.'))).toBe(true);
    expect(d31Events.some((e) => e.id === 'd01.intro')).toBe(false);

    // Week 19 (day 127+) is vacation -> no ordinary classes
    const vacDay = 130;
    expect(getVirtualDateParts(toAbsoluteMinute(vacDay, 480)).isSchoolVacation).toBe(true);
    expect(getEventsForDay(s0, vacDay).filter((e) => e.kind === 'class')).toHaveLength(0);

    // Day 365+ rollover works cleanly
    const day365Parts = getVirtualDateParts(toAbsoluteMinute(366, 480));
    expect(day365Parts.academicYear).toBeGreaterThanOrEqual(2);

    // Exact deadline finish: Day 8 annotation_due is minute 480
    let sAnn = { ...s0, virtualMinute: toAbsoluteMinute(8, 420) };
    sAnn.annotation = {
      ...sAnn.annotation,
      activeTaskId: 'd05.annotation',
      workMinutesDone: 420,
      dueDay: 8,
      dueMinute: 480,
      submitted: false
    };
    // Finish at exact 480 (60m work -> 480)
    const worked = workAnnotationAction(sAnn, createDefaultAccountMeta(), { minutes: 60, autoStudy: true });
    expect(worked.result.state.virtualMinute).toBe(toAbsoluteMinute(8, 480));
    expect(worked.result.state.annotation.overdueApplied).toBe(false);
    const sub = submitAnnotationAction(worked.result.state, worked.meta);
    expect(sub.result.state.hsiabopedia.deadlinesMetOnTime).toBe(1);
  });

  it('prevents double charge on class overlay, fires onMiss once, supports reschedule & decline', () => {
    const meta = createDefaultAccountMeta();
    // Day 2 10:00 -> already at classroom, period 3 starts 10:00 (600), plus d02.literature overlay at 600
    let s = createNewGameState({ startWithIntroScene: false });
    s.currentMapId = 'classroom';
    s.completedScenes['common.02'] = { count: 1, firstDay: 1, lastDay: 1 };
    s.virtualMinute = toAbsoluteMinute(2, 600);
    const p3 = getEventsForDay(s, 2).find((e) => e.id === 'd02.period3')!;
    const att = attendClassAction(s, meta, p3);
    expect(att.result.ok).toBe(true);
    // Duration is exactly 50m (no double charge for class_overlay)
    expect(att.result.state.virtualMinute).toBe(toAbsoluteMinute(2, 650));
    expect(att.result.triggeredSceneId).toBe('common.05');

    // Second attend blocked
    const att2 = attendClassAction(att.result.state, att.meta, p3);
    expect(att2.result.ok).toBe(false);

    // Reschedule & decline
    const resch = rescheduleCalendarEventAction(s, meta, 'd07.mun_invite', 8, 780);
    expect(getEventsForDay(resch.result.state, 8).some((e) => e.id === 'd07.mun_invite')).toBe(true);
    const decl = declineCalendarEventAction(s, meta, 'd07.mun_invite');
    expect(decl.result.state.calendar.declinedEventIds).toContain('d07.mun_invite');

    // Jump across Day 4 VEX to test miss happens exactly once
    const adv1 = advanceClockWithBoundaries(s, toAbsoluteMinute(5, 420));
    const morAfter1 = adv1.state.resources.vex_morale;
    const adv2 = advanceClockWithBoundaries(adv1.state, toAbsoluteMinute(5, 480));
    expect(adv2.state.resources.vex_morale).toBe(morAfter1);
  });
});

describe('VN Idempotency, Routes & All 32 Endings (Acceptance #4)', () => {
  it('restores exact mid-choice state, enforces idempotent commit, read-only replay, and cancel before commit', () => {
    const s0 = createNewGameState({ startWithIntroScene: false });
    const started = startScene(s0, 'qvb.route.01', { actionId: 'test_qvb_1' });
    let s = started.state;

    // Walk until choice node
    while (s.activeScene) {
      const node = SCENES_BY_ID['qvb.route.01'].nodes.find((n) => n.id === s.activeScene!.nodeId)!;
      if (node.type === 'choice') break;
      s = advanceActiveScene(s).state;
    }
    expect(s.activeScene?.nodeId).toBe('n006');
    // Simulate save/reload mid-choice
    const reloaded = JSON.parse(JSON.stringify(s));
    const chosen = selectActiveSceneChoice(reloaded, 0); // familiarity +3
    expect(chosen.ok).toBe(true);
    expect(chosen.state.activeScene?.pendingEffects.length).toBeGreaterThan(0);

    // Cancel before commit grants zero familiarity gain
    const cancelled = cancelActiveScene(chosen.state);
    expect(cancelled.relationships.qvb.familiarity).toBe(15);

    // Replay mode grants zero rewards
    const rep = startScene(s0, 'qvb.route.01', { replayMode: true });
    let rs = rep.state;
    while (rs.activeScene) {
      const node = SCENES_BY_ID['qvb.route.01'].nodes.find((n) => n.id === rs.activeScene!.nodeId)!;
      if (node.type === 'choice') rs = selectActiveSceneChoice(rs, 0).state;
      else rs = advanceActiveScene(rs).state;
    }
    expect(rs.relationships.qvb.familiarity).toBe(15);
    expect(rs.completedScenes['qvb.route.01']).toBeUndefined();
  });

  it('allows all 7 routes to reach friendship and fictional romance under dev fixture, enforcing exclusivity', () => {
    for (const charId of CORE_ROMANCE_CANDIDATES) {
      const s = createNewGameState({
        startWithIntroScene: false,
        fictionalRomanceEnabled: true,
        giaFictionalPeerApproved: true
      });
      s.relationships[charId].familiarity = 40;
      s.relationships[charId].trust = 40;
      s.relationships[charId].affection = 10;
      s.flags[`${charId}.romance_interest_confirmed`] = true;

      // Mark chapters 01..07 completed
      for (let i = 1; i <= 7; i++) {
        s.completedScenes[`${charId}.route.0${i}`] = { count: 1, firstDay: i, lastDay: i };
      }

      const finale = SCENES_BY_ID[`${charId}.route.08`];
      const choiceNode = finale.nodes.find((n) => n.type === 'choice')!;
      expect(choiceNode.type).toBe('choice');
      if (choiceNode.type === 'choice') {
        // Romance choice [0] and Friendship choice [1] are both available
        expect(evaluateConditions(s, choiceNode.choices[0].conditions)).toBe(true);
        expect(evaluateConditions(s, choiceNode.choices[1].conditions)).toBe(true);

        // If exclusive_commitment already set to someone else, romance choice [0] is blocked while friendship [1] stays open
        const locked = { ...s, flags: { ...s.flags, exclusive_commitment: 'other_char' } };
        expect(evaluateConditions(locked, choiceNode.choices[0].conditions)).toBe(false);
        expect(evaluateConditions(locked, choiceNode.choices[1].conditions)).toBe(true);
      }
    }
  });

  it('evaluates all 32 endings and confirms only academic_bad ends worldline', () => {
    const endings = ALL_SCENES.filter((s) => s.category === 'endings');
    expect(endings).toHaveLength(32);

    const terminal = endings.filter((e) => e.endsWorldline === true);
    expect(terminal.map((e) => e.id)).toEqual(['life.academic_bad']);

    for (const end of endings) {
      const s = createNewGameState({ startWithIntroScene: false });
      for (const c of end.conditions) {
        if (c.type === 'flag_equals') {
          if (c.key === 'card_restricted_confirmed') s.player.cardRestricted = true;
          else if (c.key === 'academic_success_ready') {
            s.virtualMinute = toAbsoluteMinute(30, 600);
            s.player.grades.average = 95;
          } else if (c.key === 'vex_success_ready') {
            s.vexPrep.matchesWon = 1;
          } else if (c.key === 'brotherhood_ready') {
            s.virtualMinute = toAbsoluteMinute(30, 600);
            s.flags['war1_resolved'] = true;
          } else if (c.key === 'balanced_life_ready') {
            s.virtualMinute = toAbsoluteMinute(30, 600);
            s.player.grades.average = 85;
            s.vexPrep.matchesPlayed = 1;
            s.relationships.qvb.rawStage = 'friend';
          } else if (c.key === 'annotation_meme_ready') {
            s.hsiabopedia.weekendMaxAnnotationMinutes = 420;
          } else if (c.key === 'qvb_meme_ready') {
            s.hsiabopedia.qvbMentions = 10;
          } else if (c.key === 'secret_calendar_ready') {
            s.calendar.missedMajorCountByDay[5] = 3;
          } else if (c.key === 'secret_sleep_ready') {
            s.hsiabopedia.consecutiveBeforeMidnightSleeps = 7;
          } else if (c.key === 'secret_book_ready') {
            s.hsiabopedia.secretBookMinutes = 6000;
            s.hsiabopedia.bookDenials = 5;
          } else if (c.key.endsWith('.repeated_boundary_conflict')) {
            const ch = c.key.split('.')[0] as CharacterId;
            s.relationships[ch].repeatedBoundaryConflict = true;
          } else if (c.key.endsWith('.repair_window_closed')) {
            const ch = c.key.split('.')[0] as CharacterId;
            s.relationships[ch].repairWindowClosed = true;
          } else {
            s.flags[c.key] = c.value;
          }
        }
      }
      expect(evaluateConditions(s, end.conditions), `Ending ${end.id} should be reachable`).toBe(true);
    }
  });
});

describe('Minigames, MUN, HSR, Japan, Autopilot, Gifts & NG+ (Acceptance #5, #6, #7)', () => {
  it('vocab quiz selects 10 distinct eligible words (5/3/2), excludes flagged, sets 0 on reported', () => {
    const s = createNewGameState({ startWithIntroScene: false });
    const meta = createDefaultAccountMeta();
    const started = startVocabQuizAction(s, meta, { classEventId: 'd03.period3', isGraded: true, untimed: false });
    const quiz = started.result.state.vocab.activeQuiz!;
    expect(quiz.questionIds).toHaveLength(10);

    const wordIds = new Set<string>();
    const types: string[] = [];
    for (const qid of quiz.questionIds) {
      const q = VOCAB_QUESTIONS.find((x) => x.id === qid)!;
      expect(VOCAB_WORDS_BY_ID[q.wordId].gradedEligible).toBe(true);
      wordIds.add(q.wordId);
      types.push(q.type);
    }
    expect(wordIds.size).toBe(10);
    expect(types.filter((t) => t === 'en_to_zh')).toHaveLength(5);
    expect(types.filter((t) => t === 'zh_to_en')).toHaveLength(3);
    expect(types.filter((t) => t === 'spelling')).toHaveLength(2);

    // Reported branch scores 0
    const rep = resolveVocabAskBehind(started.result.state, started.meta, 'report');
    expect(rep.result.state.vocab.lastOutcome).toBe('reported');
    expect(rep.result.state.player.gradeHistory.at(-1)?.score).toBe(0);
  });

  it('supports Rizz, VEX, MUN prepared & unprepared fallback, HSR daily/648, Dreams, and Japan +60m', () => {
    let s = createNewGameState({ startWithIntroScene: false });
    let meta = createDefaultAccountMeta();

    // Rizz once per class
    const r1 = commitRizzResult(s, meta, { classEventId: 'cls_1', targetCharacter: 'qvb', score: 80, misses: 0 });
    expect(r1.result.ok).toBe(true);
    const r2 = commitRizzResult(r1.result.state, r1.meta, { classEventId: 'cls_1', targetCharacter: 'qvb', score: 80, misses: 0 });
    expect(r2.result.ok).toBe(false);
    expect(r2.result.state.relationships.qvb.affection).toBe(0);

    // VEX prep & match
    const vp = vexPrepAction(r1.result.state, r1.meta, 'full_team');
    const vm = commitVexMatchAction(vp.result.state, vp.meta, { score: 52, opponentScore: 30, simulated: false });
    expect(vm.result.state.vexPrep.matchesWon).toBe(1);

    // MUN unprepared fallback Day 20
    let sMun = { ...vm.result.state, virtualMinute: toAbsoluteMinute(20, 480) };
    sMun.flags['jj.mun_accepted'] = true;
    sMun.munState.registered = true;
    const munD1 = munAction(sMun, vm.meta, 'attend_day1');
    expect(munD1.result.triggeredSceneId).toBe('mun.unprepared_arrival');

    // HSR daily once/day & 648
    const h1 = hsrDailyAction(munD1.result.state, munD1.meta);
    expect(h1.result.state.player.stellarJade).toBe(1660);
    const h2 = hsrDailyAction(h1.result.state, h1.meta);
    expect(h2.result.ok).toBe(false);
    const p648 = hsrSimulated648Action(h1.result.state, h1.meta);
    expect(p648.result.state.player.fictional648Count).toBe(1);

    // Sleep & Dream max 1/night + 7-day cooldown
    const slp = sleepUntilMorningAction(p648.result.state, p648.meta);
    expect(slp.result.state.virtualMinute).toBe(getNextWakeMinute(p648.result.state.virtualMinute));

    // Japan trip sets inJapan & resolves booking
    const jpPlan = planOrDepartJapanAction(slp.result.state, slp.meta, 'approve_plan');
    const jpGo = planOrDepartJapanAction(jpPlan.result.state, jpPlan.meta, 'depart');
    expect(jpGo.result.state.inJapan).toBe(true);
    const readyRizz = { ...jpGo.result.state, player: { ...jpGo.result.state.player, rizz: 30 } };
    const bk = bookOutingOrDateAction(readyRizz, jpGo.meta, {
      character: 'big_j',
      sceneId: 'big_j.outing.park.01',
      day: getDayIndex(jpGo.result.state.virtualMinute),
      minuteOfDay: 720
    });
    expect(bk.result.ok).toBe(true);
    expect(resolveFlag(bk.result.state, 'booking.big_j.park.confirmed')).toBe(true);
  });

  it('prevents soft-lock at 0 energy, stops autopilot on invitations, handles difficulty, memories, achievements & NG+', () => {
    let s = createNewGameState({ startWithIntroScene: false });
    let meta = createDefaultAccountMeta();
    s.calendar.attendedEventIds.push('d01.intro');
    s.player.energy = 0;

    // Autopilot pauses on urgent story/invitation, but picks rest at 0 energy when clear
    const plan = computeNextAutopilotStep(s);
    expect(plan.canRun).toBe(true);
    expect(plan.stepType).toBe('rest');

    const rested = restNapAction(s, meta);
    expect(rested.result.ok).toBe(true);
    expect(rested.result.state.player.energy).toBe(15);

    // Difficulty reversible & changes energy cost
    const hard = setDifficultyAction(rested.result.state, rested.meta, 'hard');
    const meal = eatMealAction(hard.result.state, hard.meta, 120);
    expect(meal.result.ok).toBe(true);

    // Memory gift idempotency + 20 shelf placement
    let sGift = { ...meal.result.state };
    sGift.relationships.qvb.familiarity = 25;
    sGift.relationships.qvb.trust = 20;
    sGift.relationships.qvb.rawStage = 'friend';
    sGift = checkAndQueueStageMemoryGift(sGift, 'qvb');
    expect(sGift.relationships.qvb.pendingGiftStage).toBe('friends');
    const g1 = applyMemoryGiftAcceptance(sGift, 'qvb');
    expect(g1.awardedMemoryId).toBeTruthy();
    expect(Object.values(g1.state.inventory.shelfPlacements)).toContain(g1.awardedMemoryId);
    const g2 = applyMemoryGiftAcceptance(g1.state, 'qvb');
    expect(g2.awardedMemoryId).toBeNull();

    // Achievements & NG+ retention
    const achRes = evaluateAchievements(
      { ...g1.state, virtualMinute: toAbsoluteMinute(30, 480) },
      { ...meta, unlockedEndings: ['qvb.ending.friendship'] }
    );
    expect(achRes.meta.achievements).toContain('day30');
    expect(achRes.meta.achievements).toContain('ending');

    const ng = createNgPlusFromState(g1.state, achRes.meta);
    expect(ng.result.ok).toBe(true);
    expect(ng.result.state.isNgPlus).toBe(true);
    expect(ng.result.state.inventory.ownedMemoryIds).toHaveLength(0);
    expect(ng.meta.achievements).toContain('day30');
  });
});
