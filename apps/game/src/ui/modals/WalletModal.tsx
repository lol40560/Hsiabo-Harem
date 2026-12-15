import { GAMEPLAY_CONFIG } from '@hsiabo/content';
import { getDayIndex } from '@hsiabo/game-core';
import { Calendar, Coffee, CreditCard, Monitor, Moon, Wallet } from 'lucide-react';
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
    <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }} data-testid="wallet-modal">
      {/* Wallet + Student Card Top Cards */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(210px, 1fr))', gap: 12 }}>
        <div
          style={{
            borderRadius: 16,
            padding: 16,
            background: 'linear-gradient(135deg, #3c3456 0%, #292638 100%)',
            border: '1px solid rgba(229, 169, 189, 0.4)'
          }}
        >
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', fontSize: 12, color: 'var(--text-light-muted)' }}>
            <span>手邊現金 Cash</span>
            <Wallet size={16} color="#E5A9BD" />
          </div>
          <div style={{ fontSize: 28, fontWeight: 800, marginTop: 8 }}>NT${gameState.player.cashTwd}</div>
          <div style={{ fontSize: 11, color: 'var(--accent-sky)', marginTop: 6, display: 'inline-flex', alignItems: 'center', gap: 4 }}>
            <Calendar size={12} /> 下次零用錢發放：Day {gameState.player.nextAllowanceDay}（約 {Math.max(0, gameState.player.nextAllowanceDay - day)} 天後）
          </div>
        </div>

        <div
          style={{
            borderRadius: 16,
            padding: 16,
            background: 'linear-gradient(135deg, #435772 0%, #2c3a4f 100%)',
            border: '1px solid rgba(157, 188, 216, 0.45)'
          }}
        >
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', fontSize: 12, color: '#dfeaf5' }}>
            <span>家長模擬副卡月限額</span>
            <CreditCard size={16} color="#9DBCD8" />
          </div>
          <div style={{ fontSize: 22, fontWeight: 800, marginTop: 8 }}>
            NT${gameState.player.cardSpentThisMonthTwd} <span style={{ fontSize: 13, fontWeight: 500 }}>/ {cap}</span>
          </div>
          <div style={{ height: 7, background: 'rgba(255,255,255,0.16)', borderRadius: 99, marginTop: 10 }}>
            <div
              style={{
                width: `${pct}%`,
                height: '100%',
                borderRadius: 99,
                background: pct >= 80 ? '#f0b860' : '#9DBCD8'
              }}
            />
          </div>
          {gameState.player.cardRestricted && (
            <span className="badge badge-warn" style={{ marginTop: 8 }}>本月副卡已受限（次月自動重置）</span>
          )}
        </div>
      </div>

      {/* Quick Actions */}
      <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
        <button type="button" className="btn btn-sm" onClick={() => eatMeal(120)}>
          <Coffee size={13} /> 外出買餐補體力 (NT$120 · +15 ⚡)
        </button>
        <button type="button" className="btn btn-sm" onClick={restNap}>
          <Moon size={13} /> 免費小憩 30 分 (+15 ⚡)
        </button>
        <button type="button" className="btn btn-sky btn-sm" onClick={() => openModal('hsr')}>
          <Monitor size={13} /> 星旅桌面遊戲（星瓊 {gameState.player.stellarJade}）
        </button>
      </div>

      {/* Passbook Ledger */}
      <div className="surface-paper">
        <strong style={{ fontSize: 14 }}>零用金存摺明細</strong>
        <div style={{ display: 'flex', flexDirection: 'column', gap: 6, marginTop: 10, maxHeight: 230, overflowY: 'auto' }}>
          {gameState.player.walletHistory.map((tx) => (
            <div
              key={tx.id}
              style={{
                display: 'flex',
                justifyContent: 'space-between',
                fontSize: 12.5,
                padding: '6px 0',
                borderBottom: '1px solid var(--border-ivory)'
              }}
            >
              <span>{tx.label}</span>
              <strong style={{ color: tx.amountTwd >= 0 ? '#2b7a4b' : '#b8423f' }}>
                {tx.amountTwd >= 0 ? `+NT$${tx.amountTwd}` : `-NT$${Math.abs(tx.amountTwd)}`}
              </strong>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
