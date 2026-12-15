import { useGameStore } from '../store/useGameStore';
import { WorldCanvasHost } from '../world/WorldCanvasHost';
import { GameHud } from './GameHud';
import { useViewportProfile } from './hooks/useViewportProfile';
import { ModalHost } from './ModalHost';
import { RightToolbar } from './RightToolbar';
import { VNOverlay } from './vn/VNOverlay';

export function GameShell() {
  const gameState = useGameStore((s) => s.gameState);
  const openModal = useGameStore((s) => s.openModal);
  const collapsed = useGameStore((s) => s.rightRailCollapsed);
  const viewport = useViewportProfile();

  const shellModeClass = viewport.isMobilePortrait
    ? 'shell-mobile-portrait'
    : viewport.isMobileLandscape
    ? 'shell-mobile-landscape'
    : 'shell-desktop';

  return (
    <div
      className={`game-viewport-root ${shellModeClass} ${collapsed ? 'rail-is-collapsed' : ''}`}
      data-testid="game-shell"
      data-viewport-mode={
        viewport.isMobilePortrait
          ? 'mobile-portrait'
          : viewport.isMobileLandscape
          ? 'mobile-landscape'
          : 'desktop'
      }
    >
      {/* Persistent Phaser World Canvas: never unmounted on modal switches or viewport resizes */}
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
