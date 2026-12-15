import {
  Backpack,
  Calendar,
  ChevronLeft,
  ChevronRight,
  Map as MapIcon,
  Menu,
  Smartphone,
  Users,
  Wallet
} from 'lucide-react';
import { useGameStore, type ModalId } from '../store/useGameStore';
import { useViewportProfile } from './hooks/useViewportProfile';

const RAIL_ITEMS: Array<{
  id: ModalId;
  label: string;
  shortLabel: string;
  hotkey: string;
  group: 'explore' | 'hub' | 'system';
  icon: typeof MapIcon;
}> = [
  { id: 'map', label: '地圖', shortLabel: '地圖', hotkey: 'M', group: 'explore', icon: MapIcon },
  { id: 'phone', label: '手機', shortLabel: '手機', hotkey: 'P', group: 'explore', icon: Smartphone },
  { id: 'social', label: '社交', shortLabel: '社交', hotkey: 'J', group: 'hub', icon: Users },
  { id: 'items', label: '物品', shortLabel: '物品', hotkey: 'I', group: 'hub', icon: Backpack },
  { id: 'calendar', label: '行事曆', shortLabel: '行程', hotkey: 'C', group: 'hub', icon: Calendar },
  { id: 'wallet', label: '錢包', shortLabel: '錢包', hotkey: 'B', group: 'hub', icon: Wallet },
  { id: 'menu', label: '選單', shortLabel: '選單', hotkey: 'Esc', group: 'system', icon: Menu }
];

export function RightToolbar() {
  const activeModal = useGameStore((s) => s.activeModal);
  const toggleModal = useGameStore((s) => s.toggleModal);
  const collapsed = useGameStore((s) => s.rightRailCollapsed);
  const toggleRightRail = useGameStore((s) => s.toggleRightRail);
  const gameState = useGameStore((s) => s.gameState);
  const viewport = useViewportProfile();

  if (gameState?.activeScene) return null;

  const unreadCount = gameState
    ? Object.values(gameState.messages.threads).reduce((acc, t) => acc + t.unreadCount, 0)
    : 0;

  const isBottomDock = viewport.isMobilePortrait;
  const isSlimLandscape = viewport.isMobileLandscape;
  const iconOnly = isSlimLandscape || (!isBottomDock && collapsed);

  const dockClass = [
    'right-toolbar',
    isBottomDock ? 'dock-mobile-bottom' : isSlimLandscape ? 'dock-mobile-landscape' : 'dock-desktop-right',
    !isBottomDock && !isSlimLandscape && collapsed ? 'collapsed' : ''
  ]
    .filter(Boolean)
    .join(' ');

  return (
    <aside
      className={dockClass}
      data-testid="right-toolbar"
      data-dock-orientation={isBottomDock ? 'bottom' : 'right'}
      aria-label="遊戲功能導覽列"
    >
      <div className="dock-items-group">
        {RAIL_ITEMS.map((item, idx) => {
          const Icon = item.icon;
          const isActive = activeModal === item.id;
          const prevGroup = idx > 0 ? RAIL_ITEMS[idx - 1].group : item.group;
          const showDivider = !isBottomDock && idx > 0 && item.group !== prevGroup;
          return (
            <div key={item.id} className="dock-item-slot">
              {showDivider && <div className="dock-group-divider" aria-hidden="true" />}
              <button
                type="button"
                className={`rail-btn ${isActive ? 'active' : ''}`}
                data-testid={`rail-btn-${item.id}`}
                aria-label={`${item.label} (${item.hotkey})`}
                aria-pressed={isActive}
                title={`${item.label} (${item.hotkey})`}
                onClick={() => toggleModal(item.id)}
              >
                <Icon size={isBottomDock ? 18 : 19} strokeWidth={1.9} />
                {!iconOnly && <span>{isBottomDock ? item.shortLabel : item.label}</span>}
                {item.id === 'phone' && unreadCount > 0 && (
                  <span className="rail-badge num-tabular" aria-label={`${unreadCount} 則未讀訊息`}>
                    {unreadCount}
                  </span>
                )}
              </button>
            </div>
          );
        })}
      </div>

      {!isBottomDock && !isSlimLandscape && (
        <button
          type="button"
          className="rail-btn rail-collapse-btn"
          onClick={toggleRightRail}
          aria-label={collapsed ? '展開右側功能列' : '收合右側功能列'}
          title={collapsed ? '展開' : '收合'}
        >
          {collapsed ? <ChevronLeft size={18} /> : <ChevronRight size={18} />}
          {!collapsed && <span>收合</span>}
        </button>
      )}
    </aside>
  );
}
