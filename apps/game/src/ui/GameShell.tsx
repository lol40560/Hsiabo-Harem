import { useEffect, useState } from 'react';
import { SCENES_BY_ID } from '@hsiabo/content';
import { useGameStore } from '../store/useGameStore';
import { WorldCanvasHost } from '../world/WorldCanvasHost';
import { GameHud } from './GameHud';
import { useViewportProfile } from './hooks/useViewportProfile';
import { ModalHost } from './ModalHost';
import { RightToolbar } from './RightToolbar';
import { VNOverlay } from './vn/VNOverlay';

export function GameShell() {
  const gameState = useGameStore((s) => s.gameState);
  const playScreen = useGameStore((s) => s.playScreen);
  const activeModal = useGameStore((s) => s.activeModal);
  const openModal = useGameStore((s) => s.openModal);
  const toggleModal = useGameStore((s) => s.toggleModal);
  const collapsed = useGameStore((s) => s.rightRailCollapsed);
  const vnProtoMode = useGameStore((s) => s.vnProtoMode);
  const viewport = useViewportProfile();

  const activeSceneObj = gameState?.activeScene ? SCENES_BY_ID[gameState.activeScene.sceneId] : null;
  const isImmersiveVnProto = Boolean(
    vnProtoMode !== 'classic' && gameState?.activeScene && activeSceneObj?.mode !== 'phone'
  );

  // Defer heavy Phaser mount during the opening fullscreen VN so the first frame paints immediately;
  // once mounted, WorldCanvasHost never unmounts across modals or subsequent VN scenes.
  const [worldReady, setWorldReady] = useState(() => !gameState?.activeScene);
  useEffect(() => {
    if (gameState && !gameState.activeScene && !worldReady) {
      setWorldReady(true);
    }
  }, [gameState, worldReady]);

  // Global world-exploration hotkeys (M/P/J/I/C/B + Esc for System Menu)
  useEffect(() => {
    if (playScreen !== 'world' || !gameState || gameState.activeScene || activeModal !== 'none') return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.ctrlKey || e.metaKey || e.altKey) return;
      const tag = (document.activeElement as HTMLElement | null)?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;
      const map: Record<string, 'map' | 'phone' | 'computer' | 'character_select' | 'social' | 'items' | 'calendar' | 'wallet' | 'menu'> = {
        KeyM: 'map',
        KeyP: 'phone',
        KeyL: 'computer',
        KeyT: 'character_select',
        KeyJ: 'social',
        KeyI: 'items',
        KeyC: 'calendar',
        KeyB: 'wallet',
        Escape: 'menu'
      };
      const target = map[e.code];
      if (target) {
        e.preventDefault();
        toggleModal(target);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [playScreen, gameState, activeModal, toggleModal]);

  const shellModeClass = viewport.isMobilePortrait
    ? 'shell-mobile-portrait'
    : viewport.isMobileLandscape
    ? 'shell-mobile-landscape'
    : 'shell-desktop';

  return (
    <div
      className={`game-viewport-root ${shellModeClass} ${collapsed ? 'rail-is-collapsed' : ''}`}
      data-testid="game-shell"
      data-vn-proto-active={isImmersiveVnProto ? 'true' : undefined}
      data-viewport-mode={
        viewport.isMobilePortrait
          ? 'mobile-portrait'
          : viewport.isMobileLandscape
          ? 'mobile-landscape'
          : 'desktop'
      }
    >
      {/* Persistent Phaser World Canvas: mounted once ready and never unmounted across modals or resizes */}
      {worldReady && <WorldCanvasHost />}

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

      {!isImmersiveVnProto && <GameHud />}
      {!isImmersiveVnProto && <RightToolbar />}
      <ModalHost />
      <VNOverlay />
    </div>
  );
}
