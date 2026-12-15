import { useEffect } from 'react';
import {
  ArrowDown,
  ArrowLeft,
  ArrowRight,
  ArrowUp,
  Bot,
  CalendarClock,
  Coins,
  Hand,
  MapPin,
  Sparkles,
  Square,
  Sun,
  Zap
} from 'lucide-react';
import {
  computeNextAutopilotStep,
  formatTimeHHMM,
  getAvailableCoPresentCampusScenes,
  getDayIndex,
  getDisplayClock,
  getNextCalendarChip,
  type AutopilotPriority
} from '@hsiabo/game-core';
import { useGameStore } from '../store/useGameStore';
import { ENRICHED_MAPS } from '../world/mapCatalog';

export function GameHud() {
  const gameState = useGameStore((s) => s.gameState);
  const activeModal = useGameStore((s) => s.activeModal);
  const developerMode = useGameStore((s) => s.developerMode);
  const showWorldDebug = useGameStore((s) => s.showWorldDebug);
  const nearby = useGameStore((s) => s.nearbyInteraction);
  const openModal = useGameStore((s) => s.openModal);
  const setInteractionTarget = useGameStore((s) => s.setInteractionTarget);
  const moveToMap = useGameStore((s) => s.moveToMap);
  const toggleAutopilot = useGameStore((s) => s.toggleAutopilot);
  const stepAutopilot = useGameStore((s) => s.stepAutopilot);
  const configureAutopilot = useGameStore((s) => s.configureAutopilot);
  const scratchHead = useGameStore((s) => s.scratchHead);
  const startMixedCampusScene = useGameStore((s) => s.startMixedCampusScene);
  const mobileStep = useGameStore((s) => s.mobileStep);

  useEffect(() => {
    if (!gameState?.autopilot.enabled) return;
    if (activeModal !== 'none' || gameState.activeScene) return;

    const timer = setInterval(() => {
      if (document.hidden) return;
      useGameStore.getState().stepAutopilot();
    }, 850);
    return () => clearInterval(timer);
  }, [gameState?.autopilot.enabled, activeModal, gameState?.activeScene]);

  if (!gameState || gameState.activeScene) return null;

  const clock = getDisplayClock(gameState.virtualMinute, gameState.inJapan);
  const day = getDayIndex(gameState.virtualMinute);
  const nextEv = getNextCalendarChip(gameState);
  const mapInfo = ENRICHED_MAPS[gameState.currentMapId];
  const autoPlan = computeNextAutopilotStep(gameState);
  const availableMixedScenes = getAvailableCoPresentCampusScenes(gameState);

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

  return (
    <>
      {/* Top Bar: Date/Next Event on Left, Separated Vitals on Right */}
      <div className="hud-top-bar">
        <div style={{ display: 'flex', flexDirection: 'column', gap: 6, pointerEvents: 'none' }}>
          <div className="hud-pill" data-testid="hud-next-event" style={{ gap: 10 }}>
            <Sun size={15} color="#ffe5bc" />
            <strong>Day {day}</strong>
            <span style={{ color: 'var(--text-light-muted)' }}>{clock.dateText}</span>
            <strong style={{ color: 'var(--accent-sakura)' }}>
              {clock.timeText}
            </strong>
            <span className="badge badge-sakura">{clock.parts.phaseLabelZh}</span>
          </div>

          <button
            type="button"
            className="hud-pill"
            onClick={() => openModal('calendar')}
            style={{
              cursor: 'pointer',
              padding: '5px 12px',
              fontSize: 12,
              borderColor: 'rgba(157, 188, 216, 0.35)'
            }}
          >
            <CalendarClock size={14} color="#9DBCD8" />
            <span>
              {nextEv
                ? `下個行程：${nextEv.title}（Day ${nextEv.day} ${formatTimeHHMM(nextEv.startMinute)}）`
                : '今日其餘時間自由安排'}
            </span>
          </button>

          {gameState.academicReview.warningIssuedDay !== null && (
            <span className="badge badge-warn" style={{ alignSelf: 'flex-start', pointerEvents: 'auto' }}>
              學業觀察預警中
            </span>
          )}
        </div>

        <div className="hud-pill" data-testid="hud-status-pill" style={{ gap: 14 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 6 }} title="體力 Energy">
            <Zap size={14} color="#9DBCD8" />
            <div className="energy-meter">
              <div className="energy-meter-fill" style={{ width: `${gameState.player.energy}%` }} />
            </div>
            <strong style={{ fontSize: 12 }}>{gameState.player.energy}</strong>
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: 5 }} title="Rizz 指數">
            <Sparkles size={14} color="#E5A9BD" />
            <strong style={{ fontSize: 12 }}>Rizz {gameState.player.rizz}</strong>
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: 5 }} title="手邊現金">
            <Coins size={14} color="#ffe5bc" />
            <strong style={{ fontSize: 12 }}>NT${gameState.player.cashTwd}</strong>
          </div>

          <button
            type="button"
            className="btn btn-sm"
            title="Hsiabo 抓抓頭"
            onClick={scratchHead}
            style={{ padding: '2px 8px', fontSize: 11 }}
          >
            整理思緒
          </button>
        </div>
      </div>

      {/* Bottom Left: Mobile D-Pad (touch screens) + Compact Autopilot Switch */}
      <div className="hud-bottom-left">
        <div className="mobile-dpad" data-testid="mobile-dpad" aria-label="觸控方向鍵">
          <div />
          <button type="button" className="mobile-dpad-btn" aria-label="向上走" onClick={() => mobileStep(0, -1)}>
            <ArrowUp size={16} />
          </button>
          <div />
          <button type="button" className="mobile-dpad-btn" aria-label="向左走" onClick={() => mobileStep(-1, 0)}>
            <ArrowLeft size={16} />
          </button>
          <button
            type="button"
            className="mobile-dpad-btn"
            aria-label="觸控互動"
            onClick={handleTriggerNearby}
            style={{ fontSize: 11, fontWeight: 700 }}
          >
            E
          </button>
          <button type="button" className="mobile-dpad-btn" aria-label="向右走" onClick={() => mobileStep(1, 0)}>
            <ArrowRight size={16} />
          </button>
          <div />
          <button type="button" className="mobile-dpad-btn" aria-label="向下走" onClick={() => mobileStep(0, 1)}>
            <ArrowDown size={16} />
          </button>
          <div />
        </div>

        <div className="hud-pill" style={{ flexDirection: 'column', alignItems: 'flex-start', gap: 6, padding: '8px 12px' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8, width: '100%', justifyContent: 'space-between' }}>
            <div className="seg-tabs" style={{ padding: 2 }}>
              <button
                type="button"
                className={`seg-tab ${!gameState.autopilot.enabled ? 'active' : ''}`}
                style={{ padding: '3px 8px', display: 'inline-flex', alignItems: 'center', gap: 4 }}
                onClick={() => toggleAutopilot(false)}
              >
                <Hand size={12} /> 手動
              </button>
              <button
                type="button"
                className={`seg-tab ${gameState.autopilot.enabled ? 'active' : ''}`}
                data-testid="autopilot-start-btn"
                style={{ padding: '3px 8px', display: 'inline-flex', alignItems: 'center', gap: 4 }}
                onClick={() => toggleAutopilot(true)}
              >
                <Bot size={12} /> 自動託管
              </button>
            </div>
            {gameState.autopilot.enabled ? (
              <button
                type="button"
                className="btn btn-danger btn-sm"
                data-testid="autopilot-stop-btn"
                onClick={() => toggleAutopilot(false)}
              >
                <Square size={11} /> 停止
              </button>
            ) : (
              <button type="button" className="btn btn-sm" onClick={stepAutopilot}>
                執行建議
              </button>
            )}
          </div>
          <div style={{ display: 'flex', alignItems: 'center', gap: 6, flexWrap: 'wrap', fontSize: 11, color: 'var(--text-light-muted)' }}>
            <select
              aria-label="Autopilot 優先權"
              data-testid="autopilot-priority-select"
              value={gameState.autopilot.priority ?? 'balanced'}
              onChange={(e) => configureAutopilot({ priority: e.target.value as AutopilotPriority })}
              style={{
                background: 'rgba(41, 38, 56, 0.85)',
                color: '#FFF7EC',
                border: '1px solid rgba(255, 247, 236, 0.2)',
                borderRadius: 6,
                padding: '1px 5px',
                fontSize: 11
              }}
            >
              <option value="balanced">均衡</option>
              <option value="academic">學業</option>
              <option value="social">社交</option>
              <option value="gaming">星旅</option>
              <option value="vex_mun">VEX·MUN</option>
            </select>
            <span>保留 {gameState.autopilot.reserveFreeMinutes ?? 120}m</span>
          </div>
          <div style={{ fontSize: 11, color: 'var(--text-light-muted)' }}>
            建議：{autoPlan.canRun ? autoPlan.label : autoPlan.pauseReason}
          </div>
          {autoPlan.warnings.length > 0 && (
            <div data-testid="autopilot-warning" style={{ fontSize: 10.5, color: '#ffe5bc', maxWidth: 260, lineHeight: 1.3 }}>
              ⚠ {autoPlan.warnings[0]}
            </div>
          )}
        </div>
      </div>

      {/* Bottom Right: Contextual Interaction Prompt + Co-Present Mixed Event + Clean Location Pill */}
      <div className="hud-bottom-right">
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
            className="btn btn-primary"
            data-testid="context-interact-btn"
            onClick={handleTriggerNearby}
          >
            [E] {nearby.label}
          </button>
        )}
        <div className="hud-pill" data-testid="hud-location-pill" style={{ gap: 8 }}>
          <MapPin size={14} color="#E5A9BD" />
          <strong>{mapInfo?.labelZh ?? gameState.currentMapId}</strong>
          {developerMode && showWorldDebug && (
            <span style={{ fontSize: 11, fontFamily: 'var(--font-mono)', color: 'var(--accent-sky)' }}>
              ({gameState.playerCell[0]},{gameState.playerCell[1]})
            </span>
          )}
        </div>
      </div>
    </>
  );
}
