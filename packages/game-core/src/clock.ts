export const MINUTES_PER_DAY = 1440;
export const WAKE_MINUTE = 420; // 07:00
const EPOCH_MS = Date.UTC(2027, 2, 1); // 2027-03-01 (Monday) internal Gregorian arithmetic anchor only

const WEEKDAY_LABELS_ZH = ['週日', '週一', '週二', '週三', '週四', '週五', '週六'];
const WEEKDAY_LABELS_EN = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];

export function getDayIndex(virtualMinute: number): number {
  return Math.floor(Math.max(0, virtualMinute) / MINUTES_PER_DAY) + 1;
}

export function getMinuteOfDay(virtualMinute: number): number {
  const m = Math.max(0, virtualMinute) % MINUTES_PER_DAY;
  return m;
}

export function toAbsoluteMinute(dayIndex: number, minuteOfDay: number): number {
  return (Math.max(1, dayIndex) - 1) * MINUTES_PER_DAY + minuteOfDay;
}

export interface VirtualDateParts {
  dayIndex: number;
  academicYear: number;
  month: number;
  dayOfMonth: number;
  mmdd: string;
  weekdayIndex: number; // 0=Sun..6=Sat
  weekdayZh: string;
  weekdayEn: string;
  isWeekend: boolean;
  monthIndexFromStart: number;
  weekIndex: number; // 1-based week
  cycleWeek: number; // 1..52
  semesterPhase: 'term1' | 'vacation1' | 'term2' | 'vacation2';
  phaseLabelZh: string;
  isMidtermWeek: boolean;
  isFinalWeek: boolean;
  isSchoolVacation: boolean;
}

export function getVirtualDateParts(virtualMinute: number): VirtualDateParts {
  const dayIndex = getDayIndex(virtualMinute);
  const dt = new Date(EPOCH_MS + (dayIndex - 1) * 86400_000);
  const yearOffset = dt.getUTCFullYear() - 2027;
  const academicYear = Math.max(1, yearOffset + 1);
  const month = dt.getUTCMonth() + 1;
  const dayOfMonth = dt.getUTCDate();
  const mmdd = `${String(month).padStart(2, '0')}-${String(dayOfMonth).padStart(2, '0')}`;
  const weekdayIndex = dt.getUTCDay();
  const isWeekend = weekdayIndex === 0 || weekdayIndex === 6;

  // 52-week academic cycle independent of civil calendar drift
  const weekIndex = Math.floor((dayIndex - 1) / 7) + 1;
  const cycleWeek = ((weekIndex - 1) % 52) + 1;
  let semesterPhase: VirtualDateParts['semesterPhase'] = 'term1';
  let phaseLabelZh = '上學期';
  if (cycleWeek <= 18) {
    semesterPhase = 'term1';
    phaseLabelZh = '第一學期';
  } else if (cycleWeek <= 24) {
    semesterPhase = 'vacation1';
    phaseLabelZh = '學期中長假';
  } else if (cycleWeek <= 42) {
    semesterPhase = 'term2';
    phaseLabelZh = '第二學期';
  } else {
    semesterPhase = 'vacation2';
    phaseLabelZh = '學年長假';
  }

  const phaseWeek =
    semesterPhase === 'term1'
      ? cycleWeek
      : semesterPhase === 'term2'
      ? cycleWeek - 24
      : 0;

  const isSchoolVacation = semesterPhase === 'vacation1' || semesterPhase === 'vacation2';
  const monthIndexFromStart = (dt.getUTCFullYear() - 2027) * 12 + (month - 3);

  return {
    dayIndex,
    academicYear,
    month,
    dayOfMonth,
    mmdd,
    weekdayIndex,
    weekdayZh: WEEKDAY_LABELS_ZH[weekdayIndex],
    weekdayEn: WEEKDAY_LABELS_EN[weekdayIndex],
    isWeekend,
    monthIndexFromStart,
    weekIndex,
    cycleWeek,
    semesterPhase,
    phaseLabelZh,
    isMidtermWeek: !isSchoolVacation && phaseWeek === 9,
    isFinalWeek: !isSchoolVacation && phaseWeek === 18,
    isSchoolVacation
  };
}

export function formatTimeHHMM(minuteOfDay: number): string {
  const m = ((minuteOfDay % MINUTES_PER_DAY) + MINUTES_PER_DAY) % MINUTES_PER_DAY;
  const h = Math.floor(m / 60);
  const min = m % 60;
  return `${String(h).padStart(2, '0')}:${String(min).padStart(2, '0')}`;
}

export function getDisplayClock(virtualMinute: number, inJapan: boolean): {
  timeText: string;
  dateText: string;
  timezoneLabel: string;
  parts: VirtualDateParts;
} {
  const offset = inJapan ? 60 : 0;
  const displayMinute = virtualMinute + offset;
  const parts = getVirtualDateParts(displayMinute);
  const mod = getMinuteOfDay(displayMinute);
  return {
    timeText: formatTimeHHMM(mod),
    dateText: `Year ${parts.academicYear} · ${parts.month}月${parts.dayOfMonth}日 ${parts.weekdayZh}`,
    timezoneLabel: inJapan ? 'JST (+1h 顯示)' : 'GMT+8',
    parts
  };
}

/**
 * Sleep wakes at upcoming 07:00.
 * If before 07:00 (e.g. 01:30 after midnight), wakes at today's 07:00.
 * Otherwise wakes at tomorrow's 07:00.
 */
export function getNextWakeMinute(virtualMinute: number): number {
  const day = getDayIndex(virtualMinute);
  const mod = getMinuteOfDay(virtualMinute);
  if (mod < WAKE_MINUTE) {
    return toAbsoluteMinute(day, WAKE_MINUTE);
  }
  return toAbsoluteMinute(day + 1, WAKE_MINUTE);
}
