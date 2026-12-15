import { useEffect } from 'react';
import { useGameStore } from './store/useGameStore';
import { GameShell } from './ui/GameShell';
import { InviteAndMenu } from './ui/InviteAndMenu';
import { LandingPage } from './ui/LandingPage';

export function App() {
  const initialized = useGameStore((s) => s.initialized);
  const initApp = useGameStore((s) => s.initApp);
  const route = useGameStore((s) => s.route);
  const playScreen = useGameStore((s) => s.playScreen);
  const reducedMotion = useGameStore((s) => s.accountMeta.settings.reducedMotion);
  const toasts = useGameStore((s) => s.toasts);
  const dismissToast = useGameStore((s) => s.dismissToast);
  const navigateTo = useGameStore((s) => s.navigateTo);

  useEffect(() => {
    void initApp();
  }, [initApp]);

  useEffect(() => {
    const onPop = () => {
      navigateTo(window.location.pathname.includes('/play') ? 'play' : 'landing');
    };
    window.addEventListener('popstate', onPop);
    return () => window.removeEventListener('popstate', onPop);
  }, [navigateTo]);

  return (
    <div className={reducedMotion ? 'reduced-motion' : ''}>
      {/* Global Toasts */}
      <div className="toast-stack" aria-live="polite">
        {toasts.slice(-2).map((t) => (
          <div key={t.id} className="toast-item" onClick={() => dismissToast(t.id)}>
            {t.text}
          </div>
        ))}
      </div>

      {!initialized ? (
        <div className="landing-shell" style={{ justifyContent: 'center', alignItems: 'center' }}>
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
