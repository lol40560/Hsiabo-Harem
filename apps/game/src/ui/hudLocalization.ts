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

const CALENDAR_KIND_ZH: Record<string, string> = {
  class: '課程',
  fixed: '社團 / 賽事',
  story: '生活紀錄',
  appointment: '預約',
  invitation: '邀請',
  deadline: '截止',
  task_issued: '作業',
  opportunity: '校園活動',
  notice: '公告',
  free_window: '自由時段'
};

const SKILL_LABELS_ZH: Record<string, string> = {
  stem: '數理 STEM',
  english: '英文能力',
  social: '人際社交',
  robotics: '機器人實作',
  speaking: '演說表達',
  gaming: '電玩專注',
  discipline: '作息自律'
};

const KNOWN_EVENT_LABELS_ZH: Record<string, string> = {
  'First morning': '清晨起床',
  'School arrival': '到校集合',
  'First evening': '晚間回房整理',
  'Volume control': 'Pheona 的初遇',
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
  'Monthly VEX Check-in': '每月 VEX 戰隊檢查',
  'Review upcoming deadlines': '近期作業截稿檢視',
  'The Boys group outing offer': '男生群組假日出遊邀約',
  'Literature feedback': '文學課堂回饋',
  'QVB running gag': '午餐時的玩笑',
  'Corridor handouts': '走廊上的講義',
  'Handout in the corridor': '走廊上的講義',
  'Classroom reaction tutorial': '課堂眼神察看練習',
  'Black pen': '黑筆小插曲'
};

export function localizeSceneTitle(title: string): string {
  return KNOWN_EVENT_LABELS_ZH[title] ?? title;
}

export function localizeMapName(mapId: string): string {
  return ENRICHED_MAPS[mapId]?.labelZh ?? mapId;
}

export function localizeCalendarKind(kind: string): string {
  return CALENDAR_KIND_ZH[kind] ?? '行程';
}

export function localizeSkillName(skillKey: string): string {
  return SKILL_LABELS_ZH[skillKey] ?? skillKey;
}

export function isSpoilerCalendarEvent(
  state: GameState,
  ev: Pick<ResolvedCalendarEvent, 'id' | 'kind' | 'sceneId'>
): boolean {
  const allowedKnownIds = new Set(['d01.arrival']);
  if (ev.sceneId && state.completedScenes[ev.sceneId]) return false;
  if (state.calendar.attendedEventIds.includes(ev.id)) return false;
  if (state.calendar.acceptedInvitationIds.includes(ev.id)) return false;
  if (ev.kind === 'opportunity') return true;
  if (ev.kind === 'story' && !allowedKnownIds.has(ev.id)) return true;
  return false;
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

const RELATIONSHIP_STAGE_ZH: Record<string, string> = {
  strangers: '初識',
  acquaintances: '初識同學',
  casual_friends: '點頭之交',
  friends: '普通朋友',
  close_friends: '熟識好友',
  trusted_confidant: '知心好友',
  mutual_interest: '心動曖昧',
  dating: '交往中',
  estranged: '疏遠中',
  strained: '關係緊繃'
};

export function localizeRelationshipStage(stage: string): string {
  return RELATIONSHIP_STAGE_ZH[stage] ?? stage;
}

export interface PlayerFacingNextEvent {
  id: string;
  kind: ResolvedCalendarEvent['kind'];
  title: string;
  day: number;
  absStartMinute: number;
  startTimeText: string;
  remainingText: string;
  remainingMinutes: number;
  isOngoing: boolean;
  isUrgent: boolean;
  locationMapId: string | null;
  locationLabel: string | null;
}

/**
 * Returns the next known player-facing schedule commitment without spoiling
 * hidden/undiscovered optional story scenes.
 */
export function getPlayerFacingNextEvent(state: GameState): PlayerFacingNextEvent | null {
  const curDay = getDayIndex(state.virtualMinute);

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

      if (isSpoilerCalendarEvent(state, ev)) continue;

      if (ev.absStartMinute >= state.virtualMinute || ev.absEndMinute > state.virtualMinute) {
        const diff = Math.max(0, ev.absStartMinute - state.virtualMinute);
        const isOngoing = ev.absStartMinute < state.virtualMinute && ev.absEndMinute > state.virtualMinute;
        return {
          id: ev.id,
          kind: ev.kind,
          title: localizeEventTitle(ev),
          day: ev.day,
          absStartMinute: ev.absStartMinute,
          startTimeText: formatTimeHHMM(getMinuteOfDay(ev.startMinute)),
          remainingText: isOngoing ? '進行中' : formatRemainingVirtualMinutes(diff),
          remainingMinutes: diff,
          isOngoing,
          isUrgent: !isOngoing && diff <= 30,
          locationMapId: ev.effectiveLocation ?? null,
          locationLabel: ev.effectiveLocation ? localizeMapName(ev.effectiveLocation) : null
        };
      }
    }
  }
  return null;
}
