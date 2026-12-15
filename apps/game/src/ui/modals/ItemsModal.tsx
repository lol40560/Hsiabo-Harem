import { useState } from 'react';
import { ACHIEVEMENTS_CONFIG, CHARACTER_BY_ID, CORE_ROMANCE_CANDIDATES, MEMORIES_BY_ID } from '@hsiabo/content';
import { getCounterValueForState, MEMORY_SHELF_ANCHORS } from '@hsiabo/game-core';
import { Award, Backpack, BookOpen, Lock, Share2, Sparkles } from 'lucide-react';
import { useGameStore } from '../../store/useGameStore';
import { AssetImage } from '../components/AssetImage';

export function ItemsModal() {
  const gameState = useGameStore((s) => s.gameState);
  const accountMeta = useGameStore((s) => s.accountMeta);
  const shareAchievementToFeed = useGameStore((s) => s.shareAchievementToFeed);

  const [tab, setTab] = useState<'inventory' | 'shelf' | 'stats' | 'achievements'>('inventory');
  const [charFilter, setCharFilter] = useState<string>('all');
  const [selectedMemoryId, setSelectedMemoryId] = useState<string | null>(null);

  if (!gameState) return null;

  const placedIds = new Set(Object.values(gameState.inventory.shelfPlacements));
  const ownedItems = gameState.inventory.ownedMemoryIds
    .map((id) => MEMORIES_BY_ID[id])
    .filter(Boolean)
    .filter((m) => (charFilter === 'all' ? true : m.character === charFilter));

  const activeItem =
    (selectedMemoryId && MEMORIES_BY_ID[selectedMemoryId]) || ownedItems[0] || null;

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }} data-testid="items-modal">
      <div className="seg-tabs">
        <button type="button" className={`seg-tab ${tab === 'inventory' ? 'active' : ''}`} onClick={() => setTab('inventory')}>
          <Backpack size={12} style={{ marginRight: 4 }} /> 紀念品背包 ({gameState.inventory.ownedMemoryIds.length}/70)
        </button>
        <button type="button" className={`seg-tab ${tab === 'shelf' ? 'active' : ''}`} onClick={() => setTab('shelf')}>
          <Sparkles size={12} style={{ marginRight: 4 }} /> 臥室記憶架 (20格)
        </button>
        <button type="button" className={`seg-tab ${tab === 'stats' ? 'active' : ''}`} onClick={() => setTab('stats')}>
          <BookOpen size={12} style={{ marginRight: 4 }} /> 能力與 Hsiabopedia
        </button>
        <button type="button" className={`seg-tab ${tab === 'achievements' ? 'active' : ''}`} onClick={() => setTab('achievements')}>
          <Award size={12} style={{ marginRight: 4 }} /> 成就 ({accountMeta.achievements.length}/{ACHIEVEMENTS_CONFIG.length})
        </button>
      </div>

      {tab === 'inventory' && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
          <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
            <button type="button" className={`btn btn-sm ${charFilter === 'all' ? 'btn-primary' : ''}`} onClick={() => setCharFilter('all')}>
              全部
            </button>
            {CORE_ROMANCE_CANDIDATES.map((c) => (
              <button
                key={c}
                type="button"
                className={`btn btn-sm ${charFilter === c ? 'btn-primary' : ''}`}
                onClick={() => setCharFilter(c)}
              >
                {CHARACTER_BY_ID[c].displayName}
              </button>
            ))}
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: '1.35fr 1fr', gap: 12 }}>
            <div className="surface-glass" style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(84px, 1fr))', gap: 8, alignContent: 'start', minHeight: 220 }}>
              {ownedItems.length === 0 ? (
                <div style={{ gridColumn: '1 / -1', textAlign: 'center', color: 'var(--text-light-muted)', fontSize: 13, padding: '48px 12px' }}>
                  目前尚未獲得紀念品。提升角色關係至「朋友」或外出約會後將獲得專屬紀念物。
                </div>
              ) : (
                ownedItems.map((m) => (
                  <button
                    key={m.id}
                    type="button"
                    onClick={() => setSelectedMemoryId(m.id)}
                    className="btn"
                    style={{
                      flexDirection: 'column',
                      padding: 8,
                      borderColor: activeItem?.id === m.id ? 'var(--accent-sakura)' : undefined,
                      background: activeItem?.id === m.id ? 'rgba(229,169,189,0.2)' : undefined
                    }}
                  >
                    <AssetImage logicalKey={`memory.${m.id}`} alt={m.name} style={{ width: 38, height: 38, objectFit: 'contain' }} />
                    <span style={{ fontSize: 10, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap', maxWidth: '100%' }}>
                      {m.name}
                    </span>
                  </button>
                ))
              )}
            </div>

            <div className="surface-paper" style={{ display: 'flex', flexDirection: 'column', gap: 8, justifyContent: 'center' }}>
              {activeItem ? (
                <>
                  <div style={{ textAlign: 'center' }}>
                    <AssetImage logicalKey={`memory.${activeItem.id}`} alt={activeItem.name} style={{ width: 72, height: 72, objectFit: 'contain' }} />
                  </div>
                  <strong style={{ fontSize: 16 }}>{activeItem.name}</strong>
                  <span className="badge" style={{ alignSelf: 'flex-start', background: '#292638', color: '#FFF7EC' }}>
                    來自 {CHARACTER_BY_ID[activeItem.character]?.displayName} · {placedIds.has(activeItem.id) ? '已陳列於臥室展示架' : '背包收藏'}
                  </span>
                  <p style={{ margin: 0, fontSize: 12.5, lineHeight: 1.55, color: 'var(--text-dark-muted)' }}>
                    {activeItem.description}
                  </p>
                </>
              ) : (
                <div style={{ textAlign: 'center', color: 'var(--text-dark-muted)', fontSize: 13 }}>
                  點選左側物品以檢視詳細記憶故事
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
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(110px, 1fr))', gap: 8 }}>
            {MEMORY_SHELF_ANCHORS.map((anchorId, idx) => {
              const memId = gameState.inventory.shelfPlacements[anchorId];
              const mem = memId ? MEMORIES_BY_ID[memId] : null;
              return (
                <div key={anchorId} className="surface-glass" style={{ padding: 8, textAlign: 'center', minHeight: 88 }}>
                  <div style={{ fontSize: 10, color: 'var(--text-light-muted)' }}>#{idx + 1}</div>
                  {mem ? (
                    <>
                      <AssetImage logicalKey={`memory.${mem.id}`} alt={mem.name} style={{ width: 38, height: 38, objectFit: 'contain', margin: '4px auto' }} />
                      <div style={{ fontSize: 11, fontWeight: 700 }}>{mem.name}</div>
                    </>
                  ) : (
                    <div style={{ fontSize: 11, opacity: 0.35, marginTop: 18 }}>空置架位</div>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      )}

      {tab === 'stats' && (
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(230px, 1fr))', gap: 12 }}>
          <div className="surface-paper" style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
            <strong>學科與生活能力 (Lv.1–10)</strong>
            {Object.entries(gameState.player.skills).map(([k, val]) => {
              const lv = Math.min(10, Math.floor(val / 10) + 1);
              return (
                <div key={k} style={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 12 }}>
                    <span>{k.toUpperCase()}</span>
                    <span>Lv.{lv} ({val})</span>
                  </div>
                  <div style={{ height: 6, background: 'rgba(41,38,56,0.12)', borderRadius: 99 }}>
                    <div style={{ width: `${val}%`, height: '100%', background: 'var(--accent-sky)', borderRadius: 99 }} />
                  </div>
                </div>
              );
            })}
          </div>
          <div className="surface-glass" style={{ display: 'flex', flexDirection: 'column', gap: 6, fontSize: 13 }}>
            <strong>Hsiabopedia 個人日誌</strong>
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
                    進度 {Math.min(cur, ach.threshold)}/{ach.threshold} · {ach.visibility === 'private' ? '個人私密' : '可公開分享'}
                  </div>
                </div>
                {unlocked && ach.visibility === 'opt_in' && (
                  <button type="button" className="btn btn-sm" onClick={() => void shareAchievementToFeed(ach.id, ach.name)}>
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
