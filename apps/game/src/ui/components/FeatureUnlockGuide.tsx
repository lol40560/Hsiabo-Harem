import { useEffect, useRef, useState } from 'react';
import { ArrowRight, Check, ChevronRight, Sparkles, X } from 'lucide-react';
import { useGameStore } from '../../store/useGameStore';
import { getDayIndex } from '@hsiabo/game-core';
import {
  AUTO_ANNOUNCE_FEATURES,
  FEATURE_GATES,
  isFeatureUnlocked,
  type FeatureId
} from '../featureGates';

export function FeatureUnlockGuide() {
  const gameState = useGameStore((s) => s.gameState);
  const accountMeta = useGameStore((s) => s.accountMeta);
  const developerMode = useGameStore((s) => s.developerMode);
  const activeModal = useGameStore((s) => s.activeModal);
  const pendingIntroCharacterId = useGameStore((s) => s.pendingIntroCharacterId);
  const pendingUnlockQueue = useGameStore((s) => s.pendingUnlockQueue);
  const activeFeatureGuide = useGameStore((s) => s.activeFeatureGuide);

  const queueFeatureUnlock = useGameStore((s) => s.queueFeatureUnlock);
  const dismissUnlockBanner = useGameStore((s) => s.dismissUnlockBanner);
  const openFeatureGuide = useGameStore((s) => s.openFeatureGuide);
  const closeFeatureGuide = useGameStore((s) => s.closeFeatureGuide);
  const openModal = useGameStore((s) => s.openModal);

  const [stepIndex, setStepIndex] = useState(0);
  const guideRef = useRef<HTMLDivElement | null>(null);
  const prevTimelineRef = useRef<string | null>(null);
  const prevUnlockedRef = useRef<Record<string, boolean>>({});

  // Reset step index whenever a new guide opens
  useEffect(() => {
    setStepIndex(0);
  }, [activeFeatureGuide]);

  useEffect(() => {
    if (!activeFeatureGuide) return;
    const previous = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    const frame = requestAnimationFrame(() => guideRef.current?.querySelector<HTMLButtonElement>('button')?.focus());
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        event.preventDefault();
        event.stopPropagation();
        closeFeatureGuide();
      } else if (event.key === 'Tab' && guideRef.current) {
        const buttons = Array.from(guideRef.current.querySelectorAll<HTMLButtonElement>('button:not([disabled])'));
        if (!buttons.length) return;
        const first = buttons[0];
        const last = buttons[buttons.length - 1];
        if (event.shiftKey && document.activeElement === first) { event.preventDefault(); last.focus(); }
        else if (!event.shiftKey && document.activeElement === last) { event.preventDefault(); first.focus(); }
      }
    };
    window.addEventListener('keydown', onKeyDown, true);
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener('keydown', onKeyDown, true);
      if (previous?.isConnected) requestAnimationFrame(() => previous.focus({ preventScroll: true }));
    };
  }, [activeFeatureGuide, closeFeatureGuide]);

  // Watch for story-driven transitions from locked -> unlocked
  useEffect(() => {
    if (!gameState) {
      prevTimelineRef.current = null;
      prevUnlockedRef.current = {};
      return;
    }

    const timelineChanged = prevTimelineRef.current !== gameState.timelineId;
    const currentSnapshot: Record<string, boolean> = {};
    for (const fid of AUTO_ANNOUNCE_FEATURES) {
      currentSnapshot[fid] = isFeatureUnlocked(fid, gameState, accountMeta, false);
    }

    // On initial timeline load, record baseline without firing stale banners
    if (timelineChanged) {
      prevTimelineRef.current = gameState.timelineId;
      prevUnlockedRef.current = currentSnapshot;
      return;
    }

    if (!developerMode) {
      for (const fid of AUTO_ANNOUNCE_FEATURES) {
        if (!prevUnlockedRef.current[fid] && currentSnapshot[fid]) {
          queueFeatureUnlock(fid);
        }
      }
    }
    prevUnlockedRef.current = currentSnapshot;
  }, [gameState, accountMeta, developerMode, queueFeatureUnlock]);

  if (!gameState) return null;

  // 1. Active Step-by-Step Interactive Guide Card (shows above modals too)
  if (activeFeatureGuide) {
    const def = FEATURE_GATES[activeFeatureGuide];
    if (!def || def.guideSteps.length === 0) return null;
    const total = def.guideSteps.length;
    const clampedIdx = Math.min(stepIndex, total - 1);
    const step = def.guideSteps[clampedIdx];
    const isLast = clampedIdx >= total - 1;

    return (
      <div
        ref={guideRef}
        className="feature-guide-backdrop"
        role="dialog"
        aria-modal="true"
        aria-label={`${def.title} 功能引導`}
        data-testid="feature-guide-modal"
      >
        <div className="feature-guide-card">
          <div className="feature-guide-head">
            <span className="feature-guide-pill">
              <Sparkles size={13} />
              <span>新功能引導 · {def.title}</span>
            </span>
            <span className="feature-guide-counter num-tabular">
              {clampedIdx + 1} / {total}
            </span>
          </div>

          <h3 className="feature-guide-title">{step.title}</h3>
          <p className="feature-guide-body">{step.body}</p>

          {step.tip && (
            <div className="feature-guide-tip">
              <span>提示：</span>
              <span>{step.tip}</span>
            </div>
          )}

          <div className="feature-guide-dots" aria-hidden="true">
            {def.guideSteps.map((_, idx) => (
              <span key={idx} className={idx === clampedIdx ? 'is-active' : ''} />
            ))}
          </div>

          <div className="feature-guide-actions">
            <button
              type="button"
              className="feature-guide-skip"
              onClick={closeFeatureGuide}
            >
              略過引導
            </button>
            <button
              type="button"
              className="feature-guide-next"
              data-testid="feature-guide-next-btn"
              onClick={() => {
                if (isLast) {
                  closeFeatureGuide();
                } else {
                  setStepIndex((i) => i + 1);
                }
              }}
            >
              {isLast ? (
                <>
                  <Check size={14} /> 開始體驗
                </>
              ) : (
                <>
                  下一步 <ChevronRight size={14} />
                </>
              )}
            </button>
          </div>
        </div>
      </div>
    );
  }

  // 2. Floating Unlock Notification Banner (only when not in VN scene, intro card, or modal)
  const nextUnlockId: FeatureId | undefined = pendingUnlockQueue[0];
  if (
    !nextUnlockId ||
    gameState.activeScene ||
    (getDayIndex(gameState.virtualMinute) === 1 && gameState.flags['day1_tutorial_enabled'] === true && !gameState.flags['day1_tutorial_skipped']) ||
    pendingIntroCharacterId ||
    activeModal !== 'none'
  ) {
    return null;
  }

  const unlockDef = FEATURE_GATES[nextUnlockId];
  if (!unlockDef) return null;

  const handleTryNow = () => {
    dismissUnlockBanner(nextUnlockId);
    if (unlockDef.targetModal) {
      openModal(unlockDef.targetModal.modal, {
        phoneApp: unlockDef.targetModal.phoneApp,
        computerApp: unlockDef.targetModal.computerApp
      });
    }
    openFeatureGuide(nextUnlockId);
  };

  return (
    <aside
      className="feature-unlock-banner"
      role="status"
      aria-live="polite"
      data-testid={`feature-unlock-banner-${nextUnlockId}`}
    >
      <div className="feature-unlock-icon" aria-hidden="true">
        <Sparkles size={18} />
      </div>
      <div className="feature-unlock-copy">
        <div className="feature-unlock-eyebrow">新功能解鎖</div>
        <strong>{unlockDef.title}</strong>
        <p className="feature-unlock-desc">{unlockDef.unlockBannerText}</p>
      </div>
      <div className="feature-unlock-actions">
        <button
          type="button"
          className="feature-unlock-cta"
          data-testid="feature-unlock-cta-btn"
          onClick={handleTryNow}
        >
          <span>{unlockDef.actionLabel ?? '立即了解'}</span>
          <ArrowRight size={13} />
        </button>
        <button
          type="button"
          className="feature-unlock-dismiss"
          aria-label="稍後再看"
          onClick={() => dismissUnlockBanner(nextUnlockId)}
        >
          <X size={14} />
        </button>
      </div>
    </aside>
  );
}
