import { CORE_ROMANCE_CANDIDATES, GAMEPLAY_CONFIG, type CharacterId } from '@hsiabo/content';
import {
  estimateTravelMinutes,
  evaluateCalendarRequires,
  getEventsForDay,
  type ResolvedCalendarEvent
} from './calendar';
import { getDayIndex, getMinuteOfDay, getVirtualDateParts, toAbsoluteMinute } from './clock';
import { getSegmentsForLongEventDuration, simulateLongSessionEnergy } from './longSession';
import { getNpcSchedules } from './npcSchedule';
import type { GameState } from './types';

export type AutopilotStepType =
  | 'attend_class'
  | 'attend_fixed'
  | 'annotation'
  | 'submit_annotation'
  | 'rest'
  | 'sleep'
  | 'hsr_daily'
  | 'secret_book'
  | 'vex_prep'
  | 'mun_prep'
  | 'social_chat'
  | 'wait';

export interface AutopilotHorizonSummary {
  horizonHours: number;
  upcomingClassesCount: number;
  upcomingFixedCount: number;
  upcomingDeadlinesCount: number;
  upcomingManualStopsCount: number;
  busyWeekendAhead: boolean;
  estimatedAnnotationMinutesNeeded: number;
  estimatedTravelBufferMinutes: number;
  todayTotalFreeMinutes: number;
  todayLargestContinuousGapMinutes: number;
  freeTimeTargetMinutes: number;
  freeTimeFeasible: boolean;
  deadlineFeasible: boolean;
  warnings: string[];
  plannedQueue: Array<{ label: string; kind: string; minutes: number }>;
}

export interface AutopilotStepPlan {
  canRun: boolean;
  pauseReason: string | null;
  stepType: AutopilotStepType | null;
  label: string;
  event?: ResolvedCalendarEvent;
  targetCharacterId?: CharacterId;
  durationMinutes?: number;
  warnings: string[];
  horizonSummary: AutopilotHorizonSummary;
  plannedQueue: Array<{ label: string; kind: string; minutes: number }>;
}

/**
 * Computes largest continuous free gap and total free time inside [windowStart, windowEnd]
 * given an array of busy [start, end] intervals.
 */
function computeFreeWindows(
  windowStart: number,
  windowEnd: number,
  intervals: Array<[number, number]>
): { totalFree: number; largestGap: number } {
  if (windowEnd <= windowStart) return { totalFree: 0, largestGap: 0 };
  const clamped = intervals
    .map(([s, e]): [number, number] => [Math.max(windowStart, s), Math.min(windowEnd, e)])
    .filter(([s, e]) => e > s)
    .sort((a, b) => a[0] - b[0]);

  const merged: Array<[number, number]> = [];
  for (const [s, e] of clamped) {
    if (merged.length === 0 || s > merged[merged.length - 1][1]) {
      merged.push([s, e]);
    } else {
      merged[merged.length - 1][1] = Math.max(merged[merged.length - 1][1], e);
    }
  }

  let busy = 0;
  let largestGap = 0;
  let cursor = windowStart;
  for (const [s, e] of merged) {
    if (s > cursor) {
      largestGap = Math.max(largestGap, s - cursor);
    }
    busy += e - s;
    cursor = Math.max(cursor, e);
  }
  largestGap = Math.max(largestGap, windowEnd - cursor);
  const totalFree = Math.max(0, windowEnd - windowStart - busy);
  return { totalFree, largestGap };
}

function getAnnotationMinutesRemaining(state: GameState): number {
  if (state.annotation.submitted || !state.annotation.activeTaskId) return 0;
  const remProgress = Math.max(0, state.annotation.baseWorkMinutes - state.annotation.workMinutesDone);
  if (remProgress <= 0) return 0;
  const diffEff = GAMEPLAY_CONFIG.difficulty[state.difficulty].studyEfficiency;
  return Math.ceil(remProgress / Math.max(0.4, diffEff * 0.85));
}

function isFixedEventActionable(state: GameState, ev: ResolvedCalendarEvent): boolean {
  if (ev.id === 'd20.mun1' || ev.id === 'd21.mun2') {
    return state.munState.registered;
  }
  if (ev.location === 'vex_venue' || ev.location === 'vex_lab') {
    return true;
  }
  return true;
}

/**
 * Deadline-aware 72-hour rolling horizon planner.
 * Accounts for classes, fixed VEX/MUN commitments, Annotation/MUN deadlines,
 * travel buffers, energy preparation, busy-weekend pre-staging, and configurable
 * 120-minute daily free-time preservation.
 */
export function buildAutopilot72hPlan(state: GameState): AutopilotHorizonSummary {
  const nowMin = state.virtualMinute;
  const curDay = getDayIndex(nowMin);
  const horizonEndMin = nowMin + 72 * 60;
  const warnings: string[] = [];

  const upcomingClasses: ResolvedCalendarEvent[] = [];
  const upcomingFixed: ResolvedCalendarEvent[] = [];
  const upcomingDeadlines: ResolvedCalendarEvent[] = [];
  const upcomingManualStops: ResolvedCalendarEvent[] = [];
  let busyWeekendMinutes = 0;
  let weekendAnnotationIssued = false;

  for (let d = curDay; d <= curDay + 3; d++) {
    const dayParts = getVirtualDateParts(toAbsoluteMinute(d, 480));
    for (const ev of getEventsForDay(state, d)) {
      if (state.calendar.settledEventIds.includes(ev.id) || state.calendar.attendedEventIds.includes(ev.id)) {
        continue;
      }
      if (!evaluateCalendarRequires(state, ev.requires)) continue;
      if (ev.absStartMinute >= horizonEndMin) continue;
      if (ev.absEndMinute <= nowMin && ev.durationMinutes > 0) continue;
      if (ev.absStartMinute < nowMin && ev.durationMinutes === 0) continue;

      if (ev.kind === 'task_issued' && dayParts.weekdayIndex === 5) {
        weekendAnnotationIssued = true;
      } else if (ev.kind === 'class') {
        upcomingClasses.push(ev);
      } else if (ev.kind === 'fixed' && isFixedEventActionable(state, ev)) {
        upcomingFixed.push(ev);
        if (dayParts.isWeekend) {
          busyWeekendMinutes += ev.durationMinutes;
        }
      } else if (ev.kind === 'deadline') {
        upcomingDeadlines.push(ev);
      } else if (ev.kind === 'invitation' || ev.kind === 'story' || ev.kind === 'appointment') {
        upcomingManualStops.push(ev);
      }
    }
  }

  // Simulate current/upcoming travel buffers for classes & fixed commitments
  let simulatedMap = state.currentMapId;
  let estimatedTravelBufferMinutes = 0;
  const todayBusyIntervals: Array<[number, number]> = [];
  const sleepBefore = Math.min(state.autopilot.sleepBeforeMinute || 1380, 1380);
  const todaySleepAbs = toAbsoluteMinute(curDay, sleepBefore);

  // Estimate busy windows remaining today
  for (const ev of [...upcomingClasses, ...upcomingFixed].sort((a, b) => a.absStartMinute - b.absStartMinute)) {
    const travel = estimateTravelMinutes(simulatedMap, ev.effectiveLocation);
    if (travel > 0) estimatedTravelBufferMinutes += travel;
    if (ev.effectiveLocation) simulatedMap = ev.effectiveLocation;

    if (ev.day === curDay) {
      const s = Math.max(nowMin, ev.absStartMinute - travel);
      const e = Math.max(s, ev.absEndMinute);
      todayBusyIntervals.push([s, e]);
    }
  }

  const annMinutesNeeded = getAnnotationMinutesRemaining(state);
  const munPaperNeeded =
    state.munState.registered && !state.munState.paperSubmitted && curDay <= 19
      ? Math.max(0, Math.ceil((100 - state.munState.paperProgress) / 50) * 60)
      : 0;

  // Busy weekend ahead: Day 20-21 MUN (540m/day) or VEX regional on weekend within 72h
  const busyWeekendAhead = busyWeekendMinutes >= 300;
  const dueAbs =
    !state.annotation.submitted && state.annotation.dueDay !== null
      ? toAbsoluteMinute(state.annotation.dueDay, state.annotation.dueMinute ?? 480)
      : null;

  // Compute remaining awake slack until annotation due (for deadline feasibility)
  let availableSlackUntilDue = 9999;
  if (dueAbs !== null && annMinutesNeeded > 0) {
    const horizonDue = Math.max(nowMin, dueAbs);
    const totalAwakeWindow = Math.max(0, horizonDue - nowMin);
    const daysSpanned = Math.max(0, getDayIndex(horizonDue) - curDay);
    const sleepOverhead = daysSpanned * 540; // ~9h off-schedule night block
    let blockedByCommitments = 0;
    for (const ev of [...upcomingClasses, ...upcomingFixed]) {
      if (ev.absStartMinute < horizonDue) {
        blockedByCommitments += ev.durationMinutes;
      }
    }
    availableSlackUntilDue = Math.max(
      0,
      totalAwakeWindow - sleepOverhead - blockedByCommitments - Math.round(estimatedTravelBufferMinutes * 0.5)
    );
  }

  // Evaluate free-time feasibility for today [nowMin, todaySleepAbs]
  const freeTarget = Math.max(0, state.autopilot.reserveFreeMinutes ?? 120);
  const freeMode = state.autopilot.freeTimeMode ?? 'continuous';
  const todayFreeBeforeWork = computeFreeWindows(nowMin, todaySleepAbs, todayBusyIntervals);

  // Required work today = minimum daily chunk to avoid missing 72h deadline
  let urgentWorkTodayMin = 0;
  if (dueAbs !== null && annMinutesNeeded > 0) {
    const hoursToDue = (dueAbs - nowMin) / 60;
    if (hoursToDue <= 24) urgentWorkTodayMin = annMinutesNeeded;
    else if (busyWeekendAhead) urgentWorkTodayMin = Math.min(annMinutesNeeded, 180);
    else urgentWorkTodayMin = Math.min(annMinutesNeeded, 120);
  }
  const todayLargestAfterUrgent = Math.max(0, todayFreeBeforeWork.largestGap - urgentWorkTodayMin);
  const todayTotalAfterUrgent = Math.max(0, todayFreeBeforeWork.totalFree - urgentWorkTodayMin);

  const currentMod = getMinuteOfDay(nowMin);
  const actualAvail = freeMode === 'continuous' ? todayLargestAfterUrgent : todayTotalAfterUrgent;
  const remainingTillSleepWindow = sleepBefore - currentMod;
  const hasRemainingCommitmentsOrWork = todayBusyIntervals.length > 0 || urgentWorkTodayMin > 0;
  const freeTimeFeasible =
    currentMod >= sleepBefore ||
    currentMod < 360 ||
    actualAvail >= freeTarget ||
    (remainingTillSleepWindow < freeTarget && !hasRemainingCommitmentsOrWork);

  const deadlineFeasible = annMinutesNeeded <= availableSlackUntilDue;

  if (!deadlineFeasible) {
    warnings.push(
      `未來 72 小時截止期限緊迫：作業仍需約 ${annMinutesNeeded} 分鐘，可用空檔僅 ${availableSlackUntilDue} 分鐘，建議立即親自處理或減少非必要行程`
    );
  }
  if (!freeTimeFeasible && freeTarget > 0) {
    warnings.push(
      `無法維持今日 ${freeTarget} 分鐘${freeMode === 'continuous' ? '連續' : '累計'}自由時間目標（扣除排程與必要作業後僅剩約 ${actualAvail} 分鐘）`
    );
  }
  if (busyWeekendAhead && (annMinutesNeeded > 0 || weekendAnnotationIssued)) {
    warnings.push('偵測到未來 72 小時週末含大型活動／會議，將提前於平日預留 Annotation 進度');
  }

  // Check energy readiness for an imminent long fixed event (>=180m) within 120m
  const imminentLong = upcomingFixed.find(
    (e) =>
      e.durationMinutes >= 180 &&
      e.absStartMinute >= nowMin &&
      e.absStartMinute - nowMin <= 120
  );
  if (imminentLong) {
    const segs = getSegmentsForLongEventDuration(imminentLong.durationMinutes);
    if (segs) {
      const sim = simulateLongSessionEnergy(state.player.energy, state.difficulty, segs);
      if (!sim.feasible) {
        warnings.push(
          `即將進入長時段行程「${imminentLong.title}」，需體力 ≥ ${sim.minStartEnergyRequired}（目前 ${state.player.energy}），將優先安排休息補給`
        );
      }
    }
  }

  const plannedQueue: Array<{ label: string; kind: string; minutes: number }> = [];
  if (urgentWorkTodayMin > 0) {
    plannedQueue.push({ label: `Annotation 作業預排 (${urgentWorkTodayMin}m)`, kind: 'deadline_prep', minutes: urgentWorkTodayMin });
  }
  if (munPaperNeeded > 0) {
    plannedQueue.push({ label: `MUN 立場文件預排 (${munPaperNeeded}m)`, kind: 'deadline_prep', minutes: munPaperNeeded });
  }
  for (const ev of [...upcomingFixed, ...upcomingClasses].sort((a, b) => a.absStartMinute - b.absStartMinute).slice(0, 4)) {
    plannedQueue.push({ label: `Day ${ev.day} · ${ev.title}`, kind: ev.kind, minutes: ev.durationMinutes });
  }

  return {
    horizonHours: 72,
    upcomingClassesCount: upcomingClasses.length,
    upcomingFixedCount: upcomingFixed.length,
    upcomingDeadlinesCount: upcomingDeadlines.length,
    upcomingManualStopsCount: upcomingManualStops.length,
    busyWeekendAhead,
    estimatedAnnotationMinutesNeeded: annMinutesNeeded + munPaperNeeded,
    estimatedTravelBufferMinutes,
    todayTotalFreeMinutes: todayTotalAfterUrgent,
    todayLargestContinuousGapMinutes: todayLargestAfterUrgent,
    freeTimeTargetMinutes: freeTarget,
    freeTimeFeasible,
    deadlineFeasible,
    warnings,
    plannedQueue: plannedQueue.slice(0, 6)
  };
}

export function computeNextAutopilotStep(state: GameState): AutopilotStepPlan {
  const horizonSummary = buildAutopilot72hPlan(state);
  const warnings = horizonSummary.warnings;
  const plannedQueue = horizonSummary.plannedQueue;

  const pause = (reason: string, label: string): AutopilotStepPlan => ({
    canRun: false,
    pauseReason: reason,
    stepType: null,
    label,
    warnings,
    horizonSummary,
    plannedQueue
  });

  if (state.worldlineEnded) {
    return pause('時間線已完結', '停止');
  }
  if (state.activeScene) {
    return pause('遇到劇情對話或選擇，已暫停交給玩家決定', '劇情等待中');
  }
  if (state.vocab.activeQuiz) {
    return pause('單字小遊戲進行中，Autopilot 暫停', '測驗等待中');
  }

  const day = getDayIndex(state.virtualMinute);
  const mod = getMinuteOfDay(state.virtualMinute);
  const events = getEventsForDay(state, day);

  // Stop on story / invitation / appointment requiring player choice, confirmation, or spending
  const urgentManual = events.find(
    (e) =>
      !state.calendar.settledEventIds.includes(e.id) &&
      !state.calendar.attendedEventIds.includes(e.id) &&
      !state.calendar.declinedEventIds.includes(e.id) &&
      evaluateCalendarRequires(state, e.requires) &&
      (e.kind === 'invitation' || e.kind === 'story' || e.kind === 'appointment') &&
      Math.abs(e.absStartMinute - state.virtualMinute) <= 30
  );
  if (urgentManual) {
    return pause(`遇見重要事件或邀請「${urgentManual.title}」，須由玩家親自確認`, urgentManual.title);
  }

  // Check if confirmed outing booking is due soon -> pause for player
  const dueBooking = state.bookings.find(
    (b) =>
      b.confirmed &&
      b.scheduledDay === day &&
      mod >= b.scheduledMinute - 30 &&
      mod <= b.scheduledMinute + 30
  );
  if (dueBooking) {
    return pause(`即將到達預約外出「${dueBooking.location}」，請玩家親自前往或改期`, dueBooking.location);
  }

  // Zero-time auto-submit if Annotation is already finished
  if (
    !state.annotation.submitted &&
    state.annotation.activeTaskId &&
    state.annotation.workMinutesDone >= state.annotation.baseWorkMinutes
  ) {
    return {
      canRun: true,
      pauseReason: null,
      stepType: 'submit_annotation',
      label: '繳交已完成的 Annotation 作業',
      warnings,
      horizonSummary,
      plannedQueue
    };
  }

  // Low energy -> free rest (always available even at 0 Energy & 0 cash)
  if (state.player.energy < 22) {
    return {
      canRun: true,
      pauseReason: null,
      stepType: 'rest',
      label: '免費小憩回復體力 (+15)',
      warnings,
      horizonSummary,
      plannedQueue
    };
  }

  // Check sleep deadline (default 23:00 / configurable)
  const sleepCutoff = Math.min(state.autopilot.sleepBeforeMinute || 1380, 1380);
  if (mod >= sleepCutoff || mod < 360) {
    return {
      canRun: true,
      pauseReason: null,
      stepType: 'sleep',
      label: '睡覺至明日 07:00',
      warnings,
      horizonSummary,
      plannedQueue
    };
  }

  // Imminent long fixed event energy pre-recovery check
  const nextLongFixed = events.find(
    (e) =>
      e.kind === 'fixed' &&
      isFixedEventActionable(state, e) &&
      !state.calendar.attendedEventIds.includes(e.id) &&
      !state.calendar.settledEventIds.includes(e.id) &&
      evaluateCalendarRequires(state, e.requires) &&
      e.durationMinutes >= 180 &&
      e.startMinute >= mod - 15 &&
      e.startMinute <= mod + 90
  );
  if (nextLongFixed) {
    const segs = getSegmentsForLongEventDuration(nextLongFixed.durationMinutes);
    if (segs) {
      const sim = simulateLongSessionEnergy(state.player.energy, state.difficulty, segs);
      if (!sim.feasible && state.player.energy < GAMEPLAY_CONFIG.player.energyMax) {
        return {
          canRun: true,
          pauseReason: null,
          stepType: 'rest',
          label: `為「${nextLongFixed.title}」休整補體力（需 ≥ ${sim.minStartEnergyRequired}）`,
          warnings,
          horizonSummary,
          plannedQueue
        };
      }
    }
  }

  // Current / imminent class (factoring in travel buffer)
  const curClass = events.find((e) => {
    if (e.kind !== 'class' || state.calendar.attendedEventIds.includes(e.id)) return false;
    const trv = estimateTravelMinutes(state.currentMapId, e.effectiveLocation ?? 'classroom');
    return mod >= e.startMinute - 10 - trv && mod <= e.startMinute + 15;
  });
  if (curClass) {
    return {
      canRun: true,
      pauseReason: null,
      stepType: 'attend_class',
      label: `上課：${curClass.title}`,
      event: curClass,
      warnings,
      horizonSummary,
      plannedQueue
    };
  }

  // Current / imminent fixed commitment (VEX lab / VEX match / MUN Day 1-2)
  const curFixed = events.find((e) => {
    if (
      e.kind !== 'fixed' ||
      !isFixedEventActionable(state, e) ||
      state.calendar.attendedEventIds.includes(e.id) ||
      state.calendar.settledEventIds.includes(e.id) ||
      !evaluateCalendarRequires(state, e.requires)
    ) {
      return false;
    }
    const trv = estimateTravelMinutes(state.currentMapId, e.effectiveLocation);
    return mod >= e.startMinute - 10 - trv && mod <= e.startMinute + 45;
  });
  if (curFixed) {
    return {
      canRun: true,
      pauseReason: null,
      stepType: 'attend_fixed',
      label: `出席排程：${curFixed.title}`,
      event: curFixed,
      warnings,
      horizonSummary,
      plannedQueue
    };
  }

  // Check next scheduled event gap today so we never overshoot an upcoming class/fixed/manual event
  const nextTodayEv = events.find(
    (e) =>
      e.kind !== 'free_window' &&
      e.kind !== 'notice' &&
      !state.calendar.settledEventIds.includes(e.id) &&
      !state.calendar.attendedEventIds.includes(e.id) &&
      !state.calendar.declinedEventIds.includes(e.id) &&
      evaluateCalendarRequires(state, e.requires) &&
      e.absStartMinute > state.virtualMinute
  );
  const gapToNextEv = nextTodayEv ? nextTodayEv.startMinute - mod : sleepCutoff - mod;

  // Priority urgent homework / busy weekend pre-staging / MUN paper deadline
  const annNeed = !state.annotation.submitted && Boolean(state.annotation.activeTaskId) && state.annotation.workMinutesDone < state.annotation.baseWorkMinutes;
  const dueAbs =
    state.annotation.dueDay !== null
      ? toAbsoluteMinute(state.annotation.dueDay, state.annotation.dueMinute ?? 480)
      : null;
  const hoursToAnnDue = dueAbs !== null ? (dueAbs - state.virtualMinute) / 60 : 999;

  if (
    annNeed &&
    gapToNextEv >= 30 &&
    (hoursToAnnDue <= 36 || horizonSummary.busyWeekendAhead || state.autopilot.priority === 'academic' || mod >= 960)
  ) {
    // Respect evening free-time reserve unless deadline <= 18h or busy weekend pre-staging
    const mustWorkNow = hoursToAnnDue <= 18 || horizonSummary.busyWeekendAhead;
    const dur: 30 | 60 = gapToNextEv >= 65 && state.player.energy >= 45 && hoursToAnnDue <= 24 ? 60 : 30;
    if (mustWorkNow || horizonSummary.todayLargestContinuousGapMinutes - dur >= horizonSummary.freeTimeTargetMinutes || mod < 1140) {
      return {
        canRun: true,
        pauseReason: null,
        stepType: 'annotation',
        label: `趕工 Annotation (${dur}m${horizonSummary.busyWeekendAhead ? ' · 週末備戰預做' : ''})`,
        durationMinutes: dur,
        warnings,
        horizonSummary,
        plannedQueue
      };
    }
  }

  // MUN paper prep ahead of Day 17 deadline / Day 20 conference (never blocks free-time if tight unless imminent)
  if (
    state.munState.registered &&
    (!state.munState.paperSubmitted || !state.munState.speechPracticed) &&
    day >= 8 &&
    day <= 19 &&
    gapToNextEv >= 60 &&
    (day >= 15 || state.autopilot.priority === 'vex_mun' || horizonSummary.todayTotalFreeMinutes >= horizonSummary.freeTimeTargetMinutes + 60)
  ) {
    return {
      canRun: true,
      pauseReason: null,
      stepType: 'mun_prep',
      label: state.munState.paperSubmitted ? 'MUN 雙代演講排練 (45m)' : '撰寫 MUN 立場文件 (60m)',
      warnings,
      horizonSummary,
      plannedQueue
    };
  }

  // Wait briefly if next scheduled event starts soon (<= 50m)
  if (nextTodayEv && gapToNextEv > 0 && gapToNextEv <= 50) {
    return {
      canRun: true,
      pauseReason: null,
      stepType: 'wait',
      label: `待機至下一行程（${nextTodayEv.title}，${gapToNextEv}m 後）`,
      event: nextTodayEv,
      durationMinutes: gapToNextEv,
      warnings,
      horizonSummary,
      plannedQueue
    };
  }

  // Protect configured daily free-time reserve (120m default) before evening fillers
  const remainingTillSleep = sleepCutoff - mod;
  const freeSlack = Math.min(remainingTillSleep, gapToNextEv);
  const priority = state.autopilot.priority ?? 'balanced';

  // Gaming priority prioritizes HSR daily once per day (if time allows)
  if (priority === 'gaming' && state.player.hsrDailyDoneDay !== day && freeSlack >= 60) {
    return {
      canRun: true,
      pauseReason: null,
      stepType: 'hsr_daily',
      label: '執行《崩鐵》每日任務 (60m)',
      warnings,
      horizonSummary,
      plannedQueue
    };
  }

  // If entering protected free-time window (e.g. evening after all urgent deadlines done),
  // preserve free-time gap instead of grinding until midnight!
  if (freeSlack <= horizonSummary.freeTimeTargetMinutes + 15) {
    if (remainingTillSleep <= 90) {
      return {
        canRun: true,
        pauseReason: null,
        stepType: 'sleep',
        label: '自由時間已保留，提早就寢休息至明日 07:00',
        warnings,
        horizonSummary,
        plannedQueue
      };
    }
    const waitChunk = Math.min(60, Math.max(15, remainingTillSleep - 60));
    return {
      canRun: true,
      pauseReason: null,
      stepType: 'wait',
      label: `保留每日自由時間（待機 ${waitChunk}m）`,
      durationMinutes: waitChunk,
      warnings,
      horizonSummary,
      plannedQueue
    };
  }

  // Otherwise choose player-configured priority filler (strictly free, non-romantic, non-spending)
  if (priority === 'social') {
    const schedules = getNpcSchedules(state);
    const localCandidate = schedules.find(
      (n) =>
        (CORE_ROMANCE_CANDIDATES as readonly string[]).includes(n.characterId) &&
        n.mapId === state.currentMapId &&
        (state.relationships[n.characterId as CharacterId]?.dailyGenericActionDay !== day ||
          state.relationships[n.characterId as CharacterId]?.dailyGenericActionCount < 2)
    );
    if (localCandidate) {
      return {
        canRun: true,
        pauseReason: null,
        stepType: 'social_chat',
        label: `同校自由閒聊：${localCandidate.displayName} (5m)`,
        targetCharacterId: localCandidate.characterId as CharacterId,
        warnings,
        horizonSummary,
        plannedQueue
      };
    }
  }

  if (priority === 'vex_mun' && gapToNextEv >= 65 && state.player.energy >= 35) {
    return {
      canRun: true,
      pauseReason: null,
      stepType: 'vex_prep',
      label: 'VEX 戰隊自主訓練 (60m)',
      warnings,
      horizonSummary,
      plannedQueue
    };
  }

  if (priority === 'balanced' && mod >= 1080 && state.player.hsrDailyDoneDay !== day && freeSlack - 60 >= horizonSummary.freeTimeTargetMinutes) {
    return {
      canRun: true,
      pauseReason: null,
      stepType: 'hsr_daily',
      label: '完成崩鐵每日任務 (60m)',
      warnings,
      horizonSummary,
      plannedQueue
    };
  }

  if ((priority === 'academic' || priority === 'balanced') && freeSlack - 30 >= horizonSummary.freeTimeTargetMinutes && state.player.energy >= 30) {
    return {
      canRun: true,
      pauseReason: null,
      stepType: 'secret_book',
      label: '自主複習讀書 (30m)',
      durationMinutes: 30,
      warnings,
      horizonSummary,
      plannedQueue
    };
  }

  const idleWait = Math.min(45, Math.max(15, freeSlack - horizonSummary.freeTimeTargetMinutes));
  return {
    canRun: true,
    pauseReason: null,
    stepType: 'wait',
    label: `自由調度時間（待機 ${idleWait}m）`,
    durationMinutes: idleWait,
    warnings,
    horizonSummary,
    plannedQueue
  };
}
