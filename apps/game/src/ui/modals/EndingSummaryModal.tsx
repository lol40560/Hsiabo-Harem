import { useState } from 'react';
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
  const saveReplayableBookmark = useGameStore((s) => s.saveReplayableBookmark);
  const continueAfterEnding = useGameStore((s) => s.continueAfterEnding);

  const [bookmarkNote, setBookmarkNote] = useState<string | null>(null);
  const [savingBookmark, setSavingBookmark] = useState(false);

  if (!saved) return null;
  const title = SCENES_BY_ID[saved.sceneId]?.title ?? '結局';

  const handleSaveReplayable = async () => {
    if (savingBookmark) return;
    setSavingBookmark(true);
    try {
      const res = await saveReplayableBookmark(
        undefined,
        `結局書籤 · ${title.slice(0, 18)} (D${saved.dayIndex})`
      );
      setBookmarkNote(res.message);
    } finally {
      setSavingBookmark(false);
    }
  };

  return (
    <div className="ending-summary" data-testid="ending-summary">
      <h2>{title}</h2>
      <p>已儲存至槽位 {saved.slotId.replace('slot_', '')} · 第 {saved.dayIndex} 天</p>
      <p style={{ fontSize: 12.5, opacity: 0.8 }}>
        想保留這個時間點以接續未來更新的結局後劇情，或從先前的手動存檔重新開始嗎？
      </p>
      {bookmarkNote && (
        <p style={{ fontSize: 12.5, fontWeight: 700, color: '#74354f' }} data-testid="ending-bookmark-status">
          {bookmarkNote}
        </p>
      )}
      <div className="ending-summary-actions">
        <button
          type="button"
          data-testid="ending-save-replayable-btn"
          disabled={savingBookmark}
          onClick={() => void handleSaveReplayable()}
        >
          {savingBookmark ? '正在建立可重播存檔…' : '建立可重播手動存檔（鎖定防覆寫，供未來續玩）'}
        </button>
        <button
          type="button"
          data-testid="ending-load-manual-save-btn"
          onClick={() => openModal('menu')}
        >
          讀取手動存檔 / 從指定存檔時間點重玩
        </button>
        <button
          type="button"
          data-testid="ending-continue-world-btn"
          onClick={() => void continueAfterEnding()}
        >
          留在目前時間點繼續探索（解除結局鎖定）
        </button>
        <button type="button" onClick={() => openModal('menu', { menuView: 'gallery' })}>
          查看圖鑑
        </button>
        <button
          type="button"
          disabled={!canStartNgPlus(account)}
          onClick={() => openModal('menu', { menuView: 'ng_plus' })}
        >
          開始 New Game+
        </button>
        <button
          type="button"
          onClick={() => {
            closeModal();
            setPlayScreen('menu');
          }}
        >
          返回標題
        </button>
      </div>
    </div>
  );
}
