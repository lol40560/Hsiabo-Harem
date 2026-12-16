import { useEffect, useState } from 'react';
import { ACHIEVEMENTS_CONFIG, ALL_SCENES, VOCAB_WORDS, type CharacterId } from '@hsiabo/content';
import {
  evaluateDeviceAccess,
  getDayIndex,
  getDisplayClock
} from '@hsiabo/game-core';
import {
  Award,
  BatteryCharging,
  BookOpen,
  Bot,
  CalendarClock,
  CalendarDays,
  CheckSquare,
  ChevronLeft,
  Globe,
  GraduationCap,
  Home,
  Image,
  Laptop,
  Lock,
  MessageCircle,
  Settings,
  Sparkles,
  Users,
  Wallet,
  Wifi,
  X
} from 'lucide-react';
import { useGameStore } from '../../store/useGameStore';
import { CalendarView } from '../calendar/CalendarView';
import { useBrandSlotSrc } from '../components/BrandSlot';
import { ContactsProfileHub } from '../contacts/ContactsProfileHub';
import { getPlayerFacingNextEvent, localizeEventTitle, localizeMapName, localizeSceneTitle } from '../hudLocalization';
import { MessagesClient } from '../messaging/MessagesClient';
import { PetalLayer } from '../kawaii/Kawaii';
import { AssetImage } from '../components/AssetImage';
import { resolvePresentationTheme } from '../theme/themeResolver';
import './phone-os.css';

export type PhoneAppId =
  | 'home'
  | 'messages'
  | 'calendar'
  | 'tasks'
  | 'contacts'
  | 'wallet'
  | 'grades'
  | 'vex'
  | 'mun'
  | 'gallery'
  | 'hsiabopedia'
  | 'vocab'
  | 'settings';

const PRIMARY_APPS: Array<{
  id: PhoneAppId;
  label: string;
  icon: typeof MessageCircle;
  gradient: string;
}> = [
  { id: 'messages', label: '訊息', icon: MessageCircle, gradient: 'linear-gradient(135deg, #f3bfd0, #e5a9bd)' },
  { id: 'contacts', label: '聯絡人', icon: Users, gradient: 'linear-gradient(135deg, #cbbbe3, #b5a3d1)' },
  { id: 'calendar', label: '手帳', icon: CalendarDays, gradient: 'linear-gradient(135deg, #b8d3eb, #9dbcd8)' },
  { id: 'gallery', label: '回憶相簿', icon: Image, gradient: 'linear-gradient(135deg, #f2c4dc, #d49bb9)' },
  { id: 'wallet', label: '錢包', icon: Wallet, gradient: 'linear-gradient(135deg, #fce2b4, #eec27e)' },
  { id: 'settings', label: '手機設定', icon: Settings, gradient: 'linear-gradient(135deg, #d4d8e2, #a8b0c2)' }
];

const UTILITY_APPS: Array<{
  id: PhoneAppId;
  label: string;
  icon: typeof MessageCircle;
  gradient: string;
}> = [
  { id: 'tasks', label: '待辦課業', icon: CheckSquare, gradient: 'linear-gradient(135deg, #a7e3be, #7ec499)' },
  { id: 'grades', label: '成績單', icon: GraduationCap, gradient: 'linear-gradient(135deg, #f7d6c6, #e5a999)' },
  { id: 'vex', label: 'VEX 戰隊', icon: Bot, gradient: 'linear-gradient(135deg, #a9c6e8, #7fa3cc)' },
  { id: 'mun', label: 'MUN 代表', icon: Globe, gradient: 'linear-gradient(135deg, #bce5e0, #8ac5be)' },
  { id: 'vocab', label: '單字本', icon: BookOpen, gradient: 'linear-gradient(135deg, #fff1d0, #e6cf98)' },
  { id: 'hsiabopedia', label: 'Hsiabo誌', icon: Sparkles, gradient: 'linear-gradient(135deg, #d7c7eb, #b5a3d1)' }
];

const APP_TITLES: Record<PhoneAppId, string> = {
  home: '主畫面',
  messages: '訊息',
  calendar: '個人手帳',
  tasks: '待辦與課業',
  contacts: '聯絡人檔案',
  wallet: '隨身錢包',
  grades: '學期成績單',
  vex: 'VEX 戰隊控制台',
  mun: 'MUN 模擬聯合國',
  gallery: '回憶相簿',
  hsiabopedia: 'Hsiabopedia',
  vocab: '英文單字本',
  settings: '手機偏好設定'
};

export function PhoneOS() {
  const gameState = useGameStore((s) => s.gameState);
  const accountMeta = useGameStore((s) => s.accountMeta);
  const phoneInitialApp = useGameStore((s) => s.phoneInitialApp);
  const lastPhoneApp = useGameStore((s) => s.lastPhoneApp);
  const setLastPhoneApp = useGameStore((s) => s.setLastPhoneApp);
  const setSelectedThreadId = useGameStore((s) => s.setSelectedThreadId);
  const openModal = useGameStore((s) => s.openModal);
  const closeModal = useGameStore((s) => s.closeModal);
  const performMun = useGameStore((s) => s.performMun);
  const startVocabQuiz = useGameStore((s) => s.startVocabQuiz);
  const replaySceneReadOnly = useGameStore((s) => s.replaySceneReadOnly);
  const updateSettings = useGameStore((s) => s.updateSettings);

  const [activeApp, setActiveApp] = useState<PhoneAppId>(
    ((phoneInitialApp || lastPhoneApp) as PhoneAppId) || 'home'
  );
  const [focusedCharForMsg, setFocusedCharForMsg] = useState<string | undefined>(undefined);
  const [showFlaggedWords, setShowFlaggedWords] = useState(false);

  useEffect(() => {
    if (phoneInitialApp) {
      setActiveApp(phoneInitialApp as PhoneAppId);
    }
  }, [phoneInitialApp]);

  const navigateApp = (app: PhoneAppId) => {
    setActiveApp(app);
    setLastPhoneApp(app);
  };

  const theme = resolvePresentationTheme(
    gameState?.virtualMinute ?? 420,
    gameState?.inJapan ?? false,
    accountMeta.settings.presentationThemeMode ?? 'follow_time'
  );
  const wallKey = `ui/phone/wallpaper_${theme.timeTheme}.webp`;
  const approvedWallUrl = useBrandSlotSrc(wallKey);

  if (!gameState) return null;

  const access = evaluateDeviceAccess(gameState);
  const clock = getDisplayClock(gameState.virtualMinute, gameState.inJapan);
  const day = getDayIndex(gameState.virtualMinute);
  const nextEv = getPlayerFacingNextEvent(gameState);
  const threads = Object.values(gameState.messages.threads);
  const totalUnread = threads.reduce((s, t) => s + t.unreadCount, 0);
  const firstUnreadThread = threads.find((t) => t.unreadCount > 0);
  const energyStateLabel =
    gameState.player.energy >= 70
      ? '充沛'
      : gameState.player.energy >= 35
      ? '一般'
      : '偏低';

  const handleOpenDmFromContacts = (charId: CharacterId) => {
    const tid = `dm_${charId}`;
    setSelectedThreadId(tid);
    setFocusedCharForMsg(tid);
    navigateApp('messages');
  };

  const renderAppTile = (
    app: (typeof PRIMARY_APPS)[number],
    isUtility = false
  ) => {
    const Icon = app.icon;
    return (
      <button
        key={app.id}
        type="button"
        className="s3-phone-app-btn"
        data-testid={`phone-app-${app.id}`}
        onClick={() => {
          setFocusedCharForMsg(undefined);
          navigateApp(app.id);
        }}
      >
        <div
          className={`s3-phone-app-icon ${isUtility ? 'is-utility' : ''}`}
          style={{ background: app.gradient }}
        >
          <Icon size={isUtility ? 19 : 22} strokeWidth={2.1} />
        </div>
        <span className="s3-phone-app-label">{app.label}</span>
        {app.id === 'messages' && totalUnread > 0 && (
          <span className="s3-phone-badge num-tabular" data-testid="phone-messages-unread-badge">
            {totalUnread}
          </span>
        )}
      </button>
    );
  };

  return (
    <div className="s3-phone-chassis" data-testid="phone-os" data-material="phone-os">
      <div className="s3-phone-screen">
        {/* Hardware Status Bar & Dynamic Island */}
        <div className="s3-phone-statusbar">
          <span className="num-tabular">
            {clock.timeText} · D{day}
          </span>
          <div className="s3-phone-island" aria-hidden="true">
            <span className="s3-phone-cam-dot" />
          </div>
          <div className="s3-phone-status-right num-tabular">
            <Wifi size={12} color="#9DBCD8" />
            <BatteryCharging size={13} color={gameState.player.energy <= 25 ? '#e58b88' : '#89cfa3'} />
            <span>{energyStateLabel}</span>
            <button
              type="button"
              className="s3-phone-close-pill"
              data-testid="modal-close-btn"
              aria-label="收起手機"
              onClick={closeModal}
            >
              <X size={13} />
            </button>
          </div>
        </div>

        {/* School Restriction Lock Screen (ordinary school locations) */}
        {!access.phone.allowed ? (
          <div
            className={`s3-phone-lockout s3-phone-wall-${theme.timeTheme}`}
            data-testid="phone-school-restricted"
          >
            <div className="s3-phone-lockout-icon">
              <Lock size={28} />
            </div>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 6, maxWidth: 270 }}>
              <strong style={{ fontSize: 17, fontFamily: 'var(--font-display)' }}>
                校內期間手機已收納
              </strong>
              <span style={{ fontSize: 12, color: 'rgba(255,247,236,0.82)', lineHeight: 1.55 }}>
                目前位於「{localizeMapName(gameState.currentMapId)}」。一般校內時段手機不可使用，請改用校園筆電處理訊息與課業。
              </span>
            </div>

            {nextEv && (
              <div
                style={{
                  width: '100%',
                  padding: '10px 12px',
                  borderRadius: 14,
                  background: '#fff',
                  border: '2px dashed var(--k-line)',
                  color: 'var(--k-ink)',
                  fontSize: 12
                }}
              >
                <div style={{ fontSize: 11, color: 'var(--k-sky-deep)', marginBottom: 2, fontFamily: 'var(--font-hand)' }}>
                  下一節課表提醒
                </div>
                {nextEv.title} · {nextEv.startTimeText}（{nextEv.remainingText}）
              </div>
            )}

            <div style={{ display: 'flex', flexDirection: 'column', gap: 8, width: '100%', maxWidth: 250 }}>
              <button
                type="button"
                className="btn btn-primary"
                data-testid="phone-switch-to-laptop-btn"
                onClick={() => openModal('computer', { computerApp: 'messages' })}
              >
                <Laptop size={15} /> 開啟校園筆電傳訊
              </button>
              <button
                type="button"
                className="btn btn-sm"
                onClick={closeModal}
              >
                收起手機
              </button>
            </div>
          </div>
        ) : (
          <>
            {/* HOME SCREEN */}
            {activeApp === 'home' && (
              <>
                <div
                  className={`s3-phone-home s3-scroll-thin s3-phone-wall-${theme.timeTheme}`}
                  style={
                    approvedWallUrl
                      ? { backgroundImage: `url(${approvedWallUrl})`, backgroundSize: 'cover', backgroundPosition: 'center' }
                      : undefined
                  }
                >
                  <PetalLayer />
                  <div className="s3-phone-clock-hero">
                    <div className="s3-phone-clock-digits num-tabular">{clock.timeText}</div>
                    <div className="s3-phone-clock-date">{clock.dateText}</div>
                  </div>

                  <button
                    type="button"
                    className="s3-phone-glance-widget"
                    data-testid="phone-calendar-widget"
                    onClick={() => navigateApp('calendar')}
                  >
                    <div style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: 11, color: '#9DBCD8', fontWeight: 700 }}>
                      <CalendarClock size={13} />
                      <span>今日手帳提醒</span>
                    </div>
                    <div style={{ fontSize: 12.5, lineHeight: 1.4 }}>
                      {nextEv
                        ? `${nextEv.title} · ${nextEv.startTimeText}（${nextEv.remainingText}）`
                        : '今日餘下時段可自由安排'}
                    </div>
                  </button>

                  {totalUnread > 0 && firstUnreadThread && (
                    <button
                      type="button"
                      className="s3-phone-notif-pill"
                      data-testid="phone-unread-notif"
                      onClick={() => {
                        setSelectedThreadId(firstUnreadThread.id);
                        setFocusedCharForMsg(firstUnreadThread.id);
                        navigateApp('messages');
                      }}
                    >
                      <span style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                        <strong>{firstUnreadThread.title.replace(/\s*\(.*?\)/g, '')}</strong> 有 {totalUnread} 則未讀訊息
                      </span>
                      <span style={{ fontSize: 11, color: 'var(--brand-sakura-light)', flexShrink: 0 }}>
                        查看 →
                      </span>
                    </button>
                  )}

                  <div className="s3-phone-section-label">常用工具</div>
                  <div className="s3-phone-app-grid">
                    {PRIMARY_APPS.map((app) => renderAppTile(app, false))}
                  </div>

                  <div className="s3-phone-section-label">校園與生活</div>
                  <div className="s3-phone-app-grid is-utilities">
                    {UTILITY_APPS.map((app) => renderAppTile(app, true))}
                  </div>

                  <div className="k-mascot-row" aria-hidden="true">
                    <span className="k-speech">{totalUnread > 0 ? '有新訊息喔♪' : '今天也要加油喔♪'}</span>
                    <AssetImage
                      logicalKey="characters/hsiabo/chibi/se/idle_00.png"
                      alt=""
                      className="k-mascot-img"
                    />
                  </div>
                </div>

                {/* Restrained 4-Icon Dock */}
                <div className="s3-phone-dock" role="navigation" aria-label="手機快捷列">
                  {([
                    { id: 'messages', label: '訊息', icon: MessageCircle },
                    { id: 'contacts', label: '聯絡人', icon: Users },
                    { id: 'calendar', label: '手帳', icon: CalendarDays },
                    { id: 'gallery', label: '相簿', icon: Image }
                  ] as const).map((item) => {
                    const Icon = item.icon;
                    return (
                        <button
                        key={item.id}
                        type="button"
                        className="s3-phone-dock-btn"
                        onClick={() => navigateApp(item.id)}
                      >
                        <Icon size={18} />
                        <span>{item.label}</span>
                        {item.id === 'messages' && totalUnread > 0 && (
                          <span className="s3-phone-badge num-tabular" style={{ right: '14%', top: -2 }}>
                            {totalUnread}
                          </span>
                        )}
                      </button>
                    );
                  })}
                </div>
              </>
            )}

            {/* ACTIVE APP VIEW */}
            {activeApp !== 'home' && (
              <div className="s3-phone-app-chrome">
                <div className="s3-phone-app-topbar">
                  <button
                    type="button"
                    className="btn btn-sm"
                    data-testid="phone-back-home-btn"
                    style={{ padding: '4px 9px' }}
                    onClick={() => navigateApp('home')}
                  >
                    <ChevronLeft size={14} /> 桌面
                  </button>
                  <strong style={{ fontSize: 13.5 }}>{APP_TITLES[activeApp]}</strong>
                  <button
                    type="button"
                    className="btn btn-sm"
                    style={{ padding: '4px 8px' }}
                    aria-label="回到主畫面"
                    onClick={() => navigateApp('home')}
                  >
                    <Home size={13} />
                  </button>
                </div>

                <div
                  className={`s3-phone-app-body s3-scroll-thin ${
                    activeApp === 'messages' || activeApp === 'contacts' ? 'is-flush' : ''
                  }`}
                >
                  {activeApp === 'messages' && (
                    <MessagesClient
                      layout="phone"
                      deviceOrigin="phone"
                      initialThreadId={focusedCharForMsg}
                      onOpenContactProfile={() => navigateApp('contacts')}
                    />
                  )}

                  {activeApp === 'contacts' && (
                    <div style={{ padding: 10, height: '100%', display: 'flex', flexDirection: 'column' }}>
                      <ContactsProfileHub
                        variant="phone"
                        onMessageCharacter={handleOpenDmFromContacts}
                      />
                    </div>
                  )}

                  {activeApp === 'calendar' && (
                    <div className="phone-embedded-notebook" data-theme-family="student-notebook">
                      <CalendarView compact />
                    </div>
                  )}

                  {activeApp === 'tasks' && (
                    <>
                      <div className="surface-paper">
                        <strong>English Literature · 文學標註</strong>
                        <div style={{ fontSize: 12, marginTop: 4, color: 'var(--text-dark-muted)' }}>
                          進度：{gameState.annotation.workMinutesDone}/{gameState.annotation.baseWorkMinutes} 分 ·{' '}
                          {gameState.annotation.submitted ? '本週已繳交' : '進行中'}
                        </div>
                        <button
                          type="button"
                          className="btn btn-primary btn-sm"
                          style={{ marginTop: 8 }}
                          onClick={() => openModal('annotation')}
                        >
                          開啟標註筆記本
                        </button>
                      </div>
                      <div className="surface-glass">
                        <strong>MUN 雙人代表準備進度</strong>
                        <div style={{ fontSize: 12, marginTop: 4, color: 'var(--text-light-muted)' }}>
                          報名：{gameState.munState.registered ? '已報名' : '未報名'} · 立場文件：{gameState.munState.paperProgress}% · 演講排練：{gameState.munState.speechPracticed ? '完成' : '未完成'}
                        </div>
                      </div>
                    </>
                  )}

                  {activeApp === 'wallet' && (
                    <div className="surface-paper" style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                      <div>現金餘額：<strong className="num-tabular">NT${gameState.player.cashTwd}</strong></div>
                      <div style={{ fontSize: 12 }}>家長模擬副卡本月花費：NT${gameState.player.cardSpentThisMonthTwd} / 5000</div>
                      <div style={{ fontSize: 12 }}>下次零用錢發放：Day {gameState.player.nextAllowanceDay}</div>
                      <div style={{ fontSize: 11.5, color: 'var(--text-dark-muted)', maxHeight: 220, overflowY: 'auto' }}>
                        {gameState.player.walletHistory.map((tx) => (
                          <div key={tx.id} style={{ padding: '3px 0', borderBottom: '1px solid rgba(41,38,56,0.08)' }}>
                            • {tx.label}: {tx.amountTwd >= 0 ? `+${tx.amountTwd}` : tx.amountTwd}
                          </div>
                        ))}
                      </div>
                    </div>
                  )}

                  {activeApp === 'grades' && (
                    <div className="surface-paper" style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                      <strong>學業總平均：{gameState.player.grades.average} 分</strong>
                      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 6, fontSize: 12 }}>
                        <div>文學：{gameState.player.grades.literature}</div>
                        <div>英文：{gameState.player.grades.english}</div>
                        <div>數學：{gameState.player.grades.math}</div>
                        <div>物理：{gameState.player.grades.physics}</div>
                        <div>化學：{gameState.player.grades.chemistry}</div>
                        <div>歷史：{gameState.player.grades.history}</div>
                      </div>
                      <div style={{ fontSize: 11, color: 'var(--text-dark-muted)', maxHeight: 160, overflowY: 'auto' }}>
                        {gameState.player.gradeHistory.slice(-8).map((g) => (
                          <div key={g.id}>• Day {g.day} {localizeEventTitle({ title: g.subject, kind: 'class', subject: g.subject })}: {g.score} ({g.note})</div>
                        ))}
                      </div>
                    </div>
                  )}

                  {activeApp === 'vex' && (
                    <div className="surface-glass" style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                      <strong>VEX 機器人戰隊控制台</strong>
                      <div style={{ fontSize: 12 }}>
                        士氣 {gameState.resources.vex_morale} · 準備度 {gameState.resources.vex_readiness} · 勝場 {gameState.vexPrep.matchesWon}/{gameState.vexPrep.matchesPlayed}
                      </div>
                      <button type="button" className="btn btn-primary btn-sm" onClick={() => openModal('vex')}>
                        前往 VEX 競技場
                      </button>
                    </div>
                  )}

                  {activeApp === 'mun' && (
                    <div className="surface-glass" style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                      <strong>MUN 模擬聯合國代表</strong>
                      <div style={{ fontSize: 12 }}>
                        準備度：{gameState.resources.mun_readiness} · 雙代默契：{gameState.resources.mun_teamwork}
                      </div>
                      <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
                        {!gameState.munState.registered && (
                          <button type="button" className="btn btn-primary btn-sm" onClick={() => performMun('register')}>
                            確認報名 MUN
                          </button>
                        )}
                        <button type="button" className="btn btn-sm" disabled={!gameState.munState.registered} onClick={() => performMun('write_paper')}>
                          撰寫立場文件 (60m)
                        </button>
                        <button type="button" className="btn btn-sm" disabled={!gameState.munState.registered} onClick={() => performMun('practice_speech')}>
                          演講排練 (45m)
                        </button>
                        <button type="button" className="btn btn-sky btn-sm" disabled={!gameState.munState.registered || day < 20} onClick={() => performMun('attend_day1')}>
                          出席 Day 20 會議
                        </button>
                        <button type="button" className="btn btn-sky btn-sm" disabled={!gameState.munState.registered || day < 21} onClick={() => performMun('attend_day2')}>
                          出席 Day 21 議程
                        </button>
                      </div>
                    </div>
                  )}

                  {activeApp === 'gallery' && (
                    <div className="surface-glass" style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                      <strong>已解鎖劇情與結局回顧 ({accountMeta.unlockedEndings.length}/32 結局)</strong>
                      <div style={{ display: 'flex', flexDirection: 'column', gap: 5 }}>
                        {Object.keys(gameState.completedScenes).map((sid) => (
                          <div key={sid} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', fontSize: 12, padding: '4px 0', borderBottom: '1px solid rgba(255,247,236,0.08)' }}>
                            <span>{localizeSceneTitle(ALL_SCENES.find((s) => s.id === sid)?.title ?? sid)}</span>
                            <button type="button" className="btn btn-sm" onClick={() => replaySceneReadOnly(sid)}>
                              重播
                            </button>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}

                  {activeApp === 'hsiabopedia' && (
                    <div className="surface-glass" style={{ fontSize: 12, display: 'flex', flexDirection: 'column', gap: 6 }}>
                      <strong><Award size={14} /> Hsiabopedia 個人紀錄</strong>
                      <div>QVB 提及次數：{gameState.hsiabopedia.qvbMentions}</div>
                      <div>偷偷讀書總時數：{gameState.hsiabopedia.secretBookMinutes} 分鐘</div>
                      <div>Annotation 累計：{gameState.hsiabopedia.annotationMinutesTotal} 分鐘</div>
                      <div>連續早睡天數：{gameState.hsiabopedia.consecutiveBeforeMidnightSleeps}</div>
                      <div>星旅虛擬星瓊最高：{gameState.hsiabopedia.maxStellarJade}</div>
                      <div>已解鎖成就：{accountMeta.achievements.length}/{ACHIEVEMENTS_CONFIG.length}</div>
                    </div>
                  )}

                  {activeApp === 'vocab' && (
                    <div className="surface-glass" style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                      <strong>English · 英文單字本</strong>
                      <div style={{ fontSize: 12 }}>
                        已學習：{gameState.vocab.seenWordIds.length}/189 · 錯題待複習：{gameState.vocab.wrongWordIds.length}
                      </div>
                      <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
                        <button type="button" className="btn btn-primary btn-sm" onClick={() => startVocabQuiz({ isGraded: false })}>
                          開始 10 題自由練習（不計分）
                        </button>
                        <button type="button" className="btn btn-sm" onClick={() => setShowFlaggedWords((v) => !v)}>
                          {showFlaggedWords ? '隱藏' : '檢視'}待覆核單字 (7)
                        </button>
                      </div>
                      {showFlaggedWords && (
                        <div style={{ fontSize: 11, color: '#ffe5bc', maxHeight: 160, overflowY: 'auto' }}>
                          {VOCAB_WORDS.filter((w) => !w.gradedEligible).map((w) => (
                            <div key={w.id}>• {w.wordOriginal} — {w.meaningZhOriginal}</div>
                          ))}
                        </div>
                      )}
                    </div>
                  )}

                  {activeApp === 'settings' && (
                    <div className="surface-glass" style={{ display: 'flex', flexDirection: 'column', gap: 10, fontSize: 12.5 }}>
                      <label style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                        <span>靜音</span>
                        <input type="checkbox" checked={accountMeta.settings.muted} onChange={(e) => void updateSettings({ muted: e.target.checked })} />
                      </label>
                      <label style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                        <span>無障礙無限時單字</span>
                        <input type="checkbox" checked={accountMeta.settings.untimedVocab} onChange={(e) => void updateSettings({ untimedVocab: e.target.checked })} />
                      </label>
                      <label style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                        <span>無障礙寬鬆 Rizz 時機</span>
                        <input type="checkbox" checked={accountMeta.settings.accessibleRizz} onChange={(e) => void updateSettings({ accessibleRizz: e.target.checked })} />
                      </label>
                      <label style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                        <span>減少動態效果</span>
                        <input type="checkbox" checked={accountMeta.settings.reducedMotion} onChange={(e) => void updateSettings({ reducedMotion: e.target.checked })} />
                      </label>
                    </div>
                  )}
                </div>
              </div>
            )}
          </>
        )}

        {/* Home Indicator Bar */}
        <div className="s3-phone-home-indicator-bar">
          <button
            type="button"
            className="s3-phone-home-pill"
            aria-label="返回手機主畫面"
            onClick={() => navigateApp('home')}
          />
        </div>
      </div>
    </div>
  );
}
