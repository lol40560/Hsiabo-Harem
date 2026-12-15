import { estimateTravelMinutes, getNpcSchedules } from '@hsiabo/game-core';
import { useGameStore } from '../../store/useGameStore';
import { ENRICHED_MAPS } from '../../world/mapCatalog';

export function MapModal() {
  const gameState = useGameStore((s) => s.gameState);
  const moveToMap = useGameStore((s) => s.moveToMap);
  const planOrDepartJapan = useGameStore((s) => s.planOrDepartJapan);

  if (!gameState) return null;

  const schedules = getNpcSchedules(gameState);
  const groups: Array<{ title: string; region: 'home' | 'campus' | 'city' | 'japan' }> = [
    { title: '住家 (Home)', region: 'home' },
    { title: '校內區域（徒步切換 0 分鐘）', region: 'campus' },
    { title: '城市街區與活動會場（需交通時間）', region: 'city' },
    { title: '日本行程地點（需已出發赴日）', region: 'japan' }
  ];

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }} data-testid="map-modal">
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 8 }}>
        <span>目前位置：<strong>{ENRICHED_MAPS[gameState.currentMapId]?.labelZh}</strong></span>
        <div style={{ display: 'flex', gap: 8 }}>
          {!gameState.japanPlanApproved && (
            <button type="button" className="btn btn-sm" onClick={() => planOrDepartJapan('approve_plan')}>
              申請日本旅遊計畫核准
            </button>
          )}
          {gameState.japanPlanApproved && !gameState.inJapan && (
            <button type="button" className="btn btn-primary btn-sm" onClick={() => planOrDepartJapan('depart')}>
              ✈ 搭機前往日本 (5日)
            </button>
          )}
        </div>
      </div>

      {groups.map((grp) => {
        const maps = Object.values(ENRICHED_MAPS).filter((m) => m.region === grp.region);
        return (
          <div key={grp.region} className="card">
            <strong style={{ fontSize: 13, color: 'var(--accent-sakura)' }}>{grp.title}</strong>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(175px, 1fr))', gap: 8, marginTop: 8 }}>
              {maps.map((m) => {
                const isHere = gameState.currentMapId === m.id;
                const lockedJapan = grp.region === 'japan' && !gameState.inJapan;
                const travelMin = estimateTravelMinutes(gameState.currentMapId, m.id);
                const npcsHere = schedules.filter((n) => n.mapId === m.id && !n.characterId.startsWith('bro_'));

                return (
                  <button
                    key={m.id}
                    type="button"
                    disabled={isHere || lockedJapan}
                    className={`btn ${isHere ? 'btn-primary' : ''}`}
                    style={{ flexDirection: 'column', alignItems: 'flex-start', padding: 10, textAlign: 'left', gap: 4 }}
                    data-testid={`map-travel-${m.id}`}
                    onClick={() => moveToMap(m.id, m.spawn)}
                  >
                    <div style={{ fontWeight: 700, fontSize: 13 }}>{m.labelZh}</div>
                    <div style={{ fontSize: 11, opacity: 0.85 }}>
                      {isHere ? '📍 目前所在' : lockedJapan ? '🔒 需赴日後解鎖' : `移動：${travelMin} 分鐘`}
                    </div>
                    {npcsHere.length > 0 && (
                      <div style={{ fontSize: 10, color: '#ffe5bc' }}>
                        人物：{npcsHere.map((n) => n.displayName).join('、')}
                      </div>
                    )}
                  </button>
                );
              })}
            </div>
          </div>
        );
      })}
    </div>
  );
}
