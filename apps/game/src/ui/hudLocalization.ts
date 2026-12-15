import {
  formatTimeHHMM,
  getDayIndex,
  getEventsForDay,
  getMinuteOfDay,
  evaluateCalendarRequires,
  type GameState,
  type ResolvedCalendarEvent
} from '@hsiabo/game-core';
import { ENRICHED_MAPS } from '../world/mapCatalog';

const SUBJECT_LABELS_ZH: Record<string, string> = {
  math: '數學課',
  english: '英文課',
  chemistry: '化學課',
  physics: '物理課',
  history: '歷史課',
  pe: '體育課',
  vocabulary: '英文單字課',
  study: '自習課'
};

const KNOWN_EVENT_LABELS_ZH: Record<string, string> = {
  'First morning': '清晨起床',
  'School arrival': '到校集合',
  'First evening': '晚間回房整理',
  'Lunch break': '午休自由時間',
  'VEX practice': 'VEX 社團集訓',
  'VEX Weekly Lab Practice': 'VEX 每週社團集訓',
  'Cross-school VEX scrimmage': '跨校 VEX 友誼賽',
  'Precompetition practice': 'VEX 賽前衝刺練習',
  'VEX regional competition': 'VEX 區域大賽',
  'VEX Regional Match': 'VEX 區域大賽',
  'Annotation assigned': '文學標註作業發布',
  'Weekly Annotation Assignment': '每週文學標註作業',
  'Annotation due': '文學標註作業截止',
  'Annotation Due': '文學標註作業截止',
  'MUN registration decision': 'MUN 雙人代表報名確認',
  'MUN registration closes': 'MUN 報名截止',
  'Position paper preparation': 'MUN 立場文件撰寫',
  'MUN position paper due': 'MUN 立場文件截稿',
  'Opening speech rehearsal': 'MUN 開幕演說排練',
  'MUN conference day 1': 'MUN 模擬聯合國議程（第一天）',
  'MUN conference day 2': 'MUN 模擬聯合國議程（第二天）',
  'Free Sunday / optional outings': '週日自由外出時間',
  'Monthly VEX Check-in': '每月 VEX 戰隊檢查'
};

export function localizeMapName(mapId: string): string {
  return ENRICHED_MAPS[mapId]?.labelZh ?? mapId;
}

export function localizeEventTitle(ev: Pick<ResolvedCalendarEvent, 'title' | 'kind' | 'subject'>): string {
  if (ev.kind === 'class') {
    const key = (ev.subject ?? ev.title).toLowerCase();
    return SUBJECT_LABELS_ZH[key] ?? ev.title;
  }
  return KNOWN_EVENT_LABELS_ZH[ev.title] ?? SUBJECT_LABELS_ZH[ev.title.toLowerCase()] ?? ev.title;
}

export function localizeAutopilotSuggestion(label: string): string {
  let out = label;
  for (const [eng, zh] of Object.entries(SUBJECT_LABELS_ZH)) {
    const re = new RegExp(`\\b${eng}\\b`, 'gi');
    out = out.replace(re, zh);
  }
  for (const [eng, zh] of Object.entries(KNOWN_EVENT_LABELS_ZH)) {
    if (out.includes(eng)) {
      out = out.replace(eng, zh);
    }
  }
  for (const [mapId, info] of Object.entries(ENRICHED_MAPS)) {
    const re = new RegExp(`\\b${mapId}\\b`, 'g');
    out = out.replace(re, info.labelZh);
  }
  return out;
}

export function formatRemainingVirtualMinutes(deltaMinutes: number): string {
  if (deltaMinutes <= 0) return '進行中';
  if (deltaMinutes < 60) return `${deltaMinutes} 分鐘後`;
  const h = Math.floor(deltaMinutes / 60);
  const m = deltaMinutes % 60;
  if (h < 24) {
    return m > 0 ? `${h} 小時 ${m} 分後` : `${h} 小時後`;
  }
  const d = Math.floor(h / 24);
  const remH = h % 24;
  return remH > 0 ? `${d} 天 ${remH} 小時後` : `${d} 天後`;
}

export interface PlayerFacingNextEvent {
  id: string;
  title: string;
  day: number;
  startTimeText: string;
  remainingText: string;
  remainingMinutes: number;
  isOngoing: boolean;
  isUrgent: boolean;
  locationLabel: string | null;
}

/**
 * Returns the next known player-facing schedule commitment without spoiling
 * hidden/undiscovered optional story scenes.
 */
export function getPlayerFacingNextEvent(state: GameState): PlayerFacingNextEvent | null {
  const curDay = getDayIndex(state.virtualMinute);
  const allowedKnownIds = new Set(['d01.arrival']);

  for (let d = curDay; d <= curDay + 3; d++) {
    const events = getEventsForDay(state, d);
    for (const ev of events) {
      if (ev.kind === 'free_window') continue;
      if (
        state.calendar.settledEventIds.includes(ev.id) ||
        state.calendar.attendedEventIds.includes(ev.id) ||
        state.calendar.declinedEventIds.includes(ev.id)
      ) {
        continue;
      }
      if (!evaluateCalendarRequires(state, ev.requires)) continue;

      // Spoiler guard: hide unrevealed optional story/opportunity events from the passive HUD chip
      const isHiddenOpportunity = ev.kind === 'opportunity';
      const isHiddenStory =
        ev.kind === 'story' &&
        !allowedKnownIds.has(ev.id) &&
        !(ev.sceneId && state.completedScenes[ev.sceneId]);
      if (isHiddenOpportunity || isHiddenStory) continue;

      if (ev.absStartMinute >= state.virtualMinute || ev.absEndMinute > state.virtualMinute) {
        const diff = Math.max(0, ev.absStartMinute - state.virtualMinute);
        const isOngoing = ev.absStartMinute < state.virtualMinute && ev.absEndMinute > state.virtualMinute;
        return {
          id: ev.id,
          title: localizeEventTitle(ev),
          day: ev.day,
          startTimeText: formatTimeHHMM(getMinuteOfDay(ev.startMinute)),
          remainingText: isOngoing ? '進行中' : formatRemainingVirtualMinutes(diff),
          remainingMinutes: diff,
          isOngoing,
          isUrgent: !isOngoing && diff <= 30,
          locationLabel: ev.effectiveLocation ? localizeMapName(ev.effectiveLocation) : null
        };
      }
    }
  }
  return null;
}
