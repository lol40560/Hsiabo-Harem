import { GAMEPLAY_CONFIG } from '@hsiabo/content';
import { formatTimeHHMM, getDayIndex, getMinuteOfDay } from '@hsiabo/game-core';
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
      {/* Wallet Cash Pouch + Student Simulated Card */}
      <div className="wallet-cards-grid">
        <div className="wallet-cash-card">
          <div className="wallet-card-head">
            <span>學生零用金錢包</span>
            <Wallet size={16} color="#E5A9BD" />
          </div>
          <div className="wallet-balance num-tabular">NT${gameState.player.cashTwd}</div>
          <div className="wallet-card-foot num-tabular">
            <Calendar size={12} /> 下次零用錢發放：Day {gameState.player.nextAllowanceDay}（約{' '}
            {Math.max(0, gameState.player.nextAllowanceDay - day)} 天後）
          </div>
        </div>

        <div className="wallet-sim-card">
          <div className="wallet-card-head">
            <span>家長模擬副卡月限額</span>
            <CreditCard size={16} color="#9DBCD8" />
          </div>
          <div className="wallet-balance-sub num-tabular">
            NT${gameState.player.cardSpentThisMonthTwd}{' '}
            <span style={{ fontSize: 13, fontWeight: 500, opacity: 0.78 }}>/ {cap}</span>
          </div>
          <div className="wallet-card-meter">
            <div
              className="wallet-card-meter-fill"
              style={{
                width: `${pct}%`,
                background: pct >= 80 ? '#E8C65B' : '#9DBCD8'
              }}
            />
          </div>
          <div style={{ fontSize: 11, opacity: 0.84, marginTop: 6 }}>
            {gameState.player.cardRestricted
              ? '本月副卡已達上限（次月自動重置）'
              : pct >= 80
              ? '接近本月 80% 警戒線'
              : '僅供校內與日常記帳模擬（無真實扣款）'}
          </div>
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
        <button
          type="button"
          className="btn btn-sky btn-sm"
          onClick={() =>
            gameState.currentMapId === 'bedroom'
              ? openModal('computer', { computerApp: 'hsr' })
              : openModal('hsr')
          }
        >
          <Monitor size={13} /> 星旅桌面遊戲（星瓊 {gameState.player.stellarJade}）
        </button>
      </div>

      {/* Ruled Passbook Ledger */}
      <div className="surface-notebook wallet-passbook">
        <div className="wallet-passbook-head">
          <strong style={{ fontSize: 14, fontFamily: 'var(--font-display)' }}>零用金存摺明細</strong>
          <span className="num-tabular" style={{ fontSize: 11, color: 'var(--text-dark-muted)' }}>
            近 {gameState.player.walletHistory.length} 筆紀錄
          </span>
        </div>
        <div className="wallet-ledger-list">
          {gameState.player.walletHistory.map((tx) => {
            const txDay = getDayIndex(tx.virtualMinute);
            const txTime = formatTimeHHMM(getMinuteOfDay(tx.virtualMinute));
            return (
              <div key={tx.id} className="wallet-ledger-row">
                <div>
                  <div style={{ fontWeight: 600 }}>{tx.label}</div>
                  <div className="num-tabular" style={{ fontSize: 10.5, color: 'var(--text-dark-muted)' }}>
                    Day {txDay} {txTime}
                  </div>
                </div>
                <strong
                  className="num-tabular"
                  style={{ color: tx.amountTwd >= 0 ? '#2b7a4b' : '#b8423f' }}
                >
                  {tx.amountTwd >= 0 ? `+NT$${tx.amountTwd}` : `-NT$${Math.abs(tx.amountTwd)}`}
                </strong>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
