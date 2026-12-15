import { useGameStore } from '../store/useGameStore';
import { WorldCanvasHost } from '../world/WorldCanvasHost';
import { GameHud } from './GameHud';
import { ModalHost } from './ModalHost';
import { RightToolbar } from './RightToolbar';
import { VNOverlay } from './vn/VNOverlay';

export function GameShell() {
  const gameState = useGameStore((s) => s.gameState);
  const openModal = useGameStore((s) => s.openModal);

  return (
    <div className="game-viewport-root" data-testid="game-shell">
      {/* Persistent Phaser World Canvas: never unmounted on modal switches */}
      <WorldCanvasHost />

      {!gameState && (
        <div
          style={{
            position: 'absolute',
            inset: 0,
            zIndex: 30,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            pointerEvents: 'none'
          }}
        >
          <button
            type="button"
            className="btn btn-primary"
            style={{ pointerEvents: 'auto' }}
            onClick={() => openModal('menu')}
          >
            開啟時間線或建立存檔
          </button>
        </div>
      )}

      <GameHud />
      <RightToolbar />
      <ModalHost />
      <VNOverlay />
    </div>
  );
}
