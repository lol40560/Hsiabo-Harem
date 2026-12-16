import { useEffect, useRef, useState } from 'react';
import {
  ArrowDown,
  ArrowLeft,
  ArrowRight,
  ArrowUp,
  Bot,
  CalendarClock,
  ChevronDown,
  ChevronUp,
  Coins,
  Compass,
  Hand,
  MapPin,
  Maximize2,
  Moon,
  RotateCcw,
  Sparkles,
  Square,
  Sun,
  Sunset,
  UserCheck,
  Users,
  Zap,
  ZoomIn,
  ZoomOut
} from 'lucide-react';
import {
  computeNextAutopilotStep,
  getAvailableCoPresentCampusScenes,
  getDayIndex,
  getDisplayClock,
  getNpcSchedules,
  type AutopilotPriority
} from '@hsiabo/game-core';
import { useGameStore } from '../store/useGameStore';
import { ENRICHED_MAPS } from '../world/mapCatalog';
import { SakuraMeter } from './components/sakura';
import { useViewportProfile } from './hooks/useViewportProfile';
import {
  getPlayerFacingNextEvent,
  localizeAutopilotSuggestion,
  localizeMapName
} from './hudLocalization';
import { resolvePresentationTheme } from './theme/themeResolver';

export function GameHud() {
  const gameState = useGameStore((s) => s.gameState);
  const activeModal = useGameStore((s) => s.activeModal);
  const developerMode = useGameStore((s) => s.developerMode);
  const showWorldDebug = useGameStore((s) => s.showWorldDebug);
  const nearby = useGameStore((s) => s.nearbyInteraction);
  const presentationThemeMode =
    useGameStore((s) => s.accountMeta.settings.presentationThemeMode) ?? 'follow_time';
  const cameraMode = useGameStore((s) => s.cameraMode);

  const openModal = useGameStore((s) => s.openModal);
  const setInteractionTarget = useGameStore((s) => s.setInteractionTarget);
  const moveToMap = useGameStore((s) => s.moveToMap);
  const toggleAutopilot = useGameStore((s) => s.toggleAutopilot);
  const stepAutopilot = useGameStore((s) => s.stepAutopilot);
  const configureAutopilot = useGameStore((s) => s.configureAutopilot);
  const scratchHead = useGameStore((s) => s.scratchHead);
  const startMixedCampusScene = useGameStore((s) => s.startMixedCampusScene);
  const mobileStep = useGameStore((s) => s.mobileStep);
  const setCameraMode = useGameStore((s) => s.setCameraMode);
  const nudgeCameraZoom = useGameStore((s) => s.nudgeCameraZoom);
  const resetCameraView = useGameStore((s) => s.resetCameraView);

  const viewport = useViewportProfile();
  const [mobileDrawerOpen, setMobileDrawerOpen] = useState(false);
  const [autopilotExpanded, setAutopilotExpanded] = useState(false);
  const [dpadCollapsed, setDpadCollapsed] = useState(false);
  const holdTimerRef = useRef<number | null>(null);

  useEffect(() => {
    if (!gameState?.autopilot.enabled) return;
    if (activeModal !== 'none' || gameState.activeScene) return;

    const timer = setInterval(() => {
      if (document.hidden) return;
      useGameStore.getState().stepAutopilot();
    }, 850);
    return () => clearInterval(timer);
  }, [gameState?.autopilot.enabled, activeModal, gameState?.activeScene]);

  useEffect(() => {
    return () => {
      if (holdTimerRef.current !== null) {
        window.clearInterval(holdTimerRef.current);
      }
    };
  }, []);

  if (!gameState || gameState.activeScene) return null;

  const clock = getDisplayClock(gameState.virtualMinute, gameState.inJapan);
  const npcsHereCount = getNpcSchedules(gameState).filter((n) => n.mapId === gameState.currentMapId).length;
  const day = getDayIndex(gameState.virtualMinute);
  const nextEv = getPlayerFacingNextEvent(gameState);
  const mapInfo = ENRICHED_MAPS[gameState.currentMapId];
  const locationLabel = localizeMapName(gameState.currentMapId);
  const autoPlan = computeNextAutopilotStep(gameState);
  const availableMixedScenes = getAvailableCoPresentCampusScenes(gameState);
  const theme = resolvePresentationTheme(
    gameState.virtualMinute,
    gameState.inJapan,
    presentationThemeMode
  );

  const isFollowActive =
    cameraMode === 'follow' ||
    (cameraMode === 'auto' && (viewport.isMobilePortrait || mapInfo?.camera === 'follow'));

  const TimeIcon =
    theme.clockPhase === 'night'
      ? Moon
      : theme.clockPhase === 'dusk'
      ? Sunset
      : Sun;

  const stopHoldStep = () => {
    if (holdTimerRef.current !== null) {
      window.clearInterval(holdTimerRef.current);
      holdTimerRef.current = null;
    }
  };

  const startHoldStep = (dc: number, dr: number) => {
    stopHoldStep();
    mobileStep(dc, dr);
    holdTimerRef.current = window.setInterval(() => {
      mobileStep(dc, dr);
    }, 165);
  };

  const handleTriggerNearby = () => {
    if (!nearby) return;
    if (nearby.kind === 'portal' && mapInfo) {
      const p = mapInfo.portals.find((pt) => pt.to === nearby.id);
      if (p) {
        moveToMap(p.to, p.spawn, true);
        return;
      }
    }
    if (nearby.kind === 'prop' && nearby.interactionType === 'travel') {
      openModal('map');
      return;
    }
    setInteractionTarget(nearby);
    openModal('interaction');
  };

  const handleToggleCameraMode = () => {
    setCameraMode(isFollowActive ? 'overview' : 'follow');
  };

  const suggestionText = autoPlan.canRun
    ? localizeAutopilotSuggestion(autoPlan.label)
    : autoPlan.pauseReason ?? '已暫停等待玩家選擇';

  // ==================== SHARED AUTOPILOT DRAWER CONTENT ====================
  const renderAutopilotDetails = () => (
    <div className="hud-autopilot-popover-body">
      <div className="hud-autopilot-meta-row">
        <span className="num-tabular" title="Rizz 指數">
          <Sparkles size={12.5} className="hud-rizz-icon" /> Rizz {gameState.player.rizz}
        </span>
        <span className="num-tabular" title="手邊現金">
          <Coins size={12.5} className="hud-cash-icon" /> NT${gameState.player.cashTwd}
        </span>
        <button
          type="button"
          className="hud-mini-btn"
          title="Hsiabo 整理思緒"
          onClick={scratchHead}
        >
          整理思緒
        </button>
      </div>

      <div className="hud-autopilot-meta">
        <select
          aria-label="Autopilot 優先權"
          data-testid="autopilot-priority-select"
          value={gameState.autopilot.priority ?? 'balanced'}
          onChange={(e) => configureAutopilot({ priority: e.target.value as AutopilotPriority })}
          className="hud-select"
        >
          <option value="balanced">均衡</option>
          <option value="academic">學業</option>
          <option value="social">社交</option>
          <option value="gaming">星旅</option>
          <option value="vex_mun">VEX·MUN</option>
        </select>
        <span className="num-tabular">保留 {gameState.autopilot.reserveFreeMinutes ?? 120}m</span>
        {!gameState.autopilot.enabled && (
          <button type="button" className="hud-mini-btn" onClick={stepAutopilot}>
            執行建議
          </button>
        )}
      </div>

      <div className="hud-autopilot-suggestion">建議：{suggestionText}</div>

      {autoPlan.warnings.length > 0 && (
        <div data-testid="autopilot-warning" className="hud-autopilot-warning">
          ⚠ {autoPlan.warnings[0]}
        </div>
      )}
    </div>
  );

  const renderAutopilotContent = (alwaysShowDetails = false) => {
    const showDetails = alwaysShowDetails || autopilotExpanded;
    return (
      <div className="hud-autopilot-inner">
        {alwaysShowDetails && showDetails && renderAutopilotDetails()}
        <div className="hud-autopilot-row">
          <div className="hud-seg-group" role="group" aria-label="託管模式切換">
            <button
              type="button"
              className={`hud-seg-btn ${!gameState.autopilot.enabled ? 'active' : ''}`}
              onClick={() => toggleAutopilot(false)}
            >
              <Hand size={12} /> 手動
            </button>
            <button
              type="button"
              className={`hud-seg-btn ${gameState.autopilot.enabled ? 'active' : ''}`}
              data-testid="autopilot-start-btn"
              onClick={() => toggleAutopilot(true)}
            >
              <Bot size={12} /> 託管
            </button>
          </div>

          <div style={{ display: 'inline-flex', alignItems: 'center', gap: 5 }}>
            {gameState.autopilot.enabled && (
              <button
                type="button"
                className="btn btn-danger btn-sm"
                data-testid="autopilot-stop-btn"
                onClick={() => toggleAutopilot(false)}
              >
                <Square size={11} /> 停止
              </button>
            )}
            {!alwaysShowDetails && (
              <button
                type="button"
                className="hud-icon-btn"
                data-testid="autopilot-config-toggle"
                aria-expanded={showDetails}
                aria-label={showDetails ? '收合隨身狀態與託管設定' : '展開隨身狀態與託管設定'}
                title={showDetails ? '收合隨身狀態與託管' : '展開隨身狀態、Rizz 與託管'}
                onClick={() => setAutopilotExpanded((v) => !v)}
              >
                {showDetails ? <ChevronDown size={13} /> : <ChevronUp size={13} />}
              </button>
            )}
          </div>
        </div>
      </div>
    );
  };

  // ==================== SHARED TOUCH D-PAD ====================
  const renderTouchDpad = () => (
    <div className="mobile-dpad-cluster">
      {!dpadCollapsed && (
        <div className="mobile-dpad" data-testid="mobile-dpad" aria-label="觸控方向鍵">
          <div />
          <button
            type="button"
            className="mobile-dpad-btn"
            aria-label="向上走"
            onPointerDown={() => startHoldStep(0, -1)}
            onPointerUp={stopHoldStep}
            onPointerLeave={stopHoldStep}
            onPointerCancel={stopHoldStep}
          >
            <ArrowUp size={18} />
          </button>
          <div />
          <button
            type="button"
            className="mobile-dpad-btn"
            aria-label="向左走"
            onPointerDown={() => startHoldStep(-1, 0)}
            onPointerUp={stopHoldStep}
            onPointerLeave={stopHoldStep}
            onPointerCancel={stopHoldStep}
          >
            <ArrowLeft size={18} />
          </button>
          <button
            type="button"
            className="mobile-dpad-btn mobile-dpad-center"
            aria-label="觸控互動"
            onClick={handleTriggerNearby}
          >
            E
          </button>
          <button
            type="button"
            className="mobile-dpad-btn"
            aria-label="向右走"
            onPointerDown={() => startHoldStep(1, 0)}
            onPointerUp={stopHoldStep}
            onPointerLeave={stopHoldStep}
            onPointerCancel={stopHoldStep}
          >
            <ArrowRight size={18} />
          </button>
          <div />
          <button
            type="button"
            className="mobile-dpad-btn"
            aria-label="向下走"
            onPointerDown={() => startHoldStep(0, 1)}
            onPointerUp={stopHoldStep}
            onPointerLeave={stopHoldStep}
            onPointerCancel={stopHoldStep}
          >
            <ArrowDown size={18} />
          </button>
          <div />
        </div>
      )}
      <button
        type="button"
        className="hud-touch-toggle-pill"
        onClick={() => setDpadCollapsed((v) => !v)}
        aria-label={dpadCollapsed ? '顯示方向鍵' : '隱藏方向鍵（純點按移動）'}
      >
        <Compass size={14} />
        <span>{dpadCollapsed ? '方向鍵' : '收起'}</span>
      </button>
    </div>
  );

  // ==================== MOBILE PORTRAIT / LANDSCAPE HUD SHELL ====================
  if (viewport.isMobile) {
    return (
      <>
        <div className={`hud-mobile-top ${viewport.isMobileLandscape ? 'is-landscape' : 'is-portrait'}`}>
          <div className="hud-mobile-primary-row">
            <div className="hud-card hud-mobile-time-loc">
              <TimeIcon size={14} className="hud-time-icon" />
              <strong className="num-tabular hud-time-strong">{clock.timeText}</strong>
              <span className="hud-divider" aria-hidden="true" />
              <span className="hud-location-inline" data-testid="hud-location-pill">
                <MapPin size={13} className="hud-pin-icon" />
                <span className="hud-loc-text">{locationLabel}</span>
              </span>
            </div>

            <div className="hud-card hud-mobile-energy" data-testid="hud-status-pill" title="體力 Energy">
              <Zap size={13} className="hud-energy-icon" />
              <SakuraMeter value={gameState.player.energy} label="體力 Energy" compact />
            </div>

            {viewport.isMobileLandscape && (
              <button
                type="button"
                className={`hud-card hud-mobile-next-inline ${nextEv?.isUrgent ? 'is-urgent' : ''}`}
                data-testid="hud-next-event"
                onClick={() => openModal('calendar')}
              >
                <CalendarClock size={13} />
                <span className="hud-next-truncate">
                  {nextEv ? `${nextEv.title} · ${nextEv.remainingText}` : '自由時段'}
                </span>
              </button>
            )}

            <button
              type="button"
              className="hud-card hud-mobile-more-btn"
              data-testid="mobile-hud-drawer-toggle"
              aria-expanded={mobileDrawerOpen}
              aria-label="展開狀態與自動託管選單"
              onClick={() => setMobileDrawerOpen((v) => !v)}
            >
              {gameState.autopilot.enabled && <span className="hud-status-dot is-auto" aria-hidden="true" />}
              {mobileDrawerOpen ? <ChevronUp size={16} /> : <ChevronDown size={16} />}
            </button>
          </div>

          {!viewport.isMobileLandscape && (
            <button
              type="button"
              className={`hud-card hud-mobile-next-bar ${nextEv?.isUrgent ? 'is-urgent' : ''}`}
              data-testid="hud-next-event"
              onClick={() => openModal('calendar')}
            >
              <CalendarClock size={13} />
              <span className="hud-next-truncate">
                {nextEv
                  ? `下個行程：${nextEv.title} · ${nextEv.startTimeText}（${nextEv.remainingText}）`
                  : '今日其餘時間可自由安排'}
              </span>
              {gameState.academicReview.warningIssuedDay !== null && (
                <span className="hud-urgent-tag">學業預警</span>
              )}
            </button>
          )}

          {mobileDrawerOpen && (
            <div className="hud-card hud-mobile-drawer" data-testid="mobile-hud-drawer">
              <div className="hud-mobile-drawer-stats">
                <span>
                  <strong>Day {day}</strong> · {clock.dateText} · {clock.parts.phaseLabelZh}
                </span>
                <div className="hud-mobile-drawer-nums num-tabular">
                  <span>
                    <Sparkles size={13} /> Rizz {gameState.player.rizz}
                  </span>
                  <span>
                    <Coins size={13} /> NT${gameState.player.cashTwd}
                  </span>
                  <button type="button" className="hud-mini-btn" onClick={scratchHead}>
                    整理思緒
                  </button>
                </div>
              </div>
              {renderAutopilotContent(true)}
            </div>
          )}
        </div>

        <div className="hud-mobile-bottom-left">{renderTouchDpad()}</div>

        <div className="hud-mobile-bottom-right">
          {npcsHereCount > 0 && activeModal === 'none' && (
            <button
              type="button"
              className="btn btn-secondary btn-sm hud-touch-cta"
              data-testid="hud-character-select-btn"
              onClick={() => openModal('character_select')}
            >
              <Users size={14} /> 場內人物 ({npcsHereCount})
            </button>
          )}
          {availableMixedScenes.length > 0 && activeModal === 'none' && (
            <button
              type="button"
              className="btn btn-sky btn-sm hud-touch-cta"
              data-testid="hud-mixed-event-btn"
              onClick={() => startMixedCampusScene(availableMixedScenes[0].id)}
            >
              {availableMixedScenes[0].title}
            </button>
          )}

          {nearby && (
            <button
              type="button"
              className="btn btn-primary hud-touch-cta"
              data-testid="context-interact-btn"
              onClick={handleTriggerNearby}
            >
              [E] {nearby.label}
            </button>
          )}

          <div className="hud-camera-compact" data-testid="camera-controls">
            <button
              type="button"
              className="hud-card hud-camera-icon-btn"
              data-testid="camera-mode-toggle"
              aria-label={isFollowActive ? '切換為全景視角' : '切換為跟隨角色'}
              title={isFollowActive ? '全景視角' : '跟隨角色'}
              onClick={handleToggleCameraMode}
            >
              {isFollowActive ? <Maximize2 size={16} /> : <UserCheck size={16} />}
            </button>
          </div>
        </div>
      </>
    );
  }

  // ==================== QUIET DESKTOP HUD SHELL (PHASE 2A) ====================
  return (
    <>
      <div className="hud-top-bar">
        <div className="hud-top-left-stack">
          <div className="hud-card hud-quiet-top-pill">
            <span className="hud-time-cluster">
              <TimeIcon size={15} className="hud-time-icon" />
              <strong className="num-tabular hud-time-strong">{clock.timeText}</strong>
            </span>
            <span className="hud-quiet-date num-tabular">
              Day {day} · {clock.dateText}
            </span>
            <span className="hud-semester-tag">{clock.parts.phaseLabelZh}</span>
            <span className="hud-divider" aria-hidden="true" />
            <span className="hud-location-cluster" data-testid="hud-location-pill">
              <MapPin size={13.5} className="hud-pin-icon" />
              <strong>{locationLabel}</strong>
              {developerMode && showWorldDebug && (
                <span className="hud-debug-coord">
                  ({gameState.playerCell[0]},{gameState.playerCell[1]})
                </span>
              )}
            </span>
            <span className="hud-divider" aria-hidden="true" />
            <div className="hud-vital-energy" data-testid="hud-status-pill" title="體力 Energy">
              <Zap size={13.5} className="hud-energy-icon" />
              <SakuraMeter value={gameState.player.energy} label="體力 Energy" compact />
            </div>
          </div>

          <div className="hud-quiet-subrow">
            <button
              type="button"
              className={`hud-card hud-next-event-btn ${nextEv?.isUrgent ? 'is-urgent' : ''}`}
              data-testid="hud-next-event"
              onClick={() => openModal('calendar')}
            >
              <CalendarClock size={13} className="hud-next-icon" />
              <span>
                {nextEv
                  ? `下個行程：${nextEv.title}（${nextEv.startTimeText} · ${nextEv.remainingText}）`
                  : '今日其餘時間可自由安排'}
              </span>
            </button>

            {gameState.academicReview.warningIssuedDay !== null && (
              <span className="hud-card hud-warning-chip">學業觀察預警中</span>
            )}
          </div>
        </div>
      </div>

      {/* Bottom Left: Quiet Compact Assistant & Secondary Telemetry Trigger */}
      <div className="hud-bottom-left">
        {autopilotExpanded && (
          <div className="hud-card hud-autopilot-popover">
            {renderAutopilotDetails()}
          </div>
        )}
        <div className="hud-card hud-autopilot-card">{renderAutopilotContent()}</div>
      </div>

      {/* Bottom Right: Co-Present Mixed Event + Context Interaction + Camera Controls */}
      <div className="hud-bottom-right">
        {npcsHereCount > 0 && activeModal === 'none' && (
          <button
            type="button"
            className="btn btn-secondary btn-sm"
            data-testid="hud-character-select-btn"
            onClick={() => openModal('character_select')}
            title="同場人物選擇 (T)"
          >
            <Users size={14} />
            <span>場內人物 ({npcsHereCount})</span>
            <span className="hud-keycap" style={{ marginLeft: 2 }}>T</span>
          </button>
        )}
        {availableMixedScenes.length > 0 && activeModal === 'none' && (
          <button
            type="button"
            className="btn btn-sky btn-sm"
            data-testid="hud-mixed-event-btn"
            onClick={() => startMixedCampusScene(availableMixedScenes[0].id)}
          >
            群體事件：{availableMixedScenes[0].title} (10m)
          </button>
        )}

        {nearby && (
          <button
            type="button"
            className="btn btn-primary hud-context-cta"
            data-testid="context-interact-btn"
            onClick={handleTriggerNearby}
          >
            <span className="hud-keycap">E</span>
            <span>{nearby.label}</span>
          </button>
        )}

        <div className="hud-card hud-camera-bar" data-testid="camera-controls" aria-label="視角與縮放控制">
          <button
            type="button"
            className={`hud-mini-btn ${isFollowActive ? 'is-active' : ''}`}
            data-testid="camera-mode-toggle"
            onClick={handleToggleCameraMode}
            title={isFollowActive ? '目前為跟隨鏡頭，點擊切換全景' : '目前為房間全景，點擊切換跟隨'}
          >
            {isFollowActive ? <UserCheck size={13} /> : <Maximize2 size={13} />}
            <span>{isFollowActive ? '跟隨' : '全景'}</span>
          </button>
          <button
            type="button"
            className="hud-icon-btn"
            data-testid="camera-zoom-out"
            aria-label="縮小鏡頭"
            title="縮小鏡頭"
            onClick={() => nudgeCameraZoom(-0.15)}
          >
            <ZoomOut size={14} />
          </button>
          <button
            type="button"
            className="hud-icon-btn"
            data-testid="camera-zoom-in"
            aria-label="放大鏡頭"
            title="放大鏡頭"
            onClick={() => nudgeCameraZoom(0.15)}
          >
            <ZoomIn size={14} />
          </button>
          <button
            type="button"
            className="hud-icon-btn"
            data-testid="camera-reset"
            aria-label="重設鏡頭"
            title="重設預設鏡頭"
            onClick={resetCameraView}
          >
            <RotateCcw size={13} />
          </button>
        </div>
      </div>
    </>
  );
}
