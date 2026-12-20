import { evaluateDeviceAccess } from '@hsiabo/game-core';
import {
  Calendar,
  Laptop,
  Lock,
  Menu,
  Monitor,
  Smartphone
} from 'lucide-react';
import { useGameStore, type ModalId } from '../store/useGameStore';
import { FEATURE_GATES, isFeatureUnlocked, type FeatureId } from './featureGates';
import { useViewportProfile } from './hooks/useViewportProfile';

const TOP_CAPSULE_ITEMS: Array<{
  id: ModalId;
  label: string;
  shortLabel: string;
  hotkey: string;
  icon: typeof Smartphone;
  featureId?: FeatureId;
}> = [
  { id: 'phone', label: '手機', shortLabel: '手機', hotkey: 'P', icon: Smartphone },
  { id: 'computer', label: '筆電', shortLabel: '筆電', hotkey: 'L', icon: Laptop, featureId: 'computer' },
  { id: 'calendar', label: '行事曆', shortLabel: '行程', hotkey: 'C', icon: Calendar, featureId: 'calendar' },
  { id: 'menu', label: '選單', shortLabel: '選單', hotkey: 'Esc', icon: Menu }
];

export function RightToolbar() {
  const activeModal = useGameStore((s) => s.activeModal);
  const toggleModal = useGameStore((s) => s.toggleModal);
  const gameState = useGameStore((s) => s.gameState);
  const accountMeta = useGameStore((s) => s.accountMeta);
  const developerMode = useGameStore((s) => s.developerMode);
  const newUnlockedFeatures = useGameStore((s) => s.newUnlockedFeatures);
  const notifyLockedFeature = useGameStore((s) => s.notifyLockedFeature);
  const triggerFirstUseGuideIfNeeded = useGameStore((s) => s.triggerFirstUseGuideIfNeeded);
  const viewport = useViewportProfile();

  if (gameState?.activeScene) return null;

  const unreadCount = gameState
    ? Object.values(gameState.messages.threads).reduce((acc, t) => acc + t.unreadCount, 0)
    : 0;
  const deviceAccess = gameState ? evaluateDeviceAccess(gameState) : null;
  const isSchoolLaptop = deviceAccess?.computer.mode === 'school_laptop';
  const showComputerBadge = unreadCount > 0 && deviceAccess?.computer.allowed && !deviceAccess.phone.allowed;

  const isBottomDock = viewport.isMobilePortrait;
  const isSlimLandscape = viewport.isMobileLandscape;

  const dockClass = [
    'right-toolbar',
    isBottomDock ? 'dock-mobile-bottom' : isSlimLandscape ? 'dock-mobile-landscape' : 'dock-desktop-top'
  ]
    .filter(Boolean)
    .join(' ');

  return (
    <aside
      className={dockClass}
      data-testid="right-toolbar"
      data-dock-orientation={isBottomDock ? 'bottom' : 'top-right'}
      aria-label="遊戲功能導覽列"
    >
      <div className="dock-items-group">
        {TOP_CAPSULE_ITEMS.map((item) => {
          const isComputerItem = item.id === 'computer';
          const Icon = isComputerItem ? (isSchoolLaptop ? Laptop : Monitor) : item.icon;
          const displayLabel = isComputerItem ? (isSchoolLaptop ? '筆電' : '桌機') : item.label;
          const displayShort = isComputerItem ? (isSchoolLaptop ? '筆電' : '桌機') : item.shortLabel;
          const isLocked = Boolean(
            item.featureId && !isFeatureUnlocked(item.featureId, gameState, accountMeta, developerMode)
          );
          const isNew = Boolean(item.featureId && !isLocked && newUnlockedFeatures[item.featureId]);
          const isActive = !isLocked && activeModal === item.id;
          const badgeCount =
            isLocked
              ? 0
              : item.id === 'phone' && deviceAccess?.phone.allowed !== false
              ? unreadCount
              : isComputerItem && showComputerBadge
              ? unreadCount
              : 0;
          const lockHint = item.featureId ? FEATURE_GATES[item.featureId].lockedHint : '';

          return (
            <div key={item.id} className="dock-item-slot">
              <button
                type="button"
                className={`rail-btn ${isActive ? 'active' : ''} ${isLocked ? 'is-feature-locked' : ''} ${isNew ? 'is-feature-new' : ''}`}
                data-testid={`rail-btn-${item.id}`}
                data-feature-locked={isLocked ? 'true' : undefined}
                aria-label={isLocked ? `${displayLabel}（尚未解鎖）` : `${displayLabel} (${item.hotkey})`}
                aria-disabled={isLocked || undefined}
                aria-pressed={isActive}
                title={isLocked ? `尚未解鎖：${lockHint}` : `${displayLabel} (${item.hotkey})`}
                onClick={() => {
                  if (isLocked && item.featureId) {
                    notifyLockedFeature(item.featureId);
                    return;
                  }
                  const wasOpen = activeModal === item.id;
                  toggleModal(item.id);
                  if (!wasOpen && item.featureId) {
                    triggerFirstUseGuideIfNeeded(item.featureId);
                  }
                }}
              >
                <Icon size={isBottomDock ? 18 : 17} strokeWidth={2} />
                <span>{isBottomDock ? displayShort : displayLabel}</span>
                {isLocked && (
                  <span className="feature-lock-pip" aria-hidden="true">
                    <Lock size={9} strokeWidth={2.4} />
                  </span>
                )}
                {isNew && <span className="feature-new-dot" aria-label="新解鎖" />}
                {badgeCount > 0 && (
                  <span className="rail-badge num-tabular" aria-label={`${badgeCount} 則未讀訊息`}>
                    {badgeCount}
                  </span>
                )}
              </button>
            </div>
          );
        })}
      </div>
    </aside>
  );
}
