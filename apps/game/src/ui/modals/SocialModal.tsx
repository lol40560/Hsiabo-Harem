import { useState } from 'react';
import { CHARACTER_BY_ID, type CharacterId } from '@hsiabo/content';
import { getAllRelationshipSummaries } from '@hsiabo/game-core';
import { ChevronDown, ChevronRight, Gift, Heart, MessageSquare, Shield, Trophy, Users } from 'lucide-react';
import { useGameStore } from '../../store/useGameStore';
import { AssetImage } from '../components/AssetImage';

const STAGE_LABEL_ZH: Record<string, string> = {
  acquaintances: '點頭之交',
  friends: '朋友',
  close_friends: '摯友',
  mutual_interest: '互有好感',
  dating: '約會中',
  relationship: '正式交往'
};

export function SocialModal() {
  const gameState = useGameStore((s) => s.gameState);
  const user = useGameStore((s) => s.user);
  const activeDeviceId = useGameStore((s) => s.activeDeviceId);
  const friends = useGameStore((s) => s.friends);
  const feed = useGameStore((s) => s.feed);
  const leaderboard = useGameStore((s) => s.leaderboard);
  const leaderboardCategory = useGameStore((s) => s.leaderboardCategory);
  const leaderboardScope = useGameStore((s) => s.leaderboardScope);
  const developerMode = useGameStore((s) => s.developerMode);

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
  const openModal = useGameStore((s) => s.openModal);

  const [tab, setTab] = useState<'bonds' | 'platform'>('bonds');
  const [selectedChar, setSelectedChar] = useState<CharacterId>('qvb');
  const [friendHandle, setFriendHandle] = useState('');
  const [feedScope, setFeedScope] = useState<'all' | 'friends'>('all');
  const [showSyncTools, setShowSyncTools] = useState(false);

  if (!gameState) return null;
  const rels = getAllRelationshipSummaries(gameState);
  const activeRel = rels.find((r) => r.characterId === selectedChar) ?? rels[0];

  const renderStatBar = (label: string, val: number, color: string) => (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 3 }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 11.5 }}>
        <span>{label}</span>
        <strong>{val}/100</strong>
      </div>
      <div style={{ height: 7, background: 'rgba(41, 38, 56, 0.14)', borderRadius: 999, overflow: 'hidden' }}>
        <div style={{ width: `${Math.min(100, val)}%`, height: '100%', background: color, borderRadius: 999 }} />
      </div>
    </div>
  );

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }} data-testid="social-modal">
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 8 }}>
        <div className="seg-tabs">
          <button
            type="button"
            className={`seg-tab ${tab === 'bonds' ? 'active' : ''}`}
            onClick={() => setTab('bonds')}
          >
            <Heart size={12} style={{ marginRight: 4 }} /> 人物羈絆檔案
          </button>
          <button
            type="button"
            className={`seg-tab ${tab === 'platform' ? 'active' : ''}`}
            data-testid="social-tab-platform"
            onClick={() => setTab('platform')}
          >
            <Users size={12} style={{ marginRight: 4 }} /> 本地社群預覽
          </button>
        </div>

        {tab === 'bonds' && (
          <button type="button" className="btn btn-sky btn-sm" onClick={checkAndTriggerEnding}>
            <Trophy size={13} /> 檢視達成結局條件
          </button>
        )}
      </div>

      {tab === 'bonds' ? (
        <div style={{ display: 'grid', gridTemplateColumns: 'minmax(180px, 0.85fr) 1.6fr', gap: 14 }}>
          {/* Left Roster */}
          <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
            {rels.map((r) => {
              const isSel = r.characterId === selectedChar;
              return (
                <button
                  key={r.characterId}
                  type="button"
                  onClick={() => setSelectedChar(r.characterId)}
                  className="btn"
                  style={{
                    justifyContent: 'space-between',
                    padding: '8px 10px',
                    background: isSel ? 'rgba(229, 169, 189, 0.22)' : 'rgba(255, 247, 236, 0.04)',
                    borderColor: isSel ? 'var(--accent-sakura)' : 'rgba(255, 247, 236, 0.1)'
                  }}
                >
                  <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                    <AssetImage
                      logicalKey={`characters/${r.characterId}/vn/neutral.png`}
                      alt={CHARACTER_BY_ID[r.characterId].displayName}
                      style={{ width: 28, height: 34, objectFit: 'contain' }}
                    />
                    <strong>{CHARACTER_BY_ID[r.characterId].displayName}</strong>
                  </div>
                  <span className="badge" style={{ fontSize: 10 }}>
                    {STAGE_LABEL_ZH[r.stage] ?? r.stage}
                  </span>
                </button>
              );
            })}
          </div>

          {/* Right Dossier Card */}
          <div className="surface-paper" style={{ display: 'flex', flexDirection: 'column', gap: 12, justifyContent: 'space-between' }}>
            <div style={{ display: 'flex', gap: 16, alignItems: 'center', flexWrap: 'wrap' }}>
              <div
                style={{
                  width: 96,
                  height: 132,
                  borderRadius: 14,
                  background: 'linear-gradient(180deg, rgba(157,188,216,0.22), rgba(229,169,189,0.2))',
                  display: 'flex',
                  alignItems: 'flex-end',
                  justifyContent: 'center',
                  overflow: 'hidden'
                }}
              >
                <AssetImage
                  logicalKey={`characters/${activeRel.characterId}/vn/smile.png`}
                  alt={CHARACTER_BY_ID[activeRel.characterId].displayName}
                  style={{ height: 124, objectFit: 'contain' }}
                />
              </div>
              <div style={{ flex: 1, minWidth: 160 }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
                  <h3 style={{ margin: 0, fontSize: 20 }}>
                    {CHARACTER_BY_ID[activeRel.characterId].displayName}
                  </h3>
                  <span className="badge" style={{ background: '#292638', color: '#FFF7EC' }}>
                    {STAGE_LABEL_ZH[activeRel.stage] ?? activeRel.stage}
                  </span>
                </div>
                <div style={{ fontSize: 12, color: 'var(--text-dark-muted)', marginTop: 4 }}>
                  CP 值：{activeRel.cp} · {activeRel.birthdayDisclosed ? '已交換生日紀念' : '日常相處中'}
                </div>
                {activeRel.outcome && (
                  <div className="badge" style={{ marginTop: 6, background: '#e5a9bd', color: '#292638' }}>
                    已達成結局：{String(activeRel.outcome)}
                  </div>
                )}
              </div>
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10 }}>
              {renderStatBar('熟悉度 Familiarity', activeRel.familiarity, '#9DBCD8')}
              {renderStatBar('信任度 Trust', activeRel.trust, '#89cfa3')}
              {renderStatBar('好感度 Affection', activeRel.affection, '#E5A9BD')}
              {renderStatBar('尷尬度 Awkwardness', activeRel.awkwardness, '#B5A3D1')}
            </div>

            <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', borderTop: '1px solid var(--border-ivory)', paddingTop: 10 }}>
              <button type="button" className="btn btn-primary btn-sm" onClick={() => talkToNpc(activeRel.characterId, 'stage_chat')}>
                <MessageSquare size={13} /> 階段對話
              </button>
              <button type="button" className="btn btn-sky btn-sm" onClick={() => talkToNpc(activeRel.characterId, 'route_next')}>
                推進專屬劇情
              </button>
              <button type="button" className="btn btn-ivory btn-sm" onClick={() => openModal('phone', { phoneApp: 'contacts' })}>
                約定外出
              </button>
              {activeRel.pendingGiftStage && (
                <button type="button" className="btn btn-primary btn-sm" onClick={() => talkToNpc(activeRel.characterId, 'claim_gift')}>
                  <Gift size={13} /> 收下 {STAGE_LABEL_ZH[activeRel.pendingGiftStage]} 紀念品
                </button>
              )}
            </div>
          </div>
        </div>
      ) : (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 8 }}>
            <span className="badge badge-preview">
              <Shield size={12} /> LOCAL PREVIEW：本機模擬社群功能（無真實連線、無個人隱私外流）
            </span>
            <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
              <span style={{ fontSize: 12, alignSelf: 'center' }}>{user?.displayName}</span>
              <button type="button" className="btn btn-sm" onClick={() => void signInAsGuest()}>訪客</button>
              <button type="button" className="btn btn-sm" onClick={() => void signInPreviewProfile('preview_a')}>預覽帳號 A</button>
              <button type="button" className="btn btn-sm" onClick={() => void linkGuestSaves('preview_a')}>匯入訪客存檔</button>
              <button type="button" className="btn btn-danger btn-sm" onClick={() => void signOutUser()}>登出</button>
            </div>
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(250px, 1fr))', gap: 12 }}>
            {/* Friends */}
            <div className="surface-glass" style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
              <strong>好友名單 (Local Preview)</strong>
              <div style={{ display: 'flex', gap: 6 }}>
                <input
                  className="input"
                  value={friendHandle}
                  onChange={(e) => setFriendHandle(e.target.value)}
                  placeholder="輸入好友代號 (@gamma_demo)"
                />
                <button
                  type="button"
                  className="btn btn-primary btn-sm"
                  onClick={() => {
                    void sendFriendReq(friendHandle);
                    setFriendHandle('');
                  }}
                >
                  邀請
                </button>
              </div>
              <div style={{ display: 'flex', flexDirection: 'column', gap: 5 }}>
                {friends.map((f) => (
                  <div key={f.userId} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', fontSize: 12 }}>
                    <span>{f.displayName} ({f.status})</span>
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
                          <button type="button" className="btn btn-sm" onClick={() => void reportFriendUser(f.userId, '回報')}>檢舉</button>
                        </>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* Feed & Casual Leaderboard */}
            <div className="surface-glass" style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <strong>休閒排行 (未驗證預覽)</strong>
                <div className="seg-tabs" style={{ padding: 2 }}>
                  <button
                    type="button"
                    className={`seg-tab ${leaderboardScope === 'global' ? 'active' : ''}`}
                    style={{ padding: '2px 8px' }}
                    onClick={() => void setLeaderboardFilter(leaderboardCategory, 'global')}
                  >
                    全域
                  </button>
                  <button
                    type="button"
                    className={`seg-tab ${leaderboardScope === 'friends' ? 'active' : ''}`}
                    style={{ padding: '2px 8px' }}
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
                  <span>#{idx + 1} {row.displayName}</span>
                  <strong>{row.score} ({row.difficulty})</strong>
                </div>
              ))}
              <div style={{ borderTop: '1px solid rgba(255,247,236,0.1)', paddingTop: 6, marginTop: 4 }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <strong style={{ fontSize: 12 }}>成就動態</strong>
                  <button type="button" className="btn btn-sm" onClick={() => setFeedScope((s) => (s === 'all' ? 'friends' : 'all'))}>
                    篩選：{feedScope === 'all' ? '全部' : '好友'}
                  </button>
                </div>
                {feed.length === 0 ? (
                  <div style={{ fontSize: 11, color: 'var(--text-light-muted)', marginTop: 4 }}>尚無公開成就分享</div>
                ) : (
                  feed.slice(0, 3).map((f) => (
                    <div key={f.id} style={{ fontSize: 11, marginTop: 3 }}>
                      • {f.displayName} 分享了「{f.achievementName}」
                    </div>
                  ))
                )}
              </div>
            </div>
          </div>

          {/* Collapsible Multi-device Sync Preview Accordion */}
          <div className="surface-glass" style={{ padding: 10 }}>
            <button
              type="button"
              className="btn btn-sm"
              style={{ width: '100%', justifyContent: 'space-between' }}
              onClick={() => setShowSyncTools((v) => !v)}
            >
              <span>模擬多裝置同步與版本衝突工具 ({activeDeviceId.toUpperCase()} · v{gameState.revision})</span>
              {showSyncTools || developerMode ? <ChevronDown size={14} /> : <ChevronRight size={14} />}
            </button>
            {(showSyncTools || developerMode) && (
              <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap', marginTop: 8 }}>
                <button type="button" className={`btn btn-sm ${activeDeviceId === 'device_a' ? 'btn-primary' : ''}`} onClick={() => void switchPreviewDevice('device_a')}>
                  裝置 A
                </button>
                <button type="button" className={`btn btn-sm ${activeDeviceId === 'device_b' ? 'btn-primary' : ''}`} onClick={() => void switchPreviewDevice('device_b')}>
                  裝置 B
                </button>
                <button type="button" className="btn btn-sky btn-sm" data-testid="cloud-push-btn" onClick={() => void pushToPreviewCloud()}>
                  推送雲端同步
                </button>
                <button type="button" className="btn btn-sm badge-warn" data-testid="simulate-conflict-btn" onClick={() => void simulateDivergentDeviceEdit()}>
                  模擬離線分歧衝突
                </button>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
