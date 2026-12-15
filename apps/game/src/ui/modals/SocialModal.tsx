import { useState } from 'react';
import { CHARACTER_BY_ID, MEMORIES_BY_ID, SCENES_BY_ID, type CharacterId } from '@hsiabo/content';
import { getAllRelationshipSummaries } from '@hsiabo/game-core';
import {
  BookHeart,
  ChevronDown,
  ChevronRight,
  Gift,
  Heart,
  MessageSquare,
  Shield,
  Sparkles,
  Trophy,
  Users
} from 'lucide-react';
import { useGameStore } from '../../store/useGameStore';
import { AssetImage } from '../components/AssetImage';
import { SakuraTabs } from '../components/sakura';

const STAGE_LABEL_ZH: Record<string, string> = {
  acquaintances: '點頭之交',
  friends: '朋友',
  close_friends: '摯友',
  mutual_interest: '互有好感',
  dating: '約會中',
  relationship: '正式交往'
};

const CHAR_ACCENT: Record<string, string> = {
  qvb: 'var(--char-qvb)',
  big_c: 'var(--char-big_c)',
  big_a: 'var(--char-big_a)',
  gia: 'var(--char-gia)',
  jj: 'var(--char-jj)',
  big_j: 'var(--char-big_j)',
  melody: 'var(--char-melody)'
};

const CHAR_FLAVOR_ROLE: Record<string, string> = {
  qvb: '同班同學 · 簡短文字與微妙表情',
  big_c: '同班同學 · 嘴硬笑鬧與日常反差',
  big_a: '同班同學 · 「欸你」開場與細膩傾聽',
  gia: '跨校交流 · 日常生活感（虛構同儕）',
  jj: '跨校好友 · MUN 雙人代表搭檔',
  big_j: '日本舊識 · 無厘頭問題與跨國通話',
  melody: '日本舊識 · 星旅攻略與省錢共鳴'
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
  const [showStatsDetails, setShowStatsDetails] = useState(false);
  const [friendHandle, setFriendHandle] = useState('');
  const [feedScope, setFeedScope] = useState<'all' | 'friends'>('all');
  const [showSyncTools, setShowSyncTools] = useState(false);

  if (!gameState) return null;
  const rels = getAllRelationshipSummaries(gameState);
  const activeRel = rels.find((r) => r.characterId === selectedChar) ?? rels[0];
  const activeAccent = CHAR_ACCENT[activeRel.characterId] ?? 'var(--brand-sakura)';

  // Actual shared memories & recorded scenes from real state only (zero invented history)
  const sharedMemories = gameState.inventory.ownedMemoryIds
    .map((id) => MEMORIES_BY_ID[id])
    .filter((m) => m && m.character === activeRel.characterId);

  const completedCharScenes = Object.keys(gameState.completedScenes)
    .map((sid) => SCENES_BY_ID[sid])
    .filter((sc) => sc && sc.character === activeRel.characterId);

  const renderStatBar = (label: string, val: number, color: string) => (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 3 }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 11.5 }}>
        <span>{label}</span>
        <strong className="num-tabular">{val}/100</strong>
      </div>
      <div style={{ height: 7, background: 'rgba(41, 38, 56, 0.14)', borderRadius: 999, overflow: 'hidden' }}>
        <div style={{ width: `${Math.min(100, val)}%`, height: '100%', background: color, borderRadius: 999 }} />
      </div>
    </div>
  );

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }} data-testid="social-modal">
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 8 }}>
        <SakuraTabs
          ariaLabel="社交檢視切換"
          activeId={tab}
          onSelect={setTab}
          items={[
            { id: 'bonds', label: '人物羈絆手札', icon: <Heart size={12} /> },
            {
              id: 'platform',
              label: '本地社群預覽',
              icon: <Users size={12} />,
              testId: 'social-tab-platform'
            }
          ]}
        />

        {tab === 'bonds' && (
          <button type="button" className="btn btn-sky btn-sm" onClick={checkAndTriggerEnding}>
            <Trophy size={13} /> 檢視達成結局條件
          </button>
        )}
      </div>

      {tab === 'bonds' ? (
        <div className="bond-journal-layout">
          {/* Left Character Bookmark Roster */}
          <div className="bond-roster-col" role="listbox" aria-label="人物名單">
            {rels.map((r) => {
              const isSel = r.characterId === selectedChar;
              const charAccent = CHAR_ACCENT[r.characterId] ?? 'var(--brand-sakura)';
              return (
                <button
                  key={r.characterId}
                  type="button"
                  role="option"
                  aria-selected={isSel}
                  onClick={() => setSelectedChar(r.characterId)}
                  className={`bond-roster-btn ${isSel ? 'is-selected' : ''}`}
                  style={{ '--bond-accent': charAccent } as React.CSSProperties}
                >
                  <div className="bond-roster-left">
                    <span className="bond-accent-bar" aria-hidden="true" />
                    <AssetImage
                      logicalKey={`characters/${r.characterId}/vn/neutral.png`}
                      alt={CHARACTER_BY_ID[r.characterId].displayName}
                      style={{ width: 30, height: 36, objectFit: 'contain' }}
                    />
                    <div style={{ textAlign: 'left' }}>
                      <strong style={{ fontSize: 13 }}>{CHARACTER_BY_ID[r.characterId].displayName}</strong>
                      <div style={{ fontSize: 10.5, opacity: 0.72 }}>
                        {STAGE_LABEL_ZH[r.stage] ?? r.stage}
                      </div>
                    </div>
                  </div>
                  <ChevronRight size={14} style={{ opacity: isSel ? 1 : 0.4 }} />
                </button>
              );
            })}
          </div>

          {/* Right Character Bond Journal Spread */}
          <div
            className="bond-dossier-spread"
            style={{ '--bond-accent': activeAccent } as React.CSSProperties}
          >
            <div className="bond-dossier-top">
              <div className="bond-portrait-mount">
                <AssetImage
                  logicalKey={`characters/${activeRel.characterId}/vn/smile.png`}
                  alt={CHARACTER_BY_ID[activeRel.characterId].displayName}
                  style={{ height: 136, objectFit: 'contain' }}
                />
              </div>

              <div className="bond-identity-col">
                <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
                  <h3 className="bond-char-name">
                    {CHARACTER_BY_ID[activeRel.characterId].displayName}
                  </h3>
                  <span className="bond-stage-stamp">
                    {STAGE_LABEL_ZH[activeRel.stage] ?? activeRel.stage}
                  </span>
                </div>
                <div className="bond-char-role">
                  {CHAR_FLAVOR_ROLE[activeRel.characterId] ?? '同學與夥伴'}
                </div>

                <div className="bond-facts-row">
                  <span className="bond-fact-pill">
                    <BookHeart size={12} /> 已知互動紀錄：{completedCharScenes.length} 段
                  </span>
                  <span className="bond-fact-pill">
                    <Sparkles size={12} /> 共同紀念品：{sharedMemories.length} 件
                  </span>
                  {activeRel.birthdayDisclosed && (
                    <span className="bond-fact-pill">🎂 已交換生日</span>
                  )}
                </div>

                {activeRel.outcome && (
                  <div className="bond-outcome-stamp">
                    已達成結局路線
                  </div>
                )}
              </div>
            </div>

            {/* Shared Memories Strip (real owned items only) */}
            <div className="bond-memories-box">
              <div className="bond-section-label">共同回憶收藏</div>
              {sharedMemories.length === 0 ? (
                <div className="bond-empty-note">
                  尚未收藏與 {CHARACTER_BY_ID[activeRel.characterId].displayName} 相關的紀念物品。隨著關係進展或外出同行後，獲得的回憶會收錄於此。
                </div>
              ) : (
                <div className="bond-memories-chips">
                  {sharedMemories.map((m) => (
                    <div key={m.id} className="bond-memory-chip" title={m.description}>
                      <AssetImage
                        logicalKey={`memory.${m.id}`}
                        alt={m.name}
                        style={{ width: 24, height: 24, objectFit: 'contain' }}
                      />
                      <span>{m.name}</span>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* Primary Actions */}
            <div className="bond-actions-bar">
              <button
                type="button"
                className="btn btn-primary btn-sm"
                onClick={() => talkToNpc(activeRel.characterId, 'stage_chat')}
              >
                <MessageSquare size={13} /> 階段對話
              </button>
              <button
                type="button"
                className="btn btn-sky btn-sm"
                onClick={() => talkToNpc(activeRel.characterId, 'route_next')}
              >
                推進專屬劇情
              </button>
              <button
                type="button"
                className="btn btn-ivory btn-sm"
                onClick={() => openModal('phone', { phoneApp: 'contacts' })}
              >
                約定外出
              </button>
              {activeRel.pendingGiftStage && (
                <button
                  type="button"
                  className="btn btn-primary btn-sm"
                  onClick={() => talkToNpc(activeRel.characterId, 'claim_gift')}
                >
                  <Gift size={13} /> 收下 {STAGE_LABEL_ZH[activeRel.pendingGiftStage]} 紀念品
                </button>
              )}
            </div>

            {/* Secondary Collapsible Relationship Statistics */}
            <div className="bond-stats-accordion">
              <button
                type="button"
                className="bond-stats-toggle"
                data-testid="bond-stats-toggle"
                onClick={() => setShowStatsDetails((v) => !v)}
              >
                <span>關係細部數值（CP {activeRel.cp}）</span>
                {showStatsDetails ? <ChevronDown size={14} /> : <ChevronRight size={14} />}
              </button>
              {showStatsDetails && (
                <div className="bond-stats-grid">
                  {renderStatBar('熟悉度 Familiarity', activeRel.familiarity, '#9DBCD8')}
                  {renderStatBar('信任度 Trust', activeRel.trust, '#89cfa3')}
                  {renderStatBar('好感度 Affection', activeRel.affection, '#E5A9BD')}
                  {renderStatBar('尷尬度 Awkwardness', activeRel.awkwardness, '#B5A3D1')}
                </div>
              )}
            </div>
          </div>
        </div>
      ) : (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 8 }}>
            <span className="badge badge-preview">
              <Shield size={12} /> LOCAL PREVIEW：本機模擬社群功能（與 NPC 羈絆檔案完全獨立）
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
