import { useEffect } from 'react';
import {
  computeNextAutopilotStep,
  formatTimeHHMM,
  getDayIndex,
  getDisplayClock,
  getMinuteOfDay,
  getNextCalendarChip
} from '@hsiabo/game-core';
import { useGameStore } from '../store/useGameStore';
import { ENRICHED_MAPS } from '../world/mapCatalog';

export function GameHud() {
  const gameState = useGameStore((s) => s.gameState);
  const activeModal = useGameStore((s) => s.activeModal);
  const nearby = useGameStore((s) => s.nearbyInteraction);
  const openModal = useGameStore((s) => s.openModal);
  const setInteractionTarget = useGameStore((s) => s.setInteractionTarget);
  const moveToMap = useGameStore((s) => s.moveToMap);
  const toggleAutopilot = useGameStore((s) => s.toggleAutopilot);
  const stepAutopilot = useGameStore((s) => s.stepAutopilot);
  const scratchHead = useGameStore((s) => s.scratchHead);

  // Autopilot timer only ticks while app is open, active, and no modal/scene blocking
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
      <div className="hud-top-bar">
        <div className="hud-pill" data-testid="hud-next-event">
          <button
            type="button"
            className="btn btn-sm"
            onClick={() => openModal('calendar')}
            style={{ padding: '3px 8px' }}
          >
            {nextEv
              ? `⏭ 下一個：${nextEv.title} (D${nextEv.day} ${formatTimeHHMM(nextEv.startMinute)})`
              : '📅 近期無急迫事件'}
          </button>
          {gameState.academicReview.warningIssuedDay !== null && (
            <span className="badge badge-warn">學業預警中</span>
          )}
        </div>

        <div className="hud-pill" data-testid="hud-status-pill">
          <strong>Day {day}</strong>
          <span>{clock.dateText}</span>
          <strong style={{ color: 'var(--accent-sakura)' }}>
            {clock.timeText} ({clock.timezoneLabel})
          </strong>
          <span className="badge">{clock.parts.phaseLabelZh} W{clock.parts.cycleWeek}</span>
          <span title="體力 Energy">⚡ {gameState.player.energy}/100</span>
          <span title="Rizz 指數">✨ Rizz {gameState.player.rizz}</span>
          <span title="現金 Cash">💰 NT${gameState.player.cashTwd}</span>
          <button
            type="button"
            className="btn btn-sm"
            title="抓抓頭 🤔"
            onClick={scratchHead}
            style={{ padding: '2px 7px' }}
          >
            🤔
          </button>
        </div>
      </div>

      <div className="hud-bottom-left">
        <div className="hud-pill" style={{ flexDirection: 'column', alignItems: 'flex-start', gap: 6 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8, width: '100%', justifyContent: 'space-between' }}>
            <span style={{ fontSize: 12, fontWeight: 700 }}>
              排程模式：{gameState.autopilot.enabled ? '🤖 自動執行 (Autopilot)' : '🖐 手動 (Manual)'}
            </span>
            <div style={{ display: 'flex', gap: 6 }}>
              {gameState.autopilot.enabled ? (
                <button
                  type="button"
                  className="btn btn-danger btn-sm"
                  data-testid="autopilot-stop-btn"
                  onClick={() => toggleAutopilot(false)}
                >
                  停止 Stop
                </button>
              ) : (
                <>
                  <button
                    type="button"
                    className="btn btn-sm"
                    data-testid="autopilot-start-btn"
                    onClick={() => toggleAutopilot(true)}
                  >
                    自動託管
                  </button>
                  <button
                    type="button"
                    className="btn btn-sm"
                    onClick={stepAutopilot}
                    title="單步測試下一個建議安全行動"
                  >
                    單步建議
                  </button>
                </>
              )}
            </div>
          </div>
          <div style={{ fontSize: 11, color: '#cfc8de' }}>
            下一步：{autoPlan.canRun ? autoPlan.label : `暫停（${autoPlan.pauseReason}）`}
          </div>
          {gameState.autopilot.pauseReason && (
            <div className="badge badge-warn" style={{ fontSize: 11 }}>
              {gameState.autopilot.pauseReason}
            </div>
          )}
        </div>
      </div>

      <div className="hud-bottom-right">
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
        <div className="hud-pill" data-testid="hud-location-pill">
          <span>📍 {mapInfo?.labelZh ?? gameState.currentMapId}</span>
          <span style={{ fontSize: 11, color: '#cfc8de' }}>
            ({gameState.playerCell[0]},{gameState.playerCell[1]}) · {formatTimeHHMM(getMinuteOfDay(gameState.virtualMinute))}
          </span>
        </div>
      </div>
    </>
  );
}
