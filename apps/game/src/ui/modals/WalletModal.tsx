import { GAMEPLAY_CONFIG } from '@hsiabo/content';
import { getDayIndex } from '@hsiabo/game-core';
import { useGameStore } from '../../store/useGameStore';

export function WalletModal() {
  const gameState = useGameStore((s) => s.gameState);
  const eatMeal = useGameStore((s) => s.eatMeal);
  const restNap = useGameStore((s) => s.restNap);
  const openModal = useGameStore((s) => s.openModal);

  if (!gameState) return null;
  const day = getDayIndex(gameState.virtualMinute);
  const cap = GAMEPLAY_CONFIG.player.monthlyCardBudgetTwd;
  const pct = Math.min(100, Math.round((gameState.player.cardSpentThisMonthTwd / cap) * 100));

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }} data-testid="wallet-modal">
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))', gap: 10 }}>
        <div className="card">
          <div style={{ fontSize: 12, color: '#cfc8de' }}>手邊現金 (Cash)</div>
          <strong style={{ fontSize: 22 }}>NT${gameState.player.cashTwd}</strong>
        </div>
        <div className="card">
          <div style={{ fontSize: 12, color: '#cfc8de' }}>家長模擬副卡月額度</div>
          <strong style={{ fontSize: 22 }}>
            NT${gameState.player.cardSpentThisMonthTwd} / {cap}
          </strong>
          <div style={{ height: 6, background: 'rgba(255,255,255,0.1)', borderRadius: 4, marginTop: 6 }}>
            <div
              style={{
                width: `${pct}%`,
                height: '100%',
                borderRadius: 4,
                background: pct >= 80 ? '#f0b45a' : 'var(--accent-sky)'
              }}
            />
          </div>
          {gameState.player.cardRestricted && (
            <span className="badge badge-warn" style={{ marginTop: 6 }}>本月副卡已受限（下月自動重置）</span>
          )}
        </div>
        <div className="card">
          <div style={{ fontSize: 12, color: '#cfc8de' }}>下次零用錢預定</div>
          <strong style={{ fontSize: 18 }}>Day {gameState.player.nextAllowanceDay}</strong>
          <div style={{ fontSize: 11, color: '#cfc8de' }}>（約 {Math.max(0, gameState.player.nextAllowanceDay - day)} 天後）</div>
        </div>
      </div>

      <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
        <button type="button" className="btn btn-sm" onClick={() => eatMeal(120)}>
          買餐補充體力 (NT$120 · +15 ⚡)
        </button>
        <button type="button" className="btn btn-sm" onClick={restNap}>
          免費休息 30m (+15 ⚡)
        </button>
        <button type="button" className="btn btn-sky btn-sm" onClick={() => openModal('hsr')}>
          開啟星旅虛構資源介面 (星瓊 {gameState.player.stellarJade})
        </button>
      </div>

      <div className="card">
        <strong>交易明細紀錄</strong>
        <div style={{ display: 'flex', flexDirection: 'column', gap: 4, marginTop: 8, maxHeight: 240, overflowY: 'auto' }}>
          {gameState.player.walletHistory.map((tx) => (
            <div key={tx.id} style={{ display: 'flex', justifyContent: 'space-between', fontSize: 12, padding: '4px 0', borderBottom: '1px solid rgba(255,255,255,0.06)' }}>
              <span>{tx.label} [{tx.method}]</span>
              <strong style={{ color: tx.amountTwd >= 0 ? '#bfffcf' : '#ffd7d5' }}>
                {tx.amountTwd >= 0 ? `+NT$${tx.amountTwd}` : `-NT$${Math.abs(tx.amountTwd)}`}
              </strong>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
