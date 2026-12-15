import { SCENES_BY_ID } from '@hsiabo/content';
import { useGameStore } from '../../store/useGameStore';

export function ConflictModal() {
  const conflict = useGameStore((s) => s.pendingSyncConflict);
  const resolveSyncConflict = useGameStore((s) => s.resolveSyncConflict);

  if (!conflict) return null;

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }} data-testid="sync-conflict-modal">
      <div className="badge badge-warn" style={{ alignSelf: 'flex-start' }}>
        ⚠ LOCAL PREVIEW 裝置 A/B 存檔修訂衝突
      </div>
      <p style={{ margin: 0, fontSize: 13 }}>
        槽位 <strong>{conflict.slotId}</strong> 偵測到離線分歧！兩台裝置從同一個基準版本 (v{conflict.baseRevision}) 各自推進了進度，系統絕不會靜默覆蓋您的遊戲記錄。
      </p>

      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10 }}>
        <div className="card">
          <strong>本地裝置 ({conflict.localDeviceId})</strong>
          <div style={{ fontSize: 12, marginTop: 6 }}>
            修訂版：v{conflict.localRevision}
            <br />
            進度：Day {Math.floor(conflict.localState.virtualMinute / 1440) + 1} · Rizz {conflict.localState.player.rizz}
          </div>
        </div>
        <div className="card">
          <strong>遠端裝置 ({conflict.remoteDeviceId})</strong>
          <div style={{ fontSize: 12, marginTop: 6 }}>
            修訂版：v{conflict.remoteHeadRevision}
            <br />
            進度：Day {Math.floor(conflict.remoteState.virtualMinute / 1440) + 1} · Rizz {conflict.remoteState.player.rizz}
          </div>
        </div>
      </div>

      <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
        <button
          type="button"
          className="btn btn-primary"
          data-testid="conflict-fork-btn"
          onClick={() => void resolveSyncConflict('fork_both')}
        >
          同時保留兩邊進度（遠端留原槽，本地分叉至新槽位）
        </button>
        <button type="button" className="btn" onClick={() => void resolveSyncConflict('keep_local')}>
          僅保留本地裝置版本
        </button>
        <button type="button" className="btn" onClick={() => void resolveSyncConflict('keep_remote')}>
          僅採納遠端裝置版本
        </button>
      </div>
    </div>
  );
}

export function SleepReportModal() {
  const gameState = useGameStore((s) => s.gameState);
  const closeModal = useGameStore((s) => s.closeModal);

  if (!gameState) return null;
  const dreamTitle = gameState.daySummary.lastDreamSceneId
    ? SCENES_BY_ID[gameState.daySummary.lastDreamSceneId]?.title ?? gameState.daySummary.lastDreamSceneId
    : '無特殊夢境（一夜好眠）';

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }} data-testid="sleep-report-modal">
      <h3 style={{ margin: 0 }}>☀ 早安！新的一天開始 (Day {gameState.daySummary.day})</h3>
      <div className="card" style={{ display: 'flex', flexDirection: 'column', gap: 6, fontSize: 13 }}>
        <div>目前體力：<strong>{gameState.player.energy}/100</strong></div>
        <div>昨晚夢境：{dreamTitle}</div>
        <div>連續早睡天數：{gameState.hsiabopedia.consecutiveBeforeMidnightSleeps} 天</div>
      </div>
      {gameState.daySummary.notes.length > 0 && (
        <div className="card">
          <strong style={{ fontSize: 12 }}>過夜結算與行程提醒：</strong>
          <div style={{ fontSize: 12, color: '#cfc8de', marginTop: 6 }}>
            {gameState.daySummary.notes.map((n, i) => (
              <div key={i}>• {n}</div>
            ))}
          </div>
        </div>
      )}
      <button type="button" className="btn btn-primary" onClick={closeModal}>
        精神飽滿地出門！
      </button>
    </div>
  );
}
