import { useState } from 'react';
import {
  estimateTravelMinutes,
  evaluateConditions,
  getCharacterStoryStatus,
  getDayIndex,
  getNpcSchedules
} from '@hsiabo/game-core';
import type { CharacterId } from '@hsiabo/content';
import { ArrowLeft, ArrowRight, List, Lock, MapPin, Plane } from 'lucide-react';
import { useGameStore } from '../../store/useGameStore';
import { ENRICHED_MAPS, type EnrichedMapData } from '../../world/mapCatalog';
import { getMapFeatureId, isFeatureUnlocked, type FeatureId } from '../featureGates';
import { getPlayerFacingNextEvent } from '../hudLocalization';
import './travel-map.css';

type Region = EnrichedMapData['region'];

const REGION_PAGES: Record<Region, { title: string; art: string }> = {
  home: { title: '居家區', art: './sakura_v/maps/map_home.jpg' },
  campus: { title: '校園生活圈', art: './sakura_v/maps/map_campus.jpg' },
  city: { title: '台北街區', art: './sakura_v/maps/map_taipei.jpg' },
  japan: { title: '日本行程', art: './sakura_v/maps/map_japan.jpg' }
};

// Coordinates are percentages of the corresponding illustrated region.
const LANDMARKS: Record<string, [number, number]> = {
  bedroom: [34, 55],
  school_gate: [15, 76], courtyard: [38, 64], classroom: [59, 23],
  corridor: [62, 40], english_classroom: [68, 53], science_lab: [84, 55],
  school_library: [35, 29], cafeteria: [86, 29], vex_lab: [62, 69], sports_field: [43, 85],
  cafe: [18, 65], park: [46, 46], cinema: [30, 57], arcade: [51, 66],
  restaurant: [28, 31], mall: [51, 28], amusement_park: [71, 51],
  vex_venue: [80, 76], mun_venue: [35, 83], airport: [81, 36],
  japan_station: [34, 33], japan_street: [65, 48], japan_riverside: [70, 77]
};

const PRIMARY_LANDMARK_NAMES: Record<string, string> = {
  bedroom: '房間',
  school_gate: '校門', courtyard: '中庭', classroom: '教室', school_library: '圖書館', sports_field: '操場',
  cafe: '咖啡廳', park: '公園', mall: '購物中心', amusement_park: '遊樂園', vex_venue: '競技會場', airport: '機場',
  japan_station: '車站', japan_street: '商店街', japan_riverside: '河畔步道'
};

const getRegionFeatureId = (r: Region): FeatureId | null =>
  r === 'city' ? 'city_map' : r === 'japan' ? 'japan_trip' : null;

const getLockedLabel = (mapId: string, fallback: string) => {
  if (mapId === 'vex_venue') return '活動會場';
  if (mapId === 'mun_venue') return '會議會場';
  return fallback;
};

export function MapModal() {
  const gameState = useGameStore((s) => s.gameState);
  const accountMeta = useGameStore((s) => s.accountMeta);
  const developerMode = useGameStore((s) => s.developerMode);
  const newUnlockedFeatures = useGameStore((s) => s.newUnlockedFeatures);
  const moveToMap = useGameStore((s) => s.moveToMap);
  const planOrDepartJapan = useGameStore((s) => s.planOrDepartJapan);
  const notifyLockedFeature = useGameStore((s) => s.notifyLockedFeature);
  const triggerFirstUseGuideIfNeeded = useGameStore((s) => s.triggerFirstUseGuideIfNeeded);

  const [region, setRegion] = useState<Region | null>(null);
  const [selectedMapId, setSelectedMapId] = useState<string | null>(null);
  const [showList, setShowList] = useState(false);
  if (!gameState) return null;

  const here = ENRICHED_MAPS[gameState.currentMapId];
  const currentDay = getDayIndex(gameState.virtualMinute);
  const nextEvent = getPlayerFacingNextEvent(gameState);
  const nextStopId = here?.id === 'bedroom' && !gameState.completedScenes['common.02']
    ? 'school_gate'
    : nextEvent?.day === currentDay ? nextEvent.locationMapId : null;
  const nextStop = nextStopId ? ENRICHED_MAPS[nextStopId] : undefined;
  const showNextStop = nextStop && nextStop.id !== here?.id && (nextStop.region !== 'japan' || gameState.inJapan);
  const regions = Object.keys(REGION_PAGES) as Region[];
  const destinations = Object.values(ENRICHED_MAPS).filter((map) => map.region === region);
  const selected = selectedMapId ? ENRICHED_MAPS[selectedMapId] : undefined;
  const isHere = selected?.id === here?.id;
  const selectedFeature = selected ? getMapFeatureId(selected.id, selected.region) : null;
  const selectedFeatureLocked = Boolean(
    selectedFeature && !isFeatureUnlocked(selectedFeature, gameState, accountMeta, developerMode)
  );
  const locked = selectedFeatureLocked || Boolean(selected && (selected.region === 'japan') !== gameState.inJapan);
  const people = selected ? getNpcSchedules(gameState)
    .filter((npc) => npc.mapId === selected.id && !npc.characterId.startsWith('bro_')) : [];
  const hasReadyStoryOnMap = (mapId: string) =>
    getNpcSchedules(gameState).some(
      (npc) =>
        npc.mapId === mapId &&
        !npc.characterId.startsWith('bro_') &&
        getCharacterStoryStatus(gameState, npc.characterId as CharacterId, evaluateConditions, 'in_person').hasNewStory
    );
  const formatNpcWithBadge = (npc: { characterId: string; displayName: string }) => {
    const ready = getCharacterStoryStatus(gameState, npc.characterId as CharacterId, evaluateConditions, 'in_person').hasNewStory;
    return ready ? `${npc.displayName}★` : npc.displayName;
  };

  const openRegion = (id: Region) => {
    const rf = getRegionFeatureId(id);
    if (rf && !isFeatureUnlocked(rf, gameState, accountMeta, developerMode)) {
      notifyLockedFeature(rf);
      return;
    }
    if (rf) triggerFirstUseGuideIfNeeded(rf);
    setRegion(id);
    setSelectedMapId(here?.region === id ? here.id : null);
  };

  return (
    <div className="travel-map" data-testid="map-modal">
      <div className="travel-map-heading">
        {region ? (
          <button type="button" className="travel-map-link" onClick={() => {
            setRegion(null);
            setSelectedMapId(null);
          }}><ArrowLeft size={16} /> 區域總覽</button>
        ) : (
          <span><MapPin size={16} /> {here?.labelZh ?? '目前位置'}</span>
        )}
        {region && <h2 className="travel-map-region-title">{REGION_PAGES[region].title}</h2>}
        {region && (
          <button type="button" className="travel-map-link" aria-pressed={showList}
            onClick={() => setShowList((visible) => !visible)}>
            <List size={16} /> {showList ? '顯示插畫地圖' : '顯示地點清單'}
          </button>
        )}
      </div>

      {!region ? (
        <>
          {showNextStop && (
            <button type="button" className="travel-map-next" data-testid="map-next-stop" onClick={() => {
              setRegion(nextStop.region);
              setSelectedMapId(nextStop.id);
            }}>
              <span>下一站　<strong>{nextStop.labelZh}</strong></span>
              <ArrowRight size={16} />
            </button>
          )}
          <div className="travel-map-overview">
            {regions.map((id) => {
              const rf = getRegionFeatureId(id);
              const regionUnlocked = !rf || isFeatureUnlocked(rf, gameState, accountMeta, developerMode);
              const isNew = Boolean(rf && regionUnlocked && newUnlockedFeatures[rf]);
              const regionLabel = !regionUnlocked && id === 'japan' ? '遠方旅程' : REGION_PAGES[id].title;
              return (
                <button
                  type="button"
                  key={id}
                  data-testid={`map-region-${id}`}
                  className={`travel-map-region ${!regionUnlocked ? 'is-feature-locked' : ''}`}
                  data-feature-locked={!regionUnlocked ? 'true' : undefined}
                  onClick={() => openRegion(id)}
                >
                  <img src={REGION_PAGES[id].art} alt="" />
                  <span>
                    {!regionUnlocked && <Lock size={13} style={{ marginRight: 4, verticalAlign: 'middle' }} />}
                    {regionLabel}
                    {here?.region === id && <small>目前區域</small>}
                    {!regionUnlocked && <small>尚未解鎖</small>}
                    {isNew && <span className="feature-new-dot" aria-label="新解鎖" />}
                  </span>
                </button>
              );
            })}
          </div>
        </>
      ) : (
        <>
          {region === 'japan' && !gameState.inJapan && (
            <div>
            <p>第 26–37 天 16:00–20:59 可出發。每學期一次，五日後返台。想見面請先聊完各自的第五章，抵達後到聯絡人頁預約。</p>
            <button type="button" className="travel-map-link" onClick={() =>
              planOrDepartJapan(gameState.japanPlanApproved ? 'depart' : 'approve_plan')}>
              <Plane size={16} /> {gameState.japanPlanApproved ? '出發前往日本' : '申請日本行核准'}
            </button>
            </div>
          )}
          {showList ? (
            <div className="travel-map-list" aria-label="地點清單">
              {destinations.map((map) => {
                const mf = getMapFeatureId(map.id, map.region);
                const fLocked = Boolean(mf && !isFeatureUnlocked(mf, gameState, accountMeta, developerMode));
                const unavailable = fLocked || (map.region === 'japan') !== gameState.inJapan;
                return (
                  <button
                    type="button"
                    key={map.id}
                    data-testid={`map-travel-${map.id}-quick`}
                    className={fLocked ? 'is-feature-locked' : undefined}
                    aria-pressed={map.id === selectedMapId}
                    onClick={() => {
                      if (fLocked && mf) {
                        notifyLockedFeature(mf);
                        return;
                      }
                      setSelectedMapId(map.id);
                    }}
                  >
                    <span>{fLocked ? getLockedLabel(map.id, map.labelZh) : map.labelZh}{!fLocked && hasReadyStoryOnMap(map.id) ? ' ★' : ''}</span>
                    {map.id === here?.id && <small>目前所在地</small>}
                    {unavailable && <Lock size={14} aria-label="尚未開放" />}
                  </button>
                );
              })}
            </div>
          ) : (
            <div className="travel-map-plate" aria-label={`${REGION_PAGES[region].title}地點`}>
              <img src={REGION_PAGES[region].art} alt="" />
              {destinations.map((map) => {
                const anchor = LANDMARKS[map.id];
                if (!anchor) return null;
                const current = map.id === here?.id;
                const mf = getMapFeatureId(map.id, map.region);
                const fLocked = Boolean(mf && !isFeatureUnlocked(mf, gameState, accountMeta, developerMode));
                const unavailable = fLocked || (map.region === 'japan') !== gameState.inJapan;
                const landmarkName = PRIMARY_LANDMARK_NAMES[map.id];
                const displayTitle = fLocked ? getLockedLabel(map.id, landmarkName ?? map.labelZh) : (landmarkName ?? map.labelZh);
                const pinHasStory = !unavailable && hasReadyStoryOnMap(map.id);
                return (
                  <button
                    type="button"
                    key={map.id}
                    className={`travel-map-marker ${fLocked ? 'is-feature-locked' : ''}`}
                    data-feature-locked={fLocked ? 'true' : undefined}
                    data-testid={`map-pin-${map.id}`}
                    style={{ left: `${anchor[0]}%`, top: `${anchor[1]}%` }}
                    aria-label={`${displayTitle}${current ? '，目前所在地' : ''}${pinHasStory ? '，有新劇情' : ''}${unavailable ? '，尚未開放' : ''}`}
                    aria-pressed={map.id === selectedMapId}
                    data-current={current || undefined}
                    data-landmark={Boolean(landmarkName) || undefined}
                    onClick={() => {
                      if (fLocked && mf) {
                        notifyLockedFeature(mf);
                        return;
                      }
                      setSelectedMapId(map.id);
                    }}
                  >
                    {unavailable ? <Lock size={15} /> : <MapPin size={17} />}
                    <span aria-hidden="true">{displayTitle}{pinHasStory ? ' ★' : ''}</span>
                  </button>
                );
              })}
            </div>
          )}
          <div className="travel-map-preview" aria-live="polite">
            {selected ? (
              <>
                <div>
                  <strong>{selected.labelZh}</strong>
                  <span>{isHere ? '目前所在地' : locked ? '搭機抵達日本後開放' :
                    `約 ${estimateTravelMinutes(gameState.currentMapId, selected.id)} 分鐘`}
                    {people.length > 0 && `　·　在場：${people.map(formatNpcWithBadge).join('、')}`}
                  </span>
                </div>
                {!isHere && !locked && (
                  <button type="button" className="travel-map-go" data-testid={`map-travel-${selected.id}`}
                    onClick={() => moveToMap(selected.id, selected.spawn)}>
                    前往 <ArrowRight size={16} />
                  </button>
                )}
              </>
            ) : <span>選擇想去的地點。</span>}
          </div>
        </>
      )}
    </div>
  );
}
