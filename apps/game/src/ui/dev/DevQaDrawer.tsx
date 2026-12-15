import { useMemo, useState } from 'react';
import {
  ALL_SCENES,
  ASSET_REGISTRY,
  CHARACTER_BY_ID,
  EXPANSION_SCENE_META
} from '@hsiabo/content';
import {
  computeNarrativeCoverageReport,
  evaluateExpansionSceneEligibility,
  getAllExternalFlagSnapshot
} from '@hsiabo/game-core';
import { gameAssetResolver, useGameStore } from '../../store/useGameStore';
import { AssetImage } from '../components/AssetImage';

export function DevQaDrawer() {
  const gameState = useGameStore((s) => s.gameState);
  const phaserTextureStats = useGameStore((s) => s.phaserTextureStats);
  const assetOverrides = useGameStore((s) => s.assetOverrides);
  const launchSceneDirectForQa = useGameStore((s) => s.launchSceneDirectForQa);
  const setAssetOverride = useGameStore((s) => s.setAssetOverride);
  const loadQaScenario = useGameStore((s) => s.loadQaScenario);

  const [tab, setTab] = useState<'scenes' | 'coverage' | 'flags' | 'assets' | 'scenarios'>('scenes');
  const [search, setSearch] = useState('');
  const [catFilter, setCatFilter] = useState<string>('all');
  const [poolFilter, setPoolFilter] = useState<string>('all');
  const [limit, setLimit] = useState(80);

  const filteredScenes = useMemo(() => {
    return ALL_SCENES.filter((s) => {
      if (catFilter !== 'all' && s.category !== catFilter) return false;
      const meta = EXPANSION_SCENE_META[s.id];
      const pool = meta?.pool ?? 'base';
      if (poolFilter !== 'all' && pool !== poolFilter) return false;
      if (!search.trim()) return true;
      const q = search.toLowerCase();
      return (
        s.id.toLowerCase().includes(q) ||
        s.title.toLowerCase().includes(q) ||
        s.trigger.toLowerCase().includes(q) ||
        (meta?.arcTitle?.toLowerCase().includes(q) ?? false)
      );
    });
  }, [catFilter, poolFilter, search]);

  const coverage = useMemo(() => {
    if (!gameState || tab !== 'coverage') return null;
    return computeNarrativeCoverageReport(gameState, gameAssetResolver);
  }, [gameState, tab]);

  const externalFlags = gameState ? getAllExternalFlagSnapshot(gameState) : {};
  const swapTargetKey = 'characters/qvb/vn/neutral.png';
  const swapPropKey = 'world/props/bed.png';

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }} data-testid="dev-qa-drawer">
      <div className="badge badge-warn" style={{ alignSelf: 'flex-start' }}>
        QA / 開發診斷抽屜（僅隔離唯讀預覽，不會竄改一般玩家正常遊玩條件）
      </div>

      <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
        <button
          type="button"
          className={`btn btn-sm ${tab === 'scenes' ? 'btn-primary' : ''}`}
          data-testid="qa-tab-scenes"
          onClick={() => setTab('scenes')}
        >
          1,000 場景瀏覽器 ({ALL_SCENES.length})
        </button>
        <button
          type="button"
          className={`btn btn-sm ${tab === 'coverage' ? 'btn-primary' : ''}`}
          data-testid="qa-tab-coverage"
          onClick={() => setTab('coverage')}
        >
          敘事覆蓋率儀表板
        </button>
        <button
          type="button"
          className={`btn btn-sm ${tab === 'flags' ? 'btn-primary' : ''}`}
          onClick={() => setTab('flags')}
        >
          External Flags ({Object.keys(externalFlags).length})
        </button>
        <button
          type="button"
          className={`btn btn-sm ${tab === 'assets' ? 'btn-primary' : ''}`}
          onClick={() => setTab('assets')}
        >
          Asset Swap 與貼圖監測
        </button>
        <button
          type="button"
          className={`btn btn-sm ${tab === 'scenarios' ? 'btn-primary' : ''}`}
          onClick={() => setTab('scenarios')}
        >
          QA 測試情境夾具
        </button>
      </div>

      {tab === 'scenes' && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
          <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
            <input
              className="input"
              data-testid="qa-scene-search"
              style={{ maxWidth: 230 }}
              placeholder="搜尋 Scene ID / 標題 / Arc..."
              value={search}
              onChange={(e) => {
                setSearch(e.target.value);
                setLimit(80);
              }}
            />
            <select
              className="input"
              style={{ maxWidth: 150 }}
              value={catFilter}
              onChange={(e) => {
                setCatFilter(e.target.value);
                setLimit(80);
              }}
            >
              <option value="all">全部分類 ({ALL_SCENES.length})</option>
              <option value="story">story (14)</option>
              <option value="routes">routes (266)</option>
              <option value="dialogue">dialogue (285)</option>
              <option value="events">events (403)</option>
              <option value="endings">endings (32)</option>
            </select>
            <select
              className="input"
              style={{ maxWidth: 165 }}
              value={poolFilter}
              onChange={(e) => {
                setPoolFilter(e.target.value);
                setLimit(80);
              }}
            >
              <option value="all">全部來源庫 (1,000)</option>
              <option value="base">原版核心 (307)</option>
              <option value="arcs">支線 Arcs (210)</option>
              <option value="daily">階段日常 Daily (180)</option>
              <option value="outings">約會變體 Outings (105)</option>
              <option value="campus">群組/校園 Campus (90)</option>
              <option value="special">節日/夢境 Special (63)</option>
              <option value="ngplus">New Game+ (45)</option>
            </select>
          </div>

          <div style={{ fontSize: 12, color: '#cfc8de' }}>
            符合條件：<strong>{filteredScenes.length}</strong> / {ALL_SCENES.length} 場（顯示前 {Math.min(limit, filteredScenes.length)} 筆；「唯讀預覽」採隔離重播，不影響一般遊玩進度）
          </div>

          <div style={{ display: 'flex', flexDirection: 'column', gap: 6, maxHeight: 330, overflowY: 'auto' }}>
            {filteredScenes.slice(0, limit).map((s) => {
              const meta = EXPANSION_SCENE_META[s.id];
              const completed = Boolean(gameState?.completedScenes[s.id]);
              const elig = gameState
                ? evaluateExpansionSceneEligibility(gameState, s.id, { contextMode: 'any' })
                : null;
              return (
                <div
                  key={s.id}
                  className="card"
                  style={{ padding: 8, display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8 }}
                >
                  <div style={{ minWidth: 0 }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 6, flexWrap: 'wrap' }}>
                      <strong style={{ fontSize: 12 }}>{s.id}</strong>
                      <span style={{ fontSize: 12 }}>{s.title}</span>
                      {meta && <span className="badge">{meta.pool}</span>}
                      {completed && <span className="badge badge-sakura">已完成</span>}
                      {elig && !completed && (
                        <span className={`badge ${elig.eligible ? 'badge-sky' : ''}`}>
                          {elig.eligible ? '一般遊玩目前可觸發' : `未達：${elig.reasonCode}`}
                        </span>
                      )}
                    </div>
                    <div style={{ fontSize: 10, color: '#cfc8de', marginTop: 2 }}>
                      cat: {s.category} · mode: {s.mode} · trigger: {s.trigger}
                      {meta ? ` · avail: ${meta.availability}${meta.location ? `@${meta.location}` : ''}` : ''}
                    </div>
                  </div>
                  <button
                    type="button"
                    className="btn btn-primary btn-sm"
                    data-testid={`qa-replay-${s.id}`}
                    onClick={() => launchSceneDirectForQa(s.id)}
                  >
                    唯讀預覽
                  </button>
                </div>
              );
            })}
            {filteredScenes.length > limit && (
              <button type="button" className="btn btn-sm" onClick={() => setLimit((n) => n + 100)}>
                顯示更多 ({filteredScenes.length - limit} 筆未顯示)
              </button>
            )}
          </div>
        </div>
      )}

      {tab === 'coverage' && coverage && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 10, maxHeight: 410, overflowY: 'auto' }} data-testid="coverage-dashboard">
          {/* Top Metrics */}
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(145px, 1fr))', gap: 8 }}>
            <div className="card" style={{ padding: 10 }}>
              <div style={{ fontSize: 11, color: '#cfc8de' }}>總場景與完成度</div>
              <strong style={{ fontSize: 16 }}>
                {coverage.completedTotal} / {coverage.totalScenes}
              </strong>
              <div style={{ fontSize: 10, color: '#cfc8de' }}>
                原版 {coverage.completedBase}/{coverage.baseScenes} · 擴充 {coverage.completedExpansion}/{coverage.expansionScenes}
              </div>
            </div>
            <div className="card" style={{ padding: 10 }}>
              <div style={{ fontSize: 11, color: '#cfc8de' }}>正常遊玩圖可達性</div>
              <strong style={{ fontSize: 16 }}>
                {coverage.reachableSummary.normalPlayScenes} 一般 / {coverage.reachableSummary.ngPlusScenes} NG+
              </strong>
              <div style={{ fontSize: 10, color: '#cfc8de' }}>
                戀愛閘門保留：{coverage.reachableSummary.optionalGatedScenes} · 斷裂不可達：{coverage.reachableSummary.unreachableCount}
              </div>
            </div>
            <div className="card" style={{ padding: 10 }}>
              <div style={{ fontSize: 11, color: '#cfc8de' }}>資源鍵缺失檢查</div>
              <strong style={{ fontSize: 16, color: coverage.missingAssetKeys.length === 0 ? '#89cfa3' : '#e58b88' }}>
                {coverage.missingAssetKeys.length} 缺失
              </strong>
              <div style={{ fontSize: 10, color: '#cfc8de' }}>全數共用現有 Asset Registry</div>
            </div>
          </div>

          {/* 6 Expansion Pools Breakdown */}
          <div className="card" style={{ padding: 10 }}>
            <strong style={{ fontSize: 12, color: 'var(--accent-sky)' }}>擴充池狀態分布 (Expansion Pools)</strong>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: 6, marginTop: 8 }}>
              {coverage.pools.map((p) => (
                <div key={p.pool} style={{ padding: 8, borderRadius: 8, background: 'rgba(255,255,255,0.04)', fontSize: 11 }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                    <strong>{p.pool.toUpperCase()} ({p.total})</strong>
                    <span>完成 {p.completed}</span>
                  </div>
                  <div style={{ color: '#cfc8de', marginTop: 3 }}>
                    可觸發 {p.eligibleNow} · 前置/等待 {p.prereqOrWait} · 地點/同場 {p.castOrLocUnavailable} · 冷卻 {p.coolingDown} · 閘門/上限 {p.gatedOrCap}
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* 7 Character Routes + Optional Arcs Summary */}
          <div className="card" style={{ padding: 10 }}>
            <strong style={{ fontSize: 12, color: 'var(--accent-sakura)' }}>角色主線與 35 條擴充支線進度</strong>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: 6, marginTop: 8 }}>
              {coverage.routes.map((r) => (
                <div key={r.characterId} style={{ padding: 7, borderRadius: 8, background: 'rgba(255,255,255,0.04)', fontSize: 11 }}>
                  <strong>{CHARACTER_BY_ID[r.characterId]?.displayName ?? r.characterId}</strong>
                  <div>主線：{r.mainRouteCompleted}/{r.mainRouteTotal} 章</div>
                  <div>支線 Arcs：{r.arcsCompleted}/{r.arcsTotal} 條（{r.arcChaptersCompleted}/{r.arcChaptersTotal} 話）</div>
                </div>
              ))}
            </div>
          </div>

          {/* Optional Arcs Detail */}
          <div className="card" style={{ padding: 10 }}>
            <strong style={{ fontSize: 12 }}>35 條可選支線逐條檢查 (Optional Arcs)</strong>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 4, marginTop: 6, maxHeight: 160, overflowY: 'auto' }}>
              {coverage.arcs.map((a) => (
                <div key={a.arcId} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', fontSize: 11, padding: '4px 6px', borderBottom: '1px solid rgba(255,255,255,0.06)' }}>
                  <span>
                    <strong>{a.arcId}</strong> · {a.title} ({a.completedChapters}/{a.totalChapters}) [{a.pace}]
                  </span>
                  <span className={`badge ${a.nextEligibleNow ? 'badge-sky' : ''}`}>
                    {a.nextChapterId === null ? '已全破' : a.nextEligibleNow ? `可開 ${a.nextChapterId}` : a.blockedReason ?? '條件未滿'}
                  </span>
                </div>
              ))}
            </div>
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
            <div>預估解碼紋理 GPU 記憶體：{phaserTextureStats.estimatedDecodedMb} MiB ({phaserTextureStats.estimatedDecodedBytes} bytes)</div>
            <div>紋理快取命中 / 未命中 / 回收：{phaserTextureStats.cacheHits} / {phaserTextureStats.cacheMisses} / {phaserTextureStats.evictions}</div>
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
