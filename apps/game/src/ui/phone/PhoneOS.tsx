import { useEffect, useState } from 'react';
import {
  ACHIEVEMENTS_CONFIG,
  ALL_SCENES,
  CHARACTER_BY_ID,
  CORE_ROMANCE_CANDIDATES,
  VOCAB_WORDS,
  type CharacterId
} from '@hsiabo/content';
import {
  evaluateConditions,
  evaluateDeviceAccess,
  getCharacterStoryStatus,
  getDayIndex,
  getDisplayClock
} from '@hsiabo/game-core';
import {
  Award,
  BatteryCharging,
  BookOpen,
  Bot,
  CalendarDays,
  CheckSquare,
  ChevronLeft,
  Globe,
  GraduationCap,
  Image,
  Laptop,
  Lock,
  MapPin,
  MessageCircle,
  Play,
  Settings,
  Sparkles,
  Users,
  Wallet,
  X
} from 'lucide-react';
import { useGameStore } from '../../store/useGameStore';
import { CalendarView } from '../calendar/CalendarView';
import { AssetImage } from '../components/AssetImage';
import { useBrandSlotSrc } from '../components/BrandSlot';
import { ContactsProfileHub } from '../contacts/ContactsProfileHub';
import { isFeatureUnlocked, type FeatureId } from '../featureGates';
import { getPlayerFacingNextEvent, localizeEventTitle, localizeMapName, localizeSceneTitle } from '../hudLocalization';
import { MessagesClient } from '../messaging/MessagesClient';
import { WalletModal } from '../modals/WalletModal';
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

interface AppDef {
  id: PhoneAppId;
  label: string;
  icon: typeof MessageCircle;
}

const GRID_APPS: AppDef[] = [
  { id: 'wallet', label: '錢包', icon: Wallet },
  { id: 'tasks', label: '待辦課業', icon: CheckSquare },
  { id: 'grades', label: '成績單', icon: GraduationCap },
  { id: 'vex', label: 'VEX 戰隊', icon: Bot },
  { id: 'mun', label: 'MUN 代表', icon: Globe },
  { id: 'vocab', label: '單字本', icon: BookOpen },
  { id: 'gallery', label: '回憶相簿', icon: Image },
  { id: 'hsiabopedia', label: 'Hsiabo誌', icon: Sparkles },
  { id: 'settings', label: '手機設定', icon: Settings }
];

const DOCK_APPS: AppDef[] = [
  { id: 'messages', label: '訊息', icon: MessageCircle },
  { id: 'contacts', label: '聯絡人', icon: Users },
  { id: 'calendar', label: '手帳', icon: CalendarDays }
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

const PHONE_APP_FEATURE: Partial<Record<PhoneAppId, FeatureId>> = {
  calendar: 'calendar',
  wallet: 'wallet',
  gallery: 'gallery',
  tasks: 'annotation',
  grades: 'grades',
  vex: 'vex',
  mun: 'mun',
  vocab: 'vocab',
  hsiabopedia: 'hsiabopedia'
};

export function PhoneOS() {
  const gameState = useGameStore((s) => s.gameState);
  const accountMeta = useGameStore((s) => s.accountMeta);
  const developerMode = useGameStore((s) => s.developerMode);
  const newUnlockedFeatures = useGameStore((s) => s.newUnlockedFeatures);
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
  const notifyLockedFeature = useGameStore((s) => s.notifyLockedFeature);
  const triggerFirstUseGuideIfNeeded = useGameStore((s) => s.triggerFirstUseGuideIfNeeded);

  const [activeApp, setActiveApp] = useState<PhoneAppId>(
    ((phoneInitialApp || lastPhoneApp) as PhoneAppId) || 'home'
  );
  const [focusedCharForMsg, setFocusedCharForMsg] = useState<string | undefined>(undefined);
  const [backStack, setBackStack] = useState<Array<{ app: PhoneAppId; threadId?: string }>>([]);
  const [showFlaggedWords, setShowFlaggedWords] = useState(false);

  useEffect(() => {
    if (phoneInitialApp) {
      setActiveApp(phoneInitialApp as PhoneAppId);
      setFocusedCharForMsg(undefined);
      setBackStack([]);
    }
  }, [phoneInitialApp]);

  const navigateApp = (app: PhoneAppId, threadId?: string) => {
    if (activeApp !== app) {
      setBackStack((stack) => [...stack, { app: activeApp, threadId: focusedCharForMsg }]);
    }
    setFocusedCharForMsg(threadId);
    setActiveApp(app);
    setLastPhoneApp(app);
  };

  const returnToPrevious = () => {
    const previous = backStack.at(-1);
    setBackStack((stack) => stack.slice(0, -1));
    setFocusedCharForMsg(previous?.threadId);
    setActiveApp(previous?.app ?? 'home');
    setLastPhoneApp(previous?.app ?? 'home');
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
  const unreadThreads = threads.filter((t) => t.unreadCount > 0);
  const totalUnread = unreadThreads.reduce((s, t) => s + t.unreadCount, 0);
  const firstUnreadThread = unreadThreads[0];
  const isMunUnlocked = isFeatureUnlocked('mun', gameState, accountMeta, developerMode);

  const metSet = new Set(gameState.metCharacterIds ?? ['melody']);
  const readyStoryChars = CORE_ROMANCE_CANDIDATES.filter((cid) => {
    if (!developerMode && !metSet.has(cid)) return false;
    return getCharacterStoryStatus(gameState, cid, evaluateConditions, 'phone').hasNewStory;
  });

  const annotationPct =
    gameState.annotation.baseWorkMinutes > 0
      ? Math.min(100, Math.round((gameState.annotation.workMinutesDone / gameState.annotation.baseWorkMinutes) * 100))
      : 0;
  const vocabPct = Math.min(100, Math.round((gameState.vocab.seenWordIds.length / 189) * 100));
  const completedSceneIds = Object.keys(gameState.completedScenes);
  const flaggedWords = VOCAB_WORDS.filter((w) => !w.gradedEligible);
  const canRegisterMun = Boolean(
    gameState.completedScenes['jj.route.02'] ||
      gameState.completedScenes['jj.mun.01'] ||
      gameState.flags['jj.mun_pending'] === true ||
      gameState.flags['jj.mun_accepted'] === true
  );

  const handleOpenDmFromContacts = (charId: CharacterId) => {
    const tid = `dm_${charId}`;
    setSelectedThreadId(tid);
    navigateApp('messages', tid);
  };

  const openPhoneApp = (appId: PhoneAppId) => {
    const featureId = PHONE_APP_FEATURE[appId];
    if (featureId && !isFeatureUnlocked(featureId, gameState, accountMeta, developerMode)) {
      notifyLockedFeature(featureId);
      return;
    }
    if (featureId) triggerFirstUseGuideIfNeeded(featureId);
    navigateApp(appId);
  };

  const renderAppIcon = (app: AppDef, inDock = false) => {
    const Icon = app.icon;
    const featureId = PHONE_APP_FEATURE[app.id];
    const unlocked = !featureId || isFeatureUnlocked(featureId, gameState, accountMeta, developerMode);
    const isNew = Boolean(featureId && unlocked && newUnlockedFeatures[featureId]);
    const showMsgUnread = unlocked && app.id === 'messages' && totalUnread > 0;
    const showStoryBadge = unlocked && app.id === 'contacts' && readyStoryChars.length > 0;

    return (
      <button
        key={app.id}
        type="button"
        className={`phone-app-tile ${inDock ? 'is-dock' : ''} is-app-${app.id} ${!unlocked ? 'is-feature-locked' : ''}`}
        data-feature-locked={!unlocked ? 'true' : undefined}
        data-testid={`phone-app-${app.id}`}
        aria-label={unlocked ? app.label : `${app.label}（尚未解鎖）`}
        onClick={() => openPhoneApp(app.id)}
      >
        <span className="phone-app-icon-box">
          <Icon size={inDock ? 21 : 22} strokeWidth={2} aria-hidden="true" />
          {!unlocked && (
            <span className="phone-app-lock-pip" aria-hidden="true">
              <Lock size={10} />
            </span>
          )}
          {showMsgUnread && (
            <span
              className="phone-app-badge num-tabular"
              data-testid="phone-messages-unread-badge"
              aria-label={`${totalUnread} 則未讀`}
            >
              {totalUnread}
            </span>
          )}
          {showStoryBadge && (
            <span className="phone-app-star-badge" aria-label={`${readyStoryChars.length} 位有新劇情`}>
              ★{readyStoryChars.length}
            </span>
          )}
          {isNew && <span className="feature-new-dot phone-app-new-dot" aria-label="新解鎖" />}
        </span>
        <span className="phone-app-label">{app.label}</span>
      </button>
    );
  };

  return (
    <div className="s3-phone-chassis" data-testid="phone-os" data-material="phone-os" data-active-app={activeApp}>
      <div className="s3-phone-screen">
        <div className={`s3-phone-statusbar ${activeApp === 'home' && access.phone.allowed ? 'is-home' : ''}`}>
          <span className="phone-status-left num-tabular">
            {clock.timeText} · {clock.dateText}
          </span>
          <span className="phone-status-right">
            <span className="phone-energy-pill num-tabular" title={`體力 ${gameState.player.energy}/100`}>
              <BatteryCharging size={13} aria-hidden="true" />
              {gameState.player.energy}
            </span>
            <button
              type="button"
              className="s3-phone-close-pill"
              data-testid="modal-close-btn"
              aria-label="收起手機"
              onClick={closeModal}
            >
              <X size={16} />
            </button>
          </span>
        </div>

        {/* School Restriction Lock Screen (ordinary school locations) */}
        {!access.phone.allowed ? (
          <div className="phone-restricted" data-testid="phone-school-restricted">
            <div className="phone-restricted-hero">
              <div className="phone-restricted-clock num-tabular">{clock.timeText}</div>
              <div className="phone-restricted-place">
                <MapPin size={13} aria-hidden="true" />
                <span>{localizeMapName(gameState.currentMapId)} · Day {day}</span>
              </div>
            </div>

            <div className="phone-restricted-card">
              <span className="phone-restricted-lock-badge" aria-hidden="true">
                <Lock size={18} />
              </span>
              <h2>校內時段已收起手機</h2>
              <p>
                上課與校內一般區域暫停使用手機，可改用隨身的 CampusBook 校園筆電處理訊息與課業。
              </p>
            </div>

            {nextEv && (
              <div className="phone-restricted-next">
                <span className="phone-restricted-next-kicker">
                  <CalendarDays size={12} aria-hidden="true" /> 下一項行程
                </span>
                <strong className="num-tabular">
                  {nextEv.startTimeText} · {nextEv.title}
                </strong>
              </div>
            )}

            <button
              type="button"
              className="phone-switch-to-laptop-btn"
              data-testid="phone-switch-to-laptop-btn"
              onClick={() => openModal('computer', { computerApp: 'messages' })}
            >
              <Laptop size={17} aria-hidden="true" />
              開啟校園筆電
            </button>
          </div>
        ) : (
          <>
            {activeApp === 'home' && (
              <div
                className={`phone-home-shell s3-phone-wall-${theme.timeTheme}`}
                style={approvedWallUrl ? { backgroundImage: `url(${approvedWallUrl})` } : undefined}
              >
                <div className="phone-home-scrim" aria-hidden="true" />

                <div className="phone-home-content s3-scroll-thin">
                  {/* Clock Hero + Status Widgets */}
                  <div className="phone-widget-stack">
                    <button
                      type="button"
                      className="phone-widget-card"
                      data-testid="phone-calendar-widget"
                      onClick={() => openPhoneApp('calendar')}
                    >
                      <span className="phone-widget-kicker">
                        <CalendarDays size={12} aria-hidden="true" /> 今日下一行程
                      </span>
                      <strong className="phone-widget-title">
                        {nextEv ? `${nextEv.startTimeText} · ${nextEv.title}` : '今天沒有待辦行程'}
                      </strong>
                      <span className="phone-widget-meta num-tabular">
                        Day {day} · {localizeMapName(gameState.currentMapId)} · NT${gameState.player.cashTwd}
                      </span>
                    </button>

                    {readyStoryChars.length > 0 && (
                      <div className="phone-widget-card is-story-widget" data-testid="phone-story-widget">
                        <span className="phone-widget-kicker">
                          <Sparkles size={12} aria-hidden="true" /> 新劇情可推進（{readyStoryChars.length}）
                        </span>
                        <div className="phone-story-avatar-row">
                          {readyStoryChars.slice(0, 5).map((cid) => (
                            <button
                              key={cid}
                              type="button"
                              className="phone-story-avatar-btn"
                              title={`查看 ${CHARACTER_BY_ID[cid]?.displayName ?? cid}`}
                              onClick={() => handleOpenDmFromContacts(cid)}
                            >
                              <span className="phone-story-avatar-ring">
                                <AssetImage
                                  logicalKey={`characters/${cid}/vn/neutral.png`}
                                  alt={CHARACTER_BY_ID[cid]?.displayName ?? cid}
                                  className="phone-story-avatar-img"
                                />
                                <span className="phone-story-avatar-star" aria-hidden="true">★</span>
                              </span>
                              <small>{CHARACTER_BY_ID[cid]?.displayName ?? cid}</small>
                            </button>
                          ))}
                        </div>
                      </div>
                    )}

                    {firstUnreadThread && (
                      <button
                        type="button"
                        className="phone-widget-card is-notif-strip"
                        data-testid="phone-unread-notif"
                        onClick={() => {
                          setSelectedThreadId(firstUnreadThread.id);
                          navigateApp('messages', firstUnreadThread.id);
                        }}
                      >
                        <MessageCircle size={14} aria-hidden="true" />
                        <span className="phone-notif-text">
                          <strong>{firstUnreadThread.title.replace(/\s*\(.*?\)/g, '')}</strong>
                          <small>{totalUnread} 則未讀訊息</small>
                        </span>
                      </button>
                    )}
                  </div>

                  {/* App Icon Grid */}
                  {day === 1 ? (
                    <details>
                      <summary style={{ color: '#fff7ec', cursor: 'pointer', padding: '8px 4px' }}>更多手機功能</summary>
                      <nav className="phone-icon-grid" aria-label="手機功能" data-testid="phone-home-apps">
                        {GRID_APPS.map((app) => renderAppIcon(app, false))}
                      </nav>
                    </details>
                  ) : (
                    <nav className="phone-icon-grid" aria-label="手機功能" data-testid="phone-home-apps">
                      {GRID_APPS.map((app) => renderAppIcon(app, false))}
                    </nav>
                  )}
                </div>

                {/* Bottom Fixed Dock */}
                <div className="phone-dock-wrap">
                  <nav className="phone-dock" aria-label="常用工具列">
                    {DOCK_APPS.map((app) => renderAppIcon(app, true))}
                    <button
                      type="button"
                      className="phone-app-tile is-dock is-app-map"
                      data-testid="phone-dock-map"
                      aria-label="區域地圖"
                      onClick={() => openModal('map')}
                    >
                      <span className="phone-app-icon-box">
                        <MapPin size={21} strokeWidth={2} aria-hidden="true" />
                      </span>
                      <span className="phone-app-label">地圖</span>
                    </button>
                  </nav>
                </div>
              </div>
            )}

            {activeApp !== 'home' && (
              <div className="s3-phone-app-chrome">
                <div className="phone-app-navigation">
                  <button type="button" data-testid="phone-back-home-btn" onClick={returnToPrevious}>
                    <ChevronLeft size={17} /> 返回
                  </button>
                  <strong>{APP_TITLES[activeApp]}</strong>
                </div>

                <div
                  className={`s3-phone-app-body s3-scroll-thin ${
                    activeApp === 'messages' || activeApp === 'contacts'
                      ? 'is-flush'
                      : activeApp === 'wallet'
                      ? 'is-wallet'
                      : ''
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
                    <div className="phone-page-stack">
                      <section className="phone-card is-paper">
                        <div className="phone-card-head">
                          <strong>English Literature · 文學標註</strong>
                          <span className={`phone-status-chip ${gameState.annotation.submitted ? 'is-done' : ''}`}>
                            {gameState.annotation.submitted ? '本週已繳交' : '進行中'}
                          </span>
                        </div>
                        <div className="phone-card-sub num-tabular">
                          進度：{gameState.annotation.workMinutesDone}/{gameState.annotation.baseWorkMinutes} 分（{annotationPct}%）
                        </div>
                        <div className="phone-progress-track" aria-label={`文學標註進度 ${annotationPct}%`}>
                          <span className="phone-progress-fill" style={{ width: `${annotationPct}%` }} />
                        </div>
                        <button
                          type="button"
                          className="btn btn-primary btn-sm"
                          onClick={() => openModal('annotation')}
                        >
                          開啟標註筆記本
                        </button>
                      </section>

                      {isMunUnlocked ? (
                        <section className="phone-card">
                          <div className="phone-card-head">
                            <strong>MUN 雙人代表準備進度</strong>
                            <span className="phone-status-chip">
                              {gameState.munState.registered ? '已報名' : '未報名'}
                            </span>
                          </div>
                          <div className="phone-stat-grid">
                            <div className="phone-stat-cell">
                              <span className="phone-stat-label">立場文件</span>
                              <strong className="phone-stat-value num-tabular">{gameState.munState.paperProgress}%</strong>
                            </div>
                            <div className="phone-stat-cell">
                              <span className="phone-stat-label">演講排練</span>
                              <strong className="phone-stat-value">
                                {gameState.munState.speechPracticed ? '完成' : '未完成'}
                              </strong>
                            </div>
                          </div>
                          <div className="phone-progress-track">
                            <span
                              className="phone-progress-fill is-sky"
                              style={{ width: `${Math.min(100, gameState.munState.paperProgress)}%` }}
                            />
                          </div>
                        </section>
                      ) : (
                        <button
                          type="button"
                          className="phone-card is-locked is-feature-locked"
                          onClick={() => notifyLockedFeature('mun')}
                        >
                          <div className="phone-card-head">
                            <strong className="phone-inline-title">
                              <Lock size={14} aria-hidden="true" /> 進階跨校活動
                            </strong>
                            <span className="phone-status-chip">尚未解鎖</span>
                          </div>
                          <div className="phone-card-sub">推進後續劇情即可解鎖此項目。</div>
                        </button>
                      )}
                    </div>
                  )}

                  {activeApp === 'wallet' && <WalletModal inPhone />}

                  {activeApp === 'grades' && (
                    <div className="phone-page-stack">
                      <section className="phone-card is-paper">
                        <div className="phone-score-hero">
                          <span className="phone-score-kicker">學業總平均</span>
                          <strong className="phone-score-value num-tabular">
                            {gameState.player.grades.average}
                            <small> 分</small>
                          </strong>
                        </div>
                        <div className="phone-stat-grid is-light">
                          <div className="phone-stat-cell">
                            <span className="phone-stat-label">文學</span>
                            <strong className="phone-stat-value num-tabular">{gameState.player.grades.literature}</strong>
                          </div>
                          <div className="phone-stat-cell">
                            <span className="phone-stat-label">英文</span>
                            <strong className="phone-stat-value num-tabular">{gameState.player.grades.english}</strong>
                          </div>
                          <div className="phone-stat-cell">
                            <span className="phone-stat-label">數學</span>
                            <strong className="phone-stat-value num-tabular">{gameState.player.grades.math}</strong>
                          </div>
                          <div className="phone-stat-cell">
                            <span className="phone-stat-label">物理</span>
                            <strong className="phone-stat-value num-tabular">{gameState.player.grades.physics}</strong>
                          </div>
                          <div className="phone-stat-cell">
                            <span className="phone-stat-label">化學</span>
                            <strong className="phone-stat-value num-tabular">{gameState.player.grades.chemistry}</strong>
                          </div>
                          <div className="phone-stat-cell">
                            <span className="phone-stat-label">歷史</span>
                            <strong className="phone-stat-value num-tabular">{gameState.player.grades.history}</strong>
                          </div>
                        </div>
                      </section>

                      <section className="phone-card is-paper">
                        <div className="phone-card-head">
                          <strong>近期成績紀錄</strong>
                          <span className="phone-status-chip num-tabular">
                            {Math.min(8, gameState.player.gradeHistory.length)} 筆
                          </span>
                        </div>
                        {gameState.player.gradeHistory.length === 0 ? (
                          <p className="phone-empty-note">尚無評分紀錄。</p>
                        ) : (
                          <div className="phone-list-group is-light">
                            {gameState.player.gradeHistory.slice(-8).map((g) => (
                              <div key={g.id} className="phone-list-row">
                                <div className="phone-list-main">
                                  <strong>
                                    Day {g.day} · {localizeEventTitle({ title: g.subject, kind: 'class', subject: g.subject })}
                                  </strong>
                                  <small>{g.note}</small>
                                </div>
                                <span className="phone-list-value num-tabular">{g.score}</span>
                              </div>
                            ))}
                          </div>
                        )}
                      </section>
                    </div>
                  )}

                  {activeApp === 'vex' && (
                    <div className="phone-page-stack">
                      <section className="phone-card">
                        <div className="phone-card-head">
                          <strong className="phone-inline-title">
                            <Bot size={15} aria-hidden="true" /> VEX 機器人戰隊控制台
                          </strong>
                        </div>
                        <div className="phone-stat-grid">
                          <div className="phone-stat-cell">
                            <span className="phone-stat-label">戰隊士氣</span>
                            <strong className="phone-stat-value num-tabular">{gameState.resources.vex_morale}</strong>
                          </div>
                          <div className="phone-stat-cell">
                            <span className="phone-stat-label">賽前準備度</span>
                            <strong className="phone-stat-value num-tabular">{gameState.resources.vex_readiness}</strong>
                          </div>
                          <div className="phone-stat-cell is-span-2">
                            <span className="phone-stat-label">練習賽戰績</span>
                            <strong className="phone-stat-value num-tabular">
                              {gameState.vexPrep.matchesWon} 勝 / {gameState.vexPrep.matchesPlayed} 場
                            </strong>
                          </div>
                        </div>
                        <button type="button" className="btn btn-primary btn-sm" onClick={() => openModal('vex')}>
                          前往 VEX 競技場
                        </button>
                      </section>
                    </div>
                  )}

                  {activeApp === 'mun' && (
                    <div className="phone-page-stack">
                      <section className="phone-card">
                        <div className="phone-card-head">
                          <strong className="phone-inline-title">
                            <Globe size={15} aria-hidden="true" /> MUN 模擬聯合國代表
                          </strong>
                          <span className={`phone-status-chip ${gameState.munState.registered ? 'is-done' : ''}`}>
                            {gameState.munState.registered ? '已報名' : '未報名'}
                          </span>
                        </div>
                        <div className="phone-stat-grid">
                          <div className="phone-stat-cell">
                            <span className="phone-stat-label">準備度</span>
                            <strong className="phone-stat-value num-tabular">{gameState.resources.mun_readiness}</strong>
                          </div>
                          <div className="phone-stat-cell">
                            <span className="phone-stat-label">雙代默契</span>
                            <strong className="phone-stat-value num-tabular">{gameState.resources.mun_teamwork}</strong>
                          </div>
                        </div>
                        <div className="phone-progress-track">
                          <span
                            className="phone-progress-fill is-sky"
                            style={{ width: `${Math.min(100, gameState.munState.paperProgress)}%` }}
                          />
                        </div>
                        <div className="phone-btn-grid">
                          {!gameState.munState.registered && (
                            <button
                              type="button"
                              className="btn btn-primary btn-sm is-span-2"
                              disabled={!canRegisterMun}
                              onClick={() => performMun('register')}
                            >
                              確認報名 MUN
                            </button>
                          )}
                          <button
                            type="button"
                            className="btn btn-sm"
                            disabled={!gameState.munState.registered || gameState.munState.paperSubmitted}
                            onClick={() => performMun('write_paper')}
                          >
                            撰寫立場文件 (60m)
                          </button>
                          <button
                            type="button"
                            className="btn btn-sm"
                            disabled={!gameState.munState.registered}
                            onClick={() => performMun('practice_speech')}
                          >
                            演講排練 (45m)
                          </button>
                          <button
                            type="button"
                            className="btn btn-sky btn-sm"
                            disabled={!gameState.munState.registered || day < 20}
                            onClick={() => performMun('attend_day1')}
                          >
                            出席 Day 20 會議
                          </button>
                          <button
                            type="button"
                            className="btn btn-sky btn-sm"
                            disabled={!gameState.munState.registered || day < 21}
                            onClick={() => performMun('attend_day2')}
                          >
                            出席 Day 21 議程
                          </button>
                        </div>
                      </section>
                    </div>
                  )}

                  {activeApp === 'gallery' && (
                    <div className="phone-page-stack">
                      <section className="phone-card">
                        <div className="phone-score-hero is-dark">
                          <span className="phone-score-kicker">已解鎖結局</span>
                          <strong className="phone-score-value num-tabular">
                            {accountMeta.unlockedEndings.length}
                            <small> / 32</small>
                          </strong>
                        </div>
                        <div className="phone-card-head">
                          <strong>劇情回顧列表</strong>
                          <span className="phone-status-chip num-tabular">{completedSceneIds.length} 段</span>
                        </div>
                        {completedSceneIds.length === 0 ? (
                          <p className="phone-empty-note">尚未完成任何劇情片段。</p>
                        ) : (
                          <div className="phone-list-group">
                            {completedSceneIds.map((sid) => (
                              <div key={sid} className="phone-list-row">
                                <span className="phone-list-title">
                                  {localizeSceneTitle(ALL_SCENES.find((s) => s.id === sid)?.title ?? sid)}
                                </span>
                                <button
                                  type="button"
                                  className="btn btn-sm phone-replay-btn"
                                  onClick={() => replaySceneReadOnly(sid)}
                                >
                                  <Play size={12} aria-hidden="true" /> 重播
                                </button>
                              </div>
                            ))}
                          </div>
                        )}
                      </section>
                    </div>
                  )}

                  {activeApp === 'hsiabopedia' && (
                    <div className="phone-page-stack">
                      <section className="phone-card">
                        <div className="phone-card-head">
                          <strong className="phone-inline-title">
                            <Award size={15} aria-hidden="true" /> Hsiabopedia 個人紀錄
                          </strong>
                        </div>
                        <div className="phone-stat-grid">
                          <div className="phone-stat-cell">
                            <span className="phone-stat-label">QVB 提及次數</span>
                            <strong className="phone-stat-value num-tabular">{gameState.hsiabopedia.qvbMentions}</strong>
                          </div>
                          <div className="phone-stat-cell">
                            <span className="phone-stat-label">偷偷讀書時數</span>
                            <strong className="phone-stat-value num-tabular">{gameState.hsiabopedia.secretBookMinutes} 分</strong>
                          </div>
                          <div className="phone-stat-cell">
                            <span className="phone-stat-label">Annotation 累計</span>
                            <strong className="phone-stat-value num-tabular">{gameState.hsiabopedia.annotationMinutesTotal} 分</strong>
                          </div>
                          <div className="phone-stat-cell">
                            <span className="phone-stat-label">連續早睡天數</span>
                            <strong className="phone-stat-value num-tabular">{gameState.hsiabopedia.consecutiveBeforeMidnightSleeps}</strong>
                          </div>
                          <div className="phone-stat-cell">
                            <span className="phone-stat-label">崩鐵虛擬星瓊最高</span>
                            <strong className="phone-stat-value num-tabular">{gameState.hsiabopedia.maxStellarJade}</strong>
                          </div>
                          <div className="phone-stat-cell">
                            <span className="phone-stat-label">已解鎖成就</span>
                            <strong className="phone-stat-value num-tabular">
                              {accountMeta.achievements.length}/{ACHIEVEMENTS_CONFIG.length}
                            </strong>
                          </div>
                        </div>
                      </section>
                    </div>
                  )}

                  {activeApp === 'vocab' && (
                    <div className="phone-page-stack">
                      <section className="phone-card">
                        <div className="phone-card-head">
                          <strong className="phone-inline-title">
                            <BookOpen size={15} aria-hidden="true" /> English · 英文單字本
                          </strong>
                          <span className="phone-status-chip num-tabular">{vocabPct}%</span>
                        </div>
                        <div className="phone-stat-grid">
                          <div className="phone-stat-cell">
                            <span className="phone-stat-label">已學習</span>
                            <strong className="phone-stat-value num-tabular">{gameState.vocab.seenWordIds.length}/189</strong>
                          </div>
                          <div className="phone-stat-cell">
                            <span className="phone-stat-label">錯題待複習</span>
                            <strong className="phone-stat-value num-tabular">{gameState.vocab.wrongWordIds.length}</strong>
                          </div>
                        </div>
                        <div className="phone-progress-track">
                          <span className="phone-progress-fill is-mint" style={{ width: `${vocabPct}%` }} />
                        </div>
                        <div className="phone-btn-grid">
                          <button
                            type="button"
                            className="btn btn-primary btn-sm is-span-2"
                            onClick={() => startVocabQuiz({ isGraded: false })}
                          >
                            開始 10 題自由練習（不計分）
                          </button>
                          <button
                            type="button"
                            className="btn btn-sm is-span-2"
                            onClick={() => setShowFlaggedWords((v) => !v)}
                          >
                            {showFlaggedWords ? '隱藏' : '檢視'}待覆核單字 ({flaggedWords.length})
                          </button>
                        </div>
                        {showFlaggedWords && (
                          <div className="phone-flagged-list s3-scroll-thin">
                            {flaggedWords.map((w) => (
                              <div key={w.id} className="phone-flagged-item">
                                <strong>{w.wordOriginal}</strong>
                                <span>{w.meaningZhOriginal}</span>
                              </div>
                            ))}
                          </div>
                        )}
                      </section>
                    </div>
                  )}

                  {activeApp === 'settings' && (
                    <div className="phone-page-stack">
                      <section className="phone-card">
                        <div className="phone-card-head">
                          <strong className="phone-inline-title">
                            <Settings size={15} aria-hidden="true" /> 音訊與無障礙偏好
                          </strong>
                        </div>
                        <div className="phone-list-group">
                          <label className="phone-toggle-row">
                            <span>靜音</span>
                            <input
                              type="checkbox"
                              checked={accountMeta.settings.muted}
                              onChange={(e) => void updateSettings({ muted: e.target.checked })}
                            />
                          </label>
                          <label className="phone-toggle-row">
                            <span>無障礙無限時單字</span>
                            <input
                              type="checkbox"
                              checked={accountMeta.settings.untimedVocab}
                              onChange={(e) => void updateSettings({ untimedVocab: e.target.checked })}
                            />
                          </label>
                          <label className="phone-toggle-row">
                            <span>無障礙寬鬆 Rizz 時機</span>
                            <input
                              type="checkbox"
                              checked={accountMeta.settings.accessibleRizz}
                              onChange={(e) => void updateSettings({ accessibleRizz: e.target.checked })}
                            />
                          </label>
                          <label className="phone-toggle-row">
                            <span>減少動態效果</span>
                            <input
                              type="checkbox"
                              checked={accountMeta.settings.reducedMotion}
                              onChange={(e) => void updateSettings({ reducedMotion: e.target.checked })}
                            />
                          </label>
                        </div>
                      </section>
                    </div>
                  )}
                </div>
              </div>
            )}
          </>
        )}
      </div>
    </div>
  );
}
