import { useState } from 'react';
import { CHARACTER_BY_ID, CORE_ROMANCE_CANDIDATES, SCENES_BY_ID } from '@hsiabo/content';
import { getDayIndex } from '@hsiabo/game-core';
import { ChevronDown, ChevronRight, Heart, Lock, Shield, Trophy, Users } from 'lucide-react';
import { useGameStore } from '../../store/useGameStore';
import { SakuraTabs } from '../components/sakura';
import { ContactsProfileHub } from '../contacts/ContactsProfileHub';
import { isFeatureUnlocked } from '../featureGates';

const STAGE_LABEL_ZH: Record<string, string> = {
  acquaintances: '初識點頭之交',
  familiar: '熟悉日常',
  close_friends: '好友默契',
  trusted: '深度信賴',
  mutual_interest: '心意相通',
  dating: '戀人關係',
  strained: '關係緊張'
};

export function SocialModal() {
  const gameState = useGameStore((s) => s.gameState);
  const accountMeta = useGameStore((s) => s.accountMeta);
  const user = useGameStore((s) => s.user);
  const activeDeviceId = useGameStore((s) => s.activeDeviceId);
  const friends = useGameStore((s) => s.friends);
  const feed = useGameStore((s) => s.feed);
  const leaderboard = useGameStore((s) => s.leaderboard);
  const leaderboardCategory = useGameStore((s) => s.leaderboardCategory);
  const leaderboardScope = useGameStore((s) => s.leaderboardScope);
  const developerMode = useGameStore((s) => s.developerMode);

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
  const notifyLockedFeature = useGameStore((s) => s.notifyLockedFeature);
  const triggerFirstUseGuideIfNeeded = useGameStore((s) => s.triggerFirstUseGuideIfNeeded);

  const [tab, setTab] = useState<'bonds' | 'endings' | 'platform'>('bonds');
  const [friendHandle, setFriendHandle] = useState('');
  const [feedScope, setFeedScope] = useState<'all' | 'friends'>('all');
  const [showSyncTools, setShowSyncTools] = useState(false);

  if (!gameState) return null;

  const currentDay = getDayIndex(gameState.virtualMinute);
  const endingsUnlocked = isFeatureUnlocked('endings_progress', gameState, accountMeta, developerMode);
  const japanUnlocked = isFeatureUnlocked('japan_trip', gameState, accountMeta, developerMode);

  const handleSelectTab = (nextTab: 'bonds' | 'endings' | 'platform') => {
    if (nextTab === 'endings' && !endingsUnlocked) {
      notifyLockedFeature('endings_progress');
      return;
    }
    if (nextTab === 'endings') triggerFirstUseGuideIfNeeded('endings_progress');
    setTab(nextTab);
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }} data-testid="social-modal">
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 8 }}>
        <SakuraTabs
          ariaLabel="社交檢視切換"
          activeId={tab}
          onSelect={handleSelectTab}
          items={[
            { id: 'bonds', label: '人物羈絆檔案', icon: <Heart size={12} /> },
            {
              id: 'endings',
              label: endingsUnlocked
                ? `路線與結局進度 (${accountMeta.unlockedEndings.length}/32)`
                : '路線與結局進度（未解鎖）',
              icon: endingsUnlocked ? <Trophy size={12} /> : <Lock size={12} />,
              testId: 'social-tab-endings'
            },
            {
              id: 'platform',
              label: '本地社群預覽',
              icon: <Users size={12} />,
              testId: 'social-tab-platform'
            }
          ]}
        />
      </div>

      {tab === 'bonds' ? (
        <ContactsProfileHub variant="desktop" />
      ) : tab === 'endings' ? (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }} data-testid="ending-status-readonly">
          <div className="s3-profile-section" style={{ padding: 14, display: 'flex', flexDirection: 'column', gap: 8 }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 8 }}>
              <strong className="s3-profile-section-title" style={{ fontSize: 15 }}>
                <Trophy size={14} style={{ marginRight: 6 }} />
                目前時間線進度總覽（唯讀檢視，不會觸發結局）
              </strong>
              <span className="s3-profile-chip">Day {currentDay} / 35</span>
            </div>
            <div style={{ fontSize: 13, lineHeight: 1.6 }}>
              已解鎖結局：<strong>{accountMeta.unlockedEndings.length} / 32</strong>
              {japanUnlocked && (
                <>
                  　·　日本行程：{gameState.inJapan ? '進行中' : gameState.japanPlanApproved ? '已核准待出發' : '尚未規劃'}
                </>
              )}　·　
              學業平均：<strong>{Math.round(gameState.player.grades.average)}</strong> 分
            </div>
            <div style={{ fontSize: 12, opacity: 0.85 }}>
              提示：主要路線結局會在學期終點自動推進；此頁面僅供追蹤各角色羈絆與已收集結局，不會中斷目前遊玩進度。
            </div>
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: 10 }}>
            {CORE_ROMANCE_CANDIDATES.map((charId) => {
              const rel = gameState.relationships[charId];
              const def = CHARACTER_BY_ID[charId];
              const stageLabel = STAGE_LABEL_ZH[rel?.rawStage ?? 'acquaintances'] ?? rel?.rawStage ?? '初識';
              const met = developerMode || (gameState.metCharacterIds ?? []).includes(charId);
              return (
                <div
                  key={charId}
                  className={`s3-profile-section ${!met ? 'is-feature-locked' : ''}`}
                  style={{ padding: 12, display: 'flex', flexDirection: 'column', gap: 6 }}
                >
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                    <strong>{met ? (def?.displayName ?? charId) : '???'}</strong>
                    <span className="s3-profile-chip" style={{ fontSize: 11 }}>{met ? stageLabel : '尚未正式結識'}</span>
                  </div>
                  <div style={{ fontSize: 12, display: 'flex', gap: 10, flexWrap: 'wrap' }}>
                    {met ? (
                      <>
                        <span>熟悉 {rel?.familiarity ?? 0}</span>
                        <span>信賴 {rel?.trust ?? 0}</span>
                        <span>心動 {rel?.affection ?? 0}</span>
                      </>
                    ) : (
                      <span style={{ opacity: 0.7 }}>推進劇情結識後解鎖詳情</span>
                    )}
                  </div>
                </div>
              );
            })}
          </div>

          <div className="s3-profile-section" style={{ padding: 14 }}>
            <strong className="s3-profile-section-title" style={{ fontSize: 13.5 }}>已解鎖結局清單</strong>
            {accountMeta.unlockedEndings.length === 0 ? (
              <div style={{ fontSize: 12.5, marginTop: 6, opacity: 0.8 }}>
                尚未解鎖任何結局。持續推進劇情、培養羈絆並迎接學期尾聲吧！
              </div>
            ) : (
              <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap', marginTop: 8 }}>
                {accountMeta.unlockedEndings.map((endId) => (
                  <span key={endId} className="s3-profile-chip">
                    ★ {SCENES_BY_ID[endId]?.title ?? endId}
                  </span>
                ))}
              </div>
            )}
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
