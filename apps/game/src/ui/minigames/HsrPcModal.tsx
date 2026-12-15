import { getDayIndex } from '@hsiabo/game-core';
import { useGameStore } from '../../store/useGameStore';

export function HsrPcModal() {
  const gameState = useGameStore((s) => s.gameState);
  const playHsrDaily = useGameStore((s) => s.playHsrDaily);
  const playHsr648 = useGameStore((s) => s.playHsr648);

  if (!gameState) return null;
  const day = getDayIndex(gameState.virtualMinute);
  const dailyDone = gameState.player.hsrDailyDoneDay === day;

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }} data-testid="hsr-pc-modal">
      <div className="card" style={{ background: 'linear-gradient(135deg, rgba(157,188,216,0.2), rgba(181,163,209,0.2))' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <h3 style={{ margin: 0 }}>✨ 星旅 Astral Journey（虛構桌面遊戲）</h3>
          <span className="badge badge-preview">虛構遊戲資源 · 無真實儲值</span>
        </div>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 8, marginTop: 12 }}>
          <div className="card" style={{ textAlign: 'center' }}>
            <div style={{ fontSize: 11, color: '#cfc8de' }}>虛擬星瓊</div>
            <strong style={{ fontSize: 20, color: '#ffe5bc' }}>{gameState.player.stellarJade}</strong>
          </div>
          <div className="card" style={{ textAlign: 'center' }}>
            <div style={{ fontSize: 11, color: '#cfc8de' }}>圖鑑收藏</div>
            <strong style={{ fontSize: 20 }}>{gameState.player.hsrCollectionCount}</strong>
          </div>
          <div className="card" style={{ textAlign: 'center' }}>
            <div style={{ fontSize: 11, color: '#cfc8de' }}>648 模擬紀錄</div>
            <strong style={{ fontSize: 20 }}>{gameState.player.fictional648Count} 次</strong>
          </div>
        </div>
      </div>

      <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
        <button
          type="button"
          className="btn btn-primary"
          disabled={dailyDone}
          data-testid="hsr-daily-btn"
          onClick={playHsrDaily}
        >
          {dailyDone ? '今日每日任務已完成 (+60)' : '執行每日任務 (60分鐘 · +60 虛擬星瓊)'}
        </button>
        <button
          type="button"
          className="btn btn-sky"
          data-testid="hsr-648-btn"
          onClick={playHsr648}
        >
          模擬單機 648 禮包 (NT$648 遊戲幣 · +6480 星瓊)
        </button>
      </div>
      <div style={{ fontSize: 12, color: '#cfc8de' }}>
        說明：所有星瓊與 648 禮包皆為單機虛構遊戲資源演示，僅扣除角色現金或模擬副卡月限額（NT$5,000），不涉及任何真實金流或抽卡機制。
      </div>
    </div>
  );
}
