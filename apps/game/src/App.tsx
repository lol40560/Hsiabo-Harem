import { useEffect } from 'react';
import { Award, Gift } from 'lucide-react';
import { soundEngine } from './audio/soundEngine';
import { useGameStore } from './store/useGameStore';
import { GameShell } from './ui/GameShell';
import { InviteAndMenu } from './ui/InviteAndMenu';
import { LandingPage } from './ui/LandingPage';
import { BrandSlot, BrandSpriteStripSlot } from './ui/components/BrandSlot';
import { AssetImage } from './ui/components/AssetImage';
import { resolvePresentationTheme } from './ui/theme/themeResolver';

export function App() {
  const initialized = useGameStore((s) => s.initialized);
  const initApp = useGameStore((s) => s.initApp);
  const route = useGameStore((s) => s.route);
  const playScreen = useGameStore((s) => s.playScreen);
  const gameState = useGameStore((s) => s.gameState);
  const activeModal = useGameStore((s) => s.activeModal);
  const reducedMotion = useGameStore((s) => s.accountMeta.settings.reducedMotion);
  const presentationThemeMode =
    useGameStore((s) => s.accountMeta.settings.presentationThemeMode) ?? 'follow_time';
  const toasts = useGameStore((s) => s.toasts);
  const resolveAsset = useGameStore((s) => s.resolveAsset);
  const dismissToast = useGameStore((s) => s.dismissToast);
  const navigateTo = useGameStore((s) => s.navigateTo);

  useEffect(() => {
    void initApp();
  }, [initApp]);

  useEffect(() => {
    const onPop = () => {
      navigateTo(window.location.pathname.includes('/play') ? 'play' : 'landing');
    };
    const onUserGesture = () => {
      soundEngine.unlock();
    };
    const onVisibility = () => {
      if (document.hidden) {
        soundEngine.pauseForVisibility();
      } else {
        soundEngine.resumeFromVisibility();
      }
    };
    window.addEventListener('popstate', onPop);
    window.addEventListener('pointerdown', onUserGesture, { passive: true });
    window.addEventListener('keydown', onUserGesture, { passive: true });
    document.addEventListener('visibilitychange', onVisibility);
    return () => {
      window.removeEventListener('popstate', onPop);
      window.removeEventListener('pointerdown', onUserGesture);
      window.removeEventListener('keydown', onUserGesture);
      document.removeEventListener('visibilitychange', onVisibility);
    };
  }, [navigateTo]);

  const theme = resolvePresentationTheme(
    gameState?.virtualMinute ?? 420,
    gameState?.inJapan ?? false,
    presentationThemeMode
  );

  // Reactive BGM sync across Title, World maps, Time-of-day, VN scenes, Endings, and Minigames
  useEffect(() => {
    const activeSceneId = gameState?.activeScene?.sceneId;
    const activeSceneCategory = activeSceneId
      ? activeSceneId.includes('.ending.') || activeSceneId.startsWith('life.') || activeSceneId.startsWith('secret.')
        ? 'endings'
        : 'dialogue'
      : null;
    const ctx = soundEngine.resolveBgmContext({
      route,
      playScreen,
      mapId: gameState?.currentMapId,
      timeTheme: theme.timeTheme,
      inJapan: gameState?.inJapan,
      activeSceneCategory,
      activeModal
    });
    soundEngine.transitionBgm(ctx);
  }, [
    route,
    playScreen,
    gameState?.currentMapId,
    gameState?.inJapan,
    gameState?.activeScene?.sceneId,
    activeModal,
    theme.timeTheme
  ]);

  const hasActiveOverlay = activeModal !== 'none' || Boolean(gameState?.activeScene);

  return (
    <div
      className={`sakura-app-root ${reducedMotion ? 'reduced-motion' : ''}`}
      data-time-theme={theme.timeTheme}
      data-color-mode={theme.colorMode}
      data-theme-family="school-life"
    >
      {/* Global Toasts — safe non-occluding lane */}
      <div
        className={`toast-stack ${hasActiveOverlay ? 'toast-lane-overlay' : 'toast-lane-world'}`}
        data-testid="toast-stack"
        aria-live="polite"
      >
        {toasts.slice(-2).map((t) => (
          <button type="button"
            key={t.id}
            className={`toast-item toast-tone-${t.tone}${t.reward ? ' toast-reward' : ''}`}
            data-testid="toast-item"
            onClick={() => dismissToast(t.id)}
          >
            {t.reward && (
              t.reward.assetKey && resolveAsset(t.reward.assetKey, 'mobile').isApproved
                ? <AssetImage logicalKey={t.reward.assetKey} alt="" className="toast-reward-art" />
                : t.reward.kind === 'achievement' ? <Award size={21} aria-hidden="true" /> : <Gift size={21} aria-hidden="true" />
            )}
            <span>{t.reward && <small>{t.reward.kind === 'memory' ? '獲得紀念品' : '解鎖成就'}</small>}{t.text}</span>
          </button>
        ))}
      </div>

      {!initialized ? (
        <div className="landing-shell" style={{ justifyContent: 'center', alignItems: 'center', gap: 14 }}>
          <BrandSlot
            logicalId="ui/brand/loading_illustration.webp"
            alt="載入插畫"
            style={{ width: 200, maxWidth: '60vw', height: 'auto', borderRadius: 14 }}
          />
          <BrandSpriteStripSlot
            logicalId="ui/brand/loading_spinner_sheet.png"
            frameCount={4}
            sizePx={32}
          />
          <span>載入 Hsiabo&apos;s Harem 本地資源與存檔中...</span>
        </div>
      ) : route === 'landing' ? (
        <LandingPage />
      ) : playScreen === 'world' ? (
        <GameShell />
      ) : (
        <InviteAndMenu />
      )}
    </div>
  );
}
