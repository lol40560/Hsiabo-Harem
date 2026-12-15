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

const RAIL_ITEMS: Array<{ id: ModalId; label: string; icon: typeof MapIcon }> = [
  { id: 'map', label: '地圖 Map', icon: MapIcon },
  { id: 'phone', label: '手機 Phone', icon: Smartphone },
  { id: 'social', label: '社交 Social', icon: Users },
  { id: 'items', label: '物品 Items', icon: Backpack },
  { id: 'calendar', label: '行事曆 Cal', icon: Calendar },
  { id: 'wallet', label: '錢包 Wallet', icon: Wallet },
  { id: 'menu', label: '選單 Menu', icon: Menu }
];

export function RightToolbar() {
  const activeModal = useGameStore((s) => s.activeModal);
  const toggleModal = useGameStore((s) => s.toggleModal);
  const collapsed = useGameStore((s) => s.rightRailCollapsed);
  const toggleRightRail = useGameStore((s) => s.toggleRightRail);
  const gameState = useGameStore((s) => s.gameState);

  // Hide toolbar during full-screen VN
  if (gameState?.activeScene) return null;

  const unreadCount = gameState
    ? Object.values(gameState.messages.threads).reduce((acc, t) => acc + t.unreadCount, 0)
    : 0;

  return (
    <aside
      className={`right-toolbar ${collapsed ? 'collapsed' : ''}`}
      data-testid="right-toolbar"
      aria-label="遊戲右側功能列"
    >
      <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
        {RAIL_ITEMS.map((item) => {
          const Icon = item.icon;
          const isActive = activeModal === item.id;
          return (
            <button
              key={item.id}
              type="button"
              className={`rail-btn ${isActive ? 'active' : ''}`}
              data-testid={`rail-btn-${item.id}`}
              aria-label={item.label}
              aria-pressed={isActive}
              onClick={() => toggleModal(item.id)}
            >
              <Icon size={20} />
              {!collapsed && <span>{item.label}</span>}
              {item.id === 'phone' && unreadCount > 0 && (
                <span className="rail-badge">{unreadCount}</span>
              )}
            </button>
          );
        })}
      </div>

      <button
        type="button"
        className="rail-btn"
        onClick={toggleRightRail}
        aria-label={collapsed ? '展開右側工具列' : '收合右側工具列'}
      >
        {collapsed ? <ChevronLeft size={18} /> : <ChevronRight size={18} />}
        {!collapsed && <span>收合</span>}
      </button>
    </aside>
  );
}
