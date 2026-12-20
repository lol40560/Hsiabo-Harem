import { canStartNgPlus } from '@hsiabo/game-core';
import { useEffect, useState } from 'react';
import { type Difficulty } from '@hsiabo/game-core';
import {
  ArrowLeft,
  ArrowRight,
  Award,
  BookOpen,
  Calendar,
  Check,
  ChevronRight,
  Compass,
  FolderOpen,
  KeyRound,
  Play,
  RotateCcw,
  Settings,
  Trash2,
  UserCheck
} from 'lucide-react';
import { useGameStore } from '../store/useGameStore';
import { AssetImage } from './components/AssetImage';
import { BrandSlot } from './components/BrandSlot';
import { SakuraConfirmDialog } from './components/sakura';

const DIFFICULTY_CARDS: Array<{ id: Difficulty; title: string; badge: string; desc: string }> = [
  { id: 'easy', title: '悠閒日常 Easy', badge: '體力 ×0.75', desc: '較充裕的體力與餘裕，輕鬆探索校園與所有支線。' },
  { id: 'normal', title: '標準學期 Normal', badge: '推薦平衡', desc: '忠實呈現課業、社團、戀愛與時間分配的原汁節奏。' },
  { id: 'hard', title: '高張力挑戰 Hard', badge: '高壓排程', desc: '更嚴格的體力與時間管理，每一步都要精打細算。' }
];

const PRESET_NAMES = ['春櫻的故事', '校園日常', '學霸兼修'];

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
  const deleteSaveSlot = useGameStore((s) => s.deleteSaveSlot);
  const openModal = useGameStore((s) => s.openModal);

  const [inviteInput, setInviteInput] = useState('HSIABO-DEMO');
  const [inviteFeedback, setInviteFeedback] = useState<{ ok?: boolean; msg: string } | null>(null);
  const [showAccountSwitch, setShowAccountSwitch] = useState(false);

  // Progressive New Game flow (0 = Title Menu, 1 = Difficulty, 2 = Name & Slot, 3 = Confirm)
  const [newGameStep, setNewGameStep] = useState<0 | 1 | 2 | 3>(0);
  const [newDifficulty, setNewDifficulty] = useState<Difficulty>('normal');
  const [newName, setNewName] = useState('春櫻的故事');
  const [newSlotId, setNewSlotId] = useState('slot_1');
  const [fictionalRomanceQa, setFictionalRomanceQa] = useState(true);
  const [confirmDeleteLatest, setConfirmDeleteLatest] = useState(false);

  // Warm-preload the opening bedroom scene background while the player walks through the New Game wizard
  useEffect(() => {
    if (newGameStep < 1 || typeof Image === 'undefined') return;
    const tier = typeof window !== 'undefined' && (window.innerWidth <= 767 || window.innerHeight <= 500) ? 'mobile' : 'desktop';
    const resolved = useGameStore.getState().resolveAsset('backgrounds/vn/bedroom_morning.webp', tier);
    if (resolved?.url) {
      const img = new Image();
      img.decoding = 'async';
      img.src = resolved.url;
    }
  }, [newGameStep]);

  const latestSlot = slots.length > 0 ? [...slots].sort((a, b) => b.updatedAtIso.localeCompare(a.updatedAtIso))[0] : null;

  const handleRedeem = async (e: React.FormEvent) => {
    e.preventDefault();
    const res = await redeemInviteCode(inviteInput);
    setInviteFeedback({ ok: res.ok, msg: res.message });
  };

  return (
    <div className="title-screen-root">
      {/* Full-bleed atmospheric anime backdrop (Muse production slot with existing title.webp fallback) */}
      <div className="title-backdrop-layer">
        <BrandSlot
          logicalId="ui/brand/title_desk_bg.webp"
          alt="Hsiabo's Harem Title Desk Art"
          style={{
            width: '100%',
            height: '100%',
            objectFit: 'cover',
            opacity: 0.58
          }}
          fallback={
            <AssetImage
              logicalKey="ui/title.webp"
              alt="Hsiabo's Harem Title Art"
              style={{
                width: '100%',
                height: '100%',
                objectFit: 'cover',
                opacity: 0.44,
                transform: 'scale(1.03)'
              }}
            />
          }
        />
        <BrandSlot
          logicalId="ui/brand/falling_petals_sheet.png"
          alt=""
          style={{
            position: 'absolute',
            top: 0,
            right: 0,
            width: 140,
            height: 'auto',
            opacity: 0.35,
            pointerEvents: 'none'
          }}
        />
        <div className="title-backdrop-scrim" />
      </div>

      {/* Minimal top bar */}
      <header
        style={{
          position: 'relative',
          zIndex: 3,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'flex-end',
          padding: '16px 28px',
          flexWrap: 'wrap',
          gap: 10
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
          <button
            type="button"
            className="btn btn-sm"
            onClick={() => setPlayScreen(playScreen === 'invite' ? 'menu' : 'invite')}
          >
            <UserCheck size={14} /> {user?.displayName ?? '訪客'}
          </button>
          <button type="button" className="btn btn-sm" onClick={() => navigateTo('landing')}>
            <ArrowLeft size={14} /> 返回官網
          </button>
        </div>
      </header>

      {/* Main Title / Invite Composition */}
      {playScreen === 'invite' ? (
        <main className="title-foreground" style={{ justifyContent: 'center' }}>
          <div
            className="surface-paper"
            style={{
              width: '100%',
              maxWidth: 540,
              borderRadius: 24,
              padding: 26,
              display: 'flex',
              flexDirection: 'column',
              gap: 16,
              boxShadow: '0 24px 56px rgba(15, 12, 26, 0.55)'
            }}
          >
            <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
              <span
                style={{
                  width: 38,
                  height: 38,
                  borderRadius: 12,
                  background: '#f7e5ec',
                  color: '#9e2b54',
                  display: 'inline-flex',
                  alignItems: 'center',
                  justifyContent: 'center'
                }}
              >
                <KeyRound size={20} />
              </span>
              <div>
                <h2 style={{ margin: 0, fontSize: 20, fontFamily: 'var(--font-display)' }}>
                  開啟本地遊戲預覽
                </h2>
                <div style={{ fontSize: 12, color: '#5c546d' }}>
                  輸入演示邀請碼 <code>HSIABO-DEMO</code> 或以本機訪客身份進入
                </div>
              </div>
            </div>

            <form onSubmit={handleRedeem} style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
              <input
                className="input input-light"
                style={{ flex: 1, minWidth: 180 }}
                value={inviteInput}
                onChange={(e) => setInviteInput(e.target.value)}
                placeholder="輸入邀請碼（例如 HSIABO-DEMO）"
                aria-label="邀請碼輸入框"
              />
              <button type="submit" className="btn btn-primary">驗證進入</button>
            </form>

            {inviteFeedback && (
              <div
                style={{
                  padding: '8px 12px',
                  borderRadius: 10,
                  fontSize: 12,
                  background: inviteFeedback.ok ? '#eaf5ee' : '#fdeced',
                  color: inviteFeedback.ok ? '#1f6a42' : '#9c2c38',
                  border: `1px solid ${inviteFeedback.ok ? '#a8d8ba' : '#ebb2b8'}`
                }}
              >
                {inviteFeedback.msg}
              </div>
            )}

            <button
              type="button"
              className="btn btn-sky"
              style={{ justifyContent: 'center', padding: '11px 16px' }}
              onClick={() => void signInAsGuest()}
            >
              <Play size={15} /> 以本機訪客身份直接開始
            </button>

            <div style={{ borderTop: '1px solid rgba(41, 38, 56, 0.1)', paddingTop: 10 }}>
              <button
                type="button"
                className="btn btn-light btn-sm"
                onClick={() => setShowAccountSwitch((v) => !v)}
              >
                {showAccountSwitch ? '隱藏本機預覽帳號切換' : '展開本機預覽帳號切換（雙裝置測試用）'}
              </button>
              {showAccountSwitch && (
                <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', marginTop: 10 }}>
                  <button type="button" className="btn btn-light btn-sm" onClick={() => void signInPreviewProfile('preview_a')}>
                    切換「預覽帳號 A」
                  </button>
                  <button type="button" className="btn btn-light btn-sm" onClick={() => void signInPreviewProfile('preview_b')}>
                    切換「預覽帳號 B」（需驗碼）
                  </button>
                </div>
              )}
            </div>
          </div>
        </main>
      ) : (
        <main className="title-foreground">
          {/* Left Hero Brand */}
          <div style={{ display: 'flex', flexDirection: 'column', gap: 18, maxWidth: 520 }}>
            <div>
              <BrandSlot
                logicalId="ui/brand/logo_primary.png"
                alt="Hsiabo's Harem"
                style={{ width: 'min(420px, 82vw)', height: 'auto', objectFit: 'contain', display: 'block' }}
                fallback={
                  <h1
                    style={{
                      margin: 0,
                      fontSize: 'clamp(36px, 5vw, 56px)',
                      fontFamily: 'var(--font-display)',
                      lineHeight: 1.08,
                      color: 'var(--surface-ivory)',
                      textShadow: '0 8px 32px rgba(0, 0, 0, 0.55)'
                    }}
                  >
                    Hsiabo&apos;s
                    <span style={{ display: 'block', color: 'var(--accent-sakura)' }}>Harem</span>
                  </h1>
                }
              />
            </div>

            <div style={{ display: 'flex', flexDirection: 'column', gap: 8, marginTop: 6 }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: 13, color: 'var(--surface-ivory)' }}>
                <BookOpen size={15} color="var(--accent-sky)" />
                <span>結局圖鑑：<strong>{accountMeta.unlockedEndings.length}</strong> / 32</span>
              </div>
              <div style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: 13, color: 'var(--surface-ivory)' }}>
                <Award size={15} color="var(--accent-gold)" />
                <span>生涯成就：<strong>{accountMeta.achievements.length}</strong> / 21</span>
              </div>
              <div style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: 13, color: 'var(--surface-ivory)' }}>
                <FolderOpen size={15} color="var(--accent-sakura)" />
                <span>時間線紀錄：<strong>{slots.length}</strong> / 10</span>
              </div>
            </div>
          </div>

          {/* Right Vertical Anime Menu OR Progressive 3-Step New Game Flow */}
          <div style={{ width: '100%', maxWidth: 420 }}>
            {newGameStep === 0 ? (
              <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
                <div style={{ display: 'flex', gap: 8, alignItems: 'stretch' }}>
                  <button
                    type="button"
                    className={`title-menu-btn ${latestSlot ? 'primary' : ''}`}
                    style={{ flex: 1 }}
                    data-testid="menu-continue-btn"
                    disabled={!latestSlot}
                    onClick={() => latestSlot && void loadFromSlot(latestSlot.slotId)}
                  >
                    <span style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                      <Play size={17} />
                      <span style={{ textAlign: 'left' }}>
                        <div>繼續遊戲 Continue</div>
                        <div style={{ fontSize: 11, fontWeight: 500, opacity: 0.85 }}>
                          {latestSlot ? `${latestSlot.name} · Day ${latestSlot.dayIndex}` : '尚無遊玩存檔'}
                        </div>
                      </span>
                    </span>
                    <ChevronRight size={18} />
                  </button>
                  {latestSlot && (
                    <button
                      type="button"
                      className="btn btn-danger"
                      data-testid="menu-delete-latest-btn"
                      title={`刪除存檔「${latestSlot.name}」`}
                      aria-label={`刪除存檔 ${latestSlot.name}`}
                      style={{
                        borderRadius: 16,
                        padding: '0 14px',
                        flexShrink: 0,
                        display: 'inline-flex',
                        alignItems: 'center',
                        gap: 5
                      }}
                      onClick={() => setConfirmDeleteLatest(true)}
                    >
                      <Trash2 size={15} />
                      <span style={{ fontSize: 12, fontWeight: 700 }}>刪除</span>
                    </button>
                  )}
                </div>

                <button
                  type="button"
                  className={`title-menu-btn ${!latestSlot ? 'primary' : ''}`}
                  data-testid="menu-open-newgame-flow-btn"
                  onClick={() => setNewGameStep(1)}
                >
                  <span style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                    <Compass size={17} color={!latestSlot ? 'var(--bg-midnight)' : 'var(--accent-sakura)'} />
                    <span>開始新遊戲 New Game</span>
                  </span>
                  <ChevronRight size={18} />
                </button>

                <button
                  type="button"
                  className="title-menu-btn"
                  data-testid="menu-slots-btn"
                  onClick={() => {
                    setPlayScreen('world');
                    openModal('menu');
                  }}
                >
                  <span style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                    <Calendar size={17} color="var(--accent-sky)" />
                    <span>時間線存檔管理 ({slots.length}/10)</span>
                  </span>
                  <ChevronRight size={18} />
                </button>

                <button
                  type="button"
                  className="title-menu-btn"
                  disabled={!latestSlot || !canStartNgPlus(accountMeta)}
                  onClick={() => {
                    if (!latestSlot) return;
                    setPlayScreen('world');
                    openModal('menu', { ngPlusSourceSlotId: latestSlot.slotId });
                  }}
                >
                  <span style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                    <RotateCcw size={17} color="var(--accent-lavender)" />
                    <span>
                      New Game+（{canStartNgPlus(accountMeta)
                        ? latestSlot ? '已解鎖' : '需要時間線存檔'
                        : '需完成任一結局'}）
                    </span>
                  </span>
                  <ChevronRight size={18} />
                </button>

                <div style={{ display: 'flex', gap: 8, marginTop: 4 }}>
                  <button
                    type="button"
                    className="btn btn-sm"
                    style={{ flex: 1, justifyContent: 'center' }}
                    onClick={() => {
                      setPlayScreen('world');
                      openModal('items');
                    }}
                  >
                    <BookOpen size={14} /> 回憶與成就
                  </button>
                  <button
                    type="button"
                    className="btn btn-sm"
                    style={{ flex: 1, justifyContent: 'center' }}
                    onClick={() => {
                      setPlayScreen('world');
                      openModal('menu');
                    }}
                  >
                    <Settings size={14} /> 系統設定
                  </button>
                </div>
              </div>
            ) : (
              <div
                className="surface-paper"
                data-testid="new-game-wizard"
                style={{
                  borderRadius: 22,
                  padding: 22,
                  display: 'flex',
                  flexDirection: 'column',
                  gap: 14,
                  boxShadow: '0 24px 50px rgba(10, 8, 22, 0.55)'
                }}
              >
                {/* Stepper indicator */}
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                  <div style={{ fontSize: 12, fontWeight: 700, color: '#9e2b54' }}>
                    STEP {newGameStep} / 3 · {newGameStep === 1 ? '選擇學期步調' : newGameStep === 2 ? '命名與時間線書籤' : '啟程前確認'}
                  </div>
                  <button type="button" className="btn btn-light btn-sm" onClick={() => setNewGameStep(0)}>
                    取消
                  </button>
                </div>

                {newGameStep === 1 && (
                  <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
                    <p style={{ margin: 0, fontSize: 12, color: '#5c546d' }}>第一次玩可以直接開始，使用標準難度與第一個空存檔。也可在下方自訂設定。</p>
                    <button type="button" className="btn btn-primary" data-testid="newgame-quick-start" onClick={() => {
                      const freeSlot = Array.from({ length: 10 }, (_, i) => `slot_${i + 1}`).find((id) => !slots.some((slot) => slot.slotId === id));
                      if (!freeSlot) { setNewGameStep(2); return; }
                      void startNewGame({ slotId: freeSlot, name: '春櫻的故事', difficulty: 'normal', fictionalRomanceEnabled: true, giaFictionalPeerApproved: true });
                    }}>直接開始故事</button>
                    {DIFFICULTY_CARDS.map((card) => {
                      const selected = newDifficulty === card.id;
                      return (
                        <button
                          key={card.id}
                          type="button"
                          data-testid={`difficulty-card-${card.id}`}
                          onClick={() => setNewDifficulty(card.id)}
                          style={{
                            textAlign: 'left',
                            padding: 12,
                            borderRadius: 14,
                            border: selected ? '2px solid #9e2b54' : '1px solid rgba(41,38,56,0.14)',
                            background: selected ? '#fdf0f5' : '#fffaf3',
                            cursor: 'pointer',
                            fontFamily: 'inherit',
                            color: 'var(--bg-midnight)'
                          }}
                        >
                          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 4 }}>
                            <strong style={{ fontSize: 14 }}>{card.title}</strong>
                            <span style={{ fontSize: 11, fontWeight: 700, color: selected ? '#9e2b54' : '#5c546d' }}>
                              {card.badge}
                            </span>
                          </div>
                          <div style={{ fontSize: 12, color: '#5c546d', lineHeight: 1.45 }}>{card.desc}</div>
                        </button>
                      );
                    })}
                    <button
                      type="button"
                      className="btn btn-primary"
                      data-testid="newgame-step1-next"
                      style={{ justifyContent: 'center', marginTop: 4 }}
                      onClick={() => setNewGameStep(2)}
                    >
                      下一步：設定時間線 <ArrowRight size={15} />
                    </button>
                  </div>
                )}

                {newGameStep === 2 && (
                  <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
                    <p style={{ margin: 0, fontSize: 12, color: '#5c546d' }}>時間線是一份獨立存檔；書籤只決定存放位置，不會決定劇情。</p>
                    <label style={{ fontSize: 12, fontWeight: 700, color: '#4c465e' }}>
                      時間線名稱
                      <input
                        className="input input-light"
                        data-testid="newgame-name-input"
                        value={newName}
                        onChange={(e) => setNewName(e.target.value)}
                        style={{ marginTop: 6 }}
                      />
                    </label>
                    <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
                      {PRESET_NAMES.map((preset) => (
                        <button
                          key={preset}
                          type="button"
                          className="btn btn-light btn-sm"
                          onClick={() => setNewName(preset)}
                        >
                          {preset}
                        </button>
                      ))}
                    </div>

                    <div>
                      <div style={{ fontSize: 12, fontWeight: 700, color: '#4c465e', marginBottom: 6 }}>
                        選擇存檔書籤槽位
                      </div>
                      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(5, 1fr)', gap: 6 }}>
                        {Array.from({ length: 10 }, (_, i) => `slot_${i + 1}`).map((id) => {
                          const existing = slots.find((s) => s.slotId === id);
                          const active = newSlotId === id;
                          return (
                            <button
                              key={id}
                              type="button"
                              onClick={() => setNewSlotId(id)}
                              style={{
                                padding: '7px 4px',
                                borderRadius: 10,
                                border: active ? '2px solid #9e2b54' : '1px solid rgba(41,38,56,0.14)',
                                background: active ? '#fdf0f5' : '#fffaf3',
                                fontSize: 11,
                                fontWeight: 700,
                                cursor: 'pointer',
                                color: 'var(--bg-midnight)'
                              }}
                              title={existing ? `已存在：${existing.name}` : '空白書籤'}
                            >
                              <div>#{id.replace('slot_', '')}</div>
                              <div style={{ fontSize: 9, fontWeight: 500, color: '#6b627e' }}>
                                {existing ? `D${existing.dayIndex}` : '空白'}
                              </div>
                            </button>
                          );
                        })}
                      </div>
                    </div>

                    <div style={{ display: 'flex', justifyContent: 'space-between', gap: 8 }}>
                      <button type="button" className="btn btn-light" onClick={() => setNewGameStep(1)}>
                        <ArrowLeft size={14} /> 上一步
                      </button>
                      <button
                        type="button"
                        className="btn btn-primary"
                        data-testid="newgame-step2-next"
                        onClick={() => setNewGameStep(3)}
                      >
                        下一步：啟程確認 <ArrowRight size={15} />
                      </button>
                    </div>
                  </div>
                )}

                {newGameStep === 3 && (
                  <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
                    <div
                      style={{
                        padding: 14,
                        borderRadius: 14,
                        background: '#f7efe5',
                        border: '1px solid rgba(41,38,56,0.1)',
                        display: 'flex',
                        flexDirection: 'column',
                        gap: 6,
                        fontSize: 13
                      }}
                    >
                      <div>時間線：<strong>{newName || '第一條時間線'}</strong></div>
                      <div>書籤位置：<strong>{newSlotId.replace('slot_', '書籤 #')}</strong></div>
                      <div>學期難度：<strong>{DIFFICULTY_CARDS.find((c) => c.id === newDifficulty)?.title}</strong></div>
                      <div style={{ fontSize: 12, color: '#5c546d', marginTop: 2 }}>
                        故事將從 Year 1 三月一日星期一早晨 07:00 開始。
                      </div>
                    </div>

                    <label style={{ display: 'flex', alignItems: 'flex-start', gap: 8, fontSize: 13, color: '#5c546d', cursor: 'pointer' }}>
                        <input
                          type="checkbox"
                          checked={fictionalRomanceQa}
                          onChange={(e) => setFictionalRomanceQa(e.target.checked)}
                        />
                        <span>開啟虛構角色戀愛路線（取消勾選可只走友情線）</span>
                      </label>

                    <div style={{ display: 'flex', justifyContent: 'space-between', gap: 8 }}>
                      <button type="button" className="btn btn-light" onClick={() => setNewGameStep(2)}>
                        <ArrowLeft size={14} /> 上一步
                      </button>
                      <button
                        type="button"
                        className="btn btn-primary"
                        data-testid="menu-new-game-btn"
                        onClick={() =>
                          void startNewGame({
                            slotId: newSlotId,
                            name: newName,
                            difficulty: newDifficulty,
                            fictionalRomanceEnabled: fictionalRomanceQa,
                            giaFictionalPeerApproved: fictionalRomanceQa
                          })
                        }
                      >
                        <Check size={15} /> 啟程進入校園
                      </button>
                    </div>
                  </div>
                )}
              </div>
            )}
          </div>
        </main>
      )}

      {/* Quiet bottom bar */}
      <footer
        style={{
          position: 'relative',
          zIndex: 3,
          padding: '12px 28px',
          fontSize: 11,
          color: 'rgba(255,247,236,0.52)',
          display: 'flex',
          justifyContent: 'space-between',
          flexWrap: 'wrap',
          gap: 8
        }}
      >
        <span>Hsiabo&apos;s Harem · Local Web Preview Build</span>
        <span>櫻花學園模擬企劃 · 本機預覽版</span>
      </footer>

      {confirmDeleteLatest && latestSlot && (
        <SakuraConfirmDialog
          open
          title="確認刪除存檔"
          message={`確定要刪除「${latestSlot.name}」（Day ${latestSlot.dayIndex}）嗎？刪除後無法復原，但不影響其他槽位與成就圖鑑。`}
          confirmLabel="確認刪除"
          cancelLabel="保留存檔"
          tone="danger"
          onCancel={() => setConfirmDeleteLatest(false)}
          onConfirm={() => {
            const targetId = latestSlot.slotId;
            setConfirmDeleteLatest(false);
            void deleteSaveSlot(targetId);
          }}
        />
      )}
    </div>
  );
}
