import { formatTimeHHMM, getDayIndex, getMinuteOfDay, type ActionPreview } from '@hsiabo/game-core';
import './action-preview.css';

interface ActionPreviewCardProps {
  preview: ActionPreview;
  confirmLabel?: string;
  onConfirm: () => void;
  onCancel?: () => void;
}

export function ActionPreviewCard({
  preview,
  confirmLabel = '確認執行',
  onConfirm,
  onCancel
}: ActionPreviewCardProps) {
  const totalMin = preview.travelMinutes + preview.durationMinutes;
  const finishDay = getDayIndex(preview.finishMinute);
  const finishTime = formatTimeHHMM(getMinuteOfDay(preview.finishMinute));

  return (
    <section className="action-preview" aria-label={`${preview.label}預覽`}>
      <h4>{preview.label}</h4>
      <dl>
        <div><dt>耗時</dt><dd>{totalMin} 分鐘{preview.travelMinutes > 0 && `（含移動 ${preview.travelMinutes} 分鐘）`}</dd></div>
        <div><dt>完成時間</dt><dd>第 {finishDay} 天 {finishTime}</dd></div>
        {preview.energyDelta !== 0 && (
          <div><dt>體力</dt><dd>{preview.energyDelta > 0 ? '+' : ''}{preview.energyDelta}</dd></div>
        )}
        {preview.cashCostTwd > 0 && <div><dt>現金</dt><dd>NT$ {preview.cashCostTwd.toLocaleString('zh-TW')}</dd></div>}
        {preview.cardCostTwd > 0 && <div><dt>副卡</dt><dd>NT$ {preview.cardCostTwd.toLocaleString('zh-TW')}</dd></div>}
      </dl>
      {preview.warnings.length > 0 && (
        <ul className="action-preview-notes">
          {preview.warnings.map((warning) => <li key={warning}>{warning}</li>)}
        </ul>
      )}
      {preview.blockedReason && <p className="action-preview-blocked">{preview.blockedReason}</p>}
      <div className="action-preview-actions">
        <button type="button" disabled={!preview.canExecute} onClick={onConfirm}>{confirmLabel}</button>
        {onCancel && <button type="button" onClick={onCancel}>取消</button>}
      </div>
    </section>
  );
}
