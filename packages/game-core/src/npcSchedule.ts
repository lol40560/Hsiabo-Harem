import {
  BRO_CHARACTER_IDS,
  CHARACTER_BY_ID,
  type CharacterId
} from '@hsiabo/content';
import { getDayIndex, getMinuteOfDay, getVirtualDateParts } from './clock';
import type { GameState, NpcScheduleInfo } from './types';

export function getNpcSchedules(state: GameState): NpcScheduleInfo[] {
  const mod = getMinuteOfDay(state.virtualMinute);
  const day = getDayIndex(state.virtualMinute);
  const parts = getVirtualDateParts(state.virtualMinute);

  const isSchoolDay = !parts.isSchoolVacation && !parts.isWeekend;
  const isMorningGate = isSchoolDay && mod >= 435 && mod <= 454; // 07:15-07:34
  const isMorningCorridor = isSchoolDay && mod >= 455 && mod <= 474; // 07:35-07:54
  const isSchoolHours = isSchoolDay && mod >= 475 && mod <= 950; // 07:55-15:50
  const isLunch = isSchoolHours && mod >= 720 && mod < 780; // 12:00-12:59
  const isAfterSchoolCorridor = isSchoolDay && mod > 950 && mod <= 970; // 15:51-16:10
  const isAfterSchoolLibrary = isSchoolDay && mod > 970 && mod <= 1040; // 16:11-17:20 (extended window)
  const isDismissalGate = isSchoolDay && mod > 1040 && mod <= 1080; // 17:21-18:00

  const isVexLabTime =
    !parts.isSchoolVacation && parts.weekdayIndex === 4 && mod >= 960 && mod <= 1110;
  const isVexScrimmage = day === 6 && mod >= 520 && mod <= 830;
  const isVexRegional =
    (day === 13 || (day > 30 && (day - 13) % 28 === 0)) && mod >= 470 && mod <= 1020;
  const isMunDays =
    (day === 20 || day === 21) && state.munState.registered && mod >= 470 && mod <= 1020;

  const isSaturdayMorningCafe =
    !state.inJapan && parts.weekdayIndex === 6 && mod >= 570 && mod < 810 && !isVexScrimmage && !isVexRegional;
  const isSaturdayAfternoonArcade =
    !state.inJapan && parts.weekdayIndex === 6 && mod >= 810 && mod <= 1080 && !isVexRegional;
  const isSundayMorningCafeOrPark =
    !state.inJapan && parts.weekdayIndex === 0 && mod >= 570 && mod < 810 && !isMunDays;
  const isSundayAfternoonPark =
    !state.inJapan && parts.weekdayIndex === 0 && mod >= 810 && mod <= 1080 && !isMunDays;

  const list: NpcScheduleInfo[] = [];

  // School classmates: qvb, big_c, big_a
  const schoolGirls: Array<{ id: CharacterId; cell: [number, number] }> = [
    { id: 'qvb', cell: [4, 2] },
    { id: 'big_c', cell: [6, 2] },
    { id: 'big_a', cell: [8, 2] }
  ];

  for (const g of schoolGirls) {
    let mapId: string | null = null;
    let cell: [number, number] | null = null;
    let pose = 'stand';
    let activityLabel = '校外日常行程（私人時間）';

    if (state.inJapan) {
      mapId = null;
      cell = null;
      activityLabel = '留在台北（可透過手機聯絡）';
    } else if (isLunch) {
      mapId = 'cafeteria';
      cell = [g.cell[0], 5];
      pose = 'sit';
      activityLabel = '在學生餐廳吃午餐';
    } else if (isMorningGate || isDismissalGate) {
      mapId = 'school_gate';
      cell = [g.cell[0], 6];
      pose = 'stand';
      activityLabel = isMorningGate ? '早自習前在校門口會合' : '放學在校門口準備離校';
    } else if (isMorningCorridor || isAfterSchoolCorridor) {
      mapId = 'corridor';
      cell = [g.cell[0], 5];
      pose = 'stand';
      activityLabel = '在教學樓走廊換堂／談天';
    } else if (isSchoolHours) {
      mapId = 'classroom';
      cell = g.cell;
      pose = 'sit';
      activityLabel = '在教室上課 / 課間休息';
    } else if (isAfterSchoolLibrary) {
      mapId = 'school_library';
      cell = [g.cell[0], 5];
      pose = 'stand';
      activityLabel = '放學後在圖書館自習／整理資料';
    } else if (isSaturdayMorningCafe && (g.id === 'qvb' || g.id === 'big_c')) {
      mapId = 'cafe';
      cell = g.id === 'qvb' ? [5, 5] : [7, 5];
      pose = 'sit';
      activityLabel = '週末上午在咖啡廳溫書聊天';
    } else if (isSaturdayAfternoonArcade && g.id === 'big_c') {
      mapId = 'arcade';
      cell = [6, 5];
      pose = 'stand';
      activityLabel = '週末下午在大型電玩場';
    } else if (isSundayMorningCafeOrPark && g.id === 'qvb') {
      mapId = 'cafe';
      cell = [6, 5];
      pose = 'sit';
      activityLabel = '週日上午在咖啡廳整理筆記';
    } else if ((isSundayMorningCafeOrPark || isSundayAfternoonPark) && g.id === 'big_a') {
      mapId = 'park';
      cell = [5, 5];
      pose = 'stand';
      activityLabel = '週末在市民公園散步放鬆';
    }

    // Active confirmed booking overrides free-time schedule
    const activeBooking = state.bookings.find(
      (b) =>
        b.confirmed &&
        b.character === g.id &&
        b.scheduledDay === day &&
        mod >= b.scheduledMinute - 120 &&
        mod <= b.scheduledMinute + Math.max(120, b.durationMinutes + 60)
    );
    if (activeBooking) {
      mapId = activeBooking.location;
      cell = [6, 5];
      pose = 'stand';
      activityLabel = `等待與 Hsiabo 赴約 (${activeBooking.location})`;
    }

    list.push({
      characterId: g.id,
      displayName: CHARACTER_BY_ID[g.id]?.displayName ?? g.id,
      mapId,
      cell,
      pose,
      activityLabel,
      availableForTalk: mapId === state.currentMapId,
      knownAvailabilityWindow: '平日 07:15–17:25 校園各區 / 週末定點與手機'
    });
  }

  // Gia & JJ (cross-school)
  for (const crossId of ['gia', 'jj'] as const) {
    let mapId: string | null = null;
    let cell: [number, number] | null = null;
    let activityLabel = '他校上課中（可透過手機聯絡）';

    if (state.inJapan) {
      mapId = null;
      cell = null;
      activityLabel = '留在台北（可透過手機聯絡）';
    } else if (isVexScrimmage || isVexRegional) {
      mapId = 'vex_venue';
      cell = crossId === 'gia' ? [10, 7] : [12, 7];
      activityLabel = '參與 VEX 跨校交流／比賽';
    } else if (crossId === 'jj' && isMunDays) {
      mapId = 'mun_venue';
      cell = [11, 8];
      activityLabel = 'MUN 模擬聯合國會場';
    } else if (
      crossId === 'jj' &&
      state.munState.registered &&
      (day === 10 || day === 17) &&
      mod >= 960 &&
      mod <= 1100
    ) {
      mapId = 'school_library';
      cell = [7, 5];
      activityLabel = '圖書館 MUN 雙人代表行前準備';
    } else if (isVexLabTime && crossId === 'gia') {
      mapId = 'vex_lab';
      cell = [7, 5];
      activityLabel = '跨校 VEX 技術交流';
    } else if (isSaturdayAfternoonArcade && crossId === 'jj') {
      mapId = 'arcade';
      cell = [8, 5];
      activityLabel = '週末在遊樂場輕鬆晃晃';
    } else if (isSundayAfternoonPark && crossId === 'jj') {
      mapId = 'park';
      cell = [8, 5];
      activityLabel = '週日下午在公園散步';
    } else if (isSaturdayMorningCafe && crossId === 'gia') {
      mapId = 'cafe';
      cell = [9, 5];
      activityLabel = '週六上午在街角咖啡廳休息';
    } else if (isSundayMorningCafeOrPark && crossId === 'jj') {
      mapId = 'cafe';
      cell = [9, 5];
      activityLabel = '週日上午在街角咖啡廳喝飲品';
    } else if (isSchoolDay && mod >= 990 && mod <= 1170) {
      if (crossId === 'jj') {
        const isCafeDay = parts.weekdayIndex === 1 || parts.weekdayIndex === 3 || parts.weekdayIndex === 5;
        mapId = isCafeDay ? 'cafe' : 'park';
        cell = [8, 5];
        activityLabel = isCafeDay ? '放學後在街角咖啡廳整理筆記／休息' : '放學後在市民公園散步放鬆';
      } else {
        const isCafeDay = parts.weekdayIndex === 1 || parts.weekdayIndex === 3 || parts.weekdayIndex === 5;
        mapId = isCafeDay ? 'cafe' : 'arcade';
        cell = [9, 5];
        activityLabel = isCafeDay ? '放學後在街角咖啡廳喝飲品' : '放學後逛逛街區電玩場';
      }
    }

    const activeBooking = state.bookings.find(
      (b) =>
        b.confirmed &&
        b.character === crossId &&
        b.scheduledDay === day &&
        mod >= b.scheduledMinute - 120 &&
        mod <= b.scheduledMinute + Math.max(120, b.durationMinutes + 60)
    );
    if (activeBooking) {
      mapId = activeBooking.location;
      cell = [7, 5];
      activityLabel = `跨校赴約 (${activeBooking.location})`;
    }

    list.push({
      characterId: crossId,
      displayName: CHARACTER_BY_ID[crossId]?.displayName ?? crossId,
      mapId,
      cell,
      pose: 'stand',
      activityLabel,
      availableForTalk: mapId === state.currentMapId,
      knownAvailabilityWindow:
        crossId === 'gia'
          ? '平日放學 16:30–19:30（咖啡廳／電玩場／週四實驗室）、週末與手機'
          : '平日放學 16:30–19:30（咖啡廳／公園）、週末與手機'
    });
  }

  // Big J & Melody (Japan / remote)
  for (const jpId of ['big_j', 'melody'] as const) {
    let mapId: string | null = null;
    let cell: [number, number] | null = null;
    let activityLabel = '目前在日本，透過手機／通話保持聯繫';
    if (state.inJapan) {
      mapId = jpId === 'big_j' ? 'japan_riverside' : 'japan_station';
      cell = [6, 5];
      activityLabel = '日本當地同行見面';
    }
    const activeBooking =
      state.inJapan &&
      state.bookings.find(
        (b) =>
          b.confirmed &&
          b.character === jpId &&
          b.scheduledDay === day &&
          Math.abs(mod - b.scheduledMinute) <= 60
      );
    if (activeBooking) {
      mapId = activeBooking.type === 'meetup' ? 'japan_station' : activeBooking.location === 'park' ? 'japan_riverside' : 'japan_street';
      cell = [6, 5];
      activityLabel = `日本約定見面 (${activeBooking.location})`;
    }

    list.push({
      characterId: jpId,
      displayName: CHARACTER_BY_ID[jpId]?.displayName ?? jpId,
      mapId,
      cell,
      pose: 'stand',
      activityLabel,
      availableForTalk: mapId === state.currentMapId,
      knownAvailabilityWindow: state.inJapan
        ? '日本旅遊期間可實體見面'
        : '遠端手機聊天，赴日後可實體見面'
    });
  }

  // 8 Bros
  BRO_CHARACTER_IDS.forEach((broId, idx) => {
    let mapId: string | null = null;
    let cell: [number, number] | null = null;
    let activityLabel = '校外休息';

    if (state.inJapan) {
      mapId = null;
      cell = null;
      activityLabel = '在台北各自活動（群組聯絡）';
    } else if (isLunch) {
      mapId = 'cafeteria';
      cell = [3 + (idx % 4) * 2, 7 + Math.floor(idx / 4)];
      activityLabel = '與男生群在餐廳吃午餐';
    } else if (isMorningGate && idx < 5) {
      mapId = 'school_gate';
      cell = [3 + idx * 2, 7];
      activityLabel = '早自習前在校門口聊天';
    } else if (isDismissalGate && idx === 4) {
      mapId = 'school_gate';
      cell = [5, 7];
      activityLabel = '放學在校門口集合';
    } else if ((isMorningCorridor || isAfterSchoolCorridor) && idx < 4) {
      mapId = 'corridor';
      cell = [3 + idx * 2, 7];
      activityLabel = '在走廊走動／聊天';
    } else if (isAfterSchoolLibrary && idx === 2) {
      mapId = 'school_library';
      cell = [9, 6];
      activityLabel = '在圖書館自習區';
    } else if (isSchoolHours) {
      mapId = 'classroom';
      cell = [2 + (idx % 4) * 2, 4 + Math.floor(idx / 4) * 2];
      activityLabel = '在教室座位上課';
    } else if (isVexLabTime && idx < 4) {
      mapId = 'vex_lab';
      cell = [3 + idx * 2, 6];
      activityLabel = 'VEX 社團集訓';
    } else if ((isVexScrimmage || isVexRegional) && idx < 4) {
      mapId = 'vex_venue';
      cell = [8 + idx * 2, 9];
      activityLabel = 'VEX 比賽隊友';
    }

    list.push({
      characterId: broId,
      displayName: CHARACTER_BY_ID[broId]?.displayName ?? broId,
      mapId,
      cell,
      pose: isSchoolHours ? 'sit' : 'stand',
      activityLabel,
      availableForTalk: mapId === state.currentMapId,
      knownAvailabilityWindow: '平日校內（校門／走廊／教室／餐廳／圖書館）／VEX'
    });
  });

  return list;
}
