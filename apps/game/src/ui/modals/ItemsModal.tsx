import { useState } from 'react';
import {
  ACHIEVEMENTS_CONFIG,
  CHARACTER_BY_ID,
  CORE_ROMANCE_CANDIDATES,
  MEMORIES_BY_ID,
  MEMORIES_CATALOG
} from '@hsiabo/content';
import { getCounterValueForState, MEMORY_SHELF_ANCHORS } from '@hsiabo/game-core';
import { Award, Backpack, BookOpen, Lock, Share2, Sparkles } from 'lucide-react';
import { useGameStore } from '../../store/useGameStore';
import { AssetImage } from '../components/AssetImage';
import { SakuraTabs } from '../components/sakura';
import { isFeatureUnlocked } from '../featureGates';
import { localizeSkillName } from '../hudLocalization';

export function ItemsModal() {
  const gameState = useGameStore((s) => s.gameState);
  const accountMeta = useGameStore((s) => s.accountMeta);
  const developerMode = useGameStore((s) => s.developerMode);
  const shareAchievementToFeed = useGameStore((s) => s.shareAchievementToFeed);
  const notifyLockedFeature = useGameStore((s) => s.notifyLockedFeature);
  const triggerFirstUseGuideIfNeeded = useGameStore((s) => s.triggerFirstUseGuideIfNeeded);

  const [tab, setTab] = useState<'inventory' | 'shelf' | 'stats' | 'achievements'>('inventory');
  const [charFilter, setCharFilter] = useState<string>('all');
  const [selectedMemoryId, setSelectedMemoryId] = useState<string | null>(null);

  if (!gameState) return null;

  const placedIds = new Set(Object.values(gameState.inventory.shelfPlacements));
  const ownedSet = new Set(gameState.inventory.ownedMemoryIds);
  const metSet = new Set(gameState.metCharacterIds ?? ['melody']);
  const shelfUnlocked = isFeatureUnlocked('memory_shelf', gameState, accountMeta, developerMode);

  const handleSelectTab = (nextTab: 'inventory' | 'shelf' | 'stats' | 'achievements') => {
    if (nextTab === 'shelf' && !shelfUnlocked) {
      notifyLockedFeature('memory_shelf');
      return;
    }
    if (nextTab === 'shelf') triggerFirstUseGuideIfNeeded('memory_shelf');
    setTab(nextTab);
  };

  const filteredCatalog = MEMORIES_CATALOG.filter((m) =>
    charFilter === 'all' ? true : m.character === charFilter
  );
  const unlockedFiltered = filteredCatalog.filter((m) => ownedSet.has(m.id));
  const lockedCount = filteredCatalog.length - unlockedFiltered.length;

  const activeItem =
    selectedMemoryId && ownedSet.has(selectedMemoryId) && MEMORIES_BY_ID[selectedMemoryId]
      ? MEMORIES_BY_ID[selectedMemoryId]
      : unlockedFiltered[0] ?? null;

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }} data-testid="items-modal">
      <SakuraTabs
        ariaLabel="記憶手札分頁"
        activeId={tab}
        onSelect={handleSelectTab}
        items={[
          {
            id: 'inventory',
            label: `回憶圖鑑 (${gameState.inventory.ownedMemoryIds.length}/70)`,
            icon: <Backpack size={12} />
          },
          {
            id: 'shelf',
            label: shelfUnlocked ? '臥室記憶架 (20格)' : '臥室記憶架（未解鎖）',
            icon: shelfUnlocked ? <Sparkles size={12} /> : <Lock size={12} />
          },
          { id: 'stats', label: '能力與 Hsiabopedia', icon: <BookOpen size={12} /> },
          {
            id: 'achievements',
            label: `成就 (${accountMeta.achievements.length}/${ACHIEVEMENTS_CONFIG.length})`,
            icon: <Award size={12} />
          }
        ]}
      />

      {tab === 'inventory' && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
          <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap', alignItems: 'center' }}>
            <button
              type="button"
              className={`btn btn-sm ${charFilter === 'all' ? 'btn-primary' : ''}`}
              onClick={() => setCharFilter('all')}
            >
              全部 ({gameState.inventory.ownedMemoryIds.length}/{MEMORIES_CATALOG.length})
            </button>
            {CORE_ROMANCE_CANDIDATES.map((c) => {
              const met = developerMode || metSet.has(c);
              return (
                <button
                  key={c}
                  type="button"
                  className={`btn btn-sm ${charFilter === c ? 'btn-primary' : ''} ${!met ? 'is-feature-locked' : ''}`}
                  onClick={() => {
                    if (!met) {
                      notifyLockedFeature('social', '在劇情中結識這位角色後，即可篩選其專屬回憶。');
                      return;
                    }
                    setCharFilter(c);
                  }}
                >
                  {met ? (
                    CHARACTER_BY_ID[c].displayName
                  ) : (
                    <>
                      <Lock size={11} style={{ marginRight: 3, verticalAlign: 'middle' }} /> ???
                    </>
                  )}
                </button>
              );
            })}
          </div>

          <div className="collection-journal-grid">
            {/* Left Album Grid: Unlocked items + Neutral Locked Silhouettes (no spoilers) */}
            <div className="collection-album-pane" data-testid="collection-album-grid">
              {unlockedFiltered.map((m) => (
                <button
                  key={m.id}
                  type="button"
                  onClick={() => setSelectedMemoryId(m.id)}
                  className={`collection-slot-card is-unlocked ${
                    activeItem?.id === m.id ? 'is-selected' : ''
                  }`}
                >
                  <div className="collection-slot-frame">
                    <AssetImage
                      logicalKey={`memory.${m.id}`}
                      alt={m.name}
                      style={{ width: 40, height: 40, objectFit: 'contain' }}
                    />
                  </div>
                  <span className="collection-slot-name">{m.name}</span>
                  {placedIds.has(m.id) && <span className="collection-shelf-dot">展示中</span>}
                </button>
              ))}

              {Array.from({ length: Math.min(lockedCount, charFilter === 'all' ? 24 : lockedCount) }).map(
                (_, idx) => (
                  <div
                    key={`locked_${charFilter}_${idx}`}
                    className="collection-slot-card is-locked"
                    aria-label="未解鎖回憶紀念品"
                  >
                    <div className="collection-slot-frame is-silhouette">
                      <Lock size={16} opacity={0.45} />
                    </div>
                    <span className="collection-slot-name">未解鎖回憶</span>
                  </div>
                )
              )}

              {charFilter === 'all' && lockedCount > 24 && (
                <div className="collection-more-locked">
                  尚有 {lockedCount - 24} 件未解鎖回憶等待探索收集
                </div>
              )}
            </div>

            {/* Right Framed Detail Note */}
            <div className="collection-detail-card">
              {activeItem ? (
                <>
                  <div className="collection-detail-photo">
                    <AssetImage
                      logicalKey={`memory.${activeItem.id}`}
                      alt={activeItem.name}
                      style={{ width: 78, height: 78, objectFit: 'contain' }}
                    />
                  </div>
                  <strong className="collection-detail-title">{activeItem.name}</strong>
                  <span className="collection-origin-badge">
                    來自 {CHARACTER_BY_ID[activeItem.character]?.displayName} ·{' '}
                    {placedIds.has(activeItem.id) ? '已陳列於臥室展示架' : '收錄於手札'}
                  </span>
                  <p className="collection-detail-desc">{activeItem.description}</p>
                </>
              ) : (
                <div className="collection-empty-detail">
                  <Sparkles size={22} opacity={0.5} />
                  <div>尚未解鎖此分類的紀念物品。</div>
                  <div style={{ fontSize: 11.5, opacity: 0.72 }}>
                    隨著校園互動與出遊推進，重要紀念將收入相冊並自動陳列於臥室架上。
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {tab === 'shelf' && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
          <div style={{ fontSize: 12, color: 'var(--text-light-muted)' }}>
            固定 20 格臥室實木展示架（紀念品純屬回憶收藏，不提供數值加成）。
          </div>
          <div className="memory-shelf-board" data-testid="memory-shelf-board">
            {MEMORY_SHELF_ANCHORS.map((anchorId, idx) => {
              const memId = gameState.inventory.shelfPlacements[anchorId];
              const mem = memId ? MEMORIES_BY_ID[memId] : null;
              return (
                <div key={anchorId} className={`memory-shelf-cubby ${mem ? 'is-filled' : 'is-empty'}`}>
                  <span className="memory-cubby-num num-tabular">#{idx + 1}</span>
                  {mem ? (
                    <>
                      <AssetImage
                        logicalKey={`memory.${mem.id}`}
                        alt={mem.name}
                        style={{ width: 38, height: 38, objectFit: 'contain', margin: '4px auto' }}
                      />
                      <div className="memory-cubby-name">{mem.name}</div>
                    </>
                  ) : (
                    <div className="memory-cubby-placeholder">空置架位</div>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      )}

      {tab === 'stats' && (
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(230px, 1fr))', gap: 12 }}>
          <div className="surface-paper" style={{ display: 'flex', flexDirection: 'column', gap: 9 }}>
            <strong style={{ fontSize: 14 }}>學科與生活能力 (Lv.1–10)</strong>
            {Object.entries(gameState.player.skills).map(([k, val]) => {
              const lv = Math.min(10, Math.floor(val / 10) + 1);
              return (
                <div key={k} style={{ display: 'flex', flexDirection: 'column', gap: 3 }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 12 }}>
                    <span>{localizeSkillName(k)}</span>
                    <span className="num-tabular">
                      Lv.{lv} ({val})
                    </span>
                  </div>
                  <div style={{ height: 6, background: 'rgba(41,38,56,0.12)', borderRadius: 99 }}>
                    <div
                      style={{
                        width: `${val}%`,
                        height: '100%',
                        background: 'var(--brand-sky)',
                        borderRadius: 99
                      }}
                    />
                  </div>
                </div>
              );
            })}
          </div>
          <div className="sakura-surface-album" style={{ display: 'flex', flexDirection: 'column', gap: 7, fontSize: 13 }}>
            <strong style={{ fontSize: 14 }}>Hsiabopedia 個人日誌</strong>
            <div>QVB 突兀提及次數：{gameState.hsiabopedia.qvbMentions}</div>
            <div>偷偷讀書總時數：{gameState.hsiabopedia.secretBookMinutes} 分鐘</div>
            <div>否認在讀書次數：{gameState.hsiabopedia.bookDenials} 次</div>
            <div>Annotation 總投入：{gameState.hsiabopedia.annotationMinutesTotal} 分鐘</div>
            <div>整理思緒／抓頭次數：{gameState.hsiabopedia.headScratches} 次</div>
            <div>VEX 競技場勝場：{gameState.hsiabopedia.vexWins} 場</div>
          </div>
        </div>
      )}

      {tab === 'achievements' && (
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(250px, 1fr))', gap: 8 }}>
          {ACHIEVEMENTS_CONFIG.map((ach) => {
            const unlocked = accountMeta.achievements.includes(ach.id);
            const cur = getCounterValueForState(gameState, accountMeta, ach.counter);
            return (
              <div
                key={ach.id}
                className="surface-glass"
                style={{
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                  gap: 8,
                  padding: 10,
                  borderColor: unlocked ? 'var(--accent-sakura)' : undefined
                }}
              >
                <div>
                  <strong style={{ display: 'flex', alignItems: 'center', gap: 5, fontSize: 13 }}>
                    {unlocked ? <Award size={14} color="#E5A9BD" /> : <Lock size={13} opacity={0.5} />}
                    {ach.name}
                  </strong>
                  <div style={{ fontSize: 11, color: 'var(--text-light-muted)', marginTop: 2 }}>
                    進度 {Math.min(cur, ach.threshold)}/{ach.threshold} ·{' '}
                    {ach.visibility === 'private' ? '個人私密' : '可公開分享'}
                  </div>
                </div>
                {unlocked && ach.visibility === 'opt_in' && (
                  <button
                    type="button"
                    className="btn btn-sm"
                    onClick={() => void shareAchievementToFeed(ach.id, ach.name)}
                  >
                    <Share2 size={12} /> 分享
                  </button>
                )}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
