import { SCENES_BY_ID } from '@hsiabo/content';
import { getEventsForDay } from './calendar';
import { getDayIndex, getMinuteOfDay, getVirtualDateParts } from './clock';
import type { GameState } from './types';

export interface PhoneSceneTimeRule {
  /** Inclusive start minute of day (0..1439). If startMinute > endMinute, wraps across midnight. */
  startMinute?: number;
  /** Inclusive end minute of day (0..1439). */
  endMinute?: number;
  /** Allowed weekday indices (0=Sun..6=Sat). */
  allowedWeekdays?: number[];
  /** Require non-vacation school term. */
  requireSchoolTerm?: boolean;
  /** Minimum day index (1-based). */
  minDay?: number;
  /** Require a graded assessment completed today. */
  requirePostExam?: boolean;
}

/**
 * Time-of-day, meal-window, and weekday realism constraints for pooled phone/group-chat scenes.
 * Scenes without a dedicated window still respect quiet hours and availability.
 */
export const PHONE_SCENE_CONSTRAINTS: Record<string, PhoneSceneTimeRule> = {
  // --- Lunch / Midday meal ---
  'boys.normal.01': {
    startMinute: 690,
    endMinute: 760,
    allowedWeekdays: [1, 2, 3, 4, 5],
    requireSchoolTerm: true
  },
  'boys.expansion.01': {
    startMinute: 690,
    endMinute: 760,
    allowedWeekdays: [1, 2, 3, 4, 5],
    requireSchoolTerm: true
  },
  'exp3.ngplus.boys.01': {
    startMinute: 690,
    endMinute: 760,
    allowedWeekdays: [1, 2, 3, 4, 5],
    requireSchoolTerm: true
  },

  // --- Morning / Early arrival ---
  'exp3.group.010': {
    startMinute: 390,
    endMinute: 479,
    allowedWeekdays: [1, 2, 3, 4, 5],
    requireSchoolTerm: true
  },
  'exp3.ngplus.big_j.02': {
    startMinute: 360, // 06:00
    endMinute: 630 // 10:30
  },

  // --- School hours / Campus-day chatter ---
  'exp3.group.044': {
    startMinute: 450, // 07:30
    endMinute: 930, // 15:30
    allowedWeekdays: [1, 2, 3, 4, 5],
    requireSchoolTerm: true
  },
  'exp3.group.008': {
    startMinute: 480, // 08:00
    endMinute: 1080, // 18:00
    allowedWeekdays: [1, 2, 3, 4, 5],
    requireSchoolTerm: true
  },
  'exp3.group.012': {
    startMinute: 480,
    endMinute: 1260,
    allowedWeekdays: [1, 2, 3, 4, 5],
    requireSchoolTerm: true
  },
  'exp3.group.014': {
    startMinute: 660, // 11:00
    endMinute: 1260 // 21:00
  },
  'exp3.group.021': {
    startMinute: 510, // 08:30
    endMinute: 1110, // 18:30
    allowedWeekdays: [1, 2, 3, 4, 5],
    requireSchoolTerm: true
  },
  'exp3.group.033': {
    startMinute: 480, // 08:00
    endMinute: 1080, // 18:00
    allowedWeekdays: [1, 2, 3, 4, 5],
    requireSchoolTerm: true
  },
  'boys.expansion.11': {
    startMinute: 480,
    endMinute: 1080,
    allowedWeekdays: [1, 2, 3, 4, 5],
    requireSchoolTerm: true
  },

  // --- Afternoon / Post-lunch nap ---
  'exp3.group.023': {
    startMinute: 770,
    endMinute: 950,
    allowedWeekdays: [1, 2, 3, 4, 5],
    requireSchoolTerm: true
  },
  'exp3.ngplus.jj.05': {
    startMinute: 720, // 12:00
    endMinute: 1080 // 18:00
  },

  // --- Before afternoon ("我下午手機可能不看") ---
  'exp3.daily.gia.17': {
    startMinute: 420,
    endMinute: 750
  },

  // --- Before evening ("今晚...", "晚上再回你") ---
  'gia.stage.relationship.01': {
    startMinute: 360, // 06:00
    endMinute: 1050 // 17:30
  },
  'exp3.daily.qvb.24': {
    startMinute: 950,
    endMinute: 1230
  },
  'exp3.daily.jj.18': {
    startMinute: 950,
    endMinute: 1170
  },
  'big_j.stage.mutual_interest.01': {
    startMinute: 960,
    endMinute: 1260
  },

  // --- General mealtime ("出去吃飯", "哪裡有吃的") ---
  'melody.stage.relationship.02': {
    startMinute: 660, // 11:00
    endMinute: 1230 // 20:30
  },
  'jj.stage.acquaintances.02': {
    startMinute: 630, // 10:30
    endMinute: 1230 // 20:30
  },

  // --- Evening / Dinner / Commute home ---
  'exp3.group.035': {
    startMinute: 1020,
    endMinute: 1200
  },
  'exp3.daily.big_j.09': {
    startMinute: 960,
    endMinute: 1260
  },
  'exp3.group.034': {
    startMinute: 960,
    endMinute: 1350,
    allowedWeekdays: [1, 2, 3, 4, 5],
    requireSchoolTerm: true
  },
  'exp3.mixed.036': {
    // Explicitly says "我九點" (21:00 TW / 22:00 JP) and asks about dinner
    startMinute: 1260,
    endMinute: 1269
  },
  'exp3.mixed.043': {
    startMinute: 1020, // 17:00
    endMinute: 1439 // 23:59
  },

  // --- Late night / Bedtime / Goodnight ---
  'exp3.daily.jj.26': {
    startMinute: 1290,
    endMinute: 150
  },
  'exp3.daily.big_j.25': {
    startMinute: 1290,
    endMinute: 150
  },
  'exp3.daily.gia.26': {
    startMinute: 1290,
    endMinute: 150
  },
  'melody.stage.relationship.01': {
    startMinute: 1290, // 21:30
    endMinute: 210 // 03:30
  },
  'exp3.mixed.045': {
    startMinute: 1290,
    endMinute: 120
  },
  'exp3.group.005': {
    startMinute: 1080,
    endMinute: 1370
  },
  'exp3.ngplus.boys.03': {
    startMinute: 1080,
    endMinute: 1370
  },

  // --- Next-day-is-school-day (Sun–Thu) ---
  'exp3.group.001': {
    startMinute: 900, // 15:00
    endMinute: 1439,
    allowedWeekdays: [0, 1, 2, 3, 4],
    requireSchoolTerm: true
  },
  'exp3.group.004': {
    startMinute: 960, // 16:00
    endMinute: 1439,
    allowedWeekdays: [0, 1, 2, 3, 4],
    requireSchoolTerm: true
  },
  'exp3.group.015': {
    startMinute: 720, // 12:00
    endMinute: 1439,
    allowedWeekdays: [0, 1, 2, 3, 4],
    requireSchoolTerm: true
  },
  'exp3.group.032': {
    startMinute: 900,
    endMinute: 1439,
    allowedWeekdays: [0, 1, 2, 3, 4],
    requireSchoolTerm: true
  },
  'exp3.group.039': {
    startMinute: 900,
    endMinute: 1439,
    allowedWeekdays: [0, 1, 2, 3, 4],
    requireSchoolTerm: true
  },
  'qvb.daily.03': {
    startMinute: 900,
    endMinute: 1439,
    allowedWeekdays: [0, 1, 2, 3, 4],
    requireSchoolTerm: true
  },
  'big_j.daily.02': {
    allowedWeekdays: [0, 1, 2, 3, 4],
    requireSchoolTerm: true
  },

  // --- Pre-Saturday plans (Mon–Fri) ---
  'boys.expansion.04': {
    allowedWeekdays: [1, 2, 3, 4, 5]
  },
  'exp3.group.038': {
    allowedWeekdays: [1, 2, 3, 4, 5],
    requireSchoolTerm: true
  },
  'exp3.ngplus.boys.06': {
    allowedWeekdays: [1, 2, 3, 4, 5]
  },

  // --- Post-exam / quiz chatter ---
  'exp3.group.045': {
    startMinute: 660, // 11:00
    endMinute: 1439,
    requirePostExam: true
  },
  'exp3.daily.qvb.23': {
    startMinute: 660,
    endMinute: 1439,
    requirePostExam: true
  },
  'exp3.ngplus.boys.08': {
    startMinute: 660,
    endMinute: 810,
    requirePostExam: true
  }
};

function isMinuteInWindow(minuteOfDay: number, startMinute: number, endMinute: number): boolean {
  if (startMinute <= endMinute) {
    return minuteOfDay >= startMinute && minuteOfDay <= endMinute;
  }
  // Wraps across midnight (e.g., 20:30..02:30)
  return minuteOfDay >= startMinute || minuteOfDay <= endMinute;
}

export function isPhoneSceneTimeConstrained(sceneId: string): boolean {
  return Boolean(PHONE_SCENE_CONSTRAINTS[sceneId]);
}

export function isPhoneSceneContextEligible(state: GameState, sceneId: string): boolean {
  const rule = PHONE_SCENE_CONSTRAINTS[sceneId];
  const actor = SCENES_BY_ID[sceneId]?.character;
  const tw = state.virtualMinute;
  const local = tw + ((actor === 'big_j' || actor === 'melody') && !sceneId.startsWith('exp3.mixed.') ? 60 : 0);
  const mod = getMinuteOfDay(local);
  const day = getDayIndex(tw);
  const parts = getVirtualDateParts(local);
  const night = getVirtualDateParts(local - (mod < 360 ? 1440 : 0));
  const late = night.weekdayIndex === 5 || night.weekdayIndex === 6 || night.isSchoolVacation;
  const until = (key: string) => Number(state.flags[key] ?? 0) > tw;
  if (actor && (until('sleep.' + actor) || until('busy.' + actor))) return false;
  if (sceneId.startsWith('exp3.mixed.') && (until('sleep.big_j') || until('sleep.melody') || until('sleep.mixed'))) return false;
  const cleared = state.player.hsrDailyDoneDay === day;
  switch (sceneId) {
    case 'exp3.arc.gia.05.06': case 'exp3.arc.jj.05.06': case 'exp3.arc.melody.05.06':
      return mod >= 1260;
    case 'exp3.arc.big_j.03.04': return mod >= 1140 && mod < 1380;
    case 'exp3.arc.melody.01.03': return !cleared && !parts.isWeekend && !parts.isSchoolVacation && !state.inJapan && mod >= 960;
    case 'exp3.arc.melody.03.01': case 'exp3.mixed.037': if (cleared) return false; break;
    case 'exp3.daily.melody.03': if (cleared) return false; break;
    case 'big_a.daily.01': if (getEventsForDay(state,day).filter(e=>e.kind==='deadline' && !state.calendar.settledEventIds.includes(e.id)).length !== 2 || state.annotation.submitted) return false; break;
    case 'melody.daily.01': if (!cleared) return false; break;
    case 'exp3.arc.big_a.02.04': if (!state.annotation.activeTaskId || state.annotation.submitted) return false; break;
    case 'qvb.stage.close_friends.01': if (state.flags.gradedExamDay !== day) return false; break;
    case 'exp3.daily.qvb.10': if (parts.isWeekend || parts.isSchoolVacation || mod < 600 || mod >= 720) return false; break;
    case 'exp3.daily.big_a.15': if (parts.isWeekend || parts.isSchoolVacation || mod < 950 || mod >= 1020) return false; break;
    case 'exp3.group.019': if (!getEventsForDay(state,day+1).some(e=>e.startMinute===660)) return false; break;
    case 'exp3.group.037': if (!getEventsForDay(state,day+1).some(e=>e.location==='vex_lab')) return false; break;
  }
  if (!rule) return mod >= 360 || mod < (late ? 90 : 30);
  if (rule.startMinute != null && rule.endMinute != null &&
    !isMinuteInWindow(mod,rule.startMinute,rule.endMinute)) return false;
  if (mod < 360 && (rule.startMinute == null || (rule.startMinute <= (rule.endMinute ?? 1440)) ||
      (!late && mod > 30) || (mod > 120 && !until('lateGamingUntil')))) return false;
  if (rule.allowedWeekdays && !rule.allowedWeekdays.includes(parts.weekdayIndex)) return false;
  if (rule.requireSchoolTerm && parts.isSchoolVacation) return false;
  if (rule.minDay && day < rule.minDay) return false;
  if (rule.requirePostExam && state.flags.gradedExamDay !== day) return false;
  const today = getEventsForDay(state, day);
  const tomorrow = getEventsForDay(state, day + 1).filter(e => e.kind === 'class');
  const classes = today.filter(e => e.kind === 'class');
  const attended = classes.filter(e => state.calendar.attendedEventIds.includes(e.id));
  const onCampus = classes.some(e => e.location === state.currentMapId) ||
    ['school_gate','corridor','courtyard','cafeteria','classroom','school_library','science_lab','vex_lab'].includes(state.currentMapId);
  const nextClass = classes.find(e => e.absStartMinute > tw);
  const hasTask = Boolean(state.annotation.activeTaskId && !state.annotation.submitted);
  if (rule.requireSchoolTerm && rule.allowedWeekdays?.includes(0) && !tomorrow.length) return false;
  if (rule.requireSchoolTerm && !rule.allowedWeekdays?.includes(0) && !classes.length) return false;
  if (['boys.normal.01','boys.expansion.01','exp3.ngplus.boys.01'].includes(sceneId))
    return onCampus && state.flags.lunchDay !== day;
  switch (sceneId) {
    case 'exp3.group.010': return onCampus;
    case 'exp3.group.044': return onCampus && !!nextClass && nextClass.absStartMinute - tw <= 5;
    case 'exp3.group.008': return state.currentMapId === 'classroom' || attended.length > 0;
    case 'exp3.group.012': return getEventsForDay(state,day+1).some(e => e.kind === 'deadline' && e.startMinute >= 720);
    case 'exp3.group.014': return until('photoUntil');
    case 'exp3.group.021': return attended.some(e => tw >= e.absEndMinute && tw - e.absEndMinute <= 15);
    case 'exp3.group.033': return onCampus && today.some(e => ['science_lab','vex_lab'].includes(e.location ?? '') && Math.abs(e.absStartMinute-tw) <= 30);
    case 'boys.expansion.11': return onCampus && !!nextClass;
    case 'exp3.group.023': return attended.length > 0;
    case 'exp3.ngplus.jj.05': return !today.some(e => e.sceneId?.startsWith('jj.') || e.location === 'mun_venue');
    case 'gia.stage.relationship.01': return parts.isWeekend && !today.some(e => e.location === 'vex_venue' || e.sceneId?.startsWith('gia.'));
    case 'melody.stage.relationship.02':
    case 'jj.stage.acquaintances.02':
      return ((mod >= 660 && mod <= 810) || (mod >= 1020 && mod <= 1230)) &&
        (actor !== 'jj' || today.some(e => e.location === state.currentMapId && (e.sceneId?.startsWith('jj.') || e.location === 'vex_venue')));
    case 'exp3.group.034': return !onCampus && attended.length > 0 && hasTask;
    case 'exp3.mixed.036': return !state.inJapan;
    case 'exp3.mixed.043': return hasTask && state.player.hsrDailyDoneDay !== day;
    case 'exp3.group.004': return tomorrow[0]?.subject === 'math';
    case 'exp3.group.015': return tomorrow.some(e => e.subject === 'english' && e.startMinute >= 720 && state.calendar.rescheduledOverrides[e.id]);
    case 'exp3.group.032':
    case 'exp3.group.039': return tomorrow.some(e => e.quiz);
    case 'qvb.daily.03': return hasTask && state.annotation.dueDay === day + 1;
    case 'big_j.daily.02': return mod >= 420 && mod <= 1350;
    case 'boys.expansion.04':
    case 'exp3.group.038':
    case 'exp3.ngplus.boys.06':
      return mod >= 420 && mod <= 1350 && !getEventsForDay(state,day+6-parts.weekdayIndex).some(e =>
        ['fixed','appointment'].includes(e.kind) && e.startMinute+e.durationMinutes > 720 && e.startMinute < 1080);
    default: return true;
  }
}

// Empty means busy. Never put an excluded scene back in the pool.
export function filterPhoneScenesByContext<T extends { id: string }>(state: GameState, scenes: T[]): T[] {
  return scenes.filter(s => isPhoneSceneContextEligible(state,s.id));
}
