import { useEffect } from 'react';
import { SCENES_BY_ID } from '@hsiabo/content';
import { useGameStore } from '../store/useGameStore';
import { CharacterIntroCard } from './components/CharacterIntroCard';
import { FeatureUnlockGuide } from './components/FeatureUnlockGuide';
import { SakuraConfirmDialog } from './components/sakura';
import { isFeatureUnlocked, type FeatureId } from './featureGates';
import { GameHud } from './GameHud';
import { useViewportProfile } from './hooks/useViewportProfile';
import { ModalHost } from './ModalHost';
import { PanoramicStage } from './PanoramicStage';
import { RightToolbar } from './RightToolbar';
import { VNOverlay } from './vn/VNOverlay';
import { DayOneTutorial } from './components/DayOneTutorial';

export function GameShell() {
  const gameState = useGameStore((s) => s.gameState);
  const playScreen = useGameStore((s) => s.playScreen);
  const activeModal = useGameStore((s) => s.activeModal);
  const confirmDialog = useGameStore((s) => s.confirmDialog);
  const closeConfirmDialog = useGameStore((s) => s.closeConfirmDialog);
  const openModal = useGameStore((s) => s.openModal);
  const toggleModal = useGameStore((s) => s.toggleModal);
  const notifyLockedFeature = useGameStore((s) => s.notifyLockedFeature);
  const triggerFirstUseGuideIfNeeded = useGameStore((s) => s.triggerFirstUseGuideIfNeeded);
  const accountMeta = useGameStore((s) => s.accountMeta);
  const developerMode = useGameStore((s) => s.developerMode);
  const collapsed = useGameStore((s) => s.rightRailCollapsed);
  const vnProtoMode = useGameStore((s) => s.vnProtoMode);
  const viewport = useViewportProfile();

  const activeSceneObj = gameState?.activeScene ? SCENES_BY_ID[gameState.activeScene.sceneId] : null;
  const isImmersiveVnProto = Boolean(
    vnProtoMode !== 'classic' && gameState?.activeScene && activeSceneObj?.mode !== 'phone'
  );



  // Global world-exploration hotkeys (M/P/J/I/C/B + Esc for System Menu)
  useEffect(() => {
    if (playScreen !== 'world' || !gameState || gameState.activeScene || activeModal !== 'none' || confirmDialog) return;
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
        const gateMap: Partial<Record<typeof target, FeatureId>> = {
          computer: 'computer',
          social: 'social',
          items: 'items',
          calendar: 'calendar',
          wallet: 'wallet'
        };
        const gateId = gateMap[target];
        if (gateId && !isFeatureUnlocked(gateId, gameState, accountMeta, developerMode)) {
          notifyLockedFeature(gateId);
          return;
        }
        toggleModal(target);
        if (gateId) triggerFirstUseGuideIfNeeded(gateId);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [playScreen, gameState, accountMeta, developerMode, activeModal, confirmDialog, toggleModal, notifyLockedFeature, triggerFirstUseGuideIfNeeded]);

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
      {/* Galgame-First Panoramic Scrollable + Clickable Props Stage */}
      {gameState && <PanoramicStage />}

      {!gameState && activeModal === 'none' && (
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

      {Boolean(gameState) && !isImmersiveVnProto && <GameHud />}
      {Boolean(gameState) && !isImmersiveVnProto && <RightToolbar />}
      <ModalHost />
      <div inert={Boolean(confirmDialog) || activeModal === 'menu'}>
        <VNOverlay />
      </div>
      <CharacterIntroCard />
      <FeatureUnlockGuide />
      <DayOneTutorial />
      {confirmDialog && (
        <SakuraConfirmDialog
          open
          title={confirmDialog.title}
          message={confirmDialog.message}
          confirmLabel={confirmDialog.confirmLabel}
          cancelLabel={confirmDialog.cancelLabel}
          tone={confirmDialog.tone}
          onCancel={closeConfirmDialog}
          onConfirm={() => {
            closeConfirmDialog();
            confirmDialog.onConfirm();
          }}
        />
      )}
    </div>
  );
}
