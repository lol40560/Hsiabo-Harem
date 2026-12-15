import { useState } from 'react';
import { ALL_SCENES, ASSET_REGISTRY } from '@hsiabo/content';
import { getAllExternalFlagSnapshot } from '@hsiabo/game-core';
import { gameAssetResolver, useGameStore } from '../../store/useGameStore';
import { AssetImage } from '../components/AssetImage';

export function DevQaDrawer() {
  const gameState = useGameStore((s) => s.gameState);
  const phaserTextureStats = useGameStore((s) => s.phaserTextureStats);
  const assetOverrides = useGameStore((s) => s.assetOverrides);
  const launchSceneDirectForQa = useGameStore((s) => s.launchSceneDirectForQa);
  const setAssetOverride = useGameStore((s) => s.setAssetOverride);
  const loadQaScenario = useGameStore((s) => s.loadQaScenario);

  const [tab, setTab] = useState<'scenes' | 'flags' | 'assets' | 'scenarios'>('scenes');
  const [search, setSearch] = useState('');
  const [catFilter, setCatFilter] = useState<string>('all');

  const filteredScenes = ALL_SCENES.filter((s) => {
    if (catFilter !== 'all' && s.category !== catFilter) return false;
    if (!search.trim()) return true;
    const q = search.toLowerCase();
    return s.id.toLowerCase().includes(q) || s.title.toLowerCase().includes(q) || s.trigger.toLowerCase().includes(q);
  });

  const externalFlags = gameState ? getAllExternalFlagSnapshot(gameState) : {};
  const swapTargetKey = 'characters/qvb/vn/neutral.png';
  const swapPropKey = 'world/props/bed.png';

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }} data-testid="dev-qa-drawer">
      <div className="badge badge-warn" style={{ alignSelf: 'flex-start' }}>
        QA / 開發診斷抽屜（僅隔離預覽，不影響一般玩家正常遊玩條件）
      </div>

      <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
        <button type="button" className={`btn btn-sm ${tab === 'scenes' ? 'btn-primary' : ''}`} onClick={() => setTab('scenes')}>
          307 場景瀏覽器 ({ALL_SCENES.length})
        </button>
        <button type="button" className={`btn btn-sm ${tab === 'flags' ? 'btn-primary' : ''}`} onClick={() => setTab('flags')}>
          111 External Flags ({Object.keys(externalFlags).length})
        </button>
        <button type="button" className={`btn btn-sm ${tab === 'assets' ? 'btn-primary' : ''}`} onClick={() => setTab('assets')}>
          Asset Swap 與貼圖監測
        </button>
        <button type="button" className={`btn btn-sm ${tab === 'scenarios' ? 'btn-primary' : ''}`} onClick={() => setTab('scenarios')}>
          QA 測試情境夾具
        </button>
      </div>

      {tab === 'scenes' && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
          <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
            <input
              className="input"
              style={{ maxWidth: 260 }}
              placeholder="搜尋 Scene ID / 標題 / trigger..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
            <select className="input" style={{ maxWidth: 150 }} value={catFilter} onChange={(e) => setCatFilter(e.target.value)}>
              <option value="all">全部分類 (307)</option>
              <option value="story">story (14)</option>
              <option value="routes">routes (56)</option>
              <option value="dialogue">dialogue (105)</option>
              <option value="events">events (100)</option>
              <option value="endings">endings (32)</option>
            </select>
          </div>
          <div style={{ fontSize: 12, color: '#cfc8de' }}>符合條件：{filteredScenes.length} 場（點擊「唯讀預覽」以隔離狀態檢視演出與分支）</div>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 6, maxHeight: 340, overflowY: 'auto' }}>
            {filteredScenes.slice(0, 80).map((s) => (
              <div key={s.id} className="card" style={{ padding: 8, display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8 }}>
                <div>
                  <strong style={{ fontSize: 12 }}>{s.id}</strong> — <span style={{ fontSize: 12 }}>{s.title}</span>
                  <div style={{ fontSize: 10, color: '#cfc8de' }}>
                    category: {s.category} · mode: {s.mode} · trigger: {s.trigger} · conds: {s.conditions.length}
                  </div>
                </div>
                <button type="button" className="btn btn-primary btn-sm" onClick={() => launchSceneDirectForQa(s.id)}>
                  唯讀預覽
                </button>
              </div>
            ))}
          </div>
        </div>
      )}

      {tab === 'flags' && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 6, maxHeight: 360, overflowY: 'auto' }}>
          {Object.entries(externalFlags).map(([k, v]) => (
            <div key={k} style={{ display: 'flex', justifyContent: 'space-between', fontSize: 12, padding: '4px 8px', borderBottom: '1px solid rgba(255,255,255,0.06)' }}>
              <code>{k}</code>
              <span className="badge">{String(v)}</span>
            </div>
          ))}
        </div>
      )}

      {tab === 'assets' && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
          <div className="card" style={{ fontSize: 12 }}>
            <div>Registry 總資源數：{Object.keys(ASSET_REGISTRY.entries).length}</div>
            <div>Phaser 目前載入紋理數：{phaserTextureStats.count}</div>
            <div>缺失資源診斷數：{gameAssetResolver?.getMissingDiagnostics?.().length ?? 0}</div>
          </div>

          <div className="card" style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 12, flexWrap: 'wrap' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
              <AssetImage logicalKey={swapTargetKey} alt="Swap test" style={{ width: 64, height: 96, objectFit: 'contain' }} />
              <div>
                <strong style={{ fontSize: 13 }}>立繪 Asset Swap 測試 ({swapTargetKey})</strong>
                <div style={{ fontSize: 11, color: '#cfc8de' }}>
                  目前對應：{assetOverrides[swapTargetKey] ?? '預設 Greybox SVG'}
                </div>
              </div>
            </div>
            <div style={{ display: 'flex', gap: 6 }}>
              <button
                type="button"
                className="btn btn-primary btn-sm"
                data-testid="qa-swap-portrait-btn"
                onClick={() => setAssetOverride(swapTargetKey, './assets/swap-sample/swap_test_badge.svg')}
              >
                替換為測試圖示
              </button>
              <button type="button" className="btn btn-sm" onClick={() => setAssetOverride(swapTargetKey, null)}>
                還原
              </button>
            </div>
          </div>

          <div className="card" style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 12, flexWrap: 'wrap' }}>
            <div>
              <strong style={{ fontSize: 13 }}>世界場景道具 Swap 測試 ({swapPropKey})</strong>
              <div style={{ fontSize: 11, color: '#cfc8de' }}>
                替換臥室床鋪貼圖而不影響地圖碰撞或主角座標
              </div>
            </div>
            <div style={{ display: 'flex', gap: 6 }}>
              <button
                type="button"
                className="btn btn-sky btn-sm"
                data-testid="qa-swap-prop-btn"
                onClick={() => setAssetOverride(swapPropKey, './assets/swap-sample/swap_test_badge.svg')}
              >
                替換世界道具貼圖
              </button>
              <button type="button" className="btn btn-sm" onClick={() => setAssetOverride(swapPropKey, null)}>
                還原
              </button>
            </div>
          </div>
        </div>
      )}

      {tab === 'scenarios' && (
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: 8 }}>
          {[
            { id: 'day6_vex', label: 'Day 6 · VEX 跨校練習賽 (Gia/JJ)' },
            { id: 'day7_mun', label: 'Day 7 · JJ MUN 雙代邀請' },
            { id: 'day16_war1', label: 'Day 16 · 男生群聊衝突 War 1' },
            { id: 'day20_mun_prepared', label: 'Day 20 · MUN 充分準備出席' },
            { id: 'day20_mun_unprepared', label: 'Day 20 · MUN 未備降級應急' },
            { id: 'japan_trip', label: 'Day 26 · 日本五日行程 (Big J / Melody)' },
            { id: 'fictional_romance_ready', label: '虛構同儕戀愛 7 路線測試夾具' }
          ].map((sc) => (
            <button
              key={sc.id}
              type="button"
              className="btn"
              data-testid={`qa-scenario-${sc.id}`}
              onClick={() => void loadQaScenario(sc.id)}
            >
              {sc.label}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
