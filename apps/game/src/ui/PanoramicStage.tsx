import { useEffect, useMemo, useRef, useState } from 'react';
import { CORE_ROMANCE_CANDIDATES, type CharacterId } from '@hsiabo/content';
import { evaluateConditions, getCharacterStoryStatus, getMinuteOfDay, getNpcSchedules } from '@hsiabo/game-core';
import {
  BedDouble,
  BookOpen,
  Coffee,
  DoorOpen,
  GraduationCap,
  Lock,
  Map as MapIcon,
  Monitor,
  Plane,
  Sparkles,
  Trophy,
  Utensils,
  Wrench
} from 'lucide-react';
import { useGameStore, type InteractionTarget } from '../store/useGameStore';
import { ENRICHED_MAPS } from '../world/mapCatalog';
import { AssetImage } from './components/AssetImage';
import { getMapFeatureId, getPropFeatureId, isFeatureUnlocked } from './featureGates';
import { localizeMapName } from './hudLocalization';
import { resolvePresentationTheme } from './theme/themeResolver';
import './panoramic-stage.css';

const MAP_FALLBACK_BG_KEY: Record<string, string> = {
  bedroom: 'backgrounds/vn/bedroom_morning.webp',
  school_gate: 'world/school_gate/concept.webp',
  classroom: 'backgrounds/vn/classroom_morning.webp',
  english_classroom: 'world/english_classroom/concept.webp',
  corridor: 'backgrounds/vn/school_corridor_day.webp',
  school_library: 'world/school_library/concept.webp',
  cafeteria: 'backgrounds/vn/school_cafeteria_day.webp',
  science_lab: 'world/science_lab/concept.webp',
  vex_lab: 'backgrounds/vn/vex_lab_day.webp',
  sports_field: 'world/sports_field/concept.webp',
  courtyard: 'world/courtyard/concept.webp',
  cafe: 'backgrounds/vn/cafe_day.webp',
  park: 'backgrounds/vn/park_day.webp',
  cinema: 'backgrounds/vn/cinema_lobby_day.webp',
  arcade: 'world/arcade/concept.webp',
  restaurant: 'world/restaurant/concept.webp',
  mall: 'world/mall/concept.webp',
  amusement_park: 'world/amusement_park/concept.webp',
  vex_venue: 'backgrounds/vn/vex_venue_day.webp',
  mun_venue: 'world/mun_venue/concept.webp',
  airport: 'world/airport/concept.webp',
  japan_station: 'world/japan_station/concept.webp',
  japan_street: 'world/japan_street/concept.webp',
  japan_riverside: 'world/japan_riverside/concept.webp'
};

function resolvePanoramaDirectUrl(
  mapId: string,
  timeTheme: 'morning' | 'afternoon' | 'dusk' | 'night',
  minuteOfDay: number
): string | null {
  if (mapId === 'bedroom') {
    if (timeTheme === 'night') return './sakura_v/panoramas/panorama_home_night.jpg';
    if (timeTheme === 'dusk') return './sakura_v/panoramas/panorama_home_sunset.jpg';
    return './sakura_v/panoramas/panorama_home_morning.jpg';
  }
  if (mapId === 'classroom') {
    if (timeTheme === 'dusk' || timeTheme === 'night') {
      return './sakura_v/panoramas/panorama_classroom_sunset.jpg';
    }
    if (minuteOfDay >= 720) {
      return './sakura_v/panoramas/panorama_classroom_freetime.jpg';
    }
    return './sakura_v/panoramas/panorama_classroom_morning.jpg';
  }
  return null;
}

function getActionIcon(interaction: string | null) {
  switch ((interaction ?? '').toLowerCase()) {
    case 'sleep':
    case 'rest':
      return BedDouble;
    case 'book':
    case 'annotation':
    case 'vocab':
      return BookOpen;
    case 'hsr':
      return Monitor;
    case 'memories':
      return Trophy;
    case 'class':
    case 'rizz':
    case 'mun_prep':
    case 'mun_session':
      return GraduationCap;
    case 'vex_prep':
    case 'vex_match':
      return Wrench;
    case 'meal':
      return Utensils;
    case 'outing_spot':
      return Coffee;
    case 'japan_depart':
      return Plane;
    default:
      return Sparkles;
  }
}

export function PanoramicStage() {
  const gameState = useGameStore((s) => s.gameState);
  const accountMeta = useGameStore((s) => s.accountMeta);
  const developerMode = useGameStore((s) => s.developerMode);
  const newUnlockedFeatures = useGameStore((s) => s.newUnlockedFeatures);
  const presentationThemeMode =
    useGameStore((s) => s.accountMeta.settings.presentationThemeMode) ?? 'follow_time';
  const openModal = useGameStore((s) => s.openModal);
  const setInteractionTarget = useGameStore((s) => s.setInteractionTarget);
  const moveToMap = useGameStore((s) => s.moveToMap);
  const notifyLockedFeature = useGameStore((s) => s.notifyLockedFeature);
  const triggerFirstUseGuideIfNeeded = useGameStore((s) => s.triggerFirstUseGuideIfNeeded);

  const scrollerRef = useRef<HTMLDivElement | null>(null);
  const dragStateRef = useRef<{ pointerId: number; startX: number; scrollLeft: number } | null>(null);
  const didPanRef = useRef(false);
  const [isDragging, setIsDragging] = useState(false);
  const [showArrival, setShowArrival] = useState(false);
  const [sceneFadeKey, setSceneFadeKey] = useState(0);
  const activeModal = useGameStore((s) => s.activeModal);
  const interactionTarget = useGameStore((s) => s.interactionTarget);
  const previousMapRef = useRef(gameState?.currentMapId);
  const reduceMotion = useGameStore((s) => s.accountMeta.settings.reducedMotion);

  const mapId = gameState?.currentMapId ?? 'bedroom';
  const mapInfo = ENRICHED_MAPS[mapId] ?? ENRICHED_MAPS.bedroom;
  const theme = resolvePresentationTheme(
    gameState?.virtualMinute ?? 420,
    gameState?.inJapan ?? false,
    presentationThemeMode
  );
  const minuteOfDay = getMinuteOfDay(gameState?.virtualMinute ?? 420);
  const panoramaUrl = resolvePanoramaDirectUrl(mapId, theme.timeTheme, minuteOfDay);
  const isWidePanorama = Boolean(panoramaUrl);
  const fallbackBgKey = MAP_FALLBACK_BG_KEY[mapId] ?? 'backgrounds/vn/classroom_morning.webp';

  useEffect(() => {
    if (previousMapRef.current === mapId) return;
    previousMapRef.current = mapId;
    setSceneFadeKey((k) => k + 1);
    setShowArrival(true);
    const timer = window.setTimeout(() => setShowArrival(false), 1850);
    return () => window.clearTimeout(timer);
  }, [mapId]);

  useEffect(() => {
    const el = scrollerRef.current;
    if (!el) return;
    if (!isWidePanorama) {
      el.scrollTo({ left: 0, behavior: 'auto' });
      return;
    }
    const center = Math.max(0, (el.scrollWidth - el.clientWidth) / 2);
    el.scrollTo({ left: center, behavior: 'auto' });
  }, [mapId, isWidePanorama]);

  // Deduplicate props by interaction + label so buttons like "上課 / 課程檢視" never appear twice
  const interactiveProps = useMemo(() => {
    const seen = new Set<string>();
    const out: Array<{ prop: (typeof mapInfo.props)[number]; label: string }> = [];
    for (const prop of mapInfo.props) {
      if (!prop.interaction || prop.interaction === 'travel') continue;
      const label =
        mapInfo.interactionLabels[prop.interaction] ??
        prop.interaction ??
        prop.id;
      const dedupeKey = `${prop.interaction}:${label}`;
      if (seen.has(dedupeKey)) continue;
      seen.add(dedupeKey);
      out.push({ prop, label });
    }
    return out;
  }, [mapInfo]);

  const uniquePortals = useMemo(() => {
    const seen = new Set<string>();
    return mapInfo.portals.filter((p) => {
      if (seen.has(p.to)) return false;
      seen.add(p.to);
      return true;
    });
  }, [mapInfo]);

  const coPresentNpcs = useMemo(() => {
    if (!gameState) return [];
    return getNpcSchedules(gameState).filter(
      (n) => n.mapId === mapId && !n.characterId.startsWith('bro_')
    );
  }, [gameState, mapId]);

  if (!gameState) return null;

  const focusedNpcId =
    activeModal === 'interaction' && interactionTarget?.kind === 'npc'
      ? interactionTarget.id
      : null;

  const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!isWidePanorama || !e.isPrimary || e.button !== 0) return;
    didPanRef.current = false;
    dragStateRef.current = {
      pointerId: e.pointerId,
      startX: e.clientX,
      scrollLeft: e.currentTarget.scrollLeft
    };
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    const drag = dragStateRef.current;
    if (!drag || drag.pointerId !== e.pointerId) return;
    const dx = e.clientX - drag.startX;
    if (!didPanRef.current && Math.abs(dx) < 8) return;
    if (!didPanRef.current) {
      didPanRef.current = true;
      e.currentTarget.setPointerCapture(e.pointerId);
      setIsDragging(true);
    }
    e.currentTarget.scrollTo({ left: drag.scrollLeft - dx, behavior: 'instant' });
  };

  const endPan = (e: React.PointerEvent<HTMLDivElement>) => {
    if (dragStateRef.current?.pointerId !== e.pointerId) return;
    dragStateRef.current = null;
    setIsDragging(false);
  };

  const triggerProp = (propId: string, label: string, interactionType: string) => {
    if (interactionType === 'travel') {
      openModal('map');
      return;
    }
    const featureId = getPropFeatureId(interactionType);
    if (featureId && !isFeatureUnlocked(featureId, gameState, accountMeta, developerMode)) {
      notifyLockedFeature(featureId);
      return;
    }
    if (featureId) {
      triggerFirstUseGuideIfNeeded(featureId);
    }
    const target: InteractionTarget = {
      kind: 'prop',
      id: propId,
      label,
      interactionType
    };
    setInteractionTarget(target);
    openModal('interaction');
  };

  const triggerNpc = (charId: string, displayName: string) => {
    setInteractionTarget({
      kind: 'npc',
      id: charId,
      label: displayName
    });
    openModal('interaction');
  };

  return (
    <div
      className={`pano-stage-root ${isDragging ? 'is-dragging' : ''} ${isWidePanorama ? 'has-pan' : 'is-fixed-view'}`}
      data-testid="panoramic-stage"
      data-map-id={mapId}
    >
      {/* Pure, Unobstructed Scene Viewport */}
      <div
        ref={scrollerRef}
        className="pano-scroller"
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={endPan}
        onPointerCancel={endPan}
        onLostPointerCapture={endPan}
        onPointerLeave={(e) => {
          if (!e.currentTarget.hasPointerCapture(e.pointerId)) endPan(e);
        }}
        onClickCapture={(e) => {
          if (e.detail > 0 && didPanRef.current) {
            didPanRef.current = false;
            e.preventDefault();
            e.stopPropagation();
          }
        }}
      >
        <div
          key={`${mapId}-${sceneFadeKey}`}
          className={`pano-canvas ${isWidePanorama ? 'is-panorama' : 'is-standard-bg'}`}
          style={{ animation: reduceMotion ? 'none' : 'q-scene-enter 420ms var(--q-ease) both' }}
        >
          {panoramaUrl ? (
            <img
              src={panoramaUrl}
              alt={localizeMapName(mapId)}
              className="pano-bg-img"
              draggable={false}
            />
          ) : (
            <AssetImage
              logicalKey={fallbackBgKey}
              alt={localizeMapName(mapId)}
              className="pano-bg-img"
            />
          )}

          {/* Subtle time-of-day atmospheric tint */}
          <div className={`pano-atmosphere is-${theme.timeTheme}`} aria-hidden="true" />
        </div>
      </div>

      {showArrival && <div className="pano-arrival" role="status">{localizeMapName(mapId)}</div>}

      {/* Center Stage: Tall Vertical Character Cards with Luminous White-Mist Gradient */}
      {!gameState.activeScene && coPresentNpcs.length > 0 && (
        <section className="pano-hero-cards-stage" aria-label="在場人物">
          <div className="pano-hero-cards-row">
            {coPresentNpcs.map((npc, idx) => {
              const isFocused = focusedNpcId === npc.characterId;
              const hasNewStory =
                (CORE_ROMANCE_CANDIDATES as readonly string[]).includes(npc.characterId) &&
                getCharacterStoryStatus(gameState, npc.characterId as CharacterId, evaluateConditions, 'in_person').hasNewStory;
              return (
                <button
                  key={npc.characterId}
                  type="button"
                  className={`pano-hero-card ${isFocused ? 'is-focused' : ''} ${hasNewStory ? 'has-story' : ''}`}
                  style={{ animationDelay: `${idx * 65}ms` }}
                  data-testid={`scene-char-${npc.characterId}`}
                  aria-label={`與 ${npc.displayName} 互動`}
                  onClick={() => {
                    if (gameState.flags['day1_tutorial_enabled']) useGameStore.getState().setDayOneTutorialFlag('character_seen', true);
                    triggerNpc(npc.characterId, npc.displayName);
                  }}
                >
                  <div className="pano-hero-card-mist" aria-hidden="true" />
                  <div className="pano-hero-card-art">
                    <AssetImage
                      logicalKey={`characters/${npc.characterId}/vn/neutral.png`}
                      alt={npc.displayName}
                      className="pano-hero-card-img"
                    />
                  </div>
                  <div className="pano-hero-card-footer">
                    <span className="pano-hero-card-name">
                      {npc.displayName}
                      {hasNewStory && (
                        <span className="pano-hero-card-star" aria-label="有新劇情">★</span>
                      )}
                    </span>
                    <span className="pano-hero-card-underline" aria-hidden="true" />
                  </div>
                </button>
              );
            })}
          </div>
        </section>
      )}

      {/* Bottom White-Mist Action Bar (Room Props, Exits, Region Map) */}
      {!gameState.activeScene && (
        <section className="pano-mist-bar is-actions-only" data-testid="pano-bottom-dock" aria-label="此區行動與出口">
          <div className="pano-mist-inner is-centered">
            <div className="pano-mist-actions">
              {interactiveProps.map(({ prop, label }) => {
                const Icon = getActionIcon(prop.interaction);
                const featureId = getPropFeatureId(prop.interaction);
                const unlocked = !featureId || isFeatureUnlocked(featureId, gameState, accountMeta, developerMode);
                const isNew = Boolean(featureId && unlocked && newUnlockedFeatures[featureId]);
                return (
                  <button
                    key={`${prop.id}-${prop.interaction}`}
                    type="button"
                    className={`pano-mist-action-btn ${!unlocked ? 'is-feature-locked' : ''}`}
                    data-testid={`pano-prop-${prop.interaction}`}
                    data-feature-locked={!unlocked ? 'true' : undefined}
                    onClick={() => triggerProp(prop.id, label, prop.interaction!)}
                  >
                    {unlocked ? <Icon size={14} strokeWidth={2.2} /> : <Lock size={13} />}
                    <span>{unlocked ? label : `${label}（未解鎖）`}</span>
                    {isNew && <span className="feature-new-dot pano-mist-new-dot" aria-hidden="true" />}
                  </button>
                );
              })}

              {uniquePortals.map((portal) => {
                const destMap = ENRICHED_MAPS[portal.to];
                const portalFeature = destMap ? getMapFeatureId(destMap.id, destMap.region) : null;
                const portalUnlocked = !portalFeature || isFeatureUnlocked(portalFeature, gameState, accountMeta, developerMode);
                return (
                  <button
                    key={`portal-${portal.to}`}
                    type="button"
                    className={`pano-mist-action-btn is-exit ${!portalUnlocked ? 'is-feature-locked' : ''}`}
                    data-feature-locked={!portalUnlocked ? 'true' : undefined}
                    data-testid={`pano-portal-${portal.to}`}
                    onClick={() => {
                      if (portalFeature && !portalUnlocked) {
                        notifyLockedFeature(portalFeature);
                        return;
                      }
                      moveToMap(portal.to, portal.spawn, true);
                    }}
                  >
                    {portalUnlocked ? <DoorOpen size={14} strokeWidth={2.2} /> : <Lock size={13} />}
                    <span>前往 {localizeMapName(portal.to)}</span>
                  </button>
                );
              })}

              <button
                type="button"
                className="pano-mist-action-btn is-map"
                data-testid="pano-open-map-btn"
                onClick={() => openModal('map')}
              >
                <MapIcon size={14} strokeWidth={2.2} />
                <span>區域地圖</span>
              </button>
            </div>
          </div>
        </section>
      )}
    </div>
  );
}
