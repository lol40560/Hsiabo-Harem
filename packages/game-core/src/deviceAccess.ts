import { getEventsForDay } from './calendar';
import { getDayIndex } from './clock';
import type { GameState } from './types';

export type DeviceContextKind = 'home' | 'school' | 'vex' | 'mun' | 'off_campus' | 'japan';
export type ComputerMode = 'home_desktop' | 'school_laptop';

export interface DeviceAccessStatus {
  context: DeviceContextKind;
  mapId: string;
  phone: {
    allowed: boolean;
    reason: string | null;
    policyStatus: 'allowed' | 'restricted_school' | 'unresolved_canonical';
    suggestedDevice: 'phone' | 'computer';
  };
  computer: {
    allowed: boolean;
    mode: ComputerMode;
    label: string;
    osName: string;
    reason: string | null;
    classInSession: boolean;
    activeClassTitle: string | null;
    messagingAllowed: boolean;
    policyStatus: 'allowed' | 'unavailable_location' | 'unresolved_canonical';
  };
}

const SCHOOL_ORDINARY_MAPS = new Set([
  'classroom',
  'corridor',
  'school_gate',
  'school_library',
  'cafeteria',
  'science_lab',
  'english_classroom',
  'sports_field',
  'courtyard'
]);

const VEX_MAPS = new Set(['vex_lab', 'vex_venue']);
const MUN_MAPS = new Set(['mun_venue']);
const HOME_MAPS = new Set(['bedroom']);
const JAPAN_MAPS = new Set(['japan_station', 'japan_street', 'japan_riverside']);

export function resolveDeviceContext(mapId: string, inJapan = false): DeviceContextKind {
  if (HOME_MAPS.has(mapId)) return 'home';
  if (VEX_MAPS.has(mapId)) return 'vex';
  if (MUN_MAPS.has(mapId)) return 'mun';
  if (SCHOOL_ORDINARY_MAPS.has(mapId)) return 'school';
  if (inJapan || JAPAN_MAPS.has(mapId)) return 'japan';
  return 'off_campus';
}

export function evaluateDeviceAccess(state: GameState): DeviceAccessStatus {
  const mapId = state.currentMapId;
  const context = resolveDeviceContext(mapId, state.inJapan);
  const day = getDayIndex(state.virtualMinute);
  const activeClass = getEventsForDay(state, day).find(
    (ev) =>
      ev.kind === 'class' &&
      !state.calendar.attendedEventIds.includes(ev.id) &&
      state.virtualMinute >= ev.absStartMinute &&
      state.virtualMinute < ev.absEndMinute
  );

  if (context === 'home') {
    return {
      context,
      mapId,
      phone: {
        allowed: true,
        reason: null,
        policyStatus: 'allowed',
        suggestedDevice: 'phone'
      },
      computer: {
        allowed: true,
        mode: 'home_desktop',
        label: '家用桌面電腦',
        osName: 'SakuraDesk OS',
        reason: null,
        classInSession: false,
        activeClassTitle: null,
        messagingAllowed: true,
        policyStatus: 'allowed'
      }
    };
  }

  if (context === 'school') {
    const mod = state.virtualMinute % 1440;
    const locked = mod >= 460 && mod < 950 && getEventsForDay(state, day).some(e => e.kind === 'class');
    return {
      context,
      mapId,
      phone: {
        allowed: !locked,
        reason: locked ? '上課日 07:40–15:50 手機收納，請於下課時使用 CampusBook。' : null,
        policyStatus: locked ? 'restricted_school' : 'allowed',
        suggestedDevice: locked ? 'computer' : 'phone'
      },
      computer: {
        allowed: true,
        mode: 'school_laptop',
        label: '校園隨身筆電',
        osName: 'CampusBook OS',
        reason: null,
        classInSession: Boolean(activeClass),
        activeClassTitle: activeClass ? activeClass.title : null,
        messagingAllowed: !activeClass,
        policyStatus: 'allowed'
      }
    };
  }

  if (context === 'vex') {
    return {
      context,
      mapId,
      phone: {
        allowed: true,
        reason: null,
        policyStatus: 'allowed',
        suggestedDevice: 'phone'
      },
      computer: {
        allowed: true,
        mode: 'school_laptop',
        label: '校園／社團筆電',
        osName: 'CampusBook OS',
        reason: null,
        classInSession: false,
        activeClassTitle: null,
        messagingAllowed: true,
        policyStatus: 'allowed'
      }
    };
  }

  if (context === 'mun') {
    // Design Freeze: MUN device rule explicitly unresolved; preserve canonical access without blanket restriction
    return {
      context,
      mapId,
      phone: {
        allowed: true,
        reason: null,
        policyStatus: 'unresolved_canonical',
        suggestedDevice: 'phone'
      },
      computer: {
        allowed: true,
        mode: 'school_laptop',
        label: '校園隨身筆電',
        osName: 'CampusBook OS',
        reason: null,
        classInSession: false,
        activeClassTitle: null,
        messagingAllowed: true,
        policyStatus: 'unresolved_canonical'
      }
    };
  }

  // off_campus or japan
  return {
    context,
    mapId,
    phone: {
      allowed: true,
      reason: null,
      policyStatus: 'allowed',
      suggestedDevice: 'phone'
    },
    computer: {
      allowed: false,
      mode: 'school_laptop',
      label: '筆電未連線',
      osName: 'CampusBook OS',
      reason:
        context === 'japan'
          ? '旅途中僅隨身攜帶手機，請使用隨身手機處理聯絡與行程。'
          : '目前位於校外街區，請使用隨身手機傳訊或查看行事曆。',
      classInSession: false,
      activeClassTitle: null,
      messagingAllowed: false,
      policyStatus: 'unavailable_location'
    }
  };
}

export function canUseMessagingOnDevice(
  state: GameState,
  device: 'phone' | 'computer'
): { allowed: boolean; reason: string | null } {
  const access = evaluateDeviceAccess(state);
  if (device === 'phone') {
    return { allowed: access.phone.allowed, reason: access.phone.reason };
  }
  if (!access.computer.allowed) {
    return { allowed: false, reason: access.computer.reason };
  }
  return { allowed: access.computer.messagingAllowed, reason: access.computer.messagingAllowed ? null : '上課中，請下課後再回覆。' };
}
