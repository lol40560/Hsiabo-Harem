import { useState } from 'react';
import { CHARACTER_BY_ID } from '@hsiabo/content';
import { getAllRelationshipSummaries } from '@hsiabo/game-core';
import { useGameStore } from '../../store/useGameStore';

export function SocialModal() {
  const gameState = useGameStore((s) => s.gameState);
  const user = useGameStore((s) => s.user);
  const activeDeviceId = useGameStore((s) => s.activeDeviceId);
  const friends = useGameStore((s) => s.friends);
  const feed = useGameStore((s) => s.feed);
  const leaderboard = useGameStore((s) => s.leaderboard);
  const leaderboardCategory = useGameStore((s) => s.leaderboardCategory);
  const leaderboardScope = useGameStore((s) => s.leaderboardScope);

  const talkToNpc = useGameStore((s) => s.talkToNpc);
  const checkAndTriggerEnding = useGameStore((s) => s.checkAndTriggerEnding);
  const signInAsGuest = useGameStore((s) => s.signInAsGuest);
  const signInPreviewProfile = useGameStore((s) => s.signInPreviewProfile);
  const linkGuestSaves = useGameStore((s) => s.linkGuestSaves);
  const signOutUser = useGameStore((s) => s.signOutUser);
  const switchPreviewDevice = useGameStore((s) => s.switchPreviewDevice);
  const pushToPreviewCloud = useGameStore((s) => s.pushToPreviewCloud);
  const simulateDivergentDeviceEdit = useGameStore((s) => s.simulateDivergentDeviceEdit);
  const sendFriendReq = useGameStore((s) => s.sendFriendReq);
  const respondFriendReq = useGameStore((s) => s.respondFriendReq);
  const blockFriendUser = useGameStore((s) => s.blockFriendUser);
  const reportFriendUser = useGameStore((s) => s.reportFriendUser);
  const setLeaderboardFilter = useGameStore((s) => s.setLeaderboardFilter);

  const [tab, setTab] = useState<'relationships' | 'platform'>('relationships');
  const [friendHandle, setFriendHandle] = useState('');
  const [feedScope, setFeedScope] = useState<'all' | 'friends'>('all');

  if (!gameState) return null;
  const rels = getAllRelationshipSummaries(gameState);

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }} data-testid="social-modal">
      <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
        <button
          type="button"
          className={`btn btn-sm ${tab === 'relationships' ? 'btn-primary' : ''}`}
          onClick={() => setTab('relationships')}
        >
          角色關係總覽（單機私密）
        </button>
        <button
          type="button"
          className={`btn btn-sm ${tab === 'platform' ? 'btn-primary' : ''}`}
          data-testid="social-tab-platform"
          onClick={() => setTab('platform')}
        >
          本地帳號 / 好友 / 同步 / 排行榜 (LOCAL PREVIEW)
        </button>
      </div>

      {tab === 'relationships' ? (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 8 }}>
            <span style={{ fontSize: 12, color: '#cfc8de' }}>
              私人關係與路線數值不會公開至社交動態或排行榜。
              {gameState.qaConfig.fictionalRomanceEnabled
                ? '（虛構同儕戀愛測試閘門：已開啟）'
                : '（一般預設：僅友情線，戀愛線關閉）'}
            </span>
            <button type="button" className="btn btn-sky btn-sm" onClick={checkAndTriggerEnding}>
              檢查可結算的人生/秘密結局
            </button>
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(230px, 1fr))', gap: 10 }}>
            {rels.map((r) => (
              <div key={r.characterId} className="card" style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <strong>{CHARACTER_BY_ID[r.characterId].displayName}</strong>
                  <span className="badge">{r.stage}</span>
                </div>
                <div style={{ fontSize: 12, color: '#cfc8de' }}>
                  熟悉 {r.familiarity} · 信任 {r.trust} · 好感 {r.affection} · CP {r.cp}
                </div>
                {r.outcome && <span className="badge badge-preview">結果：{String(r.outcome)}</span>}
                <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap', marginTop: 4 }}>
                  <button type="button" className="btn btn-sm" onClick={() => talkToNpc(r.characterId, 'stage_chat')}>
                    階段對話
                  </button>
                  <button type="button" className="btn btn-sm" onClick={() => talkToNpc(r.characterId, 'route_next')}>
                    推進路線
                  </button>
                  {r.pendingGiftStage && (
                    <button type="button" className="btn btn-primary btn-sm" onClick={() => talkToNpc(r.characterId, 'claim_gift')}>
                      🎁 領取記憶
                    </button>
                  )}
                </div>
              </div>
            ))}
          </div>
        </div>
      ) : (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
          <div className="badge badge-preview" style={{ alignSelf: 'flex-start', padding: '4px 10px' }}>
            ⚠ LOCAL PREVIEW ADAPTER：非正式連線，無真實 OAuth、無雲端伺服器、排行榜未經伺服器驗證
          </div>

          {/* Account & Sync */}
          <div className="card" style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 8 }}>
              <div>
                <strong>目前身份：{user?.displayName}</strong> ({user?.handle})
                <div style={{ fontSize: 11, color: '#cfc8de' }}>
                  目前模擬裝置：<strong>{activeDeviceId.toUpperCase()}</strong> · 存檔修訂版 v{gameState.revision} (Base v{gameState.baseRevision})
                </div>
              </div>
              <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
                <button type="button" className="btn btn-sm" onClick={() => void signInAsGuest()}>訪客</button>
                <button type="button" className="btn btn-sm" onClick={() => void signInPreviewProfile('preview_a')}>預覽帳號 A</button>
                <button type="button" className="btn btn-sm" onClick={() => void linkGuestSaves('preview_a')}>將訪客存檔連結至帳號 A</button>
                <button type="button" className="btn btn-danger btn-sm" onClick={() => void signOutUser()}>登出</button>
              </div>
            </div>

            <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap', borderTop: '1px solid var(--border-subtle)', paddingTop: 8 }}>
              <button type="button" className={`btn btn-sm ${activeDeviceId === 'device_a' ? 'btn-primary' : ''}`} onClick={() => void switchPreviewDevice('device_a')}>
                裝置 A
              </button>
              <button type="button" className={`btn btn-sm ${activeDeviceId === 'device_b' ? 'btn-primary' : ''}`} onClick={() => void switchPreviewDevice('device_b')}>
                裝置 B
              </button>
              <button type="button" className="btn btn-sky btn-sm" data-testid="cloud-push-btn" onClick={() => void pushToPreviewCloud()}>
                推送模擬雲端同步
              </button>
              <button type="button" className="btn btn-sm badge-warn" data-testid="simulate-conflict-btn" onClick={() => void simulateDivergentDeviceEdit()}>
                模擬裝置 A/B 離線分歧衝突
              </button>
            </div>
          </div>

          {/* Friends */}
          <div className="card" style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
            <strong>好友管理 (Local Preview)</strong>
            <div style={{ display: 'flex', gap: 6 }}>
              <input
                className="input"
                value={friendHandle}
                onChange={(e) => setFriendHandle(e.target.value)}
                placeholder="輸入好友代號（例如 @gamma_demo）"
              />
              <button
                type="button"
                className="btn btn-primary btn-sm"
                onClick={() => {
                  void sendFriendReq(friendHandle);
                  setFriendHandle('');
                }}
              >
                送出邀請
              </button>
            </div>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
              {friends.map((f) => (
                <div key={f.userId} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', fontSize: 12 }}>
                  <span>{f.displayName} ({f.handle}) — [{f.status}]</span>
                  <div style={{ display: 'flex', gap: 4 }}>
                    {f.status === 'incoming_request' && (
                      <>
                        <button type="button" className="btn btn-primary btn-sm" onClick={() => void respondFriendReq(f.userId, true)}>接受</button>
                        <button type="button" className="btn btn-sm" onClick={() => void respondFriendReq(f.userId, false)}>婉拒</button>
                      </>
                    )}
                    {f.status !== 'blocked' && (
                      <>
                        <button type="button" className="btn btn-sm" onClick={() => void blockFriendUser(f.userId)}>封鎖</button>
                        <button type="button" className="btn btn-sm" onClick={() => void reportFriendUser(f.userId, '預覽檢舉測試')}>檢舉</button>
                      </>
                    )}
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Feed & Casual Leaderboard */}
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(260px, 1fr))', gap: 10 }}>
            <div className="card" style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <strong>成就分享動態</strong>
                <div style={{ display: 'flex', gap: 4 }}>
                  <button type="button" className={`btn btn-sm ${feedScope === 'all' ? 'btn-primary' : ''}`} onClick={() => setFeedScope('all')}>全部</button>
                  <button type="button" className={`btn btn-sm ${feedScope === 'friends' ? 'btn-primary' : ''}`} onClick={() => setFeedScope('friends')}>僅好友</button>
                </div>
              </div>
              {feed.length === 0 ? (
                <div style={{ fontSize: 12, color: '#cfc8de' }}>尚無分享動態（可到「物品 → 成就」選擇公開分享成就）。</div>
              ) : (
                feed
                  .filter((f) => (feedScope === 'friends' ? friends.some((fr) => fr.userId === f.userId && fr.status === 'friend') || f.userId === user?.userId : true))
                  .map((f) => (
                    <div key={f.id} style={{ fontSize: 12, padding: 6, background: 'rgba(255,247,236,0.05)', borderRadius: 6 }}>
                      <strong>{f.displayName}</strong> 分享了成就：{f.achievementName}
                    </div>
                  ))
              )}
            </div>

            <div className="card" style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 4 }}>
                <strong>休閒排行 (UNVERIFIED)</strong>
                <div style={{ display: 'flex', gap: 4 }}>
                  <button
                    type="button"
                    className={`btn btn-sm ${leaderboardScope === 'global' ? 'btn-primary' : ''}`}
                    onClick={() => void setLeaderboardFilter(leaderboardCategory, 'global')}
                  >
                    全域
                  </button>
                  <button
                    type="button"
                    className={`btn btn-sm ${leaderboardScope === 'friends' ? 'btn-primary' : ''}`}
                    onClick={() => void setLeaderboardFilter(leaderboardCategory, 'friends')}
                  >
                    好友
                  </button>
                </div>
              </div>
              <div style={{ display: 'flex', gap: 4, flexWrap: 'wrap' }}>
                {(['rizz', 'vocab', 'vex', 'annotation'] as const).map((c) => (
                  <button
                    key={c}
                    type="button"
                    className={`btn btn-sm ${leaderboardCategory === c ? 'btn-sky' : ''}`}
                    onClick={() => void setLeaderboardFilter(c, leaderboardScope)}
                  >
                    {c.toUpperCase()}
                  </button>
                ))}
              </div>
              {leaderboard.map((row, idx) => (
                <div key={`${row.userId}_${row.category}`} style={{ display: 'flex', justifyContent: 'space-between', fontSize: 12 }}>
                  <span>#{idx + 1} {row.displayName} ({row.difficulty})</span>
                  <strong>{row.score} [未驗證預覽]</strong>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
