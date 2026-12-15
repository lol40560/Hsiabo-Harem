import { getDayIndex } from '@hsiabo/game-core';
import { Monitor, ShoppingBag, Sparkles, Star } from 'lucide-react';
import { useGameStore } from '../../store/useGameStore';

export function HsrPcModal() {
  const gameState = useGameStore((s) => s.gameState);
  const playHsrDaily = useGameStore((s) => s.playHsrDaily);
  const playHsr648 = useGameStore((s) => s.playHsr648);

  if (!gameState) return null;
  const day = getDayIndex(gameState.virtualMinute);
  const dailyDone = gameState.player.hsrDailyDoneDay === day;

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }} data-testid="hsr-pc-modal">
      {/* Fictional In-World PC Desktop Window */}
      <div className="mg-pc-window">
        <div className="mg-pc-titlebar">
          <div className="mg-pc-dots" aria-hidden="true">
            <span style={{ background: '#e58b88' }} />
            <span style={{ background: '#e8c65b' }} />
            <span style={{ background: '#89cfa3' }} />
          </div>
          <span className="mg-pc-win-title">AstralJourney_Launcher.exe</span>
          <span className="badge badge-preview">虛構單機介面</span>
        </div>
        <div style={{ padding: 18 }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 8 }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
              <Monitor size={20} color="#9DBCD8" />
              <h3 style={{ margin: 0, fontSize: 18 }}>星旅 Astral Journey</h3>
            </div>
            <span className="badge">無真實儲值</span>
          </div>

        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 10, marginTop: 16 }}>
          <div className="surface-glass" style={{ textAlign: 'center' }}>
            <div style={{ fontSize: 11, color: 'var(--text-light-muted)' }}>虛擬星瓊</div>
            <strong style={{ fontSize: 22, color: '#ffe5bc', display: 'inline-flex', alignItems: 'center', gap: 4 }}>
              <Sparkles size={16} /> {gameState.player.stellarJade}
            </strong>
          </div>
          <div className="surface-glass" style={{ textAlign: 'center' }}>
            <div style={{ fontSize: 11, color: 'var(--text-light-muted)' }}>圖鑑收藏</div>
            <strong style={{ fontSize: 22, display: 'inline-flex', alignItems: 'center', gap: 4 }}>
              <Star size={16} color="#E5A9BD" /> {gameState.player.hsrCollectionCount}
            </strong>
          </div>
          <div className="surface-glass" style={{ textAlign: 'center' }}>
            <div style={{ fontSize: 11, color: 'var(--text-light-muted)' }}>648 紀錄</div>
            <strong style={{ fontSize: 22 }}>{gameState.player.fictional648Count} 次</strong>
          </div>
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
          {dailyDone ? '今日日常任務已完成 (+60)' : '遊玩每日委託 (60m · +60 虛擬星瓊)'}
        </button>
        <button type="button" className="btn btn-sky" data-testid="hsr-648-btn" onClick={playHsr648}>
          <ShoppingBag size={14} /> 模擬 648 禮包 (NT$648 遊戲幣 · +6480 星瓊)
        </button>
      </div>

      <p style={{ margin: 0, fontSize: 12, color: 'var(--text-light-muted)' }}>
        本介面僅模擬角色於房間電腦遊玩虛構遊戲之星瓊累積與零用金記帳效果，無任何真實金流或抽卡機制。
      </p>
    </div>
  );
}
