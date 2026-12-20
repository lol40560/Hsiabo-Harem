import { useEffect, useRef } from 'react';
import { X } from 'lucide-react';
import { useGameStore, type ModalId } from '../store/useGameStore';
import { CalendarView } from './calendar/CalendarView';
import { CharacterSelectOverlay } from './characters/CharacterSelectOverlay';
import { ComputerOS } from './computer/ComputerOS';
import { DevQaDrawer } from './dev/DevQaDrawer';
import { useViewportProfile } from './hooks/useViewportProfile';
import { AnnotationModal } from './minigames/AnnotationModal';
import { HsrPcModal } from './minigames/HsrPcModal';
import { RizzMinigame } from './minigames/RizzMinigame';
import { VexArenaMinigame } from './minigames/VexArenaMinigame';
import { VocabQuizModal } from './minigames/VocabQuizModal';
import { ConflictModal, SleepReportModal } from './modals/ConflictAndSleepModals';
import { EndingSummaryModal } from './modals/EndingSummaryModal';
import { InteractionModal } from './modals/InteractionModal';
import { ItemsModal } from './modals/ItemsModal';
import { MapModal } from './modals/MapModal';
import { MenuModal } from './modals/MenuModal';
import { SocialModal } from './modals/SocialModal';
import { WalletModal } from './modals/WalletModal';
import { PhoneOS } from './phone/PhoneOS';
import type { ThemeFamily } from './theme/themeResolver';

type ModalLayoutCategory = 'gameplay_panel' | 'system_dialog' | 'phone_overlay' | 'device_computer' | 'stage_fullscreen';

interface ModalDescriptor {
  title: string;
  familyLabel: string;
  themeFamily: ThemeFamily;
  layout: ModalLayoutCategory;
}

const MODAL_CONFIG: Record<Exclude<ModalId, 'none'>, ModalDescriptor> = {
  map: {
    title: '區域與校園地圖',
    familyLabel: '校園生活',
    themeFamily: 'school-life',
    layout: 'gameplay_panel'
  },
  phone: {
    title: 'Hsiabo Phone OS',
    familyLabel: '隨身手機',
    themeFamily: 'school-life',
    layout: 'phone_overlay'
  },
  computer: {
    title: 'SakuraDesk / CampusBook',
    familyLabel: '個人電腦',
    themeFamily: 'school-life',
    layout: 'device_computer'
  },
  character_select: {
    title: '場內人物交流',
    familyLabel: '人物選擇',
    themeFamily: 'visual-novel',
    layout: 'stage_fullscreen'
  },
  social: {
    title: '人物羈絆檔案',
    familyLabel: '回憶手札',
    themeFamily: 'memories',
    layout: 'gameplay_panel'
  },
  items: {
    title: '紀念收藏與記憶架',
    familyLabel: '回憶手札',
    themeFamily: 'memories',
    layout: 'gameplay_panel'
  },
  calendar: {
    title: '學生行事曆與排程',
    familyLabel: '學生筆記本',
    themeFamily: 'student-notebook',
    layout: 'gameplay_panel'
  },
  wallet: {
    title: '零用金錢包與明細',
    familyLabel: '校園生活',
    themeFamily: 'school-life',
    layout: 'gameplay_panel'
  },
  menu: {
    title: '系統選單與時間線存檔',
    familyLabel: '系統設定',
    themeFamily: 'school-life',
    layout: 'gameplay_panel'
  },
  interaction: {
    title: '場景互動',
    familyLabel: '校園生活',
    themeFamily: 'school-life',
    layout: 'gameplay_panel'
  },
  vocab: {
    title: '英文單字隨堂考 / 練習',
    familyLabel: '學生筆記本',
    themeFamily: 'student-notebook',
    layout: 'gameplay_panel'
  },
  rizz: {
    title: 'Rizz 課堂觀察挑戰',
    familyLabel: '校園生活',
    themeFamily: 'school-life',
    layout: 'gameplay_panel'
  },
  annotation: {
    title: 'Annotation 文學標註',
    familyLabel: '學生筆記本',
    themeFamily: 'student-notebook',
    layout: 'gameplay_panel'
  },
  vex: {
    title: 'VEX 機器人戰隊競技場',
    familyLabel: '校園生活',
    themeFamily: 'school-life',
    layout: 'gameplay_panel'
  },
  hsr: {
    title: '崩鐵 (PC)',
    familyLabel: '校園生活',
    themeFamily: 'school-life',
    layout: 'gameplay_panel'
  },
  conflict: {
    title: '同步分歧衝突處理',
    familyLabel: '系統確認',
    themeFamily: 'school-life',
    layout: 'system_dialog'
  },
  sleep_report: {
    title: '每日就寢結算報告',
    familyLabel: '回憶手札',
    themeFamily: 'memories',
    layout: 'system_dialog'
  },
  ending_summary: {
    title: '通關紀錄',
    familyLabel: '回憶圖鑑',
    themeFamily: 'memories',
    layout: 'system_dialog'
  },
  dev_qa: {
    title: 'QA 工具與 1,000 場景瀏覽器',
    familyLabel: '開發診斷',
    themeFamily: 'school-life',
    layout: 'system_dialog'
  }
};

function getFocusableElements(container: HTMLElement): HTMLElement[] {
  const nodes = container.querySelectorAll<HTMLElement>(
    'button:not([disabled]), [href], input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])'
  );
  return Array.from(nodes).filter((el) => el.offsetParent !== null);
}

export function ModalHost() {
  const activeModal = useGameStore((s) => s.activeModal);
  const closeModal = useGameStore((s) => s.closeModal);
  const collapsed = useGameStore((s) => s.rightRailCollapsed);
  const gameState = useGameStore((s) => s.gameState);
  const confirmDialog = useGameStore((s) => s.confirmDialog);
  const activeFeatureGuide = useGameStore((s) => s.activeFeatureGuide);
  const interactionTarget = useGameStore((s) => s.interactionTarget);

  const viewport = useViewportProfile();
  const panelRef = useRef<HTMLDivElement | null>(null);
  const previousFocusRef = useRef<HTMLElement | null>(null);

  const isVisible = activeModal !== 'none' && (!gameState?.activeScene || activeModal === 'menu');

  useEffect(() => {
    if (!isVisible) return;
    const prevEl = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    previousFocusRef.current = prevEl;
    requestAnimationFrame(() => {
      panelRef.current?.focus({ preventScroll: true });
    });

    return () => {
      const target = previousFocusRef.current;
      if (target && !target.classList.contains('rail-btn') && target.isConnected) {
        target.focus({ preventScroll: true });
      }
      previousFocusRef.current = null;
    };
  }, [isVisible, activeModal]);

  useEffect(() => {
    if (!isVisible) return;
    const onKey = (e: KeyboardEvent) => {
      if (confirmDialog || activeFeatureGuide) return;
      if (e.key === 'Escape') {
        e.preventDefault();
        e.stopPropagation();
        e.stopImmediatePropagation();
        closeModal();
        return;
      }
      if (e.key === 'Tab' && panelRef.current) {
        const focusables = getFocusableElements(panelRef.current);
        if (focusables.length === 0) {
          e.preventDefault();
          panelRef.current.focus();
          return;
        }
        const first = focusables[0];
        const last = focusables[focusables.length - 1];
        if (e.shiftKey && (document.activeElement === first || document.activeElement === panelRef.current)) {
          e.preventDefault();
          last.focus();
        } else if (!e.shiftKey && document.activeElement === last) {
          e.preventDefault();
          first.focus();
        }
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [isVisible, confirmDialog, activeFeatureGuide, closeModal]);

  if (!isVisible) return null;

  const cfg = MODAL_CONFIG[activeModal];
  const isPhone = cfg.layout === 'phone_overlay';
  const isComputer = cfg.layout === 'device_computer';
  const isStageFullscreen = cfg.layout === 'stage_fullscreen';
  const isFrameless = isPhone || isComputer || isStageFullscreen;
  const isSystemDialog = cfg.layout === 'system_dialog';
  const isMobileFullPhone = (isPhone || isComputer || isStageFullscreen) && viewport.isMobile;
  const isMobileSheet = viewport.isMobile && !isMobileFullPhone;

  const backdropClasses = [
    'modal-backdrop',
    activeModal === 'interaction' && interactionTarget?.kind === 'npc' ? 'character-focus-backdrop' : '',
    gameState?.activeScene ? 'modal-over-vn' : '',
    `modal-layout-${cfg.layout}`,
    !isSystemDialog && collapsed ? 'rail-collapsed' : '',
    viewport.isMobilePortrait ? 'is-mobile-portrait' : '',
    viewport.isMobileLandscape ? 'is-mobile-landscape' : ''
  ]
    .filter(Boolean)
    .join(' ');

  const panelClasses = [
    'modal-panel',
    isPhone ? 'phone-frame s3-phone-modal-host' : '',
    isComputer ? 's3-computer-modal-host' : '',
    isStageFullscreen ? 's3-stage-modal-host' : '',
    isMobileFullPhone ? 'mobile-phone-fullscreen' : '',
    isMobileSheet ? 'mobile-sheet-panel' : ''
  ]
    .filter(Boolean)
    .join(' ');

  return (
    <div
      className={backdropClasses}
      data-testid="centered-modal-backdrop"
      data-modal-layout={cfg.layout}
      onClick={() => {
        if (!confirmDialog) closeModal();
      }}
      role="dialog"
      aria-modal="true"
      aria-label={cfg.title}
      inert={Boolean(confirmDialog || activeFeatureGuide)}
    >
      <div
        ref={panelRef}
        tabIndex={-1}
        className={panelClasses}
        data-testid={`modal-panel-${activeModal}`}
        data-theme-family={cfg.themeFamily}
        data-modal-layout={cfg.layout}
        onClick={(e) => e.stopPropagation()}
      >
        {isMobileSheet && (
          <div className="mobile-sheet-grabber" aria-hidden="true">
            <span />
          </div>
        )}

        {!isFrameless && (
          <div className="modal-header">
            <div style={{ display: 'flex', alignItems: 'center', gap: 10, minWidth: 0 }}>
              <span className="modal-family-chip">{cfg.familyLabel}</span>
              <strong className="modal-title-text">{cfg.title}</strong>
            </div>
            <button
              type="button"
              className="btn btn-sm modal-close-action"
              data-testid="modal-close-btn"
              onClick={closeModal}
              aria-label="關閉視窗"
            >
              <X size={15} />
              <span>{viewport.isMobile ? '關閉' : '關閉 (Esc)'}</span>
            </button>
          </div>
        )}

        <div className="modal-body" style={isFrameless ? { padding: 0, overflow: 'hidden', display: 'flex', flexDirection: 'column' } : undefined}>
          {activeModal === 'map' && <MapModal />}
          {activeModal === 'phone' && <PhoneOS />}
          {activeModal === 'computer' && <ComputerOS />}
          {activeModal === 'character_select' && <CharacterSelectOverlay />}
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
          {activeModal === 'ending_summary' && <EndingSummaryModal />}
          {activeModal === 'dev_qa' && <DevQaDrawer />}
        </div>
      </div>

    </div>
  );
}
