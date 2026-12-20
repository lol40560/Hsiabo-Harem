import { getDayIndex } from '@hsiabo/game-core';
import { CheckCircle2, Play, ShoppingBag, Sparkles, Star } from 'lucide-react';
import { useGameStore } from '../../store/useGameStore';

export function HsrPcModal() {
  const gameState = useGameStore((s) => s.gameState);
  const playHsrDaily = useGameStore((s) => s.playHsrDaily);
  const playHsr648 = useGameStore((s) => s.playHsr648);

  if (!gameState) return null;
  const day = getDayIndex(gameState.virtualMinute);
  const dailyDone = gameState.player.hsrDailyDoneDay === day;

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }} data-testid="hsr-pc-modal">
      {/* Sleek Cosmic Game Launcher Hero Card */}
      <div
        style={{
          position: 'relative',
          overflow: 'hidden',
          borderRadius: 24,
          padding: '22px 24px 20px',
          background:
            'radial-gradient(circle at 82% 18%, rgba(244, 178, 214, 0.34), transparent 42%), radial-gradient(circle at 18% 85%, rgba(128, 172, 240, 0.32), transparent 48%), linear-gradient(135deg, #211d3a 0%, #312654 54%, #4c2d52 100%)',
          color: '#ffffff',
          boxShadow: '0 16px 38px rgba(24, 16, 46, 0.28)',
          border: '1px solid rgba(255, 255, 255, 0.24)'
        }}
      >
        <div
          aria-hidden="true"
          style={{
            position: 'absolute',
            top: -36,
            right: -28,
            width: 140,
            height: 140,
            borderRadius: '50%',
            background: 'radial-gradient(circle, rgba(255, 232, 245, 0.22) 0%, transparent 70%)',
            pointerEvents: 'none'
          }}
        />

        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: 12, flexWrap: 'wrap' }}>
          <div>
            <div style={{ fontSize: 11, fontWeight: 700, letterSpacing: '0.14em', opacity: 0.72, textTransform: 'uppercase' }}>
              Astral Journey · Launcher
            </div>
            <h3 style={{ margin: '4px 0 0', fontSize: 22, fontWeight: 800, letterSpacing: '0.03em' }}>
              崩鐵
            </h3>
          </div>
          <span
            style={{
              padding: '5px 12px',
              borderRadius: 999,
              fontSize: 11,
              fontWeight: 700,
              background: 'rgba(255, 255, 255, 0.14)',
              border: '1px solid rgba(255, 255, 255, 0.26)',
              color: 'rgba(255, 248, 252, 0.92)'
            }}
          >
            純虛擬模擬 · 無真實儲值
          </span>
        </div>

        <div
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(3, minmax(0, 1fr))',
            gap: 10,
            marginTop: 18
          }}
        >
          <div
            style={{
              padding: '12px 14px',
              borderRadius: 18,
              background: 'rgba(255, 255, 255, 0.1)',
              backdropFilter: 'blur(8px)',
              border: '1px solid rgba(255, 255, 255, 0.16)'
            }}
          >
            <div style={{ fontSize: 11, opacity: 0.76, marginBottom: 4 }}>虛擬星瓊</div>
            <div style={{ fontSize: 20, fontWeight: 800, color: '#ffe6b8', display: 'inline-flex', alignItems: 'center', gap: 5 }}>
              <Sparkles size={15} /> {gameState.player.stellarJade.toLocaleString('zh-TW')}
            </div>
          </div>

          <div
            style={{
              padding: '12px 14px',
              borderRadius: 18,
              background: 'rgba(255, 255, 255, 0.1)',
              backdropFilter: 'blur(8px)',
              border: '1px solid rgba(255, 255, 255, 0.16)'
            }}
          >
            <div style={{ fontSize: 11, opacity: 0.76, marginBottom: 4 }}>圖鑑收藏</div>
            <div style={{ fontSize: 20, fontWeight: 800, color: '#ffd1e3', display: 'inline-flex', alignItems: 'center', gap: 5 }}>
              <Star size={15} /> {gameState.player.hsrCollectionCount}
            </div>
          </div>

          <div
            style={{
              padding: '12px 14px',
              borderRadius: 18,
              background: 'rgba(255, 255, 255, 0.1)',
              backdropFilter: 'blur(8px)',
              border: '1px solid rgba(255, 255, 255, 0.16)'
            }}
          >
            <div style={{ fontSize: 11, opacity: 0.76, marginBottom: 4 }}>648 紀錄</div>
            <div style={{ fontSize: 20, fontWeight: 800, color: '#d7e8ff' }}>
              {gameState.player.fictional648Count} 次
            </div>
          </div>
        </div>
      </div>

      {/* Rounded Action Cards */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: 10 }}>
        <button
          type="button"
          className="btn btn-primary"
          disabled={dailyDone}
          data-testid="hsr-daily-btn"
          onClick={playHsrDaily}
          style={{
            minHeight: 54,
            borderRadius: 999,
            padding: '10px 20px',
            justifyContent: 'center',
            gap: 8,
            fontSize: 13.5,
            fontWeight: 800
          }}
        >
          {dailyDone ? (
            <>
              <CheckCircle2 size={16} /> 今日每日委託已完成
            </>
          ) : (
            <>
              <Play size={15} /> 執行每日委託 · 60m（+60 星瓊）
            </>
          )}
        </button>

        <button
          type="button"
          className="btn btn-sky"
          data-testid="hsr-648-btn"
          onClick={playHsr648}
          style={{
            minHeight: 54,
            borderRadius: 999,
            padding: '10px 20px',
            justifyContent: 'center',
            gap: 8,
            fontSize: 13.5,
            fontWeight: 800
          }}
        >
          <ShoppingBag size={15} /> 模擬 648 禮包（NT$648 遊戲幣）
        </button>
      </div>

      <p style={{ margin: 0, fontSize: 12, lineHeight: 1.55, opacity: 0.74, textAlign: 'center' }}>
        僅模擬 Hsiabo 在房間電腦遊玩《崩鐵》的日常與零用金記帳，不包含任何真實金流或抽卡機制。
      </p>
    </div>
  );
}
