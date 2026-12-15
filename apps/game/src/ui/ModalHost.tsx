import { useEffect } from 'react';
import { useGameStore } from '../store/useGameStore';
import { CalendarView } from './calendar/CalendarView';
import { DevQaDrawer } from './dev/DevQaDrawer';
import { AnnotationModal } from './minigames/AnnotationModal';
import { HsrPcModal } from './minigames/HsrPcModal';
import { RizzMinigame } from './minigames/RizzMinigame';
import { VexArenaMinigame } from './minigames/VexArenaMinigame';
import { VocabQuizModal } from './minigames/VocabQuizModal';
import { ConflictModal, SleepReportModal } from './modals/ConflictAndSleepModals';
import { InteractionModal } from './modals/InteractionModal';
import { ItemsModal } from './modals/ItemsModal';
import { MapModal } from './modals/MapModal';
import { MenuModal } from './modals/MenuModal';
import { SocialModal } from './modals/SocialModal';
import { WalletModal } from './modals/WalletModal';
import { PhoneOS } from './phone/PhoneOS';

const MODAL_TITLES: Record<string, string> = {
  map: '地圖與區域移動 Map',
  phone: 'Hsiabo Phone OS',
  social: '關係與社交預覽 Social',
  items: '記憶架與圖鑑統計 Items',
  calendar: '行事曆與排程 Calendar',
  wallet: '錢包與收支明細 Wallet',
  menu: '系統選單與存檔 Menu',
  interaction: '場景互動 Interaction',
  vocab: '英文單字隨堂考 / 練習',
  rizz: 'Rizz 課堂觀察挑戰',
  annotation: 'Annotation 文學標註',
  vex: 'VEX 機器人戰隊競技場',
  hsr: '星旅 Astral Journey (PC)',
  conflict: '同步分歧衝突處理',
  sleep_report: '每日就寢結算報告',
  dev_qa: 'QA 工具與 1,000 場景瀏覽器'
};

export function ModalHost() {
  const activeModal = useGameStore((s) => s.activeModal);
  const closeModal = useGameStore((s) => s.closeModal);
  const collapsed = useGameStore((s) => s.rightRailCollapsed);
  const gameState = useGameStore((s) => s.gameState);

  // Escape key closes active modal (when VN isn't capturing it)
  useEffect(() => {
    if (activeModal === 'none' || gameState?.activeScene) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        closeModal();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [activeModal, gameState?.activeScene, closeModal]);

  if (activeModal === 'none' || gameState?.activeScene) return null;

  const isPhone = activeModal === 'phone';

  return (
    <div
      className={`modal-backdrop ${collapsed ? 'rail-collapsed' : ''}`}
      data-testid="centered-modal-backdrop"
      onClick={closeModal}
      role="dialog"
      aria-modal="true"
      aria-label={MODAL_TITLES[activeModal] ?? '彈窗'}
    >
      <div
        className={`modal-panel ${isPhone ? 'phone-frame' : ''}`}
        data-testid={`modal-panel-${activeModal}`}
        onClick={(e) => e.stopPropagation()}
      >
        <div className="modal-header">
          <strong>{MODAL_TITLES[activeModal] ?? activeModal}</strong>
          <button
            type="button"
            className="btn btn-sm"
            data-testid="modal-close-btn"
            onClick={closeModal}
            aria-label="關閉視窗"
          >
            ✕ 關閉 (Esc)
          </button>
        </div>
        <div className="modal-body">
          {activeModal === 'map' && <MapModal />}
          {activeModal === 'phone' && <PhoneOS />}
          {activeModal === 'social' && <SocialModal />}
          {activeModal === 'items' && <ItemsModal />}
          {activeModal === 'calendar' && <CalendarView />}
          {activeModal === 'wallet' && <WalletModal />}
          {activeModal === 'menu' && <MenuModal />}
          {activeModal === 'interaction' && <InteractionModal />}
          {activeModal === 'vocab' && <VocabQuizModal />}
          {activeModal === 'rizz' && <RizzMinigame />}
          {activeModal === 'annotation' && <AnnotationModal />}
          {activeModal === 'vex' && <VexArenaMinigame />}
          {activeModal === 'hsr' && <HsrPcModal />}
          {activeModal === 'conflict' && <ConflictModal />}
          {activeModal === 'sleep_report' && <SleepReportModal />}
          {activeModal === 'dev_qa' && <DevQaDrawer />}
        </div>
      </div>
    </div>
  );
}
