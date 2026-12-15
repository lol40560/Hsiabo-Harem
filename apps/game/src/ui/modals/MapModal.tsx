import { useState } from 'react';
import { Clock, Compass, MapPin, Plane, Users } from 'lucide-react';
import { estimateTravelMinutes, getNpcSchedules } from '@hsiabo/game-core';
import { useGameStore } from '../../store/useGameStore';
import { ENRICHED_MAPS } from '../../world/mapCatalog';

const MAP_PIN_COORDS: Record<string, { x: number; y: number }> = {
  bedroom: { x: 64, y: 176 },
  school_gate: { x: 162, y: 166 },
  courtyard: { x: 224, y: 146 },
  corridor: { x: 274, y: 102 },
  classroom: { x: 334, y: 72 },
  english_classroom: { x: 344, y: 112 },
  science_lab: { x: 282, y: 54 },
  school_library: { x: 214, y: 74 },
  cafeteria: { x: 170, y: 116 },
  vex_lab: { x: 278, y: 172 },
  sports_field: { x: 214, y: 204 },
  cafe: { x: 432, y: 72 },
  park: { x: 488, y: 106 },
  cinema: { x: 444, y: 144 },
  arcade: { x: 504, y: 166 },
  restaurant: { x: 422, y: 192 },
  mall: { x: 492, y: 56 },
  amusement_park: { x: 548, y: 114 },
  vex_venue: { x: 544, y: 192 },
  mun_venue: { x: 468, y: 216 },
  airport: { x: 566, y: 52 },
  japan_station: { x: 650, y: 66 },
  japan_street: { x: 678, y: 124 },
  japan_riverside: { x: 644, y: 184 }
};

export function MapModal() {
  const gameState = useGameStore((s) => s.gameState);
  const moveToMap = useGameStore((s) => s.moveToMap);
  const planOrDepartJapan = useGameStore((s) => s.planOrDepartJapan);
  const [selectedMapId, setSelectedMapId] = useState<string>(gameState?.currentMapId ?? 'classroom');

  if (!gameState) return null;

  const schedules = getNpcSchedules(gameState);
  const selectedMap = ENRICHED_MAPS[selectedMapId] ?? ENRICHED_MAPS.classroom;
  const isHere = gameState.currentMapId === selectedMap.id;
  const lockedJapan = selectedMap.region === 'japan' && !gameState.inJapan;
  const travelMin = estimateTravelMinutes(gameState.currentMapId, selectedMap.id);
  const npcsAtSelected = schedules.filter((n) => n.mapId === selectedMap.id && !n.characterId.startsWith('bro_'));

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }} data-testid="map-modal">
      {/* Illustrated Campus / City / Japan Transit Map */}
      <div className="surface-glass" style={{ padding: 10 }}>
        <svg viewBox="0 0 720 245" style={{ width: '100%', height: 'auto', display: 'block', borderRadius: 12, background: '#1e1b2d' }}>
          {/* Zone Backdrops */}
          <rect x="12" y="16" width="108" height="212" rx="14" fill="rgba(229,169,189,0.09)" stroke="rgba(229,169,189,0.3)" />
          <text x="66" y="34" textAnchor="middle" fill="#E5A9BD" fontSize="11" fontWeight="700">居家區</text>

          <rect x="130" y="16" width="250" height="212" rx="14" fill="rgba(157,188,216,0.09)" stroke="rgba(157,188,216,0.3)" />
          <text x="255" y="34" textAnchor="middle" fill="#9DBCD8" fontSize="11" fontWeight="700">校園生活圈（步行免費）</text>

          <rect x="390" y="16" width="214" height="212" rx="14" fill="rgba(181,163,209,0.09)" stroke="rgba(181,163,209,0.3)" />
          <text x="497" y="34" textAnchor="middle" fill="#B5A3D1" fontSize="11" fontWeight="700">城市街區與競技會場</text>

          <rect x="612" y="16" width="96" height="212" rx="14" fill="rgba(255,247,236,0.06)" stroke="rgba(255,247,236,0.2)" />
          <text x="660" y="34" textAnchor="middle" fill="#FFF7EC" fontSize="11" fontWeight="700">日本區域</text>

          {/* Transit Lines */}
          <path d="M 64 176 L 162 166 L 224 146 L 274 102 L 334 72" stroke="rgba(255,247,236,0.22)" strokeWidth="2" fill="none" strokeDasharray="4 3" />
          <path d="M 224 146 L 278 172 M 224 146 L 170 116 M 274 102 L 214 74" stroke="rgba(157,188,216,0.35)" strokeWidth="2" fill="none" />
          <path d="M 566 52 L 650 66" stroke="rgba(229,169,189,0.35)" strokeWidth="2" strokeDasharray="4 4" fill="none" />

          {/* Map Pins */}
          {Object.values(ENRICHED_MAPS).map((m) => {
            const pt = MAP_PIN_COORDS[m.id];
            if (!pt) return null;
            const active = selectedMapId === m.id;
            const cur = gameState.currentMapId === m.id;
            const hasNpc = schedules.some((n) => n.mapId === m.id && !n.characterId.startsWith('bro_'));
            return (
              <g key={m.id} style={{ cursor: 'pointer' }} onClick={() => setSelectedMapId(m.id)}>
                <circle
                  cx={pt.x}
                  cy={pt.y}
                  r={cur ? 10 : active ? 9 : 6.5}
                  fill={cur ? '#E5A9BD' : active ? '#FFF7EC' : m.region === 'japan' && !gameState.inJapan ? '#544d6b' : '#9DBCD8'}
                  stroke="#292638"
                  strokeWidth="2"
                />
                {hasNpc && <circle cx={pt.x + 8} cy={pt.y - 8} r="3.5" fill="#ffe5bc" />}
                <text
                  x={pt.x}
                  y={pt.y + 18}
                  textAnchor="middle"
                  fill={active || cur ? '#FFF7EC' : '#cfc7df'}
                  fontSize="9.5"
                  fontWeight={active || cur ? '700' : '500'}
                >
                  {m.labelZh.replace('Hsiabo 的', '').replace(' (G11)', '')}
                </text>
              </g>
            );
          })}
        </svg>
      </div>

      {/* Destination Preview + Quick Region List */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(260px, 1fr))', gap: 12 }}>
        <div className="surface-paper" style={{ display: 'flex', flexDirection: 'column', gap: 8, justifyContent: 'space-between' }}>
          <div>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <strong style={{ fontSize: 16 }}>{selectedMap.labelZh}</strong>
              <span className="badge" style={{ background: '#292638', color: '#FFF7EC' }}>
                {selectedMap.region === 'campus' ? '校園區域' : selectedMap.region === 'home' ? '居家' : selectedMap.region === 'japan' ? '日本行程' : '城市街區'}
              </span>
            </div>
            <div style={{ display: 'flex', alignItems: 'center', gap: 10, fontSize: 12, color: 'var(--text-dark-muted)', marginTop: 6 }}>
              <span style={{ display: 'inline-flex', alignItems: 'center', gap: 4 }}>
                <Clock size={13} /> {isHere ? '已在當地' : `交通預估 ${travelMin} 分鐘`}
              </span>
              <span style={{ display: 'inline-flex', alignItems: 'center', gap: 4 }}>
                <Users size={13} /> {npcsAtSelected.length > 0 ? npcsAtSelected.map((n) => n.displayName).join('、') : '無主要人物'}
              </span>
            </div>
          </div>

          <button
            type="button"
            disabled={isHere || lockedJapan}
            className="btn btn-primary"
            data-testid={`map-travel-${selectedMap.id}`}
            onClick={() => moveToMap(selectedMap.id, selectedMap.spawn)}
          >
            <Compass size={16} />
            {isHere ? '目前所在地點' : lockedJapan ? '需搭機前往日本後解鎖' : `前往 ${selectedMap.labelZh}`}
          </button>
        </div>

        <div className="surface-glass" style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <strong style={{ fontSize: 13 }}>快速地點捷徑</strong>
            {!gameState.japanPlanApproved ? (
              <button type="button" className="btn btn-sm" onClick={() => planOrDepartJapan('approve_plan')}>
                <Plane size={13} /> 申請日本行核准
              </button>
            ) : !gameState.inJapan ? (
              <button type="button" className="btn btn-sky btn-sm" onClick={() => planOrDepartJapan('depart')}>
                <Plane size={13} /> 出發前往日本
              </button>
            ) : null}
          </div>
          <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap', maxHeight: 130, overflowY: 'auto' }}>
            {Object.values(ENRICHED_MAPS).map((m) => (
              <button
                key={m.id}
                type="button"
                className={`btn btn-sm ${selectedMapId === m.id ? 'btn-primary' : ''}`}
                data-testid={`map-travel-${m.id}-quick`}
                onClick={() => {
                  setSelectedMapId(m.id);
                  if (gameState.currentMapId !== m.id && !(m.region === 'japan' && !gameState.inJapan)) {
                    moveToMap(m.id, m.spawn);
                  }
                }}
                disabled={m.region === 'japan' && !gameState.inJapan}
              >
                <MapPin size={11} /> {m.labelZh}
              </button>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
