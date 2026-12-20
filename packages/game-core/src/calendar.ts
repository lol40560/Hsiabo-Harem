import {
  BIRTHDAYS_CONFIG,
  CORE_ROMANCE_CANDIDATES,
  FIRST30_CALENDAR,
  GAMEPLAY_CONFIG,
  SPECIAL_RULES_CONFIG,
  type CalendarEventTemplate
} from '@hsiabo/content';
import {
  formatTimeHHMM,
  getDayIndex,
  getMinuteOfDay,
  getVirtualDateParts,
  toAbsoluteMinute
} from './clock';
import { resolveFlag } from './flags';
import { randomIntFromSeed } from './rng';
import type { ActionPreview, GameState } from './types';

export interface ResolvedCalendarEvent extends CalendarEventTemplate {
  day: number;
  absStartMinute: number;
  absEndMinute: number;
  effectiveLocation: string | null;
}

const TRAVEL_MINUTES_MATRIX: Record<string, number> = {
  // Within campus: 0 (cosmetic walk)
  campus: 0,
  // Home <-> Campus
  home_campus: 15,
  // City hubs
  city: 20,
  // Japan hubs
  japan: 15
};

function getLocationRegion(mapId: string): 'home' | 'campus' | 'city' | 'japan' {
  if (mapId === 'bedroom') return 'home';
  if (
    [
      'school_gate',
      'classroom',
      'corridor',
      'school_library',
      'cafeteria',
      'science_lab',
      'english_classroom',
      'vex_lab',
      'sports_field',
      'courtyard'
    ].includes(mapId)
  ) {
    return 'campus';
  }
  if (['japan_station', 'japan_street', 'japan_riverside'].includes(mapId)) {
    return 'japan';
  }
  return 'city';
}

export function estimateTravelMinutes(fromMapId: string, toMapId: string | null | undefined): number {
  if (!toMapId || fromMapId === toMapId) return 0;
  const r1 = getLocationRegion(fromMapId);
  const r2 = getLocationRegion(toMapId);
  if (r1 === 'campus' && r2 === 'campus') return TRAVEL_MINUTES_MATRIX.campus;
  if ((r1 === 'home' && r2 === 'campus') || (r1 === 'campus' && r2 === 'home')) {
    return TRAVEL_MINUTES_MATRIX.home_campus;
  }
  if (r1 === 'japan' && r2 === 'japan') return TRAVEL_MINUTES_MATRIX.japan;
  return TRAVEL_MINUTES_MATRIX.city;
}

export function evaluateCalendarRequires(state: GameState, requires?: string[]): boolean {
  if (!requires || requires.length === 0) return true;
  for (const req of requires) {
    if (req.startsWith('flag:')) {
      const flagKey = req.slice(5);
      if (resolveFlag(state, flagKey) !== true) return false;
    } else if (req.startsWith('scene_completed:')) {
      const sceneId = req.slice(16);
      if (!state.completedScenes[sceneId]) return false;
    } else if (req.startsWith('attended:')) {
      const eventId = req.slice(9);
      if (!state.calendar.attendedEventIds.includes(eventId)) return false;
    } else if (req === 'not_group_left') {
      if (resolveFlag(state, 'group_left') === true) return false;
    } else {
      return false;
    }
  }
  return true;
}

function generateRecurringEventsForDay(state: GameState, day: number): CalendarEventTemplate[] {
  const dayAbsStart = toAbsoluteMinute(day, 420);
  const parts = getVirtualDateParts(dayAbsStart);
  const events: CalendarEventTemplate[] = [];
  const dPrefix = `d${String(day).padStart(3, '0')}`;

  if (!parts.isSchoolVacation && !parts.isWeekend) {
    // Monday..Friday => weekdayIndex 1..5 => template index 0..4
    const tplIdx = parts.weekdayIndex - 1;
    const subjects = FIRST30_CALENDAR.weekTemplate.weekdaySubjects[tplIdx] ?? [];
    FIRST30_CALENDAR.weekTemplate.periodStarts.forEach((timeStr, idx) => {
      const [hh, mm] = timeStr.split(':').map(Number);
      const startMinute = hh * 60 + mm;
      const subject = subjects[idx] ?? 'study';
      const isVocabDay = (tplIdx === 2 || tplIdx === 4) && subject === 'vocabulary';
      events.push({
        id: `${dPrefix}.period${idx + 1}`,
        title: subject,
        kind: 'class',
        startMinute,
        durationMinutes: FIRST30_CALENDAR.weekTemplate.classDuration,
        location: 'classroom',
        subject,
        onMiss: 'attendance_penalty',
        quiz: isVocabDay,
        quizMinutesIncluded: isVocabDay ? 15 : 0
      });
    });

    events.push({
      id: `${dPrefix}.lunch_window`,
      title: 'Lunch break',
      kind: 'free_window',
      startMinute: 720,
      durationMinutes: 60,
      onMiss: 'none'
    });

    // Friday Annotation assignment issued at 16:00 (only if next Monday is still an active school day)
    if (parts.weekdayIndex === 5) {
      const nextMondayParts = getVirtualDateParts(toAbsoluteMinute(day + 3, 480));
      if (!nextMondayParts.isSchoolVacation) {
        events.push({
          id: `${dPrefix}.annotation`,
          title: 'Weekly Annotation Assignment',
          kind: 'task_issued',
          startMinute: 960,
          durationMinutes: 0,
          onMiss: 'none'
        });
      }
    }

    // Monday Annotation deadline at 08:00
    if (parts.weekdayIndex === 1) {
      events.push({
        id: `${dPrefix}.annotation_due`,
        title: 'Annotation Due',
        kind: 'deadline',
        startMinute: 480,
        durationMinutes: 0,
        onMiss: 'grade_partial_or_late'
      });
    }

    // Thursday VEX practice 16:15
    if (parts.weekdayIndex === 4) {
      events.push({
        id: `${dPrefix}.vex`,
        title: 'VEX Weekly Lab Practice',
        kind: 'fixed',
        startMinute: 975,
        durationMinutes: 120,
        location: 'vex_lab',
        onMiss: 'vex_morale_minus_8'
      });
    }
  }

  // Monthly VEX tournament on Saturdays every 4 weeks after Day 13
  if (day > 30 && (day - 13) % 28 === 0) {
    events.push({
      id: `${dPrefix}.vex_tournament`,
      title: 'VEX Regional Match',
      kind: 'fixed',
      startMinute: 480,
      durationMinutes: 540,
      location: 'vex_venue',
      onMiss: 'competition_missed'
    });
  }

  // Holidays
  for (const h of SPECIAL_RULES_CONFIG.holidays) {
    if (h.date === parts.mmdd) {
      events.push({
        id: `${dPrefix}.holiday_${h.sceneId}`,
        title: `節日活動 (${h.date})`,
        kind: 'opportunity',
        startMinute: 600,
        durationMinutes: 30,
        sceneId: h.sceneId,
        onMiss: 'none'
      });
    }
  }

  // Birthdays (disclosed NPCs or player)
  if (parts.mmdd === BIRTHDAYS_CONFIG.player) {
    events.push({
      id: `${dPrefix}.birthday_player`,
      title: 'Hsiabo 生日祝福',
      kind: 'opportunity',
      startMinute: 720,
      durationMinutes: 15,
      sceneId: SPECIAL_RULES_CONFIG.playerBirthdayScene,
      onMiss: 'none'
    });
  }
  for (const charId of CORE_ROMANCE_CANDIDATES) {
    const bday = (BIRTHDAYS_CONFIG.characters as Record<string, string>)[charId];
    if (bday === parts.mmdd && state.relationships[charId].birthdayDisclosed) {
      events.push({
        id: `${dPrefix}.birthday_${charId}`,
        title: `${charId} 生日訊息`,
        kind: 'opportunity',
        startMinute: 750,
        durationMinutes: 10,
        sceneId: `birthday.${charId}`,
        onMiss: 'none'
      });
    }
  }

  // Boys War 2 eligibility >= Day 90
  if (day >= 90 && resolveFlag(state, 'war2_ready') === true) {
    events.push({
      id: `${dPrefix}.boys_war2`,
      title: '男生群組危機 2',
      kind: 'opportunity',
      startMinute: 1200,
      durationMinutes: 15,
      sceneId: 'boys.war.02',
      requires: ['flag:war2_ready', 'not_group_left'],
      onMiss: 'none'
    });
  }

  // Midterm / Final exam week notice
  if ((parts.isMidtermWeek || parts.isFinalWeek) && parts.weekdayIndex === 1) {
    events.push({
      id: `${dPrefix}.exam_week`,
      title: parts.isMidtermWeek ? '期中評量週' : '期末評量週',
      kind: 'notice',
      startMinute: 460,
      durationMinutes: 0,
      sceneId: parts.isMidtermWeek ? 'special.midterm_week' : undefined,
      onMiss: 'none'
    });
  }

  return events;
}

export function getEventsForDay(state: GameState, day: number): ResolvedCalendarEvent[] {
  const authoredDay = FIRST30_CALENDAR.days.find((d) => d.day === day);
  const baseEvents: CalendarEventTemplate[] = authoredDay
    ? authoredDay.events
    : generateRecurringEventsForDay(state, day);

  const customForDay = state.calendar.customEvents.filter((e) => e.day === day);
  if (day === 40 && !state.inJapan) customForDay.push({
    id:'d40.ceremony',day,title:'學期結業式・班級合照',kind:'notice',startMinute:950,durationMinutes:0,
    location:'classroom',onMiss:'none'
  });
  const bookingEvents: CalendarEventTemplate[] = state.bookings
    .filter((b) => b.scheduledDay === day && b.confirmed)
    .map((b) => ({
      id: `booking.${b.id}`,
      title: `${b.character.toUpperCase()} · ${b.location}`,
      kind: 'appointment',
      startMinute: b.scheduledMinute,
      durationMinutes: b.durationMinutes,
      location: b.location,
      sceneId: b.sceneId,
      onMiss: 'none'
    }));

  const merged = [...baseEvents, ...customForDay, ...bookingEvents].map((ev) => {
    const override = state.calendar.rescheduledOverrides[ev.id];
    const effectiveDay = override ? override.newDay : day;
    const startMinute = override ? override.newMinute : ev.startMinute;
    const absStart = toAbsoluteMinute(effectiveDay, startMinute);
    return {
      ...ev,
      day: effectiveDay,
      startMinute,
      absStartMinute: absStart,
      absEndMinute: absStart + Math.max(0, ev.durationMinutes),
      effectiveLocation: ev.location ?? null
    };
  });

  // Include events rescheduled INTO this day from another day
  const movedIntoThisDay: ResolvedCalendarEvent[] = [];
  for (const [evId, ov] of Object.entries(state.calendar.rescheduledOverrides)) {
    if (ov.newDay === day && !merged.some((m) => m.id === evId)) {
      const srcAuth = FIRST30_CALENDAR.days
        .flatMap((d) => d.events)
        .find((e) => e.id === evId);
      if (srcAuth) {
        const absStart = toAbsoluteMinute(day, ov.newMinute);
        movedIntoThisDay.push({
          ...srcAuth,
          day,
          startMinute: ov.newMinute,
          absStartMinute: absStart,
          absEndMinute: absStart + Math.max(0, srcAuth.durationMinutes),
          effectiveLocation: srcAuth.location ?? null
        });
      }
    }
  }

  const onLeave = state.inJapan && day > (state.japanDepartDay ?? 0) && day < (state.japanReturnDay ?? Infinity);
  return [...merged.filter((m) => m.day === day), ...movedIntoThisDay].filter(e =>
    !onLeave || !['class','class_overlay','fixed','free_window'].includes(e.kind)).sort((a, b) => {
    if (a.absStartMinute !== b.absStartMinute) return a.absStartMinute - b.absStartMinute;
    return a.id.localeCompare(b.id);
  });
}

export function getUpcomingReminders(state: GameState): Array<{
  event: ResolvedCalendarEvent;
  tier: '7d' | '3d' | '1d' | '1h';
  minutesUntil: number;
}> {
  const curDay = getDayIndex(state.virtualMinute);
  const out: Array<{ event: ResolvedCalendarEvent; tier: '7d' | '3d' | '1d' | '1h'; minutesUntil: number }> = [];
  for (let d = curDay; d <= curDay + 7; d++) {
    for (const ev of getEventsForDay(state, d)) {
      if (ev.kind === 'free_window' || ev.kind === 'class') continue;
      if (state.calendar.settledEventIds.includes(ev.id) || state.calendar.attendedEventIds.includes(ev.id)) {
        continue;
      }
      if (!evaluateCalendarRequires(state, ev.requires)) continue;
      const diff = ev.absStartMinute - state.virtualMinute;
      if (diff < 0) continue;
      let tier: '7d' | '3d' | '1d' | '1h' | null = null;
      if (diff <= 60) tier = '1h';
      else if (diff <= 1440) tier = '1d';
      else if (diff <= 4320) tier = '3d';
      else if (diff <= 10080) tier = '7d';
      if (tier) out.push({ event: ev, tier, minutesUntil: diff });
    }
  }
  return out.slice(0, 12);
}

export function previewAction(
  state: GameState,
  params: {
    actionType: string;
    label: string;
    durationMinutes: number;
    targetMapId?: string | null;
    energyDelta: number;
    cashCostTwd?: number;
    useCardIfLowCash?: boolean;
    ignoreEnergyBlock?: boolean;
  }
): ActionPreview {
  const travelMinutes = estimateTravelMinutes(state.currentMapId, params.targetMapId);
  const totalMinutes = travelMinutes + Math.max(0, params.durationMinutes);
  const startMin = state.virtualMinute;
  const finishMin = startMin + totalMinutes;
  const cashNeed = params.cashCostTwd ?? 0;

  let cashCost = 0;
  let cardCost = 0;
  if (cashNeed > 0) {
    if (state.player.cashTwd >= cashNeed) {
      cashCost = cashNeed;
    } else if (
      params.useCardIfLowCash !== false &&
      !state.player.cardRestricted &&
      state.player.cardSpentThisMonthTwd + cashNeed <= GAMEPLAY_CONFIG.player.monthlyCardBudgetTwd
    ) {
      cardCost = cashNeed;
    }
  }

  const startDay = getDayIndex(startMin);
  const endDay = getDayIndex(finishMin);
  const conflicts: ActionPreview['conflicts'] = [];
  for (let d = startDay; d <= endDay; d++) {
    for (const ev of getEventsForDay(state, d)) {
      if (ev.kind === 'free_window' || ev.kind === 'notice') continue;
      if (state.calendar.attendedEventIds.includes(ev.id) || state.calendar.settledEventIds.includes(ev.id)) {
        continue;
      }
      if (!evaluateCalendarRequires(state, ev.requires)) continue;
      if (ev.absStartMinute > startMin && ev.absStartMinute < finishMin) {
        conflicts.push({
          eventId: ev.id,
          title: ev.title,
          startMinute: ev.absStartMinute,
          kind: ev.kind
        });
      }
    }
  }

  const warnings: string[] = [];
  if (conflicts.length > 0) {
    warnings.push(`此行動將跨過 ${conflicts.length} 個排程事件（${conflicts[0].title}）`);
  }
  if (cardCost > 0) {
    const afterCard = state.player.cardSpentThisMonthTwd + cardCost;
    if (afterCard >= GAMEPLAY_CONFIG.player.monthlyCardBudgetTwd * GAMEPLAY_CONFIG.player.cardWarningFraction) {
      warnings.push('模擬副卡本月花費將達 80% 警戒線！');
    }
  }

  let blockedReason: string | null = null;
  if (cashNeed > 0 && cashCost === 0 && cardCost === 0) {
    blockedReason = `現金與模擬副卡額度不足（需 NT$${cashNeed}）`;
  } else if (
    !params.ignoreEnergyBlock &&
    params.energyDelta < 0 &&
    state.player.energy < 10 &&
    Math.abs(params.energyDelta) > 5
  ) {
    blockedReason = '體力低於 10，無法執行高耗能行動，請先休息、進食或睡覺。';
  }

  return {
    actionType: params.actionType,
    label: params.label,
    durationMinutes: params.durationMinutes,
    travelMinutes,
    finishMinute: finishMin,
    energyDelta: params.energyDelta,
    cashCostTwd: cashCost,
    cardCostTwd: cardCost,
    conflicts,
    warnings,
    canExecute: blockedReason === null,
    blockedReason
  };
}

function applyMissHandler(
  state: GameState,
  ev: ResolvedCalendarEvent,
  notifications: string[]
): GameState {
  const onMiss = ev.onMiss ?? 'none';
  if (onMiss === 'none') return state;

  let next = { ...state };
  const isMajor = [
    'vex_morale_minus_8',
    'vex_morale_minus_10',
    'competition_missed',
    'grade_partial_or_late',
    'mun_teamwork_minus_10',
    'mun_readiness_minus_20',
    'mun_conference_missed'
  ].includes(onMiss);

  if (isMajor) {
    const prevCount = next.calendar.missedMajorCountByDay[ev.day] ?? 0;
    next.calendar = {
      ...next.calendar,
      missedMajorCountByDay: {
        ...next.calendar.missedMajorCountByDay,
        [ev.day]: prevCount + 1
      }
    };
  }

  switch (onMiss) {
    case 'attendance_penalty': {
      next.academicReview = {
        ...next.academicReview,
        attendanceMissedThisWeek: next.academicReview.attendanceMissedThisWeek + 1
      };
      next.player = {
        ...next.player,
        skills: {
          ...next.player.skills,
          discipline: Math.max(0, next.player.skills.discipline - 1)
        }
      };
      notifications.push(`缺席課程：${ev.title} (${formatTimeHHMM(ev.startMinute)})`);
      break;
    }
    case 'vex_morale_minus_8':
    case 'vex_morale_minus_10': {
      const pen = onMiss === 'vex_morale_minus_10' ? 10 : 8;
      next.resources = {
        ...next.resources,
        vex_morale: Math.max(0, next.resources.vex_morale - pen)
      };
      notifications.push(`錯過 VEX 行程「${ev.title}」，團隊士氣 -${pen}`);
      break;
    }
    case 'competition_missed': {
      next.resources = {
        ...next.resources,
        vex_morale: Math.max(0, next.resources.vex_morale - 15)
      };
      notifications.push(`缺席重大 VEX 賽事「${ev.title}」，士氣 -15`);
      break;
    }
    case 'grade_partial_or_late': {
      if (!next.annotation.submitted && !next.annotation.overdueApplied) {
        const completionPct = Math.min(1, next.annotation.workMinutesDone / Math.max(1, next.annotation.baseWorkMinutes));
        const rawScore = Math.round(
          Math.max(
            0,
            Math.min(
              100,
              completionPct * 40 + next.annotation.qualityScore * 0.4 + next.annotation.evidenceScore * 0.2 - 15
            )
          )
        );
        const nextHistory = [
          ...next.player.gradeHistory,
          {
            id: `grade_${ev.id}`,
            day: ev.day,
            subject: 'literature',
            score: rawScore,
            source: 'annotation' as const,
            note: '逾期自動部分結算（含一次遲交扣分）'
          }
        ];
        const avg = Math.round(
          (next.player.grades.average * 0.7 + rawScore * 0.3)
        );
        next.annotation = {
          ...next.annotation,
          overdueApplied: true,
          submitted: true
        };
        next.player = {
          ...next.player,
          grades: { ...next.player.grades, literature: rawScore, average: avg },
          gradeHistory: nextHistory
        };
        notifications.push(`Annotation 截止時間已過，已採部分繳交計分（${rawScore} 分，含遲交懲罰）`);
      }
      break;
    }
    case 'offer_expires_day_9': {
      if (next.virtualMinute < toAbsoluteMinute(9,1260)) break;
      next.flags = { ...next.flags, 'jj.mun_pending': false };
      notifications.push('JJ 的 MUN 雙人代表邀請已過期。');
      break;
    }
    case 'registration_closes_unconfirmed_only': {
      if (!next.munState.registered) {
        next.flags = { ...next.flags, 'jj.mun_pending': false };
        notifications.push('MUN 報名期限已截止。');
      }
      break;
    }
    case 'mun_teamwork_minus_10': {
      next.resources = {
        ...next.resources,
        mun_teamwork: Math.max(0, next.resources.mun_teamwork - 10)
      };
      notifications.push(`錯過 MUN 預約「${ev.title}」，MUN 團隊合作 -10`);
      break;
    }
    case 'mun_readiness_minus_20': {
      if (!next.munState.paperSubmitted) {
        next.resources = {
          ...next.resources,
          mun_readiness: Math.max(0, next.resources.mun_readiness - 20)
        };
        notifications.push('MUN 立場文件逾期未交，MUN 準備度 -20');
      }
      break;
    }
    case 'mun_conference_missed': {
      next.resources = {
        ...next.resources,
        mun_teamwork: Math.max(0, next.resources.mun_teamwork - 15),
        mun_readiness: Math.max(0, next.resources.mun_readiness - 15)
      };
      notifications.push(`缺席 MUN 會議日「${ev.title}」`);
      break;
    }
  }

  return next;
}

/**
 * Advances virtualMinute to targetMinute, processing every crossed day,
 * deadline, miss handler, task issue, allowance, monthly card reset, and weekly review
 * in strict chronological order.
 * Exact equality (finishMinute === deadlineMinute) treats action as finished BEFORE deadline miss.
 */
export function advanceClockWithBoundaries(
  state: GameState,
  targetMinute: number,
  options?: { justCompletedEventId?: string; skipEventsUntilMinute?: number }
): { state: GameState; notifications: string[]; triggeredNotices: string[] } {
  if (targetMinute <= state.virtualMinute) {
    return { state, notifications: [], triggeredNotices: [] };
  }

  let next = { ...state };
  const notifications: string[] = [];
  const triggeredNotices: string[] = [];
  const startDay = getDayIndex(state.virtualMinute);
  const endDay = getDayIndex(targetMinute);

  for (let d = startDay; d <= endDay; d++) {
    // Check monthly card reset & allowance & Japan return at strict crossing of start of new day
    const dayStartMinute = toAbsoluteMinute(d, 0);
    if (dayStartMinute > state.virtualMinute && dayStartMinute <= targetMinute) {
      const parts = getVirtualDateParts(dayStartMinute + 420);

      // Monthly card reset
      if (parts.monthIndexFromStart > next.player.cardMonthIndex) {
        next.player = {
          ...next.player,
          cardMonthIndex: parts.monthIndexFromStart,
          cardSpentThisMonthTwd: 0,
          cardRestricted: false
        };
        notifications.push('模擬副卡每月額度已重置（NT$5,000）。');
      }

      // Allowance delivery
      if (d >= next.player.nextAllowanceDay) {
        const [minA, maxA] = GAMEPLAY_CONFIG.player.allowanceTwd;
        const [minD, maxD] = GAMEPLAY_CONFIG.player.allowanceIntervalDays;
        const amount = randomIntFromSeed(next.rngSeed, next.rngCounter + d, minA, maxA);
        const interval = randomIntFromSeed(next.rngSeed, next.rngCounter + d + 99, minD, maxD);
        next.player = {
          ...next.player,
          cashTwd: next.player.cashTwd + amount,
          nextAllowanceDay: d + interval,
          walletHistory: [
            {
              id: `allowance_d${d}`,
              virtualMinute: dayStartMinute + 420,
              label: '家人發放零用錢',
              amountTwd: amount,
              method: 'allowance'
            },
            ...next.player.walletHistory.slice(0, 49)
          ]
        };
        notifications.push(`收到零用錢 NT$${amount}！`);
      }

      // Japan trip return check
      if (next.inJapan && next.japanReturnDay !== null && d >= next.japanReturnDay) {
        next.inJapan = false;
        next.japanDepartDay = null;
        next.japanReturnDay = null;
        next.japanPlanApproved = false;
        next.japanBudgetArranged = false;
        next.currentMapId = 'bedroom';
        next.playerCell = [1, 10];
        next.flags = {
          ...next.flags,
          japan_trip_completed: true
        };
        next.hsiabopedia = {
          ...next.hsiabopedia,
          japanTripsCompleted: next.hsiabopedia.japanTripsCompleted + 1
        };
        notifications.push('日本五日行程圓滿結束，已返抵家中！');
      }

      // Weekly academic review every 7 days
      if (parts.weekIndex > next.academicReview.lastReviewedWeek && d > 1) {
        const poor =
          next.player.grades.average < 60 || next.academicReview.attendanceMissedThisWeek >= 4;
        const nextConsec = poor ? next.academicReview.poorPeriodsConsecutive + 1 : 0;
        let warningDay = next.academicReview.warningIssuedDay;
        let recoveryDay = next.academicReview.recoveryDeadlineDay;
        let failureConfirmed = next.flags['academic_failure_confirmed'] === true;

        if (nextConsec >= 2 && warningDay === null) {
          warningDay = d;
          recoveryDay = d + GAMEPLAY_CONFIG.annotation.recoveryDays;
          notifications.push('學業與出席預警：請在 14 天補救期內拉回成績與出席率！');
        } else if (warningDay !== null && recoveryDay !== null && d >= recoveryDay) {
          if (poor) {
            failureConfirmed = true;
            next.flags = { ...next.flags, academic_failure_confirmed: true };
            notifications.push('補救期屆滿仍未改善，學業危機確認。');
          } else {
            warningDay = null;
            recoveryDay = null;
            notifications.push('已順利通過學業觀察期，警告解除！');
          }
        }

        next.academicReview = {
          poorPeriodsConsecutive: nextConsec,
          warningIssuedDay: warningDay,
          recoveryDeadlineDay: recoveryDay,
          attendanceMissedThisWeek: 0,
          attendanceTotalThisWeek: 0,
          lastReviewedWeek: parts.weekIndex
        };
        if (failureConfirmed) {
          next.flags = { ...next.flags, academic_failure_confirmed: true };
        }
      }
    }

    if (d === 40 && state.virtualMinute < toAbsoluteMinute(40,950) && targetMinute >= toAbsoluteMinute(40,950) && !next.inJapan) {
      const present = ['classroom','corridor','school_gate','school_library','sports_field','courtyard'].includes(next.currentMapId);
      if (present) next.flags = {...next.flags,photoUntil:toAbsoluteMinute(40,1040)};
      notifications.push(present ? '結業式後，全班在教室拍了張合照。週日再一起回顧這學期吧。' : '今天是結業式，週日將進入學期回顧。');
    }
    const dayEvents = getEventsForDay(next, d);
    for (const ev of dayEvents) {
      if (next.calendar.settledEventIds.includes(ev.id)) continue;
      if (options?.justCompletedEventId === ev.id) continue;

      const evalPoint =
        ev.kind === 'deadline' || ev.kind === 'task_issued' || ev.kind === 'notice'
          ? ev.absStartMinute
          : ev.absEndMinute;

      // Strict > for current action finish so exact equality (targetMinute === deadline) counts on time!
      const crossed =
        ev.kind === 'deadline'
          ? evalPoint < targetMinute && evalPoint >= state.virtualMinute
          : evalPoint <= targetMinute && evalPoint >= state.virtualMinute;

      // Also check if event happened before targetMinute (e.g. skipped over)
      const pastUnsettled =
        ev.kind === 'deadline'
          ? evalPoint < targetMinute
          : ev.absEndMinute < targetMinute || (ev.durationMinutes === 0 && ev.absStartMinute < targetMinute);

      if (!crossed && !pastUnsettled) continue;
      if (options?.skipEventsUntilMinute && evalPoint < options.skipEventsUntilMinute) continue;

      const reqMet = evaluateCalendarRequires(next, ev.requires);

      if (ev.kind === 'task_issued') {
        next.calendar = {
          ...next.calendar,
          settledEventIds: [...next.calendar.settledEventIds, ev.id]
        };
        if (reqMet) {
          next.annotation = {
            ...next.annotation,
            activeTaskId: ev.id,
            workMinutesDone: 0,
            baseWorkMinutes: GAMEPLAY_CONFIG.annotation.baseWorkMinutes,
            qualityScore: 50,
            evidenceScore: 50,
            dueDay: d + 3,
            dueMinute: 480,
            submitted: false,
            overdueApplied: false
          };
          notifications.push(`新作業發布：${ev.title}（週一 08:00 截止）`);
        }
        continue;
      }

      if (ev.kind === 'notice') {
        next.calendar = {
          ...next.calendar,
          settledEventIds: [...next.calendar.settledEventIds, ev.id]
        };
        if (reqMet) {
          triggeredNotices.push(ev.title);
          notifications.push(`日程提醒：${ev.title}`);
        }
        continue;
      }

      if (ev.kind === 'free_window') {
        next.calendar = {
          ...next.calendar,
          settledEventIds: [...next.calendar.settledEventIds, ev.id]
        };
        continue;
      }

      if (next.calendar.attendedEventIds.includes(ev.id) || next.calendar.declinedEventIds.includes(ev.id)) {
        next.calendar = {
          ...next.calendar,
          settledEventIds: [...next.calendar.settledEventIds, ev.id]
        };
        continue;
      }

      // Already satisfied deadlines/registrations must never be marked missed
      const alreadySatisfied =
        (ev.onMiss === 'grade_partial_or_late' && next.annotation.submitted) ||
        (ev.onMiss === 'mun_readiness_minus_20' && next.munState.paperSubmitted) ||
        (ev.onMiss === 'registration_closes_unconfirmed_only' && next.munState.registered);

      if (alreadySatisfied) {
        next.calendar = {
          ...next.calendar,
          settledEventIds: [...next.calendar.settledEventIds, ev.id],
          attendedEventIds: [...next.calendar.attendedEventIds, ev.id]
        };
        continue;
      }

      // If invitation wasn't accepted, handle expiry or ignore
      if (ev.kind === 'invitation' && !next.calendar.acceptedInvitationIds.includes(ev.id)) {
        next.calendar = {
          ...next.calendar,
          settledEventIds: [...next.calendar.settledEventIds, ev.id]
        };
        if (reqMet && ev.onMiss && ev.onMiss !== 'none') {
          next = applyMissHandler(next, ev, notifications);
        }
        continue;
      }

      // Mark settled and evaluate miss if requirements met
      next.calendar = {
        ...next.calendar,
        settledEventIds: [...next.calendar.settledEventIds, ev.id],
        missedEventIds:
          reqMet && ev.onMiss && ev.onMiss !== 'none'
            ? [...next.calendar.missedEventIds, ev.id]
            : next.calendar.missedEventIds
      };

      if (reqMet) {
        next = applyMissHandler(next, ev, notifications);
      }
    }
  }

  // Update virtualMinute & daySummary
  const newDay = getDayIndex(targetMinute);
  if (newDay !== next.daySummary.day) {
    next.daySummary = {
      day: newDay,
      eventsAttended: [],
      eventsMissed: [],
      notes: notifications.slice(0, 6),
      lastDreamSceneId: null
    };
  } else if (notifications.length > 0) {
    next.daySummary = {
      ...next.daySummary,
      notes: [...next.daySummary.notes, ...notifications].slice(-12)
    };
  }

  next.virtualMinute = targetMinute;
  next.calendar = {
    ...next.calendar,
    lastEvaluatedMinute: targetMinute
  };

  return { state: next, notifications, triggeredNotices };
}

export function getNextCalendarChip(state: GameState): ResolvedCalendarEvent | null {
  const curDay = getDayIndex(state.virtualMinute);
  for (let d = curDay; d <= curDay + 3; d++) {
    const events = getEventsForDay(state, d);
    for (const ev of events) {
      if (ev.kind === 'free_window') continue;
      if (state.calendar.settledEventIds.includes(ev.id) || state.calendar.attendedEventIds.includes(ev.id)) {
        continue;
      }
      if (!evaluateCalendarRequires(state, ev.requires)) continue;
      if (ev.absStartMinute >= state.virtualMinute || ev.absEndMinute > state.virtualMinute) {
        return ev;
      }
    }
  }
  return null;
}

export function getTimeOfDayGreeting(minuteOfDay: number): string {
  const mod = getMinuteOfDay(minuteOfDay);
  if (mod < 720) return '上午';
  if (mod < 1080) return '下午';
  return '晚間';
}
