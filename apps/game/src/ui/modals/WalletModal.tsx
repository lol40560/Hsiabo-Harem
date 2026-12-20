import { useState } from 'react';
import { GAMEPLAY_CONFIG } from '@hsiabo/content';
import { formatTimeHHMM, getDayIndex, getMinuteOfDay, previewAction } from '@hsiabo/game-core';
import { useGameStore } from '../../store/useGameStore';
import { ActionPreviewCard } from '../components/ActionPreviewCard';
import './wallet-passbook.css';

const MEAL_COST = 120;
const twd = (amount: number) => `NT$ ${amount.toLocaleString('zh-TW')}`;

export function WalletModal({ inPhone = false }: { inPhone?: boolean }) {
  const gameState = useGameStore((s) => s.gameState);
  const eatMeal = useGameStore((s) => s.eatMeal);
  const restNap = useGameStore((s) => s.restNap);
  const openModal = useGameStore((s) => s.openModal);
  const [mealOpen, setMealOpen] = useState(false);
  const [receipt, setReceipt] = useState('');
  if (!gameState) return null;

  const player = gameState.player;
  const cap = GAMEPLAY_CONFIG.player.monthlyCardBudgetTwd;
  const availableCard = player.cardRestricted ? 0 : Math.max(0, cap - player.cardSpentThisMonthTwd);
  const meal = GAMEPLAY_CONFIG.actions.meal;
  const preview = mealOpen ? previewAction(gameState, {
    actionType: 'meal',
    label: '買餐',
    durationMinutes: meal.minutes,
    energyDelta: Math.max(0, Math.min(GAMEPLAY_CONFIG.player.energyMax - player.energy, -meal.energyCost)),
    cashCostTwd: MEAL_COST,
    ignoreEnergyBlock: true
  }) : null;

  const confirmMeal = () => {
    const priorIds = new Set(player.walletHistory.map((entry) => entry.id));
    eatMeal(MEAL_COST, { receiptInPanel: true });
    const after = useGameStore.getState().gameState?.player;
    const charged = after?.walletHistory.find((entry) => !priorIds.has(entry.id) && entry.amountTwd === -MEAL_COST);
    if (!after || !charged) return;
    const cardPaid = charged.method === 'card';
    const remaining = cardPaid
      ? after.cardRestricted ? 0 : Math.max(0, cap - after.cardSpentThisMonthTwd)
      : after.cashTwd;
    setReceipt(`${cardPaid ? '副卡' : '現金'}扣款 ${twd(MEAL_COST)} · 餘額 ${twd(remaining)}`);
    setMealOpen(false);
  };

  return (
    <section className="allowance-passbook" data-testid={inPhone ? 'phone-wallet-passbook' : 'wallet-modal'}>
      <div className="allowance-balance">
        <span>現金餘額</span>
        <strong data-testid="wallet-cash-balance">{twd(player.cashTwd)}</strong>
      </div>
      <dl className="allowance-details">
        <div>
          <dt>本月副卡可用</dt>
          <dd>{twd(availableCard)}</dd>
        </div>
        <div>
          <dt>副卡已用／月限額</dt>
          <dd>{twd(player.cardSpentThisMonthTwd)}／{twd(cap)}</dd>
        </div>
        <div>
          <dt>下次零用錢</dt>
          <dd>第 {player.nextAllowanceDay} 天</dd>
        </div>
      </dl>
      {player.cardRestricted && <p className="allowance-note">副卡本月已停用，次月重置。</p>}

      {!inPhone && (
        <div className="allowance-actions">
          <button type="button" className="allowance-meal" onClick={() => {
            setReceipt('');
            setMealOpen(true);
          }}>買餐　{twd(MEAL_COST)}</button>
          <button type="button" onClick={restNap}>小憩　30 分鐘</button>
          <button type="button" onClick={() =>
            gameState.currentMapId === 'bedroom'
              ? openModal('computer', { computerApp: 'hsr' })
              : openModal('hsr')
          }>崩鐵 · 星瓊 {player.stellarJade.toLocaleString('zh-TW')}</button>
        </div>
      )}
      {preview && <ActionPreviewCard preview={preview} confirmLabel="確認用餐" onConfirm={confirmMeal}
        onCancel={() => setMealOpen(false)} />}
      {receipt && <p role="status" className="allowance-receipt">{receipt}</p>}

      <h3>收支明細</h3>
      {player.walletHistory.length === 0 ? <p className="allowance-note">尚無收支紀錄。</p> : (
        <ul className="allowance-ledger">
          {player.walletHistory.map((tx) => (
            <li key={tx.id}>
              <div>
                <strong>{tx.label}</strong>
                <small>第 {getDayIndex(tx.virtualMinute)} 天 {formatTimeHHMM(getMinuteOfDay(tx.virtualMinute))}
                  {' · '}{tx.method === 'card' ? '副卡' : '現金'}</small>
              </div>
              <span>{tx.amountTwd >= 0 ? '+' : '−'}{twd(Math.abs(tx.amountTwd))}</span>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
