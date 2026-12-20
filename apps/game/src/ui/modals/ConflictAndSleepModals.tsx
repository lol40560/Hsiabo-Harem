import { GAMEPLAY_CONFIG, SCENES_BY_ID } from '@hsiabo/content';
import { useGameStore } from '../../store/useGameStore';
import './sleep-report.css';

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
  const { day, eventsAttended, eventsMissed, lastDreamSceneId, notes } = gameState.daySummary;
  const dreamTitle = lastDreamSceneId ? SCENES_BY_ID[lastDreamSceneId]?.title : undefined;
  const reminders = [...new Set(notes)];

  return (
    <section className="morning-report" data-testid="sleep-report-modal">
      <h2>第 {day} 天 · 07:00</h2>
      <dl>
        <div><dt>體力</dt><dd>{gameState.player.energy} / {GAMEPLAY_CONFIG.player.energyMax}</dd></div>
        {dreamTitle && <div><dt>昨晚的夢</dt><dd>{dreamTitle}</dd></div>}
        {gameState.hsiabopedia.consecutiveBeforeMidnightSleeps > 0 && (
          <div><dt>連續早睡</dt><dd>{gameState.hsiabopedia.consecutiveBeforeMidnightSleeps} 天</dd></div>
        )}
        {(eventsAttended.length > 0 || eventsMissed.length > 0) && (
          <div><dt>昨日行程</dt><dd>完成 {eventsAttended.length} 項{eventsMissed.length > 0 && ` · 錯過 ${eventsMissed.length} 項`}</dd></div>
        )}
      </dl>
      {reminders.length > 0 && (
        <details>
          <summary>過夜提醒（{reminders.length}）</summary>
          <ul>{reminders.map((note) => <li key={note}>{note}</li>)}</ul>
        </details>
      )}
      <button type="button" className="morning-report-continue" onClick={closeModal}>開始新的一天</button>
    </section>
  );
}
