import { useState } from 'react';
import { ACHIEVEMENTS_CONFIG, MEMORIES_BY_ID } from '@hsiabo/content';
import { getCounterValueForState, MEMORY_SHELF_ANCHORS } from '@hsiabo/game-core';
import { useGameStore } from '../../store/useGameStore';
import { AssetImage } from '../components/AssetImage';

export function ItemsModal() {
  const gameState = useGameStore((s) => s.gameState);
  const accountMeta = useGameStore((s) => s.accountMeta);
  const shareAchievementToFeed = useGameStore((s) => s.shareAchievementToFeed);
  const [tab, setTab] = useState<'shelf' | 'stats' | 'achievements'>('shelf');

  if (!gameState) return null;

  const placedIds = new Set(Object.values(gameState.inventory.shelfPlacements));
  const overflowIds = gameState.inventory.ownedMemoryIds.filter((id) => !placedIds.has(id));

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }} data-testid="items-modal">
      <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
        <button type="button" className={`btn btn-sm ${tab === 'shelf' ? 'btn-primary' : ''}`} onClick={() => setTab('shelf')}>
          記憶架與物品 ({gameState.inventory.ownedMemoryIds.length}/70)
        </button>
        <button type="button" className={`btn btn-sm ${tab === 'stats' ? 'btn-primary' : ''}`} onClick={() => setTab('stats')}>
          角色能力與 Hsiabopedia
        </button>
        <button type="button" className={`btn btn-sm ${tab === 'achievements' ? 'btn-primary' : ''}`} onClick={() => setTab('achievements')}>
          成就 ({accountMeta.achievements.length}/{ACHIEVEMENTS_CONFIG.length})
        </button>
      </div>

      {tab === 'shelf' && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
          <div style={{ fontSize: 12, color: '#cfc8de' }}>
            臥室固定 20 格記憶展示架（階段紀念品自動填入空位；滿 20 格後自動收納至下方背包溢出區，無 stat 屬性加成）。
          </div>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(120px, 1fr))', gap: 8 }}>
            {MEMORY_SHELF_ANCHORS.map((anchorId, idx) => {
              const memId = gameState.inventory.shelfPlacements[anchorId];
              const mem = memId ? MEMORIES_BY_ID[memId] : null;
              return (
                <div key={anchorId} className="card" style={{ padding: 8, textAlign: 'center', minHeight: 92 }}>
                  <div style={{ fontSize: 10, color: '#cfc8de' }}>架位 #{idx + 1}</div>
                  {mem ? (
                    <>
                      <AssetImage
                        logicalKey={`memory.${mem.id}`}
                        alt={mem.name}
                        style={{ width: 38, height: 38, objectFit: 'contain', margin: '4px auto' }}
                      />
                      <div style={{ fontSize: 11, fontWeight: 700 }}>{mem.name}</div>
                    </>
                  ) : (
                    <div style={{ fontSize: 11, opacity: 0.4, marginTop: 18 }}>空位</div>
                  )}
                </div>
              );
            })}
          </div>
          {overflowIds.length > 0 && (
            <div className="card">
              <strong>背包溢出紀念品 ({overflowIds.length})</strong>
              <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', marginTop: 6 }}>
                {overflowIds.map((id) => (
                  <span key={id} className="badge">{MEMORIES_BY_ID[id]?.name ?? id}</span>
                ))}
              </div>
            </div>
          )}
        </div>
      )}

      {tab === 'stats' && (
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: 10 }}>
          <div className="card">
            <strong>技能分數 (1–10 等級)</strong>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 4, marginTop: 8, fontSize: 12 }}>
              {Object.entries(gameState.player.skills).map(([k, val]) => {
                const lv = Math.min(10, Math.floor(val / 10) + 1);
                return (
                  <div key={k} style={{ display: 'flex', justifyContent: 'space-between' }}>
                    <span>{k.toUpperCase()}</span>
                    <span>Lv.{lv} ({val}/100)</span>
                  </div>
                );
              })}
            </div>
          </div>
          <div className="card">
            <strong>Hsiabopedia 統計</strong>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 4, marginTop: 8, fontSize: 12 }}>
              <div>QVB 提及次數：{gameState.hsiabopedia.qvbMentions}</div>
              <div>偷偷讀書累計：{gameState.hsiabopedia.secretBookMinutes} 分鐘</div>
              <div>否認讀書事件：{gameState.hsiabopedia.bookDenials} 次</div>
              <div>Annotation 總時數：{gameState.hsiabopedia.annotationMinutesTotal} 分鐘</div>
              <div>抓頭次數：{gameState.hsiabopedia.headScratches} 🤔</div>
              <div>VEX 勝場：{gameState.hsiabopedia.vexWins}</div>
            </div>
          </div>
        </div>
      )}

      {tab === 'achievements' && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
          {ACHIEVEMENTS_CONFIG.map((ach) => {
            const unlocked = accountMeta.achievements.includes(ach.id);
            const cur = getCounterValueForState(gameState, accountMeta, ach.counter);
            return (
              <div
                key={ach.id}
                className="card"
                style={{
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                  gap: 8,
                  padding: 10,
                  borderColor: unlocked ? 'var(--accent-sakura)' : 'var(--border-subtle)'
                }}
              >
                <div>
                  <strong>{unlocked ? '🏆 ' : '🔒 '}{ach.name}</strong>
                  <div style={{ fontSize: 11, color: '#cfc8de' }}>
                    進度：{Math.min(cur, ach.threshold)}/{ach.threshold} ({ach.visibility === 'private' ? '隱私' : '可選分享'})
                  </div>
                </div>
                {unlocked && ach.visibility === 'opt_in' && (
                  <button
                    type="button"
                    className="btn btn-sm"
                    onClick={() => void shareAchievementToFeed(ach.id, ach.name)}
                  >
                    分享至動態牆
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
