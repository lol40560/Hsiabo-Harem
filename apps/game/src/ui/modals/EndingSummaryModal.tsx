import { canStartNgPlus } from '@hsiabo/game-core';
import { SCENES_BY_ID } from '@hsiabo/content';
import { useGameStore } from '../../store/useGameStore';
import './ending-summary.css';

export function EndingSummaryModal() {
  const saved = useGameStore((s) => s.savedEnding);
  const account = useGameStore((s) => s.accountMeta);
  const openModal = useGameStore((s) => s.openModal);
  const closeModal = useGameStore((s) => s.closeModal);
  const setPlayScreen = useGameStore((s) => s.setPlayScreen);

  if (!saved) return null;
  const title = SCENES_BY_ID[saved.sceneId]?.title ?? '結局';
  return (
    <div className="ending-summary" data-testid="ending-summary">
      <h2>{title}</h2>
      <p>已儲存至槽位 {saved.slotId.replace('slot_', '')} · 第 {saved.dayIndex} 天</p>
      <div className="ending-summary-actions">
        <button type="button" onClick={() => openModal('menu', { menuView: 'gallery' })}>
          查看圖鑑
        </button>
        <button type="button" disabled={!canStartNgPlus(account)}
          onClick={() => openModal('menu', { menuView: 'ng_plus' })}>
          開始 New Game+
        </button>
        <button type="button" onClick={() => {
          closeModal();
          setPlayScreen('menu');
        }}>
          返回標題
        </button>
      </div>
    </div>
  );
}
