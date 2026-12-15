import { formatTimeHHMM, getDayIndex, getMinuteOfDay, type ActionPreview } from '@hsiabo/game-core';

interface ActionPreviewCardProps {
  preview: ActionPreview;
  confirmLabel?: string;
  onConfirm: () => void;
  onCancel?: () => void;
  onReschedule?: () => void;
}

export function ActionPreviewCard({
  preview,
  confirmLabel = '確認執行',
  onConfirm,
  onCancel,
  onReschedule
}: ActionPreviewCardProps) {
  const totalMin = preview.travelMinutes + preview.durationMinutes;
  const finishDay = getDayIndex(preview.finishMinute);
  const finishTime = formatTimeHHMM(getMinuteOfDay(preview.finishMinute));

  return (
    <div className="card" style={{ borderColor: 'var(--border-sakura)', marginTop: 10 }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8 }}>
        <strong>{preview.label} · 行動預覽</strong>
        <span className="badge">總耗時 {totalMin} 分</span>
      </div>
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(130px, 1fr))', gap: 8, fontSize: 12 }}>
        <div>移動耗時：{preview.travelMinutes} 分</div>
        <div>活動耗時：{preview.durationMinutes} 分</div>
        <div>預計完成：Day {finishDay} {finishTime}</div>
        <div>體力變化：{preview.energyDelta >= 0 ? `+${preview.energyDelta}` : preview.energyDelta}</div>
        <div>現金花費：NT${preview.cashCostTwd}</div>
        <div>副卡扣款：NT${preview.cardCostTwd}</div>
      </div>

      {preview.warnings.length > 0 && (
        <div style={{ marginTop: 8, display: 'flex', flexDirection: 'column', gap: 4 }}>
          {preview.warnings.map((w, i) => (
            <div key={i} className="badge badge-warn" style={{ borderRadius: 8, padding: '4px 8px' }}>
              ⚠ {w}
            </div>
          ))}
        </div>
      )}

      {preview.blockedReason && (
        <div style={{ marginTop: 8, color: '#ffb5b5', fontSize: 12, fontWeight: 600 }}>
          無法執行：{preview.blockedReason}
        </div>
      )}

      <div style={{ display: 'flex', gap: 8, marginTop: 12, flexWrap: 'wrap' }}>
        <button
          type="button"
          className="btn btn-primary btn-sm"
          disabled={!preview.canExecute}
          onClick={onConfirm}
        >
          {confirmLabel}
        </button>
        {preview.conflicts.length > 0 && onReschedule && (
          <button type="button" className="btn btn-sky btn-sm" onClick={onReschedule}>
            改期避開衝突
          </button>
        )}
        {onCancel && (
          <button type="button" className="btn btn-sm" onClick={onCancel}>
            取消
          </button>
        )}
      </div>
    </div>
  );
}
