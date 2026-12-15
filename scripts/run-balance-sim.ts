import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import {
  VOCAB_QUESTIONS,
  type CharacterId
} from '../packages/content/src/index';
import {
  advanceActiveScene,
  attendClassAction,
  bookOutingOrDateAction,
  commitRizzResult,
  commitVexMatchAction,
  computeNextAutopilotStep,
  createDefaultAccountMeta,
  createNewGameState,
  declineCalendarEventAction,
  executeBookingAction,
  getActiveNode,
  getAvailableOutingsForCharacter,
  getDayIndex,
  getEventsForDay,
  getMinuteOfDay,
  getVisibleChoices,
  hsrDailyAction,
  hsrSimulated648Action,
  munAction,
  resolveVocabAskBehind,
  restNapAction,
  secretStudyAction,
  selectActiveSceneChoice,
  sleepUntilMorningAction,
  startScene,
  startVocabQuizAction,
  stepAutopilotAction,
  submitAnnotationAction,
  submitVocabQuizAction,
  talkToNpcAction,
  toAbsoluteMinute,
  vexPrepAction,
  waitMinutes,
  workAnnotationAction,
  type AccountMeta,
  type Difficulty,
  type GameState
} from '../packages/game-core/src/index';

export type SimPolicy = 'balanced' | 'academic' | 'social' | 'gaming' | 'autopilot';

export interface SimRunMetrics {
  policy: SimPolicy;
  difficulty: Difficulty;
  horizonDays: number;
  seed: number;
  daysReached: number;
  totalActions: number;
  impossibleLongEventBlocks: number;
  longEventsAttempted: number;
  longEventsCompleted: number;
  longEventTotalEnergySpent: number;
  longEventAvgDurationMin: number;
  zeroEnergyRecoveries: number;
  avgEnergy: number;
  minEnergy: number;
  sleepBeforeMidnightRate: number;
  annotationOnTime: number;
  annotationLateOrMissed: number;
  avgGrade: number;
  literatureGrade: number;
  englishGrade: number;
  academicWarnings: number;
  academicFailures: number;
  skills: GameState['player']['skills'];
  firstSkillCap100Day: number | null;
  finalRizz: number;
  outingsBooked: number;
  outingsCompleted: number;
  outingsCompletedWithLowRizz: number;
  uniqueScenesCompleted: number;
  finalCashTwd: number;
  totalAllowanceTwd: number;
  cardRestrictions: number;
  selfFundJapanDay: number | null;
  familyJapanReady: boolean;
  avgFreeMinutesPerDay: number;
  avgLargestGapPerDay: number;
  daysUnder120mTotalFree: number;
  daysUnder120mContinuousFree: number;
  autopilotDecisionPauses: number;
  autopilotScheduleWarnings: number;
  invariantErrors: string[];
}

function deterministicUnit(seed: number, step: number): number {
  let x = (seed ^ Math.imul(step + 1, 2654435761)) >>> 0;
  x ^= x >>> 16;
  x = Math.imul(x, 2246822507) >>> 0;
  x ^= x >>> 13;
  x = Math.imul(x, 3266489909) >>> 0;
  x ^= x >>> 16;
  return x / 4294967296;
}

function resolveAnyOpenScene(
  state: GameState,
  policy: SimPolicy,
  seed: number,
  stepCounter: number
): GameState {
  let s = state;
  let guard = 0;
  while (s.activeScene && guard < 180) {
    guard++;
    const node = getActiveNode(s.activeScene);
    if (!node) break;
    if (node.type === 'choice') {
      const visible = getVisibleChoices(s, s.activeScene);
      const avail = visible.filter((v) => v.available);
      if (avail.length === 0) break;
      let picked = avail[0];
      // For balanced/social/autopilot accept MUN on Day 7; academic/gaming may still decline or take study option
      if (s.activeScene.sceneId === 'jj.mun.01' && (policy === 'gaming' || policy === 'academic')) {
        picked = avail.find((a) => a.originalIndex === 1) ?? avail[0];
      } else {
        const idx = Math.floor(deterministicUnit(seed, stepCounter + guard) * avail.length);
        picked = avail[idx] ?? avail[0];
      }
      const next = selectActiveSceneChoice(s, picked.originalIndex);
      if (!next.ok) break;
      s = next.state;
    } else {
      const next = advanceActiveScene(s);
      s = next.state;
      if (next.ended) break;
    }
  }
  return s;
}

function solveActiveVocabQuiz(
  state: GameState,
  meta: AccountMeta,
  accuracy: number,
  seed: number,
  stepCounter: number
): { state: GameState; meta: AccountMeta } {
  let s = state;
  let m = meta;
  if (!s.vocab.activeQuiz) return { state: s, meta: m };
  if (s.vocab.activeQuiz.askBehindEligible) {
    const res = resolveVocabAskBehind(s, m, 'refuse');
    s = resolveAnyOpenScene(res.result.state, 'balanced', seed, stepCounter);
    m = res.meta;
  }
  const quiz = s.vocab.activeQuiz;
  if (!quiz) return { state: s, meta: m };
  const answers: Record<string, string | number> = {};
  quiz.questionIds.forEach((qid, idx) => {
    const q = VOCAB_QUESTIONS.find((item) => item.id === qid);
    if (!q) return;
    const isRight = deterministicUnit(seed, stepCounter + idx * 17) < accuracy;
    if (q.type === 'spelling') {
      answers[qid] = isRight ? q.answer ?? 'word' : 'wrongspelling';
    } else {
      const corr = q.correctIndex ?? 0;
      answers[qid] = isRight ? corr : (corr + 1) % 4;
    }
  });
  const sub = submitVocabQuizAction(s, m, answers, !quiz.id.startsWith('practice_'));
  s = resolveAnyOpenScene(sub.result.state, 'balanced', seed, stepCounter);
  return { state: s, meta: sub.meta };
}

export function runEngineSimulation(
  policy: SimPolicy,
  difficulty: Difficulty,
  horizonDays: number,
  baseSeed = 20270301
): SimRunMetrics {
  const seed = baseSeed + difficulty.length * 1009 + policy.length * 313 + horizonDays;
  let s = createNewGameState({
    name: `Sim_${policy}_${difficulty}_${horizonDays}`,
    difficulty,
    seed,
    fictionalRomanceEnabled: false,
    startWithIntroScene: false
  });
  let m = createDefaultAccountMeta('sim_runner');

  let totalActions = 0;
  let impossibleLongEventBlocks = 0;
  let longEventsAttempted = 0;
  let longEventsCompleted = 0;
  let longEventTotalEnergySpent = 0;
  let longEventDurationSum = 0;
  let zeroEnergyRecoveries = 0;
  let energySamples = 0;
  let energySum = 0;
  let minEnergy = 100;
  let firstSkillCap100Day: number | null = null;
  let selfFundJapanDay: number | null = null;
  let outingsBooked = 0;
  let outingsCompleted = 0;
  let outingsCompletedWithLowRizz = 0;
  let rizzDoneCount = 0;
  let autopilotDecisionPauses = 0;
  let autopilotScheduleWarnings = 0;
  let sleepDays = 0;
  let sleepBeforeMidnightDays = 0;
  let academicWarnings = 0;
  let academicFailures = 0;
  let cardRestrictions = 0;
  let lastWarningDay = -1;
  let prevCardRestricted = false;
  const invariantErrors: string[] = [];

  // Track occupied intervals [startMin, endMin] per day inside awake window [420..1380]
  const busyIntervalsByDay = new Map<number, Array<[number, number]>>();
  const recordBusy = (startAbs: number, endAbs: number) => {
    if (endAbs <= startAbs) return;
    const d1 = getDayIndex(startAbs);
    const d2 = getDayIndex(Math.max(startAbs, endAbs - 1));
    for (let d = d1; d <= d2; d++) {
      const dayAwakeStart = toAbsoluteMinute(d, 420);
      const dayAwakeEnd = toAbsoluteMinute(d, 1380);
      const sClamped = Math.max(dayAwakeStart, startAbs);
      const eClamped = Math.min(dayAwakeEnd, endAbs);
      if (eClamped > sClamped) {
        const list = busyIntervalsByDay.get(d) ?? [];
        list.push([sClamped - dayAwakeStart, eClamped - dayAwakeStart]);
        busyIntervalsByDay.set(d, list);
      }
    }
  };

  let maxActions = horizonDays * 48;
  while (getDayIndex(s.virtualMinute) <= horizonDays && totalActions < maxActions && !s.worldlineEnded) {
    totalActions++;
    const prevMinute = s.virtualMinute;
    const prevEnergy = s.player.energy;
    const day = getDayIndex(s.virtualMinute);
    const mod = getMinuteOfDay(s.virtualMinute);

    energySamples++;
    energySum += s.player.energy;
    if (s.player.energy < minEnergy) minEnergy = s.player.energy;

    if (firstSkillCap100Day === null) {
      const maxSkill = Math.max(...Object.values(s.player.skills));
      if (maxSkill >= 100) firstSkillCap100Day = day;
    }
    if (selfFundJapanDay === null && s.player.cashTwd >= 20000) {
      selfFundJapanDay = day;
    }
    if (s.academicReview.warningIssuedDay !== null && s.academicReview.warningIssuedDay !== lastWarningDay) {
      lastWarningDay = s.academicReview.warningIssuedDay;
      academicWarnings++;
    }
    if (s.flags['academic_failure_confirmed'] === true) {
      academicFailures = 1;
    }
    if (s.player.cardRestricted && !prevCardRestricted) {
      cardRestrictions++;
    }
    prevCardRestricted = s.player.cardRestricted;

    // Resolve any active scene or quiz first
    if (s.activeScene) {
      s = resolveAnyOpenScene(s, policy, seed, totalActions);
      continue;
    }
    if (s.vocab.activeQuiz) {
      const acc = policy === 'academic' ? 0.9 : policy === 'gaming' ? 0.55 : 0.75;
      const qRes = solveActiveVocabQuiz(s, m, acc, seed, totalActions);
      s = qRes.state;
      m = qRes.meta;
      continue;
    }

    // Helper to check invariants after any command
    const commitCmd = (
      kind: 'busy' | 'rest' | 'sleep' | 'wait',
      cmdRes: { result: { ok: boolean; state: GameState; message: string }; meta: AccountMeta }
    ) => {
      const next = cmdRes.result.state;
      if (next.virtualMinute < prevMinute) {
        invariantErrors.push(`Day ${day}: clock regressed ${prevMinute} -> ${next.virtualMinute}`);
      }
      if (next.player.energy < 0 || next.player.energy > 100 || Number.isNaN(next.player.energy)) {
        invariantErrors.push(`Day ${day}: invalid energy ${next.player.energy}`);
      }
      if (next.player.cashTwd < 0 || Number.isNaN(next.player.cashTwd)) {
        invariantErrors.push(`Day ${day}: negative cash ${next.player.cashTwd}`);
      }
      const attendedSet = new Set(next.calendar.attendedEventIds);
      if (attendedSet.size !== next.calendar.attendedEventIds.length) {
        invariantErrors.push(`Day ${day}: duplicate attendedEventIds detected`);
      }
      if (kind === 'busy' && cmdRes.result.ok && next.virtualMinute > prevMinute) {
        recordBusy(prevMinute, next.virtualMinute);
      }
      s = resolveAnyOpenScene(next, policy, seed, totalActions);
      m = cmdRes.meta;
      if (s.vocab.activeQuiz) {
        const acc = policy === 'academic' ? 0.9 : policy === 'gaming' ? 0.55 : 0.75;
        const qRes = solveActiveVocabQuiz(s, m, acc, seed, totalActions);
        s = qRes.state;
        m = qRes.meta;
      }
    };

    if (policy === 'autopilot') {
      const stepPlan = computeNextAutopilotStep(s);
      const warns = (stepPlan as { warnings?: string[] }).warnings ?? [];
      if (warns.length > 0) autopilotScheduleWarnings++;

      if (!stepPlan.canRun) {
        autopilotDecisionPauses++;
        const events = getEventsForDay(s, day);
        const urgentManual = events.find(
          (e) =>
            !s.calendar.settledEventIds.includes(e.id) &&
            !s.calendar.attendedEventIds.includes(e.id) &&
            !s.calendar.declinedEventIds.includes(e.id) &&
            (e.kind === 'invitation' || e.kind === 'story' || e.kind === 'appointment') &&
            Math.abs(e.absStartMinute - s.virtualMinute) <= 30
        );
        if (urgentManual) {
          if (urgentManual.sceneId && s.completedScenes[urgentManual.sceneId] === undefined) {
            const st = startScene(s, urgentManual.sceneId, { sourceTrigger: 'autopilot_sim_manual' });
            if (st.started) {
              s = resolveAnyOpenScene(st.state, policy, seed, totalActions);
              s = {
                ...s,
                calendar: {
                  ...s.calendar,
                  attendedEventIds: [...s.calendar.attendedEventIds, urgentManual.id],
                  settledEventIds: [...s.calendar.settledEventIds, urgentManual.id]
                }
              };
              continue;
            }
          }
          const dec = declineCalendarEventAction(s, m, urgentManual.id);
          commitCmd('wait', dec);
          continue;
        }
        // Fallback sleep/wait if paused unexpectedly
        const slp = sleepUntilMorningAction(s, m);
        sleepDays++;
        if (mod >= 1140) sleepBeforeMidnightDays++;
        commitCmd('sleep', slp);
        continue;
      }

      if (stepPlan.stepType === 'rest' && s.player.energy === 0) zeroEnergyRecoveries++;
      if (stepPlan.stepType === 'sleep') {
        sleepDays++;
        if (mod >= 1140 && mod <= 1439) sleepBeforeMidnightDays++;
      }
      const res = stepAutopilotAction(s, m);
      const kind =
        stepPlan.stepType === 'sleep'
          ? 'sleep'
          : stepPlan.stepType === 'rest'
          ? 'rest'
          : stepPlan.stepType === 'wait'
          ? 'wait'
          : 'busy';
      if (stepPlan.stepType === 'attend_fixed') {
        longEventsAttempted++;
        if (res.result.ok) {
          longEventsCompleted++;
          longEventDurationSum += res.result.state.virtualMinute - prevMinute;
          longEventTotalEnergySpent += Math.max(0, prevEnergy - res.result.state.player.energy);
        } else {
          impossibleLongEventBlocks++;
        }
      }
      if (!res.result.ok && res.result.state.virtualMinute === prevMinute) {
        const slp = sleepUntilMorningAction(s, m);
        sleepDays++;
        commitCmd('sleep', slp);
      } else {
        commitCmd(kind, res);
      }
      continue;
    }

    // Manual policies
    const events = getEventsForDay(s, day);

    // 1. Handle story / mun invitation on Day 7 (and only once!)
    const munInvite = events.find(
      (e) =>
        e.id === 'd07.mun_invite' &&
        !s.munState.registered &&
        s.flags['jj.mun_declined'] !== true &&
        !s.calendar.settledEventIds.includes(e.id) &&
        !s.calendar.attendedEventIds.includes(e.id) &&
        !s.calendar.declinedEventIds.includes(e.id) &&
        Math.abs(e.absStartMinute - s.virtualMinute) <= 45
    );
    if (munInvite) {
      if (policy === 'balanced' || policy === 'social') {
        const reg = munAction(s, m, 'register');
        reg.result.state = {
          ...reg.result.state,
          calendar: {
            ...reg.result.state.calendar,
            attendedEventIds: [...new Set([...reg.result.state.calendar.attendedEventIds, munInvite.id])],
            settledEventIds: [...new Set([...reg.result.state.calendar.settledEventIds, munInvite.id])]
          }
        };
        commitCmd('busy', reg);
      } else {
        const dec = declineCalendarEventAction(s, m, munInvite.id);
        commitCmd('wait', dec);
      }
      continue;
    }

    // 2. Sleep or critical energy recovery
    if (mod >= 1340 || mod < 360) {
      if (
        !s.annotation.submitted &&
        s.annotation.activeTaskId &&
        s.annotation.workMinutesDone >= s.annotation.baseWorkMinutes
      ) {
        commitCmd('busy', submitAnnotationAction(s, m));
        continue;
      }
      sleepDays++;
      if (mod >= 1140 && mod <= 1439) sleepBeforeMidnightDays++;
      commitCmd('sleep', sleepUntilMorningAction(s, m));
      continue;
    }

    if (s.player.energy < 20) {
      if (s.player.energy === 0) zeroEnergyRecoveries++;
      commitCmd('rest', restNapAction(s, m));
      continue;
    }

    // 3. Submit ready annotation immediately
    if (
      !s.annotation.submitted &&
      s.annotation.activeTaskId &&
      s.annotation.workMinutesDone >= s.annotation.baseWorkMinutes
    ) {
      commitCmd('busy', submitAnnotationAction(s, m));
      continue;
    }

    // 4. Calendar VEX / MUN long commitments
    const activeVexMatch = events.find(
      (e) =>
        e.location === 'vex_venue' &&
        !s.calendar.attendedEventIds.includes(e.id) &&
        !s.calendar.settledEventIds.includes(e.id) &&
        mod >= e.startMinute - 15 &&
        mod <= e.startMinute + 60
    );
    if (activeVexMatch && (policy === 'balanced' || policy === 'social')) {
      if (s.player.energy < 70 && activeVexMatch.durationMinutes >= 480) {
        commitCmd('rest', restNapAction(s, m));
        continue;
      }
      longEventsAttempted++;
      const res = commitVexMatchAction(s, m, {
        score: 48,
        opponentScore: 34,
        simulated: true,
        calendarEventId: activeVexMatch.id
      });
      if (res.result.ok) {
        longEventsCompleted++;
        longEventDurationSum += res.result.state.virtualMinute - prevMinute;
        longEventTotalEnergySpent += Math.max(0, prevEnergy - res.result.state.player.energy);
        commitCmd('busy', res);
      } else {
        impossibleLongEventBlocks++;
        commitCmd('rest', restNapAction(s, m));
      }
      continue;
    }

    const activeMunEvent = events.find(
      (e) =>
        (e.id === 'd20.mun1' || e.id === 'd21.mun2') &&
        s.munState.registered &&
        !s.calendar.attendedEventIds.includes(e.id) &&
        !s.calendar.settledEventIds.includes(e.id) &&
        mod >= e.startMinute - 15 &&
        mod <= e.startMinute + 60
    );
    if (activeMunEvent) {
      if (s.player.energy < 70) {
        commitCmd('rest', restNapAction(s, m));
        continue;
      }
      longEventsAttempted++;
      const res = munAction(s, m, activeMunEvent.id === 'd20.mun1' ? 'attend_day1' : 'attend_day2');
      if (res.result.ok) {
        longEventsCompleted++;
        longEventDurationSum += res.result.state.virtualMinute - prevMinute;
        longEventTotalEnergySpent += Math.max(0, prevEnergy - res.result.state.player.energy);
        commitCmd('busy', res);
      } else {
        impossibleLongEventBlocks++;
        commitCmd('rest', restNapAction(s, m));
      }
      continue;
    }

    // 5. Classes (gaming skips half of afternoon classes; others attend all)
    const curClass = events.find(
      (e) =>
        e.kind === 'class' &&
        !s.calendar.attendedEventIds.includes(e.id) &&
        mod >= e.startMinute - 15 &&
        mod <= e.startMinute + 15
    );
    if (curClass) {
      const skipForGaming = policy === 'gaming' && curClass.startMinute >= 780;
      if (!skipForGaming) {
        const res = attendClassAction(s, m, curClass);
        if (res.result.ok) {
          commitCmd('busy', res);
          // Occasional Rizz practice in class only for social (30 times total max), NEVER for academic
          if (
            policy === 'social' &&
            rizzDoneCount < 30 &&
            !res.result.state.rizzDoneClassIds.includes(curClass.id) &&
            res.result.state.player.energy >= 25
          ) {
            const rz = commitRizzResult(s, m, {
              classEventId: curClass.id,
              targetCharacter: 'qvb',
              score: 75,
              misses: 1
            });
            if (rz.result.ok) {
              rizzDoneCount++;
              commitCmd('busy', rz);
            }
          }
          // Graded vocab quiz on Wed/Fri
          if (
            curClass.quiz &&
            !s.vocab.classQuizDoneIds.includes(curClass.id) &&
            (policy === 'academic' || policy === 'balanced')
          ) {
            const stQ = startVocabQuizAction(s, m, {
              classEventId: curClass.id,
              isGraded: true,
              untimed: true
            });
            if (stQ.result.ok) {
              commitCmd('busy', stQ);
            }
          }
          continue;
        }
      }
    }

    // 6. Execute confirmed today booking if due
    const dueBooking = s.bookings.find(
      (b) =>
        b.confirmed &&
        b.scheduledDay === day &&
        mod >= b.scheduledMinute - 20 &&
        mod <= b.scheduledMinute + 40
    );
    if (dueBooking && (policy === 'social' || policy === 'academic' || policy === 'balanced')) {
      const usedRizzBefore = s.player.rizz;
      const ex = executeBookingAction(s, m, dueBooking.id);
      if (ex.result.ok) {
        outingsCompleted++;
        if (usedRizzBefore < dueBooking.rizzThreshold) {
          outingsCompletedWithLowRizz++;
        }
        commitCmd('busy', ex);
        continue;
      }
    }

    // 7. Policy-specific priorities during free hours
    const annNeed = !s.annotation.submitted && s.annotation.activeTaskId && s.annotation.workMinutesDone < s.annotation.baseWorkMinutes;
    if (annNeed && (policy !== 'gaming' || (s.annotation.dueDay !== null && s.annotation.dueDay - day <= 1))) {
      const workRes = workAnnotationAction(s, m, { minutes: 60, autoStudy: true });
      if (workRes.result.ok) {
        commitCmd('busy', workRes);
        continue;
      }
    }

    // MUN prep for registered balanced/social
    if (
      s.munState.registered &&
      (!s.munState.paperSubmitted || !s.munState.speechPracticed) &&
      day >= 8 &&
      day <= 19
    ) {
      const act = !s.munState.paperSubmitted ? 'write_paper' : 'practice_speech';
      const mr = munAction(s, m, act);
      if (mr.result.ok) {
        commitCmd('busy', mr);
        continue;
      }
    }

    // Thursday VEX lab practice
    const todayVexLab = events.find(
      (e) =>
        e.id.includes('.vex') &&
        !e.id.includes('tournament') &&
        !s.calendar.attendedEventIds.includes(e.id) &&
        mod >= e.startMinute - 15 &&
        mod <= e.startMinute + 30
    );
    if (todayVexLab && (policy === 'balanced' || policy === 'social')) {
      const vp = vexPrepAction(s, m, 'full_team');
      if (vp.result.ok) {
        commitCmd('busy', vp);
        continue;
      }
    }

    // Social / Academic ordinary friendship outings & stage chats
    if ((policy === 'social' || policy === 'academic' || policy === 'balanced') && mod >= 960 && mod <= 1140) {
      const targetChars: CharacterId[] =
        policy === 'academic' ? ['qvb', 'big_c', 'big_a', 'gia', 'jj'] : ['qvb', 'big_c', 'big_a', 'gia', 'jj', 'big_j', 'melody'];
      let didSocial = false;
      // Book an eligible outing across any target character if no booking is pending for tomorrow
      if (s.bookings.length === 0) {
        for (const ch of targetChars) {
          const outings = getAvailableOutingsForCharacter(s, ch);
          const availOuting = outings.find(
            (o) =>
              o.eligible &&
              !o.attended &&
              !s.bookings.some((b) => b.sceneId === o.sceneId) &&
              (policy === 'social' || o.costTwd === 0)
          );
          if (availOuting) {
            const bk = bookOutingOrDateAction(s, m, {
              character: ch,
              sceneId: availOuting.sceneId,
              day: day + 1,
              minuteOfDay: 1020
            });
            if (bk.result.ok) {
              outingsBooked++;
              commitCmd('wait', bk);
              didSocial = true;
              break;
            }
          }
        }
      }
      if (!didSocial && (policy === 'social' || policy === 'academic')) {
        for (const ch of targetChars) {
          const chatRes = talkToNpcAction(s, m, ch, 'stage_chat', 'in_person');
          if (chatRes.result.ok) {
            commitCmd('busy', chatRes);
            didSocial = true;
            break;
          }
          const routeRes = talkToNpcAction(s, m, ch, 'route_next', 'in_person');
          if (routeRes.result.ok) {
            commitCmd('busy', routeRes);
            didSocial = true;
            break;
          }
        }
      }
      if (didSocial) continue;
    }

    // HSR daily & gaming policy 648 occasional test
    if (s.player.hsrDailyDoneDay !== day && (policy === 'gaming' || (policy === 'balanced' && mod >= 1080))) {
      const hd = hsrDailyAction(s, m);
      if (hd.result.ok) {
        commitCmd('busy', hd);
        if (policy === 'gaming' && day % 20 === 0 && !s.player.cardRestricted) {
          const p648 = hsrSimulated648Action(s, m);
          if (p648.result.ok) commitCmd('wait', p648);
        }
        continue;
      }
    }

    // Academic / Balanced study when energy allows
    if ((policy === 'academic' || policy === 'balanced') && mod < 1200 && s.player.energy >= 35) {
      const nextClass = events.find(
        (e) => e.kind === 'class' && !s.calendar.attendedEventIds.includes(e.id) && e.startMinute > mod
      );
      if (nextClass && nextClass.startMinute - mod <= 55) {
        commitCmd('wait', waitMinutes(s, m, Math.max(5, nextClass.startMinute - mod)));
        continue;
      }
      const st = secretStudyAction(s, m, 60);
      if (st.result.ok) {
        commitCmd('busy', st);
        continue;
      }
    }

    // Wait cleanly to next event or sleep window
    const nextFuture = events.find(
      (e) => !s.calendar.settledEventIds.includes(e.id) && !s.calendar.attendedEventIds.includes(e.id) && e.startMinute > mod
    );
    if (nextFuture && nextFuture.startMinute < 1340) {
      const delta = Math.min(60, Math.max(15, nextFuture.startMinute - mod));
      commitCmd('wait', waitMinutes(s, m, delta));
    } else if (mod < 1140) {
      commitCmd('wait', waitMinutes(s, m, Math.min(120, 1200 - mod)));
    } else {
      sleepDays++;
      if (mod >= 1140 && mod <= 1439) sleepBeforeMidnightDays++;
      commitCmd('sleep', sleepUntilMorningAction(s, m));
    }
  }

  // Compute daily free-time & continuous gap metrics across reached days
  let totalFreeSum = 0;
  let largestGapSum = 0;
  let daysUnder120mTotalFree = 0;
  let daysUnder120mContinuousFree = 0;
  const reached = Math.min(horizonDays, Math.max(1, getDayIndex(s.virtualMinute)));
  for (let d = 1; d <= reached; d++) {
    const intervals = (busyIntervalsByDay.get(d) ?? []).sort((a, b) => a[0] - b[0]);
    const merged: Array<[number, number]> = [];
    for (const iv of intervals) {
      if (merged.length === 0 || iv[0] > merged[merged.length - 1][1]) {
        merged.push([iv[0], iv[1]]);
      } else {
        merged[merged.length - 1][1] = Math.max(merged[merged.length - 1][1], iv[1]);
      }
    }
    const busyTotal = merged.reduce((acc, iv) => acc + (iv[1] - iv[0]), 0);
    const freeTotal = Math.max(0, 960 - busyTotal);
    let cursor = 0;
    let maxGap = 0;
    for (const [st, en] of merged) {
      if (st > cursor) maxGap = Math.max(maxGap, st - cursor);
      cursor = Math.max(cursor, en);
    }
    maxGap = Math.max(maxGap, 960 - cursor);

    totalFreeSum += freeTotal;
    largestGapSum += maxGap;
    if (freeTotal < 120) daysUnder120mTotalFree++;
    if (maxGap < 120) daysUnder120mContinuousFree++;
  }

  const totalAllowanceTwd = s.player.walletHistory
    .filter((w) => w.method === 'allowance')
    .reduce((acc, w) => acc + w.amountTwd, 0);

  return {
    policy,
    difficulty,
    horizonDays,
    seed,
    daysReached: getDayIndex(s.virtualMinute),
    totalActions,
    impossibleLongEventBlocks,
    longEventsAttempted,
    longEventsCompleted,
    longEventTotalEnergySpent,
    longEventAvgDurationMin: longEventsCompleted > 0 ? Math.round(longEventDurationSum / longEventsCompleted) : 0,
    zeroEnergyRecoveries,
    avgEnergy: Math.round((energySum / Math.max(1, energySamples)) * 10) / 10,
    minEnergy,
    sleepBeforeMidnightRate: Math.round((sleepBeforeMidnightDays / Math.max(1, sleepDays)) * 1000) / 10,
    annotationOnTime: s.hsiabopedia.deadlinesMetOnTime,
    annotationLateOrMissed: Math.max(0, s.annotation.completedCount - s.hsiabopedia.deadlinesMetOnTime),
    avgGrade: s.player.grades.average,
    literatureGrade: s.player.grades.literature,
    englishGrade: s.player.grades.english,
    academicWarnings,
    academicFailures,
    skills: { ...s.player.skills },
    firstSkillCap100Day,
    finalRizz: s.player.rizz,
    outingsBooked,
    outingsCompleted,
    outingsCompletedWithLowRizz,
    uniqueScenesCompleted: Object.keys(s.completedScenes).length,
    finalCashTwd: s.player.cashTwd,
    totalAllowanceTwd,
    cardRestrictions,
    selfFundJapanDay,
    familyJapanReady: true,
    avgFreeMinutesPerDay: Math.round((totalFreeSum / reached) * 10) / 10,
    avgLargestGapPerDay: Math.round((largestGapSum / reached) * 10) / 10,
    daysUnder120mTotalFree,
    daysUnder120mContinuousFree,
    autopilotDecisionPauses,
    autopilotScheduleWarnings,
    invariantErrors
  };
}

function parseCliArg(args: string[], flag: string): string | null {
  const idx = args.indexOf(flag);
  if (idx >= 0 && idx + 1 < args.length) return args[idx + 1];
  return null;
}

const __isMain =
  typeof process !== 'undefined' &&
  Array.isArray(process.argv) &&
  process.argv[1] !== undefined &&
  path.resolve(process.argv[1]) === path.resolve(fileURLToPath(import.meta.url));

if (__isMain) {
  const args = process.argv.slice(2);
  const horizonsStr = parseCliArg(args, '--horizons') ?? '30,100,365';
  const diffStr = parseCliArg(args, '--difficulties') ?? 'easy,normal,hard';
  const polStr = parseCliArg(args, '--policies') ?? 'balanced,academic,social,gaming,autopilot';
  const seedStr = parseCliArg(args, '--seed') ?? '20270301';
  const outPath = parseCliArg(args, '--out');
  const comparePath = parseCliArg(args, '--compare');

  const horizons = horizonsStr.split(',').map((n) => parseInt(n.trim(), 10)).filter((n) => n > 0);
  const difficulties = diffStr.split(',').map((s) => s.trim()) as Difficulty[];
  const policies = polStr.split(',').map((s) => s.trim()) as SimPolicy[];
  const baseSeed = parseInt(seedStr, 10) || 20270301;

  const t0 = Date.now();
  const results: SimRunMetrics[] = [];
  for (const h of horizons) {
    for (const d of difficulties) {
      for (const p of policies) {
        results.push(runEngineSimulation(p, d, h, baseSeed));
      }
    }
  }
  const elapsedMs = Date.now() - t0;

  if (outPath) {
    fs.mkdirSync(path.dirname(outPath), { recursive: true });
    fs.writeFileSync(outPath, JSON.stringify({ generatedAtIso: new Date().toISOString(), elapsedMs, results }, null, 2), 'utf8');
  }

  console.log(`\n=== Hsiabo Real TypeScript Engine Balance Simulation (${results.length} runs in ${elapsedMs}ms) ===`);
  console.log('horizon | diff   | policy    | impBlk | longMin/E | annOK | avgGrd | cap100d | stem/eng/rizz | outings(lowRz) | freeGapAvg | <120mDays | cashTwd | invErr');
  console.log('-'.repeat(156));
  for (const r of results) {
    console.log(
      `${String(r.horizonDays).padStart(4)}d   | ${r.difficulty.padEnd(6)} | ${r.policy.padEnd(9)} | ${String(r.impossibleLongEventBlocks).padStart(6)} | ${String(r.longEventAvgDurationMin).padStart(4)}/${String(r.longEventTotalEnergySpent).padStart(4)} | ${String(r.annotationOnTime).padStart(5)} | ${String(r.avgGrade).padStart(6)} | ${String(r.firstSkillCap100Day ?? '-').padStart(7)} | ${String(r.skills.stem).padStart(3)}/${String(r.skills.english).padStart(3)}/${String(r.finalRizz).padStart(4)} | ${String(r.outingsCompleted).padStart(3)}(${String(r.outingsCompletedWithLowRizz).padStart(2)})        | ${String(r.avgLargestGapPerDay).padStart(10)} | ${String(r.daysUnder120mContinuousFree).padStart(9)} | ${String(r.finalCashTwd).padStart(7)} | ${r.invariantErrors.length}`
    );
  }

  if (comparePath && fs.existsSync(comparePath)) {
    const baseline = JSON.parse(fs.readFileSync(comparePath, 'utf8')) as { results: SimRunMetrics[] };
    console.log('\n=== BEFORE vs AFTER Comparison (sample 365d & Hard deltas) ===');
    for (const after of results.filter((r) => r.horizonDays === 365 || (r.horizonDays === 30 && r.difficulty === 'hard'))) {
      const before = baseline.results.find(
        (b) => b.horizonDays === after.horizonDays && b.difficulty === after.difficulty && b.policy === after.policy
      );
      if (!before) continue;
      console.log(
        `[${after.horizonDays}d ${after.difficulty}/${after.policy}] longMin:${before.longEventAvgDurationMin}->${after.longEventAvgDurationMin} | annOK:${before.annotationOnTime}->${after.annotationOnTime} | cap100:${before.firstSkillCap100Day ?? '-'}->${after.firstSkillCap100Day ?? '-'} | stem:${before.skills.stem}->${after.skills.stem} | outings:${before.outingsCompleted}->${after.outingsCompleted} | <120m:${before.daysUnder120mContinuousFree}->${after.daysUnder120mContinuousFree} | pauses:${before.autopilotDecisionPauses}->${after.autopilotDecisionPauses}`
      );
    }
  }

  const totalInvErrors = results.reduce((acc, r) => acc + r.invariantErrors.length, 0);
  if (totalInvErrors > 0) {
    console.error('INVARIANT ERRORS DETECTED:', results.filter((r) => r.invariantErrors.length > 0).map((r) => ({ policy: r.policy, diff: r.difficulty, h: r.horizonDays, err: r.invariantErrors.slice(0, 3) })));
    process.exitCode = 1;
  }
}
