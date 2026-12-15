import { useState } from 'react';
import { type Difficulty } from '@hsiabo/game-core';
import { useGameStore } from '../store/useGameStore';
import { AssetImage } from './components/AssetImage';

export function InviteAndMenu() {
  const playScreen = useGameStore((s) => s.playScreen);
  const setPlayScreen = useGameStore((s) => s.setPlayScreen);
  const navigateTo = useGameStore((s) => s.navigateTo);
  const user = useGameStore((s) => s.user);
  const slots = useGameStore((s) => s.slots);
  const accountMeta = useGameStore((s) => s.accountMeta);

  const redeemInviteCode = useGameStore((s) => s.redeemInviteCode);
  const signInAsGuest = useGameStore((s) => s.signInAsGuest);
  const signInPreviewProfile = useGameStore((s) => s.signInPreviewProfile);
  const startNewGame = useGameStore((s) => s.startNewGame);
  const loadFromSlot = useGameStore((s) => s.loadFromSlot);
  const openModal = useGameStore((s) => s.openModal);

  const [inviteInput, setInviteInput] = useState('HSIABO-DEMO');
  const [inviteFeedback, setInviteFeedback] = useState<{ ok?: boolean; msg: string } | null>(null);
  const [newDifficulty, setNewDifficulty] = useState<Difficulty>('normal');
  const [newName, setNewName] = useState('第一條時間線');
  const [newSlotId, setNewSlotId] = useState('slot_1');
  const [fictionalRomanceQa, setFictionalRomanceQa] = useState(false);

  const latestSlot = slots.length > 0 ? [...slots].sort((a, b) => b.updatedAtIso.localeCompare(a.updatedAtIso))[0] : null;

  const handleRedeem = async (e: React.FormEvent) => {
    e.preventDefault();
    const res = await redeemInviteCode(inviteInput);
    setInviteFeedback({ ok: res.ok, msg: res.message });
  };

  return (
    <div className="landing-shell" style={{ minHeight: '100vh', justifyContent: 'center', alignItems: 'center', padding: 20 }}>
      <div className="modal-panel" style={{ maxWidth: 820, maxHeight: '92vh' }}>
        <div className="modal-header">
          <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
            <strong>Hsiabo&apos;s Harem</strong>
            <span className="badge badge-preview">LOCAL PREVIEW</span>
            <span className="badge">{user?.displayName ?? '載入中'}</span>
          </div>
          <div style={{ display: 'flex', gap: 8 }}>
            <button type="button" className="btn btn-sm" onClick={() => navigateTo('landing')}>
              返回官網
            </button>
          </div>
        </div>

        <div className="modal-body" style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
          {playScreen === 'invite' ? (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
              <h2 style={{ margin: 0 }}>邀請碼與本地預覽登入（Local Preview Gate）</h2>
              <p style={{ margin: 0, fontSize: 13, color: '#d5cfe3' }}>
                這是一個本地模擬登入與演示邀請介面（非真實 OAuth 或線上加密驗證）。您可以使用演示邀請碼 <code>HSIABO-DEMO</code> 或直接以本機訪客身份進入。
              </p>
              <form onSubmit={handleRedeem} style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
                <input
                  className="input"
                  style={{ maxWidth: 260 }}
                  value={inviteInput}
                  onChange={(e) => setInviteInput(e.target.value)}
                  placeholder="輸入邀請碼（例如 HSIABO-DEMO）"
                  aria-label="邀請碼輸入框"
                />
                <button type="submit" className="btn btn-primary">驗證邀請碼</button>
              </form>
              {inviteFeedback && (
                <div className={`badge ${inviteFeedback.ok ? '' : 'badge-warn'}`} style={{ padding: '6px 10px', borderRadius: 8 }}>
                  {inviteFeedback.msg}
                </div>
              )}
              <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', borderTop: '1px solid var(--border-subtle)', paddingTop: 12 }}>
                <button type="button" className="btn btn-sky" onClick={() => void signInAsGuest()}>
                  本機訪客直接開始 (Local Guest)
                </button>
                <button type="button" className="btn" onClick={() => void signInPreviewProfile('preview_a')}>
                  切換「預覽帳號 A」（支援裝置同步模擬）
                </button>
                <button type="button" className="btn" onClick={() => void signInPreviewProfile('preview_b')}>
                  切換「預覽帳號 B」（需驗邀請碼）
                </button>
              </div>
            </div>
          ) : (
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(290px, 1fr))', gap: 16 }}>
              <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
                  <AssetImage
                    logicalKey="characters/hsiabo/vn/smile.png"
                    alt="Hsiabo"
                    style={{ width: 64, height: 96, objectFit: 'contain' }}
                  />
                  <div>
                    <h2 style={{ margin: 0 }}>主選單 (Main Menu)</h2>
                    <div style={{ fontSize: 12, color: '#cfc8de' }}>
                      圖鑑解鎖：{accountMeta.unlockedEndings.length}/32 結局 · {accountMeta.achievements.length}/21 成就
                    </div>
                  </div>
                </div>

                <button
                  type="button"
                  className="btn btn-primary"
                  data-testid="menu-continue-btn"
                  disabled={!latestSlot}
                  onClick={() => latestSlot && void loadFromSlot(latestSlot.slotId)}
                >
                  繼續遊戲 (Continue){latestSlot ? ` · ${latestSlot.name} (Day ${latestSlot.dayIndex})` : ' · 無存檔'}
                </button>

                <button
                  type="button"
                  className="btn"
                  data-testid="menu-slots-btn"
                  onClick={() => {
                    setPlayScreen('world');
                    openModal('menu');
                  }}
                >
                  管理 10 個時間線存檔 ({slots.length}/10)
                </button>

                <button
                  type="button"
                  className="btn"
                  onClick={() => {
                    setPlayScreen('world');
                    openModal('social');
                  }}
                >
                  本地帳號 / 好友 / 排行榜預覽
                </button>

                <button
                  type="button"
                  className="btn"
                  disabled={!accountMeta.ngPlusUnlocked && accountMeta.unlockedEndings.length === 0}
                  onClick={() => {
                    void startNewGame({
                      slotId: 'slot_1',
                      name: 'NG+ 新輪迴',
                      difficulty: newDifficulty,
                      fictionalRomanceEnabled: fictionalRomanceQa,
                      giaFictionalPeerApproved: fictionalRomanceQa
                    });
                  }}
                >
                  New Game+（{accountMeta.ngPlusUnlocked || accountMeta.unlockedEndings.length > 0 ? '已解鎖！' : '需先完成任一主線結局'}）
                </button>

                <button
                  type="button"
                  className="btn btn-sm"
                  onClick={() => setPlayScreen('invite')}
                >
                  切換本地預覽帳號 / 邀請碼畫面
                </button>
              </div>

              <div className="card" style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
                <h3 style={{ margin: 0 }}>開啟新時間線 (New Game)</h3>
                <label style={{ fontSize: 12 }}>
                  時間線名稱
                  <input
                    className="input"
                    value={newName}
                    onChange={(e) => setNewName(e.target.value)}
                    style={{ marginTop: 4 }}
                  />
                </label>
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8 }}>
                  <label style={{ fontSize: 12 }}>
                    存檔槽位
                    <select
                      className="input"
                      value={newSlotId}
                      onChange={(e) => setNewSlotId(e.target.value)}
                      style={{ marginTop: 4 }}
                    >
                      {Array.from({ length: 10 }, (_, i) => `slot_${i + 1}`).map((id) => (
                        <option key={id} value={id}>{id}</option>
                      ))}
                    </select>
                  </label>
                  <label style={{ fontSize: 12 }}>
                    難度 (可隨時調整)
                    <select
                      className="input"
                      value={newDifficulty}
                      onChange={(e) => setNewDifficulty(e.target.value as Difficulty)}
                      style={{ marginTop: 4 }}
                    >
                      <option value="easy">Easy（體力消耗×0.75）</option>
                      <option value="normal">Normal（標準平衡）</option>
                      <option value="hard">Hard（高挑戰）</option>
                    </select>
                  </label>
                </div>
                <label style={{ display: 'flex', alignItems: 'flex-start', gap: 8, fontSize: 12, cursor: 'pointer' }}>
                  <input
                    type="checkbox"
                    checked={fictionalRomanceQa}
                    onChange={(e) => setFictionalRomanceQa(e.target.checked)}
                  />
                  <span>
                    啟用「原創虛構同儕戀愛預覽閘門」(QA Fixture Mode)。預設關閉以符合一般公開設定；開啟後可在無真人影像的虛構設定下完整測試 7 條戀愛分支。
                  </span>
                </label>
                <button
                  type="button"
                  className="btn btn-primary"
                  data-testid="menu-new-game-btn"
                  onClick={() =>
                    void startNewGame({
                      slotId: newSlotId,
                      name: newName,
                      difficulty: newSlotId ? newDifficulty : 'normal',
                      fictionalRomanceEnabled: fictionalRomanceQa,
                      giaFictionalPeerApproved: fictionalRomanceQa
                    })
                  }
                >
                  確認開啟新遊戲
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
