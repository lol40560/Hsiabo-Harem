import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import type { ReactNode } from 'react';
import {
  evaluateDeviceAccess,
  formatTimeHHMM,
  getDayIndex,
  getMinuteOfDay
} from '@hsiabo/game-core';
import {
  BedDouble,
  BookOpenCheck,
  Calendar,
  FileText,
  Gamepad2,
  GraduationCap,
  Laptop,
  Lock,
  MessageCircle,
  Monitor,
  PenTool,
  Smartphone,
  Sparkles,
  Wrench,
  X
} from 'lucide-react';
import { useGameStore } from '../../store/useGameStore';
import { SakuraConfirmDialog } from '../components/sakura';
import { CalendarView } from '../calendar/CalendarView';
import { AssetImage } from '../components/AssetImage';
import { isFeatureUnlocked, type FeatureId } from '../featureGates';
import { PetalLayer } from '../kawaii/Kawaii';
import { MessagesClient } from '../messaging/MessagesClient';
import { AnnotationModal } from '../minigames/AnnotationModal';
import { HsrPcModal } from '../minigames/HsrPcModal';
import { VocabQuizModal } from '../minigames/VocabQuizModal';
import { OsWindow, type OsWindowState } from './OsWindow';
import './computer-os.css';

export type ComputerAppId =
  | 'messages'
  | 'annotation'
  | 'vocab'
  | 'docs'
  | 'calendar'
  | 'hsr'
  | 'rest';

interface ComputerAppMeta {
  id: ComputerAppId;
  label: string;
  windowTitle: string;
  homeOnly?: boolean;
  defaultSize: { width: number; height: number };
  icon: (size: number) => ReactNode;
}

const COMPUTER_APPS: ComputerAppMeta[] = [
  {
    id: 'messages',
    label: '通訊訊息',
    windowTitle: 'Messages Desktop · 訊息中心',
    defaultSize: { width: 820, height: 560 },
    icon: (size) => <MessageCircle size={size} />
  },
  {
    id: 'annotation',
    label: '文學標註',
    windowTitle: 'English Literature · 文學標註工作區',
    defaultSize: { width: 760, height: 540 },
    icon: (size) => <BookOpenCheck size={size} />
  },
  {
    id: 'vocab',
    label: '英文單字',
    windowTitle: 'English Vocabulary · 單字複習與測驗',
    defaultSize: { width: 700, height: 520 },
    icon: (size) => <GraduationCap size={size} />
  },
  {
    id: 'docs',
    label: '專案文件',
    windowTitle: 'MUN & VEX Workspace · 競賽籌備文件',
    defaultSize: { width: 740, height: 520 },
    icon: (size) => <FileText size={size} />
  },
  {
    id: 'calendar',
    label: '行事手帳',
    windowTitle: 'Personal Diary · 手帳與日程同步',
    defaultSize: { width: 840, height: 580 },
    icon: (size) => <Calendar size={size} />
  },
  {
    id: 'hsr',
    label: '崩鐵遊戲',
    windowTitle: 'AstralJourney_Launcher.exe',
    homeOnly: true,
    defaultSize: { width: 640, height: 500 },
    icon: (size) => <Gamepad2 size={size} />
  },
  {
    id: 'rest',
    label: '休憩切換',
    windowTitle: '房間休整與就寢確認',
    homeOnly: true,
    defaultSize: { width: 520, height: 380 },
    icon: (size) => <BedDouble size={size} />
  }
];

function createWindowState(
  app: ComputerAppMeta,
  indexOffset: number,
  zIndex: number,
  bounds: { width: number; height: number }
): OsWindowState {
  const width = Math.min(app.defaultSize.width, Math.max(360, bounds.width - 28));
  const height = Math.min(app.defaultSize.height, Math.max(320, bounds.height - 28));
  const cascade = (indexOffset % 5) * 24;
  const maxX = Math.max(12, bounds.width - width - 12);
  const maxY = Math.max(12, bounds.height - height - 12);
  return {
    id: app.id,
    title: app.windowTitle,
    icon: app.icon(15),
    x: Math.min(20 + cascade, maxX),
    y: Math.min(16 + cascade, maxY),
    width,
    height,
    zIndex,
    minimized: false,
    maximized: false
  };
}

const COMPUTER_APP_FEATURE: Partial<Record<ComputerAppId, FeatureId>> = {
  annotation: 'annotation',
  vocab: 'vocab',
  docs: 'vex',
  calendar: 'calendar',
  hsr: 'evening_free_life',
  rest: 'evening_free_life'
};

export function ComputerOS() {
  const gameState = useGameStore((s) => s.gameState);
  const accountMeta = useGameStore((s) => s.accountMeta);
  const developerMode = useGameStore((s) => s.developerMode);
  const newUnlockedFeatures = useGameStore((s) => s.newUnlockedFeatures);
  const computerInitialApp = useGameStore((s) => s.computerInitialApp);
  const openModal = useGameStore((s) => s.openModal);
  const closeModal = useGameStore((s) => s.closeModal);
  const performMun = useGameStore((s) => s.performMun);
  const vexPrep = useGameStore((s) => s.vexPrep);
  const restNap = useGameStore((s) => s.restNap);
  const sleepMorning = useGameStore((s) => s.sleepMorning);
  const notifyLockedFeature = useGameStore((s) => s.notifyLockedFeature);
  const triggerFirstUseGuideIfNeeded = useGameStore((s) => s.triggerFirstUseGuideIfNeeded);

  const workspaceRef = useRef<HTMLDivElement | null>(null);
  const zCounterRef = useRef(10);

  const access = useMemo(() => (gameState ? evaluateDeviceAccess(gameState) : null), [gameState]);
  const deviceMode = access?.computer.allowed ? access.computer.mode : 'unavailable';
  const availableApps = useMemo(
    () => COMPUTER_APPS.filter((app) => !app.homeOnly || deviceMode === 'home_desktop'),
    [deviceMode]
  );

  const [windows, setWindows] = useState<OsWindowState[]>([]);
  const [focusedId, setFocusedId] = useState<string>('messages');
  const [confirmSleep, setConfirmSleep] = useState(false);

  const openOrFocusApp = useCallback(
    (appId: ComputerAppId) => {
      const app = availableApps.find((a) => a.id === appId) ?? availableApps[0];
      if (!app) return;
      const nextZ = ++zCounterRef.current;
      const rect = workspaceRef.current?.getBoundingClientRect();
      const bounds = rect ? { width: rect.width, height: rect.height } : { width: 1080, height: 680 };

      setWindows((prev) => {
        const existing = prev.find((w) => w.id === app.id);
        if (existing) {
          return prev.map((w) =>
            w.id === app.id ? { ...w, minimized: false, zIndex: nextZ } : w
          );
        }
        return [...prev, createWindowState(app, prev.length, nextZ, bounds)];
      });
      setFocusedId(app.id);
    },
    [availableApps]
  );

  // Sync initial requested app & prune Home-only windows if player moves to School
  useEffect(() => {
    if (!access?.computer.allowed) return;
    const requested = (computerInitialApp as ComputerAppId | null) ?? 'messages';
    const reqFeature = COMPUTER_APP_FEATURE[requested];
    const reqUnlocked = !reqFeature || isFeatureUnlocked(reqFeature, gameState, accountMeta, developerMode);
    const validTarget =
      availableApps.some((a) => a.id === requested) && reqUnlocked ? requested : 'messages';
    setWindows((prev) => prev.filter((w) => availableApps.some((a) => a.id === w.id)));
    openOrFocusApp(validTarget);
  }, [access?.computer.allowed, availableApps, computerInitialApp, openOrFocusApp, gameState, accountMeta, developerMode]);

  if (!gameState || !access) return null;

  const day = getDayIndex(gameState.virtualMinute);
  const minuteOfDay = getMinuteOfDay(gameState.virtualMinute);
  const totalUnread = Object.values(gameState.messages.threads).reduce(
    (sum, t) => sum + t.unreadCount,
    0
  );

  if (!access.computer.allowed || deviceMode === 'unavailable') {
    return (
      <div className="s3-os-unavailable" data-testid="computer-os" data-device-mode="unavailable">
        <Monitor size={36} color="#9DBCD8" />
        <h3>目前所在位置沒有個人電腦或筆電</h3>
        <p>
          {access.computer.reason ??
            '個人桌機位於臥室，筆電僅可在校內或比賽場地使用。校外與活動期間請使用隨身手機處理訊息。'}
        </p>
        <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap', justifyContent: 'center' }}>
          {access.phone.allowed && (
            <button
              type="button"
              className="btn btn-primary"
              data-testid="computer-switch-to-phone-btn"
              onClick={() => openModal('phone', { phoneApp: 'messages' })}
            >
              <Smartphone size={16} /> 改用隨身手機
            </button>
          )}
          <button
            type="button"
            className="btn btn-ghost"
            data-testid="modal-close-btn"
            onClick={closeModal}
          >
            關閉
          </button>
        </div>
      </div>
    );
  }

  const isSchoolLaptop = deviceMode === 'school_laptop';
  const osBrandTitle = isSchoolLaptop ? 'CampusBook OS · 校用筆電' : 'SakuraDesk OS · 房間桌機';
  const mun = gameState.munState;
  const vex = gameState.vexPrep;

  const focusWindow = (id: string) => {
    const nextZ = ++zCounterRef.current;
    setWindows((prev) =>
      prev.map((w) => (w.id === id ? { ...w, minimized: false, zIndex: nextZ } : w))
    );
    setFocusedId(id);
  };

  const renderAppBody = (id: ComputerAppId) => {
    switch (id) {
      case 'messages':
        return (
          <MessagesClient
            layout="desktop"
            deviceOrigin="computer"
          />
        );
      case 'annotation':
        return (
          <div className="s3-os-card-pad">
            <AnnotationModal />
          </div>
        );
      case 'vocab':
        return (
          <div className="s3-os-card-pad">
            <VocabQuizModal />
          </div>
        );
      case 'calendar':
        return <CalendarView />;
      case 'hsr':
        return (
          <div className="s3-os-card-pad">
            <HsrPcModal />
          </div>
        );
      case 'docs':
        return (
          <div className="s3-os-card-pad" data-testid="computer-docs-workspace">
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 8 }}>
              <h3 style={{ margin: 0, fontSize: '1rem' }}>競賽與社團研究文件匣</h3>
              <span className="badge badge-preview">
                {isSchoolLaptop ? '校園雲端同步中' : '家用工作站本機備份'}
              </span>
            </div>
            <div className="s3-os-doc-grid">
              {isFeatureUnlocked('mun', gameState, accountMeta, developerMode) ? (
                <div className="s3-os-doc-card">
                  <h4><PenTool size={15} style={{ verticalAlign: 'text-bottom', marginRight: 6 }} />MUN 模擬聯合國文件</h4>
                  <p>
                    報名：{mun.registered ? '已報名' : '尚未報名'} · 文件進度 {mun.paperProgress}% · 立場文件：
                    {mun.paperSubmitted ? '已定稿繳交' : '尚未繳交'} · 演講練習：{mun.speechPracticed ? '已完成' : '待練習'}
                    {mun.conferenceCompleted ? ' · 會議已完成' : ''}
                  </p>
                  <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', marginTop: 4 }}>
                    <button
                      type="button"
                      className="btn btn-secondary"
                      data-testid="computer-mun-research-btn"
                      onClick={() => performMun('research')}
                    >
                      查閱代表團資料 (+45m)
                    </button>
                    <button
                      type="button"
                      className="btn btn-primary"
                      disabled={gameState.munState.paperSubmitted} data-testid="computer-mun-paper-btn"
                      onClick={() => performMun('write_paper')}
                    >
                      撰寫立場文件 (+60m)
                    </button>
                  </div>
                </div>
              ) : (
                <button
                  type="button"
                  className="s3-os-doc-card is-feature-locked"
                  style={{ textAlign: 'left' }}
                  onClick={() => notifyLockedFeature('mun')}
                >
                  <h4><Lock size={14} style={{ verticalAlign: 'text-bottom', marginRight: 6 }} />未解鎖專案文件區</h4>
                  <p>推進後續跨校劇情後即可解鎖此專案文件夾。</p>
                </button>
              )}
              <div className="s3-os-doc-card">
                <h4><Wrench size={15} style={{ verticalAlign: 'text-bottom', marginRight: 6 }} />VEX 機器人工程紀錄</h4>
                <p>
                  機械調校 {vex.mechanical} · 自動程式 {vex.autonomous} · 操控手感 {vex.driver} · 團隊默契 {vex.team} · 器材 {vex.equipment}
                </p>
                <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', marginTop: 4 }}>
                  <button
                    type="button"
                    className="btn btn-secondary"
                    data-testid="computer-vex-auto-btn"
                    onClick={() => vexPrep('autonomous')}
                  >
                    遠端測試自動路線 (+45m)
                  </button>
                  <button
                    type="button"
                    className="btn btn-secondary"
                    data-testid="computer-vex-mech-btn"
                    onClick={() => vexPrep('mechanical')}
                  >
                    整理機械設計筆記 (+45m)
                  </button>
                </div>
              </div>
            </div>
          </div>
        );
      case 'rest':
        return (
          <div className="s3-os-card-pad" data-testid="computer-rest-pane">
            <h3 style={{ margin: 0, fontSize: '1rem' }}>準備離開電腦休整</h3>
            <p style={{ margin: 0, fontSize: '0.84rem', color: '#5b556e', lineHeight: 1.55 }}>
              你可以先小憩恢復體力，或是結束今天並結算本日行程。若尚未完成的重要作業會在明日手帳結算顯示。
            </p>
            <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
              <button
                type="button"
                className="btn btn-secondary"
                data-testid="computer-nap-btn"
                onClick={() => {
                  restNap();
                  closeModal();
                }}
              >
                桌前小憩 (+60m 恢復精力)
              </button>
              <button
                type="button"
                className="btn btn-primary"
                data-testid="computer-sleep-btn"
                onClick={() => setConfirmSleep(true)}
              >
                關閉電腦並就寢
              </button>
              <SakuraConfirmDialog open={confirmSleep} title="結束今天？" message="將睡到明天 07:00，期間的行程與今天限定的機會可能會錯過。" confirmLabel="睡到明天" cancelLabel="繼續安排" onCancel={() => setConfirmSleep(false)} onConfirm={() => { setConfirmSleep(false); sleepMorning(); }} />
            </div>
          </div>
        );
    }
  };

  return (
    <div
      className="s3-computer-root"
      data-material="computer-os"
      data-testid="computer-os"
      data-device-mode={deviceMode}
    >
      <header className="s3-os-topbar">
        <div className="s3-os-brand">
          <span className="s3-os-badge">
            {isSchoolLaptop ? <Laptop size={14} /> : <Monitor size={14} />}
            <span>{osBrandTitle}</span>
          </span>
          {isSchoolLaptop && (
            <span className="s3-os-school-notice" data-testid="computer-school-notice">
              {access.computer.classInSession
                ? '課堂模式：手機暫禁用，專注使用學習與通訊視窗'
                : '校內 Wi-Fi：僅開啟教學、研究與聯絡系統（已隱藏房間娛樂軟體）'}
            </span>
          )}
        </div>
        <div className="s3-os-status-right">
          <span className="s3-os-clock">
            <Sparkles size={12} style={{ marginRight: 5, verticalAlign: 'middle' }} />
            Day {day} · {formatTimeHHMM(minuteOfDay)}
          </span>
          <button
            type="button"
            className="s3-os-power-close"
            data-testid="modal-close-btn"
            aria-label="關閉電腦系統"
            onClick={closeModal}
          >
            <X size={14} />
            <span>闔上螢幕</span>
          </button>
        </div>
      </header>

      <div className="s3-os-body">
        <nav className="s3-os-launcher" aria-label="電腦應用程式">
          {availableApps.map((app) => {
            const win = windows.find((w) => w.id === app.id);
            const isActive = Boolean(win && !win.minimized && focusedId === app.id);
            const featureId = COMPUTER_APP_FEATURE[app.id];
            const unlocked = !featureId || isFeatureUnlocked(featureId, gameState, accountMeta, developerMode);
            const isNew = Boolean(featureId && unlocked && newUnlockedFeatures[featureId]);
            return (
              <button
                key={app.id}
                type="button"
                className={`s3-os-app-btn ${isActive ? 'active' : ''} ${!unlocked ? 'is-feature-locked' : ''}`}
                data-feature-locked={!unlocked ? 'true' : undefined}
                data-testid={`computer-app-${app.id}`}
                onClick={() => {
                  if (featureId && !unlocked) {
                    notifyLockedFeature(featureId);
                    return;
                  }
                  if (featureId) triggerFirstUseGuideIfNeeded(featureId);
                  openOrFocusApp(app.id);
                }}
              >
                <span className="s3-os-app-icon">
                  {unlocked ? app.icon(18) : <Lock size={16} />}
                </span>
                <span>{app.label}</span>
                {isNew && <span className="feature-new-dot" aria-label="新解鎖" />}
                {unlocked && app.id === 'messages' && totalUnread > 0 && (
                  <span className="s3-os-app-badge">{totalUnread}</span>
                )}
              </button>
            );
          })}
        </nav>

        <div className="s3-os-workspace" ref={workspaceRef} data-testid="computer-workspace">
          <PetalLayer />
          <div className="s3-os-desktop-watermark" aria-hidden="true">
            <span>{isSchoolLaptop ? 'CAMPUSBOOK OS // ACADEMY DESK' : 'SAKURADESK OS // SAKURA ROOM'}</span>
          </div>
          <div className="k-os-mascot" aria-hidden="true">
            <span className="k-speech is-right">
              {isSchoolLaptop ? '上課專心記筆記♪' : '歡迎回到 SakuraDesk！'}
            </span>
            <AssetImage
              logicalKey="characters/hsiabo/chibi/se/idle_00.png"
              alt=""
              className="k-mascot-img"
            />
          </div>

          {windows.map((win) => (
            <OsWindow
              key={win.id}
              win={win}
              focused={focusedId === win.id}
              workspaceRef={workspaceRef}
              onFocus={() => focusWindow(win.id)}
              onMove={(x, y) =>
                setWindows((prev) =>
                  prev.map((w) => (w.id === win.id ? { ...w, x, y } : w))
                )
              }
              onMinimize={() =>
                setWindows((prev) =>
                  prev.map((w) => (w.id === win.id ? { ...w, minimized: true } : w))
                )
              }
              onToggleMaximize={() =>
                setWindows((prev) =>
                  prev.map((w) =>
                    w.id === win.id ? { ...w, maximized: !w.maximized } : w
                  )
                )
              }
              onClose={() => {
                setWindows((prev) => prev.filter((w) => w.id !== win.id));
              }}
            >
              {renderAppBody(win.id as ComputerAppId)}
            </OsWindow>
          ))}
        </div>
      </div>

      <footer className="s3-os-taskbar">
        <div className="s3-os-task-items">
          {windows.length === 0 ? (
            <span style={{ fontSize: '0.74rem', color: 'rgba(255, 247, 236, 0.65)' }}>
              左側圖示可重新開啟任何應用程式視窗
            </span>
          ) : (
            windows.map((win) => (
              <button
                key={win.id}
                type="button"
                className={`s3-os-task-chip ${focusedId === win.id && !win.minimized ? 'active' : ''} ${
                  win.minimized ? 'minimized' : ''
                }`}
                data-testid={`computer-taskbar-${win.id}`}
                onClick={() => focusWindow(win.id)}
              >
                {win.icon}
                <span>{win.title.split('·')[0].trim()}</span>
              </button>
            ))
          )}
        </div>
        <span style={{ fontSize: '0.71rem', color: 'rgba(255, 247, 236, 0.72)' }}>
          {windows.filter((w) => !w.minimized).length} 個使用中視窗
        </span>
      </footer>
    </div>
  );
}
