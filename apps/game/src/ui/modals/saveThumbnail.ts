import { CHARACTER_BY_ID, SCENES_BY_ID } from '@hsiabo/content';
import { formatTimeHHMM, getDayIndex, getMinuteOfDay, getNpcSchedules } from '@hsiabo/game-core';
import type { SaveSlotRecord } from '@hsiabo/cloud-client';
import { ENRICHED_MAPS } from '../../world/mapCatalog';
import { localizeMapName } from '../hudLocalization';

export interface SaveSlotVisualMeta {
  bgKey: string;
  portraitKey: string | null;
  characterName: string | null;
  locationTitle: string;
  sceneTitle: string | null;
  dayIndex: number;
  timeText: string;
  savedAtLabel: string;
  difficultyLabel: string;
  isLegacyFallback: boolean;
  isReplayableBookmark: boolean;
  isEnded: boolean;
}

const MAP_BACKGROUND_FALLBACK: Record<string, { day: string; dusk?: string; night?: string }> = {
  bedroom: { day: 'backgrounds/vn/bedroom_morning.webp', night: 'backgrounds/vn/bedroom_night.webp' },
  classroom: { day: 'backgrounds/vn/classroom_morning.webp', dusk: 'backgrounds/vn/classroom_sunset.webp' },
  english_classroom: { day: 'backgrounds/vn/classroom_morning.webp', dusk: 'backgrounds/vn/classroom_sunset.webp' },
  science_lab: { day: 'backgrounds/vn/classroom_morning.webp', dusk: 'backgrounds/vn/classroom_sunset.webp' },
  corridor: { day: 'backgrounds/vn/school_corridor_day.webp' },
  school_gate: { day: 'backgrounds/vn/school_entrance_day.webp' },
  courtyard: { day: 'backgrounds/vn/school_entrance_day.webp' },
  sports_field: { day: 'backgrounds/vn/school_entrance_day.webp' },
  school_library: { day: 'backgrounds/vn/school_library_day.webp' },
  cafeteria: { day: 'backgrounds/vn/school_cafeteria_day.webp' },
  vex_lab: { day: 'backgrounds/vn/vex_lab_day.webp' },
  vex_venue: { day: 'backgrounds/vn/vex_venue_day.webp' },
  mun_venue: { day: 'backgrounds/vn/vex_venue_day.webp' },
  cafe: { day: 'backgrounds/vn/cafe_day.webp' },
  park: { day: 'backgrounds/vn/park_day.webp' },
  amusement_park: { day: 'backgrounds/vn/park_day.webp' },
  cinema: { day: 'backgrounds/vn/cinema_lobby_day.webp' },
  arcade: { day: 'backgrounds/vn/arcade_day.webp' },
  restaurant: { day: 'backgrounds/vn/restaurant_day.webp' },
  mall: { day: 'backgrounds/vn/restaurant_day.webp' },
  airport: { day: 'backgrounds/vn/japan_station_day.webp' },
  japan_station: { day: 'backgrounds/vn/japan_station_day.webp' },
  japan_street: { day: 'backgrounds/vn/japan_station_day.webp' },
  japan_riverside: { day: 'backgrounds/vn/japan_riverside_sunset.webp' }
};

export function resolveMapBackgroundKey(mapId: string | undefined, minuteOfDay: number): string {
  const entry = (mapId && MAP_BACKGROUND_FALLBACK[mapId]) || MAP_BACKGROUND_FALLBACK.bedroom;
  const hour = Math.floor(minuteOfDay / 60);
  if ((hour >= 19 || hour < 6) && entry.night) return entry.night;
  if (hour >= 16 && hour < 19 && entry.dusk) return entry.dusk;
  return entry.day;
}

export function formatLocalSaveTimestamp(iso?: string | null): string {
  if (!iso) return '已儲存';
  const dt = new Date(iso);
  if (Number.isNaN(dt.getTime())) return iso.slice(0, 16).replace('T', ' ');
  try {
    return new Intl.DateTimeFormat('zh-TW', {
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
      hour: '2-digit',
      minute: '2-digit',
      hour12: false
    }).format(dt);
  } catch {
    return iso.slice(0, 16).replace('T', ' ');
  }
}

export function resolveSaveSlotVisual(rec: SaveSlotRecord): SaveSlotVisualMeta {
  const gs = rec.state;
  const virtualMinute = gs?.virtualMinute ?? rec.virtualMinute ?? 420;
  const minuteOfDay = getMinuteOfDay(virtualMinute);
  const dayIndex = rec.dayIndex ?? getDayIndex(virtualMinute);
  const timeText = formatTimeHHMM(minuteOfDay);

  const mapId = gs?.currentMapId;
  const hasKnownMap = Boolean(mapId && ENRICHED_MAPS[mapId]);
  const locationTitle = mapId ? localizeMapName(mapId) : '日常時間線';

  const activeSceneDef = gs?.activeScene ? SCENES_BY_ID[gs.activeScene.sceneId] : undefined;
  const bgKey = activeSceneDef?.background || resolveMapBackgroundKey(mapId, minuteOfDay);

  let charId: string | null = activeSceneDef?.character ?? null;
  if (!charId && gs && mapId) {
    try {
      const copresent = getNpcSchedules(gs).find(
        (n) => n.mapId === mapId && !n.characterId.startsWith('bro_') && CHARACTER_BY_ID[n.characterId]?.hasPortrait
      );
      if (copresent) charId = copresent.characterId;
    } catch {
      // Legacy minimal states missing schedule fields gracefully skip portrait cameo
    }
  }

  const charDef = charId ? CHARACTER_BY_ID[charId] : undefined;
  const portraitKey = charDef?.hasPortrait ? `characters/${charDef.id}/vn/smile.png` : null;

  const diffRaw = gs?.difficulty;
  const difficultyLabel = diffRaw === 'easy' ? 'Easy' : diffRaw === 'hard' ? 'Hard' : 'Normal';
  const savedAtLabel = formatLocalSaveTimestamp(rec.updatedAtIso || gs?.updatedAtIso);

  return {
    bgKey,
    portraitKey,
    characterName: charDef?.displayName ?? null,
    locationTitle,
    sceneTitle: activeSceneDef?.title ?? null,
    dayIndex,
    timeText,
    savedAtLabel,
    difficultyLabel,
    isLegacyFallback: !gs?.lastSaveMeta || !hasKnownMap,
    isReplayableBookmark: Boolean(gs?.replayableBookmark),
    isEnded: Boolean(gs?.worldlineEnded)
  };
}
